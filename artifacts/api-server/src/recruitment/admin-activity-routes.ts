import { and, count, desc, eq, isNull, sql, type SQL } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, companiesTable, jobPostingsTable, notificationsTable, orgEventsTable, provincesTable, schoolsTable,
  JOB_KINDS, ORG_EVENT_STATUSES, ORG_EVENT_TYPES,
} from "@workspace/db";
import { notifyFollowers, notifyPostingOwners } from "./access";
import { eventQuery, matches, notifyRegistrants } from "./event-routes";
import { HttpError, parse, uuidParam } from "./http";
import { enqueueMatch } from "./match-push";

const p = jobPostingsTable;
const e = orgEventsTable;
const PAGE_SIZE = 20;
const POSTING_STATUSES = ["draft", "pending_review", "published", "paused", "closed", "expired", "rejected"] as const;
/** A published posting past its deadline is no longer shown, so it is listed as expired. */
const postingStatus = sql<(typeof POSTING_STATUSES)[number]>`case when ${p.status} = 'published' and ${p.expiresAt} < now() then 'expired' else ${p.status} end`;
const ownerName = sql<string>`coalesce(${companiesTable.name}, ${schoolsTable.name})`;

const listQuery = z.object({
  owner: z.enum(["company", "school"]).optional(), ownerId: z.coerce.number().int().positive().optional(),
  q: z.string().trim().max(100).optional(), page: z.coerce.number().int().min(1).max(5000).default(1),
});
const action = z.object({ action: z.enum(["approve", "reject", "delete"]), note: z.string().trim().max(1000).optional() })
  .refine((v) => v.action === "approve" || (v.note?.length ?? 0) >= 5, { message: "Cần ghi lý do để người đăng biết", path: ["note"] });

const ownerFilter = (t: typeof p | typeof e, v: { owner?: "company" | "school"; ownerId?: number }): SQL | undefined => {
  if (!v.owner) return undefined;
  const column = v.owner === "company" ? t.companyId : t.schoolId;
  return v.ownerId ? eq(column, v.ownerId) : sql`${column} is not null`;
};
const byStatus = (rows: { status: string; n: number }[]) => Object.fromEntries(rows.map((row) => [row.status, row.n]));

/** Approve, take down or delete one posting. Taking down needs a reason, and the owner has to pass review again to come back. */
export async function moderatePosting(publicId: string, act: z.infer<typeof action>, from?: string[]) {
  const [before] = await db.select({ id: p.id, status: p.status, title: p.title, kind: p.kind, schoolId: p.schoolId, publishedAt: p.publishedAt, expiresAt: p.expiresAt })
    .from(p).where(and(eq(p.publicId, publicId), isNull(p.deletedAt)));
  if (!before) throw new HttpError(404, "Không tìm thấy tin tuyển dụng.");
  const allowed = from ?? { approve: ["pending_review", "rejected"], reject: ["pending_review", "published", "paused"], delete: [...POSTING_STATUSES] }[act.action];
  if (!allowed.includes(before.status)) throw new HttpError(409, "Trạng thái tin đã thay đổi. Hãy tải lại danh sách.");
  if (act.action === "approve" && before.expiresAt && before.expiresAt < new Date()) throw new HttpError(409, "Tin đã quá hạn nộp hồ sơ. Người đăng cần gia hạn trước.");
  const now = new Date();
  const [row] = await db.update(p).set(
    act.action === "approve" ? { status: "published", publishedAt: before.publishedAt ?? now, moderationNote: null, moderatedAt: now }
      : act.action === "reject" ? { status: "rejected", moderationNote: act.note, moderatedAt: now }
        : { deletedAt: now, status: before.status === "published" ? "closed" : before.status, moderationNote: act.note, moderatedAt: now },
  ).where(and(eq(p.id, before.id), eq(p.status, before.status))).returning({ status: p.status });
  if (!row) throw new HttpError(409, "Trạng thái tin đã thay đổi. Hãy tải lại danh sách.");
  const link = before.schoolId ? "/school-admin/jobs" : before.kind === "internship" ? "/employer/internships" : "/employer/jobs";
  await notifyPostingOwners(before.id, act.action === "approve"
    ? { type: "posting_approved", title: `Tin "${before.title}" đã được duyệt và đang hiển thị`, link }
    : act.action === "reject"
      ? { type: "posting_rejected", title: before.status === "pending_review" ? `Tin "${before.title}" cần chỉnh sửa` : `Tin "${before.title}" đã bị gỡ khỏi trang công khai`, body: act.note, link }
      : { type: "posting_removed", title: `Tin "${before.title}" đã bị quản trị viên xóa`, body: act.note, link });
  if (act.action === "approve") {
    if (!before.publishedAt) await notifyFollowers(before.id);
    await enqueueMatch("posting", before.id);
  }
  return row.status;
}

