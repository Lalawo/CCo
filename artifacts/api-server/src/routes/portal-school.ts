import { Router, type IRouter } from "express";
import { eq, and, ilike, desc, count, ne } from "drizzle-orm";
import {
  db, schoolsTable, candidatesTable, internshipsTable,
  companiesTable, careerFairsTable, jobsTable, applicationsTable,
} from "@workspace/db";
import { CreateJobBody, UpdateJobBody } from "@workspace/api-zod";
import { admissionInquiriesTable, admissionSeasonsTable } from "@workspace/db/schema";
import type { AdmissionMethod, AdmissionMilestone } from "@workspace/db/schema";
import { z } from "zod/v4";

const router: IRouter = Router();
const admissionInquiryBody = z.object({
  name: z.string().trim().min(1).max(160),
  phone: z.string().trim().min(8).max(32).refine((value) =>
    /^\+?[\d().\s-]+$/.test(value) && value.replace(/\D/g, "").length >= 8 &&
    value.replace(/\D/g, "").length <= 15,
  ),
  email: z.union([z.string().trim().max(254).email(), z.literal(""), z.null()]).optional(),
  interest: z.union([z.string().trim().max(200), z.null()]).optional(),
  note: z.union([z.string().trim().max(1500), z.null()]).optional(),
});

function getPortalSchoolId(selector: unknown): number {
  if (!selector || typeof selector !== "object") {
    throw new Error("Cần cung cấp schoolId cụ thể; không dùng trường mặc định.");
  }
  const raw = (selector as Record<string, unknown>).schoolId;
  const schoolId = typeof raw === "string" && /^[1-9]\d*$/.test(raw)
    ? Number(raw)
    : typeof raw === "number" ? raw : NaN;
  if (!Number.isSafeInteger(schoolId) || schoolId <= 0) {
    throw new Error("Cần cung cấp schoolId cụ thể; không dùng trường mặc định.");
  }
  return schoolId;
}

router.get("/school/jobs", async (req, res): Promise<void> => {
  const schoolId = getPortalSchoolId(req.query);
  const rows = await db.select({
    id: jobsTable.id,
    title: jobsTable.title,
    schoolId: jobsTable.schoolId,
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
    updatedAt: jobsTable.updatedAt,
  }).from(jobsTable).where(eq(jobsTable.schoolId, schoolId)).orderBy(desc(jobsTable.createdAt));
  const result = await Promise.all(rows.map(async row => {
    const [applications] = await db.select({ count: count() }).from(applicationsTable).where(eq(applicationsTable.jobId, row.id));
    return { ...row, applicationCount: Number(applications?.count ?? 0) };
  }));
  res.json(result);
});

router.post("/school/jobs", async (req, res): Promise<void> => {
  const schoolId = getPortalSchoolId({ schoolId: req.query["schoolId"] ?? req.body?.schoolId });
  const parsed = CreateJobBody.safeParse({ ...req.body, companyId: null, schoolId });
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [created] = await db.insert(jobsTable).values(parsed.data).returning();
  res.status(201).json({ ...created, applicationCount: 0 });
});

router.put("/school/jobs/:id", async (req, res): Promise<void> => {
  const schoolId = getPortalSchoolId({ schoolId: req.query["schoolId"] ?? req.body?.schoolId });
  const id = Number(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const parsed = UpdateJobBody.safeParse(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: parsed.success ? "ID không hợp lệ" : parsed.error.message });
    return;
  }
  const [updated] = await db.update(jobsTable).set({ ...parsed.data, updatedAt: new Date() })
    .where(and(eq(jobsTable.id, id), eq(jobsTable.schoolId, schoolId))).returning();
  if (!updated) {
    res.status(404).json({ error: "Không tìm thấy tin tuyển dụng" });
    return;
  }
  res.json(updated);
});

router.delete("/school/jobs/:id", async (req, res): Promise<void> => {
  const schoolId = getPortalSchoolId({ schoolId: req.query["schoolId"] ?? req.body?.schoolId });
  const id = Number(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ error: "ID không hợp lệ" });
    return;
  }
  const [deleted] = await db.delete(jobsTable)
    .where(and(eq(jobsTable.id, id), eq(jobsTable.schoolId, schoolId))).returning();
  if (!deleted) {
    res.status(404).json({ error: "Không tìm thấy tin tuyển dụng" });
    return;
  }
  res.sendStatus(204);
});

