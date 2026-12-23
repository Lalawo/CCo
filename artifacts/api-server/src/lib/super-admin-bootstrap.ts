import type { Logger } from "pino";

export type AdminAccount = { id: string; emailVerified: boolean };
export type BootstrapDeps = {
  findByEmail: (email: string) => Promise<AdminAccount | null>;
  createUser: (email: string, password: string) => Promise<AdminAccount>;
  /** Records the SUPER_ADMIN membership. False when there is no school row to attach it to. */
  grant: (userId: string) => Promise<boolean>;
};
type BootstrapLog = Pick<Logger, "info" | "warn" | "error">;

/**
 * Operator-only: whoever sets the server's environment names the first super admin.
 * SUPER_ADMIN_EMAIL alone promotes an account that already exists; with SUPER_ADMIN_PASSWORD a missing
 * account is created first. An existing account's password is never changed, and an address its owner has
 * not verified is never promoted. Failures are logged and do not stop the server.
 */
export async function bootstrapSuperAdmin(env: NodeJS.ProcessEnv, deps: BootstrapDeps, log: BootstrapLog): Promise<void> {
  const email = env["SUPER_ADMIN_EMAIL"]?.trim().toLowerCase();
  if (!email) return;
  const password = env["SUPER_ADMIN_PASSWORD"];
  try {
    let account = await deps.findByEmail(email);
    if (!account) {
      if (!password) {
        log.warn("super admin: no account uses SUPER_ADMIN_EMAIL yet; sign up with it, or set SUPER_ADMIN_PASSWORD, then restart");
        return;
      }
      account = await deps.createUser(email, password);
      log.info("super admin: account created");
    }
    if (!account.emailVerified) {
      log.warn("super admin: the account's email is not verified; verify it, then restart");
      return;
    }
    if (await deps.grant(account.id)) log.info("super admin: ready, sign in and open /super-admin (SUPER_ADMIN_PASSWORD can now be removed)");
    else log.warn("super admin: the schools table is empty, so the role could not be recorded");
  } catch (err) {
    // Clerk explains refusals (for example a leaked password) in `errors`. Log only the reasons, not the request.
    const reasons = (err as { errors?: { code?: string; message?: string; longMessage?: string }[] })?.errors
      ?.map((e) => `${e.code}: ${e.longMessage ?? e.message}`);
    log.error({ reasons: reasons?.length ? reasons : [err instanceof Error ? err.message : String(err)] }, "super admin: setup failed");
  }
}

/** Real Clerk and database access, loaded only when the variable is set. */
export async function runSuperAdminBootstrap(log: BootstrapLog): Promise<void> {
  if (!process.env["SUPER_ADMIN_EMAIL"]?.trim()) return;
  const [{ clerkClient }, { db, schoolMembershipsTable, schoolsTable }, { asc }] = await Promise.all([
    import("@clerk/express"), import("@workspace/db"), import("drizzle-orm"),
  ]);
  type ClerkUser = Awaited<ReturnType<typeof clerkClient.users.getUser>>;
  const toAccount = (user: ClerkUser, email: string): AdminAccount => ({
    id: user.id,
    emailVerified: user.emailAddresses.some((e) => e.emailAddress.toLowerCase() === email && e.verification?.status === "verified"),
  });
  await bootstrapSuperAdmin(process.env, {
    findByEmail: async (email) => {
      const { data } = await clerkClient.users.getUserList({ emailAddress: [email], limit: 1 });
      return data[0] ? toAccount(data[0], email) : null;
    },
    // Clerk's own password checks stay on: it refuses short or publicly leaked passwords.
    createUser: async (email, password) => toAccount(await clerkClient.users.createUser({ emailAddress: [email], password }), email),
    grant: async (userId) => {
      // Memberships must reference a school; SUPER_ADMIN applies to the whole platform whichever one it is.
      const [school] = await db.select({ id: schoolsTable.id }).from(schoolsTable).orderBy(asc(schoolsTable.id)).limit(1);
      if (!school) return false;
      await db.insert(schoolMembershipsTable).values({ userId, schoolId: school.id, role: "SUPER_ADMIN" }).onConflictDoNothing();
      return true;
    },
  }, log);
}
