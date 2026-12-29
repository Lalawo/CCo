import { getAuth } from "@clerk/express";
import { and, eq, inArray } from "drizzle-orm";
import type { Request, RequestHandler } from "express";
import { db, schoolMembershipsTable } from "@workspace/db";
import { membershipAccountActive } from "./accountStatus";
import { apiGuardPolicy } from "./apiSecurityPolicy";

const ADMIN_ROLES = ["SYSTEM_ADMIN", "SUPER_ADMIN"] as const;
const SCHOOL_DATA_ROLES = ["SCHOOL_ADMIN", ...ADMIN_ROLES] as const;
function selectedSchoolId(req: Request): number | null {
  const queryValue = req.query["schoolId"];
  const bodyValue = req.body && typeof req.body === "object"
    ? (req.body as Record<string, unknown>).schoolId
    : undefined;
  const parse = (value: unknown): number | null => {
    if (Array.isArray(value) || (typeof value !== "string" && typeof value !== "number")) return null;
    if (typeof value === "string" && !/^[1-9]\d*$/.test(value)) return null;
    const schoolId = Number(value);
    return Number.isSafeInteger(schoolId) && schoolId > 0 ? schoolId : null;
  };
  const querySchoolId = queryValue === undefined ? undefined : parse(queryValue);
  const bodySchoolId = bodyValue === undefined ? undefined : parse(bodyValue);
  if (
    querySchoolId === null || bodySchoolId === null ||
    querySchoolId !== undefined && bodySchoolId !== undefined && querySchoolId !== bodySchoolId
  ) return null;
  return querySchoolId ?? bodySchoolId ?? null;
}

async function clerkUserId(req: Request): Promise<string | null> {
  return getAuth(req).userId ?? null;
}

async function hasVerifiedAdminMembership(userId: string): Promise<boolean> {
  const memberships = await db.select({ role: schoolMembershipsTable.role })
    .from(schoolMembershipsTable)
    .where(and(
      eq(schoolMembershipsTable.userId, userId), membershipAccountActive,
      inArray(schoolMembershipsTable.role, [...ADMIN_ROLES]),
    ));
  return memberships.length > 0;
}

async function hasVerifiedSchoolDataMembership(userId: string, schoolId: number): Promise<boolean> {
  const memberships = await db.select({
    role: schoolMembershipsTable.role,
    schoolId: schoolMembershipsTable.schoolId,
  })
    .from(schoolMembershipsTable)
    .where(and(
      eq(schoolMembershipsTable.userId, userId), membershipAccountActive,
      inArray(schoolMembershipsTable.role, [...SCHOOL_DATA_ROLES]),
    ));
  return memberships.some((membership) =>
    ADMIN_ROLES.includes(membership.role as (typeof ADMIN_ROLES)[number]) ||
    membership.role === "SCHOOL_ADMIN" && membership.schoolId === schoolId
  );
}

function unauthorized(res: Parameters<RequestHandler>[1], authenticated: boolean): void {
  res.status(authenticated ? 403 : 401).json({
    error: authenticated
      ? "Tài khoản không có quyền truy cập API này."
      : "Cần đăng nhập bằng phiên Clerk hợp lệ.",
  });
}

export const apiSecurityMiddleware: RequestHandler = async (req, res, next): Promise<void> => {
  const policy = apiGuardPolicy(req.method, req.path);
  if (policy === "public" || policy === "education" || policy === "delegated") {
    next();
    return;
  }

  let userId: string | null;
  try {
    userId = await clerkUserId(req);
  } catch {
    unauthorized(res, false);
    return;
  }
  if (!userId) {
    unauthorized(res, false);
    return;
  }

  try {
    if (policy === "school-data") {
      const schoolId = selectedSchoolId(req);
      if (schoolId === null) {
        res.status(400).json({ error: "Cần cung cấp schoolId hợp lệ." });
        return;
      }
      if (!(await hasVerifiedSchoolDataMembership(userId, schoolId))) {
        unauthorized(res, true);
        return;
      }
      next();
      return;
    }

    if (policy === "school-portal") {
      const schoolId = selectedSchoolId(req);
      const needsSchoolSelector =
        req.path === "/school/jobs" || req.path.startsWith("/school/jobs/") ||
        req.path === "/school/admissions" || req.path.startsWith("/school/admissions/") ||
        req.path === "/school/stats" ||
        req.path === "/school/students" ||
        req.path === "/school/internships";
      if (needsSchoolSelector && schoolId === null) {
        res.status(400).json({ error: "Cần cung cấp schoolId cụ thể; không được dùng trường mặc định." });
        return;
      }
      const isAdmin = await hasVerifiedAdminMembership(userId);
      const hasSchoolAccess = schoolId !== null && await hasVerifiedSchoolDataMembership(userId, schoolId);
      if (!isAdmin && !hasSchoolAccess) {
        unauthorized(res, true);
        return;
      }
      next();
      return;
    }

    if (!(await hasVerifiedAdminMembership(userId))) {
      unauthorized(res, true);
      return;
    }
    next();
  } catch {
    // Membership lookup failures are not authorization: fail closed.
    res.status(503).json({ error: "Không thể xác minh quyền truy cập hiện tại." });
  }
};