router.get("/admissions", async (_req, res): Promise<void> => {
  const rows = await db.select({
    id: admissionSeasonsTable.id,
    schoolId: admissionSeasonsTable.schoolId,
    schoolName: schoolsTable.name,
    schoolCode: schoolsTable.code,
    schoolLogo: schoolsTable.logo,
    province: schoolsTable.province,
    address: schoolsTable.address,
    website: schoolsTable.website,
    description: schoolsTable.description,
    studentCount: schoolsTable.studentCount,
    contactName: schoolsTable.contactName,
    contactPhone: schoolsTable.contactPhone,
    seasonName: admissionSeasonsTable.name,
    status: admissionSeasonsTable.status,
    quota: admissionSeasonsTable.quota,
    applied: admissionSeasonsTable.applied,
    passed1: admissionSeasonsTable.passed1,
    passed2: admissionSeasonsTable.passed2,
    enrolled: admissionSeasonsTable.enrolled,
    startDate: admissionSeasonsTable.startDate,
    endDate: admissionSeasonsTable.endDate,
    methods: admissionSeasonsTable.methods,
    timeline: admissionSeasonsTable.timeline,
  }).from(admissionSeasonsTable)
    .innerJoin(schoolsTable, eq(admissionSeasonsTable.schoolId, schoolsTable.id))
    .where(eq(admissionSeasonsTable.status, "active"))
    .orderBy(schoolsTable.name);
  res.json(rows);
});

router.get("/admissions/:schoolId", async (req, res): Promise<void> => {
  const schoolId = Number(Array.isArray(req.params.schoolId) ? req.params.schoolId[0] : req.params.schoolId);
  if (!Number.isInteger(schoolId) || schoolId <= 0) {
    res.status(400).json({ error: "ID trường không hợp lệ" });
    return;
  }
  const [row] = await db.select({
    id: admissionSeasonsTable.id,
    schoolId: admissionSeasonsTable.schoolId,
    schoolName: schoolsTable.name,
    schoolCode: schoolsTable.code,
    schoolLogo: schoolsTable.logo,
    province: schoolsTable.province,
    address: schoolsTable.address,
    website: schoolsTable.website,
    description: schoolsTable.description,
    studentCount: schoolsTable.studentCount,
    contactName: schoolsTable.contactName,
    contactPhone: schoolsTable.contactPhone,
    seasonName: admissionSeasonsTable.name,
    status: admissionSeasonsTable.status,
    quota: admissionSeasonsTable.quota,
    applied: admissionSeasonsTable.applied,
    passed1: admissionSeasonsTable.passed1,
    passed2: admissionSeasonsTable.passed2,
    enrolled: admissionSeasonsTable.enrolled,
    startDate: admissionSeasonsTable.startDate,
    endDate: admissionSeasonsTable.endDate,
    methods: admissionSeasonsTable.methods,
    timeline: admissionSeasonsTable.timeline,
  }).from(admissionSeasonsTable)
    .innerJoin(schoolsTable, eq(admissionSeasonsTable.schoolId, schoolsTable.id))
    .where(and(eq(admissionSeasonsTable.schoolId, schoolId), eq(admissionSeasonsTable.status, "active")));
  if (!row) {
    res.status(404).json({ error: "Không tìm thấy thông tin tuyển sinh" });
    return;
  }
  res.json(row);
});

router.post("/admissions/:schoolId/inquiries", async (req, res): Promise<void> => {
  const schoolId = Number(Array.isArray(req.params.schoolId) ? req.params.schoolId[0] : req.params.schoolId);
  const parsed = admissionInquiryBody.safeParse(req.body);
  if (!Number.isInteger(schoolId) || schoolId <= 0 || !parsed.success) {
    res.status(400).json({ error: "Họ tên, số điện thoại hoặc trường không hợp lệ" });
    return;
  }
  const { name, phone } = parsed.data;
  const email = parsed.data.email || null;
  const interest = parsed.data.interest || null;
  const note = parsed.data.note || null;
  const [season] = await db.select({ id: admissionSeasonsTable.id })
    .from(admissionSeasonsTable)
    .where(and(eq(admissionSeasonsTable.schoolId, schoolId), eq(admissionSeasonsTable.status, "active")));
  if (!season) {
    res.status(404).json({ error: "Trường chưa có mùa tuyển sinh đang hoạt động" });
    return;
  }
  const [created] = await db.insert(admissionInquiriesTable).values({
    schoolId, seasonId: season.id, name, phone, email, interest, note,
  }).returning();
  res.status(201).json(created);
});

