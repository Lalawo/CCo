import { and, asc, count, desc, eq, gte, inArray, isNull, lt, sql, type SQL } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, companiesTable, notificationsTable, orgEventRegistrationsTable, orgEventsTable, provincesTable, schoolsTable,
  ORG_EVENT_MODES, ORG_EVENT_STATUSES, ORG_EVENT_TYPES, type OrgEvent,
} from "@workspace/db";
import { requirePostingAccess } from "./access";
import { HttpError, parse, plainText, rateLimit, slugify, uuidParam } from "./http";
import { userOf, type createAuth } from "./identity";
import { imageAddress } from "./image-routes";

const e = orgEventsTable;
const r = orgEventRegistrationsTable;
const PAGE_SIZE = 20;
const MAX_NEW_EVENTS_PER_DAY = 20;
const ATTENDANCE_OPENS_MS = 3 * 3_600_000;
const text = (max: number) => z.string().trim().max(max).transform(plainText);
const pageParam = z.coerce.number().int().min(1).max(500).default(1);
const slugParam = z.object({ slug: z.string().min(1).max(120) });
const ownerParam = z.object({ ownerType: z.enum(["company", "school"]), ownerId: z.coerce.number().int().positive() });

export const matches = (column: SQL | typeof e.title, q: string): SQL =>
  sql`cc_unaccent(lower(${column})) like '%' || cc_unaccent(lower(${q.replace(/[%_\\]/g, "\\$&")})) || '%'`;

export const eventColumns = {
  publicId: e.publicId, slug: e.slug, title: e.title, eventType: e.eventType, mode: e.mode, status: e.status, moderationNote: e.moderationNote,
  provinceId: e.provinceId, provinceName: provincesTable.name, address: e.address, startsAt: e.startsAt, endsAt: e.endsAt,
  registrationDeadline: e.registrationDeadline, capacity: e.capacity, coverImage: e.coverImage, publishedAt: e.publishedAt, createdAt: e.createdAt,
  companyId: e.companyId, schoolId: e.schoolId,
  ownerName: sql<string>`coalesce(${companiesTable.name}, ${schoolsTable.name})`, ownerLogo: sql<string | null>`coalesce(${companiesTable.logo}, ${schoolsTable.logo})`,
  registrations: sql<number>`(select count(*)::int from org_event_registrations er where er.event_id = ${e.id})`,
};
export const eventQuery = () => db.select(eventColumns).from(e)
  .leftJoin(companiesTable, eq(companiesTable.id, e.companyId)).leftJoin(schoolsTable, eq(schoolsTable.id, e.schoolId))
  .leftJoin(provincesTable, eq(provincesTable.id, e.provinceId)).$dynamic();

/** One notification for each person who registered. */
export async function notifyRegistrants(eventId: number, n: { type: string; title: string; body?: string | null; link: string }): Promise<void> {
  await db.execute(sql`insert into ${notificationsTable} (user_id, type, title, body, link)
    select user_id, ${n.type}, ${n.title}, ${n.body ?? null}, ${n.link} from org_event_registrations where event_id = ${eventId}`);
}

const when = z.iso.datetime({ offset: true }).transform((v) => new Date(v));
const eventBody = z.object({
  title: text(160).pipe(z.string().min(5, "Tên sự kiện tối thiểu 5 ký tự")),
  eventType: z.enum(ORG_EVENT_TYPES), mode: z.enum(ORG_EVENT_MODES),
  provinceId: z.number().int().positive().nullable().default(null), address: text(300).nullable().default(null),
  onlineUrl: z.url({ protocol: /^https?$/, error: "Đường dẫn tham dự cần bắt đầu bằng https://" }).max(500).nullable().default(null),
  startsAt: when, endsAt: when, registrationDeadline: when.nullable().default(null),
  capacity: z.number().int().min(1).max(100_000).nullable().default(null),
  description: text(10_000).pipe(z.string().min(30, "Mô tả tối thiểu 30 ký tự")),
  coverImage: imageAddress.nullable().default(null),
});

function checkedEvent(body: unknown) {
  const v = parse(eventBody, body);
  if (v.endsAt <= v.startsAt) throw new HttpError(400, "Thời gian kết thúc phải sau thời gian bắt đầu.");
  if (v.registrationDeadline && v.registrationDeadline > v.endsAt) throw new HttpError(400, "Hạn đăng ký phải trước khi sự kiện kết thúc.");
  if (v.mode !== "online" && !v.address) throw new HttpError(400, "Nhập địa điểm tổ chức.");
  if (v.mode === "online") { v.address = null; v.provinceId = null; }
  if (v.mode === "onsite") v.onlineUrl = null;
  return v;
}

