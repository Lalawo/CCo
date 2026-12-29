import { and, asc, desc, eq, ilike, inArray, isNull, or, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, usersTable, jobPostingsTable, jobPostingSkillsTable, jobApplicationsTable, candidateProfilesTable,
  provincesTable, jobIndustriesTable, schoolMembershipsTable, schoolsTable, candidateEducationsTable, notificationsTable,
  APPLICATION_STAGES, JOB_KINDS,
} from "@workspace/db";
import { HttpError, parse, rateLimit, slugify } from "./http";
import { userOf, type createAuth } from "./identity";
import { applicantMatches, requireSchoolAccess } from "./access";
import { normalizePosting, postingBody } from "./employer-routes";
import { insertPostingSkills } from "./skills";

const p = jobPostingsTable;
const a = jobApplicationsTable;
const schoolParam = z.object({ schoolId: z.coerce.number().int().positive() });

/**
 * School-owned postings (the school hires, or relays an opening to its students).
 * Reading, editing, publishing and handling applications of one posting go through
 * /v2/employer/job-postings/:publicId and /v2/employer/applications/:publicId, which accept school owners too.
 */
export function schoolRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 60, key: (_req, res) => `s:${userOf(res).id}` });
  router.use((req, res, next) => (req.method === "GET" ? next() : writeLimit(req, res, next)));

  /** Schools the signed-in user administers. */
  router.get("/mine", async (_req, res) => {
    const user = userOf(res);
    if (!user.authProviderId) { res.json([]); return; }
    res.json(await db.selectDistinct({ schoolId: schoolsTable.id, name: schoolsTable.name, logo: schoolsTable.logo, verified: sql<boolean>`${schoolsTable.profileVerificationStatus} = 'verified'` })
      .from(schoolMembershipsTable).innerJoin(schoolsTable, eq(schoolsTable.id, schoolMembershipsTable.schoolId))
      .where(and(eq(schoolMembershipsTable.userId, user.authProviderId), eq(schoolMembershipsTable.role, "SCHOOL_ADMIN"))));
  });

  router.get("/:schoolId/job-postings", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    const school = await requireSchoolAccess(userOf(res), schoolId);
    const query = parse(z.object({ status: z.string().optional(), kind: z.enum(JOB_KINDS).optional(), page: z.coerce.number().int().min(1).max(500).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(20) }), req.query);
    const where = and(eq(p.schoolId, schoolId), isNull(p.deletedAt), query.status ? eq(p.status, query.status) : undefined, query.kind ? eq(p.kind, query.kind) : undefined);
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
    res.json({ school: { id: schoolId, name: school.schoolName, verified: school.verified }, items, total: total?.n ?? 0, page: query.page, pageSize: query.pageSize });
  });

  router.post("/:schoolId/job-postings", async (req, res) => {
    const user = userOf(res);
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(user, schoolId);
    const body = parse(postingBody, req.body);
    const values = normalizePosting(body);
    const [today] = await db.select({ n: sql<number>`count(*)::int` }).from(p).where(and(eq(p.schoolId, schoolId), sql`${p.createdAt} > now() - interval '1 day'`));
    if ((today?.n ?? 0) >= 50) throw new HttpError(429, "Mỗi trường tạo tối đa 50 tin trong 24 giờ.");
    const created = await db.transaction(async (tx) => {
      const [row] = await tx.insert(p).values({
        ...values, schoolId, createdBy: user.id, status: "draft",
        slug: `${slugify(body.title) || "tin-tuyen-dung"}-${crypto.randomUUID().slice(0, 8)}`,
      }).returning();
      await insertPostingSkills(tx, row!.id, body.skills, body.preferredSkills);
      return row!;
    });
    res.status(201).json({ publicId: created.publicId, slug: created.slug, status: created.status });
  });

  router.get("/:schoolId/applications", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const query = parse(z.object({ posting: z.uuid().optional(), stage: z.enum(APPLICATION_STAGES).optional(), q: z.string().trim().max(100).optional(),
      page: z.coerce.number().int().min(1).max(500).default(1), pageSize: z.coerce.number().int().min(1).max(100).default(50) }), req.query);
    const scope = and(eq(p.schoolId, schoolId), query.posting ? eq(p.publicId, query.posting) : undefined, applicantMatches(query.q));
    const [items, counts] = await Promise.all([
      db.select({
        publicId: a.publicId, stage: a.stage, status: a.status, rating: a.rating, appliedAt: a.appliedAt, employerViewedAt: a.employerViewedAt,
        hasCvFile: sql<boolean>`${a.resumeFileId} is not null`,
        unreadMessages: sql<number>`(select count(*)::int from application_messages am where am.application_id = ${a.id} and am.side = 'candidate' and am.read_at is null)`,
        postingPublicId: p.publicId, postingTitle: p.title, candidateName: usersTable.fullName, candidateAvatar: usersTable.avatarUrl,
        headline: candidateProfilesTable.headline, yearsExperience: candidateProfilesTable.yearsExperience, provinceName: provincesTable.name,
      }).from(a).innerJoin(p, eq(p.id, a.jobPostingId))
        .innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, a.profileId))
        .innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
        .leftJoin(provincesTable, eq(provincesTable.id, candidateProfilesTable.provinceId))
        .where(and(scope, query.stage ? eq(a.stage, query.stage) : undefined)).orderBy(desc(a.appliedAt)).limit(query.pageSize).offset((query.page - 1) * query.pageSize),
      db.select({ stage: a.stage, n: sql<number>`count(*)::int` }).from(a).innerJoin(p, eq(p.id, a.jobPostingId)).where(scope).groupBy(a.stage),
    ]);
    res.json({ items, stageCounts: Object.fromEntries(counts.map((c) => [c.stage, c.n])), page: query.page, pageSize: query.pageSize });
  });

  // ── Education verification (CAN-14): the school confirms or declines what a candidate declared ──
  const e = candidateEducationsTable;
  const VERIFY_STATUSES = ["unverified", "verified", "rejected"] as const;

  router.get("/:schoolId/education-verifications", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const query = parse(z.object({
      status: z.enum(VERIFY_STATUSES).default("unverified"),
      q: z.string().trim().max(100).optional(),
      page: z.coerce.number().int().min(1).max(500).default(1),
    }), req.query);
    const like = query.q ? `%${query.q}%` : null;
    const where = and(eq(e.schoolId, schoolId), eq(e.verificationStatus, query.status),
      like ? or(ilike(usersTable.fullName, like), ilike(usersTable.email, like), ilike(e.major, like)) : undefined);
    const [items, counts] = await Promise.all([
      db.select({
        id: e.id, schoolName: e.schoolName, major: e.major, degree: e.degree, gpa: e.gpa, gpaScale: e.gpaScale,
        startYear: e.startYear, endYear: e.endYear, status: e.verificationStatus, note: e.verificationNote, decidedAt: e.verifiedAt,
        candidateName: usersTable.fullName, candidateEmail: usersTable.email, headline: candidateProfilesTable.headline,
      }).from(e).innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, e.profileId))
        .innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
        .where(where).orderBy(query.status === "unverified" ? asc(e.id) : desc(e.verifiedAt)).limit(50).offset((query.page - 1) * 50),
      db.select({ status: e.verificationStatus, n: sql<number>`count(*)::int` }).from(e).where(eq(e.schoolId, schoolId)).groupBy(e.verificationStatus),
    ]);
    res.json({ items, counts: Object.fromEntries(VERIFY_STATUSES.map((st) => [st, counts.find((c) => c.status === st)?.n ?? 0])), page: query.page, pageSize: 50 });
  });

  router.post("/:schoolId/education-verifications/:id", async (req, res) => {
    const user = userOf(res);
    const { schoolId, id } = parse(schoolParam.extend({ id: z.coerce.number().int().positive() }), req.params);
    await requireSchoolAccess(user, schoolId);
    const body = parse(z.object({ decision: z.enum(["verified", "rejected"]), note: z.string().trim().max(500).optional() }), req.body);
    if (body.decision === "rejected" && !body.note) throw new HttpError(400, "Cần ghi lý do để sinh viên biết cần sửa thông tin nào.");
    const [row] = await db.update(e).set({
      verificationStatus: body.decision, verifiedBySchool: body.decision === "verified",
      verificationNote: body.decision === "rejected" ? body.note! : null, verifiedAt: new Date(), verifiedBy: user.id,
    }).where(and(eq(e.id, id), eq(e.schoolId, schoolId))).returning({ profileId: e.profileId, schoolName: e.schoolName });
    if (!row) throw new HttpError(404, "Không tìm thấy thông tin học vấn của trường này.");
    const [owner] = await db.select({ userId: candidateProfilesTable.userId }).from(candidateProfilesTable).where(eq(candidateProfilesTable.id, row.profileId));
    if (owner) {
      await db.insert(notificationsTable).values(body.decision === "verified"
        ? { userId: owner.userId, type: "education_verified", title: `${row.schoolName} đã xác nhận thông tin học vấn của bạn`, body: "Hồ sơ của bạn hiện có dấu “Trường xác nhận” khi nhà tuyển dụng xem.", link: "/candidate/profile" }
        : { userId: owner.userId, type: "education_rejected", title: `${row.schoolName} chưa xác nhận thông tin học vấn`, body: body.note, link: "/candidate/profile" });
    }
    res.json({ id, status: body.decision });
  });

  // ── Career outcomes: what happens to this school's students on the platform ──
  router.get("/:schoolId/career-outcomes", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const students = sql`(select distinct profile_id from candidate_educations where school_id = ${schoolId})`;
    const [summary, stages, byYear, employers] = await Promise.all([
      db.execute<{ students: number; verified: number; active_seekers: number; applied: number; interviewing: number; offered: number; hired: number } & Record<string, unknown>>(sql`
        select
          (select count(*)::int from ${students} s) as students,
          (select count(distinct profile_id)::int from candidate_educations where school_id = ${schoolId} and verification_status = 'verified') as verified,
          (select count(*)::int from candidate_profiles cp where cp.id in ${students} and cp.job_seeking_status = 'actively_looking') as active_seekers,
          (select count(distinct ja.profile_id)::int from job_applications ja where ja.profile_id in ${students}) as applied,
          (select count(distinct ja.profile_id)::int from job_applications ja where ja.profile_id in ${students} and ja.stage in ('interview', 'offer', 'hired')) as interviewing,
          (select count(distinct ja.profile_id)::int from job_applications ja where ja.profile_id in ${students} and ja.stage in ('offer', 'hired')) as offered,
          (select count(distinct ja.profile_id)::int from job_applications ja where ja.profile_id in ${students} and ja.stage = 'hired') as hired`),
      db.execute<{ stage: string; n: number } & Record<string, unknown>>(sql`
        select stage, count(*)::int as n from job_applications where profile_id in ${students} group by stage`),
      db.execute<{ year: number; students: number; hired: number } & Record<string, unknown>>(sql`
        select ce.end_year as year, count(distinct ce.profile_id)::int as students,
          count(distinct ja.profile_id) filter (where ja.stage = 'hired')::int as hired
        from candidate_educations ce left join job_applications ja on ja.profile_id = ce.profile_id
        where ce.school_id = ${schoolId} and ce.end_year is not null
        group by ce.end_year order by ce.end_year desc limit 6`),
      db.execute<{ company_id: number; name: string; applications: number; hired: number } & Record<string, unknown>>(sql`
        select c.id as company_id, c.name, count(*)::int as applications, count(*) filter (where ja.stage = 'hired')::int as hired
        from job_applications ja join job_postings jp on jp.id = ja.job_posting_id join companies c on c.id = jp.company_id
        where ja.profile_id in ${students}
        group by c.id, c.name order by hired desc, applications desc limit 8`),
    ]);
    res.json({
      summary: summary.rows[0],
      stageCounts: Object.fromEntries(stages.rows.map((r) => [r.stage, r.n])),
      byGraduationYear: byYear.rows,
      topEmployers: employers.rows.map((r) => ({ companyId: r.company_id, name: r.name, applications: r.applications, hired: r.hired })),
    });
  });

  /**
   * SCH: danh sách sinh viên trường khai, kèm nơi thực tập gần nhất và việc làm đã trúng tuyển qua nền tảng.
   * Chỉ lấy dữ liệu thật; ô chưa có thì để trống chứ không suy đoán.
   */
  router.get("/:schoolId/students-overview", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const q = parse(z.object({
      q: z.string().trim().max(100).optional(), state: z.enum(["all", "interning", "completed", "hired", "none"]).default("all"),
      page: z.coerce.number().int().min(1).max(500).default(1),
    }), req.query);
    const base = sql`
      with rows as (
        select s.id, s.student_code, s.full_name, s.email, s.major, s.gpa, s.graduation_year, s.activated_user_id is not null as activated,
          pl.company_name as internship_company, pl.position as internship_position, pl.status as internship_status, pl.start_date, pl.end_date,
          job.company_name as hired_company, job.title as hired_title
        from students s
        left join candidate_profiles cp on cp.user_id = s.activated_user_id
        left join lateral (
          select p.company_name, p.position, p.status, p.start_date, p.end_date
          from internship_placements p join internship_registrations r on r.id = p.registration_id
          where p.school_id = s.school_id and (r.student_id = s.id or p.profile_id = cp.id) and p.status in ('pending', 'confirmed', 'grading', 'completed')
          order by p.created_at desc limit 1) pl on true
        left join lateral (
          select coalesce(c.name, sc.name) as company_name, jp.title
          from job_applications ja join job_postings jp on jp.id = ja.job_posting_id
          left join companies c on c.id = jp.company_id left join schools sc on sc.id = jp.school_id
          where ja.profile_id = cp.id and ja.stage = 'hired' and jp.kind = 'job'
          order by ja.updated_at desc limit 1) job on true
        where s.school_id = ${schoolId}
      )`;
    const state = {
      all: sql`true`, interning: sql`internship_status in ('confirmed', 'grading')`, completed: sql`internship_status = 'completed'`,
      hired: sql`hired_company is not null`, none: sql`internship_status is null and hired_company is null`,
    }[q.state];
    const like = `%${q.q ?? ""}%`;
    const search = q.q ? sql`(full_name ilike ${like} or student_code ilike ${like} or email ilike ${like} or major ilike ${like})` : sql`true`;
    const [items, counts] = await Promise.all([
      db.execute<Record<string, unknown>>(sql`${base}
        select id, student_code as "studentCode", full_name as "fullName", email, major, gpa, graduation_year as "graduationYear", activated,
          internship_company as "internshipCompany", internship_position as "internshipPosition", internship_status as "internshipStatus",
          start_date as "startDate", end_date as "endDate", hired_company as "hiredCompany", hired_title as "hiredTitle",
          count(*) over ()::int as "matched"
        from rows where ${state} and ${search} order by student_code limit 50 offset ${(q.page - 1) * 50}`),
      db.execute<{ all: number; interning: number; completed: number; hired: number; none: number } & Record<string, unknown>>(sql`${base}
        select count(*)::int as "all", count(*) filter (where internship_status in ('confirmed', 'grading'))::int as interning,
          count(*) filter (where internship_status = 'completed')::int as completed, count(*) filter (where hired_company is not null)::int as hired,
          count(*) filter (where internship_status is null and hired_company is null)::int as none
        from rows`),
    ]);
    res.json({ items: items.rows.map(({ matched: _m, ...row }) => row), total: (items.rows[0]?.matched as number | undefined) ?? 0, counts: counts.rows[0], page: q.page, pageSize: 50 });
  });

  /** SCH: doanh nghiệp đã thực sự làm việc với trường, tổng hợp từ thỏa thuận thực tập và chỉ tiêu nhận sinh viên. */
  router.get("/:schoolId/partners", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const partners = await db.execute<Record<string, unknown>>(sql`
      with links as (
        select p.company_id, p.company_name, p.status, p.mentor_name, p.mentor_email, p.mentor_phone, p.created_at, 0 as slots
        from internship_placements p where p.school_id = ${schoolId} and p.status in ('pending', 'confirmed', 'grading', 'completed')
        union all
        select o.company_id, c.name, 'offer', o.mentor_name, o.mentor_email, o.mentor_phone, o.created_at, case when o.status = 'open' then o.slots else 0 end
        from company_internship_offers o join internship_terms t on t.id = o.term_id join companies c on c.id = o.company_id
        where t.school_id = ${schoolId} and o.status <> 'withdrawn'
      )
      select l.company_id as "companyId", coalesce(max(c.name), max(l.company_name)) as name, max(c.industry) as industry,
        coalesce(bool_or(c.status = 'active'), false) as verified,
        count(*) filter (where l.status = 'pending')::int as pending,
        count(*) filter (where l.status in ('confirmed', 'grading'))::int as current,
        count(*) filter (where l.status = 'completed')::int as completed,
        sum(l.slots)::int as "openSlots",
        (array_agg(l.mentor_name order by l.created_at desc))[1] as "contactName",
        (array_agg(l.mentor_email order by l.created_at desc))[1] as "contactEmail",
        (array_agg(l.mentor_phone order by l.created_at desc))[1] as "contactPhone",
        max(l.created_at) as "lastActivityAt"
      from links l left join companies c on c.id = l.company_id
      group by l.company_id, case when l.company_id is null then lower(trim(l.company_name)) end
      order by current desc, completed desc, max(l.created_at) desc limit 200`);
    res.json({ items: partners.rows });
  });

  return router;
}