type AdmissionSeasonInput = {
  schoolId: number;
  name: string;
  status: "draft" | "active" | "completed";
  quota: number;
  applied: number;
  passed1: number;
  passed2: number;
  enrolled: number;
  startDate: string;
  endDate: string;
  methods: AdmissionMethod[];
  timeline: AdmissionMilestone[];
};

function parseAdmissionSeasonBody(body: unknown):
  | { success: true; data: AdmissionSeasonInput }
  | { success: false; error: string } {
  if (!body || typeof body !== "object") return { success: false, error: "Dữ liệu không hợp lệ" };
  const value = body as Record<string, unknown>;
  const schoolId = Number(value.schoolId);
  const name = typeof value.name === "string" ? value.name.trim() : "";
  const status = value.status;
  const datePattern = /^\d{4}-\d{2}-\d{2}$/;
  const startDate = typeof value.startDate === "string" ? value.startDate : "";
  const endDate = typeof value.endDate === "string" ? value.endDate : "";
  const numberFields = ["quota", "applied", "passed1", "passed2", "enrolled"] as const;
  const numbers = Object.fromEntries(numberFields.map(field => [field, Number(value[field])])) as Record<(typeof numberFields)[number], number>;
  const methods = Array.isArray(value.methods) ? value.methods : [];
  const timeline = Array.isArray(value.timeline) ? value.timeline : [];
  if (!Number.isInteger(schoolId) || schoolId <= 0 || !name || !["draft", "active", "completed"].includes(String(status))) {
    return { success: false, error: "Tên, trường hoặc trạng thái không hợp lệ" };
  }
  if (!numberFields.every(field => Number.isInteger(numbers[field]) && numbers[field] >= 0)) {
    return { success: false, error: "Các số liệu tuyển sinh phải là số nguyên không âm" };
  }
  if (!datePattern.test(startDate) || !datePattern.test(endDate) || endDate < startDate) {
    return { success: false, error: "Khoảng ngày tuyển sinh không hợp lệ" };
  }
  const validMethods = methods.every(item => {
    const row = item as Record<string, unknown>;
    return typeof row.method === "string" && row.method.trim() &&
      Number.isInteger(Number(row.quota)) && Number(row.quota) >= 0 &&
      Number.isInteger(Number(row.enrolled)) && Number(row.enrolled) >= 0 &&
      ["completed", "ongoing", "upcoming"].includes(String(row.status));
  });
  const validTimeline = timeline.every(item => {
    const row = item as Record<string, unknown>;
    return typeof row.event === "string" && row.event.trim() &&
      typeof row.date === "string" && datePattern.test(row.date) &&
      typeof row.done === "boolean";
  });
  if (!validMethods || !validTimeline) return { success: false, error: "Phương thức hoặc lịch trình không hợp lệ" };
  return {
    success: true,
    data: {
      schoolId,
      name,
      status: status as AdmissionSeasonInput["status"],
      ...numbers,
      startDate,
      endDate,
      methods: methods as AdmissionMethod[],
      timeline: timeline as AdmissionMilestone[],
    },
  };
}

router.get("/school/admissions", async (req, res): Promise<void> => {
  const schoolId = getPortalSchoolId(req.query);
  const seasons = await db
    .select()
    .from(admissionSeasonsTable)
    .where(eq(admissionSeasonsTable.schoolId, schoolId))
    .orderBy(desc(admissionSeasonsTable.startDate));
  res.json(seasons);
});

