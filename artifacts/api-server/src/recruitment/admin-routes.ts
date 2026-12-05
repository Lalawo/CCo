import { and, desc, eq, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import { db, jobPostingsTable, companiesTable, schoolsTable, companyReviewsTable, salaryReportsTable } from "@workspace/db";
import { notifyFollowers, notifyPostingOwners } from "./access";
import { HttpError, idParam, parse, uuidParam } from "./http";

/**
 * Mounted under /admin/recruitment: the existing API guard already restricts every
 * /admin/* path to persisted SYSTEM_ADMIN / SUPER_ADMIN memberships.
 */
export function adminRecruitmentRoutes(): Router {
  const router = Router();
  const decision = z.object({ decision: z.enum(["approved", "rejected"]), note: z.string().trim().max(1000).optional() });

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
    if (d === "approved") await notifyFollowers(row.id);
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
