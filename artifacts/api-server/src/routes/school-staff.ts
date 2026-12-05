import { clerkClient } from "@clerk/express";
import { and, asc, count, eq, inArray, sql } from "drizzle-orm";
import { Router, type IRouter, type Request } from "express";
import {
  AddSchoolStaffBody,
  AddSchoolStaffParams,
  AddSchoolStaffResponse,
  ListSchoolStaffParams,
  ListSchoolStaffResponse,
  RevokeSchoolStaffParams,
  UpdateSchoolStaffRoleBody,
  UpdateSchoolStaffRoleParams,
  UpdateSchoolStaffRoleResponse,
} from "@workspace/api-zod";
import {
  auditLogsTable,
  db,
  schoolMembershipsTable,
  schoolsTable,
} from "@workspace/db";
import {
  educationRoles,
  requireEducationAccess,
  type EducationRole,
} from "../middlewares/educationAccess";
import {
  SCHOOL_STAFF_MANAGER_ROLE_CODES,
  SCHOOL_STAFF_ROLE_CODES,
  isSchoolStaffRole,
  wouldRemoveLastSchoolAdmin,
  type SchoolStaffRole,
} from "./schoolStaffPolicy";

const router: IRouter = Router();
const STAFF_MANAGER_ROLES: EducationRole[] = [...SCHOOL_STAFF_MANAGER_ROLE_CODES];

type StaffProfile = { email: string | null; fullName: string | null };

function profileFromClerkUser(user: {
  emailAddresses: Array<{
    id: string;
    emailAddress: string;
    verification?: { status?: string } | null;
  }>;
  primaryEmailAddressId: string | null;
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
}): StaffProfile {
  const verifiedEmails = user.emailAddresses.filter(address => address.verification?.status === "verified");
  const email = verifiedEmails.find(address => address.id === user.primaryEmailAddressId)?.emailAddress
    ?? verifiedEmails[0]?.emailAddress
    ?? null;
  const fullName = user.fullName?.trim()
    || [user.firstName, user.lastName].filter(Boolean).join(" ").trim()
    || null;
  return { email, fullName };
}

async function profilesForUserIds(userIds: string[]): Promise<Map<string, StaffProfile>> {
  const profiles = new Map<string, StaffProfile>();
  const uniqueIds = [...new Set(userIds)];
  for (let index = 0; index < uniqueIds.length; index += 100) {
    const chunk = uniqueIds.slice(index, index + 100);
    const result = await clerkClient.users.getUserList({ userId: chunk, limit: chunk.length });
    for (const user of result.data) profiles.set(user.id, profileFromClerkUser(user));
  }
  return profiles;
}

async function verifiedUserForEmail(email: string) {
  const result = await clerkClient.users.getUserList({ emailAddress: [email], limit: 10 });
  return result.data.find(user =>
    user.emailAddresses.some(address =>
      address.emailAddress.trim().toLocaleLowerCase("en-US") === email
      && address.verification?.status === "verified",
    ),
  ) ?? null;
}

function staffMember(
  userId: string,
  roles: readonly string[],
  createdAt: Date,
  profile: StaffProfile | undefined,
) {
  return {
    userId,
    email: profile?.email ?? null,
    fullName: profile?.fullName ?? null,
    roles: SCHOOL_STAFF_ROLE_CODES.filter(role => roles.includes(role)),
    createdAt: createdAt.toISOString(),
  };
}

function logClerkFailure(req: Request, error: unknown, action: string): void {
  req.log.error({ err: error }, `Could not ${action} Clerk school staff profiles`);
}

