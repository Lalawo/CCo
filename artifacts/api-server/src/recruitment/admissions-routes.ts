/**
 * Tuyển sinh hợp nhất (spec ADS-11..14).
 *
 * - ADS-11: `admission_cycles / methods / quotas` là nguồn chuẩn cho đợt, phương thức, chỉ tiêu; mùa cũ chỉ còn để đọc.
 * - ADS-12: điểm công khai chỉ lấy từ `admission_scores` đã công bố; `admission_quotas.minimum_score` không ra ngoài.
 * - ADS-13: câu hỏi tư vấn là một hàng chờ có bước xử lý, trả lời và người phụ trách; thí sinh đăng nhập thấy trả lời.
 * - ADS-14: sinh viên trường tạo được mời kích hoạt tài khoản; đăng nhập bằng email trường thì hồ sơ tự nối và
 *   học vấn được xác nhận sẵn.
 */
import { and, asc, desc, eq, gte, ilike, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, usersTable, candidateProfilesTable, candidateEducationsTable, notificationsTable, schoolsTable, studentsTable, programsTable,
  admissionCyclesTable, admissionMethodsTable, admissionQuotasTable, admissionScoresTable, admissionSeasonsTable, admissionInquiriesTable,
  ADMISSION_INQUIRY_STAGES, type User,
} from "@workspace/db";
import { HttpError, parse, plainText, rateLimit } from "./http";
import { getOrCreateProfile, userOf, type createAuth } from "./identity";
import { requireSchoolAccess } from "./access";
import { appUrl, escapeHtml, sendMail } from "../services/mailer";

const C = admissionCyclesTable;
const I = admissionInquiriesTable;
const text = (max: number) => z.string().trim().max(max).transform(plainText);
const schoolParam = z.object({ schoolId: z.coerce.number().int().positive() });
const phone = z.string().trim().regex(/^(\+?84|0)[0-9 .-]{8,13}$/, "Số điện thoại không hợp lệ");
/** Cán bộ tuyển sinh làm được việc tuyển sinh của trường mình, không mở thêm phần nào khác. */
export const ADMISSION_ROLES = ["ADMISSION_OFFICER"];
/** Đợt được xem là công khai khi trường đã công bố hoặc đang mở. */
const PUBLIC_CYCLE = or(isNotNull(C.publishedAt), inArray(C.status, ["open", "published", "active"]));

export const INQUIRY_STAGE_LABEL: Record<(typeof ADMISSION_INQUIRY_STAGES)[number], string> = {
  new: "Mới", contacted: "Đã liên hệ", appointment: "Hẹn tư vấn", applied: "Đã nộp hồ sơ", admitted: "Trúng tuyển", enrolled: "Nhập học", dropped: "Không tiếp tục",
};

// ── ADS-14: nối tài khoản với bản ghi sinh viên ──────────────────────────────
/**
 * Gọi mỗi lần người dùng mở ứng dụng (GET /v2/me). Nếu email tài khoản trùng email sinh viên trường đã khai và bản ghi
 * chưa nối với ai, hồ sơ được nối, tài khoản thành loại sinh viên và học vấn được trường xác nhận sẵn.
 */
