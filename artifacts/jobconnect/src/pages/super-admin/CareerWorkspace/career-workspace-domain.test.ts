import assert from "node:assert/strict";
import { test } from "node:test";
import {
  formatCareerDate, getQualityIssues, isCareerWorkspaceState, makeInitialCareerWorkspace,
  searchCareerEdition, transitionCareerArticle,
} from "./career-workspace-domain";

test("initial workspace uses all thirty complete reference articles in five sections", () => {
  const state = makeInitialCareerWorkspace();
  assert.equal(state.articles.length, 30);
  assert.equal(new Set(state.articles.map(article => article.originalId)).size, 30);
  assert.equal(new Set(state.articles.map(article => article.section)).size, 5);
  assert.ok(state.articles.every(article => article.body.length > 500 && article.summary.length > 0));
  assert.equal(isCareerWorkspaceState(state), true);
});

test("filters search complete body copy and local reader metadata", () => {
  const state = makeInitialCareerWorkspace();
  const article = state.articles.find(item => item.body.toLocaleLowerCase("vi").includes("ghi lại tình huống"));
  assert.ok(article);
  assert.equal(searchCareerEdition(article, "ghi lại tình huống"), true);
  assert.equal(searchCareerEdition(article, "không-có-trong-bài"), false);
});

test("editorial decisions follow review order and invalid transitions have no effect", () => {
  const original = makeInitialCareerWorkspace().articles[0];
  const sent = transitionCareerArticle(original, "review", "Gửi duyệt");
  assert.equal(sent.status, "review");
  const approved = transitionCareerArticle(sent, "approved", "Duyệt");
  assert.equal(approved.status, "approved");
  const visible = transitionCareerArticle(approved, "published", "Mô phỏng xuất bản");
  assert.equal(visible.status, "published");
  assert.equal(visible.history[0].action, "Mô phỏng xuất bản");
  assert.equal(transitionCareerArticle(original, "published", "Sai quy trình"), original);
});

test("quality checks surface short copy, missing audience tags and old review dates", () => {
  const article = makeInitialCareerWorkspace().articles[0];
  const issues = getQualityIssues({ ...article, body: "thiếu", summary: "ngắn", audience: "", tags: [], lastChecked: "2020-01-01" });
  assert.deepEqual(issues, ["Tóm tắt còn ngắn", "Nội dung cần bổ sung", "Cần thêm chủ đề", "Chưa xác định người đọc", "Cần rà soát thông tin"]);
});

test("saved workspace rejects malformed calendar dates and history timestamps", () => {
  const valid = makeInitialCareerWorkspace();
  assert.equal(isCareerWorkspaceState(valid), true);

  const withInvalidScheduledDate = structuredClone(valid);
  withInvalidScheduledDate.articles[0].scheduledFor = "2024-02-30";
  assert.equal(isCareerWorkspaceState(withInvalidScheduledDate), false);

  const withInvalidRequiredDate = structuredClone(valid);
  withInvalidRequiredDate.articles[0].lastChecked = "";
  assert.equal(isCareerWorkspaceState(withInvalidRequiredDate), false);

  const withInvalidUpdatedDate = structuredClone(valid);
  withInvalidUpdatedDate.articles[0].updatedAt = "2024-13-01";
  assert.equal(isCareerWorkspaceState(withInvalidUpdatedDate), false);

  const withInvalidHistoryTime = structuredClone(valid);
  withInvalidHistoryTime.articles[0].history[0].at = "2024-02-30T10:30:00Z";
  assert.equal(isCareerWorkspaceState(withInvalidHistoryTime), false);

  const withValidTimestamp = structuredClone(valid);
  withValidTimestamp.articles[0].history[0].at = "2024-02-29T10:30:00Z";
  assert.equal(isCareerWorkspaceState(withValidTimestamp), true);
});

test("defensive date formatter handles blank and malformed persisted values", () => {
  assert.equal(formatCareerDate(""), "Chưa đặt");
  assert.equal(formatCareerDate("2024-02-30"), "Ngày không hợp lệ");
  assert.notEqual(formatCareerDate("2024-02-29"), "Ngày không hợp lệ");
});