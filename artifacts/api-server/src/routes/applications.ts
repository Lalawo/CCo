import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, applicationsTable, candidatesTable, jobsTable, companiesTable } from "@workspace/db";
import {
  CreateApplicationBody,
  GetApplicationParams,
  UpdateApplicationBody,
  UpdateApplicationParams,
  ListApplicationsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

async function enrichApplication(app: typeof applicationsTable.$inferSelect) {
  const [candidate] = await db.select().from(candidatesTable).where(eq(candidatesTable.id, app.candidateId));
  const [job] = await db.select({
    title: jobsTable.title,
    companyName: companiesTable.name,
  }).from(jobsTable).leftJoin(companiesTable, eq(jobsTable.companyId, companiesTable.id)).where(eq(jobsTable.id, app.jobId));

  return {
    id: app.id,
    candidateId: app.candidateId,
    candidateName: candidate?.fullName ?? "Unknown",
    candidateAvatar: candidate?.avatar ?? null,
    jobId: app.jobId,
    jobTitle: job?.title ?? "Unknown",
    companyName: job?.companyName ?? "Unknown",
    type: app.type,
    status: app.status,
    note: app.note,
    appliedAt: app.appliedAt,
    updatedAt: app.updatedAt,
  };
}

router.get("/applications", async (req, res): Promise<void> => {
  const query = ListApplicationsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { jobId, candidateId, status, limit = 20, offset = 0 } = query.data;

  const conditions = [];
  if (jobId != null) conditions.push(eq(applicationsTable.jobId, jobId));
  if (candidateId != null) conditions.push(eq(applicationsTable.candidateId, candidateId));
  if (status) conditions.push(eq(applicationsTable.status, status));

  const apps = await db
    .select()
    .from(applicationsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .limit(limit ?? 20)
    .offset(offset ?? 0)
    .orderBy(applicationsTable.appliedAt);

  const enriched = await Promise.all(apps.map(enrichApplication));
  res.json(enriched);
});

router.post("/applications", async (req, res): Promise<void> => {
  const parsed = CreateApplicationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [sample] = await db.select({ id: jobsTable.id }).from(jobsTable).innerJoin(companiesTable, eq(companiesTable.id, jobsTable.companyId))
    .where(and(eq(jobsTable.id, parsed.data.jobId), eq(companiesTable.isSample, true)));
  if (sample) {
    res.status(409).json({ error: "Đây là tin mẫu để minh họa, không nhận hồ sơ ứng tuyển." });
    return;
  }
  const [app] = await db.insert(applicationsTable).values(parsed.data).returning();
  const enriched = await enrichApplication(app);
  res.status(201).json(enriched);
});

router.get("/applications/:id", async (req, res): Promise<void> => {
  const params = GetApplicationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [app] = await db.select().from(applicationsTable).where(eq(applicationsTable.id, params.data.id));
  if (!app) {
    res.status(404).json({ error: "Application not found" });
    return;
  }
  res.json(await enrichApplication(app));
});

router.patch("/applications/:id", async (req, res): Promise<void> => {
  const params = UpdateApplicationParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateApplicationBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [updated] = await db
    .update(applicationsTable)
    .set(parsed.data)
    .where(eq(applicationsTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Application not found" });
    return;
  }
  res.json(await enrichApplication(updated));
});

export default router;