/** /v2/event-management: a company or school manages its own events. Ownership is checked on every call. */
export function eventManagementRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 60, key: (_req, res) => `ev:${userOf(res).id}` });
  router.use((req, res, next) => (req.method === "GET" ? next() : writeLimit(req, res, next)));

  const ownerIds = (v: z.infer<typeof ownerParam>) => ({ companyId: v.ownerType === "company" ? v.ownerId : null, schoolId: v.ownerType === "school" ? v.ownerId : null });
  async function owned(res: Parameters<typeof userOf>[0], publicId: string, minRole: "VIEWER" | "RECRUITER" = "RECRUITER") {
    const [event] = await db.select().from(e).where(and(eq(e.publicId, publicId), isNull(e.deletedAt)));
    if (!event) throw new HttpError(404, "Không tìm thấy sự kiện.");
    return { event, access: await requirePostingAccess(userOf(res), event, minRole) };
  }

  router.get("/events/:publicId", async (req, res) => {
    const { event } = await owned(res, parse(uuidParam, req.params).publicId, "VIEWER");
    const { id: _id, createdBy: _by, deletedAt: _del, ...rest } = event;
    res.json(rest);
  });

  router.put("/events/:publicId", async (req, res) => {
    const { event, access } = await owned(res, parse(uuidParam, req.params).publicId);
    if (event.status === "cancelled") throw new HttpError(409, "Sự kiện đã hủy nên không sửa được.");
    const values = checkedEvent(req.body);
    // What an unverified owner shows to the public is always checked by a person, edits included.
    const status = event.status === "published" && !access.verified ? "pending_review" as const : event.status;
    await db.update(e).set({ ...values, status }).where(eq(e.id, event.id));
    const moved = +values.startsAt !== +event.startsAt || +values.endsAt !== +event.endsAt || values.address !== event.address || values.mode !== event.mode || values.onlineUrl !== event.onlineUrl;
    if (event.status === "published" && moved) {
      await notifyRegistrants(event.id, { type: "event_changed", title: `Sự kiện "${values.title}" đổi thời gian hoặc địa điểm`, body: "Mở sự kiện để xem thông tin mới.", link: `/su-kien/${event.slug}` });
    }
    res.json({ publicId: event.publicId, status });
  });

  router.post("/events/:publicId/status", async (req, res) => {
    const { status } = parse(z.object({ status: z.enum(["published", "draft", "cancelled"]) }), req.body);
    const { event, access } = await owned(res, parse(uuidParam, req.params).publicId);
    const allowed: Record<OrgEvent["status"], string[]> = { draft: ["published"], pending_review: ["draft"], published: ["cancelled"], rejected: ["draft", "published"], cancelled: [] };
    if (!allowed[event.status].includes(status)) throw new HttpError(409, "Không thể chuyển sự kiện sang trạng thái này.");
    let next: OrgEvent["status"] = status;
    if (status === "published") {
      if (event.endsAt < new Date()) throw new HttpError(409, "Sự kiện đã qua. Hãy cập nhật thời gian trước khi đăng.");
      if (access.ownerStatus === "inactive") throw new HttpError(403, "Hồ sơ doanh nghiệp chưa được chấp nhận nên chưa thể đăng sự kiện.");
      // The note stays until an admin approves, so moving a rejected event through "draft" does not skip the check.
      if (!access.verified || event.moderationNote) next = "pending_review";
    }
    await db.update(e).set({ status: next, publishedAt: next === "published" ? event.publishedAt ?? new Date() : event.publishedAt }).where(eq(e.id, event.id));
    if (next === "cancelled") await notifyRegistrants(event.id, { type: "event_cancelled", title: `Sự kiện "${event.title}" đã bị hủy`, link: `/su-kien/${event.slug}` });
    res.json({ publicId: event.publicId, status: next });
  });

  router.delete("/events/:publicId", async (req, res) => {
    const { event } = await owned(res, parse(uuidParam, req.params).publicId);
    if (event.status === "published" && event.endsAt > new Date()) throw new HttpError(409, "Hãy hủy sự kiện trước khi xóa, để người đã đăng ký được báo.");
    await db.update(e).set({ deletedAt: new Date() }).where(eq(e.id, event.id));
    res.sendStatus(204);
  });

  router.get("/events/:publicId/registrations", async (req, res) => {
    const { event } = await owned(res, parse(uuidParam, req.params).publicId);
    res.json(await db.select({ id: r.id, fullName: r.fullName, email: r.email, phone: r.phone, note: r.note, createdAt: r.createdAt, attendedAt: r.attendedAt })
      .from(r).where(eq(r.eventId, event.id)).orderBy(asc(r.createdAt), asc(r.id)).limit(5000));
  });

  /** Who came. Open from the day of the event, so nobody is marked for something that has not happened. */
  router.post("/events/:publicId/attendance", async (req, res) => {
    const { event } = await owned(res, parse(uuidParam, req.params).publicId);
    const body = parse(z.object({ ids: z.array(z.number().int().positive()).min(1).max(5000), attended: z.boolean() }), req.body);
    if (event.status !== "published") throw new HttpError(409, "Chỉ điểm danh được sự kiện đã đăng.");
    if (+event.startsAt - ATTENDANCE_OPENS_MS > Date.now()) throw new HttpError(409, "Điểm danh mở trước giờ bắt đầu 3 tiếng.");
    const rows = await db.update(r).set({ attendedAt: body.attended ? sql`coalesce(${r.attendedAt}, now())` : null }).where(and(eq(r.eventId, event.id), inArray(r.id, body.ids))).returning({ id: r.id });
    res.json({ updated: rows.length });
  });

  router.get("/:ownerType/:ownerId", async (req, res) => {
    const owner = parse(ownerParam, req.params);
    const ids = ownerIds(owner);
    const access = await requirePostingAccess(userOf(res), ids);
    const { status, page } = parse(z.object({ status: z.enum(ORG_EVENT_STATUSES).optional(), page: pageParam }), req.query);
    const where = and(ids.companyId ? eq(e.companyId, ids.companyId) : eq(e.schoolId, ids.schoolId!), isNull(e.deletedAt), status ? eq(e.status, status) : undefined);
    const [items, [total]] = await Promise.all([
      eventQuery().where(where).orderBy(desc(e.startsAt)).limit(PAGE_SIZE).offset((page - 1) * PAGE_SIZE),
      db.select({ n: count() }).from(e).where(where),
    ]);
    res.json({ items, total: total!.n, page, pageSize: PAGE_SIZE, verified: access.verified });
  });

  router.post("/:ownerType/:ownerId", async (req, res) => {
    const ids = ownerIds(parse(ownerParam, req.params));
    const user = userOf(res);
    const access = await requirePostingAccess(user, ids, "RECRUITER");
    if (access.ownerStatus === "inactive") throw new HttpError(403, "Hồ sơ doanh nghiệp chưa được chấp nhận nên chưa thể tạo sự kiện.");
    const values = checkedEvent(req.body);
    if (values.endsAt < new Date()) throw new HttpError(400, "Thời gian sự kiện phải ở tương lai.");
    const [today] = await db.select({ n: count() }).from(e).where(and(ids.companyId ? eq(e.companyId, ids.companyId) : eq(e.schoolId, ids.schoolId!), sql`${e.createdAt} > now() - interval '1 day'`));
    if (today!.n >= MAX_NEW_EVENTS_PER_DAY) throw new HttpError(429, `Mỗi đơn vị tạo tối đa ${MAX_NEW_EVENTS_PER_DAY} sự kiện trong 24 giờ.`);
    const [row] = await db.insert(e).values({ ...values, ...ids, createdBy: user.id, slug: `${slugify(values.title) || "su-kien"}-${crypto.randomUUID().slice(0, 8)}` })
      .returning({ publicId: e.publicId, slug: e.slug, status: e.status });
    res.status(201).json(row);
  });

  return router;
}

