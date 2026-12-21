import assert from "node:assert/strict";
import test from "node:test";
import { gateFor, resolveGateDestination, safeNext } from "./auth-gate.ts";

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
