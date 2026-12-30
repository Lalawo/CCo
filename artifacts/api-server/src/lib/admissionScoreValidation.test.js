import assert from "node:assert/strict";
import test from "node:test";
import {
  CompareAdmissionCutoffsQueryParams,
  CreateSchoolAdmissionSourceHostBody,
  CreateSchoolAdmissionSourceHostParams,
  CreateSchoolAdmissionScoreBody,
  CreateSchoolAdmissionScoreParams,
  ListAdmissionScoresQueryParams,
  ListAdmissionScoresResponse,
  ListSchoolAdmissionScoresParams,
  ListSchoolAdmissionScoresQueryParams,
  ListSchoolAdmissionSourceHostsParams,
  ListSchoolAdmissionSourceHostsResponse,
  ReviewSchoolAdmissionSourceHostBody,
  ReviewSchoolAdmissionSourceHostParams,
  ReviewSchoolAdmissionScoreBody,
  UpdateSchoolAdmissionScoreBody,
  UpdateSchoolAdmissionScoreParams,
} from "@workspace/api-zod";
import {
  editorScoreFiltersSchema,
  publicScoreFiltersSchema,
  scoreRecordInputSchema,
  scoreReviewInputSchema,
  sourceHostRegistrationSchema,
  sourceHostReviewSchema,
} from "./admissionScoreValidation.ts";

test("public query schema accepts all documented filters and applies bounded pagination defaults", () => {
  const parsed = publicScoreFiltersSchema.parse({
    schoolId: "14",
    programId: "496f0ac3-bfe4-4a2b-96bc-15db6789c5b8",
    search: "  kỹ thuật  ",
    year: "2025",
    methodCode: "THPT",
    combinationCode: "A00",
    type: "CUTOFF",
  });
  assert.equal(parsed.page, 1);
  assert.equal(parsed.limit, 20);
  assert.equal(parsed.search, "kỹ thuật");
  assert.equal(parsed.schoolId, 14);
  assert.equal(parsed.methodCode, "THPT");
  assert.equal(parsed.type, "CUTOFF");
});

test("public and editor query schemas reject unknown, malformed and unbounded filters", () => {
  assert.equal(publicScoreFiltersSchema.safeParse({ limit: "101" }).success, false);
  assert.equal(publicScoreFiltersSchema.safeParse({ page: "0" }).success, false);
  assert.equal(publicScoreFiltersSchema.safeParse({ page: "10001" }).success, false);
  assert.equal(publicScoreFiltersSchema.safeParse({ year: "2026x" }).success, false);
  assert.equal(publicScoreFiltersSchema.safeParse({ methodCode: "thpt" }).success, false);
  assert.equal(publicScoreFiltersSchema.safeParse({ extra: "unexpected" }).success, false);
  assert.equal(editorScoreFiltersSchema.safeParse({ schoolId: "14" }).success, false);
  assert.equal(editorScoreFiltersSchema.safeParse({ combinationCode: "A/00" }).success, false);
});

test("score input accepts scales such as 1200 while checking dates, ranges, provenance pairing and protected fields", () => {
  const body = {
    programId: "496f0ac3-bfe4-4a2b-96bc-15db6789c5b8",
    admissionYear: 2025,
    scoreType: "CUTOFF",
    methodCode: "DGNL",
    methodLabel: "Đánh giá năng lực",
    combinationCode: null,
    scaleMaximum: 1200,
    scoringBasis: "Tổng điểm bài thi đánh giá năng lực",
    score: 1010,
    sourceUrl: "https://admissions.example.edu.vn/notice",
    sourceTitle: "Official notice",
    sourceDate: "2025-06-30",
    sourceExcerpt: "The official notice lists the score.",
  };
  assert.equal(scoreRecordInputSchema.safeParse(body).success, true);
  assert.equal(scoreRecordInputSchema.safeParse({ ...body, sourceDate: "2025-02-30" }).success, false);
  assert.equal(scoreRecordInputSchema.safeParse({ ...body, score: 1201 }).success, false);
  assert.equal(scoreRecordInputSchema.safeParse({ ...body, score: 1.2345 }).success, false);
  assert.equal(scoreRecordInputSchema.safeParse({ ...body, score: 1.234 }).success, true);
  assert.equal(scoreRecordInputSchema.safeParse({ ...body, sourceUrl: null, sourceTitle: "Official notice" }).success, false);
  assert.equal(scoreRecordInputSchema.safeParse({ ...body, status: "PUBLISHED" }).success, false);
  assert.equal(scoreRecordInputSchema.safeParse({ ...body, permissionToPublish: true }).success, false);
  assert.equal(scoreRecordInputSchema.safeParse({ ...body, sourceExcerpt: "   " }).success, false);
});

