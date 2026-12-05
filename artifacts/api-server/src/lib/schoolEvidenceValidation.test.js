import assert from "node:assert/strict";
import test from "node:test";
import {
  hasValidSchoolEvidenceSignature,
  isSchoolEvidenceStagingPath,
  isValidSchoolEvidenceSize,
  sanitizeSchoolEvidenceFileName,
  schoolEvidenceContentDisposition,
} from "./schoolEvidenceValidation.ts";

const pngHeader = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const uuid = "ed1f44aa-469b-4e58-9486-e7d00d8f02d1";

test("staging paths are restricted to the correct school and generated UUID format", () => {
  assert.equal(isSchoolEvidenceStagingPath(`/objects/school-evidence-staging/17/${uuid}`, 17), true);
  assert.equal(isSchoolEvidenceStagingPath(`/objects/school-evidence-staging/18/${uuid}`, 17), false);
  assert.equal(isSchoolEvidenceStagingPath(`/objects/school-evidence/17/${uuid}`, 17), false);
  assert.equal(isSchoolEvidenceStagingPath(`/objects/school-evidence-staging/17/../${uuid}`, 17), false);
  assert.equal(isSchoolEvidenceStagingPath("/objects/school-evidence-staging/17/not-a-uuid", 17), false);
});

test("file sizes must match uploaded metadata and stay within the 20 MB limit", () => {
  assert.equal(isValidSchoolEvidenceSize(12, 12), true);
  assert.equal(isValidSchoolEvidenceSize(12, 13), false);
  assert.equal(isValidSchoolEvidenceSize(0, 0), false);
  assert.equal(isValidSchoolEvidenceSize(20 * 1024 * 1024 + 1, 20 * 1024 * 1024 + 1), false);
});

test("file signatures must match the declared supported content type", () => {
  assert.equal(hasValidSchoolEvidenceSignature("application/pdf", Buffer.from("%PDF-1.7")), true);
  assert.equal(hasValidSchoolEvidenceSignature("image/png", pngHeader), true);
  assert.equal(hasValidSchoolEvidenceSignature("image/jpeg", Buffer.from([0xff, 0xd8, 0xff, 0x00])), true);
  assert.equal(hasValidSchoolEvidenceSignature("image/png", Buffer.from("%PDF-1.7")), false);
  assert.equal(hasValidSchoolEvidenceSignature("application/x-msdownload", Buffer.from("MZ")), false);
});

test("filenames are safe for storage metadata and download headers", () => {
  const safeName = sanitizeSchoolEvidenceFileName("../tài liệu\r\n.pdf");
  assert.equal(safeName.includes("/"), false);
  assert.equal(safeName.includes("\r"), false);
  assert.equal(safeName.endsWith(".pdf"), true);
  assert.equal(sanitizeSchoolEvidenceFileName(" ".repeat(8)), "");
  assert.match(schoolEvidenceContentDisposition('tài liệu "x".pdf'), /^attachment; filename=/);
  assert.equal(schoolEvidenceContentDisposition('tài liệu "x".pdf').includes("\r"), false);
});
