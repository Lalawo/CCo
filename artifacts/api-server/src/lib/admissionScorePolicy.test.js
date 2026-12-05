import assert from "node:assert/strict";
import test from "node:test";
import {
  admissionSourceHostTransition,
  canEditAdmissionScore,
  canReviewAdmissionScore,
  normalizeOfficialHostname,
  publicAdmissionScoreIssue,
  safeOfficialEvidenceUrl,
  safeOfficialSourceUrl,
  scoreReviewProvenanceIssue,
  scoreComparisonIssue,
} from "./admissionScorePolicy.ts";

const published = {
  status: "PUBLISHED",
  permissionToPublish: true,
  score: 24.5,
  verifiedAt: "2025-08-01T00:00:00.000Z",
  sourceUrl: "https://tuyensinh.hutech.edu.vn/diem-chuan-2025",
  sourceTitle: "Thông tin điểm chuẩn tuyển sinh 2025",
  sourceDate: "2025-08-22",
  sourceExcerpt: "Điểm chuẩn ngành được công bố trong thông báo tuyển sinh.",
  trustedSourceHost: "tuyensinh.hutech.edu.vn",
  sourceHostVerifiedAt: "2025-08-01T00:00:00.000Z",
  sourceHostStatus: "active",
};

test("public score requires explicit permission and complete verified official provenance", () => {
  assert.equal(publicAdmissionScoreIssue(published), null);
  assert.equal(publicAdmissionScoreIssue({ ...published, sourceExcerpt: null }), null);
  assert.match(publicAdmissionScoreIssue({ ...published, permissionToPublish: false }), /not explicitly permitted/);
  assert.match(publicAdmissionScoreIssue({ ...published, sourceTitle: null }), /source title/);
  assert.match(publicAdmissionScoreIssue({ ...published, sourceDate: "2025-02-30" }), /calendar date/);
  assert.match(publicAdmissionScoreIssue({ ...published, verifiedAt: null }), /verification/);
  assert.match(publicAdmissionScoreIssue({ ...published, trustedSourceHost: "official-hutech.example" }), /allowlist/);
  assert.match(publicAdmissionScoreIssue({
    ...published, status: "NOT_PUBLISHED", score: 0,
  }), /cannot contain a score/);
});

test("new publication reviews require an excerpt while legacy source provenance may omit it", () => {
  assert.equal(scoreReviewProvenanceIssue("PUBLISHED", {
    sourceTitle: "Official notice",
    sourceDate: "2025-08-22",
    sourceExcerpt: "Published score was found.",
  }), null);
  assert.match(scoreReviewProvenanceIssue("PUBLISHED", {
    sourceTitle: "Official notice",
    sourceDate: "2025-08-22",
    sourceExcerpt: null,
  }), /excerpt/);
  assert.equal(scoreReviewProvenanceIssue("RETRACTED", {
    sourceTitle: null, sourceDate: null, sourceExcerpt: null,
  }), null);
});

test("official source host registration accepts exact public DNS names only", () => {
  assert.equal(normalizeOfficialHostname("  TUYENSINH.HUTECH.EDU.VN  "), "tuyensinh.hutech.edu.vn");
  for (const hostname of [
    "*.hutech.edu.vn",
    "127.0.0.1",
    "localhost",
    "example.local",
    "example.internal",
    "example.localhost",
    "example.lan",
    "example.home",
    "example.test",
    "example.invalid",
    "example.example",
    "example.onion",
    "example.123",
    "bad..hutech.edu.vn",
  ]) {
    assert.equal(normalizeOfficialHostname(hostname), null, `${hostname} must not be trusted`);
  }
});

test("official host evidence must be HTTPS on public DNS without credentials or custom ports", () => {
  assert.equal(safeOfficialEvidenceUrl("https://www.hutech.edu.vn/admissions"), "https://www.hutech.edu.vn/admissions");
  assert.equal(safeOfficialEvidenceUrl("https://www.hutech.edu.vn:443/admissions"), "https://www.hutech.edu.vn/admissions");
  for (const url of [
    "http://www.hutech.edu.vn/admissions",
    "https://user@www.hutech.edu.vn/admissions",
    "https://www.hutech.edu.vn:8443/admissions",
    "https://127.0.0.1/private",
    "https://localhost/private",
  ]) assert.equal(safeOfficialEvidenceUrl(url), null, `${url} must be rejected`);
});

