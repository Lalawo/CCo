import assert from "node:assert/strict";
import test from "node:test";
import { apiGuardPolicy } from "./apiSecurityPolicy.ts";

test("only the published website snapshot is public", () => {
  assert.equal(apiGuardPolicy("GET", "/website"), "public");
  assert.equal(apiGuardPolicy("HEAD", "/website/"), "public");
  assert.equal(apiGuardPolicy("PUT", "/website"), "admin");
  assert.equal(apiGuardPolicy("GET", "/admin/website"), "admin");
  assert.equal(apiGuardPolicy("PUT", "/admin/website"), "admin");
  assert.equal(apiGuardPolicy("POST", "/admin/website/publish"), "admin");
});

test("company logos are public to read only", () => {
  assert.equal(apiGuardPolicy("GET", "/companies/17/logo"), "public");
  assert.equal(apiGuardPolicy("PUT", "/companies/17/logo"), "admin");
  assert.equal(apiGuardPolicy("GET", "/companies/17/other"), "admin");
});

test("only explicit admission score GET/HEAD paths enter the anonymous allowlist", () => {
  assert.equal(apiGuardPolicy("GET", "/admission-scores"), "public");
  assert.equal(apiGuardPolicy("GET", "/admission-scores/compare"), "public");
  assert.equal(apiGuardPolicy("HEAD", "/admission-scores/compare/"), "public");
  assert.equal(apiGuardPolicy("POST", "/admission-scores"), "admin");
  assert.equal(apiGuardPolicy("GET", "/admission-scores/other"), "admin");
});

test("only the public discovery-content GET is anonymous; admin CMS remains protected", () => {
  assert.equal(apiGuardPolicy("GET", "/discovery-content"), "public");
  assert.equal(apiGuardPolicy("HEAD", "/discovery-content/"), "public");
  assert.equal(apiGuardPolicy("POST", "/discovery-content"), "admin");
  assert.equal(apiGuardPolicy("GET", "/admin/discovery-content"), "admin");
  assert.equal(apiGuardPolicy("POST", "/admin/discovery-content"), "admin");
  assert.equal(apiGuardPolicy("GET", "/admin/discovery-content/00000000-0000-4000-8000-000000000000/history"), "admin");
  assert.equal(apiGuardPolicy("POST", "/admin/companies/17/review"), "admin");
});

test("editor routes require education authorization and unknown reads deny by default", () => {
  assert.equal(apiGuardPolicy("POST", "/education/me/dev-school-approval"), "education");
  assert.equal(apiGuardPolicy("GET", "/schools/14/admission-news"), "education");
  assert.equal(apiGuardPolicy("POST", "/schools/14/admission-news"), "education");
  assert.equal(apiGuardPolicy("PUT", "/schools/14/admission-news/00000000-0000-4000-8000-000000000000"), "education");
  assert.equal(apiGuardPolicy("DELETE", "/schools/14/admission-news/00000000-0000-4000-8000-000000000000"), "education");
  assert.equal(apiGuardPolicy("GET", "/education/schools/14/admission-scores"), "education");
  assert.equal(apiGuardPolicy("POST", "/education/schools/14/admission-scores"), "education");
  assert.equal(apiGuardPolicy("PUT", "/education/schools/14/admission-scores/00000000-0000-4000-8000-000000000000"), "education");
  assert.equal(apiGuardPolicy("GET", "/education/schools/14/admission-source-hosts"), "education");
  assert.equal(apiGuardPolicy("POST", "/education/schools/14/admission-source-hosts"), "education");
  assert.equal(apiGuardPolicy("POST", "/education/schools/14/admission-source-hosts/00000000-0000-4000-8000-000000000000/review"), "education");
  assert.equal(apiGuardPolicy("GET", "/education/schools/14/profile"), "education");
  assert.equal(apiGuardPolicy("PUT", "/education/schools/14/profile"), "education");
  assert.equal(apiGuardPolicy("GET", "/education/schools/14/overview"), "education");
  assert.equal(apiGuardPolicy("PUT", "/schools/14"), "admin");
  assert.equal(apiGuardPolicy("GET", "/legacy/secret-records"), "admin");
});
test("company analytics authenticates itself; platform analytics stays with administrators", () => {
  assert.equal(apiGuardPolicy("GET", "/company/analytics/overview"), "delegated");
  assert.equal(apiGuardPolicy("GET", "/school/analytics/overview"), "delegated");
  assert.equal(apiGuardPolicy("GET", "/company/analyticsx"), "admin");
  assert.equal(apiGuardPolicy("GET", "/school/analyticsx"), "school-portal");
  assert.equal(apiGuardPolicy("GET", "/admin/analytics/overview"), "admin");
  assert.equal(apiGuardPolicy("GET", "/admin/analytics/company/1/overview"), "admin");
});
