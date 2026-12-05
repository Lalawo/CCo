import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";

const enabled = process.env.DISCOVERY_CONTENT_REAL_DB_TEST === "1";

test("CMS transactions gate publication, retract on edit, detect stale versions, and retain audit history", {
  skip: !enabled,
}, async () => {
  assert.equal(process.env.NODE_ENV, "development", "CMS DB integration tests require NODE_ENV=development");
  assert.ok(process.env.DATABASE_URL, "CMS DB integration tests require DATABASE_URL");
  assert.equal(Boolean(process.env.REPLIT_DEPLOYMENT), false, "CMS DB integration tests are disabled in deployments");

  const { pool } = await import("@workspace/db");
  const client = await pool.connect();
  let transactionStarted = false;
  try {
    const result = await client.query("SELECT current_database() AS name");
    assert.equal(
      /(^|[_-])(prod|production)([_-]|$)/i.test(result.rows[0].name),
      false,
      "refusing to run CMS integration tests against a production-named database",
    );
    await client.query("BEGIN");
    transactionStarted = true;

    const { drizzle } = await import("drizzle-orm/node-postgres");
    const {
      admissionScoreSourceHostsTable,
      discoveryContentHistoryTable,
      discoveryContentRecordsTable,
      jobIndustriesTable,
      programsTable,
      schoolsTable,
    } = await import("@workspace/db");
    const transactionDb = drizzle(client, {
      schema: {
        admissionScoreSourceHostsTable,
        discoveryContentHistoryTable,
        discoveryContentRecordsTable,
        jobIndustriesTable,
        programsTable,
        schoolsTable,
      },
    });
    const rollbackOnlyDb = new Proxy(transactionDb, {
      get(target, property) {
        if (property === "transaction") {
          return async callback => callback(transactionDb);
        }
        const value = Reflect.get(target, property, target);
        return typeof value === "function" ? value.bind(target) : value;
      },
    });
    const service = await import("./discovery-content.ts");
    const validation = await import("./discovery-content-validation.ts");
    const actor = `cms-test-${randomUUID()}`;
    const [testSchool] = await rollbackOnlyDb.select({ id: schoolsTable.id }).from(schoolsTable).limit(1);
    assert.ok(testSchool, "development DB needs a school row for school-scoped admission-news tests");
    const editorial = {
      kind: "explore-guide",
      title: "Temporary CMS integration item",
      summary: "",
      body: "",
      schoolId: null,
      year: null,
      sourceUrl: "",
      tags: ["integration-test"],
      metadata: { tool: "schools" },
    };
    const quota = {
      kind: "quota",
      title: "Temporary admission proof gate item",
      summary: "",
      body: "",
      schoolId: null,
      year: 2025,
      sourceUrl: "https://example.edu.vn/admissions/quota",
      tags: [],
      metadata: { value: "100", programCode: "T-TEST", methodCode: "T-TEST" },
    };

    await assert.rejects(
      service.createDiscoveryContent({ ...editorial, schoolId: 0 }, actor, rollbackOnlyDb),
      validation.DiscoveryContentValidationError,
    );
    await assert.rejects(
      service.createDiscoveryContent({
        ...editorial,
        kind: "industry-guide",
        metadata: { industrySlug: `cms-missing-${randomUUID()}` },
      }, actor, rollbackOnlyDb),
      validation.DiscoveryContentValidationError,
    );

    const makeCareerArticle = (kind, careerSection, libraryId) => ({
      kind,
      title: `Temporary ${kind} general-scope article ${randomUUID()}`,
      summary: "Rollback-only editorial scope regression.",
      body: "A career library article with a reserved editorial scope.",
      schoolId: null,
      year: null,
      sourceUrl: "",
      tags: ["general-scope-test"],
      metadata: {
        industrySlug: "general",
        contentType: "article",
        careerSection,
        ...(libraryId ? { libraryId } : {}),
        ...(kind === "major-guide" ? { programCode: "GENERAL-TEST" } : {}),
        ...(kind === "career-path" ? {
          steps: JSON.stringify(["Tìm hiểu thông tin.", "Thử một bước nhỏ."]),
        } : {}),
      },
    });
    for (const [kind, careerSection] of [
      ["industry-guide", "industry"],
      ["career-path", "roadmap"],
    ]) {
      const careerArticle = makeCareerArticle(kind, careerSection);
      const careerArticleCreated = await service.createDiscoveryContent(careerArticle, actor, rollbackOnlyDb);
      assert.equal(careerArticleCreated.kind, kind);
      assert.equal(careerArticleCreated.metadata.industrySlug, "general");
      const careerArticleUpdated = await service.updateDiscoveryContent(careerArticleCreated.id, {
        ...careerArticle,
        expectedVersion: careerArticleCreated.version,
        title: `${careerArticle.title} updated`,
      }, actor, rollbackOnlyDb);
      assert.equal(careerArticleUpdated.kind, kind);
      assert.equal(careerArticleUpdated.metadata.industrySlug, "general");
      assert.equal(careerArticleUpdated.version, careerArticleCreated.version + 1);
    }

    const invalidGeneralMetadata = [
      {
        label: "missing content type",
        metadata: { industrySlug: "general", careerSection: "industry" },
      },
      {
        label: "invalid career section",
        metadata: { industrySlug: "general", contentType: "article", careerSection: "not-a-section" },
      },
      {
        label: "question content type",
        metadata: { industrySlug: "general", contentType: "question", careerSection: "industry" },
      },
    ];
    for (const kind of ["industry-guide", "career-path"]) {
      const validRecord = await service.createDiscoveryContent(
        makeCareerArticle(kind, "industry"),
        actor,
        rollbackOnlyDb,
      );
      for (const invalid of invalidGeneralMetadata) {
        const invalidContent = {
          ...makeCareerArticle(kind, "industry"),
          metadata: {
            ...invalid.metadata,
            ...(kind === "career-path" ? {
              steps: JSON.stringify(["Tìm hiểu thông tin.", "Thử một bước nhỏ."]),
            } : {}),
          },
        };
        assert.equal(
          validation.discoveryContentInputSchema.safeParse(invalidContent).success,
          false,
          `${kind} should reject reserved general scope with ${invalid.label}`,
        );
        assert.equal(
          validation.discoveryContentUpdateSchema.safeParse({
            ...invalidContent,
            expectedVersion: validRecord.version,
          }).success,
          false,
          `${kind} update should reject reserved general scope with ${invalid.label}`,
        );
        await assert.rejects(
          service.createDiscoveryContent(invalidContent, actor, rollbackOnlyDb),
          validation.DiscoveryContentValidationError,
        );
        await assert.rejects(
          service.updateDiscoveryContent(validRecord.id, {
            ...invalidContent,
            expectedVersion: validRecord.version,
          }, actor, rollbackOnlyDb),
          validation.DiscoveryContentValidationError,
        );
      }
    }

    const collisionLibraryId = `career-library-${randomUUID()}`;
    const firstEditionInput = makeCareerArticle("industry-guide", "industry", collisionLibraryId);
    const firstEdition = await service.createDiscoveryContent(firstEditionInput, actor, rollbackOnlyDb);
    const duplicateEditionInput = makeCareerArticle("career-path", "roadmap", collisionLibraryId);
    await assert.rejects(
      service.createDiscoveryContent(duplicateEditionInput, actor, rollbackOnlyDb),
      /CMS edition already exists/i,
    );

    const updateCandidateInput = makeCareerArticle(
      "major-guide",
      "major",
      `career-library-${randomUUID()}`,
    );
    const updateCandidate = await service.createDiscoveryContent(updateCandidateInput, actor, rollbackOnlyDb);
    await assert.rejects(
      service.updateDiscoveryContent(updateCandidate.id, {
        ...duplicateEditionInput,
        expectedVersion: updateCandidate.version,
        title: "Attempted duplicate career article update",
      }, actor, rollbackOnlyDb),
      /CMS edition already exists/i,
    );
    const updateCandidateAfterConflict = (await service.listAdminDiscoveryContent(rollbackOnlyDb))
      .find(record => record.id === updateCandidate.id);
    assert.ok(updateCandidateAfterConflict);
    assert.equal(updateCandidateAfterConflict.version, updateCandidate.version);
    assert.equal(updateCandidateAfterConflict.metadata.libraryId, updateCandidateInput.metadata.libraryId);

    const approvedFirstEdition = await service.reviewDiscoveryContent(firstEdition.id, {
      expectedVersion: firstEdition.version,
      decision: "approved",
    }, actor, rollbackOnlyDb);
    const publishedFirstEdition = await service.setDiscoveryContentPublication(firstEdition.id, {
      expectedVersion: approvedFirstEdition.version,
      status: "published",
    }, actor, rollbackOnlyDb);
    const withdrawnFirstEdition = await service.setDiscoveryContentPublication(firstEdition.id, {
      expectedVersion: publishedFirstEdition.version,
      status: "draft",
    }, actor, rollbackOnlyDb);
    assert.equal(withdrawnFirstEdition.status, "draft");
    await assert.rejects(
      service.createDiscoveryContent(duplicateEditionInput, actor, rollbackOnlyDb),
      /CMS edition already exists/i,
    );
    await service.softDeleteDiscoveryContent(firstEdition.id, withdrawnFirstEdition.version, actor, rollbackOnlyDb);
    const reimportedEdition = await service.createDiscoveryContent(duplicateEditionInput, actor, rollbackOnlyDb);
    assert.equal(reimportedEdition.metadata.libraryId, collisionLibraryId);

    const created = await service.createDiscoveryContent(editorial, actor, rollbackOnlyDb);
    await assert.rejects(
      service.setDiscoveryContentPublication(created.id, { expectedVersion: 1, status: "published" }, actor, rollbackOnlyDb),
      validation.DiscoveryContentValidationError,
    );

    const approved = await service.reviewDiscoveryContent(created.id, {
      expectedVersion: 1,
      decision: "approved",
      notes: "Private editorial review note",
    }, actor, rollbackOnlyDb);
    assert.equal(approved.reviewStatus, "approved");
    assert.equal(approved.verificationStatus, "unverified");
    assert.equal(approved.status, "draft");
    const published = await service.setDiscoveryContentPublication(created.id, {
      expectedVersion: 2,
      status: "published",
    }, actor, rollbackOnlyDb);
    assert.equal(published.status, "published");
    const publicEditorial = (await service.listPublicDiscoveryContent(rollbackOnlyDb)).find(row => row.id === created.id);
    assert.ok(publicEditorial);
    assert.equal(Object.hasOwn(publicEditorial, "reviewNotes"), false);
    assert.equal(Object.hasOwn(publicEditorial, "reviewedBy"), false);
    assert.equal(Object.hasOwn(publicEditorial, "submissionOrigin"), false);
    assert.equal(Object.hasOwn(publicEditorial, "submittedAt"), false);
    assert.equal(Object.hasOwn(publicEditorial, "autoReviewReport"), false);
    assert.equal(Object.hasOwn(publicEditorial, "submitterUserId"), false);
    assert.equal((await service.listPublicDiscoveryContent()).some(row => row.id === created.id), false);

    const edited = await service.updateDiscoveryContent(
      created.id,
      { ...editorial, expectedVersion: 3, title: "Edited CMS item" },
      actor,
      rollbackOnlyDb,
    );
    assert.equal(edited.version, 4);
    assert.equal(edited.status, "draft");
    assert.equal(edited.reviewStatus, "pending");
    assert.equal(edited.verificationStatus, "unverified");
    assert.equal(edited.sourceDate, null);
    assert.equal(edited.sourceLevel, null);
    assert.equal(edited.evidence, null);
    assert.equal(Object.hasOwn(edited, "reviewNotes"), false);
    await assert.rejects(
      service.updateDiscoveryContent(created.id, { ...editorial, expectedVersion: 3 }, actor, rollbackOnlyDb),
      service.DiscoveryContentConflictError,
    );
    assert.equal((await service.listPublicDiscoveryContent(rollbackOnlyDb)).some(row => row.id === created.id), false);
    assert.equal((await service.listPublicDiscoveryContent()).some(row => row.id === created.id), false);

    const editorialHistory = await service.getDiscoveryContentHistory(created.id, rollbackOnlyDb);
    assert.deepEqual(editorialHistory.map(row => row.action), ["created", "reviewed", "published", "edited"]);
    assert.ok(editorialHistory.every(row => row.changedBy === actor));
    assert.equal(editorialHistory[1].snapshot.reviewNotes, "Private editorial review note");

    const deleted = await service.softDeleteDiscoveryContent(created.id, 4, actor, rollbackOnlyDb);
    assert.equal(deleted, undefined);
    assert.equal((await service.listAdminDiscoveryContent(rollbackOnlyDb)).some(row => row.id === created.id), false);
    assert.equal((await service.getDiscoveryContentHistory(created.id, rollbackOnlyDb)).length, 5);

    const admission = await service.createDiscoveryContent(quota, actor, rollbackOnlyDb);
    await assert.rejects(
      service.reviewDiscoveryContent(admission.id, {
        expectedVersion: 1,
        decision: "approved",
      }, actor, rollbackOnlyDb),
      validation.DiscoveryContentValidationError,
    );
    const verified = await service.reviewDiscoveryContent(admission.id, {
      expectedVersion: 1,
      decision: "approved",
      sourceDate: "2025-03-15",
      sourceLevel: "official_document",
      evidence: "Published admission quota notice: 100 seats.",
      notes: "Private verification note",
    }, actor, rollbackOnlyDb);
    assert.equal(verified.verificationStatus, "verified");
    assert.equal(verified.status, "draft");
    const admissionPublished = await service.setDiscoveryContentPublication(admission.id, {
      expectedVersion: 2,
      status: "published",
    }, actor, rollbackOnlyDb);
    assert.equal(admissionPublished.status, "published");
    const publicAdmission = (await service.listPublicDiscoveryContent(rollbackOnlyDb)).find(row => row.id === admission.id);
    assert.ok(publicAdmission);
    assert.equal(Object.hasOwn(publicAdmission, "reviewNotes"), false);
    assert.equal(Object.hasOwn(publicAdmission, "reviewedBy"), false);
    assert.equal((await service.listPublicDiscoveryContent()).some(row => row.id === admission.id), false);
    const admissionEdited = await service.updateDiscoveryContent(admission.id, {
      ...quota,
      expectedVersion: 3,
      title: "Edited admission record",
    }, actor, rollbackOnlyDb);
    assert.equal(admissionEdited.status, "draft");
    assert.equal(admissionEdited.reviewStatus, "pending");
    assert.equal(admissionEdited.verificationStatus, "unverified");
    assert.equal(admissionEdited.sourceDate, null);
    assert.equal(admissionEdited.sourceLevel, null);
    assert.equal(admissionEdited.evidence, null);
    assert.equal((await service.listPublicDiscoveryContent(rollbackOnlyDb)).some(row => row.id === admission.id), false);
    assert.equal((await service.listPublicDiscoveryContent()).some(row => row.id === admission.id), false);

    const newsAdmission = await service.createDiscoveryContent({
      ...editorial,
      kind: "news",
      title: "Temporary news admission evidence gate item",
      sourceUrl: "https://example.edu.vn/admissions/news",
    }, actor, rollbackOnlyDb);
    await assert.rejects(
      service.reviewDiscoveryContent(newsAdmission.id, {
        expectedVersion: 1,
        decision: "approved",
      }, actor, rollbackOnlyDb),
      validation.DiscoveryContentValidationError,
    );
    const verifiedNews = await service.reviewDiscoveryContent(newsAdmission.id, {
      expectedVersion: 1,
      decision: "approved",
      sourceDate: "2025-03-15",
      sourceLevel: "ministry",
      evidence: "Published admission news notice.",
    }, actor, rollbackOnlyDb);
    assert.equal(verifiedNews.verificationStatus, "verified");

    const schoolNews = await service.createSchoolAdmissionNews(testSchool.id, {
      title: "Temporary school-submitted admissions notice",
      summary: "Applications open soon.",
      body: "The official notice describes the current admissions application period.",
      year: 2025,
      sourceUrl: "https://example.invalid/admissions/notice",
      sourceDate: "2025-03-15",
    }, actor, rollbackOnlyDb);
    assert.equal(schoolNews.kind, "news");
    assert.equal(schoolNews.schoolId, testSchool.id);
    assert.equal(schoolNews.submissionOrigin, "school");
    assert.equal(schoolNews.submittedSourceDate, "2025-03-15");
    assert.equal(schoolNews.sourceDate, null);
    assert.equal(schoolNews.reviewStatus, "pending");
    assert.equal(schoolNews.status, "draft");
    assert.equal((await service.listSchoolAdmissionNews(testSchool.id, rollbackOnlyDb)).some(row => row.id === schoolNews.id), true);
    assert.equal((await service.listSchoolAdmissionNews(testSchool.id + 1, rollbackOnlyDb)).some(row => row.id === schoolNews.id), false);
    assert.equal((await service.listPublicDiscoveryContent(rollbackOnlyDb)).some(row => row.id === schoolNews.id), false);
    assert.equal((await service.listPublicDiscoveryContent()).some(row => row.id === schoolNews.id), false);

    const automaticResult = await service.autoReviewSchoolAdmissionNews(schoolNews.id, 1, actor, rollbackOnlyDb);
    assert.equal(automaticResult.result.outcome, "manual_required");
    assert.equal(automaticResult.record.status, "draft");
    assert.equal(automaticResult.record.reviewStatus, "pending");
    assert.equal(automaticResult.record.verificationStatus, "unverified");
    assert.equal(automaticResult.record.reviewMethod, "automatic");
    assert.equal(automaticResult.record.autoReviewReport?.outcome, "manual_required");
    assert.equal(automaticResult.record.sourceDate, null);
    assert.equal(automaticResult.record.evidence, null);

    const schoolSubmissionRowBefore = (await rollbackOnlyDb.select()
      .from(discoveryContentRecordsTable)).find(row => row.id === schoolNews.id);
    const schoolSubmissionHistoryBefore = await service.getDiscoveryContentHistory(schoolNews.id, rollbackOnlyDb);
    assert.ok(schoolSubmissionRowBefore);
    for (const invalidProvenanceUpdate of [
      { schoolId: testSchool.id + 1 },
      { schoolId: null },
      { kind: "explore-guide", metadata: { tool: "schools" } },
    ]) {
      await assert.rejects(
        service.updateDiscoveryContent(schoolNews.id, {
          kind: "news",
          title: "Attempted provenance change",
          summary: "",
          body: "",
          schoolId: testSchool.id,
          year: 2025,
          sourceUrl: "https://example.invalid/admissions/forged-update",
          tags: [],
          metadata: {},
          expectedVersion: 2,
          ...invalidProvenanceUpdate,
        }, actor, rollbackOnlyDb),
        service.DiscoveryContentValidationError,
      );
    }
    const schoolSubmissionRowAfter = (await rollbackOnlyDb.select()
      .from(discoveryContentRecordsTable)).find(row => row.id === schoolNews.id);
    assert.ok(schoolSubmissionRowAfter);
    assert.equal(schoolSubmissionRowAfter.kind, schoolSubmissionRowBefore.kind);
    assert.equal(schoolSubmissionRowAfter.schoolId, schoolSubmissionRowBefore.schoolId);
    assert.equal(schoolSubmissionRowAfter.submissionOrigin, schoolSubmissionRowBefore.submissionOrigin);
    assert.equal(schoolSubmissionRowAfter.submitterUserId, schoolSubmissionRowBefore.submitterUserId);
    assert.equal(schoolSubmissionRowAfter.version, schoolSubmissionRowBefore.version);
    assert.deepEqual(
      await service.getDiscoveryContentHistory(schoolNews.id, rollbackOnlyDb),
      schoolSubmissionHistoryBefore,
    );

    const trustedHostname = `admissions-${randomUUID().slice(0, 8)}.integration.edu.vn`;
    await rollbackOnlyDb.insert(admissionScoreSourceHostsTable).values({
      schoolId: testSchool.id,
      hostname: trustedHostname,
      status: "active",
      evidenceUrl: `https://${trustedHostname}/official-host-registry`,
      evidenceTitle: "Temporary rollback-only reviewed official host",
      evidenceExcerpt: "This entry exists only inside the enclosing rollback-only integration transaction.",
      verifiedAt: new Date(),
      verifiedBy: actor,
    });
    const verifiedSchoolNews = await service.createSchoolAdmissionNews(testSchool.id, {
      title: "Temporary school-submitted admissions notice with verified source",
      summary: "Applications open soon.",
      body: "The official notice describes the current admissions application period.",
      year: 2025,
      sourceUrl: `https://${trustedHostname}/admissions/notice`,
      sourceDate: "2025-03-15",
    }, actor, rollbackOnlyDb);
    const automaticApproval = await service.autoReviewSchoolAdmissionNews(
      verifiedSchoolNews.id,
      1,
      actor,
      rollbackOnlyDb,
      async input => {
        assert.ok(input.trustedHostnames.includes(trustedHostname));
        assert.equal(new URL(input.sourceUrl).hostname, trustedHostname);
        return {
          outcome: "verified",
          reasonCodes: [],
          message: "The source content matched the school submission.",
          checkedAt: "2025-03-16T12:00:00.000Z",
          sourceDate: "2025-03-15",
          evidence: "Verified publication-date evidence from the independently reviewed source.",
        };
      },
    );
    assert.equal(automaticApproval.result.outcome, "approved");
    assert.equal(automaticApproval.record.status, "draft");
    assert.equal(automaticApproval.record.reviewStatus, "approved");
    assert.equal(automaticApproval.record.verificationStatus, "verified");
    assert.equal(automaticApproval.record.sourceDate, "2025-03-15");
    assert.equal(automaticApproval.record.sourceLevel, "official_document");
    assert.equal(automaticApproval.record.evidence, "Verified publication-date evidence from the independently reviewed source.");
    assert.equal(automaticApproval.record.reviewMethod, "automatic");
    assert.equal(automaticApproval.record.autoReviewReport?.outcome, "approved");
    assert.equal(automaticApproval.record.version, 2);
    assert.equal((await service.getDiscoveryContentHistory(verifiedSchoolNews.id, rollbackOnlyDb))
      .map(row => row.action).join(","), "school_submitted,auto_reviewed");
    assert.equal((await service.listPublicDiscoveryContent(rollbackOnlyDb))
      .some(row => row.id === verifiedSchoolNews.id), false);

    const editedSchoolNews = await service.updateSchoolAdmissionNews(testSchool.id, schoolNews.id, {
      title: "Edited school-submitted admissions notice",
      summary: "Updated application dates.",
      body: "The official notice describes the revised admissions application period.",
      year: 2025,
      sourceUrl: "https://example.invalid/admissions/updated-notice",
      sourceDate: "2025-03-16",
      expectedVersion: 2,
    }, actor, rollbackOnlyDb);
    assert.equal(editedSchoolNews.version, 3);
    assert.equal(editedSchoolNews.status, "draft");
    assert.equal(editedSchoolNews.reviewStatus, "pending");
    assert.equal(editedSchoolNews.verificationStatus, "unverified");
    assert.equal(editedSchoolNews.sourceDate, null);
    assert.equal(editedSchoolNews.evidence, null);
    assert.equal(editedSchoolNews.submittedSourceDate, "2025-03-16");
    assert.equal(editedSchoolNews.autoReviewReport, null);
    await assert.rejects(
      service.updateSchoolAdmissionNews(testSchool.id, schoolNews.id, {
        title: "Stale school submission",
        summary: "",
        body: "",
        year: 2025,
        sourceUrl: "https://example.invalid/admissions/stale-notice",
        sourceDate: "2025-03-17",
        expectedVersion: 2,
      }, actor, rollbackOnlyDb),
      service.DiscoveryContentConflictError,
    );
    await assert.rejects(
      service.updateSchoolAdmissionNews(testSchool.id + 1, schoolNews.id, {
        title: "Wrong school",
        summary: "",
        body: "",
        year: 2025,
        sourceUrl: "https://example.invalid/admissions/wrong-school",
        sourceDate: "2025-03-17",
        expectedVersion: 3,
      }, actor, rollbackOnlyDb),
      service.DiscoveryContentNotFoundError,
    );
    await service.softDeleteSchoolAdmissionNews(testSchool.id, schoolNews.id, 3, actor, rollbackOnlyDb);
    assert.equal((await service.listSchoolAdmissionNews(testSchool.id, rollbackOnlyDb)).some(row => row.id === schoolNews.id), false);
    assert.deepEqual(
      (await service.getDiscoveryContentHistory(schoolNews.id, rollbackOnlyDb)).map(row => row.action),
      ["school_submitted", "auto_reviewed", "school_edited", "school_deleted"],
    );
  } finally {
    try {
      if (transactionStarted) await client.query("ROLLBACK");
    } finally {
      client.release();
    }
  }
});