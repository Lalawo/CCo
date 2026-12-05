import assert from "node:assert/strict";
import test from "node:test";
import { canQuerySchoolDashboard } from "./school-admin-dashboard-policy.ts";

test("dashboard data queries require a successful school membership and a safe positive ID", () => {
  assert.equal(canQuerySchoolDashboard(true, 18), true);
  assert.equal(canQuerySchoolDashboard(false, 18), false);
  assert.equal(canQuerySchoolDashboard(true, 0), false);
  assert.equal(canQuerySchoolDashboard(true, -1), false);
  assert.equal(canQuerySchoolDashboard(true, 1.5), false);
  assert.equal(canQuerySchoolDashboard(true, Number.MAX_SAFE_INTEGER + 1), false);
  assert.equal(canQuerySchoolDashboard(true, "18"), false);
  assert.equal(canQuerySchoolDashboard(true, Number.NaN), false);
});