router.get("/education/schools/:schoolId/staff", async (req, res): Promise<void> => {
  const params = ListSchoolStaffParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const { schoolId } = params.data;
  if (!await requireEducationAccess(req, res, schoolId, educationRoles)) return;

  const [school] = await db.select({ id: schoolsTable.id })
    .from(schoolsTable)
    .where(eq(schoolsTable.id, schoolId))
    .limit(1);
  if (!school) {
    res.status(404).json({ error: "Không tìm thấy trường." });
    return;
  }

  const rows = await db.select({
    userId: schoolMembershipsTable.userId,
    role: schoolMembershipsTable.role,
    createdAt: schoolMembershipsTable.createdAt,
  })
    .from(schoolMembershipsTable)
    .where(and(
      eq(schoolMembershipsTable.schoolId, schoolId),
      inArray(schoolMembershipsTable.role, [...SCHOOL_STAFF_ROLE_CODES]),
    ))
    .orderBy(asc(schoolMembershipsTable.createdAt));

  const grouped = new Map<string, { roles: string[]; createdAt: Date }>();
  for (const row of rows) {
    const current = grouped.get(row.userId);
    if (current) current.roles.push(row.role);
    else grouped.set(row.userId, { roles: [row.role], createdAt: row.createdAt });
  }

  let profiles: Map<string, StaffProfile>;
  try {
    profiles = await profilesForUserIds([...grouped.keys()]);
  } catch (error) {
    logClerkFailure(req, error, "load");
    res.status(503).json({ error: "Không thể tải danh sách tài khoản nhân sự. Vui lòng thử lại." });
    return;
  }

  const members = [...grouped.entries()].map(([userId, member]) =>
    staffMember(userId, member.roles, member.createdAt, profiles.get(userId)),
  );
  res.json(ListSchoolStaffResponse.parse({ members }));
});

router.post("/education/schools/:schoolId/staff", async (req, res): Promise<void> => {
  const params = AddSchoolStaffParams.safeParse(req.params);
  const body = AddSchoolStaffBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!body.success || !isSchoolStaffRole(body.data?.role)) {
    res.status(400).json({ error: body.success ? "Vai trò nhân sự không hợp lệ." : body.error.message });
    return;
  }
  const { schoolId } = params.data;
  const auth = await requireEducationAccess(req, res, schoolId, STAFF_MANAGER_ROLES);
  if (!auth) return;
  const email = body.data.email.trim().toLocaleLowerCase("en-US");

  let user;
  try {
    user = await verifiedUserForEmail(email);
  } catch (error) {
    logClerkFailure(req, error, "find");
    res.status(503).json({ error: "Không thể xác minh tài khoản lúc này. Vui lòng thử lại." });
    return;
  }
  if (!user) {
    res.status(404).json({ error: "Không tìm thấy tài khoản có email đã xác minh. Người dùng cần đăng ký trước." });
    return;
  }

  const result = await db.transaction(async tx => {
    const [school] = await tx.select({ id: schoolsTable.id })
      .from(schoolsTable)
      .where(eq(schoolsTable.id, schoolId))
      .for("update");
    if (!school) return { kind: "school_missing" as const };

    // Serialize grants across schools for the same account before checking its memberships.
    await tx.execute(sql`SELECT pg_advisory_xact_lock(hashtext(${`school-staff:${user.id}`}))`);
    const existing = await tx.select({
      schoolId: schoolMembershipsTable.schoolId,
      role: schoolMembershipsTable.role,
    })
      .from(schoolMembershipsTable)
      .where(eq(schoolMembershipsTable.userId, user.id))
      .for("update");
    if (existing.some(row => row.schoolId !== schoolId)) {
      return { kind: "linked_elsewhere" as const };
    }
    if (existing.length > 0) return { kind: "already_member" as const };

    const [created] = await tx.insert(schoolMembershipsTable)
      .values({ schoolId, userId: user.id, role: body.data.role })
      .returning({ createdAt: schoolMembershipsTable.createdAt });
    if (!created) return { kind: "write_failed" as const };

    await tx.insert(auditLogsTable).values({
      schoolId,
      actorUserId: auth.userId,
      entityType: "school_membership",
      entityId: user.id,
      action: "STAFF_ROLE_GRANTED",
      beforeJson: null,
      afterJson: { role: body.data.role },
    });
    return { kind: "created" as const, created };
  });

  if (result.kind === "school_missing") {
    res.status(404).json({ error: "Không tìm thấy trường." });
    return;
  }
  if (result.kind === "linked_elsewhere") {
    res.status(409).json({ error: "Tài khoản đã được liên kết với trường khác." });
    return;
  }
  if (result.kind === "already_member") {
    res.status(409).json({ error: "Tài khoản đã có quyền tại trường này. Hãy đổi vai trò trong danh sách nhân sự." });
    return;
  }
  if (result.kind === "write_failed") {
    res.status(500).json({ error: "Không thể lưu quyền nhân sự." });
    return;
  }

  res.status(201).json(AddSchoolStaffResponse.parse(
    staffMember(user.id, [body.data.role], result.created.createdAt, profileFromClerkUser(user)),
  ));
});

