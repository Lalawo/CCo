/**
 * Platform administration on real data: accounts and roles (ADM-08, ADM-09), the log of what admins changed (ADM-10),
 * uploaded pictures and the state of the system (ADM-12). Mounted under /admin/recruitment, behind the global /admin guard.
 */
import { and, asc, desc, eq, inArray, sql, type SQL } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import { ACCOUNT_TYPES, auditLogsTable, companiesTable, companyMembershipsTable, db, schoolMembershipsTable, schoolsTable, uploadedImagesTable, usersTable } from "@workspace/db";
import { keptFields } from "../middlewares/adminAudit";
import { mailConfigured } from "../services/mailer";
import { HttpError, parse, plainText } from "./http";
import { userOf, type createAuth } from "./identity";
import { notify } from "./me-routes";

const u = usersTable, sm = schoolMembershipsTable, log = auditLogsTable;
const PLATFORM_ROLES = ["SYSTEM_ADMIN", "SUPER_ADMIN"] as const;
const PAGE = 30;
const escapeLike = (q: string) => `%${q.replace(/[%_\\]/g, "\\$&")}%`;
const publicId = z.object({ publicId: z.uuid() });
/** Written with plain column names: drizzle leaves the table out inside a single-table select, which is ambiguous in a subquery. */
const platformRoles = sql<string[]>`array(select distinct m.role from school_memberships m where m.user_id = users.auth_provider_id and m.role in ('SYSTEM_ADMIN', 'SUPER_ADMIN') order by 1)`;

