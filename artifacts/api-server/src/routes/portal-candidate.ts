import { Router, type IRouter } from "express";
import { eq, desc } from "drizzle-orm";
import {
  db, applicationsTable, jobsTable, companiesTable, candidatesTable,
} from "@workspace/db";

const router: IRouter = Router();

router.get("/candidate/stats", async (req, res): Promise<void> => {
  const candidateId = Number(req.query["candidateId"]) || 1;

  const apps = await db
    .select({ status: applicationsTable.status })
    .from(applicationsTable)
    .where(eq(applicationsTable.candidateId, candidateId));

  let appliedCount = 0, screeningCount = 0, interviewCount = 0, offerCount = 0, hiredCount = 0;
  for (const app of apps) {
    if (app.status === "applied") appliedCount++;
    else if (app.status === "screening") screeningCount++;
    else if (app.status === "interview") interviewCount++;
    else if (app.status === "offer") offerCount++;
    else if (app.status === "hired") hiredCount++;
  }

  res.json({
    totalApplications: apps.length,
    appliedCount,
    screeningCount,
    interviewCount,
    offerCount,
    hiredCount,
  });
});

router.get("/candidate/applications", async (req, res): Promise<void> => {
  const candidateId = Number(req.query["candidateId"]) || 1;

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
    .where(eq(applicationsTable.candidateId, candidateId))
    .orderBy(desc(applicationsTable.appliedAt));

  res.json(applications);
});

export default router;
