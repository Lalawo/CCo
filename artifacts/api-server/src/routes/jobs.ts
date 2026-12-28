import { Router, type IRouter } from "express";
import { eq, ilike, and, count, desc, inArray } from "drizzle-orm";
import { db, jobsTable, companiesTable, schoolsTable, applicationsTable } from "@workspace/db";
import {
  CreateJobBody,
  GetJobParams,
  UpdateJobBody,
  UpdateJobParams,
  DeleteJobParams,
  ListJobsQueryParams,
} from "@workspace/api-zod";
import { publicJobCondition } from "../services/job-visibility";

const router: IRouter = Router();

router.get("/jobs", async (req, res): Promise<void> => {
  const query = ListJobsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { search, industry, province, type, limit = 20, offset = 0 } = query.data;

  const conditions = [publicJobCondition];
  if (search) conditions.push(ilike(jobsTable.title, `%${search}%`));
  if (industry) conditions.push(eq(jobsTable.industry, industry));
  if (province) conditions.push(eq(jobsTable.province, province));
  if (type) conditions.push(eq(jobsTable.jobType, type));

  const jobs = await db
    .select({
      id: jobsTable.id,
      title: jobsTable.title,
      companyId: jobsTable.companyId,
      companyName: companiesTable.name,
      companyLogo: companiesTable.logo,
      schoolId: jobsTable.schoolId,
      schoolName: schoolsTable.name,
      schoolLogo: schoolsTable.logo,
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
    .leftJoin(schoolsTable, eq(jobsTable.schoolId, schoolsTable.id))
    .where(and(...conditions))
    .limit(limit ?? 20)
    .offset(offset ?? 0)
    .orderBy(desc(jobsTable.createdAt));

  // Only the postings on this page: grouping the whole table made every list slower as applications grew.
  const applicationCounts = jobs.length ? await db.select({
    jobId: applicationsTable.jobId,
    value: count(),
  }).from(applicationsTable).where(inArray(applicationsTable.jobId, jobs.map((job) => job.id))).groupBy(applicationsTable.jobId) : [];
  const applicationCountByJob = new Map(applicationCounts.map(row => [row.jobId, Number(row.value)]));
  const jobsWithCount = jobs.map(job => ({
    ...job,
    applicationCount: applicationCountByJob.get(job.id) ?? 0,
  }));

  res.json(jobsWithCount);
});

router.post("/jobs", async (req, res): Promise<void> => {
  const parsed = CreateJobBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  if ((parsed.data.companyId == null) === (parsed.data.schoolId == null)) {
    res.status(400).json({ error: "Tin tuyển dụng phải thuộc một doanh nghiệp hoặc một trường học" });
    return;
  }
  const [job] = await db.insert(jobsTable).values(parsed.data).returning();
  const [company] = job.companyId ? await db.select().from(companiesTable).where(eq(companiesTable.id, job.companyId)) : [];
  const [school] = job.schoolId ? await db.select().from(schoolsTable).where(eq(schoolsTable.id, job.schoolId)) : [];
  res.status(201).json({ ...job, companyName: company?.name ?? null, companyLogo: company?.logo ?? null, schoolName: school?.name ?? null, schoolLogo: school?.logo ?? null, applicationCount: 0 });
});

router.get("/jobs/:id", async (req, res): Promise<void> => {
  const params = GetJobParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [job] = await db
    .select({
      id: jobsTable.id,
      title: jobsTable.title,
      companyId: jobsTable.companyId,
      companyName: companiesTable.name,
      companyLogo: companiesTable.logo,
      schoolId: jobsTable.schoolId,
      schoolName: schoolsTable.name,
      schoolLogo: schoolsTable.logo,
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
    .leftJoin(schoolsTable, eq(jobsTable.schoolId, schoolsTable.id))
    .where(and(eq(jobsTable.id, params.data.id), publicJobCondition));

  if (!job) {
    res.status(404).json({ error: "Job not found" });
    return;
  }
  const [appCount] = await db.select({ count: count() }).from(applicationsTable).where(eq(applicationsTable.jobId, params.data.id));
  res.json({ ...job, applicationCount: Number(appCount?.count ?? 0) });
});

router.patch("/jobs/:id", async (req, res): Promise<void> => {
  const params = UpdateJobParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateJobBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [updated] = await db.update(jobsTable).set(parsed.data).where(eq(jobsTable.id, params.data.id)).returning();
  if (!updated) {
    res.status(404).json({ error: "Job not found" });
    return;
  }
  const [company] = updated.companyId ? await db.select().from(companiesTable).where(eq(companiesTable.id, updated.companyId)) : [];
  const [school] = updated.schoolId ? await db.select().from(schoolsTable).where(eq(schoolsTable.id, updated.schoolId)) : [];
  const [appCount] = await db.select({ count: count() }).from(applicationsTable).where(eq(applicationsTable.jobId, updated.id));
  res.json({ ...updated, companyName: company?.name ?? null, companyLogo: company?.logo ?? null, schoolName: school?.name ?? null, schoolLogo: school?.logo ?? null, applicationCount: Number(appCount?.count ?? 0) });
});

router.delete("/jobs/:id", async (req, res): Promise<void> => {
  const params = DeleteJobParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [deleted] = await db.delete(jobsTable).where(eq(jobsTable.id, params.data.id)).returning();
  if (!deleted) {
    res.status(404).json({ error: "Job not found" });
    return;
  }
  res.sendStatus(204);
});

export default router;