export async function activateStudentByEmail(user: User): Promise<boolean> {
  const email = user.email.trim().toLowerCase();
  if (!email) return false;
  const [student] = await db.select({ id: studentsTable.id, schoolId: studentsTable.schoolId, major: studentsTable.major, graduationYear: studentsTable.graduationYear, schoolName: schoolsTable.name })
    .from(studentsTable).innerJoin(schoolsTable, eq(schoolsTable.id, studentsTable.schoolId))
    .where(and(sql`lower(${studentsTable.email}) = ${email}`, isNull(studentsTable.activatedUserId)));
  if (!student) return false;
  const profile = await getOrCreateProfile(user);
  const [taken] = await db.select({ id: candidateProfilesTable.id }).from(candidateProfilesTable).where(eq(candidateProfilesTable.studentId, student.id));
  if (taken && taken.id !== profile.id) return false;
  await db.transaction(async (tx) => {
    await tx.update(studentsTable).set({ activatedUserId: user.id }).where(and(eq(studentsTable.id, student.id), isNull(studentsTable.activatedUserId)));
    if (!profile.studentId) await tx.update(candidateProfilesTable).set({ studentId: student.id }).where(eq(candidateProfilesTable.id, profile.id));
    if (!user.accountType) await tx.update(usersTable).set({ accountType: "student" }).where(eq(usersTable.id, user.id));
    const verified = { verifiedBySchool: true, verificationStatus: "verified", verifiedAt: new Date(), verificationNote: "Trường cung cấp khi tạo sinh viên." };
    const [education] = await tx.select({ id: candidateEducationsTable.id }).from(candidateEducationsTable)
      .where(and(eq(candidateEducationsTable.profileId, profile.id), eq(candidateEducationsTable.schoolId, student.schoolId)));
    if (education) await tx.update(candidateEducationsTable).set(verified).where(eq(candidateEducationsTable.id, education.id));
    else await tx.insert(candidateEducationsTable).values({ profileId: profile.id, schoolId: student.schoolId, schoolName: student.schoolName, major: student.major, endYear: student.graduationYear ?? null, degree: "Đại học", ...verified });
    await tx.insert(notificationsTable).values({ userId: user.id, type: "student_activated", title: `Tài khoản đã nối với hồ sơ sinh viên ${student.schoolName}`, body: "Học vấn của bạn đã được trường xác nhận.", link: "/student/profile" });
  });
  return true;
}

// ── Dữ liệu công khai ────────────────────────────────────────────────────────
async function publicCycles(schoolId: number) {
  const cycles = await db.select({ id: C.id, admissionYear: C.admissionYear, cycleName: C.cycleName, status: C.status, sourceUrl: C.sourceUrl, sourceDate: C.sourceDate, verificationStatus: C.verificationStatus, publishedAt: C.publishedAt,
    startDate: C.startDate, endDate: C.endDate, applyUrl: C.applyUrl, details: C.details, updatedAt: C.updatedAt })
    .from(C).where(and(eq(C.schoolId, schoolId), PUBLIC_CYCLE)).orderBy(desc(C.admissionYear), desc(C.publishedAt), asc(C.cycleName));
  if (!cycles.length) return [];
  const ids = cycles.map((c) => c.id);
  const [methods, quotas] = await Promise.all([
    db.select({ id: admissionMethodsTable.id, cycleId: admissionMethodsTable.admissionCycleId, code: admissionMethodsTable.methodCode, name: admissionMethodsTable.methodName, description: admissionMethodsTable.description,
      startDate: admissionMethodsTable.startDate, endDate: admissionMethodsTable.endDate, details: admissionMethodsTable.details })
      .from(admissionMethodsTable).where(inArray(admissionMethodsTable.admissionCycleId, ids)).orderBy(asc(admissionMethodsTable.sortOrder), asc(admissionMethodsTable.methodCode)),
    // ADS-12: minimum_score is internal; only the published admission_scores are public.
    db.select({
      cycleId: admissionQuotasTable.admissionCycleId, methodId: admissionQuotasTable.methodId, programId: programsTable.id, programCode: programsTable.programCode, programName: programsTable.programName,
      combinationCode: admissionQuotasTable.combinationCode, combinations: admissionQuotasTable.combinations, quota: admissionQuotasTable.quota, tuitionAmount: admissionQuotasTable.tuitionAmount, tuitionPeriod: admissionQuotasTable.tuitionPeriod,
      scholarshipDetails: admissionQuotasTable.scholarshipDetails,
    }).from(admissionQuotasTable).innerJoin(programsTable, eq(programsTable.id, admissionQuotasTable.programId))
      .where(and(inArray(admissionQuotasTable.admissionCycleId, ids), sql`${admissionQuotasTable.reviewStatus} <> 'rejected'`)).orderBy(asc(programsTable.programName)),
  ]);
  return cycles.map((c) => ({
    ...c,
    methods: methods.filter((m) => m.cycleId === c.id).map(({ cycleId: _c, ...m }) => m),
    quotas: quotas.filter((q) => q.cycleId === c.id).map(({ cycleId: _c, tuitionAmount, ...q }) => ({ ...q, tuitionAmount: tuitionAmount == null ? null : Number(tuitionAmount) })),
    totalQuota: quotas.filter((q) => q.cycleId === c.id).reduce((a, q) => a + (q.quota ?? 0), 0),
  }));
}

