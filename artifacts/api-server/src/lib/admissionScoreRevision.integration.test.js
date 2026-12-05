import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { eq } from "drizzle-orm";

const runAgainstDevelopmentDatabase = process.env.ADMISSION_SCORE_REAL_DB_TEST === "1";

test("review revision lock rejects stale approval after a concurrent content edit", {
  skip: !runAgainstDevelopmentDatabase,
}, async () => {
  assert.equal(process.env.NODE_ENV, "development", "real DB race test requires NODE_ENV=development");
  assert.ok(process.env.DATABASE_URL, "real DB race test requires DATABASE_URL");
  assert.equal(Boolean(process.env.REPLIT_DEPLOYMENT), false, "real DB race test is disabled in deployments");

  const { pool } = await import("@workspace/db");
  const { drizzle } = await import("drizzle-orm/node-postgres");
  const schema = await import("@workspace/db/schema");
  const { admissionScoresTable } = schema;
  const { lockAdmissionScoreRevision } = await import("./admissionScoreRevision.ts");
  const id = randomUUID();
  const editedRevision = randomUUID();
  const writerApplication = "admission_score_revision_writer";
  const reviewerApplication = "admission_score_revision_reviewer";
  let observer;
  let writer;
  let reviewer;
  let releaseWriter;
  let writerTransaction;
  let reviewTransaction;
  const writerGate = new Promise(resolve => { releaseWriter = resolve; });

  try {
    observer = await pool.connect();
    const { rows: dbRows } = await observer.query("SELECT current_database() AS name");
    assert.equal(
      /(^|[_-])(prod|production)([_-]|$)/i.test(dbRows[0].name),
      false,
      "refusing to run real DB race test against a production-named database",
    );

    const { rows: contextRows } = await observer.query(`
      SELECT h.school_id, h.id AS source_host_id, h.hostname, p.id AS program_id
      FROM admission_score_source_hosts h
      JOIN programs p ON p.school_id = h.school_id
      WHERE h.status = 'active' AND h.verified_at IS NOT NULL
      ORDER BY h.school_id, p.program_code
      LIMIT 1
    `);
    assert.equal(contextRows.length, 1, "development DB needs an existing verified host and program");
    const context = contextRows[0];

    const { rows: insertedRows } = await observer.query(`
      INSERT INTO admission_scores (
        id, school_id, program_id, admission_year, score_type, method_code, method_label,
        scale_maximum, scoring_basis, score, status, source_url, source_title, source_date,
        source_host_id, verified_at, permission_to_publish, notes
      ) VALUES (
        $1, $2, $3, 2025, 'CUTOFF', 'RACE_TEST', 'revision race test',
        30, 'THPT_3_SUBJECTS_PRIORITY', 25, 'PUBLISHED',
        $4, 'Temporary revision race test', DATE '2025-08-22',
        $5, now(), false, 'Temporary test-only row; hidden from public catalog.'
      )
      RETURNING revision
    `, [
      id,
      context.school_id,
      context.program_id,
      `https://${context.hostname}/__temporary-admission-score-revision-test__`,
      context.source_host_id,
    ]);
    const expectedRevision = insertedRows[0].revision;

    writer = await pool.connect();
    reviewer = await pool.connect();
    await writer.query(`SET application_name = '${writerApplication}'`);
    await reviewer.query(`SET application_name = '${reviewerApplication}'`);
    const writerDb = drizzle(writer, { schema });
    const reviewerDb = drizzle(reviewer, { schema });

    let signalWriterUpdated;
    const writerUpdated = new Promise(resolve => { signalWriterUpdated = resolve; });
    writerTransaction = writerDb.transaction(async tx => {
      const [changed] = await tx.update(admissionScoresTable).set({
        score: "24.123",
        status: "UNVERIFIED",
        permissionToPublish: false,
        verifiedAt: null,
        verifiedBy: null,
        revision: editedRevision,
        updatedAt: new Date(),
      }).where(
        eq(admissionScoresTable.id, id),
      ).returning({ revision: admissionScoresTable.revision });
      assert.equal(changed.revision, editedRevision);
      signalWriterUpdated();
      await writerGate;
    });

    await Promise.race([
      writerUpdated,
      writerTransaction.then(() => { throw new Error("Writer transaction ended before its row update was held."); }),
    ]);
    reviewTransaction = reviewerDb.transaction(tx =>
      lockAdmissionScoreRevision(tx, id, context.school_id, expectedRevision),
    );

    const lockDeadline = Date.now() + 10_000;
    let reviewerIsBlocked = false;
    while (Date.now() < lockDeadline) {
      const { rows } = await observer.query(`
        SELECT 1
        FROM pg_stat_activity
        WHERE application_name = $1 AND wait_event_type = 'Lock'
        LIMIT 1
      `, [reviewerApplication]);
      if (rows.length) {
        reviewerIsBlocked = true;
        break;
      }
      await new Promise(resolve => setTimeout(resolve, 25));
    }
    assert.equal(reviewerIsBlocked, true, "review transaction must wait on the row held by the content edit");
    releaseWriter();
    await writerTransaction;
    const reviewResult = await reviewTransaction;
    assert.equal(reviewResult.kind, "stale");

    const { rows: finalRows } = await observer.query(`
      SELECT revision, status, permission_to_publish, verified_at
      FROM admission_scores
      WHERE id = $1
    `, [id]);
    assert.equal(finalRows.length, 1);
    assert.equal(finalRows[0].revision, editedRevision);
    assert.equal(finalRows[0].status, "UNVERIFIED");
    assert.equal(finalRows[0].permission_to_publish, false);
    assert.equal(finalRows[0].verified_at, null);
  } finally {
    releaseWriter?.();
    await Promise.allSettled([writerTransaction, reviewTransaction].filter(Boolean));
    if (observer && id) {
      await observer.query("DELETE FROM admission_scores WHERE id = $1", [id]).catch(() => undefined);
    }
    reviewer?.release();
    writer?.release();
    observer?.release();
    await pool.end();
  }
});