import { publishableKeyFromHost } from "@clerk/shared/keys";

/**
 * The publishable key for a request. It names the Clerk host the session belongs to, so the configured key is
 * used as it is. Only a deployment that proxies Clerk through its own domains (CLERK_PROXY_URL, or Replit)
 * derives the key from the host: elsewhere that would point at a `clerk.<host>` address that does not exist.
 */
export function clerkPublishableKey(host: string | undefined, env: NodeJS.ProcessEnv = process.env): string | undefined {
  const key = env["CLERK_PUBLISHABLE_KEY"]?.trim();
  if (host && (env["CLERK_PROXY_URL"] || env["REPL_ID"])) return publishableKeyFromHost(host, key);
  return key || undefined;
}

/** Configuration mistakes that would leave the sign-in form empty. Never includes the keys themselves. */
export function clerkConfigProblems(env: NodeJS.ProcessEnv = process.env): string[] {
  const publishable = env["CLERK_PUBLISHABLE_KEY"]?.trim() ?? "";
  const secret = env["CLERK_SECRET_KEY"]?.trim() ?? "";
  const problems: string[] = [];
  if (!publishable) problems.push("CLERK_PUBLISHABLE_KEY is missing");
  else if (!/^pk_(test|live)_/.test(publishable)) problems.push("CLERK_PUBLISHABLE_KEY must start with pk_test_ or pk_live_");
  if (!secret) problems.push("CLERK_SECRET_KEY is missing");
  else if (!/^sk_(test|live)_/.test(secret)) problems.push("CLERK_SECRET_KEY must start with sk_test_ or sk_live_");
  if (!problems.length && publishable.slice(3, 7) !== secret.slice(3, 7)) problems.push("CLERK_PUBLISHABLE_KEY and CLERK_SECRET_KEY come from different Clerk environments (test and live)");
  return problems;
}
