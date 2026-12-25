/**
 * Sinh viên chủ động xin thực tập (spec `specs/08-thuc-tap-ba-ben.md`, INT-15 đến INT-18).
 *
 *   /v2/internship-companies              doanh nghiệp đang nhận đề nghị thực tập (công khai)
 *   /v2/me/internship-requests...         sinh viên: gửi đề nghị, nhắn tin, rút, chọn nơi đã nhận mình
 *   /v2/employer/...internship-requests   doanh nghiệp: đọc, nhắn tin, nhận kèm điều kiện hoặc từ chối
 *
 * Doanh nghiệp nhận chưa phải là thỏa thuận: sinh viên có thể được nhiều nơi nhận. Khi sinh viên chọn một nơi, thỏa thuận
 * (internship_placements) được tạo với phần doanh nghiệp đã xác nhận và chỉ còn chờ nhà trường duyệt (INT-06).
 */
import { and, asc, desc, eq, gt, ilike, inArray, or, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, usersTable, candidateProfilesTable, candidateEducationsTable, resumesTable, studentsTable, companiesTable, companyMembershipsTable,
  internshipTermsTable, internshipRegistrationsTable, internshipPlacementsTable, internshipRequestsTable, internshipRequestMessagesTable,
  INTERNSHIP_REQUEST_PURPOSES, WORK_SCHEDULES, type InternshipRequest, type User,
} from "@workspace/db";
import { HttpError, parse, plainText, rateLimit, uuidParam } from "./http";
import { getOrCreateProfile, requireCompanyRole, userOf, type createAuth } from "./identity";
import { LIVE_PLACEMENT, notifyCompany, notifyProfile, notifySchool, phone, studentOf, today, weeksBetween } from "./internship-routes";
import { appUrl, escapeHtml, sendMail } from "../services/mailer";

const Q = internshipRequestsTable;
const M = internshipRequestMessagesTable;
const P = internshipPlacementsTable;
const R = internshipRegistrationsTable;
const T = internshipTermsTable;
const C = companiesTable;
const LIVE = ["sent", "discussing", "accepted"] as const;
/** Enough to look around seriously, few enough that every company gets a real letter. */
const MAX_LIVE = 10;

const text = (max: number) => z.string().trim().max(max).transform(plainText);
const isoDate = z.iso.date();
const companyParam = z.object({ companyId: z.coerce.number().int().positive() });

const requestBody = z.object({
  companyId: z.number().int().positive(),
  purpose: z.enum(INTERNSHIP_REQUEST_PURPOSES),
  position: text(160).pipe(z.string().min(2, "Nhập vị trí hoặc mảng việc muốn thực tập")),
  thesisTopic: text(500).nullable().optional(),
  introduction: text(3000).pipe(z.string().min(80, "Thư giới thiệu tối thiểu 80 ký tự")),
  schoolName: text(200).nullable().optional(),
  major: text(160).nullable().optional(),
  startDate: isoDate, endDate: isoDate,
  workSchedule: z.enum(WORK_SCHEDULES).default("full_time"),
  daysPerWeek: z.number().int().min(1).max(7).nullable().optional(),
  resumeId: z.number().int().positive().nullable().optional(),
  shareGpa: z.boolean().default(false),
  consent: z.literal(true, { error: "Cần đồng ý chia sẻ thông tin liên hệ với doanh nghiệp này" }),
});

const offerBody = z.object({
  position: text(160).pipe(z.string().min(2, "Nhập vị trí thực tập")),
  department: text(160).nullable().default(null),
  workAddress: text(300).pipe(z.string().min(5, "Nhập địa chỉ nơi thực tập")),
  jobDescription: text(2000).pipe(z.string().min(50, "Mô tả công việc tối thiểu 50 ký tự để nhà trường duyệt")),
  startDate: isoDate, endDate: isoDate,
  workSchedule: z.enum(WORK_SCHEDULES),
  daysPerWeek: z.number().int().min(1).max(7).nullable().default(null),
  stipendVnd: z.number().int().min(0).max(200_000_000).nullable().default(null),
  mentorName: text(120).pipe(z.string().min(2, "Nhập tên người hướng dẫn")),
  mentorTitle: text(120).nullable().default(null),
  mentorEmail: z.email("Email người hướng dẫn không hợp lệ").max(200).transform((v) => v.toLowerCase()),
  mentorPhone: phone.nullable().default(null),
});
const decisionBody = z.discriminatedUnion("decision", [
  z.object({ decision: z.literal("accepted"), note: text(1000).nullable().optional(), offer: offerBody }),
  z.object({ decision: z.literal("declined"), note: text(1000).pipe(z.string().min(5, "Ghi lý do để sinh viên biết và tìm nơi khác")) }),
]);
const messageBody = z.object({ body: text(2000).pipe(z.string().min(1, "Nhập nội dung tin nhắn")) });