router.post("/school/admissions", async (req, res): Promise<void> => {
  const parsed = parseAdmissionSeasonBody(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error });
    return;
  }
  const data = { ...parsed.data, schoolId: getPortalSchoolId(req.body) };
  const created = await db.transaction(async tx => {
    if (data.status === "active") {
      await tx.update(admissionSeasonsTable)
        .set({ status: "completed" })
        .where(and(eq(admissionSeasonsTable.schoolId, data.schoolId), eq(admissionSeasonsTable.status, "active")));
    }
    const [row] = await tx.insert(admissionSeasonsTable).values(data).returning();
    return row;
  });
  res.status(201).json(created);
});

router.put("/school/admissions/:id", async (req, res): Promise<void> => {
  const id = Number(Array.isArray(req.params.id) ? req.params.id[0] : req.params.id);
  const parsed = parseAdmissionSeasonBody(req.body);
  if (!Number.isInteger(id) || id <= 0 || !parsed.success) {
    res.status(400).json({ error: parsed.success ? "ID không hợp lệ" : parsed.error });
    return;
  }
  const data = { ...parsed.data, schoolId: getPortalSchoolId(req.body) };
  const updated = await db.transaction(async tx => {
    const [target] = await tx.select({ id: admissionSeasonsTable.id })
      .from(admissionSeasonsTable)
      .where(and(eq(admissionSeasonsTable.id, id), eq(admissionSeasonsTable.schoolId, data.schoolId)));
    if (!target) return null;
    if (data.status === "active") {
      await tx.update(admissionSeasonsTable)
        .set({ status: "completed" })
        .where(and(
          eq(admissionSeasonsTable.schoolId, data.schoolId),
          eq(admissionSeasonsTable.status, "active"),
          ne(admissionSeasonsTable.id, id),
        ));
    }
    const [row] = await tx.update(admissionSeasonsTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(admissionSeasonsTable.id, id))
      .returning();
    return row;
  });
  if (!updated) {
    res.status(404).json({ error: "Không tìm thấy mùa tuyển sinh" });
    return;
  }
  res.json(updated);
});

router.get("/school/stats", async (req, res): Promise<void> => {
  const schoolId = getPortalSchoolId(req.query);

  const [studentsRow] = await db
    .select({ count: count() })
    .from(candidatesTable)
    .where(eq(candidatesTable.schoolId, schoolId));

  const [internshipsRow] = await db
    .select({ count: count() })
    .from(internshipsTable)
    .where(and(eq(internshipsTable.schoolId, schoolId), eq(internshipsTable.status, "active")));

  const partnerRows = await db
    .selectDistinct({ companyId: internshipsTable.companyId })
    .from(internshipsTable)
    .where(eq(internshipsTable.schoolId, schoolId));

  const [fairsRow] = await db
    .select({ count: count() })
    .from(careerFairsTable)
    .where(eq(careerFairsTable.status, "upcoming"));

  res.json({
    totalStudents: Number(studentsRow?.count ?? 0),
    activeInternships: Number(internshipsRow?.count ?? 0),
    partnerCompanies: partnerRows.length,
    upcomingCareerFairs: Number(fairsRow?.count ?? 0),
  });
});

router.get("/school/students", async (req, res): Promise<void> => {
  const schoolId = getPortalSchoolId(req.query);
  const search = req.query["search"] as string | undefined;
  const limit = Number(req.query["limit"]) || 20;
  const offset = Number(req.query["offset"]) || 0;

  const conditions = [eq(candidatesTable.schoolId, schoolId)];
  if (search) conditions.push(ilike(candidatesTable.fullName, `%${search}%`));

  const students = await db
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
    .where(and(...conditions))
    .orderBy(desc(candidatesTable.createdAt))
    .limit(limit)
    .offset(offset);

  res.json(students);
});

router.get("/school/internships", async (req, res): Promise<void> => {
  const schoolId = getPortalSchoolId(req.query);
  const status = req.query["status"] as string | undefined;

  const conditions = [eq(internshipsTable.schoolId, schoolId)];
  if (status) conditions.push(eq(internshipsTable.status, status));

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
    .orderBy(desc(internshipsTable.createdAt));

  const withCount = await Promise.all(
    internships.map(async (i) => ({ ...i, applicationCount: 0 }))
  );

  res.json(withCount);
});

export default router;