async function publishedScores(schoolId: number, years = 3) {
  const [latest] = await db.select({ y: sql<number | null>`max(${admissionScoresTable.admissionYear})` }).from(admissionScoresTable)
    .where(and(eq(admissionScoresTable.schoolId, schoolId), eq(admissionScoresTable.status, "PUBLISHED")));
  if (!latest?.y) return [];
  const rows = await db.select({
    admissionYear: admissionScoresTable.admissionYear, scoreType: admissionScoresTable.scoreType, methodCode: admissionScoresTable.methodCode, methodLabel: admissionScoresTable.methodLabel,
    combinationCode: admissionScoresTable.combinationCode, score: admissionScoresTable.score, scaleMaximum: admissionScoresTable.scaleMaximum, programId: programsTable.id, programName: programsTable.programName,
    sourceUrl: admissionScoresTable.sourceUrl, sourceTitle: admissionScoresTable.sourceTitle,
  }).from(admissionScoresTable).innerJoin(programsTable, eq(programsTable.id, admissionScoresTable.programId))
    .where(and(eq(admissionScoresTable.schoolId, schoolId), eq(admissionScoresTable.status, "PUBLISHED"), gte(admissionScoresTable.admissionYear, latest.y - years + 1)))
    .orderBy(desc(admissionScoresTable.admissionYear), asc(programsTable.programName)).limit(600);
  return rows.map((r) => ({ ...r, score: r.score == null ? null : Number(r.score), scaleMaximum: Number(r.scaleMaximum) }));
}

const inquiryBody = z.object({
  name: text(120).pipe(z.string().min(2, "Nhập họ tên")),
  phone,
  email: z.email("Email không hợp lệ").max(200).nullable().optional(),
  askerRole: z.enum(["student", "parent", "other"]),
  graduationYear: z.number().int().min(2000).max(2100).nullable().optional(),
  programIds: z.array(z.uuid()).max(3).default([]),
  methodCode: text(40).nullable().optional(),
  question: text(1000).pipe(z.string().min(10, "Câu hỏi tối thiểu 10 ký tự")),
  consent: z.literal(true, { error: "Cần đồng ý để trường liên hệ tư vấn" }),
  source: z.enum(["school_page", "program_page", "compare", "scores", "other"]).default("school_page"),
});

