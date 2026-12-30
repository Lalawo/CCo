import { and, desc, eq, inArray, isNull, ne, sql, type SQL } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, usersTable, companiesTable, companyMembershipsTable, jobPostingsTable, jobPostingSkillsTable, skillsTable,
  jobApplicationsTable, applicationEventsTable, interviewsTable, candidateProfilesTable, candidateSkillsTable,
  candidateExperiencesTable, candidateEducationsTable, profileViewsTable, provincesTable, jobIndustriesTable,
  companyDepartmentsTable, companyMembershipDepartmentsTable, APPLICATION_STAGES, APPLICATION_STATUSES, BENEFIT_CODES, COMPANY_ROLES, EMPLOYMENT_TYPES, INTERNSHIP_TRACKS, JOB_KINDS, JOB_LEVELS, WORK_MODES,
} from "@workspace/db";
import { satisfactionOf, saveSatisfaction } from "./analytics-customers";
import { recordSearch } from "./analytics-recording";
import { HttpError, idParam, parse, plainText, rateLimit, slugify, uuidParam } from "./http";
import { imageAddress } from "./image-routes";
import { requireCompanyRole, userOf, type createAuth } from "./identity";
import { notify } from "./me-routes";
import { applicantMatches, notifyFollowers, requirePostingAccess } from "./access";
import { vietnamToday } from "./analytics-kpi";
import { insertPostingSkills } from "./skills";
import { recommendProfiles } from "./match-data";
import { enqueueMatch } from "./match-push";
import { invitationStatuses } from "./job-invitation-routes";
import { internshipContextForApplication, onInternshipHired } from "./internship-routes";

const p = jobPostingsTable;
const a = jobApplicationsTable;
const text = (max: number) => z.string().trim().max(max).transform(plainText);
/** A posting without a deadline goes stale in the feed, so publishing gives it one. */
export const DEFAULT_POSTING_DAYS = 60;
const MAX_NEW_POSTINGS_PER_DAY = 50;
const companyParam = z.object({ companyId: z.coerce.number().int().positive() });

export const INTERNSHIP_ACCEPTED_TYPES = ["course", "graduation", "employment"] as const;

export const postingBody = z.object({
  kind: z.enum(JOB_KINDS).default("job"),
  internshipTrack: z.enum(INTERNSHIP_TRACKS).nullable().optional(),
  title: text(200).pipe(z.string().min(5, "Tiêu đề tối thiểu 5 ký tự")),
  industryId: z.number().int().positive().nullable().optional(),
  jobFunctionId: z.number().int().positive().nullable().optional(),
  provinceId: z.number().int().positive().nullable().optional(),
  address: text(300).nullable().optional(),
  /** Phòng ban, created on first use; reports can be filtered by it. Companies only. */
  department: text(80).nullable().optional(),
  level: z.enum(JOB_LEVELS).nullable().optional(),
  employmentType: z.enum(EMPLOYMENT_TYPES).default("full_time"),
  workMode: z.enum(WORK_MODES).default("onsite"),
  headcount: z.number().int().min(1).max(10000).nullable().optional(),
  salaryMin: z.number().int().min(0).max(2_000_000_000).nullable().optional(),
  salaryMax: z.number().int().min(0).max(2_000_000_000).nullable().optional(),
  salaryNegotiable: z.boolean().default(false),
  minYearsExperience: z.number().int().min(0).max(50).nullable().optional(),
  durationWeeks: z.number().int().min(1).max(104).nullable().optional(),
  description: text(20000).pipe(z.string().min(30, "Mô tả tối thiểu 30 ký tự")),
  requirements: text(20000).pipe(z.string().min(10, "Yêu cầu tối thiểu 10 ký tự")),
  benefits: text(10000).nullable().optional(),
  benefitCodes: z.array(z.enum(BENEFIT_CODES)).max(15).default([]).transform((v) => [...new Set(v)]),
  expiresAt: z.iso.datetime().nullable().optional(),
  skills: z.array(z.union([z.number().int().positive(), text(40).pipe(z.string().min(1))])).max(15).default([]),
  /** Nice-to-have skills; matching weighs them less than `skills`, which are required. */
  preferredSkills: z.array(z.union([z.number().int().positive(), text(40).pipe(z.string().min(1))])).max(15).default([]),
  // Internship details (INT-11). Required to publish an internship, optional while drafting.
  internshipStartDate: z.iso.date().nullable().optional(),
  internshipEndDate: z.iso.date().nullable().optional(),
  startFlexible: z.boolean().default(false),
  minWeeks: z.number().int().min(1).max(52).nullable().optional(),
  workSchedule: z.enum(["full_time", "part_time"]).nullable().optional(),
  daysPerWeek: z.number().int().min(1).max(7).nullable().optional(),
  acceptedMajors: z.array(text(80).pipe(z.string().min(2))).max(20).default([]),
  acceptedStudyYears: z.array(z.number().int().min(1).max(6)).max(6).default([]),
  acceptedInternshipTypes: z.array(z.enum(INTERNSHIP_ACCEPTED_TYPES)).max(3).default([]),
  mentor: z.object({
    name: text(120).pipe(z.string().min(2, "Nhập tên người hướng dẫn")), title: text(120).nullable().optional(),
    email: z.email("Email người hướng dẫn không hợp lệ").max(200), phone: z.string().trim().max(20).nullable().optional(),
  }).nullable().optional(),
  signsSchoolForms: z.boolean().nullable().optional(),
  usesSchoolEvaluation: z.boolean().nullable().optional(),
  supportsThesis: z.enum(["yes", "no", "negotiable"]).nullable().optional(),
  requiresNda: z.boolean().default(false),
  perks: z.array(text(60).pipe(z.string().min(2))).max(12).default([]),
  conversionPossible: z.enum(["yes", "maybe", "no"]).nullable().optional(),
  selectionSteps: z.array(text(60).pipe(z.string().min(2))).max(8).default([]),
});


