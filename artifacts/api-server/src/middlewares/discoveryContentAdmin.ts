import { getAuth } from "@clerk/express";
import { and, eq } from "drizzle-orm";
import type { Request, RequestHandler } from "express";

type PrincipalResolver = (req: Request) => Promise<string | null>;
type SuperAdminLookup = (userId: string) => Promise<boolean>;

const clerkPrincipal: PrincipalResolver = async req => getAuth(req).userId ?? null;
const persistedPlatformSuperAdmin: SuperAdminLookup = async userId => {
  const { db, schoolMembershipsTable } = await import("@workspace/db");
  const [membership] = await db.select({ id: schoolMembershipsTable.id })
    .from(schoolMembershipsTable)
    .where(and(
      eq(schoolMembershipsTable.userId, userId),
      eq(schoolMembershipsTable.role, "SUPER_ADMIN"),
    ))
    .limit(1);
  return membership !== undefined;
};

/**
 * Discovery CMS requires the exact persisted SUPER_ADMIN role. This additional
 * guard intentionally does not accept SYSTEM_ADMIN, school roles, identity
 * headers, request-body identities, or the demo login.
 */
export function requireDiscoveryContentSuperAdmin(
  resolvePrincipal: PrincipalResolver = clerkPrincipal,
  lookupSuperAdmin: SuperAdminLookup = persistedPlatformSuperAdmin,
): RequestHandler {
  return async (req, res, next): Promise<void> => {
    let userId: string | null;
    try {
      userId = await resolvePrincipal(req);
    } catch {
      res.status(401).json({ error: "Cần đăng nhập bằng phiên Clerk hợp lệ." });
      return;
    }
    if (!userId) {
      res.status(401).json({ error: "Cần đăng nhập bằng phiên Clerk hợp lệ." });
      return;
    }
    try {
      if (!(await lookupSuperAdmin(userId))) {
        res.status(403).json({ error: "Thao tác này chỉ dành cho quản trị viên nền tảng SUPER_ADMIN." });
        return;
      }
      next();
    } catch {
      res.status(503).json({ error: "Không thể xác minh quyền quản trị hiện tại." });
    }
  };
}