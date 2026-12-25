import { and, desc, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import { auditLogsTable, db, notificationsTable, schoolAccessRequestsTable, schoolMembershipsTable, schoolsTable, usersTable } from "@workspace/db";
import { HttpError, idParam, parse, plainText } from "./http";
import { imageAddress } from "./image-routes";
import { userOf, type createAuth } from "./identity";

const r = schoolAccessRequestsTable;
const PLATFORM_ADMIN_ROLES = ["SYSTEM_ADMIN", "SUPER_ADMIN"];
const line = (min: number, max: number) => z.string().trim().max(max).transform(plainText).pipe(z.string().min(min));
const requestBody = z.object({
  schoolId: z.number().int().positive(),
  position: line(2, 120),
  phone: z.string().trim().regex(/^[0-9+\s().-]{8,20}$/),
  note: z.string().trim().max(1000).transform(plainText).nullable().optional(),
  logo: imageAddress.nullable().optional(), coverImage: imageAddress.nullable().optional(),
});

/** Mounted inside the signed-in /me router. A request never grants anything by itself. */
export function schoolAccessMeRoutes(): Router {
  const router = Router();

  router.get("/me/school-access", async (_req, res) => {
    const user = userOf(res);
    const [memberships, [request]] = await Promise.all([
      user.authProviderId
        ? db.select({ schoolId: schoolMembershipsTable.schoolId }).from(schoolMembershipsTable).where(eq(schoolMembershipsTable.userId, user.authProviderId)).limit(1)
        : [],
      db.select({ id: r.id, schoolId: r.schoolId, schoolName: schoolsTable.name, position: r.position, status: r.status, decisionNote: r.decisionNote, createdAt: r.createdAt })
        .from(r).innerJoin(schoolsTable, eq(schoolsTable.id, r.schoolId)).where(eq(r.userId, user.id)).orderBy(desc(r.id)).limit(1),
    ]);
    res.json({ hasAccess: memberships.length > 0, request: request ?? null });
  });

  router.post("/me/school-access", async (req, res) => {
    const user = userOf(res);
    const body = parse(requestBody, req.body);
    if (!user.authProviderId) throw new HttpError(403, "Tài khoản chưa sẵn sàng, vui lòng đăng nhập lại.");
    const [[school], [member], [today]] = await Promise.all([
      db.select({ id: schoolsTable.id }).from(schoolsTable).where(eq(schoolsTable.id, body.schoolId)),
      db.select({ id: schoolMembershipsTable.id }).from(schoolMembershipsTable).where(eq(schoolMembershipsTable.userId, user.authProviderId)).limit(1),
      db.select({ n: sql<number>`count(*)::int` }).from(r).where(and(eq(r.userId, user.id), sql`${r.createdAt} > now() - interval '1 day'`)),
    ]);
    if (!school) throw new HttpError(404, "Không tìm thấy trường.");
    if (member) throw new HttpError(409, "Tài khoản này đã được cấp quyền cho một trường.");
    if ((today?.n ?? 0) >= 5) throw new HttpError(429, "Bạn đã gửi nhiều yêu cầu trong ngày. Vui lòng thử lại vào ngày mai.");
    const [created] = await db.insert(r).values({ ...body, note: body.note || null, userId: user.id }).onConflictDoNothing().returning({ id: r.id });
    if (!created) throw new HttpError(409, "Bạn đang có một yêu cầu chờ duyệt.");
    res.status(201).json({ id: created.id });
  });

  return router;
}

/** Mounted under /admin: the API guard already restricts it to platform admins. */
export function schoolAccessAdminRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);

  router.get("/", async (_req, res) => {
    res.json(await db.select({
      id: r.id, schoolId: r.schoolId, schoolName: schoolsTable.name, schoolWebsite: schoolsTable.website, fullName: usersTable.fullName, email: usersTable.email,
      position: r.position, phone: r.phone, note: r.note, createdAt: r.createdAt,
      logo: r.logo, coverImage: r.coverImage, schoolLogo: schoolsTable.logo, schoolCoverImage: schoolsTable.coverImage,
    }).from(r).innerJoin(schoolsTable, eq(schoolsTable.id, r.schoolId)).innerJoin(usersTable, eq(usersTable.id, r.userId))
      .where(eq(r.status, "pending")).orderBy(r.createdAt).limit(100));
  });

  router.post("/:id/decision", async (req, res) => {
    const admin = userOf(res);
    const { id } = parse(idParam, req.params);
    const { decision, note } = parse(z.object({ decision: z.enum(["approved", "rejected"]), note: z.string().trim().max(1000).optional() }), req.body);
    if (decision === "rejected" && !note) throw new HttpError(400, "Cần ghi lý do từ chối để nhà trường biết cách bổ sung.");
    await db.transaction(async (tx) => {
      const [row] = await tx.update(r).set({ status: decision, decisionNote: note || null, decidedBy: admin.id, decidedAt: new Date() })
        .where(and(eq(r.id, id), eq(r.status, "pending"))).returning();
      if (!row) throw new HttpError(404, "Yêu cầu không còn ở trạng thái chờ duyệt.");
      const [user] = await tx.select({ authId: usersTable.authProviderId }).from(usersTable).where(eq(usersTable.id, row.userId));
      if (decision === "approved") {
        if (!user?.authId) throw new HttpError(409, "Tài khoản này không còn đăng nhập được.");
        // Same lock as the staff screen, so two grants for one account cannot land on different schools.
        await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${`school-staff:${user.authId}`}))`);
        const existing = await tx.select({ schoolId: schoolMembershipsTable.schoolId, role: schoolMembershipsTable.role })
          .from(schoolMembershipsTable).where(eq(schoolMembershipsTable.userId, user.authId));
        if (existing.some((m) => m.schoolId !== row.schoolId || PLATFORM_ADMIN_ROLES.includes(m.role))) throw new HttpError(409, "Tài khoản này đã có quyền ở nơi khác.");
        await tx.insert(schoolMembershipsTable).values({ userId: user.authId, schoolId: row.schoolId, role: "SCHOOL_ADMIN" }).onConflictDoNothing();
        // Pictures sent with the request only fill gaps; the new admin can change the rest on the profile page.
        if (row.logo || row.coverImage) await tx.update(schoolsTable).set({
          logo: sql`coalesce(nullif(${schoolsTable.logo}, ''), ${row.logo})`, coverImage: sql`coalesce(nullif(${schoolsTable.coverImage}, ''), ${row.coverImage})`,
        }).where(eq(schoolsTable.id, row.schoolId));
        // Requests from other people for the same school stay in the queue: a school may have several admins.
      }
      await tx.insert(auditLogsTable).values({
        schoolId: row.schoolId, actorUserId: admin.authProviderId, entityType: "school_access_request", entityId: String(row.id), action: decision,
        afterJson: { userId: user?.authId ?? null, position: row.position, note: note ?? null },
      });
      await tx.insert(notificationsTable).values({
        userId: row.userId, type: `school_access_${decision}`, link: "/school-admin", body: note || null,
        title: decision === "approved" ? "Tài khoản của bạn đã được cấp quyền quản trị trường" : "Yêu cầu quản trị trường cần bổ sung",
      });
    });
    res.json({ id, status: decision });
  });

  return router;
}
