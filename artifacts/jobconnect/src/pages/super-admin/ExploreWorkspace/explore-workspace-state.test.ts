import assert from "node:assert/strict";
import { test } from "node:test";
import {
  calculateScenario,
  filterExploreTools,
  isValidGuide,
  isExploreWorkspaceState,
  makeInitialExploreState,
  paginate,
  previewToolDescription,
  previewToolHelpText,
  validateTool,
} from "./explore-workspace-state";

test("starter workspace describes all four real explore routes and passes storage guard", () => {
  const state = makeInitialExploreState();
  assert.equal(state.tools.length, 4);
  assert.deepEqual(state.tools.map((tool) => tool.id).sort(), ["majors", "map", "programs", "schools"]);
  assert.equal(isExploreWorkspaceState(state), true);
});

test("storage guard rejects malformed and duplicated tool identities", () => {
  const state = makeInitialExploreState();
  assert.equal(isExploreWorkspaceState({ ...state, tools: state.tools.slice(0, 3) }), false);
  assert.equal(isExploreWorkspaceState({ ...state, tools: state.tools.map((tool) => ({ ...tool, id: "schools" })) }), false);
  assert.equal(isExploreWorkspaceState({ ...state, events: [{ ...state.events[0], action: "purchase" }] }), false);
});

test("41 valid guides remain persistable and guide field limits are enforced", () => {
  const state = makeInitialExploreState();
  const guide = state.guides[0];
  const expanded = { ...state, guides: Array.from({ length: 41 }, (_, index) => ({ ...guide, id: `guide-${index}` })) };
  assert.equal(isExploreWorkspaceState(expanded), true);
  assert.equal(isValidGuide({ ...guide, title: " ".repeat(1) }), false);
  assert.equal(isValidGuide({ ...guide, body: "x".repeat(1501) }), false);
  assert.equal(isValidGuide({ ...guide, summary: "x".repeat(241) }), false);
  assert.equal(isValidGuide({ ...guide, body: "x".repeat(1500) }), true);
});

test("configuration validation restricts practical limits and required editorial fields", () => {
  const tool = makeInitialExploreState().tools[0];
  assert.deepEqual(validateTool(tool), []);
  assert.ok(validateTool({ ...tool, title: " ", compareLimit: 9, order: 5, helpText: "" }).length >= 4);
});

test("legacy default comparison copy is non-numeric without replacing edited copy", () => {
  const schoolTool = makeInitialExploreState().tools[0];
  const olderDefault = {
    ...schoolTool,
    compareLimit: 2,
    description: "Đặt tối đa ba hồ sơ trường cạnh nhau theo thông tin danh mục đang có.",
    helpText: "Chọn tối đa ba trường để đối chiếu.",
  };
  assert.equal(previewToolDescription(olderDefault).includes("ba"), false);
  assert.equal(previewToolHelpText(olderDefault).includes("ba"), false);
  const edited = { ...olderDefault, description: "So sánh hồ sơ theo khu vực", helpText: "Bắt đầu với hai trường bạn quan tâm." };
  assert.equal(previewToolDescription(edited), edited.description);
  assert.equal(previewToolHelpText(edited), edited.helpText);
});

test("filter and pagination update the visible set and clamp stale pages after edits", () => {
  const tools = makeInitialExploreState().tools;
  assert.deepEqual(filterExploreTools(tools, "bản đồ", "all").map((tool) => tool.id), ["map"]);
  assert.deepEqual(filterExploreTools(tools, "", "shown").length, 4);
  const lastPage = paginate(tools, 2, 3);
  assert.equal(lastPage.currentPage, 2);
  assert.equal(lastPage.rows.length, 1);
  const afterRemoval = paginate(tools.slice(0, 2), lastPage.currentPage, 3);
  assert.equal(afterRemoval.currentPage, 1);
  assert.equal(afterRemoval.start, 1);
  assert.equal(afterRemoval.end, 2);
});

test("scenario analysis derives session, event and action totals from its local sample rows", () => {
  const events = makeInitialExploreState().events;
  const summary = calculateScenario(events);
  assert.equal(summary.events, events.length);
  assert.equal(summary.sessions, new Set(events.map((row) => row.session)).size);
  assert.equal(summary.byTool.reduce((sum, row) => sum + row.events, 0), events.length);
  assert.ok(summary.byTool.every((row) => row.intent <= row.events));
});