router.patch("/education/schools/:schoolId/staff/:userId", async (req, res): Promise<void> => {
  const params = UpdateSchoolStaffRoleParams.safeParse(req.params);
  const body = UpdateSchoolStaffRoleBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!body.success || !isSchoolStaffRole(body.data?.role)) {
    res.status(400).json({ error: body.success ? "Vai trò nhân sự không hợp lệ." : body.error.message });
    return;
  }
  const { schoolId, userId } = params.data;
  const auth = await requireEducationAccess(req, res, schoolId, STAFF_MANAGER_ROLES);
  if (!auth) return;

  let profiles: Map<string, StaffProfile>;
  try {
    profiles = await profilesForUserIds([userId]);
  } catch (error) {
    logClerkFailure(req, error, "load");
    res.status(503).json({ error: "Không thể xác minh tài khoản lúc này. Vui lòng thử lại." });
    return;
  }

  const result = await db.transaction(async tx => {
    const [school] = await tx.select({ id: schoolsTable.id })
      .from(schoolsTable)
      .where(eq(schoolsTable.id, schoolId))
      .for("update");
    if (!school) return { kind: "school_missing" as const };

    const existing = await tx.select({
      role: schoolMembershipsTable.role,
      createdAt: schoolMembershipsTable.createdAt,
    })
      .from(schoolMembershipsTable)
      .where(and(
        eq(schoolMembershipsTable.schoolId, schoolId),
        eq(schoolMembershipsTable.userId, userId),
        inArray(schoolMembershipsTable.role, [...SCHOOL_STAFF_ROLE_CODES]),
      ))
      .orderBy(asc(schoolMembershipsTable.createdAt))
      .for("update");
    if (existing.length === 0) return { kind: "not_found" as const };

    const previousRoles = [...new Set(existing.map(row => row.role))];
    if (previousRoles.length === 1 && previousRoles[0] === body.data.role) {
      return {
        kind: "updated" as const,
        roles: previousRoles,
        createdAt: existing[0]!.createdAt,
        changed: false,
      };
    }

    if (previousRoles.includes("SCHOOL_ADMIN")) {
      const [adminCount] = await tx.select({ value: count() })
        .from(schoolMembershipsTable)
        .where(and(
          eq(schoolMembershipsTable.schoolId, schoolId),
          eq(schoolMembershipsTable.role, "SCHOOL_ADMIN"),
        ));
      if (wouldRemoveLastSchoolAdmin(previousRoles, body.data.role, Number(adminCount?.value ?? 0))) {
        return { kind: "last_admin" as const };
      }
    }

    await tx.delete(schoolMembershipsTable).where(and(
      eq(schoolMembershipsTable.schoolId, schoolId),
      eq(schoolMembershipsTable.userId, userId),
      inArray(schoolMembershipsTable.role, [...SCHOOL_STAFF_ROLE_CODES]),
    ));
    const [created] = await tx.insert(schoolMembershipsTable)
      .values({ schoolId, userId, role: body.data.role })
      .returning({ createdAt: schoolMembershipsTable.createdAt });
    if (!created) return { kind: "write_failed" as const };

    await tx.insert(auditLogsTable).values({
      schoolId,
      actorUserId: auth.userId,
      entityType: "school_membership",
      entityId: userId,
      action: "STAFF_ROLE_CHANGED",
      beforeJson: { roles: previousRoles },
      afterJson: { role: body.data.role },
    });
    return {
      kind: "updated" as const,
      roles: [body.data.role],
      createdAt: created.createdAt,
      changed: true,
    };
  });

  if (result.kind === "school_missing") {
    res.status(404).json({ error: "Không tìm thấy trường." });
    return;
  }
  if (result.kind === "not_found") {
    res.status(404).json({ error: "Không tìm thấy nhân sự của trường này." });
    return;
  }
  if (result.kind === "last_admin") {
    res.status(409).json({ error: "Không thể hạ quyền quản trị viên cuối cùng của trường." });
    return;
  }
  if (result.kind === "write_failed") {
    res.status(500).json({ error: "Không thể cập nhật quyền nhân sự." });
    return;
  }

  res.json(UpdateSchoolStaffRoleResponse.parse(
    staffMember(userId, result.roles, result.createdAt, profiles.get(userId)),
  ));
});

