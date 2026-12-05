import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import {
  admissionScoresTable,
  admissionScoreSourceHostsTable,
  auditLogsTable,
  db,
  pool,
  programsTable,
  schoolsTable,
} from "@workspace/db";
import {
  ADMISSION_SCORE_SEEDS,
  REVIEWED_AT,
  REVIEWED_BY,
  REVIEWED_SOURCE_HOSTS,
  SCHOOLS,
  SOURCES,
  type AdmissionScoreSeed,
} from "./admission-score-source-data.js";

const REVIEW_LOCK = "admission-score-sources:curated-multi-school";

class SafeError extends Error {}

type SchoolRow = {
  id: number;
  code: string | null;
  name: string;
};

type ProgramRow = {
  id: string;
  schoolId: number;
  programCode: string;
  programName: string;
};

type CatalogResolution = {
  schoolsByCode: Map<string, SchoolRow>;
  programsBySeedKey: Map<string, ProgramRow>;
  programsToCreate: Array<{
    schoolCode: string;
    programCode: string;
    programName: string;
  }>;
  issues: string[];
  matchedSchools: number;
  matchedPrograms: number;
};

function assertMode(): "--preview" | "--apply-development" {
  const [mode, ...extra] = process.argv.slice(2);
  if (extra.length || (mode !== "--preview" && mode !== "--apply-development")) {
    throw new SafeError(
      "Usage: NODE_ENV=development PGOPTIONS='-c app.admission_score_migration_environment=development' pnpm exec tsx src/admission-score-sources.ts --preview|--apply-development",
    );
  }
  if (process.env.NODE_ENV === "production") {
    throw new SafeError("Admission score source seed is disabled when NODE_ENV=production.");
  }
  if (mode === "--apply-development") {
    if (process.env.NODE_ENV !== "development") {
      throw new SafeError("Apply requires NODE_ENV=development.");
    }
    if (process.env.REPLIT_DEPLOYMENT) {
      throw new SafeError("Apply is disabled in a Replit deployment environment.");
    }
  }
  return mode;
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function publicHttpsUrl(value: string, expectedHostname?: string): URL | null {
  try {
    const parsed = new URL(value);
    const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
    if (
      parsed.protocol !== "https:" ||
      parsed.username !== "" ||
      parsed.password !== "" ||
      (parsed.port !== "" && parsed.port !== "443") ||
      !/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/.test(hostname) ||
      hostname.endsWith(".local") ||
      hostname.endsWith(".internal") ||
      hostname.endsWith(".localhost") ||
      hostname.endsWith(".lan") ||
      hostname.endsWith(".home") ||
      hostname.endsWith(".test") ||
      hostname.endsWith(".invalid") ||
      hostname.endsWith(".example") ||
      hostname.endsWith(".onion") ||
      (expectedHostname && hostname !== expectedHostname)
    ) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function seedProgramCandidates(seed: AdmissionScoreSeed): string[] {
  return [...new Set([seed.programCode, ...(seed.legacyProgramCodes ?? [])])];
}

function seedKey(seed: AdmissionScoreSeed): string {
  return `${seed.schoolCode}:${seed.programCode}:${seed.admissionYear}:${seed.scoreType}:${seed.methodCode}:${seed.combinationCode ?? ""}:${seed.scoringBasis}`;
}

function scoreCombinationFilter(seed: AdmissionScoreSeed) {
  return seed.combinationCode === null
    ? isNull(admissionScoresTable.combinationCode)
    : eq(admissionScoresTable.combinationCode, seed.combinationCode);
}

function assertCuratedManifestValid() {
  const schoolCodes = new Set<string>(SCHOOLS.map(school => school.code));
  const reviewedHosts = new Map<string, typeof REVIEWED_SOURCE_HOSTS[number]>();
  for (const host of REVIEWED_SOURCE_HOSTS) {
    if (!schoolCodes.has(host.schoolCode)) {
      throw new SafeError(`Source-host manifest references unknown school ${host.schoolCode}.`);
    }
    if (!/^[a-z0-9.-]+$/.test(host.hostname) || host.hostname !== host.hostname.toLowerCase()) {
      throw new SafeError(`Invalid curated source hostname ${host.hostname}.`);
    }
    if (
      !host.evidenceTitle.trim() ||
      !host.evidenceExcerpt.trim() ||
      host.evidenceExcerpt.length > 3000 ||
      !isCalendarDate(host.evidenceDate) ||
      !publicHttpsUrl(host.evidenceUrl, host.hostname) ||
      !Object.values(SOURCES).some(source =>
        source.url === host.evidenceUrl &&
        source.title === host.evidenceTitle &&
        source.date === host.evidenceDate)
    ) {
      throw new SafeError(`Incomplete or unsafe official evidence for curated source host ${host.hostname}.`);
    }
    const key = `${host.schoolCode}:${host.hostname}`;
    if (reviewedHosts.has(key)) {
      throw new SafeError(`Duplicate curated source-host evidence for ${host.hostname}.`);
    }
    reviewedHosts.set(key, host);
  }

  const rowKeys = new Set<string>();
  for (const seed of ADMISSION_SCORE_SEEDS) {
    if (!schoolCodes.has(seed.schoolCode)) {
      throw new SafeError(`Score dataset references unknown school ${seed.schoolCode}.`);
    }
    if (
      !seed.programCode.trim() ||
      !seed.programName.trim() ||
      !seed.methodCode.trim() ||
      !seed.methodLabel.trim() ||
      !seed.scoringBasis.trim() ||
      !seed.sourceExcerpt.trim() ||
      !isCalendarDate(seed.source.date) ||
      !publicHttpsUrl(seed.source.url)
    ) {
      throw new SafeError(`Incomplete or unsafe source-backed score data for ${seed.programCode}.`);
    }
    if (seed.score < 0 || seed.score > seed.scaleMaximum || seed.scaleMaximum <= 0) {
      throw new SafeError(`Score outside its declared scale for ${seed.programCode}; refusing seed.`);
    }
    const sourceHost = new URL(seed.source.url).hostname.toLowerCase();
    if (!reviewedHosts.has(`${seed.schoolCode}:${sourceHost}`)) {
      throw new SafeError(`No curated reviewed-source manifest exists for ${sourceHost} at ${seed.schoolCode}.`);
    }
    const key = seedKey(seed);
    if (rowKeys.has(key)) {
      throw new SafeError(`Duplicate score identity in curated source dataset for ${seed.programCode}.`);
    }
    rowKeys.add(key);
  }
}

async function assertCatalogTablesReady() {
  const result = await db.execute(sql`
    SELECT to_regclass('public.admission_scores') AS scores_table,
           to_regclass('public.admission_score_source_hosts') AS hosts_table,
           to_regclass('public.audit_logs') AS audit_table,
           EXISTS (
             SELECT 1 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'admission_scores' AND column_name = 'source_excerpt'
           ) AS score_excerpt_column,
           (
             SELECT count(*) = 3 FROM information_schema.columns
             WHERE table_schema = 'public' AND table_name = 'admission_score_source_hosts'
               AND column_name IN ('evidence_url', 'evidence_title', 'evidence_excerpt')
           ) AS host_evidence_columns
  `);
  const tables = result.rows[0] as {
    scores_table: string | null;
    hosts_table: string | null;
    audit_table: string | null;
    score_excerpt_column: boolean;
    host_evidence_columns: boolean;
  } | undefined;
  if (
    !tables?.scores_table ||
    !tables.hosts_table ||
    !tables.audit_table ||
    !tables.score_excerpt_column ||
    !tables.host_evidence_columns
  ) {
    throw new SafeError(
      "Required admission-score source/evidence migration is not applied in this database; no data was changed.",
    );
  }
}

async function assertDevelopmentDatabase() {
  const result = await db.execute(sql`
    SELECT current_setting('app.admission_score_migration_environment', true) = 'development'
      AND current_database() !~* '(^|[_-])(prod|production)([_-]|$)' AS safe_development
  `);
  const row = result.rows[0] as { safe_development: boolean } | undefined;
  if (!row?.safe_development) {
    throw new SafeError(
      "Apply requires the explicit development database session marker and a non-production database; no data was changed.",
    );
  }
}

async function resolveCatalog(executor: any): Promise<CatalogResolution> {
  const schoolRows = await executor
    .select({
      id: schoolsTable.id,
      code: schoolsTable.code,
      name: schoolsTable.name,
    })
    .from(schoolsTable)
    .where(inArray(schoolsTable.code, SCHOOLS.map(school => school.code)));
  const schoolsByCode = new Map<string, SchoolRow>();
  const issues: string[] = [];
  for (const expected of SCHOOLS) {
    const rows = schoolRows.filter((row: SchoolRow) => row.code === expected.code);
    if (rows.length !== 1 || rows[0].name !== expected.name) {
      issues.push(
        rows.length === 0
          ? `Missing existing school ${expected.code} (${expected.name}).`
          : rows.length > 1
            ? `Multiple existing school rows match code ${expected.code}.`
            : `Existing school ${expected.code} has a name mismatch; expected ${expected.name}.`,
      );
      continue;
    }
    schoolsByCode.set(expected.code, rows[0]);
  }

  const uniquePrograms = new Map<string, { schoolCode: string; programCode: string; aliases: string[]; programName: string }>();
  for (const seed of ADMISSION_SCORE_SEEDS) {
    const key = `${seed.schoolCode}:${seed.programCode}`;
    if (!uniquePrograms.has(key)) {
      uniquePrograms.set(key, {
        schoolCode: seed.schoolCode,
        programCode: seed.programCode,
        aliases: seedProgramCandidates(seed),
        programName: seed.programName,
      });
    }
  }

  const programsBySeedKey = new Map<string, ProgramRow>();
  const programsToCreate: CatalogResolution["programsToCreate"] = [];
  let matchedPrograms = 0;
  for (const target of uniquePrograms.values()) {
    const school = schoolsByCode.get(target.schoolCode);
    if (!school) {
      continue;
    }
    const rows = await executor
      .select({
        id: programsTable.id,
        schoolId: programsTable.schoolId,
        programCode: programsTable.programCode,
        programName: programsTable.programName,
      })
      .from(programsTable)
      .where(and(
        eq(programsTable.schoolId, school.id),
        inArray(programsTable.programCode, target.aliases),
      ));
    if (rows.length > 1) {
      issues.push(`Multiple existing program identifiers match ${target.schoolCode}/${target.programCode}; refusing to choose.`);
      continue;
    }
    if (rows.length === 0) {
      programsToCreate.push({
        schoolCode: target.schoolCode,
        programCode: target.programCode,
        programName: target.programName,
      });
      continue;
    }
    if (rows[0].programName !== target.programName) {
      issues.push(
        `Existing program ${target.schoolCode}/${rows[0].programCode} has a name mismatch; expected ${target.programName}.`,
      );
      continue;
    }
    programsBySeedKey.set(`${target.schoolCode}:${target.programCode}`, rows[0]);
    matchedPrograms += 1;
  }

  return {
    schoolsByCode,
    programsBySeedKey,
    programsToCreate,
    issues,
    matchedSchools: schoolsByCode.size,
    matchedPrograms,
  };
}

async function findSourceHost(executor: any, schoolId: number, hostname: string) {
  const rows = await executor
    .select()
    .from(admissionScoreSourceHostsTable)
    .where(and(
      eq(admissionScoreSourceHostsTable.schoolId, schoolId),
      eq(admissionScoreSourceHostsTable.hostname, hostname),
    ))
    .limit(2);
  if (rows.length > 1) {
    throw new SafeError(`Multiple reviewed-host rows were found for ${hostname}; refusing seed.`);
  }
  return rows[0] ?? null;
}

function sourceHostEvidenceMatches(
  host: typeof admissionScoreSourceHostsTable.$inferSelect,
  manifest: typeof REVIEWED_SOURCE_HOSTS[number],
): boolean {
  return host.evidenceUrl === manifest.evidenceUrl &&
    host.evidenceTitle === manifest.evidenceTitle &&
    host.evidenceExcerpt === manifest.evidenceExcerpt;
}

async function inspectHosts(executor: any, schoolsByCode: Map<string, SchoolRow>) {
  const issues: string[] = [];
  let existingActiveReviewedHosts = 0;
  let hostRowsToBootstrap = 0;
  let legacyEvidenceAttachments = 0;
  for (const manifest of REVIEWED_SOURCE_HOSTS) {
    const school = schoolsByCode.get(manifest.schoolCode);
    if (!school) continue;
    const host = await findSourceHost(executor, school.id, manifest.hostname);
    if (!host) {
      hostRowsToBootstrap += 1;
      continue;
    }
    if (host.status === "pending" || host.status === "disabled") {
      issues.push(`Pre-existing ${host.status} source host ${manifest.hostname} will not be activated or changed.`);
      continue;
    }
    if (host.status !== "active" || !host.verifiedAt) {
      issues.push(`Source host ${manifest.hostname} is not an active verified host; refusing to use it.`);
      continue;
    }
    if (sourceHostEvidenceMatches(host, manifest)) {
      existingActiveReviewedHosts += 1;
      continue;
    }
    const evidenceIsEmpty = !host.evidenceUrl && !host.evidenceTitle && !host.evidenceExcerpt;
    if (manifest.legacyHostCompatibility && evidenceIsEmpty) {
      legacyEvidenceAttachments += 1;
      continue;
    }
    issues.push(`Active source host ${manifest.hostname} has missing or conflicting reviewed evidence.`);
  }
  return { issues, existingActiveReviewedHosts, hostRowsToBootstrap, legacyEvidenceAttachments };
}

async function inspectScores(executor: any, resolution: CatalogResolution, hostIds: Map<string, string>) {
  let scoreRowsAlreadyPresent = 0;
  let scoreRowsToInsert = 0;
  let scoreRowsToEnrich = 0;
  const issues: string[] = [];
  for (const seed of ADMISSION_SCORE_SEEDS) {
    const program = resolution.programsBySeedKey.get(`${seed.schoolCode}:${seed.programCode}`);
    const school = resolution.schoolsByCode.get(seed.schoolCode);
    const hostId = hostIds.get(`${seed.schoolCode}:${new URL(seed.source.url).hostname.toLowerCase()}`);
    if (!program || !school) continue;
    const rows = await executor
      .select()
      .from(admissionScoresTable)
      .where(and(
        eq(admissionScoresTable.schoolId, school.id),
        eq(admissionScoresTable.programId, program.id),
        eq(admissionScoresTable.admissionYear, seed.admissionYear),
        eq(admissionScoresTable.scoreType, seed.scoreType),
        eq(admissionScoresTable.methodCode, seed.methodCode),
        scoreCombinationFilter(seed),
      ))
      .limit(2);
    if (rows.length > 1) {
      issues.push(`Duplicate existing ${seed.scoreType}/${seed.methodCode} rows for ${seed.schoolCode}/${seed.programCode}/${seed.admissionYear}.`);
      continue;
    }
    if (!rows[0]) {
      scoreRowsToInsert += 1;
      continue;
    }
    if (!hostId || !matchesImmutableScore(rows[0], seed, hostId)) {
      issues.push(`Existing ${seed.scoreType}/${seed.methodCode} row for ${seed.schoolCode}/${seed.programCode}/${seed.admissionYear} conflicts with the curated source; it will not be changed.`);
      continue;
    }
    if (rows[0].sourceExcerpt === seed.sourceExcerpt) {
      scoreRowsAlreadyPresent += 1;
    } else if (rows[0].sourceExcerpt === null) {
      scoreRowsToEnrich += 1;
    } else {
      issues.push(`Existing source excerpt conflicts for ${seed.schoolCode}/${seed.programCode}/${seed.admissionYear}/${seed.methodCode}.`);
    }
  }
  return { issues, scoreRowsAlreadyPresent, scoreRowsToInsert, scoreRowsToEnrich };
}

function matchesImmutableScore(
  existing: typeof admissionScoresTable.$inferSelect,
  seed: AdmissionScoreSeed,
  sourceHostId: string,
): boolean {
  return Number(existing.score) === seed.score &&
    Number(existing.scaleMaximum) === seed.scaleMaximum &&
    existing.status === "PUBLISHED" &&
    existing.methodLabel === seed.methodLabel &&
    existing.combinationCode === seed.combinationCode &&
    existing.scoringBasis === seed.scoringBasis &&
    existing.sourceUrl === seed.source.url &&
    existing.sourceTitle === seed.source.title &&
    existing.sourceDate === seed.source.date &&
    existing.sourceHostId === sourceHostId &&
    existing.verifiedAt?.getTime() === REVIEWED_AT.getTime() &&
    existing.permissionToPublish === true &&
    existing.notes === seed.notes;
}

async function preview() {
  assertCuratedManifestValid();
  await assertCatalogTablesReady();
  const resolution = await resolveCatalog(db);
  const hosts = await inspectHosts(db, resolution.schoolsByCode);
  const hostIds = new Map<string, string>();
  for (const manifest of REVIEWED_SOURCE_HOSTS) {
    const school = resolution.schoolsByCode.get(manifest.schoolCode);
    if (!school) continue;
    const host = await findSourceHost(db, school.id, manifest.hostname);
    if (host?.status === "active" && host.verifiedAt) {
      hostIds.set(`${manifest.schoolCode}:${manifest.hostname}`, host.id);
    }
  }
  const scores = await inspectScores(db, resolution, hostIds);
  const plannedProgramKeys = new Set(
    resolution.programsToCreate.map(target => `${target.schoolCode}:${target.programCode}`),
  );
  const scoreRowsBlockedOnProgramCreation = ADMISSION_SCORE_SEEDS.filter(seed =>
    plannedProgramKeys.has(`${seed.schoolCode}:${seed.programCode}`)).length;
  console.log(JSON.stringify({
    mode: "preview",
    readOnly: true,
    sourceSchools: SCHOOLS.length,
    existingSchoolsMatched: resolution.matchedSchools,
    existingProgramsMatched: resolution.matchedPrograms,
    programsToCreateCount: resolution.programsToCreate.length,
    programsToCreate: resolution.programsToCreate,
    scoreRowsInManifest: ADMISSION_SCORE_SEEDS.length,
    scoreRowsBlockedOnProgramCreation,
    existingActiveReviewedHosts: hosts.existingActiveReviewedHosts,
    curatedHostsToBootstrap: hosts.hostRowsToBootstrap,
    legacyHostEvidenceAttachments: hosts.legacyEvidenceAttachments,
    scoreRowsAlreadyPresent: scores.scoreRowsAlreadyPresent,
    scoreRowsToEnrichWithExcerpt: scores.scoreRowsToEnrich,
    scoreRowsToInsert: scores.scoreRowsToInsert,
    issues: [...resolution.issues, ...hosts.issues, ...scores.issues],
  }));
}

async function audit(
  tx: any,
  schoolId: number,
  entityType: string,
  entityId: string,
  action: string,
  beforeJson: unknown,
  afterJson: unknown,
) {
  await tx.insert(auditLogsTable).values({
    schoolId,
    actorUserId: null,
    entityType,
    entityId,
    action,
    beforeJson,
    afterJson,
  });
}

async function resolveReviewedSourceHost(
  tx: any,
  school: SchoolRow,
  manifest: typeof REVIEWED_SOURCE_HOSTS[number],
): Promise<{ id: string; imported: boolean; evidenceAttached: boolean }> {
  const existing = await findSourceHost(tx, school.id, manifest.hostname);
  if (existing) {
    if (existing.status === "pending" || existing.status === "disabled") {
      throw new SafeError(
        `Pre-existing ${existing.status} source host ${manifest.hostname} will not be activated or changed.`,
      );
    }
    if (existing.status !== "active" || !existing.verifiedAt) {
      throw new SafeError(`Source host ${manifest.hostname} is not active and verified; refusing seed.`);
    }
    if (sourceHostEvidenceMatches(existing, manifest)) {
      return { id: existing.id, imported: false, evidenceAttached: false };
    }

    const evidenceIsEmpty = !existing.evidenceUrl && !existing.evidenceTitle && !existing.evidenceExcerpt;
    if (!manifest.legacyHostCompatibility || !evidenceIsEmpty) {
      throw new SafeError(`Active source host ${manifest.hostname} has missing or conflicting reviewed evidence.`);
    }
    const [updated] = await tx
      .update(admissionScoreSourceHostsTable)
      .set({
        evidenceUrl: manifest.evidenceUrl,
        evidenceTitle: manifest.evidenceTitle,
        evidenceExcerpt: manifest.evidenceExcerpt,
        verifiedBy: existing.verifiedBy ?? REVIEWED_BY,
      })
      .where(and(
        eq(admissionScoreSourceHostsTable.id, existing.id),
        eq(admissionScoreSourceHostsTable.schoolId, school.id),
        eq(admissionScoreSourceHostsTable.status, "active"),
      ))
      .returning();
    if (!updated) {
      throw new SafeError(`Legacy reviewed host ${manifest.hostname} changed concurrently; refusing seed.`);
    }
    await audit(
      tx,
      school.id,
      "admission_source_host",
      updated.id,
      "curated_evidence_attached",
      existing,
      {
        ...updated,
        evidenceDate: manifest.evidenceDate,
        reviewedAt: REVIEWED_AT.toISOString(),
        reviewMode: "curated-development-fixture",
      },
    );
    return { id: updated.id, imported: false, evidenceAttached: true };
  }

  const [inserted] = await tx
    .insert(admissionScoreSourceHostsTable)
    .values({
      schoolId: school.id,
      hostname: manifest.hostname,
      status: "active",
      evidenceUrl: manifest.evidenceUrl,
      evidenceTitle: manifest.evidenceTitle,
      evidenceExcerpt: manifest.evidenceExcerpt,
      verifiedAt: REVIEWED_AT,
      verifiedBy: REVIEWED_BY,
    })
    .returning();
  if (!inserted) {
    throw new SafeError(`Curated source host ${manifest.hostname} could not be registered safely.`);
  }
  await audit(
    tx,
    school.id,
    "admission_source_host",
    inserted.id,
    "curated_review_imported",
    null,
    {
      ...inserted,
      evidenceDate: manifest.evidenceDate,
      reviewedAt: REVIEWED_AT.toISOString(),
      reviewMode: "curated-development-fixture",
    },
  );
  return { id: inserted.id, imported: true, evidenceAttached: false };
}

function assertResolutionReady(resolution: CatalogResolution) {
  if (resolution.issues.length > 0 || resolution.matchedSchools !== SCHOOLS.length) {
    throw new SafeError(
      `${resolution.issues.join(" ")} Existing schools and programs must match exactly before missing source-listed programs can be added; no existing program will be changed.`,
    );
  }
  const targets = new Set(ADMISSION_SCORE_SEEDS.map(seed => `${seed.schoolCode}:${seed.programCode}`));
  const planned = new Set(resolution.programsToCreate.map(target => `${target.schoolCode}:${target.programCode}`));
  if (resolution.programsBySeedKey.size + planned.size !== targets.size) {
    throw new SafeError("One or more source-listed programs could not be resolved or safely planned; no data was changed.");
  }
}

async function applyDevelopment() {
  assertCuratedManifestValid();
  await assertCatalogTablesReady();
  await assertDevelopmentDatabase();
  const counts = await db.transaction(async tx => {
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${REVIEW_LOCK}))`);

    const resolution = await resolveCatalog(tx);
    assertResolutionReady(resolution);

    let programsCreated = 0;
    for (const target of resolution.programsToCreate) {
      const school = resolution.schoolsByCode.get(target.schoolCode);
      if (!school) {
        throw new SafeError(`Missing exact existing school ${target.schoolCode}; refusing to create a program.`);
      }
      const existing = await tx
        .select({
          id: programsTable.id,
          schoolId: programsTable.schoolId,
          programCode: programsTable.programCode,
          programName: programsTable.programName,
        })
        .from(programsTable)
        .where(and(
          eq(programsTable.schoolId, school.id),
          eq(programsTable.programCode, target.programCode),
        ))
        .limit(2)
        .for("update");
      if (existing.length > 1) {
        throw new SafeError(`Multiple program rows match ${target.schoolCode}/${target.programCode}; refusing seed.`);
      }
      if (existing[0]) {
        if (existing[0].programName !== target.programName) {
          throw new SafeError(
            `Existing program ${target.schoolCode}/${target.programCode} has a name mismatch; refusing to modify it.`,
          );
        }
        resolution.programsBySeedKey.set(`${target.schoolCode}:${target.programCode}`, existing[0]);
        continue;
      }
      const [inserted] = await tx
        .insert(programsTable)
        .values({
          schoolId: school.id,
          programCode: target.programCode,
          programName: target.programName,
          degreeLevel: "Đại học",
          status: "active",
        })
        .onConflictDoNothing()
        .returning({
          id: programsTable.id,
          schoolId: programsTable.schoolId,
          programCode: programsTable.programCode,
          programName: programsTable.programName,
        });
      const resolvedRows = inserted
        ? [inserted]
        : await tx
            .select({
              id: programsTable.id,
              schoolId: programsTable.schoolId,
              programCode: programsTable.programCode,
              programName: programsTable.programName,
            })
            .from(programsTable)
            .where(and(
              eq(programsTable.schoolId, school.id),
              eq(programsTable.programCode, target.programCode),
            ))
            .limit(2);
      if (resolvedRows.length !== 1 || resolvedRows[0].programName !== target.programName) {
        throw new SafeError(
          `Program ${target.schoolCode}/${target.programCode} could not be inserted or resolved with the exact source-listed name.`,
        );
      }
      const resolved = resolvedRows[0];
      resolution.programsBySeedKey.set(`${target.schoolCode}:${target.programCode}`, resolved);
      if (inserted) {
        await audit(
          tx,
          school.id,
          "program",
          inserted.id,
          "curated_source_imported",
          null,
          inserted,
        );
        programsCreated += 1;
      }
    }

    const missingProgramTargets = resolution.programsToCreate.length;
    const hostIds = new Map<string, string>();
    let curatedHostsRegistered = 0;
    let legacyHostEvidenceAttached = 0;
    for (const manifest of REVIEWED_SOURCE_HOSTS) {
      const school = resolution.schoolsByCode.get(manifest.schoolCode);
      if (!school) {
        throw new SafeError(`Missing exact existing school ${manifest.schoolCode}; refusing seed.`);
      }
      const host = await resolveReviewedSourceHost(tx, school, manifest);
      if (host.imported) curatedHostsRegistered += 1;
      if (host.evidenceAttached) legacyHostEvidenceAttached += 1;
      hostIds.set(`${manifest.schoolCode}:${manifest.hostname}`, host.id);
    }

    let scoreRowsInserted = 0;
    let scoreRowsEnriched = 0;
    let scoreRowsAlreadyPresent = 0;
    for (const seed of ADMISSION_SCORE_SEEDS) {
      const school = resolution.schoolsByCode.get(seed.schoolCode);
      const program = resolution.programsBySeedKey.get(`${seed.schoolCode}:${seed.programCode}`);
      const hostname = new URL(seed.source.url).hostname.toLowerCase();
      const sourceHostId = hostIds.get(`${seed.schoolCode}:${hostname}`);
      if (!school || !program || !sourceHostId) {
        throw new SafeError(`A sourced school, program, or reviewed source host is missing for ${seed.programCode}.`);
      }

      const existingRows = await tx
        .select()
        .from(admissionScoresTable)
        .where(and(
          eq(admissionScoresTable.schoolId, school.id),
          eq(admissionScoresTable.programId, program.id),
          eq(admissionScoresTable.admissionYear, seed.admissionYear),
          eq(admissionScoresTable.scoreType, seed.scoreType),
          eq(admissionScoresTable.methodCode, seed.methodCode),
          scoreCombinationFilter(seed),
        ))
        .limit(2)
        .for("update");
      if (existingRows.length > 1) {
        throw new SafeError(`Duplicate ${seed.scoreType}/${seed.methodCode} rows exist for ${seed.programCode}; refusing seed.`);
      }
      const existing = existingRows[0];
      if (existing) {
        if (!matchesImmutableScore(existing, seed, sourceHostId)) {
          throw new SafeError(
            `An existing ${seed.scoreType}/${seed.methodCode} score row for ${seed.programCode}/${seed.admissionYear} conflicts with this source; it was not changed.`,
          );
        }
        if (existing.sourceExcerpt === seed.sourceExcerpt) {
          scoreRowsAlreadyPresent += 1;
          continue;
        }
        if (existing.sourceExcerpt !== null) {
          throw new SafeError(
            `An existing source excerpt for ${seed.programCode}/${seed.admissionYear}/${seed.methodCode} conflicts with the reviewed excerpt; it was not changed.`,
          );
        }
        const [updated] = await tx
          .update(admissionScoresTable)
          .set({ sourceExcerpt: seed.sourceExcerpt })
          .where(and(
            eq(admissionScoresTable.id, existing.id),
            isNull(admissionScoresTable.sourceExcerpt),
          ))
          .returning();
        if (!updated) {
          throw new SafeError(`Score row ${seed.programCode}/${seed.admissionYear} changed concurrently; refusing excerpt update.`);
        }
        await audit(
          tx,
          school.id,
          "admission_score",
          updated.id,
          "curated_source_excerpt_added",
          existing,
          updated,
        );
        scoreRowsEnriched += 1;
        continue;
      }

      const [inserted] = await tx
        .insert(admissionScoresTable)
        .values({
          schoolId: school.id,
          programId: program.id,
          admissionYear: seed.admissionYear,
          scoreType: seed.scoreType,
          methodCode: seed.methodCode,
          methodLabel: seed.methodLabel,
          combinationCode: seed.combinationCode,
          scaleMaximum: String(seed.scaleMaximum),
          scoringBasis: seed.scoringBasis,
          score: String(seed.score),
          status: "PUBLISHED",
          sourceUrl: seed.source.url,
          sourceTitle: seed.source.title,
          sourceDate: seed.source.date,
          sourceExcerpt: seed.sourceExcerpt,
          sourceHostId,
          verifiedAt: REVIEWED_AT,
          verifiedBy: REVIEWED_BY,
          permissionToPublish: true,
          notes: seed.notes,
        })
        .returning();
      if (!inserted) {
        throw new SafeError(`Source-backed score row for ${seed.programCode}/${seed.admissionYear} could not be inserted.`);
      }
      await audit(
        tx,
        school.id,
        "admission_score",
        inserted.id,
        "curated_source_imported",
        null,
        inserted,
      );
      scoreRowsInserted += 1;
    }

    return {
      programsCreated,
      programsPlannedBeforeApply: missingProgramTargets,
      curatedHostsRegistered,
      legacyHostEvidenceAttached,
      scoreRowsInserted,
      scoreRowsEnriched,
      scoreRowsAlreadyPresent,
    };
  });
  console.log(JSON.stringify({
    mode: "apply-development",
    sourceSchools: SCHOOLS.length,
    scoreRowsInManifest: ADMISSION_SCORE_SEEDS.length,
    ...counts,
  }));
}

async function main() {
  const mode = assertMode();
  if (mode === "--preview") await preview();
  else await applyDevelopment();
}

main()
  .catch(error => {
    if (error instanceof SafeError) {
      console.error(error.message);
    } else {
      console.error("Admission-score source operation failed; database details were withheld.");
    }
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end().catch(() => undefined);
  });