import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  AutoReviewAdminDiscoveryContentBody,
  CreateSchoolAdmissionNewsBody,
  UpdateAdminDiscoveryContentParams,
  UpdateSchoolAdmissionNewsBody,
} from "../../../../lib/api-zod/src/generated/api.ts";
import {
  assertDiscoveryContentPublicationAllowed,
  discoveryContentInputSchema,
  discoveryContentAutoReviewSchema,
  discoveryContentReviewSchema,
  discoveryContentUpdateSchema,
  isDiscoveryAdmissionKind,
  safeContentUrl,
  schoolAdmissionNewsInputSchema,
  schoolAdmissionNewsUpdateSchema,
} from "./discovery-content-validation.ts";

function validContent(overrides = {}) {
  return {
    kind: "news",
    title: "Admission announcement",
    summary: "",
    body: "",
    schoolId: null,
    year: null,
    sourceUrl: "",
    tags: [],
    metadata: {},
    ...overrides,
  };
}

function validUpdate(kind, metadata, overrides = {}) {
  return {
    ...validContent({ kind, metadata, ...overrides }),
    expectedVersion: 1,
  };
}

test("strict CMS input accepts only safe URLs, canonical identifiers, and unique tags", () => {
  assert.equal(discoveryContentInputSchema.safeParse(validContent()).success, true);
  assert.equal(safeContentUrl("https://example.edu.vn/admission"), true);
  assert.equal(safeContentUrl("http://user:password@example.edu.vn/"), false);
  assert.equal(safeContentUrl("javascript:alert(1)"), false);
  assert.equal(discoveryContentInputSchema.safeParse(validContent({
    sourceUrl: "https://name:secret@example.edu.vn/",
  })).success, false);
  assert.equal(discoveryContentInputSchema.safeParse(validContent({
    tags: ["same", "same"],
  })).success, false);
  assert.equal(discoveryContentInputSchema.safeParse(validContent({
    schoolId: 0,
  })).success, false);
  assert.equal(discoveryContentInputSchema.safeParse(validContent({
    schoolId: 1.5,
  })).success, false);
  assert.equal(discoveryContentInputSchema.safeParse(validContent({
    year: 1999,
  })).success, false);
  assert.equal(discoveryContentInputSchema.safeParse({
    ...validContent(),
    status: "published",
  }).success, false);
  assert.equal(discoveryContentInputSchema.safeParse(validContent({
    kind: "industry-guide",
    metadata: { industrySlug: "Bad_Slug" },
  })).success, false);
  assert.equal(discoveryContentInputSchema.safeParse(validContent({
    kind: "scholarship",
    metadata: {
      amount: "1",
      deadline: "2025-02-30",
      eligibility: "Applicants",
    },
  })).success, false);
  assert.equal(discoveryContentInputSchema.safeParse(validContent({
    kind: "calendar",
    metadata: { startsAt: "2025-02-30", endsAt: "2025-03-01" },
  })).success, false);
  assert.equal(discoveryContentInputSchema.safeParse(validContent({
    kind: "calendar",
    metadata: { startsAt: "2025-03-10", endsAt: "2025-03-09" },
  })).success, false);
  assert.equal(UpdateAdminDiscoveryContentParams.safeParse({
    id: "00000000-0000-4000-8000-000000000000",
  }).success, true);
  assert.equal(UpdateAdminDiscoveryContentParams.safeParse({ id: "not-a-uuid" }).success, false);
});

test("metadata URLs, conversion values, scales, and RIASEC codes are strictly validated", () => {
  assert.equal(discoveryContentInputSchema.safeParse(validContent({
    metadata: { registrationUrl: "https://user:pass@example.edu.vn" },
  })).success, false);

  const conversion = metadata => discoveryContentInputSchema.safeParse(validContent({
    kind: "conversion",
    schoolId: 3,
    year: 2025,
    sourceUrl: "https://example.edu.vn/rules",
    metadata: {
      scaleFrom: "10",
      scaleTo: "30",
      points: JSON.stringify([{ from: 8, to: 24 }, { from: 9, to: 26 }]),
      ...metadata,
    },
  }));
  assert.equal(conversion({}).success, true);
  assert.equal(conversion({ points: JSON.stringify([{ from: 8, to: 24 }, { from: 8, to: 25 }]) }).success, false);
  assert.equal(conversion({ points: JSON.stringify([{ from: 11, to: 24 }]) }).success, false);
  assert.equal(conversion({ points: JSON.stringify([{ from: 8, to: 31 }]) }).success, false);
  assert.equal(conversion({ points: JSON.stringify([{ from: -1, to: 1 }]) }).success, false);
  assert.equal(conversion({ points: JSON.stringify([{ from: "8", to: 24 }]) }).success, false);
  assert.equal(conversion({ points: JSON.stringify([{ from: 9, to: 25 }, { from: 8, to: 26 }]) }).success, false);

  assert.equal(discoveryContentInputSchema.safeParse(validContent({
    kind: "self-discovery",
    metadata: { category: "R" },
  })).success, true);
  assert.equal(discoveryContentInputSchema.safeParse(validContent({
    kind: "self-discovery",
    metadata: { category: "X" },
  })).success, false);
});

