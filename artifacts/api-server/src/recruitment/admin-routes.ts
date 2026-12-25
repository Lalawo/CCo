import { and, desc, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import { db, jobPostingsTable, companiesTable, schoolsTable, companyReviewsTable, salaryReportsTable } from "@workspace/db";
import { notifyFollowers, notifyPostingOwners } from "./access";
import { enqueueMatch } from "./match-push";
import { matchMetrics } from "./match-metrics";
import { notSamplePosting } from "./job-search";
import { socialAdminRoutes } from "./social-routes";
import { samplesOn } from "./internship-samples";
import { HttpError, idParam, parse, uuidParam } from "./http";

/**
 * Mounted under /admin/recruitment: the existing API guard already restricts every
 * /admin/* path to persisted SYSTEM_ADMIN / SUPER_ADMIN memberships.
 */
export function adminRecruitmentRoutes(): Router {
  const router = Router();
  router.use("/social", socialAdminRoutes());
  const decision = z.object({ decision: z.enum(["approved", "rejected"]), note: z.string().trim().max(1000).optional() });

  /** How well matching and pushes work: opened, acted on, past screening, and how often people turn them off. */
  router.get("/matching", async (req, res) => {
    const { days } = parse(z.object({ days: z.coerce.number().int().refine((d) => [7, 30, 90].includes(d)).default(30) }), req.query);
    res.json(await matchMetrics(days));
  });

  router.get("/moderation", async (_req, res) => {
    const [postings, reviews, salaries] = await Promise.all([
      db.select({ publicId: jobPostingsTable.publicId, title: jobPostingsTable.title, kind: jobPostingsTable.kind, companyId: jobPostingsTable.companyId, companyName: companiesTable.name, companyStatus: companiesTable.status, companyTaxCode: companiesTable.taxCode, schoolName: schoolsTable.name, createdAt: jobPostingsTable.createdAt, updatedAt: jobPostingsTable.updatedAt, description: jobPostingsTable.description, requirements: jobPostingsTable.requirements, benefits: jobPostingsTable.benefits, salaryMin: jobPostingsTable.salaryMin, salaryMax: jobPostingsTable.salaryMax, salaryNegotiable: jobPostingsTable.salaryNegotiable, moderationNote: jobPostingsTable.moderationNote })
        .from(jobPostingsTable).leftJoin(companiesTable, eq(companiesTable.id, jobPostingsTable.companyId)).leftJoin(schoolsTable, eq(schoolsTable.id, jobPostingsTable.schoolId))
        .where(eq(jobPostingsTable.status, "pending_review")).orderBy(jobPostingsTable.createdAt).limit(100),
      db.select({ id: companyReviewsTable.id, companyName: companiesTable.name, ratingOverall: companyReviewsTable.ratingOverall, pros: companyReviewsTable.pros, cons: companyReviewsTable.cons, createdAt: companyReviewsTable.createdAt })
        .from(companyReviewsTable).innerJoin(companiesTable, eq(companiesTable.id, companyReviewsTable.companyId))
        .where(eq(companyReviewsTable.moderationStatus, "pending")).orderBy(companyReviewsTable.createdAt).limit(100),
      db.select().from(salaryReportsTable).where(eq(salaryReportsTable.moderationStatus, "pending")).orderBy(desc(salaryReportsTable.createdAt)).limit(100),
    ]);
    res.json({ postings, reviews, salaries });
  });

  /** Fictional companies and postings from deploy/sample-data.sql: how many are left, and one switch to remove them all. */
  router.get("/sample-data", async (_req, res) => {
    const { rows: [row] } = await db.execute<{ companies: number; postings: number } & Record<string, unknown>>(sql`select
      (select count(*)::int from companies where is_sample and status <> 'inactive') as companies,
      (select count(*)::int from job_postings p join companies c on c.id = p.company_id where c.is_sample and p.status = 'published' and p.deleted_at is null) as postings`);
    res.json({ ...row, internshipSamples: await samplesOn() });
  });
  router.post("/sample-data/remove", async (_req, res) => {
    const { rows: [row] } = await db.execute<{ companies: number; postings: number } & Record<string, unknown>>(sql`
      select removed_companies as companies, removed_postings as postings from cc_remove_sample_data()`);
    res.json(row);
  });

  /** Operations overview for the platform admin home: real queue sizes, marketplace health and trends. */
  router.get("/overview", async (_req, res) => {
    const [totals, daily, slow, expiring] = await Promise.all([
      db.execute<Record<string, number>>(sql`select
        (select count(*)::int from job_postings where status = 'pending_review' and deleted_at is null) as pending_postings,
        (select count(*)::int from companies where status = 'pending') as pending_companies,
        (select count(*)::int from company_reviews where moderation_status = 'pending') as pending_reviews,
        (select count(*)::int from salary_reports where moderation_status = 'pending') as pending_salaries,
        (select count(*)::int from school_access_requests where status = 'pending') as pending_school_access,
        (select count(*)::int from admission_scores where status = 'UNVERIFIED' and score is not null and source_url is not null and source_title is not null and source_date is not null and source_excerpt is not null) as pending_scores,
        (select count(*)::int from job_postings where status = 'published' and deleted_at is null and ${notSamplePosting}) as live_postings,
        (select count(*)::int from job_postings where status = 'published' and deleted_at is null and ${notSamplePosting} and published_at > now() - interval '7 days') as new_postings_7d,
        (select count(*)::int from job_applications) as applications_total,
        (select count(*)::int from job_applications where applied_at > now() - interval '7 days') as applications_7d,
        (select count(*)::int from job_applications where stage = 'hired') as hires_total,
        (select count(*)::int from job_applications where stage = 'new' and employer_viewed_at is null and applied_at < now() - interval '7 days') as unanswered_7d,
        (select count(*)::int from users where deleted_at is null) as users_total,
        (select count(*)::int from users where deleted_at is null and created_at > now() - interval '7 days') as users_7d,
        (select count(*)::int from candidate_profiles) as candidates_total,
        (select count(*)::int from companies where status = 'active') as companies_active,
        (select count(*)::int from candidate_educations where verification_status = 'verified') as verified_educations`),
      db.execute<{ day: string; applications: number; postings: number } & Record<string, unknown>>(sql`
        select to_char(d.day, 'YYYY-MM-DD') as day,
          (select count(*)::int from job_applications where applied_at >= d.day and applied_at < d.day + interval '1 day') as applications,
          (select count(*)::int from job_postings where ${notSamplePosting} and published_at >= d.day and published_at < d.day + interval '1 day') as postings
        from generate_series(current_date - 13, current_date, interval '1 day') as d(day) order by d.day`),
      db.execute<{ company_id: number; name: string; waiting: number } & Record<string, unknown>>(sql`
        select c.id as company_id, c.name, count(*)::int as waiting
        from job_applications ja join job_postings jp on jp.id = ja.job_posting_id join companies c on c.id = jp.company_id
        where ja.stage = 'new' and ja.employer_viewed_at is null and ja.applied_at < now() - interval '7 days'
        group by c.id, c.name order by waiting desc limit 5`),
      db.execute<{ n: number } & Record<string, unknown>>(sql`
        select count(*)::int as n from job_postings where status = 'published' and deleted_at is null and ${notSamplePosting} and expires_at between now() and now() + interval '7 days'`),
    ]);
    res.json({
      totals: { ...totals.rows[0], expiring_7d: expiring.rows[0]?.n ?? 0 },
      daily: daily.rows,
      slowResponders: slow.rows.map((r) => ({ companyId: r.company_id, name: r.name, waiting: r.waiting })),
    });
  });

  router.post("/job-postings/:publicId/decision", async (req, res) => {
    const { publicId } = parse(uuidParam, req.params);
    const { decision: d, note } = parse(decision, req.body);
    if (d === "rejected" && !note) throw new HttpError(400, "Cần ghi lý do từ chối để người đăng biết cách sửa tin.");
    const [row] = await db.update(jobPostingsTable)
      .set(d === "approved"
        ? { status: "published", publishedAt: sql`coalesce(${jobPostingsTable.publishedAt}, now())`, moderationNote: null, moderatedAt: new Date() }
        : { status: "rejected", moderationNote: note, moderatedAt: new Date() })
      .where(and(eq(jobPostingsTable.publicId, publicId), eq(jobPostingsTable.status, "pending_review")))
      .returning({ id: jobPostingsTable.id, status: jobPostingsTable.status, title: jobPostingsTable.title, kind: jobPostingsTable.kind, schoolId: jobPostingsTable.schoolId });
    if (!row) throw new HttpError(404, "Tin không ở trạng thái chờ duyệt.");
    const link = row.schoolId ? "/school-admin/jobs" : row.kind === "internship" ? "/employer/internships" : "/employer/jobs";
    await notifyPostingOwners(row.id, d === "approved"
      ? { type: "posting_approved", title: `Tin "${row.title}" đã được duyệt và đang hiển thị`, link }
      : { type: "posting_rejected", title: `Tin "${row.title}" cần chỉnh sửa`, body: note, link });
    if (d === "approved") { await notifyFollowers(row.id); await enqueueMatch("posting", row.id); }
    res.json({ status: row.status });
  });

  router.post("/company-reviews/:id/decision", async (req, res) => {
    const { id } = parse(idParam, req.params);
    const { decision: d } = parse(decision, req.body);
    const [row] = await db.update(companyReviewsTable).set({ moderationStatus: d }).where(eq(companyReviewsTable.id, id)).returning({ id: companyReviewsTable.id });
    if (!row) throw new HttpError(404, "Không tìm thấy đánh giá.");
    res.json({ id, moderationStatus: d });
  });

  router.post("/salary-reports/:id/decision", async (req, res) => {
    const { id } = parse(idParam, req.params);
    const { decision: d } = parse(decision, req.body);
    const [row] = await db.update(salaryReportsTable).set({ moderationStatus: d }).where(eq(salaryReportsTable.id, id)).returning({ id: salaryReportsTable.id });
    if (!row) throw new HttpError(404, "Không tìm thấy báo cáo lương.");
    res.json({ id, moderationStatus: d });
  });

  return router;
}
