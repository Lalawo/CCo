import { Router, type IRouter } from "express";
import { asc, eq, ilike, and, or, sql } from "drizzle-orm";
import { db, schoolsTable } from "@workspace/db";
import {
  CreateSchoolBody,
  GetSchoolParams,
  ListSchoolsQueryParams,
  UpdateSchoolBody,
  UpdateSchoolParams,
} from "@workspace/api-zod";

const router: IRouter = Router();
const schoolPublicSelection = {
  id: schoolsTable.id,
  name: schoolsTable.name,
  code: schoolsTable.code,
  region: schoolsTable.region,
  taxCode: schoolsTable.taxCode,
  province: schoolsTable.province,
  address: schoolsTable.address,
  website: schoolsTable.website,
  logo: schoolsTable.logo,
  coverImage: schoolsTable.coverImage,
  description: schoolsTable.description,
  type: schoolsTable.type,
  ownership: schoolsTable.ownership,
  trainingField: schoolsTable.trainingField,
  establishedYear: schoolsTable.establishedYear,
  studentCount: schoolsTable.studentCount,
  studentCountNote: schoolsTable.studentCountNote,
  contactName: schoolsTable.contactName,
  contactPhone: schoolsTable.contactPhone,
  faculties: schoolsTable.faculties,
  businessPartnerships: schoolsTable.businessPartnerships,
  verificationSource: schoolsTable.verificationSource,
  verificationDate: schoolsTable.verificationDate,
  verificationLevel: schoolsTable.verificationLevel,
  createdAt: schoolsTable.createdAt,
  updatedAt: schoolsTable.updatedAt,
};

router.get("/schools", async (req, res): Promise<void> => {
  const query = ListSchoolsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { search, province } = query.data;

  const conditions = [];
  if (search) conditions.push(or(ilike(schoolsTable.name, `%${search}%`), ilike(schoolsTable.code, search.trim())));
  if (province) conditions.push(eq(schoolsTable.province, province));

  const schools = await db
    .select(schoolPublicSelection)
    .from(schoolsTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(sql`(${schoolsTable.logo} is null or ${schoolsTable.logo} = '')`, asc(schoolsTable.createdAt), asc(schoolsTable.id)); // schools with a logo first

  res.json(schools.map(s => ({ ...s, partnerCompanyCount: 0 })));
});

router.post("/schools", async (req, res): Promise<void> => {
  const parsed = CreateSchoolBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [school] = await db.insert(schoolsTable).values(parsed.data).returning(schoolPublicSelection);
  res.status(201).json({ ...school, partnerCompanyCount: 0 });
});

router.get("/schools/:id", async (req, res): Promise<void> => {
  const params = GetSchoolParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [school] = await db.select(schoolPublicSelection).from(schoolsTable).where(eq(schoolsTable.id, params.data.id));
  if (!school) {
    res.status(404).json({ error: "School not found" });
    return;
  }
  res.json({ ...school, partnerCompanyCount: 0 });
});

router.put("/schools/:id", async (req, res): Promise<void> => {
  const params = UpdateSchoolParams.safeParse(req.params);
  const body = UpdateSchoolBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !params.success ? params.error.message : body.error?.message });
    return;
  }
  const [school] = await db
    .update(schoolsTable)
    .set({ ...body.data, updatedAt: new Date() })
    .where(eq(schoolsTable.id, params.data.id))
    .returning(schoolPublicSelection);
  if (!school) {
    res.status(404).json({ error: "School not found" });
    return;
  }
  res.json({ ...school, partnerCompanyCount: 0 });
});

export default router;