/** INT-11: what a school and a student need before an internship can be published. Returns the missing items. */
export function missingInternshipInfo(posting: {
  kind: string; internshipStartDate: string | null; startFlexible: boolean; workSchedule: string | null; acceptedMajors: string[];
  acceptedInternshipTypes: string[]; mentor: unknown; signsSchoolForms: boolean | null; minWeeks: number | null; internshipEndDate: string | null;
}): string[] {
  if (posting.kind !== "internship") return [];
  const missing: string[] = [];
  if (!posting.internshipStartDate && !posting.startFlexible) missing.push("ngày bắt đầu (hoặc chọn linh hoạt)");
  if (!posting.internshipEndDate && !posting.minWeeks) missing.push("ngày kết thúc hoặc số tuần tối thiểu");
  if (!posting.workSchedule) missing.push("lịch làm việc");
  if (!posting.acceptedMajors.length) missing.push("ngành phù hợp");
  if (!posting.acceptedInternshipTypes.length) missing.push("loại thực tập nhận");
  if (!posting.mentor) missing.push("người hướng dẫn");
  if (posting.acceptedInternshipTypes.some((t) => t !== "employment") && posting.signsSchoolForms !== true) {
    missing.push("đồng ý ký giấy tiếp nhận của trường (bắt buộc khi nhận thực tập học phần hoặc tốt nghiệp)");
  }
  return missing;
}

export function normalizePosting(body: z.infer<typeof postingBody>) {
  if (body.salaryMin != null && body.salaryMax != null && body.salaryMax < body.salaryMin) {
    throw new HttpError(400, "Lương tối đa phải lớn hơn hoặc bằng lương tối thiểu.");
  }
  const expiresAt = body.expiresAt ? new Date(body.expiresAt) : null;
  if (expiresAt && expiresAt.getTime() < Date.now()) throw new HttpError(400, "Hạn nộp hồ sơ phải ở tương lai.");
  if (expiresAt && expiresAt.getTime() > Date.now() + 182 * 86_400_000) throw new HttpError(400, "Hạn nộp hồ sơ tối đa 180 ngày.");
  // Legitimate employers never charge candidates; this is the most common scam pattern.
  if (/(đặt cọc|nộp phí|phí giữ chỗ|phí hồ sơ)/i.test(`${body.description} ${body.requirements} ${body.benefits ?? ""}`)) {
    throw new HttpError(400, "Tin tuyển dụng không được yêu cầu ứng viên đặt cọc hoặc nộp phí.");
  }
  if (body.internshipStartDate && body.internshipEndDate && body.internshipEndDate <= body.internshipStartDate) {
    throw new HttpError(400, "Ngày kết thúc thực tập phải sau ngày bắt đầu.");
  }
  const { skills: _skills, preferredSkills: _preferred, department: _department, ...rest } = body;
  return {
    ...rest,
    internshipTrack: body.kind === "internship" ? body.internshipTrack ?? "employment" : null,
    employmentType: body.kind === "internship" ? "internship" as const : body.employmentType,
    expiresAt,
  };
}

export { resolveSkillIds } from "./skills";

async function departmentIdOf(companyId: number | null, name: string | null | undefined): Promise<number | null> {
  if (!companyId || !name) return null;
  const d = companyDepartmentsTable;
  const find = () => db.select({ id: d.id }).from(d).where(and(eq(d.companyId, companyId), sql`lower(${d.name}) = lower(${name})`));
  const [found] = await find();
  if (found) return found.id;
  await db.insert(d).values({ companyId, name }).onConflictDoNothing();
  return (await find())[0]?.id ?? null;
}

/** The stage each detailed status belongs to; the same mapping as cc_status_stage in the database. */
const STATUS_STAGE: Record<(typeof APPLICATION_STATUSES)[number], (typeof APPLICATION_STAGES)[number]> = {
  applied: "new", under_review: "screening", qualified: "screening", shortlisted: "screening",
  interview_invited: "interview", interview_scheduled: "interview", interviewed: "interview", interview_passed: "interview", interview_failed: "rejected",
  offer_sent: "offer", offer_accepted: "offer", offer_declined: "withdrawn", hired: "hired", started: "hired", probation_passed: "hired", probation_failed: "hired",
  rejected: "rejected", withdrawn: "withdrawn",
};