/** A company can be asked when it is verified, real, has someone to read the request and has not switched requests off. */
export const canReceive = and(
  eq(C.status, "active"), eq(C.isSample, false), eq(C.internshipOpen, true),
  sql`exists (select 1 from ${companyMembershipsTable} m where m.company_id = ${C.id} and m.status = 'active' and m.role in ('OWNER', 'ADMIN', 'RECRUITER'))`,
);

const listColumns = {
  publicId: Q.publicId, purpose: Q.purpose, position: Q.position, thesisTopic: Q.thesisTopic, startDate: Q.startDate, endDate: Q.endDate,
  workSchedule: Q.workSchedule, daysPerWeek: Q.daysPerWeek, status: Q.status, schoolName: Q.schoolName, major: Q.major,
  companyViewedAt: Q.companyViewedAt, decidedAt: Q.decidedAt, decisionNote: Q.decisionNote, offer: Q.offer, createdAt: Q.createdAt, updatedAt: Q.updatedAt, initiatedBy: Q.initiatedBy, invite: Q.invite,
  companyId: Q.companyId, companyName: C.name, companyLogo: C.logo, companyProvince: C.province,
  placementStatus: P.status, placementSchoolDecision: P.schoolDecision,
};
const lastMessage = sql<{ body: string; sender: "student" | "company"; createdAt: string } | null>`(
  select json_build_object('body', left(m.body, 160), 'sender', m.sender, 'createdAt', m.created_at) from internship_request_messages m where m.request_id = ${Q.id} order by m.id desc limit 1)`;

/** A student's own request carries their consent; an invitation needs a yes, which leaves a mark the refusal does not. */
const contactOpen = sql`(${Q.initiatedBy} = 'student' or ${Q.status} in ('discussing', 'accepted', 'declined') or ${Q.decidedAt} is not null)`;
const messagesOf = (requestId: number) => db.select({ id: M.id, sender: M.sender, body: M.body, createdAt: M.createdAt, authorName: usersTable.fullName })
  .from(M).leftJoin(usersTable, eq(usersTable.id, M.authorUserId)).where(eq(M.requestId, requestId)).orderBy(asc(M.id)).limit(500);

/** E-mails the people who can answer; the in-app notification is always written as well. */
export async function mailCompany(companyId: number, subject: string, line: string, path: string) {
  const people = await db.select({ email: usersTable.email, name: usersTable.fullName }).from(companyMembershipsTable)
    .innerJoin(usersTable, eq(usersTable.id, companyMembershipsTable.userId))
    .where(and(eq(companyMembershipsTable.companyId, companyId), eq(companyMembershipsTable.status, "active"), inArray(companyMembershipsTable.role, ["OWNER", "ADMIN", "RECRUITER"]))).limit(5);
  await Promise.all(people.map((p) => mail(p, subject, line, path)));
}
async function mail(to: { email: string; name: string }, subject: string, line: string, path: string) {
  const url = appUrl(path);
  await sendMail({
    to: to.email, subject: `[CareerConnect] ${subject}`, text: `Chào ${to.name},\n\n${line}\n${url}\n\nCareerConnect.vn`,
    html: `<p>Chào ${escapeHtml(to.name)},</p><p>${escapeHtml(line)}</p><p><a href="${escapeHtml(url)}">Mở trên CareerConnect</a></p><p>CareerConnect.vn</p>`,
  });
}
export async function mailProfile(profileId: number, subject: string, line: string, path: string) {
  const [to] = await db.select({ email: usersTable.email, name: usersTable.fullName }).from(candidateProfilesTable)
    .innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId)).where(eq(candidateProfilesTable.id, profileId));
  if (to) await mail(to, subject, line, path);
}

