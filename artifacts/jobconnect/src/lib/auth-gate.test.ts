import assert from "node:assert/strict";
import test from "node:test";
import { dialogCallbackTarget, gateFor, nextFromSearch, resolveGateDestination, safeNext } from "./auth-gate.ts";

test("gates portal links but not public pages", () => {
  assert.equal(gateFor("/dang-tin")?.audience, "employer");
  assert.equal(gateFor("/employer/jobs")?.audience, "employer");
  assert.equal(gateFor("/school-admin")?.audience, "school");
  assert.equal(gateFor("/candidate")?.audience, "candidate");
  assert.equal(gateFor("/nha-tuyen-dung"), null);
  assert.equal(gateFor("/employers"), null);
  assert.equal(gateFor("/viec-lam"), null);
});

test("only accepts same-site destinations", () => {
  assert.equal(safeNext("/employer"), "/employer");
  assert.equal(safeNext("//evil.example"), null);
  assert.equal(safeNext("https://evil.example"), null);
  assert.equal(safeNext("/\\evil"), null);
  assert.equal(safeNext(null), null);
});

test("the post-a-job shortcut lands on the job form", () => {
  assert.equal(resolveGateDestination("/dang-tin"), "/employer/jobs/create");
  assert.equal(resolveGateDestination("/employer/jobs"), "/employer/jobs");
});

test("the destination survives the trip through Google", () => {
  const origin = "https://site.example";
  const carried = (url: string) => `?sign_in_force_redirect_url=${encodeURIComponent(url)}`;
  assert.equal(nextFromSearch("?next=%2Femployer", origin), "/employer");
  assert.equal(nextFromSearch(carried(`${origin}/auth/complete?next=%2Femployer%2Fjobs`), origin), "/employer/jobs");
  assert.equal(nextFromSearch(carried("https://evil.example/auth/complete?next=%2Femployer"), origin), null);
  assert.equal(nextFromSearch(carried(`${origin}/auth/complete?next=%2F%2Fevil.example`), origin), null);
  assert.equal(nextFromSearch("", origin), null);
});

test("a Google sign-in started in the dialog is finished on the sign-in page", () => {
  assert.equal(dialogCallbackTarget("#/sso-callback?a=1"), "/sign-in/sso-callback?a=1");
  assert.equal(dialogCallbackTarget("#/sso-callback"), "/sign-in/sso-callback");
  assert.equal(dialogCallbackTarget("#viec-lam"), null);
});
