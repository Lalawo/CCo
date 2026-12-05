import assert from "node:assert/strict";
import test from "node:test";

test("school directory list and detail are readable while internal school profiles remain protected", {
  skip: process.env.SCHOOLS_REAL_DB_TEST !== "1",
}, async () => {
  assert.equal(process.env.NODE_ENV, "development");
  assert.equal(Boolean(process.env.REPLIT_DEPLOYMENT), false);

  const apiBase = new URL(process.env.SCHOOLS_API_BASE_URL ?? "http://127.0.0.1:8080/api");
  assert.ok(["127.0.0.1", "localhost", "::1"].includes(apiBase.hostname), "tests may only target a local development API");
  const apiRoot = new URL(apiBase.href.endsWith("/") ? apiBase.href : `${apiBase.href}/`);

  const listResponse = await fetch(new URL("schools", apiRoot));
  assert.equal(listResponse.status, 200);
  const schools = await listResponse.json() as Array<Record<string, unknown>>;
  assert.ok(Array.isArray(schools));
  assert.ok(schools.length > 0, "expected at least one school for portal selection");
  for (const school of schools) {
    assert.ok(Number.isSafeInteger(school.id) && Number(school.id) > 0);
    assert.equal(typeof school.name, "string");
    assert.equal("profileVerificationStatus" in school, false);
    assert.equal("partnerCompanyCount" in school, true);
  }

  const selected = schools[0];
  const detailResponse = await fetch(new URL(`schools/${selected.id}`, apiRoot));
  assert.equal(detailResponse.status, 200);
  const detail = await detailResponse.json() as Record<string, unknown>;
  assert.equal(detail.id, selected.id);
  assert.equal(detail.name, selected.name);
  assert.equal("profileVerificationStatus" in detail, false);
  assert.equal("partnerCompanyCount" in detail, true);

  const internalProfileResponse = await fetch(
    new URL(`education/schools/${selected.id}/profile`, apiRoot),
  );
  assert.ok(
    internalProfileResponse.status === 401 || internalProfileResponse.status === 403,
    `expected unauthenticated school profile access to be denied, received ${internalProfileResponse.status}`,
  );
});
