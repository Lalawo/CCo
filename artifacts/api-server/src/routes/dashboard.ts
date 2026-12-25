import { Router, type IRouter } from "express";
import { and, eq, count, gte, sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { db, jobsTable, internshipsTable, companiesTable, schoolsTable, candidatesTable, applicationsTable, careerFairsTable } from "@workspace/db";
import {
  GetRecentJobsQueryParams,
  GetRecentCompaniesQueryParams,
} from "@workspace/api-zod";
import { publicInternshipCondition, publicJobCondition } from "../services/job-visibility";

const router: IRouter = Router();
const notSample = (companyId: AnyPgColumn) => sql`not exists (select 1 from companies sc where sc.id = ${companyId} and sc.is_sample)`;

router.get("/dashboard/stats", async (_req, res): Promise<void> => {
  // Fictional sample companies and their postings are not counted.
  const [jobs] = await db.select({ count: count() }).from(jobsTable).where(and(publicJobCondition, notSample(jobsTable.companyId)));
  const [internships] = await db.select({ count: count() }).from(internshipsTable).where(and(publicInternshipCondition, notSample(internshipsTable.companyId)));
  const [companies] = await db.select({ count: count() }).from(companiesTable).where(eq(companiesTable.isSample, false));
  const [schools] = await db.select({ count: count() }).from(schoolsTable);
  // People who signed up as candidates or students, plus older candidate records that have no account yet.
  const { rows: [candidates] } = await db.execute<{ count: number }>(sql`select (
      (select count(*) from candidate_profiles cp join users u on u.id = cp.user_id where u.deleted_at is null and u.account_type is distinct from 'employer')
      + (select count(*) from ${candidatesTable} c where not exists (select 1 from users u where lower(u.email) = lower(c.email)))
    )::int as count`);
  const [applications] = await db.select({ count: count() }).from(applicationsTable);
  const [fairs] = await db.select({ count: count() }).from(careerFairsTable).where(eq(careerFairsTable.status, "upcoming"));

  res.json({
    totalJobs: Number(jobs?.count ?? 0),
    totalInternships: Number(internships?.count ?? 0),
    totalCompanies: Number(companies?.count ?? 0),
    totalSchools: Number(schools?.count ?? 0),
    totalCandidates: Number(candidates?.count ?? 0),
    totalApplications: Number(applications?.count ?? 0),
    activeCareerFairs: Number(fairs?.count ?? 0),
  });
});

router.get("/dashboard/recent-jobs", async (req, res): Promise<void> => {
  const query = GetRecentJobsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const limit = query.data.limit ?? 6;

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
    .where(publicJobCondition)
    .limit(limit)
    .orderBy(sql`${jobsTable.createdAt} DESC`);

  res.json(jobs.map(j => ({ ...j, applicationCount: 0 })));
});

router.get("/dashboard/recent-companies", async (req, res): Promise<void> => {
  const query = GetRecentCompaniesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const limit = query.data.limit ?? 6;

  const companies = await db
    .select({
      id: companiesTable.id,
      name: companiesTable.name,
      industry: companiesTable.industry,
      province: companiesTable.province,
      website: companiesTable.website,
      logo: companiesTable.logo,
      coverImage: companiesTable.coverImage,
      description: companiesTable.description,
      size: companiesTable.size,
      status: companiesTable.status,
      createdAt: companiesTable.createdAt,
    })
    .from(companiesTable)
    .limit(limit)
    .orderBy(sql`${companiesTable.createdAt} DESC`);

  res.json(companies.map(c => ({ ...c, openJobCount: 0 })));
});

router.get("/dashboard/application-pipeline", async (_req, res): Promise<void> => {
  const stages = ["applied", "screening", "interview", "offer", "hired"];
  const pipeline: Record<string, number> = {};

  for (const stage of stages) {
    const [result] = await db.select({ count: count() }).from(applicationsTable).where(eq(applicationsTable.status, stage));
    pipeline[stage] = Number(result?.count ?? 0);
  }

  res.json(pipeline);
});

router.get("/dashboard/upcoming-career-fairs", async (_req, res): Promise<void> => {
  const today = new Date().toISOString().split("T")[0];
  const fairs = await db
    .select()
    .from(careerFairsTable)
    .where(gte(careerFairsTable.startDate, today))
    .orderBy(careerFairsTable.startDate)
    .limit(5);
  res.json(fairs);
});

export default router;