/** Before the student answers an invitation neither side can write, decide or choose. */
function assertAnswered(status: string) {
  if (status === "invited") throw new HttpError(409, "Lời mời đang chờ sinh viên trả lời.");
}
export const studentLink = (publicId: string) => `/student/internship-requests?de-nghi=${publicId}`;
export const companyLink = (publicId: string) => `/employer/interns?de-nghi=${publicId}`;

async function placementIsLive(placementId: number | null): Promise<boolean> {
  if (!placementId) return false;
  const [pl] = await db.select({ status: P.status }).from(P).where(eq(P.id, placementId));
  return !!pl && !["rejected", "cancelled", "transferred"].includes(pl.status);
}

// ── Công khai ────────────────────────────────────────────────────────────────
export function internshipRequestPublicRoutes(): Router {
  const router = Router();
  router.get("/internship-companies", async (req, res) => {
    const query = parse(z.object({
      q: z.string().trim().max(100).optional(), province: z.string().trim().max(80).optional(), industry: z.string().trim().max(120).optional(),
      id: z.coerce.number().int().positive().optional(), page: z.coerce.number().int().min(1).max(200).default(1),
    }), req.query);
    const like = query.q ? `%${query.q.replace(/[%_\\]/g, "\\$&")}%` : null;
    const where = and(canReceive, query.id ? eq(C.id, query.id) : undefined, query.province ? eq(C.province, query.province) : undefined, query.industry ? eq(C.industry, query.industry) : undefined,
      like ? or(ilike(C.name, like), ilike(C.industry, like), sql`array_to_string(${C.internshipMajors}, ' ') ilike ${like}`) : undefined);
    const openPostings = sql<number>`(select count(*)::int from job_postings jp where jp.company_id = ${C.id} and jp.kind = 'internship' and jp.status = 'published' and (jp.expires_at is null or jp.expires_at > now()))`;
    const [items, [total], facets] = await Promise.all([
      db.select({
        id: C.id, name: C.name, logo: C.logo, industry: C.industry, province: C.province, address: C.address, size: C.size, website: C.website,
        description: sql<string>`left(${C.description}, 240)`, internshipMajors: C.internshipMajors, internshipNote: C.internshipNote, openPostings,
        // Response time is shown only when there is enough of it to mean something.
        repliedPercent: sql<number | null>`(select case when count(*) >= 5 then round(100.0 * count(*) filter (where r.status in ('discussing', 'accepted', 'declined')) / count(*))::int end
          from internship_requests r where r.company_id = ${C.id} and r.initiated_by = 'student' and r.created_at < now() - interval '3 days' and r.created_at > now() - interval '180 days')`,
      }).from(C).where(where).orderBy(desc(openPostings), asc(C.name)).limit(20).offset((query.page - 1) * 20),
      db.select({ n: sql<number>`count(*)::int` }).from(C).where(where),
      db.select({ province: C.province, industry: C.industry }).from(C).where(canReceive).groupBy(C.province, C.industry),
    ]);
    const distinct = (values: string[]) => [...new Set(values)].sort((a, b) => a.localeCompare(b, "vi"));
    res.json({ items, total: total?.n ?? 0, page: query.page, pageSize: 20, provinces: distinct(facets.map((f) => f.province)), industries: distinct(facets.map((f) => f.industry)) });
  });
  return router;
}