router.delete("/education/schools/:schoolId/staff/:userId", async (req, res): Promise<void> => {
  const params = RevokeSchoolStaffParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const { schoolId, userId } = params.data;
  const auth = await requireEducationAccess(req, res, schoolId, STAFF_MANAGER_ROLES);
  if (!auth) return;

  const result = await db.transaction(async tx => {
    const [school] = await tx.select({ id: schoolsTable.id })
      .from(schoolsTable)
      .where(eq(schoolsTable.id, schoolId))
      .for("update");
    if (!school) return { kind: "school_missing" as const };

    const existing = await tx.select({ role: schoolMembershipsTable.role })
      .from(schoolMembershipsTable)
      .where(and(
        eq(schoolMembershipsTable.schoolId, schoolId),
        eq(schoolMembershipsTable.userId, userId),
        inArray(schoolMembershipsTable.role, [...SCHOOL_STAFF_ROLE_CODES]),
      ))
      .for("update");
    if (existing.length === 0) return { kind: "not_found" as const };

    const roles = [...new Set(existing.map(row => row.role))];
    if (roles.includes("SCHOOL_ADMIN")) {
      const [adminCount] = await tx.select({ value: count() })
        .from(schoolMembershipsTable)
        .where(and(
          eq(schoolMembershipsTable.schoolId, schoolId),
          eq(schoolMembershipsTable.role, "SCHOOL_ADMIN"),
        ));
      if (wouldRemoveLastSchoolAdmin(roles, null, Number(adminCount?.value ?? 0))) {
        return { kind: "last_admin" as const };
      }
    }

    await tx.delete(schoolMembershipsTable).where(and(
      eq(schoolMembershipsTable.schoolId, schoolId),
      eq(schoolMembershipsTable.userId, userId),
      inArray(schoolMembershipsTable.role, [...SCHOOL_STAFF_ROLE_CODES]),
    ));
    await tx.insert(auditLogsTable).values({
      schoolId,
      actorUserId: auth.userId,
      entityType: "school_membership",
      entityId: userId,
      action: "STAFF_ACCESS_REVOKED",
      beforeJson: { roles },
      afterJson: null,
    });
    return { kind: "revoked" as const };
  });

  if (result.kind === "school_missing") {
    res.status(404).json({ error: "Không tìm thấy trường." });
    return;
  }
  if (result.kind === "not_found") {
    res.status(404).json({ error: "Không tìm thấy nhân sự của trường này." });
    return;
  }
  if (result.kind === "last_admin") {
    res.status(409).json({ error: "Không thể thu hồi quyền của quản trị viên cuối cùng của trường." });
    return;
  }
  res.status(204).end();
});

export default router;
