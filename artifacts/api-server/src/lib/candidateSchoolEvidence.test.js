import assert from "node:assert/strict";
import test from "node:test";
import { hasCandidateSchoolEvidence } from "./candidateSchoolEvidence.ts";

const candidateId = "496f0ac3-bfe4-4a2b-96bc-15db6789c5b8";
const base = {
  schoolId: 17,
  candidateId,
  role: "ADMISSION_OFFICER",
  creationAudits: [],
  existingRelations: [],
};

test("rejects evidence that belongs only to a different school", () => {
  assert.equal(hasCandidateSchoolEvidence({
    ...base,
    creationAudits: [{
      schoolId: 22,
      entityType: "candidate",
      entityId: candidateId,
      action: "created",
    }],
    existingRelations: [{ schoolId: 22, candidateId }],
  }), false);
});

test("permits candidate creation provenance recorded for this school", () => {
  assert.equal(hasCandidateSchoolEvidence({
    ...base,
    creationAudits: [{
      schoolId: 17,
      entityType: "candidate",
      entityId: candidateId,
      action: "created",
    }],
  }), true);
});

test("permits a relation that already exists under this school's admission cycle", () => {
  assert.equal(hasCandidateSchoolEvidence({
    ...base,
    existingRelations: [{ schoolId: 17, candidateId }],
  }), true);
});

test("preserves intentional platform-admin cross-school authority", () => {
  assert.equal(hasCandidateSchoolEvidence({
    ...base,
    role: "SYSTEM_ADMIN",
  }), true);
});

test("fails closed for missing, malformed, or non-creator-role evidence", () => {
  assert.equal(hasCandidateSchoolEvidence(base), false);
  assert.equal(hasCandidateSchoolEvidence({
    ...base,
    creationAudits: [{
      schoolId: 17,
      entityType: "application",
      entityId: candidateId,
      action: "created",
    }],
  }), false);
  assert.equal(hasCandidateSchoolEvidence({
    ...base,
    role: "VIEWER",
    creationAudits: [{
      schoolId: 17,
      entityType: "candidate",
      entityId: candidateId,
      action: "created",
    }],
  }), false);
  assert.equal(hasCandidateSchoolEvidence({
    ...base,
    schoolId: 0,
    creationAudits: [{
      schoolId: 17,
      entityType: "candidate",
      entityId: candidateId,
      action: "created",
    }],
  }), false);
});