test("PUT reapplies every content-kind refinement instead of only validating base fields", () => {
  const invalidUpdates = [
    validUpdate("major", {}),
    validUpdate("program", {}),
    validUpdate("method", {}),
    validUpdate("combination", {}),
    validUpdate("quota", {
      value: "2.5",
      programCode: "P1",
      methodCode: "M1",
    }, { year: 2025, sourceUrl: "https://example.edu.vn/quota" }),
    validUpdate("calendar", {
      startsAt: "2025-02-30",
      endsAt: "2025-03-01",
    }, { year: 2025, sourceUrl: "https://example.edu.vn/calendar" }),
    validUpdate("scholarship", {
      amount: "-1",
      deadline: "2025-02-30",
      eligibility: "Applicants",
    }, { year: 2025, sourceUrl: "https://example.edu.vn/scholarship" }),
    validUpdate("conversion", {
      scaleFrom: "10",
      scaleTo: "30",
      points: JSON.stringify([{ from: 11, to: 24 }]),
    }, {
      schoolId: 1,
      year: 2025,
      sourceUrl: "https://example.edu.vn/conversion",
    }),
    validUpdate("conversion", {}),
    validUpdate("self-discovery", { category: "X" }),
    validUpdate("industry-guide", { industrySlug: "Bad_Slug" }),
    validUpdate("major-guide", {}),
    validUpdate("career-path", {
      industrySlug: "health-care",
      steps: JSON.stringify(["One step"]),
    }),
    validUpdate("explore-guide", { tool: "unknown" }),
  ];
  for (const input of invalidUpdates) {
    assert.equal(discoveryContentUpdateSchema.safeParse(input).success, false, `expected PUT rejection for ${input.kind}`);
  }

  assert.equal(discoveryContentUpdateSchema.safeParse(validUpdate("news", {})).success, true);
  assert.equal(discoveryContentUpdateSchema.safeParse(validUpdate("news", {}, {
    schoolId: null,
  })).success, true);
  assert.equal(discoveryContentUpdateSchema.safeParse(validUpdate("explore-guide", { tool: "schools" })).success, true);
  assert.equal(discoveryContentUpdateSchema.safeParse(validUpdate("news", {}, {
    sourceUrl: "javascript:alert(1)",
  })).success, false);
  assert.equal(discoveryContentUpdateSchema.safeParse(validUpdate("news", {
    registrationUrl: "https://user:pass@example.edu.vn/",
  })).success, false);
  assert.equal(discoveryContentUpdateSchema.safeParse({
    ...validUpdate("news", {}),
    sourceDate: "2025-02-30",
    verificationStatus: "verified",
  }).success, false);
});

test("review evidence dates must be actual calendar days and review inputs are strict", () => {
  assert.equal(discoveryContentReviewSchema.safeParse({
    expectedVersion: 1,
    decision: "approved",
    sourceDate: "2024-02-29",
    sourceLevel: "school",
    evidence: "Exact source excerpt",
  }).success, true);
  assert.equal(discoveryContentReviewSchema.safeParse({
    expectedVersion: 1,
    decision: "approved",
    sourceDate: "2025-02-29",
  }).success, false);
  assert.equal(discoveryContentReviewSchema.safeParse({
    expectedVersion: 1,
    decision: "approved",
    actorUserId: "forged",
  }).success, false);
});

