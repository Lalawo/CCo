import assert from "node:assert/strict";
import test from "node:test";
import {
  editWorkspaceRow,
  initialAdmissionsWorkspaceState,
  isAdmissionsWorkspaceState,
  paginate,
  reviewWorkspaceRow,
  selectSchools,
  toggleWorkspacePublication,
  workspaceMetrics,
} from "./admissions-workspace-state.ts";

test("starts with all fifty fixture schools pending and derives metrics from the workspace", () => {
  const state = initialAdmissionsWorkspaceState();
  assert.equal(isAdmissionsWorkspaceState(state), true);
  assert.equal(Object.keys(state.schools).length, 50);
  assert.deepEqual(workspaceMetrics(state), {
    total: 50, pending: 50, approved: 0, published: 0, needsFollowUp: 0,
    complete: 0, ready: 0, reviewed: 0, reviewRate: 0,
  });
  assert.equal(selectSchools("Hà Nội", "all", state).length, 14);
});

test("filtering and paging operate on current workspace records", () => {
  let state = initialAdmissionsWorkspaceState();
  state = { ...state, schools: { ...state.schools, "demo-001": reviewWorkspaceRow(state.schools["demo-001"], "approved") } };
  assert.equal(selectSchools("", "pending", state).length, 49);
  assert.equal(selectSchools("", "approved", state)[0].id, "demo-001");
  assert.equal(paginate(selectSchools("", "all", state), 5).rows.length, 10);
  assert.equal(paginate(selectSchools("", "all", state), 99).page, 5);
});

test("publication requires approval and editing resets review and publication", () => {
  const initial = initialAdmissionsWorkspaceState().schools["demo-001"];
  assert.equal(toggleWorkspacePublication(initial, "2026-02-01T00:00:00.000Z"), initial);
  const approved = reviewWorkspaceRow(initial, "approved", "2026-02-01T00:00:00.000Z");
  assert.equal(toggleWorkspacePublication(approved, "2026-02-02T00:00:00.000Z").published, true);
  const edited = editWorkspaceRow({ ...approved, published: true }, { title: "Tiêu đề mới", summary: "Tóm tắt mới" }, "2026-02-03T00:00:00.000Z");
  assert.equal(edited.review, "pending");
  assert.equal(edited.published, false);
  assert.equal(edited.edited, true);
  assert.equal(edited.title, "Tiêu đề mới");
});

test("saved state validator rejects malformed shape and extra school ids", () => {
  const valid = initialAdmissionsWorkspaceState();
  assert.equal(isAdmissionsWorkspaceState(valid), true);
  assert.equal(isAdmissionsWorkspaceState({ schools: { "demo-001": {} } }), false);
  assert.equal(isAdmissionsWorkspaceState({ ...valid, schools: { ...valid.schools, "demo-999": valid.schools["demo-001"] } }), false);
});