export function adminAccountRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);

  async function rolesOf(authId: string | null): Promise<string[]> {
    if (!authId) return [];
    return (await db.selectDistinct({ role: sm.role }).from(sm).where(and(eq(sm.userId, authId), inArray(sm.role, [...PLATFORM_ROLES])))).map((x) => x.role);
  }
  async function target(id: string) {
    const [user] = await db.select().from(u).where(eq(u.publicId, id));
    if (!user || user.status === "deleted") throw new HttpError(404, "Không tìm thấy tài khoản.");
    return user;
  }

  router.get("/", async (req, res) => {
    const query = parse(z.object({
      q: z.string().trim().max(100).optional(), type: z.enum([...ACCOUNT_TYPES, "none"]).optional(), status: z.enum(["active", "suspended"]).optional(),
      platform: z.enum(["1"]).optional(), page: z.coerce.number().int().min(1).max(5000).default(1),
    }), req.query);
    const where = and(
      sql`${u.status} <> 'deleted'`,
      query.q ? sql`(cc_unaccent(lower(${u.fullName})) like cc_unaccent(lower(${escapeLike(query.q)})) or lower(${u.email}) like lower(${escapeLike(query.q)}))` : undefined,
      query.type === "none" ? sql`${u.accountType} is null` : query.type ? eq(u.accountType, query.type) : undefined,
      query.status ? eq(u.status, query.status) : undefined,
      query.platform ? sql`cardinality(${platformRoles}) > 0` : undefined,
    );
    const [items, [total], { rows: [summary] }] = await Promise.all([
      db.select({
        publicId: u.publicId, fullName: u.fullName, email: u.email, accountType: u.accountType, status: u.status, createdAt: u.createdAt, lastLoginAt: u.lastLoginAt, lastActiveOn: u.lastActiveOn,
        joined: sql<boolean>`${u.authProviderId} is not null`, platformRoles,
        organizations: sql<string[]>`array(select c.name from company_memberships cm join companies c on c.id = cm.company_id where cm.user_id = users.id and cm.status = 'active'
          union select s.name from school_memberships m join schools s on s.id = m.school_id where m.user_id = users.auth_provider_id and m.role not in ('SYSTEM_ADMIN', 'SUPER_ADMIN') order by 1)`,
      }).from(u).where(where).orderBy(desc(u.createdAt), desc(u.id)).limit(PAGE).offset((query.page - 1) * PAGE),
      db.select({ n: sql<number>`count(*)::int` }).from(u).where(where),
      db.execute<Record<string, number>>(sql`select count(*)::int as total, count(*) filter (where status = 'suspended')::int as suspended,
        count(*) filter (where account_type in ('student', 'candidate'))::int as seekers, count(*) filter (where account_type = 'employer')::int as employers,
        count(*) filter (where account_type = 'school')::int as schools, count(*) filter (where created_at > now() - interval '7 days')::int as new7d from users where status <> 'deleted'`),
    ]);
    res.json({ items, total: total!.n, page: query.page, pageSize: PAGE, summary, viewerRoles: await rolesOf(userOf(res).authProviderId) });
  });

  router.get("/:publicId", async (req, res) => {
    const user = await target(parse(publicId, req.params).publicId);
    const [companies, schools, { rows: [activity] }] = await Promise.all([
      db.select({ id: companiesTable.id, name: companiesTable.name, role: companyMembershipsTable.role }).from(companyMembershipsTable).innerJoin(companiesTable, eq(companiesTable.id, companyMembershipsTable.companyId))
        .where(and(eq(companyMembershipsTable.userId, user.id), eq(companyMembershipsTable.status, "active"))).orderBy(companiesTable.name),
      user.authProviderId ? db.select({ id: schoolsTable.id, name: schoolsTable.name, role: sm.role }).from(sm).innerJoin(schoolsTable, eq(schoolsTable.id, sm.schoolId))
        .where(and(eq(sm.userId, user.authProviderId), sql`${sm.role} not in ('SYSTEM_ADMIN', 'SUPER_ADMIN')`)).orderBy(schoolsTable.name) : [],
      db.execute<Record<string, number | null>>(sql`select
        (select cp.completeness from candidate_profiles cp where cp.user_id = ${user.id}) as completeness,
        (select count(*)::int from job_applications ja join candidate_profiles cp on cp.id = ja.profile_id where cp.user_id = ${user.id}) as applications,
        (select count(*)::int from job_postings jp where jp.created_by = ${user.id} and jp.deleted_at is null) as postings,
        (select count(*)::int from posting_reports r where r.reporter_user_id = ${user.id}) as reports_sent`),
    ]);
    res.json({
      publicId: user.publicId, fullName: user.fullName, email: user.email, phone: user.phone, accountType: user.accountType, status: user.status, suspendedReason: user.suspendedReason,
      createdAt: user.createdAt, lastLoginAt: user.lastLoginAt, lastActiveOn: user.lastActiveOn, joined: !!user.authProviderId, platformRoles: await rolesOf(user.authProviderId), companies, schools, activity,
    });
  });

  /** Locking takes effect on the person's next request. Their postings and applications stay as they are. */
  router.post("/:publicId/status", async (req, res) => {
    const admin = userOf(res), user = await target(parse(publicId, req.params).publicId);
    const { status, reason } = parse(z.object({ status: z.enum(["active", "suspended"]), reason: z.string().trim().max(500).transform(plainText).nullable().optional() })
      .refine((v) => v.status === "active" || (v.reason?.length ?? 0) >= 5, { message: "Cần ghi lý do khóa để người dùng biết", path: ["reason"] }), req.body);
    if (user.id === admin.id) throw new HttpError(409, "Bạn không thể khóa tài khoản của chính mình.");
    const [mine, theirs] = await Promise.all([rolesOf(admin.authProviderId), rolesOf(user.authProviderId)]);
    if (theirs.length && !mine.includes("SUPER_ADMIN")) throw new HttpError(403, "Chỉ quản trị viên cấp cao nhất khóa hoặc mở được tài khoản quản trị.");
    const [row] = await db.update(u).set({ status, suspendedReason: status === "suspended" ? reason : null }).where(eq(u.id, user.id)).returning({ status: u.status });
    if (status === "active" && user.status === "suspended") await notify(user.id, { type: "account_restored", title: "Tài khoản của bạn đã được mở lại" });
    res.json(row);
  });

  /** Platform roles are the keys to everything, so only a SUPER_ADMIN hands them out, and never to or from themselves. */
  router.post("/:publicId/platform-role", async (req, res) => {
    const admin = userOf(res), user = await target(parse(publicId, req.params).publicId);
    const { role, grant } = parse(z.object({ role: z.enum(PLATFORM_ROLES), grant: z.boolean() }), req.body);
    if (!(await rolesOf(admin.authProviderId)).includes("SUPER_ADMIN")) throw new HttpError(403, "Chỉ quản trị viên cấp cao nhất cấp và thu hồi được quyền quản trị nền tảng.");
    if (user.id === admin.id) throw new HttpError(409, "Bạn không thể đổi quyền của chính mình. Hãy nhờ một quản trị viên cấp cao nhất khác.");
    const authId = user.authProviderId;
    if (!authId) throw new HttpError(409, "Người này chưa từng đăng nhập. Hãy đề nghị họ đăng nhập một lần rồi cấp quyền.");
    if (grant && user.status !== "active") throw new HttpError(409, "Tài khoản đang bị khóa.");
    if (grant) {
      const [already] = await db.select({ id: sm.id }).from(sm).where(and(eq(sm.userId, authId), eq(sm.role, role))).limit(1);
      if (!already) {
        // A membership has to point at a school; a platform role applies everywhere whichever school it is.
        const [school] = await db.select({ id: schoolsTable.id }).from(schoolsTable).orderBy(asc(schoolsTable.id)).limit(1);
        if (!school) throw new HttpError(409, "Cần có ít nhất một trường trong hệ thống trước khi cấp quyền.");
        await db.insert(sm).values({ userId: authId, schoolId: school.id, role }).onConflictDoNothing();
        await notify(user.id, { type: "platform_role", title: "Bạn được cấp quyền quản trị nền tảng C-Co", link: "/super-admin" });
      }
    } else {
      await db.delete(sm).where(and(eq(sm.userId, authId), eq(sm.role, role)));
    }
    res.json({ platformRoles: await rolesOf(authId) });
  });

  return router;
}