test("school admission-news bodies are strict, date-valid, and cannot forge server-owned state", () => {
  const submission = {
    title: "Admission notice",
    summary: "Application period",
    body: "Applications open on the published dates.",
    year: 2025,
    sourceUrl: "https://school.example.vn/admission-news",
    sourceDate: "2025-03-01",
  };
  assert.equal(schoolAdmissionNewsInputSchema.safeParse(submission).success, true);
  assert.equal(CreateSchoolAdmissionNewsBody.safeParse(submission).success, true);
  assert.equal(schoolAdmissionNewsInputSchema.safeParse({
    ...submission,
    sourceDate: "2025-02-30",
  }).success, false);
  assert.equal(schoolAdmissionNewsInputSchema.safeParse({
    ...submission,
    sourceUrl: "https://user:pass@school.example.vn/news",
  }).success, false);
  for (const forged of [
    { ...submission, schoolId: 45 },
    { ...submission, kind: "news" },
    { ...submission, status: "published" },
    { ...submission, submissionOrigin: "platform" },
    { ...submission, submitterUserId: "attacker" },
    { ...submission, reviewStatus: "approved" },
    { ...submission, verificationStatus: "verified" },
    { ...submission, evidence: "forged evidence" },
  ]) {
    assert.equal(schoolAdmissionNewsInputSchema.safeParse(forged).success, false);
  }

  const update = { ...submission, expectedVersion: 2 };
  assert.equal(schoolAdmissionNewsUpdateSchema.safeParse(update).success, true);
  assert.equal(UpdateSchoolAdmissionNewsBody.safeParse(update).success, true);
  assert.equal(schoolAdmissionNewsUpdateSchema.safeParse({
    ...update,
    expectedVersion: 0,
    reviewMethod: "automatic",
  }).success, false);
  assert.equal(discoveryContentAutoReviewSchema.safeParse({ expectedVersion: 2 }).success, true);
  assert.equal(AutoReviewAdminDiscoveryContentBody.safeParse({ expectedVersion: 2 }).success, true);
  assert.equal(discoveryContentAutoReviewSchema.safeParse({
    expectedVersion: 2,
    outcome: "approved",
  }).success, false);
});

test("publication requires approved review and complete verified proof for admissions", () => {
  const admissionKinds = [
    "major", "program", "method", "combination", "quota", "calendar",
    "scholarship", "conversion", "news",
  ];
  const sql = readFileSync(
    new URL("../../../../docs/sql/discovery-content-development-additive.sql", import.meta.url),
    "utf8",
  );
  const sqlGate = sql.match(/CONSTRAINT discovery_content_admission_publication_proof_check CHECK \(\s*kind NOT IN \(([^)]*)\)/s);
  assert.ok(sqlGate, "development SQL must define the admissions publication gate");
  const sqlAdmissionKinds = [...sqlGate[1].matchAll(/'([^']+)'/g)].map(([, kind]) => kind);
  assert.deepEqual(sqlAdmissionKinds, admissionKinds);
  const dbSchema = readFileSync(
    new URL("../../../../lib/db/src/schema/discovery-content.ts", import.meta.url),
    "utf8",
  );
  const exportedKinds = dbSchema.match(/export const discoveryAdmissionKinds = \[([\s\S]*?)\] as const/);
  assert.ok(exportedKinds, "Drizzle schema must export the admissions kind set");
  assert.deepEqual([...exportedKinds[1].matchAll(/"([^"]+)"/g)].map(([, kind]) => kind), admissionKinds);
  const drizzleGate = dbSchema.match(/check\("discovery_content_admission_publication_proof_check"[\s\S]*?not in \(\s*([\s\S]*?)\)\s*or/);
  assert.ok(drizzleGate, "Drizzle schema must define the admissions publication gate");
  assert.deepEqual([...drizzleGate[1].matchAll(/'([^']+)'/g)].map(([, kind]) => kind), admissionKinds);

  for (const kind of admissionKinds) assert.equal(isDiscoveryAdmissionKind(kind), true);
  for (const kind of ["self-discovery", "industry-guide", "major-guide", "career-path", "explore-guide"]) {
    assert.equal(isDiscoveryAdmissionKind(kind), false);
  }

  const admission = {
    kind: "news",
    reviewStatus: "approved",
    verificationStatus: "unverified",
    sourceUrl: "https://school.example/admissions",
    sourceDate: "2025-03-01",
    sourceLevel: "school",
    evidence: "Published quota: 100 seats",
  };
  assert.throws(() => assertDiscoveryContentPublicationAllowed(admission, "published"));
  assert.throws(() => assertDiscoveryContentPublicationAllowed({ ...admission, reviewStatus: "pending" }, "draft"));
  assert.doesNotThrow(() => assertDiscoveryContentPublicationAllowed({
    ...admission,
    verificationStatus: "verified",
  }, "published"));
  assert.doesNotThrow(() => assertDiscoveryContentPublicationAllowed({
    ...admission,
    kind: "industry-guide",
  }, "published"));
});