export function admissionsPublicRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  const inquiryLimit = rateLimit({ windowMs: 60 * 60_000, max: 10, key: (req) => `inq:${req.ip}` });

  /** Có dữ liệu thật để trang công khai bỏ chế độ minh họa mặc định không. */
  router.get("/admissions/availability", async (_req, res) => {
    const [row] = await db.select({
      cycles: sql<number>`(select count(*)::int from admission_cycles c where c.published_at is not null or c.status in ('open', 'published', 'active'))`,
      seasons: sql<number>`(select count(*)::int from admission_seasons where status = 'active')`,
      scores: sql<number>`(select count(*)::int from admission_scores where status = 'PUBLISHED')`,
      schools: sql<number>`(select count(*)::int from schools)`,
    }).from(sql`(select 1) as one`);
    const total = (row?.cycles ?? 0) + (row?.seasons ?? 0) + (row?.scores ?? 0);
    res.set("Cache-Control", "public, max-age=300").json({ hasPublishedData: total > 0, ...row });
  });

  /** Danh sách trường đang công bố tuyển sinh: mỗi trường lấy đợt mới nhất. Số liệu tính từ bảng chỉ tiêu, không nhập tay. */
  router.get("/admissions/schools", async (_req, res) => {
    const { rows } = await db.execute(sql`
      select distinct on (c.school_id) c.school_id as "schoolId", s.name as "schoolName", s.logo as "schoolLogo", s.province, c.cycle_name as "cycleName", c.admission_year as "admissionYear",
        c.start_date as "startDate", c.end_date as "endDate", c.details->'highlights' as highlights, q.quota::int as quota, q.programs::int as programs, q.names as "programNames",
        q.tuition_min::float as "tuitionMin", q.tuition_max::float as "tuitionMax", q.tuition_period as "tuitionPeriod",
        coalesce((select json_agg(json_build_object('code', m.method_code, 'name', m.method_name) order by m.sort_order, m.method_code) from admission_methods m where m.admission_cycle_id = c.id), '[]') as methods
      from admission_cycles c join schools s on s.id = c.school_id
      left join lateral (
        select coalesce(sum(aq.quota), 0) as quota, count(distinct aq.program_id) as programs, array_agg(distinct p.program_name) as names,
          min(aq.tuition_amount) as tuition_min, max(aq.tuition_amount) as tuition_max, case when count(distinct aq.tuition_period) = 1 then min(aq.tuition_period) end as tuition_period
        from admission_quotas aq join programs p on p.id = aq.program_id where aq.admission_cycle_id = c.id and aq.review_status <> 'rejected') q on true
      where c.published_at is not null or c.status in ('open', 'published', 'active')
      order by c.school_id, c.admission_year desc, c.published_at desc nulls last`);
    res.set("Cache-Control", "public, max-age=60").json(rows);
  });

  router.get("/admissions/schools/:schoolId", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    const [school] = await db.select({ id: schoolsTable.id, name: schoolsTable.name, logo: schoolsTable.logo, province: schoolsTable.province, website: schoolsTable.website, contactName: schoolsTable.contactName, contactPhone: schoolsTable.contactPhone })
      .from(schoolsTable).where(eq(schoolsTable.id, schoolId));
    if (!school) throw new HttpError(404, "Không tìm thấy trường.");
    const [cycles, scores, programs] = await Promise.all([
      publicCycles(schoolId), publishedScores(schoolId),
      db.select({ id: programsTable.id, code: programsTable.programCode, name: programsTable.programName }).from(programsTable)
        .where(and(eq(programsTable.schoolId, schoolId), eq(programsTable.status, "active"), gte(programsTable.hierarchyLevel, 4))).orderBy(asc(programsTable.programName)).limit(300),
    ]);
    res.json({ school, cycles, scores, programs });
  });

  /** F-TS1: hỏi tư vấn. Người đã đăng nhập thấy trả lời ở "Tư vấn của tôi". */
  router.post("/admissions/schools/:schoolId/inquiries", inquiryLimit, async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    const body = parse(inquiryBody, req.body);
    const user = await auth.currentUser(req, res).catch(() => null);
    const [school] = await db.select({ id: schoolsTable.id }).from(schoolsTable).where(eq(schoolsTable.id, schoolId));
    if (!school) throw new HttpError(404, "Không tìm thấy trường.");
    if (body.programIds.length) {
      const owned = await db.select({ id: programsTable.id }).from(programsTable).where(and(eq(programsTable.schoolId, schoolId), inArray(programsTable.id, body.programIds)));
      if (owned.length !== new Set(body.programIds).size) throw new HttpError(400, "Ngành quan tâm không thuộc trường này.");
    }
    const [[cycle], [season], programNames] = await Promise.all([
      db.select({ id: C.id }).from(C).where(and(eq(C.schoolId, schoolId), PUBLIC_CYCLE)).orderBy(desc(C.admissionYear)).limit(1),
      db.select({ id: admissionSeasonsTable.id }).from(admissionSeasonsTable).where(and(eq(admissionSeasonsTable.schoolId, schoolId), eq(admissionSeasonsTable.status, "active"))).limit(1),
      body.programIds.length ? db.select({ name: programsTable.programName }).from(programsTable).where(inArray(programsTable.id, body.programIds)) : Promise.resolve([]),
    ]);
    const [created] = await db.insert(I).values({
      schoolId, seasonId: season?.id ?? null, admissionCycleId: cycle?.id ?? null, name: body.name, phone: body.phone, email: body.email ?? user?.email ?? null,
      interest: programNames.map((p) => p.name).join(", ") || null, note: body.question, question: body.question, programIds: body.programIds, methodCode: body.methodCode ?? null,
      userId: user?.id ?? null, askerRole: body.askerRole, graduationYear: body.graduationYear ?? null, source: body.source, consentAt: new Date(),
    }).returning({ publicId: I.publicId, stage: I.stage });
    await db.execute(sql`
      insert into ${notificationsTable} (user_id, type, title, body, link)
      select distinct u.id, 'admission_inquiry', ${`Câu hỏi tư vấn mới từ ${body.name}`}, ${body.question.slice(0, 140)}, '/school-admin/admission-inquiries'
      from school_memberships m join users u on u.auth_provider_id = m.user_id
      where m.school_id = ${schoolId} and m.role in ('SCHOOL_ADMIN', 'ADMISSION_OFFICER')`);
    res.status(201).json({ ...created, signedIn: !!user });
  });

  router.get("/me/admission-inquiries", auth.requireUser, async (_req, res) => {
    const user = userOf(res);
    const rows = await db.select({
      publicId: I.publicId, schoolId: I.schoolId, schoolName: schoolsTable.name, question: I.question, note: I.note, interest: I.interest, stage: I.stage,
      reply: I.reply, repliedAt: I.repliedAt, createdAt: I.createdAt,
    }).from(I).innerJoin(schoolsTable, eq(schoolsTable.id, I.schoolId)).where(eq(I.userId, user.id)).orderBy(desc(I.createdAt)).limit(100);
    res.json(rows.map(({ note, question, ...r }) => ({ ...r, question: question ?? note })));
  });

  return router;
}