// ── Sinh viên ────────────────────────────────────────────────────────────────
export function internshipRequestMeRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use("/me/internship-requests", auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 20, key: (_req, res) => `ireq:${userOf(res).id}` });

  async function own(user: User, publicId: string) {
    const profile = await getOrCreateProfile(user);
    const [row] = await db.select().from(Q).where(and(eq(Q.publicId, publicId), eq(Q.profileId, profile.id)));
    if (!row) throw new HttpError(404, "Không tìm thấy đề nghị thực tập.");
    return row;
  }

  router.get("/me/internship-requests", async (_req, res) => {
    const user = userOf(res);
    const profile = await getOrCreateProfile(user);
    const student = await studentOf(user, profile);
    const [education] = student ? [] : await db.select({ schoolName: candidateEducationsTable.schoolName, major: candidateEducationsTable.major }).from(candidateEducationsTable)
      .where(eq(candidateEducationsTable.profileId, profile.id)).orderBy(desc(candidateEducationsTable.endYear)).limit(1);
    const items = await db.select({
      ...listColumns, lastMessage,
      unread: sql<number>`(select count(*)::int from internship_request_messages m where m.request_id = ${Q.id} and m.sender = 'company' and m.created_at > ${Q.studentReadAt})`,
    }).from(Q).innerJoin(C, eq(C.id, Q.companyId)).leftJoin(P, eq(P.id, Q.placementId)).where(eq(Q.profileId, profile.id)).orderBy(desc(Q.updatedAt)).limit(100);
    res.json({
      items, maxLive: MAX_LIVE, live: items.filter((i) => (LIVE as readonly string[]).includes(i.status)).length,
      defaults: { fullName: user.fullName, phone: user.phone, schoolName: student?.schoolName ?? education?.schoolName ?? null, major: student?.major ?? education?.major ?? null, academicYearNo: student?.academicYearNo ?? null, verifiedBySchool: !!student, hasGpa: !!student?.gpa },
    });
  });

  router.post("/me/internship-requests", writeLimit, async (req, res) => {
    const user = userOf(res);
    const body = parse(requestBody, req.body);
    if (body.endDate <= body.startDate) throw new HttpError(400, "Ngày kết thúc phải sau ngày bắt đầu.");
    if (body.startDate < today()) throw new HttpError(400, "Ngày bắt đầu đã qua.");
    if (weeksBetween(body.startDate, body.endDate) > 52) throw new HttpError(400, "Thời gian thực tập tối đa 52 tuần.");
    const profile = await getOrCreateProfile(user);
    const student = await studentOf(user, profile);
    const schoolName = student?.schoolName ?? body.schoolName;
    const major = student?.major ?? body.major;
    if (!schoolName || !major) throw new HttpError(400, "Nhập trường và ngành bạn đang học.");
    const [company] = await db.select({ id: C.id, name: C.name }).from(C).where(and(eq(C.id, body.companyId), canReceive));
    if (!company) throw new HttpError(409, "Doanh nghiệp này chưa nhận đề nghị thực tập trên CareerConnect.");
    const [member] = await db.select({ id: companyMembershipsTable.id }).from(companyMembershipsTable)
      .where(and(eq(companyMembershipsTable.companyId, company.id), eq(companyMembershipsTable.userId, user.id), eq(companyMembershipsTable.status, "active")));
    if (member) throw new HttpError(409, "Bạn là thành viên của doanh nghiệp này.");
    let resumeSnapshot: InternshipRequest["resumeSnapshot"] = null;
    if (body.resumeId) {
      const [cv] = await db.select({ title: resumesTable.title, data: resumesTable.data }).from(resumesTable).where(and(eq(resumesTable.id, body.resumeId), eq(resumesTable.profileId, profile.id)));
      if (!cv) throw new HttpError(400, "CV không thuộc tài khoản của bạn.");
      resumeSnapshot = cv;
    }
    const [invited] = await db.select({ id: Q.id }).from(Q).where(and(eq(Q.profileId, profile.id), eq(Q.companyId, company.id), eq(Q.status, "invited")));
    if (invited) throw new HttpError(409, `${company.name} đã gửi lời mời cho bạn. Mở lời mời ở mục Đề nghị và lời mời để trả lời.`);
    const created = await db.transaction(async (tx) => {
      // The profile row lock makes the count and the insert one step, so parallel sends cannot pass the limit.
      await tx.execute(sql`select id from candidate_profiles where id = ${profile.id} for update`);
      const mine = await tx.select({ companyId: Q.companyId }).from(Q).where(and(eq(Q.profileId, profile.id), inArray(Q.status, [...LIVE])));
      if (mine.some((r) => r.companyId === company.id)) throw new HttpError(409, "Bạn đang có đề nghị với doanh nghiệp này. Mở đề nghị đó để nhắn tiếp.");
      if (mine.length >= MAX_LIVE) throw new HttpError(409, `Bạn đang có ${MAX_LIVE} đề nghị chờ trả lời. Rút bớt trước khi gửi thêm.`);
      const [row] = await tx.insert(Q).values({
        profileId: profile.id, companyId: company.id, purpose: body.purpose, position: body.position, thesisTopic: body.thesisTopic || null, introduction: body.introduction,
        schoolName, major, startDate: body.startDate, endDate: body.endDate, workSchedule: body.workSchedule, daysPerWeek: body.workSchedule === "part_time" ? body.daysPerWeek ?? null : null,
        resumeSnapshot, shareGpa: body.shareGpa,
      }).returning();
      return row!;
    });
    const title = `${user.fullName} xin thực tập: ${body.position}`;
    await notifyCompany(company.id, { type: "internship_request", title, body: `${schoolName} · ${major}`, link: companyLink(created.publicId) });
    void mailCompany(company.id, title, `${user.fullName}, sinh viên ngành ${major}, ${schoolName}, gửi đề nghị thực tập tới ${company.name}. Mở đề nghị để xem CV và trả lời.`, companyLink(created.publicId)).catch(() => undefined);
    res.status(201).json({ publicId: created.publicId, status: created.status });
  });

  router.get("/me/internship-requests/:publicId", async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const row = await own(user, publicId);
    const [[item], messages] = await Promise.all([
      db.select({ ...listColumns, introduction: Q.introduction, resumeSnapshot: Q.resumeSnapshot, shareGpa: Q.shareGpa }).from(Q)
        .innerJoin(C, eq(C.id, Q.companyId)).leftJoin(P, eq(P.id, Q.placementId)).where(eq(Q.id, row.id)),
      messagesOf(row.id),
    ]);
    await db.update(Q).set({ studentReadAt: new Date(), updatedAt: row.updatedAt }).where(eq(Q.id, row.id));
    res.json({ ...item, messages });
  });

  router.post("/me/internship-requests/:publicId/messages", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const { body } = parse(messageBody, req.body);
    const row = await own(user, publicId);
    assertAnswered(row.status);
    if (!(LIVE as readonly string[]).includes(row.status)) throw new HttpError(409, "Đề nghị đã kết thúc, không nhắn thêm được.");
    await db.insert(M).values({ requestId: row.id, sender: "student", authorUserId: user.id, body });
    await db.update(Q).set({ studentReadAt: new Date() }).where(eq(Q.id, row.id));
    await notifyCompany(row.companyId, { type: "internship_request_message", title: `${user.fullName} nhắn về đề nghị thực tập`, body: body.slice(0, 160), link: companyLink(publicId) });
    res.status(201).json({ publicId });
  });

  router.post("/me/internship-requests/:publicId/withdraw", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const row = await own(user, publicId);
    assertAnswered(row.status);
    if (!(LIVE as readonly string[]).includes(row.status)) throw new HttpError(409, "Đề nghị này đã kết thúc.");
    if (await placementIsLive(row.placementId)) throw new HttpError(409, "Bạn đã chọn nơi này và gửi trường duyệt. Rút đăng ký đợt ở mục Thực tập của tôi nếu muốn đổi.");
    await db.update(Q).set({ status: "withdrawn" }).where(eq(Q.id, row.id));
    await notifyCompany(row.companyId, { type: "internship_request_withdrawn", title: `${user.fullName} đã rút đề nghị thực tập`, body: row.position, link: companyLink(publicId) });
    res.json({ publicId, status: "withdrawn" });
  });

  /** INT-21: contact details and the conversation open only when the student says yes. */
  router.post("/me/internship-requests/:publicId/respond", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const { accept, note } = parse(z.object({ accept: z.boolean(), note: text(1000).nullable().optional() }), req.body);
    const row = await own(user, publicId);
    const [saved] = await db.update(Q).set({ status: accept ? "discussing" : "withdrawn", studentReadAt: new Date(), decisionNote: accept ? null : note || "Sinh viên chưa nhận lời mời lần này.", ...(accept ? {} : { resumeSnapshot: null }) })
      .where(and(eq(Q.id, row.id), eq(Q.status, "invited"))).returning({ status: Q.status });
    if (!saved) throw new HttpError(409, "Lời mời này đã được trả lời hoặc đã hết hạn.");
    if (accept && note) await db.insert(M).values({ requestId: row.id, sender: "student", authorUserId: user.id, body: note });
    const title = accept ? `${user.fullName} đồng ý trao đổi về thực tập` : `${user.fullName} chưa nhận lời mời thực tập`;
    const line = accept ? "Thông tin liên hệ của sinh viên đã mở. Hẹn phỏng vấn hoặc nhắn tin ngay trong đề nghị." : note || "Bạn có thể mời sinh viên khác phù hợp.";
    await notifyCompany(row.companyId, { type: accept ? "internship_invite_accepted" : "internship_invite_declined", title, body: line, link: companyLink(publicId) });
    if (accept) void mailCompany(row.companyId, title, line, companyLink(publicId)).catch(() => undefined);
    res.json({ publicId, status: saved.status });
  });

  /** The student picks one accepting company; the agreement then only waits for the school (INT-17). */
  router.post("/me/internship-requests/:publicId/choose", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const row = await own(user, publicId);
    if (row.status !== "accepted" || !row.offer) throw new HttpError(409, "Doanh nghiệp chưa nhận bạn ở đề nghị này.");
    if (await placementIsLive(row.placementId)) throw new HttpError(409, "Bạn đã gửi nơi này cho nhà trường.");
    const registrations = await db.select({ reg: R, term: T }).from(R).innerJoin(T, eq(T.id, R.termId))
      .where(and(eq(R.profileId, row.profileId), inArray(R.status, ["submitted", "eligible"]), inArray(T.status, ["open", "closed"]), gt(T.endDate, today())))
      .orderBy(desc(sql`case when ${T.kind} = ${row.purpose} then 1 else 0 end`), desc(R.submittedAt));
    if (!registrations.length) throw new HttpError(409, "Đăng ký đợt thực tập của trường trước, rồi quay lại chọn nơi này để gửi trường duyệt.");
    const allowed = registrations.find((r) => r.term.allowedRoutes.some((route) => route === "apply" || route === "self_arranged"));
    if (!allowed) throw new HttpError(409, "Đợt thực tập của bạn chỉ nhận nơi do trường phân bổ. Liên hệ nhà trường.");
    const { reg, term } = allowed;
    const [busy] = await db.select({ id: P.id }).from(P).where(and(eq(P.registrationId, reg.id), inArray(P.status, [...LIVE_PLACEMENT])));
    if (busy) throw new HttpError(409, "Bạn đang có một nơi thực tập chờ duyệt hoặc đã được xác nhận trong đợt này.");
    const o = row.offer;
    const weeks = weeksBetween(o.startDate, o.endDate);
    if (weeks < term.minWeeks) throw new HttpError(400, `Đợt của trường cần tối thiểu ${term.minWeeks} tuần, doanh nghiệp nhận ${weeks} tuần. Nhắn doanh nghiệp điều chỉnh thời gian.`);
    const [[company], [signer]] = await Promise.all([
      db.select({ name: C.name, taxCode: C.taxCode }).from(C).where(eq(C.id, row.companyId)),
      row.decidedBy ? db.select({ name: usersTable.fullName, email: usersTable.email }).from(usersTable).where(eq(usersTable.id, row.decidedBy)) : [],
    ]);
    const placement = await db.transaction(async (tx) => {
      const [pl] = await tx.insert(P).values({
        registrationId: reg.id, termId: term.id, schoolId: term.schoolId, profileId: row.profileId, route: term.allowedRoutes.includes("self_arranged") ? "self_arranged" : "apply",
        companyId: row.companyId, companyName: company!.name, companyTaxCode: company!.taxCode, ...o,
        companyDecision: "confirmed", companyDecidedAt: row.decidedAt, companySignerName: signer?.name ?? null, companySignerEmail: signer?.email ?? null, companyNote: row.decisionNote,
      }).returning();
      await tx.update(Q).set({ placementId: pl!.id }).where(eq(Q.id, row.id));
      return pl!;
    });
    await notifySchool(term.schoolId, { type: "internship_placement_submitted", title: `${company!.name} nhận sinh viên thực tập, cần trường duyệt`, body: `${user.fullName} · ${o.position}`, link: "/school-admin/internship-queue" });
    await notifyCompany(row.companyId, { type: "internship_request_chosen", title: `${user.fullName} chọn thực tập tại công ty bạn`, body: "Đang chờ nhà trường duyệt.", link: companyLink(publicId) });
    res.status(201).json({ publicId, placementPublicId: placement.publicId, termName: term.name });
  });

  return router;
}

