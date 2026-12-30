import { clerkClient, getAuth } from "@clerk/express";
import { and, eq, isNull, sql } from "drizzle-orm";
import type { Request, RequestHandler, Response } from "express";
import {
  db, usersTable, candidateProfilesTable, companyMembershipsTable, companiesTable, schoolMembershipsTable,
  type User, type CandidateProfile,
} from "@workspace/db";
import { HttpError } from "./http";
import { visitOf } from "./analytics-events";
import { recordAcquisition } from "./analytics-recording";
import { markActive } from "./analytics-tracking";

export type ExternalProfile = { email: string; emailVerified: boolean; fullName: string; avatarUrl: string | null };
export type ExternalIdentity = {
  authId: string;
  loadProfile: () => Promise<ExternalProfile>;
  /** True only when the provider confirms that this other account no longer exists there. */
  isGone?: (otherAuthId: string) => Promise<boolean>;
};
/** Returns who the request is authenticated as at the identity provider, or null. */
export type IdentityResolver = (req: Request) => Promise<ExternalIdentity | null>;

export const clerkIdentityResolver: IdentityResolver = async (req) => {
  const authId = getAuth(req).userId;
  if (!authId) return null;
  return {
    authId,
    loadProfile: async () => {
      const user = await clerkClient.users.getUser(authId);
      const primary = user.primaryEmailAddress ?? user.emailAddresses[0];
      return {
        email: primary?.emailAddress ?? "",
        emailVerified: primary?.verification?.status === "verified",
        fullName: [user.lastName, user.firstName].filter(Boolean).join(" ") || user.username || primary?.emailAddress.split("@")[0] || "Người dùng",
        avatarUrl: user.imageUrl ?? null,
      };
    },
    // Any other failure (network, wrong key) must not count as "gone": it would hand the account over.
    isGone: (otherAuthId) => clerkClient.users.getUser(otherAuthId).then(() => false, (err: { status?: number }) => err?.status === 404),
  };
};

/**
 * The same person signs up again after their provider account was deleted, or after the site moved to another
 * Clerk application. They proved they own the address and the old sign-in cannot be used any more, so their
 * profile, companies and school roles follow them to the new one.
 */
async function relinkUser(identity: ExternalIdentity, email: string): Promise<User | null> {
  const [owner] = await db.select().from(usersTable).where(sql`lower(${usersTable.email}) = ${email}`);
  const oldAuthId = owner?.authProviderId;
  if (!owner || !oldAuthId || oldAuthId === identity.authId || !(await identity.isGone?.(oldAuthId))) return null;
  return db.transaction(async (tx) => {
    const [moved] = await tx.update(usersTable).set({ authProviderId: identity.authId, lastLoginAt: new Date() })
      .where(and(eq(usersTable.id, owner.id), eq(usersTable.authProviderId, oldAuthId))).returning();
    if (!moved) return null;
    const old = await tx.delete(schoolMembershipsTable).where(eq(schoolMembershipsTable.userId, oldAuthId)).returning();
    if (old.length) await tx.insert(schoolMembershipsTable).values(old.map((m) => ({ ...m, userId: identity.authId }))).onConflictDoNothing();
    return moved;
  });
}

/**
 * Maps the provider identity to exactly one `users` row.
 * First sign-in: claim a legacy row with the same *verified* e-mail, otherwise create one.
 */
async function provisionUser(identity: ExternalIdentity, req: Request): Promise<User> {
  const [existing] = await db.select().from(usersTable).where(eq(usersTable.authProviderId, identity.authId));
  if (existing) return existing;

  const profile = await identity.loadProfile();
  const email = profile.email.trim().toLowerCase();
  if (!email) throw new HttpError(403, "Tài khoản chưa có email, vui lòng bổ sung email để tiếp tục.");

  if (profile.emailVerified) {
    const [claimed] = await db.update(usersTable)
      .set({ authProviderId: identity.authId, avatarUrl: profile.avatarUrl, lastLoginAt: new Date() })
      .where(and(sql`lower(${usersTable.email}) = ${email}`, isNull(usersTable.authProviderId)))
      .returning();
    if (claimed) return claimed;
  }

  const [created] = await db.insert(usersTable)
    .values({ authProviderId: identity.authId, email, fullName: profile.fullName, avatarUrl: profile.avatarUrl, lastLoginAt: new Date() })
    .onConflictDoNothing()
    .returning();
  if (created) { await recordAcquisition(created.id, visitOf(req)); return created; }

  // Lost a race with a parallel first request, or the e-mail belongs to another account.
  const [raced] = await db.select().from(usersTable).where(eq(usersTable.authProviderId, identity.authId));
  if (raced) return raced;
  const relinked = profile.emailVerified ? await relinkUser(identity, email) : null;
  if (relinked) return relinked;
  throw new HttpError(409, "Email này đã gắn với một tài khoản khác. Vui lòng xác minh email hoặc liên hệ hỗ trợ.");
}

export function createAuth(resolveIdentity: IdentityResolver) {
  async function currentUser(req: Request, res: Response): Promise<User | null> {
    if (res.locals.ccUserLoaded) return res.locals.ccUser as User | null;
    const identity = await resolveIdentity(req);
    const user = identity ? await provisionUser(identity, req) : null;
    if (user && user.status !== "active") throw new HttpError(403, `Tài khoản đã bị khóa.${user.suspendedReason ? ` Lý do: ${user.suspendedReason}` : ""}`);
    if (user) await markActive(user.id);
    res.locals.ccUserLoaded = true;
    res.locals.ccUser = user;
    return user;
  }

  const requireUser: RequestHandler = async (req, res, next) => {
    const user = await currentUser(req, res);
    if (!user) throw new HttpError(401, "Vui lòng đăng nhập để tiếp tục.");
    next();
  };

  return { currentUser, requireUser };
}

export function userOf(res: Response): User {
  return res.locals.ccUser as User;
}

export async function getOrCreateProfile(user: User): Promise<CandidateProfile> {
  const [found] = await db.select().from(candidateProfilesTable).where(eq(candidateProfilesTable.userId, user.id));
  if (found) return found;
  const [created] = await db.insert(candidateProfilesTable).values({ userId: user.id }).onConflictDoNothing().returning();
  if (created) return created;
  const [again] = await db.select().from(candidateProfilesTable).where(eq(candidateProfilesTable.userId, user.id));
  return again!;
}

const ROLE_RANK: Record<string, number> = { VIEWER: 1, HIRING_MANAGER: 2, RECRUITER: 3, ADMIN: 4, OWNER: 5 };

/** Tenant check: the user must be an active member of this company with at least `minRole`. */
export async function requireCompanyRole(user: User, companyId: number, minRole: keyof typeof ROLE_RANK = "VIEWER") {
  const [row] = await db.select({ membershipId: companyMembershipsTable.id, role: companyMembershipsTable.role, companyStatus: companiesTable.status, companyName: companiesTable.name })
    .from(companyMembershipsTable)
    .innerJoin(companiesTable, eq(companiesTable.id, companyMembershipsTable.companyId))
    .where(and(
      eq(companyMembershipsTable.userId, user.id),
      eq(companyMembershipsTable.companyId, companyId),
      eq(companyMembershipsTable.status, "active"),
    ));
  if (!row || (ROLE_RANK[row.role] ?? 0) < ROLE_RANK[minRole]!) {
    throw new HttpError(403, "Bạn không có quyền thực hiện thao tác này với doanh nghiệp.");
  }
  return row;
}