// ═════════════════════════════════════════════════════════════════════════════
// Nhà trường
// ═════════════════════════════════════════════════════════════════════════════
const inquiryUpdate = z.object({
  stage: z.enum(ADMISSION_INQUIRY_STAGES).optional(),
  assignedTo: text(120).nullable().optional(),
  nextActionAt: z.iso.date().nullable().optional(),
  reply: text(3000).pipe(z.string().min(5, "Trả lời tối thiểu 5 ký tự")).optional(),
});

export function admissionsSchoolRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);

  /** ADS-11: đợt chuẩn kèm số liệu tính từ dữ liệu (không nhập tay) và mùa cũ đã nối. */
  router.get("/:schoolId/admission-cycles", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId, ADMISSION_ROLES);
    const cycles = await db.select({
      id: C.id, admissionYear: C.admissionYear, cycleName: C.cycleName, status: C.status, publishedAt: C.publishedAt, verificationStatus: C.verificationStatus, sourceUrl: C.sourceUrl,
      methods: sql<number>`(select count(*)::int from admission_methods m where m.admission_cycle_id = admission_cycles.id)`,
      quotaRows: sql<number>`(select count(*)::int from admission_quotas q where q.admission_cycle_id = admission_cycles.id)`,
      quota: sql<number>`(select coalesce(sum(q.quota), 0)::int from admission_quotas q where q.admission_cycle_id = admission_cycles.id)`,
      applied: sql<number>`(select count(*)::int from admission_applications a where a.admission_cycle_id = admission_cycles.id and a.status <> 'draft')`,
      admitted: sql<number>`(select count(distinct a.id)::int from admission_applications a join application_choices ch on ch.application_id = a.id join admission_results r on r.application_choice_id = ch.id where a.admission_cycle_id = admission_cycles.id and lower(r.result) = 'admitted')`,
      enrolled: sql<number>`(select count(*)::int from enrollments e join admission_results r on r.id = e.admission_result_id join application_choices ch on ch.id = r.application_choice_id join admission_applications a on a.id = ch.application_id where a.admission_cycle_id = admission_cycles.id and e.enrollment_status = 'enrolled')`,
      inquiries: sql<number>`(select count(*)::int from admission_inquiries i where i.admission_cycle_id = admission_cycles.id)`,
      publishedScores: sql<number>`(select count(*)::int from admission_scores s where s.admission_cycle_id = admission_cycles.id and s.status = 'PUBLISHED')`,
    }).from(C).where(eq(C.schoolId, schoolId)).orderBy(desc(C.admissionYear), asc(C.cycleName));
    const seasons = await db.select({ id: admissionSeasonsTable.id, name: admissionSeasonsTable.name, status: admissionSeasonsTable.status, startDate: admissionSeasonsTable.startDate, endDate: admissionSeasonsTable.endDate, quota: admissionSeasonsTable.quota, admissionCycleId: admissionSeasonsTable.admissionCycleId })
      .from(admissionSeasonsTable).where(eq(admissionSeasonsTable.schoolId, schoolId)).orderBy(desc(admissionSeasonsTable.startDate));
    res.json({ cycles, legacySeasons: seasons });
  });

  /** Nối mùa cũ về đợt chuẩn (một lần), để số liệu và câu hỏi tư vấn cũ đi theo đợt chuẩn. */
  router.post("/:schoolId/admission-seasons/:seasonId/link", async (req, res) => {
    const { schoolId, seasonId } = parse(schoolParam.extend({ seasonId: z.coerce.number().int().positive() }), req.params);
    await requireSchoolAccess(userOf(res), schoolId, ADMISSION_ROLES);
    const { cycleId } = parse(z.object({ cycleId: z.uuid() }), req.body);
    const [cycle] = await db.select({ id: C.id }).from(C).where(and(eq(C.id, cycleId), eq(C.schoolId, schoolId)));
    if (!cycle) throw new HttpError(404, "Không tìm thấy đợt tuyển sinh của trường.");
    const [season] = await db.update(admissionSeasonsTable).set({ admissionCycleId: cycleId }).where(and(eq(admissionSeasonsTable.id, seasonId), eq(admissionSeasonsTable.schoolId, schoolId))).returning({ id: admissionSeasonsTable.id });
    if (!season) throw new HttpError(404, "Không tìm thấy mùa tuyển sinh.");
    const moved = await db.update(I).set({ admissionCycleId: cycleId }).where(and(eq(I.seasonId, seasonId), isNull(I.admissionCycleId))).returning({ id: I.id });
    res.json({ linked: true, inquiriesMoved: moved.length });
  });

  /** ADS-13: hàng chờ tư vấn. */
  router.get("/:schoolId/admission-inquiries", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId, ADMISSION_ROLES);
    const q = parse(z.object({ stage: z.enum(ADMISSION_INQUIRY_STAGES).optional(), q: z.string().trim().max(100).optional(), page: z.coerce.number().int().min(1).max(500).default(1) }), req.query);
    const where = and(eq(I.schoolId, schoolId), q.stage ? eq(I.stage, q.stage) : undefined,
      q.q ? or(ilike(I.name, `%${q.q}%`), ilike(I.phone, `%${q.q}%`), ilike(I.email, `%${q.q}%`)) : undefined);
    const [items, counts] = await Promise.all([
      db.select({
        publicId: I.publicId, name: I.name, phone: I.phone, email: I.email, askerRole: I.askerRole, graduationYear: I.graduationYear, interest: I.interest, methodCode: I.methodCode,
        question: sql<string | null>`coalesce(${I.question}, ${I.note})`, source: I.source, stage: I.stage, assignedTo: I.assignedTo, nextActionAt: I.nextActionAt,
        reply: I.reply, repliedAt: I.repliedAt, createdAt: I.createdAt, hasAccount: sql<boolean>`${I.userId} is not null`, cycleName: C.cycleName,
      }).from(I).leftJoin(C, eq(C.id, I.admissionCycleId)).where(where)
        .orderBy(sql`case ${I.stage} when 'new' then 0 else 1 end`, sql`${I.nextActionAt} asc nulls last`, desc(I.createdAt)).limit(50).offset((q.page - 1) * 50),
      db.select({ stage: I.stage, n: sql<number>`count(*)::int` }).from(I).where(eq(I.schoolId, schoolId)).groupBy(I.stage),
    ]);
    res.json({ items, counts: Object.fromEntries(counts.map((c) => [c.stage, c.n])), page: q.page, pageSize: 50 });
  });

  router.patch("/:schoolId/admission-inquiries/:publicId", async (req, res) => {
    const user = userOf(res);
    const { schoolId, publicId } = parse(schoolParam.extend({ publicId: z.uuid() }), req.params);
    const school = await requireSchoolAccess(user, schoolId, ADMISSION_ROLES);
    const body = parse(inquiryUpdate, req.body);
    const [current] = await db.select().from(I).where(and(eq(I.publicId, publicId), eq(I.schoolId, schoolId)));
    if (!current) throw new HttpError(404, "Không tìm thấy câu hỏi tư vấn.");
    const replying = body.reply !== undefined;
    const stage = body.stage ?? (replying && current.stage === "new" ? "contacted" : current.stage);
    await db.update(I).set({
      stage, status: stage === "new" ? "new" : "handled",
      ...(body.assignedTo !== undefined ? { assignedTo: body.assignedTo } : {}),
      ...(body.nextActionAt !== undefined ? { nextActionAt: body.nextActionAt } : {}),
      ...(replying ? { reply: body.reply, repliedAt: new Date(), repliedBy: user.id } : {}),
      updatedAt: new Date(),
    }).where(eq(I.id, current.id));
    let emailDelivery: string | null = null;
    if (replying) {
      if (current.userId) {
        await db.insert(notificationsTable).values({ userId: current.userId, type: "admission_inquiry_replied", title: `${school.schoolName} đã trả lời câu hỏi tư vấn`, body: body.reply!.slice(0, 140), link: "/candidate/admission-inquiries" });
      }
      if (current.email) {
        emailDelivery = await sendMail({
          to: current.email, subject: `[CareerConnect] ${school.schoolName} trả lời câu hỏi tư vấn tuyển sinh`,
          text: `Chào ${current.name},\n\nCâu hỏi: ${current.question ?? current.note ?? ""}\n\nTrả lời của ${school.schoolName}:\n${body.reply}\n\nCareerConnect.vn`,
          html: `<p>Chào ${escapeHtml(current.name)},</p><p><em>${escapeHtml(current.question ?? current.note ?? "")}</em></p><p><strong>${escapeHtml(school.schoolName)}</strong> trả lời:</p><p>${escapeHtml(body.reply!).replace(/\n/g, "<br>")}</p><p>CareerConnect.vn</p>`,
        });
      }
    }
    res.json({ publicId, stage, emailDelivery });
  });

  /** ADS-14: sinh viên của trường và trạng thái kích hoạt tài khoản. */
  router.get("/:schoolId/student-accounts", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const q = parse(z.object({ status: z.enum(["all", "not_invited", "invited", "activated"]).default("all"), q: z.string().trim().max(100).optional(), page: z.coerce.number().int().min(1).max(500).default(1) }), req.query);
    const state = { all: undefined, not_invited: and(isNull(studentsTable.activatedUserId), isNull(studentsTable.inviteSentAt)), invited: and(isNull(studentsTable.activatedUserId), isNotNull(studentsTable.inviteSentAt)), activated: isNotNull(studentsTable.activatedUserId) }[q.status];
    const where = and(eq(studentsTable.schoolId, schoolId), state, q.q ? or(ilike(studentsTable.fullName, `%${q.q}%`), ilike(studentsTable.studentCode, `%${q.q}%`), ilike(studentsTable.email, `%${q.q}%`)) : undefined);
    const [items, [counts]] = await Promise.all([
      db.select({ id: studentsTable.id, studentCode: studentsTable.studentCode, fullName: studentsTable.fullName, email: studentsTable.email, major: studentsTable.major, inviteSentAt: studentsTable.inviteSentAt, activated: sql<boolean>`${studentsTable.activatedUserId} is not null` })
        .from(studentsTable).where(where).orderBy(asc(studentsTable.studentCode)).limit(100).offset((q.page - 1) * 100),
      db.select({
        total: sql<number>`count(*)::int`,
        activated: sql<number>`count(*) filter (where ${studentsTable.activatedUserId} is not null)::int`,
        invited: sql<number>`count(*) filter (where ${studentsTable.activatedUserId} is null and ${studentsTable.inviteSentAt} is not null)::int`,
      }).from(studentsTable).where(eq(studentsTable.schoolId, schoolId)),
    ]);
    res.json({ items, counts: { ...counts, notInvited: (counts?.total ?? 0) - (counts?.activated ?? 0) - (counts?.invited ?? 0) }, page: q.page, pageSize: 100 });
  });

  /** Gửi lời mời kích hoạt tới email sinh viên trường đã khai. Mời lại sau ít nhất 3 ngày. */
  router.post("/:schoolId/student-accounts/invite", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    const school = await requireSchoolAccess(userOf(res), schoolId);
    const body = parse(z.object({ studentIds: z.array(z.number().int().positive()).min(1).max(500).optional(), allNotInvited: z.boolean().optional() }).refine((b) => b.studentIds?.length || b.allNotInvited, "Chọn sinh viên cần mời"), req.body);
    const targets = await db.select({ id: studentsTable.id, fullName: studentsTable.fullName, email: studentsTable.email, studentCode: studentsTable.studentCode, inviteSentAt: studentsTable.inviteSentAt })
      .from(studentsTable).where(and(eq(studentsTable.schoolId, schoolId), isNull(studentsTable.activatedUserId),
        body.studentIds?.length ? inArray(studentsTable.id, body.studentIds) : isNull(studentsTable.inviteSentAt))).limit(500);
    const recent = Date.now() - 3 * 86_400_000;
    const due = targets.filter((t) => !t.inviteSentAt || t.inviteSentAt.getTime() < recent);
    const signUp = appUrl("/sign-up");
    const delivery: Record<string, number> = { sent: 0, not_configured: 0, failed: 0 };
    for (const t of due) {
      const result = await sendMail({
        to: t.email, subject: `[CareerConnect] ${school.schoolName} mời bạn kích hoạt tài khoản sinh viên`,
        text: `Chào ${t.fullName},\n\n${school.schoolName} đã tạo hồ sơ sinh viên cho bạn (MSSV ${t.studentCode}). Đăng ký CareerConnect bằng đúng email này để hồ sơ tự nối và học vấn được trường xác nhận sẵn:\n${signUp}\n\nSau đó bạn đăng ký thực tập, ứng tuyển việc làm với hồ sơ đã xác nhận.\n\nCareerConnect.vn`,
        html: `<p>Chào ${escapeHtml(t.fullName)},</p><p>${escapeHtml(school.schoolName)} đã tạo hồ sơ sinh viên cho bạn (MSSV ${escapeHtml(t.studentCode)}).</p><p><a href="${escapeHtml(signUp)}">Đăng ký bằng đúng email này</a> để hồ sơ tự nối và học vấn được trường xác nhận sẵn.</p><p>CareerConnect.vn</p>`,
      });
      delivery[result] = (delivery[result] ?? 0) + 1;
    }
    if (due.length) await db.update(studentsTable).set({ inviteSentAt: new Date() }).where(inArray(studentsTable.id, due.map((t) => t.id)));
    res.json({ invited: due.length, skippedRecent: targets.length - due.length, delivery });
  });

  return router;
}

