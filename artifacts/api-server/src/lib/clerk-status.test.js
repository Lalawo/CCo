import assert from "node:assert/strict";
import test from "node:test";
import { checkSignIn, clerkHostOf, onWrongDomain } from "./clerk-status.ts";

const key = (kind, host) => `pk_${kind}_${Buffer.from(`${host}$`).toString("base64").replace(/=+$/, "")}`;
const testEnv = { CLERK_PUBLISHABLE_KEY: key("test", "calm-fox-1.clerk.accounts.dev"), CLERK_SECRET_KEY: "sk_test_abc" };
const liveEnv = { CLERK_PUBLISHABLE_KEY: key("live", "clerk.example.vn"), CLERK_SECRET_KEY: "sk_live_abc" };
const clerk = ({ secretStatus = 200, secretKid = "ins_1", mode = "public", down = false } = {}) => async (url) => {
  const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
  if (url.startsWith("https://api.clerk.com/")) return json({ keys: [{ kid: secretKid }] }, secretStatus);
  if (down) throw new Error("unreachable");
  return url.endsWith("/v1/environment") ? json({ user_settings: { sign_up: { mode } } }) : json({ keys: [{ kid: "ins_1" }] });
};
const problems = async (env, options) => (await checkSignIn(env, clerk(options))).problems;

test("reads the Clerk host from the publishable key", () => {
  assert.equal(clerkHostOf(testEnv.CLERK_PUBLISHABLE_KEY), "calm-fox-1.clerk.accounts.dev");
  assert.equal(clerkHostOf("pk_test_???"), null);
});

test("a correct setup has no problems and leaks no key", async () => {
  const status = await checkSignIn(testEnv, clerk());
  assert.deepEqual(status, { ok: true, environment: "test", clerkHost: "calm-fox-1.clerk.accounts.dev", problems: [] });
  assert.deepEqual(await problems(liveEnv), []);
});

test("names each mistake that stops people from signing in", async () => {
  assert.deepEqual(await problems({}), ["missing_keys"]);
  assert.deepEqual(await problems({ ...testEnv, CLERK_SECRET_KEY: "sk_live_x" }), ["keys_mismatch"]);
  assert.deepEqual(await problems({ ...testEnv, CLERK_PUBLISHABLE_KEY: "pk_test_x" }), ["invalid_keys"]);
  assert.deepEqual(await problems(testEnv, { down: true }), ["clerk_unreachable"]);
  assert.deepEqual(await problems(testEnv, { secretStatus: 401 }), ["secret_rejected"]);
  assert.deepEqual(await problems(testEnv, { secretKid: "ins_2" }), ["keys_mismatch"]);
  assert.deepEqual(await problems(testEnv, { mode: "restricted" }), ["sign_up_closed"]);
});

test("a live key is only valid on its own domain", () => {
  assert.equal(onWrongDomain(liveEnv, "temporary.example.net"), true);
  assert.equal(onWrongDomain(liveEnv, "example.vn"), false);
  assert.equal(onWrongDomain(liveEnv, "www.example.vn:443"), false);
  assert.equal(onWrongDomain(testEnv, "temporary.example.net"), false);
});
