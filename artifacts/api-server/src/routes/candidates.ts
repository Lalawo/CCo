import { Router, type IRouter } from "express";
import { eq, ilike, and, gte } from "drizzle-orm";
import { db, candidatesTable, schoolsTable } from "@workspace/db";
import {
  CreateCandidateBody,
  GetCandidateParams,
  UpdateCandidateBody,
  UpdateCandidateParams,
  ListCandidatesQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/candidates", async (req, res): Promise<void> => {
  const query = ListCandidatesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { search, major, experienceYears, limit = 20, offset = 0 } = query.data;

  const conditions = [];
  if (search) conditions.push(ilike(candidatesTable.fullName, `%${search}%`));
  if (major) conditions.push(eq(candidatesTable.major, major));
  if (experienceYears != null) conditions.push(gte(candidatesTable.experienceYears, experienceYears));

  const candidates = await db
    .select({
      id: candidatesTable.id,
      fullName: candidatesTable.fullName,
      email: candidatesTable.email,
      avatar: candidatesTable.avatar,
      major: candidatesTable.major,
      schoolId: candidatesTable.schoolId,
      schoolName: schoolsTable.name,
      gpa: candidatesTable.gpa,
      experienceYears: candidatesTable.experienceYears,
      currentTitle: candidatesTable.currentTitle,
      salaryExpectation: candidatesTable.salaryExpectation,
      skills: candidatesTable.skills,
      bio: candidatesTable.bio,
      status: candidatesTable.status,
      createdAt: candidatesTable.createdAt,
    })
    .from(candidatesTable)
    .leftJoin(schoolsTable, eq(candidatesTable.schoolId, schoolsTable.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .limit(limit ?? 20)
    .offset(offset ?? 0)
    .orderBy(candidatesTable.createdAt);

  res.json(candidates);
});

router.post("/candidates", async (req, res): Promise<void> => {
  const parsed = CreateCandidateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [candidate] = await db.insert(candidatesTable).values(parsed.data).returning();
  res.status(201).json({ ...candidate, schoolName: null });
});

router.get("/candidates/:id", async (req, res): Promise<void> => {
  const params = GetCandidateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [candidate] = await db
    .select({
      id: candidatesTable.id,
      fullName: candidatesTable.fullName,
      email: candidatesTable.email,
      avatar: candidatesTable.avatar,
      major: candidatesTable.major,
      schoolId: candidatesTable.schoolId,
      schoolName: schoolsTable.name,
      gpa: candidatesTable.gpa,
      experienceYears: candidatesTable.experienceYears,
      currentTitle: candidatesTable.currentTitle,
      salaryExpectation: candidatesTable.salaryExpectation,
      skills: candidatesTable.skills,
      bio: candidatesTable.bio,
      status: candidatesTable.status,
      createdAt: candidatesTable.createdAt,
    })
    .from(candidatesTable)
    .leftJoin(schoolsTable, eq(candidatesTable.schoolId, schoolsTable.id))
    .where(eq(candidatesTable.id, params.data.id));

  if (!candidate) {
    res.status(404).json({ error: "Candidate not found" });
    return;
  }
  res.json(candidate);
});

router.patch("/candidates/:id", async (req, res): Promise<void> => {
  const params = UpdateCandidateParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const parsed = UpdateCandidateBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [updated] = await db
    .update(candidatesTable)
    .set(parsed.data)
    .where(eq(candidatesTable.id, params.data.id))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Candidate not found" });
    return;
  }
  res.json({ ...updated, schoolName: null });
});

export default router;