/** Tạo sinh viên từ nhập học thì gửi lời mời ngay (dùng ở routes/education-flow.ts). */
export async function inviteNewStudent(studentId: number): Promise<void> {
  const [s] = await db.select({ id: studentsTable.id, fullName: studentsTable.fullName, email: studentsTable.email, studentCode: studentsTable.studentCode, schoolName: schoolsTable.name })
    .from(studentsTable).innerJoin(schoolsTable, eq(schoolsTable.id, studentsTable.schoolId)).where(and(eq(studentsTable.id, studentId), isNull(studentsTable.inviteSentAt), isNull(studentsTable.activatedUserId)));
  if (!s) return;
  const signUp = appUrl("/sign-up");
  await sendMail({
    to: s.email, subject: `[CareerConnect] ${s.schoolName} mời bạn kích hoạt tài khoản sinh viên`,
    text: `Chào ${s.fullName},\n\nChúc mừng bạn nhập học ${s.schoolName} (MSSV ${s.studentCode}). Đăng ký CareerConnect bằng đúng email này để hồ sơ tự nối và học vấn được trường xác nhận sẵn:\n${signUp}\n\nCareerConnect.vn`,
    html: `<p>Chào ${escapeHtml(s.fullName)},</p><p>Chúc mừng bạn nhập học ${escapeHtml(s.schoolName)} (MSSV ${escapeHtml(s.studentCode)}).</p><p><a href="${escapeHtml(signUp)}">Đăng ký bằng đúng email này</a> để hồ sơ tự nối và học vấn được trường xác nhận sẵn.</p><p>CareerConnect.vn</p>`,
  });
  await db.update(studentsTable).set({ inviteSentAt: new Date() }).where(eq(studentsTable.id, s.id));
}
