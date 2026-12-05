import assert from "node:assert/strict";
import test from "node:test";
import { buildCompanyReviewEmail } from "./company-review-email.ts";

test("review email contains only the decision, explanation, and return link", () => {
  const email = buildCompanyReviewEmail({
    companyName: "Công ty <ABC>",
    decision: "changes_requested",
    reason: "Vui lòng cập nhật hồ sơ liên hệ.",
  });

  assert.match(email.subject, /cần bổ sung thông tin/);
  assert.match(email.text, /Vui lòng cập nhật hồ sơ liên hệ/);
  assert.match(email.text, /https:\/\/careerconnect\.vn\/employer\/settings/);
  assert.match(email.html, /Công ty &lt;ABC&gt;/);
  assert.doesNotMatch(email.text + email.html, /tax.?code|mã số thuế|proof document|tài liệu minh chứng/i);
});

test("review email HTML escapes review text", () => {
  const email = buildCompanyReviewEmail({
    companyName: "<img src=x onerror=alert(1)>",
    decision: "rejected",
    reason: "<script>alert(1)</script>",
  });
  assert.doesNotMatch(email.html, /<script>|<img/);
  assert.match(email.html, /&lt;script&gt;/);
});