/** Everything recorded in audit_logs, newest first, with the name behind each action. */
export function adminAuditRoutes(): Router {
  const router = Router();
  const filters = z.object({
    q: z.string().trim().max(100).optional(), type: z.string().trim().max(200).optional(), from: z.iso.date().optional(), to: z.iso.date().optional(),
    page: z.coerce.number().int().min(1).max(5000).default(1),
  });
  const conditions = (query: z.infer<typeof filters>): SQL | undefined => and(
    query.q ? sql`(cc_unaccent(lower(coalesce(${u.fullName}, ''))) like cc_unaccent(lower(${escapeLike(query.q)})) or lower(coalesce(${u.email}, '')) like lower(${escapeLike(query.q)}) or ${log.entityId} = ${query.q})` : undefined,
    query.type ? eq(log.entityType, query.type) : undefined,
    query.from ? sql`${log.createdAt} >= (${query.from}::date)::timestamp at time zone 'Asia/Ho_Chi_Minh'` : undefined,
    query.to ? sql`${log.createdAt} < (${query.to}::date + 1)::timestamp at time zone 'Asia/Ho_Chi_Minh'` : undefined,
  );
  const rows = (where: SQL | undefined) => db.select({
    id: log.id, createdAt: log.createdAt, action: log.action, entityType: log.entityType, entityId: log.entityId, details: log.afterJson, schoolName: schoolsTable.name, actorName: u.fullName, actorEmail: u.email,
  }).from(log).leftJoin(u, eq(u.authProviderId, log.actorUserId)).leftJoin(schoolsTable, eq(schoolsTable.id, log.schoolId)).where(where).orderBy(desc(log.createdAt), desc(log.id));

  router.get("/", async (req, res) => {
    const query = parse(filters, req.query), where = conditions(query);
    const [items, [total], types] = await Promise.all([
      rows(where).limit(50).offset((query.page - 1) * 50),
      db.select({ n: sql<number>`count(*)::int` }).from(log).leftJoin(u, eq(u.authProviderId, log.actorUserId)).where(where),
      db.selectDistinct({ type: log.entityType }).from(log).orderBy(log.entityType).limit(200),
    ]);
    // School records keep whole rows here, with personal data in them. This screen needs only the decision itself.
    res.json({ items: items.map((x) => ({ ...x, details: keptFields(x.details) })), total: total!.n, page: query.page, pageSize: 50, types: types.map((t) => t.type) });
  });

  router.get("/export", async (req, res) => {
    const items = await rows(conditions(parse(filters, req.query))).limit(10_000);
    // A leading =, +, - or @ would run as a formula in Excel.
    const cell = (v: unknown) => { const s = v == null ? "" : String(v); return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replace(/"/g, '""')}"`; };
    const details = (v: unknown) => { const kept = keptFields(v); return kept ? JSON.stringify(kept) : ""; };
    const lines = [["Thời gian", "Người thực hiện", "Email", "Thao tác", "Đối tượng", "Mã", "Trường", "Chi tiết"], ...items.map((x) => [
      x.createdAt.toLocaleString("sv-SE", { timeZone: "Asia/Ho_Chi_Minh" }), x.actorName, x.actorEmail, x.action, x.entityType, x.entityId, x.schoolName, details(x.details),
    ])];
    res.set({ "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="nhat-ky-thao-tac.csv"`, "Cache-Control": "private, no-store" }).send(`\ufeff${lines.map((l) => l.map(cell).join(",")).join("\r\n")}`);
  });
  return router;
}

