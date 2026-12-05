import assert from "node:assert/strict";
import test from "node:test";
import { educationMembershipAllows } from "./educationAccessPolicy.ts";

const memberships = [
  { schoolId: 17, role: "ADMISSION_OFFICER" },
  { schoolId: 22, role: "VIEWER" },
  { schoolId: 90, role: "SYSTEM_ADMIN" },
];
const editorRoles = ["SCHOOL_ADMIN", "ADMISSION_OFFICER"];
const viewRoles = [...editorRoles, "VIEWER"];

test("school editor membership is limited to its persisted tenant and allowed role", () => {
  assert.equal(educationMembershipAllows(memberships, 17, editorRoles), "ADMISSION_OFFICER");
  assert.equal(educationMembershipAllows(memberships, 17, ["VIEWER"]), null);
  assert.equal(educationMembershipAllows(memberships, 22, editorRoles), null);
  assert.equal(educationMembershipAllows(memberships, 22, viewRoles), "VIEWER");
});

test("platform admins can act cross-tenant only when their platform role is explicitly allowed", () => {
  assert.equal(educationMembershipAllows(memberships, 17, ["SYSTEM_ADMIN"]), "SYSTEM_ADMIN");
  assert.equal(educationMembershipAllows(memberships, 22, editorRoles), null);
  assert.equal(educationMembershipAllows(memberships, 90, ["SYSTEM_ADMIN"]), "SYSTEM_ADMIN");
});

test("absent or malformed school membership fails closed", () => {
  assert.equal(educationMembershipAllows([], 17, viewRoles), null);
  assert.equal(educationMembershipAllows([{ schoolId: 17, role: "ADMISSION_OFFICER" }], 18, editorRoles), null);
  assert.equal(educationMembershipAllows([{ schoolId: 17, role: "SYSTEM_ADMIN" }], 18, ["VIEWER"]), null);
});