export function employerRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 120, key: (_req, res) => `e:${userOf(res).id}` });
  router.use((req, res, next) => (req.method === "GET" ? next() : writeLimit(req, res, next)));

  /** Loads a posting and checks the caller's role in the owning company. */
  async function ownedPosting(res: Parameters<typeof userOf>[0], publicId: string, minRole: "VIEWER" | "RECRUITER" = "VIEWER") {
    const [posting] = await db.select().from(p).where(and(eq(p.publicId, publicId), isNull(p.deletedAt)));
    if (!posting) throw new HttpError(404, "Không tìm thấy tin tuyển dụng.");
    const access = await requirePostingAccess(userOf(res), posting, minRole);
    return { posting, access };
  }

  async function ownedApplication(res: Parameters<typeof userOf>[0], publicId: string, minRole: "VIEWER" | "HIRING_MANAGER" | "RECRUITER" = "VIEWER") {
    const [row] = await db.select({ application: a, companyId: p.companyId, schoolId: p.schoolId, postingTitle: p.title, postingPublicId: p.publicId, postingKind: p.kind })
      .from(a).innerJoin(p, eq(p.id, a.jobPostingId)).where(eq(a.publicId, publicId));
    if (!row) throw new HttpError(404, "Không tìm thấy đơn ứng tuyển.");
    await requirePostingAccess(userOf(res), row, minRole);
    return row;
  }

  // ── Company registration ─────────────────────────────────────────────────
  router.post("/companies", async (req, res) => {
    const user = userOf(res);
    const body = parse(z.object({
      name: text(200).pipe(z.string().min(2)),
      taxCode: z.string().trim().regex(/^\d{10}(-\d{3})?$/, "Mã số thuế gồm 10 hoặc 13 số"),
      industry: text(120).pipe(z.string().min(1)), province: text(80).pipe(z.string().min(1)),
      size: text(40).pipe(z.string().min(1)), description: text(5000).pipe(z.string().min(20)),
      address: text(300).nullable().optional(), website: z.url().max(300).nullable().optional(),
      contactPhone: z.string().trim().regex(/^[0-9+\s().-]{8,20}$/).nullable().optional(),
      logo: imageAddress.nullable().optional(), coverImage: imageAddress.nullable().optional(),
    }), req.body);
    const [existingTax] = await db.select({ id: companiesTable.id }).from(companiesTable).where(eq(companiesTable.taxCode, body.taxCode));
    if (existingTax) throw new HttpError(409, "Mã số thuế này đã được đăng ký. Hãy liên hệ quản trị viên doanh nghiệp để được mời vào nhóm.");
    const company = await db.transaction(async (tx) => {
      const [created] = await tx.insert(companiesTable).values({ ...body, status: "pending", contactName: user.fullName, contactEmail: user.email }).returning();
      await tx.insert(companyMembershipsTable).values({ companyId: created!.id, userId: user.id, role: "OWNER" });
      await tx.update(usersTable).set({ accountType: "employer" }).where(and(eq(usersTable.id, user.id), isNull(usersTable.accountType)));
      return created!;
    });
    res.status(201).json({ id: company.id, name: company.name, status: company.status });
  });

  // ── Company profile (self-service) ───────────────────────────────────────
  const companyProfileBody = z.object({
    name: text(200).pipe(z.string().min(2)),
    industry: text(120).pipe(z.string().min(1)), subIndustry: text(120).nullable().optional(),
    province: text(80).pipe(z.string().min(1)), address: text(300).nullable().optional(),
    size: text(40).pipe(z.string().min(1)), establishedYear: z.string().trim().regex(/^(18|19|20)\d{2}$/, "Năm thành lập gồm 4 chữ số").nullable().optional(),
    description: text(5000).pipe(z.string().min(20, "Giới thiệu tối thiểu 20 ký tự")),
    website: z.url({ protocol: /^https?$/ }).max(300).nullable().optional(),
    logo: imageAddress.nullable().optional(), coverImage: imageAddress.nullable().optional(),
    contactName: text(120).nullable().optional(), contactEmail: z.email().max(200).nullable().optional(),
    contactPhone: z.string().trim().regex(/^[0-9+\s().-]{8,20}$/, "Số điện thoại không hợp lệ").nullable().optional(),
  });
  const companyProfileColumns = {
    id: companiesTable.id, name: companiesTable.name, taxCode: companiesTable.taxCode, industry: companiesTable.industry, subIndustry: companiesTable.subIndustry,
    province: companiesTable.province, address: companiesTable.address, website: companiesTable.website, logo: companiesTable.logo, coverImage: companiesTable.coverImage,
    description: companiesTable.description, size: companiesTable.size, establishedYear: companiesTable.establishedYear, contactName: companiesTable.contactName,
    contactPhone: companiesTable.contactPhone, contactEmail: companiesTable.contactEmail, status: companiesTable.status,
    reviewDecision: companiesTable.reviewDecision, reviewNote: companiesTable.reviewNote, reviewedAt: companiesTable.reviewedAt,
  };

  router.get("/companies/:companyId", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    const membership = await requireCompanyRole(userOf(res), companyId);
    const [company] = await db.select(companyProfileColumns).from(companiesTable).where(eq(companiesTable.id, companyId));
    const [stats] = await db.select({
      followers: sql<number>`(select count(*)::int from company_followers where company_id = ${companyId})`,
      reviews: sql<number>`(select count(*)::int from company_reviews where company_id = ${companyId} and moderation_status = 'approved')`,
    }).from(sql`(select 1) one`);
    res.json({ ...company, role: membership.role, ...stats });
  });

  /** Tax code is the verified identity of the company, so it is not editable here. */
  router.put("/companies/:companyId", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    await requireCompanyRole(userOf(res), companyId, "ADMIN");
    const body = parse(companyProfileBody, req.body);
    const [current] = await db.select({ status: companiesTable.status, reviewDecision: companiesTable.reviewDecision }).from(companiesTable).where(eq(companiesTable.id, companyId));
    // Answering a "needs more information" or "rejected" review puts the company back in the verification queue.
    const resubmit = current?.status !== "active" && current?.reviewDecision != null && current.reviewDecision !== "approved";
    const [updated] = await db.update(companiesTable)
      .set({ ...body, ...(resubmit ? { status: "pending", reviewDecision: null } : {}) })
      .where(eq(companiesTable.id, companyId)).returning(companyProfileColumns);
    res.json({ ...updated, resubmitted: resubmit });
  });

  router.get("/companies/:companyId/overview", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    const membership = await requireCompanyRole(userOf(res), companyId);
    const [postings, stages, [recent]] = await Promise.all([
      db.select({ status: p.status, n: sql<number>`count(*)::int`, views: sql<number>`coalesce(sum(${p.viewCount}), 0)::int` })
        .from(p).where(and(eq(p.companyId, companyId), isNull(p.deletedAt))).groupBy(p.status),
      db.select({ stage: a.stage, n: sql<number>`count(*)::int` }).from(a).innerJoin(p, eq(p.id, a.jobPostingId))
        .where(eq(p.companyId, companyId)).groupBy(a.stage),
      db.select({
        applications30d: sql<number>`count(*) filter (where ${a.appliedAt} > now() - interval '30 days')::int`,
        unviewed: sql<number>`count(*) filter (where ${a.employerViewedAt} is null and ${a.stage} = 'new')::int`,
        avgDaysToHire: sql<number | null>`round(avg(extract(epoch from (${a.updatedAt} - ${a.appliedAt})) / 86400) filter (where ${a.stage} = 'hired'))::int`,
      }).from(a).innerJoin(p, eq(p.id, a.jobPostingId)).where(eq(p.companyId, companyId)),
    ]);
    res.json({ company: { id: companyId, name: membership.companyName, status: membership.companyStatus, role: membership.role }, postings, stages, ...recent });
  });

  // ── Job postings ─────────────────────────────────────────────────────────
  router.get("/companies/:companyId/job-postings", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    await requireCompanyRole(userOf(res), companyId);
    const query = parse(z.object({
      status: z.string().optional(), kind: z.enum(JOB_KINDS).optional(), q: z.string().trim().max(100).optional(),
      page: z.coerce.number().int().min(1).max(500).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20),
    }), req.query);
    const conditions: (SQL | undefined)[] = [eq(p.companyId, companyId), isNull(p.deletedAt)];
    if (query.status) conditions.push(eq(p.status, query.status));
    if (query.kind) conditions.push(eq(p.kind, query.kind));
    if (query.q) conditions.push(sql`cc_unaccent(lower(${p.title})) like '%' || cc_unaccent(lower(${query.q.replace(/[%_\\]/g, "\\$&")})) || '%'`);
    const where = and(...conditions);
    const [items, [total]] = await Promise.all([
      db.select({
        publicId: p.publicId, slug: p.slug, kind: p.kind, internshipTrack: p.internshipTrack, title: p.title, status: p.status, moderationNote: p.moderationNote,
        provinceName: provincesTable.name, industryName: jobIndustriesTable.label, level: p.level, salaryMin: p.salaryMin, salaryMax: p.salaryMax,
        publishedAt: p.publishedAt, expiresAt: p.expiresAt, viewCount: p.viewCount, applyCount: p.applyCount, createdAt: p.createdAt,
        newApplications: sql<number>`(select count(*)::int from job_applications ja where ja.job_posting_id = ${p.id} and ja.stage = 'new')`,
      }).from(p).leftJoin(provincesTable, eq(provincesTable.id, p.provinceId)).leftJoin(jobIndustriesTable, eq(jobIndustriesTable.id, p.industryId))
        .where(where).orderBy(desc(p.createdAt)).limit(query.pageSize).offset((query.page - 1) * query.pageSize),
      db.select({ n: sql<number>`count(*)::int` }).from(p).where(where),
    ]);
    res.json({ items, total: total?.n ?? 0, page: query.page, pageSize: query.pageSize });
  });

  router.post("/companies/:companyId/job-postings", async (req, res) => {
    const user = userOf(res);
    const { companyId } = parse(companyParam, req.params);
    const membership = await requireCompanyRole(user, companyId, "RECRUITER");
    if (membership.companyStatus === "inactive") throw new HttpError(403, "Hồ sơ doanh nghiệp chưa được chấp nhận. Hãy cập nhật thông tin doanh nghiệp theo ghi chú của CareerConnect trước khi đăng tin.");
    const body = parse(postingBody, req.body);
    const values = normalizePosting(body);
    const [today] = await db.select({ n: sql<number>`count(*)::int` }).from(p).where(and(eq(p.companyId, companyId), sql`${p.createdAt} > now() - interval '1 day'`));
    if ((today?.n ?? 0) >= MAX_NEW_POSTINGS_PER_DAY) throw new HttpError(429, `Mỗi doanh nghiệp tạo tối đa ${MAX_NEW_POSTINGS_PER_DAY} tin trong 24 giờ.`);
    const departmentId = await departmentIdOf(companyId, body.department);
    const created = await db.transaction(async (tx) => {
      const [row] = await tx.insert(p).values({
        ...values, departmentId, companyId, createdBy: user.id, status: "draft",
        slug: `${slugify(body.title) || "tin-tuyen-dung"}-${crypto.randomUUID().slice(0, 8)}`,
      }).returning();
      await insertPostingSkills(tx, row!.id, body.skills, body.preferredSkills);
      return row!;
    });
    res.status(201).json({ publicId: created.publicId, slug: created.slug, status: created.status });
  });

  router.get("/job-postings/:publicId", async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    const { posting } = await ownedPosting(res, publicId);
    const skills = await db.select({ id: skillsTable.id, name: skillsTable.name, required: jobPostingSkillsTable.required }).from(jobPostingSkillsTable)
      .innerJoin(skillsTable, eq(skillsTable.id, jobPostingSkillsTable.skillId)).where(eq(jobPostingSkillsTable.jobPostingId, posting.id));
    const { id: _id, searchVector: _sv, legacyJobId: _l1, legacyInternshipId: _l2, createdBy: _cb, departmentId, ...rest } = posting;
    const departments = posting.companyId ? await db.select({ id: companyDepartmentsTable.id, name: companyDepartmentsTable.name }).from(companyDepartmentsTable).where(eq(companyDepartmentsTable.companyId, posting.companyId)) : [];
    res.json({ ...rest, department: departments.find((d) => d.id === departmentId)?.name ?? null, skills });
  });

  router.put("/job-postings/:publicId", async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    const { posting } = await ownedPosting(res, publicId, "RECRUITER");
    const body = parse(postingBody, req.body);
    const values = normalizePosting(body);
    // An older client that does not send the field leaves the department as it is.
    const departmentId = body.department === undefined ? posting.departmentId : await departmentIdOf(posting.companyId, body.department);
    await db.transaction(async (tx) => {
      await tx.update(p).set({ ...values, departmentId }).where(eq(p.id, posting.id));
      await tx.delete(jobPostingSkillsTable).where(eq(jobPostingSkillsTable.jobPostingId, posting.id));
      await insertPostingSkills(tx, posting.id, body.skills, body.preferredSkills);
    });
    res.json({ publicId, status: posting.status });
  });

  /** publish / pause / close. Unverified companies go to moderation instead of straight to public. */
  router.post("/job-postings/:publicId/status", async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    const { status } = parse(z.object({ status: z.enum(["published", "paused", "closed", "draft"]) }), req.body);
    const { posting, access } = await ownedPosting(res, publicId, "RECRUITER");
    const allowed: Record<string, string[]> = {
      draft: ["published"], pending_review: ["draft"], published: ["paused", "closed"], paused: ["published", "closed"],
      closed: ["published"], expired: ["published"], rejected: ["draft", "published"],
    };
    if (!allowed[posting.status]?.includes(status)) throw new HttpError(409, "Không thể chuyển trạng thái tin từ trạng thái hiện tại.");
    let next: string = status;
    if (status === "published") {
      const missing = missingInternshipInfo(posting);
      if (missing.length) throw new HttpError(400, `Tin thực tập còn thiếu: ${missing.join(", ")}.`);
      if (posting.expiresAt && posting.expiresAt.getTime() < Date.now()) throw new HttpError(409, "Hãy cập nhật hạn nộp hồ sơ trước khi đăng lại.");
      if (access.ownerStatus === "inactive") throw new HttpError(403, "Hồ sơ doanh nghiệp chưa được chấp nhận nên chưa thể đăng tin.");
      // Unverified owners and previously rejected postings are checked by a person before going public. The note stays
      // until an admin approves, so moving a rejected posting through "draft" does not skip the check.
      if (!access.verified || posting.status === "rejected" || posting.moderationNote) next = "pending_review";
    }
    const goesLive = next === "published";
    const expiresAt = status === "published" && !posting.expiresAt ? new Date(Date.now() + DEFAULT_POSTING_DAYS * 86_400_000) : posting.expiresAt;
    await db.update(p).set({
      status: next, expiresAt, publishedAt: goesLive ? posting.publishedAt ?? new Date() : posting.publishedAt,
      ...(goesLive ? { moderationNote: null } : {}),
    }).where(eq(p.id, posting.id));
    // Followers hear about a posting once, the first time it goes live.
    if (goesLive && !posting.publishedAt && posting.companyId) await notifyFollowers(posting.id);
    // Matching skips pairs it already pushed, so a posting that goes live again is safe to queue.
    if (goesLive) await enqueueMatch("posting", posting.id);
    res.json({ publicId, status: next, expiresAt });
  });

  router.delete("/job-postings/:publicId", async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    const { posting } = await ownedPosting(res, publicId, "RECRUITER");
    // Soft delete: applications keep pointing at a real row.
    await db.update(p).set({ deletedAt: new Date(), status: posting.status === "published" ? "closed" : posting.status }).where(eq(p.id, posting.id));
    res.sendStatus(204);
  });

  // ── Applications (ATS) ───────────────────────────────────────────────────
  router.get("/companies/:companyId/applications", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    await requireCompanyRole(userOf(res), companyId);
    const query = parse(z.object({
      posting: z.uuid().optional(), stage: z.enum(APPLICATION_STAGES).optional(), q: z.string().trim().max(100).optional(),
      page: z.coerce.number().int().min(1).max(500).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(50),
    }), req.query);
    const scope = and(eq(p.companyId, companyId), query.posting ? eq(p.publicId, query.posting) : undefined, applicantMatches(query.q));
    const where = and(scope, query.stage ? eq(a.stage, query.stage) : undefined);
    const [items, counts] = await Promise.all([
      db.select({
        publicId: a.publicId, stage: a.stage, status: a.status, rating: a.rating, appliedAt: a.appliedAt, employerViewedAt: a.employerViewedAt,
        hasCvFile: sql<boolean>`${a.resumeFileId} is not null`,
        unreadMessages: sql<number>`(select count(*)::int from application_messages am where am.application_id = ${a.id} and am.side = 'candidate' and am.read_at is null)`,
        postingPublicId: p.publicId, postingTitle: p.title,
        candidateName: usersTable.fullName, candidateAvatar: usersTable.avatarUrl,
        headline: candidateProfilesTable.headline, yearsExperience: candidateProfilesTable.yearsExperience, provinceName: provincesTable.name,
      }).from(a).innerJoin(p, eq(p.id, a.jobPostingId))
        .innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, a.profileId))
        .innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
        .leftJoin(provincesTable, eq(provincesTable.id, candidateProfilesTable.provinceId))
        .where(where).orderBy(desc(a.appliedAt)).limit(query.pageSize).offset((query.page - 1) * query.pageSize),
      db.select({ stage: a.stage, n: sql<number>`count(*)::int` }).from(a).innerJoin(p, eq(p.id, a.jobPostingId))
        .where(scope).groupBy(a.stage),
    ]);
    res.json({ items, stageCounts: Object.fromEntries(counts.map((c) => [c.stage, c.n])), page: query.page, pageSize: query.pageSize });
  });

  router.get("/applications/:publicId", async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const row = await ownedApplication(res, publicId);
    const app = row.application;
    const [[candidate], skills, experiences, educations, events, interviews] = await Promise.all([
      db.select({
        fullName: usersTable.fullName, email: usersTable.email, phone: usersTable.phone, avatarUrl: usersTable.avatarUrl,
        headline: candidateProfilesTable.headline, summary: candidateProfilesTable.summary, yearsExperience: candidateProfilesTable.yearsExperience,
        currentLevel: candidateProfilesTable.currentLevel, provinceName: provincesTable.name,
      }).from(candidateProfilesTable).innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
        .leftJoin(provincesTable, eq(provincesTable.id, candidateProfilesTable.provinceId)).where(eq(candidateProfilesTable.id, app.profileId)),
      db.select({ id: skillsTable.id, name: skillsTable.name }).from(candidateSkillsTable).innerJoin(skillsTable, eq(skillsTable.id, candidateSkillsTable.skillId)).where(eq(candidateSkillsTable.profileId, app.profileId)),
      db.select().from(candidateExperiencesTable).where(eq(candidateExperiencesTable.profileId, app.profileId)).orderBy(desc(candidateExperiencesTable.startDate)),
      db.select().from(candidateEducationsTable).where(eq(candidateEducationsTable.profileId, app.profileId)),
      db.select({
        id: applicationEventsTable.id, eventType: applicationEventsTable.eventType, fromStage: applicationEventsTable.fromStage, toStage: applicationEventsTable.toStage,
        note: applicationEventsTable.note, isPrivate: applicationEventsTable.isPrivate, createdAt: applicationEventsTable.createdAt, actorName: usersTable.fullName,
      }).from(applicationEventsTable).leftJoin(usersTable, eq(usersTable.id, applicationEventsTable.actorUserId))
        .where(eq(applicationEventsTable.applicationId, app.id)).orderBy(applicationEventsTable.createdAt),
      db.select().from(interviewsTable).where(eq(interviewsTable.applicationId, app.id)).orderBy(interviewsTable.scheduledStart),
    ]);
    if (!app.employerViewedAt) {
      await db.transaction(async (tx) => {
        const [first] = await tx.update(a).set({ employerViewedAt: new Date(), updatedAt: app.updatedAt }).where(and(eq(a.id, app.id), isNull(a.employerViewedAt))).returning({ id: a.id });
        if (!first) return;
        await tx.insert(applicationEventsTable).values({ applicationId: app.id, actorUserId: user.id, eventType: "viewed" });
        if (row.companyId) await tx.insert(profileViewsTable).values({ profileId: app.profileId, viewerCompanyId: row.companyId });
      });
    }
    // Internship applicants who registered a school term: show the term, and hide GPA unless the student shares it (INT-07).
    const internship = row.postingKind === "internship" ? await internshipContextForApplication(app.profileId) : null;
    const visibleEducations = internship && !internship.shareGpa ? educations.map((e) => ({ ...e, gpa: null, gpaScale: null })) : educations;
    res.json({
      publicId: app.publicId, stage: app.stage, status: app.status, contactedAt: app.contactedAt, channel: app.channel, rating: app.rating, rejectionReason: app.rejectionReason, coverLetter: app.coverLetter,
      resumeSnapshot: app.resumeSnapshot, hasCvFile: app.resumeFileId !== null, appliedAt: app.appliedAt, postingTitle: row.postingTitle, postingPublicId: row.postingPublicId,
      candidate, skills, experiences, educations: visibleEducations, events, interviews, internship,
      satisfaction: app.stage === "hired" ? await satisfactionOf("employer", app.id) : null,
    });
  });

  /** How the company feels about this hire, asked once. Only the platform reads it. */
  router.post("/applications/:publicId/satisfaction", async (req, res) => {
    const { application } = await ownedApplication(res, parse(uuidParam, req.params).publicId, "RECRUITER");
    await saveSatisfaction("employer", application, userOf(res).id, req.body);
    res.sendStatus(204);
  });

  router.patch("/applications/:publicId", async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const body = parse(z.object({
      stage: z.enum(["screening", "interview", "offer", "hired", "rejected"]).optional(),
      /** Detailed status; sets the stage it belongs to. Withdrawing is the candidate's to do. */
      status: z.enum(APPLICATION_STATUSES).exclude(["applied", "withdrawn"]).optional(),
      /** The day it happened, when it is recorded later (first working day, end of probation). */
      occurredOn: z.iso.date().optional(),
      contacted: z.literal(true).optional(),
      rating: z.number().int().min(1).max(5).nullable().optional(),
      rejectionReason: text(1000).nullable().optional(),
      messageToCandidate: text(1000).nullable().optional(),
    }), req.body);
    const row = await ownedApplication(res, publicId, "HIRING_MANAGER");
    const app = row.application;
    if ((body.stage || body.status) && app.status === "withdrawn") throw new HttpError(409, "Ứng viên đã rút đơn ứng tuyển.");
    const stage = body.status ? STATUS_STAGE[body.status] : body.stage;
    const stageChanged = stage !== undefined && stage !== app.stage;
    const statusChanged = stageChanged || (body.status !== undefined && body.status !== app.status);
    let occurredAt: Date | undefined;
    if (body.occurredOn && statusChanged) {
      if (body.occurredOn > vietnamToday()) throw new HttpError(400, "Ngày ghi nhận không được ở tương lai.");
      if (body.occurredOn < vietnamToday(app.appliedAt)) throw new HttpError(400, "Ngày ghi nhận không được trước ngày ứng tuyển.");
      // Noon Vietnam time keeps the day right everywhere; today, or the day of applying, uses the real order of events.
      if (body.occurredOn !== vietnamToday()) occurredAt = new Date(Math.max(new Date(`${body.occurredOn}T12:00:00+07:00`).getTime(), app.appliedAt.getTime()));
    }
    // A message or an interview is a contact too.
    const contacted = !app.contactedAt && (body.contacted || (stageChanged && !!body.messageToCandidate));

    const changes = {
      ...(statusChanged ? { ...(body.status ? { status: body.status } : { stage }), ...(occurredAt ? { statusChangedAt: occurredAt } : {}) } : {}),
      ...(contacted ? { contactedAt: new Date() } : {}),
      ...(body.rating !== undefined ? { rating: body.rating } : {}),
      ...(body.rejectionReason !== undefined ? { rejectionReason: body.rejectionReason } : {}),
    };
    await db.transaction(async (tx) => {
      if (Object.keys(changes).length) await tx.update(a).set(changes).where(eq(a.id, app.id));
      if (stageChanged) {
        await tx.insert(applicationEventsTable).values({
          applicationId: app.id, actorUserId: user.id, eventType: "stage_changed", fromStage: app.stage, toStage: stage,
          note: body.messageToCandidate ?? null, isPrivate: false,
        });
      }
      if (statusChanged && body.status) {
        await tx.insert(applicationEventsTable).values({ applicationId: app.id, actorUserId: user.id, eventType: "status_changed", fromStage: app.stage, toStage: stage, note: body.status, isPrivate: true });
      }
      if (contacted) await tx.insert(applicationEventsTable).values({ applicationId: app.id, actorUserId: user.id, eventType: "contacted", isPrivate: true });
      if (statusChanged && body.status && ["interviewed", "interview_passed", "interview_failed"].includes(body.status)) {
        await tx.update(interviewsTable).set({ status: "completed" }).where(and(eq(interviewsTable.applicationId, app.id), eq(interviewsTable.status, "scheduled"), sql`${interviewsTable.scheduledStart} <= now()`));
      }
      if (body.rating !== undefined && body.rating !== app.rating) {
        await tx.insert(applicationEventsTable).values({ applicationId: app.id, actorUserId: user.id, eventType: "rated", note: body.rating ? `${body.rating}/5` : null, isPrivate: true });
      }
    });

    if (stageChanged && stage === "hired") await onInternshipHired(app.id, user);
    if (stageChanged && stage !== "withdrawn") {
      const labels: Record<string, string> = { screening: "đang được xem xét", interview: "được mời phỏng vấn", offer: "nhận được đề nghị làm việc", hired: "đã trúng tuyển", rejected: "chưa phù hợp ở lần này" };
      const [owner] = await db.select({ userId: candidateProfilesTable.userId }).from(candidateProfilesTable).where(eq(candidateProfilesTable.id, app.profileId));
      if (owner) {
        await notify(owner.userId, {
          type: "application_stage_changed", title: `Hồ sơ "${row.postingTitle}" ${labels[stage]}`,
          body: body.messageToCandidate ?? undefined, link: `/candidate/applied-jobs?application=${app.publicId}`,
        });
      }
    }
    res.json({ publicId, stage: stage ?? app.stage, status: body.status ?? (stageChanged ? undefined : app.status), rating: body.rating === undefined ? app.rating : body.rating });
  });

  router.post("/applications/:publicId/notes", async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    const { note } = parse(z.object({ note: text(2000).pipe(z.string().min(1)) }), req.body);
    const row = await ownedApplication(res, publicId, "HIRING_MANAGER");
    const [event] = await db.insert(applicationEventsTable).values({ applicationId: row.application.id, actorUserId: userOf(res).id, eventType: "note", note, isPrivate: true }).returning();
    res.status(201).json(event);
  });

  router.post("/applications/:publicId/interviews", async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(uuidParam, req.params);
    const body = parse(z.object({
      mode: z.enum(["onsite", "video", "phone"]), scheduledStart: z.iso.datetime(), scheduledEnd: z.iso.datetime(),
      locationOrLink: text(500).nullable().optional(), note: text(1000).nullable().optional(),
    }), req.body);
    const start = new Date(body.scheduledStart);
    const end = new Date(body.scheduledEnd);
    if (start.getTime() < Date.now() || end <= start) throw new HttpError(400, "Thời gian phỏng vấn không hợp lệ.");
    const row = await ownedApplication(res, publicId, "HIRING_MANAGER");
    const app = row.application;
    if (["withdrawn", "rejected", "hired"].includes(app.stage)) throw new HttpError(409, "Đơn ứng tuyển đã kết thúc.");
    const interview = await db.transaction(async (tx) => {
      const [created] = await tx.insert(interviewsTable).values({ applicationId: app.id, mode: body.mode, scheduledStart: start, scheduledEnd: end, locationOrLink: body.locationOrLink ?? null, note: body.note ?? null }).returning();
      await tx.update(a).set({ ...(["new", "screening", "interview"].includes(app.stage) ? { status: "interview_scheduled" as const } : {}), contactedAt: app.contactedAt ?? new Date() }).where(eq(a.id, app.id));
      await tx.insert(applicationEventsTable).values({
        applicationId: app.id, actorUserId: user.id, eventType: "interview_scheduled",
        fromStage: app.stage, toStage: app.stage === "new" || app.stage === "screening" ? "interview" : app.stage,
      });
      return created!;
    });
    const [owner] = await db.select({ userId: candidateProfilesTable.userId }).from(candidateProfilesTable).where(eq(candidateProfilesTable.id, app.profileId));
    if (owner) {
      await notify(owner.userId, {
        type: "interview_scheduled", title: `Lịch phỏng vấn: ${row.postingTitle}`,
        body: `${start.toLocaleString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}${body.locationOrLink ? ` · ${body.locationOrLink}` : ""}`,
        link: "/candidate/interviews",
      });
    }
    res.status(201).json(interview);
  });

  // ── Talent search (contact details only after the candidate applied to this company) ──
  router.get("/companies/:companyId/candidates", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    const membership = await requireCompanyRole(userOf(res), companyId, "HIRING_MANAGER");
    if (membership.companyStatus !== "active") throw new HttpError(403, "Doanh nghiệp cần được xác minh trước khi tìm ứng viên.");
    const query = parse(z.object({
      q: z.string().trim().max(80).optional(), provinceId: z.coerce.number().int().positive().optional(),
      level: z.enum(JOB_LEVELS).optional(), skillIds: z.string().regex(/^\d+(,\d+)*$/).optional(),
      page: z.coerce.number().int().min(1).max(50).default(1),
    }), req.query);
    const c = candidateProfilesTable;
    const like = sql`'%' || cc_unaccent(lower(${(query.q ?? "").replace(/[%_\\]/g, "\\$&")})) || '%'`;
    const skillIds = query.skillIds?.split(",").map(Number).slice(0, 10);
    const rows = await db.select({
      profileId: c.id, fullName: usersTable.fullName, avatarUrl: usersTable.avatarUrl, headline: c.headline, yearsExperience: c.yearsExperience,
      currentLevel: c.currentLevel, provinceName: provincesTable.name, jobSeekingStatus: c.jobSeekingStatus, updatedAt: c.updatedAt,
      appliedToCompany: sql<boolean>`exists (select 1 from job_applications ja join job_postings jp on jp.id = ja.job_posting_id where ja.profile_id = ${c.id} and jp.company_id = ${companyId})`,
      found: sql<number>`(count(*) over ())::int`,
    }).from(c).innerJoin(usersTable, eq(usersTable.id, c.userId)).leftJoin(provincesTable, eq(provincesTable.id, c.provinceId))
      .where(and(
        ne(c.visibility, "hidden"), ne(c.jobSeekingStatus, "not_looking"), isNull(usersTable.deletedAt), eq(usersTable.status, "active"),
        sql`${c.completeness} >= 30`, // empty shells created on first sign-in are not searchable
        query.provinceId ? eq(c.provinceId, query.provinceId) : undefined,
        query.level ? eq(c.currentLevel, query.level) : undefined,
        query.q ? sql`(cc_unaccent(lower(coalesce(${c.headline}, '') || ' ' || array_to_string(${c.desiredTitles}, ' '))) like ${like}
          or exists (select 1 from candidate_skills cs join skills sk on sk.id = cs.skill_id where cs.profile_id = ${c.id} and cc_unaccent(lower(sk.name)) like ${like}))` : undefined,
        skillIds ? sql`exists (select 1 from candidate_skills cs where cs.profile_id = ${c.id} and ${inArray(sql`cs.skill_id`, skillIds)})` : undefined,
      )).orderBy(desc(c.updatedAt)).limit(20).offset((query.page - 1) * 20);
    if (query.page === 1) await recordSearch(companyId, userOf(res).id, { q: query.q, province_id: query.provinceId, level: query.level, skill_ids: skillIds }, rows[0]?.found ?? 0);
    const skills = rows.length ? await db.select({ profileId: candidateSkillsTable.profileId, name: skillsTable.name }).from(candidateSkillsTable)
      .innerJoin(skillsTable, eq(skillsTable.id, candidateSkillsTable.skillId)).where(inArray(candidateSkillsTable.profileId, rows.map((r) => r.profileId))) : [];
    res.json({
      page: query.page,
      items: rows.map(({ found: _found, ...r }) => ({ ...r, skills: skills.filter((s) => s.profileId === r.profileId).map((s) => s.name) })),
    });
  });

  /** Profiles that fit one posting, with reasons. Same visibility rules as talent search: no contact details. */
  router.get("/job-postings/:publicId/recommended-candidates", async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    const [posting] = await db.select().from(p).where(and(eq(p.publicId, publicId), isNull(p.deletedAt)));
    if (!posting?.companyId) throw new HttpError(404, "Không tìm thấy tin tuyển dụng.");
    const membership = await requireCompanyRole(userOf(res), posting.companyId, "HIRING_MANAGER");
    if (membership.companyStatus !== "active") throw new HttpError(403, "Doanh nghiệp cần được xác minh trước khi tìm ứng viên.");
    const [found, invited] = await Promise.all([recommendProfiles(posting.id, 20), invitationStatuses(posting.id)]);
    const applied = found.length ? new Set((await db.select({ profileId: a.profileId }).from(a).innerJoin(p, eq(p.id, a.jobPostingId))
      .where(and(eq(p.companyId, posting.companyId), inArray(a.profileId, found.map((f) => f.profileId))))).map((r) => r.profileId)) : new Set<number>();
    res.json({
      posting: { publicId: posting.publicId, title: posting.title, status: posting.status },
      items: found.map((f) => ({
        profileId: f.profileId, fullName: f.fullName, avatarUrl: f.avatarUrl, headline: f.headline, currentLevel: f.currentLevel,
        yearsExperience: f.yearsExperience, provinceName: f.provinceName, jobSeekingStatus: f.jobSeekingStatus, updatedAt: f.updatedAt,
        skills: f.skills.map((x) => x.name), appliedToCompany: applied.has(f.profileId), invitation: invited.get(f.profileId) ?? null,
        tier: f.match.tier, reasons: f.match.reasons, gaps: f.match.gaps, matchedSkills: f.match.matchedSkills, missingSkills: f.match.missingSkills,
      })),
    });
  });

  // ── Team ─────────────────────────────────────────────────────────────────
  router.get("/companies/:companyId/members", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    await requireCompanyRole(userOf(res), companyId);
    res.json(await db.select({
      departmentIds: sql<number[]>`array(select d.department_id from company_membership_departments d where d.membership_id = ${companyMembershipsTable.id} order by 1)`,
      id: companyMembershipsTable.id, role: companyMembershipsTable.role, status: companyMembershipsTable.status, createdAt: companyMembershipsTable.createdAt,
      fullName: usersTable.fullName, email: usersTable.email, avatarUrl: usersTable.avatarUrl, joined: sql<boolean>`${usersTable.authProviderId} is not null`,
    }).from(companyMembershipsTable).innerJoin(usersTable, eq(usersTable.id, companyMembershipsTable.userId))
      .where(and(eq(companyMembershipsTable.companyId, companyId), ne(companyMembershipsTable.status, "revoked"))).orderBy(companyMembershipsTable.createdAt));
  });

  router.post("/companies/:companyId/members", async (req, res) => {
    const inviter = userOf(res);
    const { companyId } = parse(companyParam, req.params);
    await requireCompanyRole(inviter, companyId, "ADMIN");
    const body = parse(z.object({ email: z.email().max(200), fullName: text(120).pipe(z.string().min(2)), role: z.enum(COMPANY_ROLES).exclude(["OWNER"]) }), req.body);
    const email = body.email.toLowerCase();
    // The invitee's row is claimed automatically when they sign in with this verified e-mail.
    await db.insert(usersTable).values({ email, fullName: body.fullName, accountType: "employer" }).onConflictDoNothing();
    const [invitee] = await db.select({ id: usersTable.id }).from(usersTable).where(sql`lower(${usersTable.email}) = ${email}`);
    const [member] = await db.insert(companyMembershipsTable).values({ companyId, userId: invitee!.id, role: body.role, invitedBy: inviter.id })
      .onConflictDoUpdate({ target: [companyMembershipsTable.companyId, companyMembershipsTable.userId], set: { role: body.role, status: "active" }, setWhere: ne(companyMembershipsTable.role, "OWNER") })
      .returning();
    if (!member) throw new HttpError(409, "Không thể thay đổi quyền của chủ sở hữu.");
    if (invitee!.id !== inviter.id) {
      const [company] = await db.select({ name: companiesTable.name }).from(companiesTable).where(eq(companiesTable.id, companyId));
      await notify(invitee!.id, { type: "company_invited", title: `${inviter.fullName} mời bạn vào nhóm tuyển dụng của ${company!.name}`, body: "Đăng nhập bằng đúng email này để bắt đầu xử lý hồ sơ cùng nhóm.", link: "/employer" });
    }
    res.status(201).json({ id: member.id, role: member.role });
  });

  router.get("/companies/:companyId/departments", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    await requireCompanyRole(userOf(res), companyId);
    res.json(await db.select({ id: companyDepartmentsTable.id, name: companyDepartmentsTable.name }).from(companyDepartmentsTable).where(eq(companyDepartmentsTable.companyId, companyId)).orderBy(companyDepartmentsTable.name));
  });

  /** Limits the reports of a hiring manager to some departments. An empty list lifts the limit. */
  router.put("/companies/:companyId/members/:id/departments", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    const { id } = parse(idParam, req.params);
    await requireCompanyRole(userOf(res), companyId, "ADMIN");
    const { departmentIds } = parse(z.object({ departmentIds: z.array(z.number().int().positive()).max(100) }), req.body);
    const wanted = [...new Set(departmentIds)];
    await db.transaction(async (tx) => {
      const [member] = await tx.select({ role: companyMembershipsTable.role }).from(companyMembershipsTable)
        .where(and(eq(companyMembershipsTable.id, id), eq(companyMembershipsTable.companyId, companyId), ne(companyMembershipsTable.status, "revoked"))).for("update");
      if (!member) throw new HttpError(404, "Không tìm thấy thành viên.");
      if (member.role !== "HIRING_MANAGER") throw new HttpError(409, "Chỉ giới hạn phòng ban cho vai trò phụ trách chuyên môn.");
      const own = wanted.length ? await tx.select({ id: companyDepartmentsTable.id }).from(companyDepartmentsTable).where(and(eq(companyDepartmentsTable.companyId, companyId), inArray(companyDepartmentsTable.id, wanted))) : [];
      if (own.length !== wanted.length) throw new HttpError(404, "Không tìm thấy phòng ban của doanh nghiệp.");
      await tx.delete(companyMembershipDepartmentsTable).where(eq(companyMembershipDepartmentsTable.membershipId, id));
      if (wanted.length) await tx.insert(companyMembershipDepartmentsTable).values(wanted.map((departmentId) => ({ membershipId: id, departmentId })));
    });
    res.json({ id, departmentIds: wanted });
  });

  router.delete("/companies/:companyId/members/:id", async (req, res) => {
    const { companyId } = parse(companyParam, req.params);
    const { id } = parse(idParam, req.params);
    await requireCompanyRole(userOf(res), companyId, "ADMIN");
    const [row] = await db.update(companyMembershipsTable).set({ status: "revoked" })
      .where(and(eq(companyMembershipsTable.id, id), eq(companyMembershipsTable.companyId, companyId), ne(companyMembershipsTable.role, "OWNER"))).returning({ id: companyMembershipsTable.id });
    if (!row) throw new HttpError(404, "Không tìm thấy thành viên hoặc không thể xóa chủ sở hữu.");
    // Someone invited again later starts without the old limits.
    await db.delete(companyMembershipDepartmentsTable).where(eq(companyMembershipDepartmentsTable.membershipId, id));
    res.sendStatus(204);
  });

  return router;
}