async function moderateEvent(publicId: string, act: z.infer<typeof action>) {
  const [before] = await db.select().from(e).where(and(eq(e.publicId, publicId), isNull(e.deletedAt)));
  if (!before) throw new HttpError(404, "Không tìm thấy sự kiện.");
  const allowed: string[] = { approve: ["pending_review", "rejected"], reject: ["pending_review", "published"], delete: [...ORG_EVENT_STATUSES] }[act.action];
  if (!allowed.includes(before.status)) throw new HttpError(409, "Trạng thái sự kiện đã thay đổi. Hãy tải lại danh sách.");
  if (act.action === "approve" && before.endsAt < new Date()) throw new HttpError(409, "Sự kiện đã qua. Người tổ chức cần cập nhật thời gian trước.");
  const now = new Date();
  const [row] = await db.update(e).set(
    act.action === "approve" ? { status: "published", publishedAt: before.publishedAt ?? now, moderationNote: null, moderatedAt: now }
      : act.action === "reject" ? { status: "rejected", moderationNote: act.note, moderatedAt: now }
        : { deletedAt: now, moderationNote: act.note, moderatedAt: now },
  ).where(and(eq(e.id, before.id), eq(e.status, before.status))).returning({ status: e.status });
  if (!row) throw new HttpError(409, "Trạng thái sự kiện đã thay đổi. Hãy tải lại danh sách.");
  const n = act.action === "approve" ? { type: "event_approved", title: `Sự kiện "${before.title}" đã được duyệt và đang hiển thị`, body: null }
    : act.action === "reject" ? { type: "event_rejected", title: before.status === "published" ? `Sự kiện "${before.title}" đã bị gỡ khỏi trang công khai` : `Sự kiện "${before.title}" cần chỉnh sửa`, body: act.note! }
      : { type: "event_removed", title: `Sự kiện "${before.title}" đã bị quản trị viên xóa`, body: act.note! };
  await db.execute(sql`insert into ${notificationsTable} (user_id, type, title, body, link)
    select distinct u.user_id, ${n.type}, ${n.title}, ${n.body}, ${before.schoolId ? "/school-admin/events" : "/employer/events"} from (
      select m.user_id from company_memberships m where m.company_id = ${before.companyId} and m.status = 'active' and m.role in ('OWNER','ADMIN','RECRUITER')
      union select ${before.createdBy}::bigint) u where u.user_id is not null`);
  if (act.action !== "approve" && before.status === "published" && before.endsAt > now) {
    await notifyRegistrants(before.id, { type: "event_cancelled", title: `Sự kiện "${before.title}" tạm thời không còn hiển thị`, body: "Hãy liên hệ đơn vị tổ chức trước khi đến tham dự.", link: "/su-kien" });
  }
  return row.status;
}

/**
 * Everything companies and schools publish on the platform, in every state, for platform admins.
 * Mounted under /admin/recruitment/activity, which the global /admin guard protects.
 */
