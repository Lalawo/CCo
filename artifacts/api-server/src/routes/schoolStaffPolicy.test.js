import assert from "node:assert/strict";
import test from "node:test";
import {
  isSchoolStaffRole,
  SCHOOL_STAFF_MANAGER_ROLE_CODES,
  SCHOOL_STAFF_ROLE_CODES,
  wouldRemoveLastSchoolAdmin,
} from "./schoolStaffPolicy.ts";

test("school staff grants accept only school-scoped roles", () => {
  assert.deepEqual(SCHOOL_STAFF_ROLE_CODES, [
    "SCHOOL_ADMIN",
    "ADMISSION_OFFICER",
    "ACADEMIC_OFFICER",
    "FINANCE_OFFICER",
    "VIEWER",
  ]);
  assert.equal(isSchoolStaffRole("ADMISSION_OFFICER"), true);
  assert.equal(isSchoolStaffRole("SUPER_ADMIN"), false);
  assert.equal(isSchoolStaffRole("SYSTEM_ADMIN"), false);
  assert.equal(isSchoolStaffRole("made-up-role"), false);
  assert.equal(isSchoolStaffRole(null), false);
});

test("only school and platform administrators may manage school staff", () => {
  assert.deepEqual(SCHOOL_STAFF_MANAGER_ROLE_CODES, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]);
  assert.equal(SCHOOL_STAFF_MANAGER_ROLE_CODES.includes("ADMISSION_OFFICER"), false);
  assert.equal(SCHOOL_STAFF_MANAGER_ROLE_CODES.includes("VIEWER"), false);
});

test("the last school administrator cannot be demoted or removed", () => {
  assert.equal(wouldRemoveLastSchoolAdmin(["SCHOOL_ADMIN"], "VIEWER", 1), true);
  assert.equal(wouldRemoveLastSchoolAdmin(["SCHOOL_ADMIN"], null, 1), true);
  assert.equal(wouldRemoveLastSchoolAdmin(["SCHOOL_ADMIN"], "SCHOOL_ADMIN", 1), false);
  assert.equal(wouldRemoveLastSchoolAdmin(["SCHOOL_ADMIN"], null, 2), false);
  assert.equal(wouldRemoveLastSchoolAdmin(["VIEWER"], null, 0), false);
});
