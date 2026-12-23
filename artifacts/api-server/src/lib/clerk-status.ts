/** What an operator has to fix, as a code. The browser turns it into Vietnamese; no key is ever included. */
export type SignInProblem =
  | "missing_keys" | "invalid_keys" | "keys_mismatch" | "wrong_domain" | "clerk_unreachable" | "secret_rejected" | "sign_up_closed";
export type SignInStatus = { ok: boolean; environment: "test" | "live" | null; clerkHost: string | null; problems: SignInProblem[] };

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;
type Jwks = { keys?: { kid?: string }[] };

/** The Clerk host is encoded in the publishable key (base64 of "host$"). */
export function clerkHostOf(publishableKey: string): string | null {
  const encoded = /^pk_(?:test|live)_(.+)$/.exec(publishableKey)?.[1];
  if (!encoded) return null;
  const host = Buffer.from(encoded, "base64").toString("utf8").replace(/\$$/, "");
  return /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(host) ? host.toLowerCase() : null;
}

/** A live key only works on the domain registered in Clerk: clerk.example.com serves example.com. */
export function onWrongDomain(env: NodeJS.ProcessEnv, siteHost: string | undefined): boolean {
  const publishable = env["CLERK_PUBLISHABLE_KEY"]?.trim() ?? "";
  const clerkHost = clerkHostOf(publishable);
  if (!publishable.startsWith("pk_live_") || env["CLERK_PROXY_URL"] || !clerkHost || !siteHost) return false;
  const domain = clerkHost.replace(/^clerk\./, "");
  const host = siteHost.toLowerCase().replace(/:\d+$/, "");
  return host !== domain && !host.endsWith(`.${domain}`);
}

/** Checks the running server's sign-in configuration against Clerk itself, the way a visitor's browser will use it. */
export async function checkSignIn(env: NodeJS.ProcessEnv, fetchImpl: Fetch = fetch): Promise<SignInStatus> {
  const publishable = env["CLERK_PUBLISHABLE_KEY"]?.trim() ?? "";
  const secret = env["CLERK_SECRET_KEY"]?.trim() ?? "";
  const clerkHost = clerkHostOf(publishable);
  const environment = publishable.startsWith("pk_live_") ? "live" : publishable.startsWith("pk_test_") ? "test" : null;
  const done = (problems: SignInProblem[]): SignInStatus => ({ ok: !problems.length, environment, clerkHost, problems });

  if (!publishable || !secret) return done(["missing_keys"]);
  if (!clerkHost || !environment || !/^sk_(test|live)_/.test(secret)) return done(["invalid_keys"]);
  if (!secret.startsWith(`sk_${environment}_`)) return done(["keys_mismatch"]);

  const problems: SignInProblem[] = [];

  const get = async <T>(url: string, headers?: Record<string, string>): Promise<{ status: number; body: T | null }> => {
    try {
      const response = await fetchImpl(url, { headers, signal: AbortSignal.timeout(6000) });
      return { status: response.status, body: response.ok ? await response.json() as T : null };
    } catch {
      return { status: 0, body: null };
    }
  };
  const api = (env["CLERK_API_URL"]?.trim() || "https://api.clerk.com").replace(/\/$/, "");
  const [environmentInfo, publicKeys, secretKeys] = await Promise.all([
    get<{ user_settings?: { sign_up?: { mode?: string } } }>(`https://${clerkHost}/v1/environment`),
    get<Jwks>(`https://${clerkHost}/.well-known/jwks.json`),
    get<Jwks>(`${api}/v1/jwks`, { Authorization: `Bearer ${secret}` }),
  ]);
  if (!environmentInfo.body && !publicKeys.body) problems.push("clerk_unreachable");
  if (secretKeys.status === 401 || secretKeys.status === 403) problems.push("secret_rejected");
  const kids = (jwks: Jwks | null) => (jwks?.keys ?? []).map((k) => k.kid).filter(Boolean);
  const [pub, sec] = [kids(publicKeys.body), kids(secretKeys.body)];
  if (pub.length && sec.length && !pub.some((kid) => sec.includes(kid))) problems.push("keys_mismatch");
  const mode = environmentInfo.body?.user_settings?.sign_up?.mode;
  if (mode && mode !== "public") problems.push("sign_up_closed");
  return done(problems);
}