export function adminActivityRoutes(): Router {
  const router = Router();

  router.get("/postings", async (req, res) => {
    const query = parse(listQuery.extend({ kind: z.enum(JOB_KINDS).optional(), status: z.enum(POSTING_STATUSES).optional() }), req.query);
    const scope = and(isNull(p.deletedAt), ownerFilter(p, query), query.kind ? eq(p.kind, query.kind) : undefined, query.q ? matches(sql`${p.title} || ' ' || ${ownerName}`, query.q) : undefined);
    const [items, counts] = await Promise.all([
      db.select({
        publicId: p.publicId, slug: p.slug, kind: p.kind, title: p.title, status: postingStatus, moderationNote: p.moderationNote, source: p.source,
        companyId: p.companyId, schoolId: p.schoolId, ownerName, ownerLogo: sql<string | null>`coalesce(${companiesTable.logo}, ${schoolsTable.logo})`,
        ownerVerified: sql<boolean>`coalesce(${companiesTable.status} = 'active', ${schoolsTable.profileVerificationStatus} = 'verified', false)`, isSample: sql<boolean>`coalesce(${companiesTable.isSample}, false)`,
        provinceName: provincesTable.name, salaryMin: p.salaryMin, salaryMax: p.salaryMax, viewCount: p.viewCount, applyCount: p.applyCount,
        createdAt: p.createdAt, publishedAt: p.publishedAt, expiresAt: p.expiresAt,
      }).from(p).leftJoin(companiesTable, eq(companiesTable.id, p.companyId)).leftJoin(schoolsTable, eq(schoolsTable.id, p.schoolId)).leftJoin(provincesTable, eq(provincesTable.id, p.provinceId))
        .where(and(scope, query.status ? sql`${postingStatus} = ${query.status}` : undefined))
        .orderBy(sql`${p.status} = 'pending_review' desc`, desc(p.createdAt), desc(p.id)).limit(PAGE_SIZE).offset((query.page - 1) * PAGE_SIZE),
      db.select({ status: postingStatus, n: count() }).from(p).leftJoin(companiesTable, eq(companiesTable.id, p.companyId)).leftJoin(schoolsTable, eq(schoolsTable.id, p.schoolId)).where(scope).groupBy(sql`1`),
    ]);
    const statusCounts = byStatus(counts);
    const all = Object.values(statusCounts).reduce((sum, n) => sum + n, 0);
    res.json({ items, statusCounts, total: query.status ? statusCounts[query.status] ?? 0 : all, all, page: query.page, pageSize: PAGE_SIZE });
  });

  router.get("/postings/:publicId", async (req, res) => {
    const [row] = await db.select({ description: p.description, requirements: p.requirements, benefits: p.benefits, address: p.address, sourceUrl: p.sourceUrl })
      .from(p).where(and(eq(p.publicId, parse(uuidParam, req.params).publicId), isNull(p.deletedAt)));
    if (!row) throw new HttpError(404, "Không tìm thấy tin tuyển dụng.");
    res.json(row);
  });

  router.post("/postings/:publicId", async (req, res) => {
    res.json({ status: await moderatePosting(parse(uuidParam, req.params).publicId, parse(action, req.body)) });
  });

  router.get("/events", async (req, res) => {
    const query = parse(listQuery.extend({ type: z.enum(ORG_EVENT_TYPES).optional(), status: z.enum(ORG_EVENT_STATUSES).optional(), when: z.enum(["upcoming", "past"]).optional() }), req.query);
    const scope = and(isNull(e.deletedAt), ownerFilter(e, query), query.type ? eq(e.eventType, query.type) : undefined,
      query.when ? (query.when === "past" ? sql`${e.endsAt} < now()` : sql`${e.endsAt} >= now()`) : undefined, query.q ? matches(sql`${e.title} || ' ' || ${ownerName}`, query.q) : undefined);
    const [items, counts] = await Promise.all([
      eventQuery().where(and(scope, query.status ? eq(e.status, query.status) : undefined))
        .orderBy(sql`${e.status} = 'pending_review' desc`, desc(e.startsAt), desc(e.id)).limit(PAGE_SIZE).offset((query.page - 1) * PAGE_SIZE),
      db.select({ status: e.status, n: count() }).from(e).leftJoin(companiesTable, eq(companiesTable.id, e.companyId)).leftJoin(schoolsTable, eq(schoolsTable.id, e.schoolId)).where(scope).groupBy(e.status),
    ]);
    const statusCounts = byStatus(counts);
    const all = Object.values(statusCounts).reduce((sum, n) => sum + n, 0);
    res.json({ items, statusCounts, total: query.status ? statusCounts[query.status] ?? 0 : all, all, page: query.page, pageSize: PAGE_SIZE });
  });

  router.get("/events/:publicId", async (req, res) => {
    const [row] = await db.select({ description: e.description, onlineUrl: e.onlineUrl }).from(e).where(and(eq(e.publicId, parse(uuidParam, req.params).publicId), isNull(e.deletedAt)));
    if (!row) throw new HttpError(404, "Không tìm thấy sự kiện.");
    res.json(row);
  });

  router.post("/events/:publicId", async (req, res) => {
    res.json({ status: await moderateEvent(parse(uuidParam, req.params).publicId, parse(action, req.body)) });
  });

  /** What each company or school has published, most recently active first. */
  router.get("/organizations", async (req, res) => {
    const query = parse(z.object({ type: z.enum(["company", "school"]), q: z.string().trim().max(100).optional(), page: listQuery.shape.page }), req.query);
    const company = query.type === "company";
    const key = sql.raw(company ? "company_id" : "school_id");
    const verified = company ? sql`o.status = 'active'` : sql`o.profile_verification_status = 'verified'`;
    const rows = await db.execute<{ total: number } & Record<string, unknown>>(sql`
      with jp as (
        select ${key} as org, count(*)::int as postings, count(*) filter (where status = 'published' and (expires_at is null or expires_at >= now()))::int as live,
          count(*) filter (where status = 'pending_review')::int as pending, coalesce(sum(apply_count), 0)::int as applications, max(greatest(created_at, published_at)) as at
        from job_postings where ${key} is not null and deleted_at is null group by 1
      ), ev as (
        select ${key} as org, count(*)::int as events, count(*) filter (where status = 'published' and ends_at >= now())::int as upcoming,
          count(*) filter (where status = 'pending_review')::int as pending, max(greatest(created_at, published_at)) as at
        from org_events where ${key} is not null and deleted_at is null group by 1
      )
      select o.id, o.name, o.logo, o.province, coalesce(${verified}, false) as verified, ${company ? sql`o.is_sample` : sql`false`} as "isSample",
        coalesce(jp.postings, 0) as postings, coalesce(jp.live, 0) as live, coalesce(jp.pending, 0) as "pendingPostings", coalesce(jp.applications, 0) as applications,
        coalesce(ev.events, 0) as events, coalesce(ev.upcoming, 0) as upcoming, coalesce(ev.pending, 0) as "pendingEvents",
        to_json(greatest(jp.at, ev.at)) as "lastActivityAt", count(*) over ()::int as total
      from ${company ? companiesTable : schoolsTable} o left join jp on jp.org = o.id left join ev on ev.org = o.id
      where (jp.org is not null or ev.org is not null) ${query.q ? sql`and ${matches(sql`o.name`, query.q)}` : sql``}
      order by greatest(jp.at, ev.at) desc, o.id limit ${PAGE_SIZE} offset ${(query.page - 1) * PAGE_SIZE}`);
    res.json({ items: rows.rows.map(({ total: _t, ...row }) => row), total: rows.rows[0]?.total ?? 0, page: query.page, pageSize: PAGE_SIZE });
  });

  return router;
}
