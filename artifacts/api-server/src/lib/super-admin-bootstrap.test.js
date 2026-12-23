import assert from "node:assert/strict";
import test from "node:test";
import { bootstrapSuperAdmin } from "./super-admin-bootstrap.ts";
import { clerkConfigProblems, clerkPublishableKey } from "./clerk-config.ts";

function setup(existing, createError) {
  const calls = [];
  const logs = [];
  const record = (...args) => { logs.push(JSON.stringify(args)); };
  return {
    calls, logs,
    log: { info: record, warn: record, error: record },
    deps: {
      findByEmail: async (email) => { calls.push(`find ${email}`); return existing; },
      createUser: async (email) => {
        calls.push(`create ${email}`);
        if (createError) throw createError;
        return { id: "user_new", emailVerified: true };
      },
      grant: async (id) => { calls.push(`grant ${id}`); return true; },
    },
  };
}
const PASSWORD = "test-only-value";

test("nothing happens without SUPER_ADMIN_EMAIL", async () => {
  const s = setup(null);
  await bootstrapSuperAdmin({ SUPER_ADMIN_PASSWORD: PASSWORD }, s.deps, s.log);
  assert.deepEqual(s.calls, []);
});

test("creates a missing account and grants the role without logging the password", async () => {
  const s = setup(null);
  await bootstrapSuperAdmin({ SUPER_ADMIN_EMAIL: " Admin@Example.com ", SUPER_ADMIN_PASSWORD: PASSWORD }, s.deps, s.log);
  assert.deepEqual(s.calls, ["find admin@example.com", "create admin@example.com", "grant user_new"]);
  assert.ok(!s.logs.join().includes(PASSWORD));
});

test("promotes an existing verified account and never recreates it", async () => {
  const s = setup({ id: "user_old", emailVerified: true });
  await bootstrapSuperAdmin({ SUPER_ADMIN_EMAIL: "a@example.com", SUPER_ADMIN_PASSWORD: PASSWORD }, s.deps, s.log);
  assert.deepEqual(s.calls, ["find a@example.com", "grant user_old"]);
});

test("does not promote an unverified address or create an account without a password", async () => {
  const unverified = setup({ id: "user_old", emailVerified: false });
  await bootstrapSuperAdmin({ SUPER_ADMIN_EMAIL: "a@example.com" }, unverified.deps, unverified.log);
  assert.deepEqual(unverified.calls, ["find a@example.com"]);
  const missing = setup(null);
  await bootstrapSuperAdmin({ SUPER_ADMIN_EMAIL: "a@example.com" }, missing.deps, missing.log);
  assert.deepEqual(missing.calls, ["find a@example.com"]);
});

test("a refusal from Clerk is logged with its reason and grants nothing", async () => {
  const s = setup(null, { errors: [{ code: "form_password_pwned", message: "Password found in a data breach" }] });
  await bootstrapSuperAdmin({ SUPER_ADMIN_EMAIL: "a@example.com", SUPER_ADMIN_PASSWORD: PASSWORD }, s.deps, s.log);
  assert.ok(!s.calls.some((c) => c.startsWith("grant")));
  assert.match(s.logs.join(), /form_password_pwned/);
});

test("the configured live key is used unchanged unless Clerk is proxied", () => {
  const live = `pk_live_${Buffer.from("clerk.example.com$").toString("base64")}`;
  assert.equal(clerkPublishableKey("temporary-host.example.net", { CLERK_PUBLISHABLE_KEY: live }), live);
  assert.notEqual(clerkPublishableKey("other.example.net", { CLERK_PUBLISHABLE_KEY: live, CLERK_PROXY_URL: "https://other.example.net/api/__clerk" }), live);
  assert.equal(clerkPublishableKey("other.example.net", {}), undefined);
});

test("configuration problems are named without exposing keys", () => {
  assert.equal(clerkConfigProblems({}).length, 2);
  assert.equal(clerkConfigProblems({ CLERK_PUBLISHABLE_KEY: "pk_test_a", CLERK_SECRET_KEY: "sk_live_b" }).length, 1);
  assert.deepEqual(clerkConfigProblems({ CLERK_PUBLISHABLE_KEY: "pk_test_a", CLERK_SECRET_KEY: "sk_test_b" }), []);
});
