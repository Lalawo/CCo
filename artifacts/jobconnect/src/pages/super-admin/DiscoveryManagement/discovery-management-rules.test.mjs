import assert from "node:assert/strict";
import { test } from "node:test";
import {
  ADMISSIONS_VERIFICATION_REQUIRED_KINDS,
  canShowPreviewDialog,
  canShowSharedDialog,
  editorConflictMessage,
  formatDateTimeLocal,
  isEligibleForAutoReview,
  isSchoolNewsSubmission,
  runAutoReviewBatch,
  selectAutoReviewBatch,
  isPublicationAllowed,
  updateAutoReviewSelection,
  serializeDateTimeLocal,
} from "./discovery-management-rules.ts";
import {
  resolveDiscoveryContentAccess,
  selectDiscoveryContentRecords,
} from "../../../lib/discovery-content-access.ts";

test("only admissions publication additionally requires server verification", () => {
  for (const kind of ADMISSIONS_VERIFICATION_REQUIRED_KINDS) {
    assert.equal(isPublicationAllowed({ kind, reviewStatus: "approved", verificationStatus: "unverified" }), false);
    assert.equal(isPublicationAllowed({ kind, reviewStatus: "approved", verificationStatus: "verified" }), true);
  }
  for (const kind of ["self-discovery", "industry-guide", "major-guide", "career-path", "explore-guide"]) {
    assert.equal(isPublicationAllowed({ kind, reviewStatus: "approved", verificationStatus: "unverified" }), true);
    assert.equal(isPublicationAllowed({ kind, reviewStatus: "pending", verificationStatus: "verified" }), false);
  }
  assert.equal(isPublicationAllowed({ origin: "preview", kind: "quota", reviewStatus: "pending", verificationStatus: "unverified" }), true);
});

test("private dialogs require the same currently authorized principal; local previews are DEV-only", () => {
  assert.equal(canShowSharedDialog("authorized", "user-a", "user-a"), true);
  assert.equal(canShowSharedDialog("authorized", "user-b", "user-a"), false);
  assert.equal(canShowSharedDialog("forbidden", "user-a", "user-a"), false);
  assert.equal(canShowSharedDialog("unauthorized", "user-a", "user-a"), false);
  assert.equal(canShowSharedDialog("signed-out", null, "user-a"), false);
  assert.equal(canShowPreviewDialog(true, "preview"), true);
  assert.equal(canShowPreviewDialog(false, "preview"), false);
});

test("automatic moderation eligibility is limited to pending school-submitted news", () => {
  const schoolNews = { kind: "news", submissionOrigin: "school", reviewStatus: "pending" };
  assert.equal(isSchoolNewsSubmission(schoolNews), true);
  assert.equal(isEligibleForAutoReview(schoolNews), true);
  assert.equal(isEligibleForAutoReview({ ...schoolNews, reviewStatus: "approved" }), false);
  assert.equal(isEligibleForAutoReview({ ...schoolNews, submissionOrigin: "platform" }), false);
  assert.equal(isEligibleForAutoReview({ ...schoolNews, kind: "major" }), false);
  assert.equal(isEligibleForAutoReview({ ...schoolNews, origin: "preview" }), false);

  const selected = Array.from({ length: 12 }).reduce(
    (current, _unused, index) => updateAutoReviewSelection(current, { ...schoolNews, id: `school-news-${index}` }, true),
    new Set(),
  );
  assert.equal(selected.size, 10);
  assert.equal(updateAutoReviewSelection(selected, { ...schoolNews, id: "platform-news", submissionOrigin: "platform" }, true).size, 10);
});

test("automatic review batches cap at ten and stop after entitlement or terminal auth loss", async () => {
  const input = Array.from({ length: 12 }, (_, index) => index);
  assert.deepEqual(selectAutoReviewBatch(input), input.slice(0, 10));

  let authorized = true;
  const reviewed = [];
  const outcomes = [];
  const batchResult = await runAutoReviewBatch(
    input,
    async item => {
      reviewed.push(item);
      if (item === 1) authorized = false;
      return { item };
    },
    () => authorized,
    (item, outcome) => outcomes.push({ item, outcome }),
  );
  assert.deepEqual(reviewed, [0, 1]);
  assert.equal(batchResult.aborted, true);
  assert.equal(batchResult.completed, 2);
  assert.equal(outcomes.length, 2);

  let inFlight = 0;
  let maxInFlight = 0;
  await runAutoReviewBatch(
    [1, 2, 3],
    async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await Promise.resolve();
      inFlight -= 1;
    },
    () => true,
    () => undefined,
  );
  assert.equal(maxInFlight, 1);

  let calledAfter403 = false;
  const deniedResult = await runAutoReviewBatch(
    [1, 2],
    async item => {
      if (item === 1) throw Object.assign(new Error("Forbidden"), { status: 403 });
      calledAfter403 = true;
    },
    () => true,
    () => undefined,
  );
  assert.equal(deniedResult.aborted, true);
  assert.equal(calledAfter403, false);
});

test("terminal mutation/history denial immediately selects public records despite cached admin success", () => {
  const privateDrafts = [{ id: "private-draft" }];
  const publicRecords = [{ id: "published-only" }];
  const successfulAdminQuery = {
    isLoaded: true,
    isSignedIn: true,
    principalId: "user-a",
    isLoading: false,
    isSuccess: true,
  };
  const accessBeforeDenial = resolveDiscoveryContentAccess(successfulAdminQuery);
  assert.equal(accessBeforeDenial, "authorized");
  assert.deepEqual(selectDiscoveryContentRecords(accessBeforeDenial, privateDrafts, publicRecords), privateDrafts);

  const accessAfter403 = resolveDiscoveryContentAccess({ ...successfulAdminQuery, terminalStatus: 403 });
  assert.equal(accessAfter403, "forbidden");
  assert.deepEqual(selectDiscoveryContentRecords(accessAfter403, privateDrafts, publicRecords), publicRecords);

  const accessAfter401 = resolveDiscoveryContentAccess({ ...successfulAdminQuery, terminalStatus: 401 });
  assert.equal(accessAfter401, "unauthorized");
  assert.deepEqual(selectDiscoveryContentRecords(accessAfter401, privateDrafts, publicRecords), publicRecords);
});

test("shared 409 error is shown only in the matching shared editor", () => {
  const conflict = "Nội dung đã được thay đổi. Tải phiên bản mới nhất.";
  assert.equal(editorConflictMessage(conflict, "record-1", { id: "record-1", origin: "shared" }), conflict);
  assert.equal(editorConflictMessage(conflict, "record-1", { id: "record-2", origin: "shared" }), null);
  assert.equal(editorConflictMessage(conflict, "record-1", { id: "record-1", origin: "preview" }), null);
});

test("datetime-local round-trips the same instant in the Vietnam timezone", () => {
  assert.equal(process.env.TZ, "Asia/Ho_Chi_Minh");
  const source = "2025-06-21T01:30:00.000Z";
  const inputValue = formatDateTimeLocal(source);
  assert.equal(inputValue, "2025-06-21T08:30");
  assert.equal(serializeDateTimeLocal(inputValue), source);
});