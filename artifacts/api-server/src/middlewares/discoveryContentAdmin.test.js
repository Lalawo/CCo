import assert from "node:assert/strict";
import test from "node:test";
import { requireDiscoveryContentSuperAdmin } from "./discoveryContentAdmin.ts";

function runGuard(middleware, req) {
  let result;
  let forwardedError;
  let nextCalled = false;
  const res = {
    status(code) {
      result = { status: code };
      return this;
    },
    json(body) {
      result.body = body;
      return this;
    },
  };
  return middleware(req, res, error => {
    forwardedError = error;
    nextCalled = true;
  }).then(() => ({ ...result, forwardedError, nextCalled }));
}

test("spoofed identity headers never substitute for a verified Clerk principal", async () => {
  const middleware = requireDiscoveryContentSuperAdmin(async req => req.verifiedClerkUserId ?? null, async () => true);
  for (const headers of [
    { "x-user-id": "admin", "x-role": "SUPER_ADMIN" },
    { "x-clerk-user-id": "admin", "x-clerk-role": "SUPER_ADMIN" },
    { authorization: "Bearer demo-super-admin" },
  ]) {
    const result = await runGuard(middleware, { headers });
    assert.equal(result.status, 401);
  }
});

test("verified non-super-admin identities are forbidden; persisted SUPER_ADMIN passes", async () => {
  const systemAdmin = requireDiscoveryContentSuperAdmin(async () => "verified-system-admin", async id => id === "verified-super-admin");
  assert.equal((await runGuard(systemAdmin, { headers: {}, verifiedClerkUserId: "verified-system-admin" })).status, 403);

  const superAdmin = requireDiscoveryContentSuperAdmin(async () => "verified-super-admin", async id => id === "verified-super-admin");
  const result = await runGuard(superAdmin, { headers: {} });
  assert.equal(result.status, undefined);
  assert.equal(result.forwardedError, undefined);
  assert.equal(result.nextCalled, true);
});