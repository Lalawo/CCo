import { Router, type IRouter } from "express";
import { eq, ilike, and, count, inArray } from "drizzle-orm";
import { db, internshipsTable, companiesTable, applicationsTable } from "@workspace/db";
import {
  CreateInternshipBody,
  GetInternshipParams,
  ListInternshipsQueryParams,
} from "@workspace/api-zod";
import { publicInternshipCondition } from "../services/job-visibility";

const router: IRouter = Router();

router.get("/internships", async (req, res): Promise<void> => {
  const query = ListInternshipsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { search, industry, province, limit = 20, offset = 0 } = query.data;

  const conditions = [publicInternshipCondition];
  if (search) conditions.push(ilike(internshipsTable.title, `%${search}%`));
  if (industry) conditions.push(eq(internshipsTable.industry, industry));
  if (province) conditions.push(eq(internshipsTable.province, province));

  const internships = await db
    .select({
      id: internshipsTable.id,
      title: internshipsTable.title,
      companyId: internshipsTable.companyId,
      companyName: companiesTable.name,
      companyLogo: companiesTable.logo,
      schoolId: internshipsTable.schoolId,
      location: internshipsTable.location,
      province: internshipsTable.province,
      industry: internshipsTable.industry,
      duration: internshipsTable.duration,
      stipend: internshipsTable.stipend,
      description: internshipsTable.description,
      requirements: internshipsTable.requirements,
      status: internshipsTable.status,
      createdAt: internshipsTable.createdAt,
    })
    .from(internshipsTable)
    .leftJoin(companiesTable, eq(internshipsTable.companyId, companiesTable.id))
    .where(and(...conditions))
    .limit(limit ?? 20)
    .offset(offset ?? 0)
    .orderBy(internshipsTable.createdAt);

  // One query for the whole page instead of one per internship.
  const applicationCounts = internships.length ? await db.select({ jobId: applicationsTable.jobId, value: count() })
    .from(applicationsTable).where(inArray(applicationsTable.jobId, internships.map((i) => i.id))).groupBy(applicationsTable.jobId) : [];
  const countOf = new Map(applicationCounts.map((row) => [row.jobId, Number(row.value)]));
  const internshipsWithCount = internships.map((i) => ({ ...i, applicationCount: countOf.get(i.id) ?? 0 }));

  res.json(internshipsWithCount);
});

router.post("/internships", async (req, res): Promise<void> => {
  const parsed = CreateInternshipBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [internship] = await db.insert(internshipsTable).values(parsed.data).returning();
  const [company] = await db.select().from(companiesTable).where(eq(companiesTable.id, internship.companyId));
  res.status(201).json({ ...internship, companyName: company?.name ?? "", companyLogo: company?.logo ?? null, applicationCount: 0 });
});

router.get("/internships/:id", async (req, res): Promise<void> => {
  const params = GetInternshipParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [internship] = await db
    .select({
      id: internshipsTable.id,
      title: internshipsTable.title,
      companyId: internshipsTable.companyId,
      companyName: companiesTable.name,
      companyLogo: companiesTable.logo,
      schoolId: internshipsTable.schoolId,
      location: internshipsTable.location,
      province: internshipsTable.province,
      industry: internshipsTable.industry,
      duration: internshipsTable.duration,
      stipend: internshipsTable.stipend,
      description: internshipsTable.description,
      requirements: internshipsTable.requirements,
      status: internshipsTable.status,
      createdAt: internshipsTable.createdAt,
    })
    .from(internshipsTable)
    .leftJoin(companiesTable, eq(internshipsTable.companyId, companiesTable.id))
    .where(eq(internshipsTable.id, params.data.id));

  if (!internship) {
    res.status(404).json({ error: "Internship not found" });
    return;
  }
  const [appCount] = await db.select({ count: count() }).from(applicationsTable).where(eq(applicationsTable.jobId, params.data.id));
  res.json({ ...internship, applicationCount: Number(appCount?.count ?? 0) });
});

export default router;
