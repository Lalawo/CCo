import { getAuth } from "@clerk/express";
import { and, eq, inArray } from "drizzle-orm";
import type { Request, Response } from "express";
import { db, schoolMembershipsTable } from "@workspace/db";
import { membershipAccountActive } from "./accountStatus";
import { educationMembershipAllows } from "./educationAccessPolicy";

export type EducationRole =
  | "SUPER_ADMIN" | "SYSTEM_ADMIN" | "SCHOOL_ADMIN"
  | "ADMISSION_OFFICER" | "ACADEMIC_OFFICER"
  | "FINANCE_OFFICER" | "VIEWER";

export const educationRoles: EducationRole[] = [
  "SUPER_ADMIN", "SYSTEM_ADMIN", "SCHOOL_ADMIN",
  "ADMISSION_OFFICER", "ACADEMIC_OFFICER", "FINANCE_OFFICER", "VIEWER",
];

export { educationMembershipAllows } from "./educationAccessPolicy";

/**
 * Only a server-verified Clerk session and a persisted membership can grant access.
 * Never derive a role or tenant from localStorage, request bodies, or test-login.
 */
export async function requireEducationAccess(
  req: Request, res: Response, schoolId: number, allowedRoles: EducationRole[],
): Promise<{ userId: string; role: EducationRole } | null> {
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Cần đăng nhập bằng tài khoản được cấp quyền." });
    return null;
  }
  if (!Number.isSafeInteger(schoolId) || schoolId <= 0) {
    res.status(400).json({ error: "Mã trường không hợp lệ." });
    return null;
  }
  const roles = await db.select({
    schoolId: schoolMembershipsTable.schoolId,
    role: schoolMembershipsTable.role,
  }).from(schoolMembershipsTable)
    .where(and(eq(schoolMembershipsTable.userId, userId), membershipAccountActive, inArray(schoolMembershipsTable.role, allowedRoles)));
  const role = educationMembershipAllows(roles, schoolId, allowedRoles) as EducationRole | null;
  if (!role) {
    res.status(403).json({ error: "Tài khoản chưa được cấp quyền cho trường này." });
    return null;
  }
  return { userId, role };
}