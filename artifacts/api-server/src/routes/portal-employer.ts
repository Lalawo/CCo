import { Router, type IRouter } from "express";
import { eq, and, ilike, desc, count } from "drizzle-orm";
import {
  db, jobsTable, companiesTable, applicationsTable,
  candidatesTable, internshipsTable,
} from "@workspace/db";

const router: IRouter = Router();

router.get("/employer/stats", async (req, res): Promise<void> => {
  const companyId = Number(req.query["companyId"]) || 1;

  const [openJobsRow] = await db
    .select({ count: count() })
    .from(jobsTable)
    .where(and(eq(jobsTable.companyId, companyId), eq(jobsTable.status, "active")));

  const apps = await db
    .select({ status: applicationsTable.status })
    .from(applicationsTable)
    .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
    .where(eq(jobsTable.companyId, companyId));

  let screeningCount = 0, interviewCount = 0, offerCount = 0, hiredCount = 0;
  for (const app of apps) {
    if (app.status === "screening") screeningCount++;
    else if (app.status === "interview") interviewCount++;
    else if (app.status === "offer") offerCount++;
    else if (app.status === "hired") hiredCount++;
  }

  res.json({
    openJobs: Number(openJobsRow?.count ?? 0),
    totalApplications: apps.length,
    screeningCount,
    interviewCount,
    offerCount,
    hiredCount,
  });
});

router.get("/employer/jobs", async (req, res): Promise<void> => {
  const companyId = Number(req.query["companyId"]) || 1;

  const jobs = await db
    .select({
      id: jobsTable.id,
      title: jobsTable.title,
      companyId: jobsTable.companyId,
      companyName: companiesTable.name,
      companyLogo: companiesTable.logo,
      location: jobsTable.location,
      province: jobsTable.province,
      industry: jobsTable.industry,
      jobType: jobsTable.jobType,
      salaryMin: jobsTable.salaryMin,
      salaryMax: jobsTable.salaryMax,
      description: jobsTable.description,
      requirements: jobsTable.requirements,
      status: jobsTable.status,
      createdAt: jobsTable.createdAt,
    })
    .from(jobsTable)
    .leftJoin(companiesTable, eq(jobsTable.companyId, companiesTable.id))
    .where(eq(jobsTable.companyId, companyId))
    .orderBy(desc(jobsTable.createdAt));

  const jobsWithCount = await Promise.all(
    jobs.map(async (job) => {
      const [appCount] = await db
        .select({ count: count() })
        .from(applicationsTable)
        .where(eq(applicationsTable.jobId, job.id));
      return { ...job, applicationCount: Number(appCount?.count ?? 0) };
    })
  );

  res.json(jobsWithCount);
});

router.get("/employer/applications", async (req, res): Promise<void> => {
  const companyId = Number(req.query["companyId"]) || 1;
  const status = req.query["status"] as string | undefined;
  const limit = Number(req.query["limit"]) || 50;
  const offset = Number(req.query["offset"]) || 0;

  const conditions = [eq(jobsTable.companyId, companyId)];
  if (status) conditions.push(eq(applicationsTable.status, status));

  const applications = await db
    .select({
      id: applicationsTable.id,
      candidateId: applicationsTable.candidateId,
      candidateName: candidatesTable.fullName,
      candidateAvatar: candidatesTable.avatar,
      jobId: applicationsTable.jobId,
      jobTitle: jobsTable.title,
      companyName: companiesTable.name,
      type: applicationsTable.type,
      status: applicationsTable.status,
      note: applicationsTable.note,
      appliedAt: applicationsTable.appliedAt,
      updatedAt: applicationsTable.updatedAt,
    })
    .from(applicationsTable)
    .innerJoin(jobsTable, eq(applicationsTable.jobId, jobsTable.id))
    .innerJoin(companiesTable, eq(jobsTable.companyId, companiesTable.id))
    .leftJoin(candidatesTable, eq(applicationsTable.candidateId, candidatesTable.id))
    .where(and(...conditions))
    .orderBy(desc(applicationsTable.appliedAt))
    .limit(limit)
    .offset(offset);

  res.json(applications);
});

export default router;