/** Public catalogue of events, and signing up for one. */
export function eventPublicRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  const signUpLimit = rateLimit({ windowMs: 3_600_000, max: 40, key: (_req, res) => `er:${userOf(res).id}` });
  const ownerActive = sql`coalesce(${companiesTable.status}, 'active') <> 'inactive'`;

  router.get("/events", async (req, res) => {
    const query = parse(z.object({
      q: z.string().trim().max(100).optional(), type: z.enum(ORG_EVENT_TYPES).optional(), when: z.enum(["upcoming", "past"]).default("upcoming"),
      provinceId: z.coerce.number().int().positive().optional(), companyId: z.coerce.number().int().positive().optional(), schoolId: z.coerce.number().int().positive().optional(), page: pageParam,
    }), req.query);
    const past = query.when === "past";
    const where = and(
      eq(e.status, "published"), isNull(e.deletedAt), ownerActive, past ? lt(e.endsAt, sql`now()`) : gte(e.endsAt, sql`now()`),
      query.type ? eq(e.eventType, query.type) : undefined, query.provinceId ? eq(e.provinceId, query.provinceId) : undefined,
      query.companyId ? eq(e.companyId, query.companyId) : undefined, query.schoolId ? eq(e.schoolId, query.schoolId) : undefined,
      query.q ? matches(sql`${e.title} || ' ' || coalesce(${companiesTable.name}, ${schoolsTable.name}, '')`, query.q) : undefined,
    );
    const [items, [total]] = await Promise.all([
      eventQuery().where(where).orderBy(past ? desc(e.startsAt) : asc(e.startsAt)).limit(PAGE_SIZE).offset((query.page - 1) * PAGE_SIZE),
      db.select({ n: count() }).from(e).leftJoin(companiesTable, eq(companiesTable.id, e.companyId)).leftJoin(schoolsTable, eq(schoolsTable.id, e.schoolId)).where(where),
    ]);
    res.json({ items: items.map(({ moderationNote: _n, ...item }) => item), total: total!.n, page: query.page, pageSize: PAGE_SIZE });
  });

  async function openEvent(slug: string) {
    const [row] = await db.select({ event: e }).from(e).leftJoin(companiesTable, eq(companiesTable.id, e.companyId))
      .where(and(eq(e.slug, slug), sql`${e.status} in ('published', 'cancelled')`, isNull(e.deletedAt), ownerActive));
    if (!row) throw new HttpError(404, "Không tìm thấy sự kiện.");
    return row.event;
  }

  router.get("/events/:slug", async (req, res) => {
    const event = await openEvent(parse(slugParam, req.params).slug);
    const user = await auth.currentUser(req, res);
    const [[summary], [mine]] = await Promise.all([
      eventQuery().where(eq(e.id, event.id)),
      user ? db.select({ id: r.id }).from(r).where(and(eq(r.eventId, event.id), eq(r.userId, user.id))) : Promise.resolve([]),
    ]);
    const { moderationNote: _n, ...rest } = summary!;
    // The meeting link is for people who signed up, so it is not left open for anyone to join.
    res.json({ ...rest, description: event.description, onlineUrl: mine ? event.onlineUrl : null, registered: !!mine });
  });

  router.post("/events/:slug/registration", auth.requireUser, signUpLimit, async (req, res) => {
    const user = userOf(res);
    const { slug } = parse(slugParam, req.params);
    const body = parse(z.object({
      fullName: text(120).pipe(z.string().min(2, "Nhập họ tên")), email: z.email("Email không hợp lệ").max(200),
      phone: z.string().trim().regex(/^[0-9+ .()-]{8,20}$/, "Số điện thoại không hợp lệ").nullable().default(null), note: text(500).nullable().default(null),
    }), req.body);
    const { id } = await openEvent(slug);
    await db.transaction(async (tx) => {
      // The row lock makes simultaneous sign-ups wait, so the last seat is given once.
      const [event] = await tx.select().from(e).where(eq(e.id, id)).for("update");
      if (event!.status !== "published") throw new HttpError(409, "Sự kiện đã bị hủy.");
      if ((event!.registrationDeadline ?? event!.endsAt) < new Date()) throw new HttpError(409, "Sự kiện đã hết hạn đăng ký.");
      if (event!.capacity) {
        const [taken] = await tx.select({ n: count() }).from(r).where(eq(r.eventId, id));
        if (taken!.n >= event!.capacity) throw new HttpError(409, "Sự kiện đã đủ người đăng ký.");
      }
      const added = await tx.insert(r).values({ eventId: id, userId: user.id, ...body }).onConflictDoNothing().returning({ id: r.id });
      if (!added.length) throw new HttpError(409, "Bạn đã đăng ký sự kiện này.");
    });
    res.status(201).json({ registered: true });
  });

  router.delete("/events/:slug/registration", auth.requireUser, async (req, res) => {
    const event = await openEvent(parse(slugParam, req.params).slug);
    await db.delete(r).where(and(eq(r.eventId, event.id), eq(r.userId, userOf(res).id)));
    res.sendStatus(204);
  });

  router.get("/me/events", auth.requireUser, async (_req, res) => {
    const items = await eventQuery().innerJoin(r, eq(r.eventId, e.id))
      .where(and(eq(r.userId, userOf(res).id), isNull(e.deletedAt), sql`${e.status} in ('published', 'cancelled')`, gte(e.endsAt, sql`now()`))).orderBy(asc(e.startsAt)).limit(50);
    res.json(items.map(({ moderationNote: _n, ...item }) => item));
  });

  return router;
}