test("host registration requires safe exact-host evidence and permits only platform review actions", () => {
  const body = {
    hostname: "  admissions.example.edu.vn ",
    evidenceUrl: "https://www.example.edu.vn/admissions",
    evidenceTitle: "Admissions domain ownership",
    evidenceExcerpt: "The official university admissions page is hosted on this domain.",
  };
  assert.equal(sourceHostRegistrationSchema.safeParse(body).success, true);
  assert.equal(sourceHostRegistrationSchema.safeParse({ ...body, hostname: "*.example.edu.vn" }).success, false);
  assert.equal(sourceHostRegistrationSchema.safeParse({ ...body, hostname: "127.0.0.1" }).success, false);
  assert.equal(sourceHostRegistrationSchema.safeParse({ ...body, evidenceUrl: "http://www.example.edu.vn" }).success, false);
  assert.equal(sourceHostRegistrationSchema.safeParse({ ...body, evidenceUrl: "https://localhost/" }).success, false);
  assert.equal(sourceHostRegistrationSchema.safeParse({ ...body, unchecked: true }).success, false);
  assert.equal(sourceHostReviewSchema.safeParse({ action: "approve" }).success, true);
  assert.equal(sourceHostReviewSchema.safeParse({ action: "disable" }).success, true);
  assert.equal(sourceHostReviewSchema.safeParse({ action: "delete" }).success, false);
});

test("review input cannot introduce caller-supplied verification timestamps or actors", () => {
  const review = {
    status: "PUBLISHED",
    permissionToPublish: true,
    verifiedOfficialSource: true,
    expectedRevision: "496f0ac3-bfe4-4a2b-96bc-15db6789c5b8",
  };
  assert.equal(scoreReviewInputSchema.safeParse(review).success, true);
  assert.equal(scoreReviewInputSchema.safeParse({ ...review, verifiedAt: "2025-01-01" }).success, false);
  assert.equal(scoreReviewInputSchema.safeParse({ ...review, verifiedBy: "caller" }).success, false);
});

test("generated API query, body, and path schemas are validated alongside strict policy schemas", () => {
  const publicQuery = { page: "2", limit: "25", schoolId: "14", type: "CUTOFF" };
  assert.equal(ListAdmissionScoresQueryParams.safeParse(publicQuery).success, true);
  assert.equal(publicScoreFiltersSchema.safeParse({ ...publicQuery, extra: "stripped by generated schema" }).success, false);
  assert.equal(CompareAdmissionCutoffsQueryParams.safeParse({ ids: `${"a".repeat(36)},${"b".repeat(36)}` }).success, true);

  const editorPath = { schoolId: "14" };
  const recordPath = { ...editorPath, id: "496f0ac3-bfe4-4a2b-96bc-15db6789c5b8" };
  assert.equal(ListSchoolAdmissionScoresParams.safeParse(editorPath).success, true);
  assert.equal(ListSchoolAdmissionScoresQueryParams.safeParse({ page: "1", limit: "20" }).success, true);
  assert.equal(CreateSchoolAdmissionScoreParams.safeParse(editorPath).success, true);
  assert.equal(UpdateSchoolAdmissionScoreParams.safeParse(recordPath).success, true);

  const body = {
    programId: recordPath.id,
    admissionYear: 2025,
    scoreType: "CUTOFF",
    methodCode: "THPT",
    methodLabel: "THPT",
    scaleMaximum: 1200.001,
    scoringBasis: "THPT_TOTAL",
    score: 1010.123,
    sourceUrl: "https://admissions.example.edu.vn/notice",
    sourceTitle: "Official notice",
    sourceDate: "2025-08-22",
    sourceExcerpt: "Official published cutoff scores are listed in the notice.",
  };
  assert.equal(CreateSchoolAdmissionScoreBody.safeParse(body).success, true);
  assert.equal(UpdateSchoolAdmissionScoreBody.safeParse(body).success, true);
  assert.equal(scoreRecordInputSchema.safeParse({ ...body, verifiedAt: "2025-08-22" }).success, false);
  assert.equal(CreateSchoolAdmissionScoreBody.safeParse({ ...body, verifiedAt: "2025-08-22" }).success, true);
  assert.equal(body.sourceExcerpt.length > 0, true);
  assert.equal(ReviewSchoolAdmissionScoreBody.safeParse({
    status: "PUBLISHED", permissionToPublish: true, verifiedOfficialSource: true,
    expectedRevision: recordPath.id,
  }).success, true);
  assert.equal(scoreRecordInputSchema.safeParse({ ...body, sourceDate: "2025-02-30" }).success, false);
  assert.equal(ListSchoolAdmissionSourceHostsParams.safeParse(editorPath).success, true);
  assert.equal(CreateSchoolAdmissionSourceHostParams.safeParse(editorPath).success, true);
  assert.equal(ReviewSchoolAdmissionSourceHostParams.safeParse(recordPath).success, true);
  const hostInput = {
    hostname: "admissions.example.edu.vn",
    evidenceUrl: "https://www.example.edu.vn/admissions",
    evidenceTitle: "Official admissions site",
    evidenceExcerpt: "Host listed as official by the university.",
  };
  assert.equal(CreateSchoolAdmissionSourceHostBody.safeParse(hostInput).success, true);
  assert.equal(ReviewSchoolAdmissionSourceHostBody.safeParse({ action: "approve" }).success, true);
  assert.equal(ReviewSchoolAdmissionSourceHostBody.safeParse({ action: "disable" }).success, true);
});