// ── Doanh nghiệp ─────────────────────────────────────────────────────────────
export function internshipRequestEmployerRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 60, key: (_req, res) => `ereq:${userOf(res).id}` });

  async function owned(user: User, publicId: string, minRole: "VIEWER" | "RECRUITER" = "VIEWER") {
    const [row] = await db.select().from(Q).where(eq(Q.publicId, publicId));
    if (!row) throw new HttpError(404, "Không tìm thấy đề nghị thực tập.");
    return { row, membership: await requireCompanyRole(user, row.companyId, minRole) };
  }

  router.get("/companies/:companyId/internship-intake", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    await requireCompanyRole(userOf(res), companyId);
    const [row] = await db.select({ open: C.internshipOpen, majors: C.internshipMajors, note: C.internshipNote }).from(C).where(eq(C.id, companyId));
    res.json(row);
  });
  router.put("/companies/:companyId/internship-intake", writeLimit, async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    await requireCompanyRole(userOf(res), companyId, "RECRUITER");
    const body = parse(z.object({ open: z.boolean(), majors: z.array(text(80).pipe(z.string().min(2))).max(20), note: text(600).nullable() }), req.body);
    await db.update(C).set({ internshipOpen: body.open, internshipMajors: [...new Set(body.majors)], internshipNote: body.note || null }).where(eq(C.id, companyId));
    res.json(body);
  });

  router.get("/companies/:companyId/internship-requests", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    await requireCompanyRole(userOf(res), companyId);
    const { view, page } = parse(z.object({ view: z.enum(["open", "invited", "accepted", "closed"]).default("open"), page: z.coerce.number().int().min(1).max(500).default(1) }), req.query);
    const statuses = { open: ["sent", "discussing"], invited: ["invited"], accepted: ["accepted"], closed: ["declined", "withdrawn"] }[view];
    const unread = sql<number>`(select count(*)::int from internship_request_messages m where m.request_id = ${Q.id} and m.sender = 'student' and m.created_at > coalesce(${Q.companyReadAt}, '-infinity'::timestamptz))`;
    const [items, counts] = await Promise.all([
      db.select({ ...listColumns, fullName: usersTable.fullName, avatarUrl: usersTable.avatarUrl, lastMessage, unread }).from(Q).innerJoin(C, eq(C.id, Q.companyId)).leftJoin(P, eq(P.id, Q.placementId))
        .innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, Q.profileId)).innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
        .where(and(eq(Q.companyId, companyId), inArray(Q.status, statuses))).orderBy(view === "open" ? asc(Q.createdAt) : desc(Q.updatedAt)).limit(50).offset((page - 1) * 50),
      db.select({ status: Q.status, n: sql<number>`count(*)::int`, unseen: sql<number>`count(*) filter (where ${Q.companyViewedAt} is null)::int` }).from(Q).where(eq(Q.companyId, companyId)).groupBy(Q.status),
    ]);
    const sum = (...keys: string[]) => counts.filter((c) => keys.includes(c.status)).reduce((n, c) => n + c.n, 0);
    res.json({ items, page, pageSize: 50, counts: { open: sum("sent", "discussing"), invited: sum("invited"), accepted: sum("accepted"), closed: sum("declined", "withdrawn"), unseen: counts.find((c) => c.status === "sent")?.unseen ?? 0 } });
  });

  router.get("/internship-requests/:publicId", async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const { row } = await owned(user, publicId);
    const [[item], messages] = await Promise.all([
      db.select({
        ...listColumns, introduction: Q.introduction, resumeSnapshot: Q.resumeSnapshot, shareGpa: Q.shareGpa,
        fullName: usersTable.fullName,
        // An invited student has not agreed to share contact details with this company; neither has one who turned the invitation down.
        email: sql<string | null>`case when ${contactOpen} then ${usersTable.email} end`, phone: sql<string | null>`case when ${contactOpen} then ${usersTable.phone} end`, avatarUrl: usersTable.avatarUrl,
        academicYearNo: studentsTable.academicYearNo, verifiedBySchool: sql<boolean>`${studentsTable.id} is not null`,
        gpa: sql<string | null>`case when ${Q.shareGpa} then ${studentsTable.gpa} end`, companyAddress: C.address,
      }).from(Q).innerJoin(C, eq(C.id, Q.companyId)).leftJoin(P, eq(P.id, Q.placementId))
        .innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, Q.profileId)).innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
        .leftJoin(studentsTable, eq(studentsTable.id, candidateProfilesTable.studentId)).where(eq(Q.id, row.id)),
      messagesOf(row.id),
    ]);
    const now = new Date();
    await db.update(Q).set({ companyReadAt: now, companyViewedAt: row.companyViewedAt ?? now, updatedAt: row.updatedAt }).where(eq(Q.id, row.id));
    res.json({ ...item, messages });
  });

  router.post("/internship-requests/:publicId/messages", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const { body } = parse(messageBody, req.body);
    const { row, membership } = await owned(user, publicId, "RECRUITER");
    assertAnswered(row.status);
    if (!(LIVE as readonly string[]).includes(row.status)) throw new HttpError(409, "Đề nghị đã kết thúc, không nhắn thêm được.");
    await db.insert(M).values({ requestId: row.id, sender: "company", authorUserId: user.id, body });
    await db.update(Q).set({ companyReadAt: new Date(), companyViewedAt: row.companyViewedAt ?? new Date(), status: sql`case when ${Q.status} = 'sent' then 'discussing' else ${Q.status} end` }).where(eq(Q.id, row.id));
    await notifyProfile(row.profileId, { type: "internship_request_message", title: `${membership.companyName} trả lời đề nghị thực tập`, body: body.slice(0, 160), link: studentLink(publicId) });
    res.status(201).json({ publicId });
  });

  router.post("/internship-requests/:publicId/decision", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const body = parse(decisionBody, req.body);
    const { row, membership } = await owned(user, publicId, "RECRUITER");
    assertAnswered(row.status);
    if (!(LIVE as readonly string[]).includes(row.status)) throw new HttpError(409, "Đề nghị này đã kết thúc.");
    if (await placementIsLive(row.placementId)) throw new HttpError(409, "Sinh viên đã chọn nơi này và gửi trường duyệt; liên hệ nhà trường nếu cần thay đổi.");
    if (body.decision === "accepted") {
      if (body.offer.endDate <= body.offer.startDate) throw new HttpError(400, "Ngày kết thúc phải sau ngày bắt đầu.");
      if (body.offer.workSchedule === "full_time") body.offer.daysPerWeek = null;
    }
    // Only a request that is still live changes, so an answer cannot land on one the student has just withdrawn.
    const [saved] = await db.update(Q).set({
      status: body.decision, decisionNote: body.note || null, decidedBy: user.id, decidedAt: new Date(), companyViewedAt: row.companyViewedAt ?? new Date(),
      offer: body.decision === "accepted" ? body.offer : null,
    }).where(and(eq(Q.id, row.id), inArray(Q.status, [...LIVE]))).returning({ status: Q.status });
    if (!saved) throw new HttpError(409, "Đề nghị này đã kết thúc.");
    const accepted = body.decision === "accepted";
    const title = accepted ? `${membership.companyName} nhận bạn thực tập` : `${membership.companyName} chưa nhận thực tập lần này`;
    await notifyProfile(row.profileId, { type: accepted ? "internship_request_accepted" : "internship_request_declined", title, body: accepted ? "Xem điều kiện và chọn nơi này để gửi trường duyệt." : body.note, link: studentLink(publicId) });
    void mailProfile(row.profileId, title, accepted ? `${membership.companyName} đồng ý nhận bạn vào vị trí ${body.offer.position}. Mở đề nghị để xem điều kiện và chọn nơi này.` : `Lý do: ${body.note}`, studentLink(publicId)).catch(() => undefined);
    res.json({ publicId, status: saved.status });
  });

  return router;
}