/** What is running and what is not set up yet. Only yes or no for every setting, never its value. */
export function adminSystemRoutes(): Router {
  const router = Router();
  const has = (...names: string[]) => names.every((n) => !!process.env[n]?.trim());
  router.get("/", async (_req, res) => {
    const started = performance.now();
    const { rows: [db1] } = await db.execute<Record<string, string | number | null>>(sql`select pg_database_size(current_database())::bigint::text as bytes, current_setting('server_version') as version,
      (select name from cc_schema_migrations where name ~ '^[0-9]{4}_' order by name desc limit 1) as migration,
      (select coalesce(sum(length(data)), 0)::bigint::text from uploaded_images) as image_bytes, (select count(*)::int from uploaded_images) as images,
      (select coalesce(sum(size), 0)::bigint::text from resume_files) as cv_bytes, (select count(*)::int from resume_files) as cvs,
      (select count(*)::int from match_queue where done_at is null) as match_queue,
      (select count(*)::int from notifications where created_at > now() - interval '1 day') as notifications_1d,
      (select count(*)::int from notifications where emailed_at > now() - interval '1 day' and emailed_at <> created_at) as emailed_1d`);
    res.setHeader("Cache-Control", "private, no-store");
    res.json({
      database: { latencyMs: Math.round(performance.now() - started), bytes: Number(db1!["bytes"]), version: db1!["version"], migration: db1!["migration"] },
      files: { images: Number(db1!["images"]), imageBytes: Number(db1!["image_bytes"]), cvs: Number(db1!["cvs"]), cvBytes: Number(db1!["cv_bytes"]) },
      work: { matchQueue: Number(db1!["match_queue"]), notifications1d: Number(db1!["notifications_1d"]), emailed1d: Number(db1!["emailed_1d"]) },
      server: { startedAt: new Date(Date.now() - process.uptime() * 1000).toISOString(), memoryBytes: process.memoryUsage().rss, node: process.version },
      settings: {
        mail: mailConfigured(), publicUrl: has("PUBLIC_APP_URL"), clerk: has("CLERK_SECRET_KEY", "CLERK_PUBLISHABLE_KEY"), cors: has("CORS_ALLOWED_ORIGINS"),
        superAdmin: has("SUPER_ADMIN_EMAIL"), superAdminPasswordLeft: has("SUPER_ADMIN_PASSWORD"), worker: process.env["JOB_ALERT_WORKER"] !== "off",
      },
    });
  });

  router.get("/images", async (req, res) => {
    const { page } = parse(z.object({ page: z.coerce.number().int().min(1).max(5000).default(1) }), req.query), t = uploadedImagesTable;
    const [items, [total]] = await Promise.all([
      db.select({ id: t.id, contentType: t.contentType, bytes: sql<number>`length(${t.data})`, createdAt: t.createdAt, uploadedBy: u.fullName }).from(t).leftJoin(u, eq(u.id, t.createdBy))
        .orderBy(desc(t.createdAt), t.id).limit(24).offset((page - 1) * 24),
      db.select({ n: sql<number>`count(*)::int` }).from(t),
    ]);
    res.json({ items: items.map((x) => ({ ...x, url: `/api/v2/images/${x.id}` })), total: total!.n, page, pageSize: 24 });
  });
  return router;
}