test("generated response schemas accept serialized record dates and coerce them to Date values", () => {
  const response = ListAdmissionScoresResponse.safeParse({
    data: [{
      id: "496f0ac3-bfe4-4a2b-96bc-15db6789c5b8",
      revision: "bb8e4a5a-ab53-4601-9ae3-d6e6c0cf7bd9",
      schoolId: 14,
      schoolName: "Example University",
      programId: "0cb623f5-1c25-4e7a-8df4-a603eed5d94b",
      programCode: "1234567",
      programName: "Example program",
      admissionCycleId: "3f1c2a90-0d5e-4a55-9a53-0d6f2f0f7a11",
      publicationScope: "SPECIFIC_CYCLE",
      admissionYear: 2025,
      scoreType: "CUTOFF",
      methodCode: "THPT",
      methodLabel: "THPT",
      combinationCode: null,
      scaleMaximum: 30.123,
      scoringBasis: "THPT_TOTAL",
      score: 25.123,
      status: "PUBLISHED",
      sourceUrl: "https://admissions.example.edu.vn/notice",
      sourceTitle: "Official notice",
      sourceDate: "2025-08-22",
      sourceExcerpt: "Official notice excerpt.",
      verifiedAt: new Date("2025-08-23T00:00:00.000Z"),
      updatedAt: new Date("2025-08-23T00:00:00.000Z"),
      permissionToPublish: true,
      notes: null,
    }],
    page: 1,
    limit: 20,
    total: 1,
  });
  assert.equal(response.success, true);
  if (response.success) {
    assert.equal(response.data.data[0].sourceDate instanceof Date, true);
    assert.equal(response.data.data[0].verifiedAt instanceof Date, true);
  }
  const hosts = ListSchoolAdmissionSourceHostsResponse.safeParse({
    data: [{
      id: "496f0ac3-bfe4-4a2b-96bc-15db6789c5b8",
      schoolId: 14,
      hostname: "admissions.example.edu.vn",
      status: "pending",
      evidenceUrl: "https://www.example.edu.vn/admissions",
      evidenceTitle: "Official admissions site",
      evidenceExcerpt: "Host ownership excerpt.",
      verifiedAt: null,
      verifiedBy: null,
      createdAt: "2025-08-23T00:00:00.000Z",
      audit: [{
        id: "bb8e4a5a-ab53-4601-9ae3-d6e6c0cf7bd9",
        actorUserId: "admin-1",
        action: "registered",
        beforeJson: null,
        afterJson: { id: "496f0ac3-bfe4-4a2b-96bc-15db6789c5b8", status: "pending" },
        createdAt: "2025-08-23T00:00:00.000Z",
      }],
    }],
    total: 1,
  });
  assert.equal(hosts.success, true);
});