test("source URLs must be HTTPS on the exact reviewed host, not a lookalike or userinfo URL", () => {
  const allowed = ["tuyensinh.hutech.edu.vn"];
  assert.equal(safeOfficialSourceUrl("https://tuyensinh.hutech.edu.vn/diem", allowed)?.hostname, allowed[0]);
  assert.equal(safeOfficialSourceUrl("http://tuyensinh.hutech.edu.vn/diem", allowed), null);
  assert.equal(safeOfficialSourceUrl("https://tuyensinh.hutech.edu.vn.evil.example/diem", allowed), null);
  assert.equal(safeOfficialSourceUrl("https://user@tuyensinh.hutech.edu.vn/diem", allowed), null);
  assert.equal(safeOfficialSourceUrl("https://127.0.0.1/private", ["127.0.0.1"]), null);
  assert.equal(safeOfficialSourceUrl("https://localhost/private", ["localhost"]), null);
});

const cutoff = {
  scoreType: "CUTOFF",
  methodCode: "THPT",
  scoringBasis: "SUBJECT_COMBINATION",
  scaleMaximum: 30,
  combinationCode: "A00",
};

test("comparison is cutoff-only and requires canonical method, basis, scale and known matching combination", () => {
  assert.equal(scoreComparisonIssue(cutoff, { ...cutoff }), null);
  assert.match(scoreComparisonIssue(cutoff, { ...cutoff, scoreType: "FLOOR" }), /Only cutoff/);
  assert.match(scoreComparisonIssue(cutoff, { ...cutoff, methodCode: "HOC_BA" }), /methods differ/);
  assert.match(scoreComparisonIssue(cutoff, { ...cutoff, scoringBasis: "ACADEMIC_TRANSCRIPT" }), /bases differ/);
  assert.match(scoreComparisonIssue(cutoff, { ...cutoff, scaleMaximum: 1200 }), /scales differ/);
  assert.match(scoreComparisonIssue(cutoff, { ...cutoff, combinationCode: null }), /not known to be comparable/);
  assert.match(scoreComparisonIssue(cutoff, { ...cutoff, combinationCode: "A01" }), /not known to be comparable/);
  assert.match(scoreComparisonIssue(
    { ...cutoff, combinationCode: null },
    { ...cutoff, combinationCode: null },
  ), /not known to be comparable/);
});

test("a declared common threshold basis permits missing or different subject combinations", () => {
  const common = { ...cutoff, scoringBasis: "COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY" };
  assert.equal(scoreComparisonIssue(common, { ...common, combinationCode: null }), null);
  assert.equal(scoreComparisonIssue(common, { ...common, combinationCode: "D01" }), null);
});

test("editor and platform review privileges remain distinct", () => {
  assert.equal(canEditAdmissionScore("ADMISSION_OFFICER"), true);
  assert.equal(canEditAdmissionScore("VIEWER"), false);
  assert.equal(canReviewAdmissionScore("ADMISSION_OFFICER"), false);
  assert.equal(canReviewAdmissionScore("ACADEMIC_OFFICER"), false);
  assert.equal(canReviewAdmissionScore("SCHOOL_ADMIN"), false);
  assert.equal(canReviewAdmissionScore("VIEWER"), false);
  assert.equal(canReviewAdmissionScore("SYSTEM_ADMIN"), true);
  assert.equal(canReviewAdmissionScore("SUPER_ADMIN"), true);
});

test("host approvals and disables follow legal states; only an approval stamps verification", () => {
  assert.deepEqual(admissionSourceHostTransition("pending", "approve"), { status: "active", verifyNow: true });
  assert.deepEqual(admissionSourceHostTransition("disabled", "approve"), { status: "active", verifyNow: true });
  assert.deepEqual(admissionSourceHostTransition("pending", "disable"), { status: "disabled", verifyNow: false });
  assert.deepEqual(admissionSourceHostTransition("active", "disable"), { status: "disabled", verifyNow: false });
  assert.equal(admissionSourceHostTransition("active", "approve"), null);
  assert.equal(admissionSourceHostTransition("disabled", "disable"), null);
});