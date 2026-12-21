import { Router, type IRouter, type Request, type Response } from "express";
import { and, count, desc, eq, inArray, isNull, ne } from "drizzle-orm";
import { z } from "zod/v4";
import {
  GetSchoolProfileParams,
  GetSchoolProfileResponse,
  UpdateSchoolProfileBody,
  UpdateSchoolProfileParams,
  UpdateSchoolProfileResponse,
} from "@workspace/api-zod";
import {
  admissionCyclesTable,
  admissionMethodsTable,
  admissionQuotasTable,
  auditLogsTable,
  db,
  programsTable,
  schoolCampusesTable,
  schoolContactsTable,
  schoolUnitsTable,
  schoolsTable,
} from "@workspace/db";
import { requireEducationAccess, type EducationRole } from "../middlewares/educationAccess";
import {
  findOrganizationCodeDuplicates,
  type OrganizationRecordKind,
} from "../lib/school-organization-import";

const router: IRouter = Router();
const idParams = z.object({ schoolId: z.coerce.number().int().positive() });
const cycleParams = idParams.extend({ cycleId: z.string().uuid() });
const quotaReviewParams = cycleParams.extend({ quotaId: z.string().uuid() });
const uuid = z.string().uuid();
const schoolProfileSelection = {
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
  profileVerificationStatus: schoolsTable.profileVerificationStatus,
  updatedAt: schoolsTable.updatedAt,
};
const verificationStatus = z.enum(["unverified", "verified", "needs_review"]);
const unitBody = z.object({
  unitCode: z.string().trim().min(1).max(50), unitName: z.string().trim().min(1).max(200),
  unitType: z.string().trim().min(1).max(80), status: z.string().trim().min(1).max(40),
  sourceReference: z.string().trim().max(1000).nullable(),
  verificationStatus,
  effectiveFrom: z.string().date().nullable(), effectiveTo: z.string().date().nullable(),
}).strict().superRefine((value, ctx) => {
  if (value.verificationStatus === "verified" && !value.sourceReference?.trim()) {
    ctx.addIssue({ code: "custom", path: ["sourceReference"], message: "Cần có nguồn tham chiếu để xác minh đơn vị." });
  }
});
const campusBody = z.object({
  name: z.string().trim().min(1).max(200),
  code: z.string().trim().max(50).nullable(),
  address: z.string().trim().max(500).nullable(),
  province: z.string().trim().max(160).nullable(),
  phone: z.string().trim().max(32).nullable(),
  website: z.string().trim().max(300).nullable(),
  sourceReference: z.string().trim().max(1000).nullable(),
  verificationStatus,
}).strict().superRefine((value, ctx) => {
  if (value.verificationStatus === "verified" && !value.sourceReference?.trim()) {
    ctx.addIssue({ code: "custom", path: ["sourceReference"], message: "Cần có nguồn tham chiếu để xác minh cơ sở." });
  }
});
const contactBody = z.object({
  contactType: z.string().trim().min(1).max(80),
  name: z.string().trim().min(1).max(160),
  title: z.string().trim().max(160).nullable(),
  email: z.union([z.string().trim().email().max(254), z.literal("")]).nullable().transform(value => value || null),
  phone: z.string().trim().max(32).nullable(),
  sourceReference: z.string().trim().max(1000).nullable(),
  verificationStatus,
}).strict().superRefine((value, ctx) => {
  if (value.verificationStatus === "verified" && !value.sourceReference?.trim()) {
    ctx.addIssue({ code: "custom", path: ["sourceReference"], message: "Cần có nguồn tham chiếu để xác minh đầu mối." });
  }
});
const entityIdParams = idParams.extend({ id: uuid });
const entityIdQuery = z.object({ id: uuid });
const organizationImportEnvelope = z.object({
  kind: z.enum(["campus", "unit"]),
  rowNumber: z.number().int().min(2),
  data: z.unknown(),
}).strict();
const organizationImportRequest = z.object({
  rows: z.array(z.unknown()).min(1).max(500),
}).strict();
const verificationStatusValue = z.enum(["unverified", "verified", "needs_review", "not_published"]);
const schoolVerificationStatus = z.enum(["unverified", "needs_review", "not_published"]);
const programBody = z.object({
  unitId: uuid.nullable().optional(), campusId: uuid.nullable().optional(),
  parentProgramId: uuid.nullable().optional(), hierarchyLevel: z.number().int().min(1).max(5).optional(),
  programCode: z.string().trim().min(1).max(80), programName: z.string().trim().min(1).max(250),
  catalogCode: z.string().trim().max(80).nullable().optional(),
  programVersion: z.string().trim().min(1).max(40).optional(),
  degreeLevel: z.string().min(1), trainingType: z.string().nullable().optional(),
  fieldCode: z.string().nullable().optional(), fieldName: z.string().nullable().optional(),
  status: z.string().min(1).optional(), effectiveFrom: z.string().nullable().optional(),
  effectiveTo: z.string().nullable().optional(), sourceUrl: z.string().url().nullable().optional(),
  sourceTitle: z.string().trim().max(250).nullable().optional(), sourceDate: z.string().date().nullable().optional(),
  verificationStatus: schoolVerificationStatus.optional(),
}).strict().superRefine((value, ctx) => {
  if ((value.hierarchyLevel ?? 4) === 1 && value.parentProgramId) {
    ctx.addIssue({ code: "custom", path: ["parentProgramId"], message: "Cấp lĩnh vực không thể có cấp cha." });
  }
  if (value.effectiveFrom && value.effectiveTo && value.effectiveFrom > value.effectiveTo) {
    ctx.addIssue({ code: "custom", path: ["effectiveTo"], message: "Ngày kết thúc phải sau ngày bắt đầu." });
  }
});
const programImportRow = z.object({
  programCode: z.string().trim().min(1).max(80),
  programName: z.string().trim().min(1).max(250),
  hierarchyLevel: z.coerce.number().int().min(1).max(5),
  catalogCode: z.string().trim().max(80).optional().default(""),
  parentProgramCode: z.string().trim().optional().default(""),
  parentProgramVersion: z.string().trim().optional().default(""),
  programVersion: z.string().trim().min(1).max(40).default("1"),
  unitId: z.union([z.string().uuid(), z.literal("")]).optional().default(""),
  campusId: z.union([z.string().uuid(), z.literal("")]).optional().default(""),
  degreeLevel: z.string().trim().min(1).max(80),
  effectiveFrom: z.union([z.string().date(), z.literal("")]).optional().default(""),
  effectiveTo: z.union([z.string().date(), z.literal("")]).optional().default(""),
  sourceUrl: z.union([z.string().url(), z.literal("")]).optional().default(""),
  sourceTitle: z.string().trim().max(250).optional().default(""),
  sourceDate: z.union([z.string().date(), z.literal("")]).optional().default(""),
}).strict();
const cycleBody = z.object({
  admissionYear: z.number().int().positive(), cycleName: z.string().min(1),
  status: z.string().min(1).optional(), source: z.string().nullable().optional(),
  sourceUrl: z.string().url().nullable().optional(), sourceDate: z.string().date().nullable().optional(),
  verificationStatus: schoolVerificationStatus.optional(),
  publishedAt: z.coerce.date().nullable().optional(),
}).strict();
const methodBody = z.object({
  methodCode: z.string().min(1), methodName: z.string().min(1),
  description: z.string().nullable().optional(), source: z.string().nullable().optional(),
  sourceUrl: z.string().url().nullable().optional(), sourceDate: z.string().date().nullable().optional(),
  verificationStatus: schoolVerificationStatus.optional(),
}).strict();
const quotaBody = z.object({
  programId: uuid, methodId: uuid, quota: z.number().int().min(0).nullable().optional(),
  minimumScore: z.number().min(0).nullable().optional(), thresholdType: z.string().nullable().optional(),
  combinationCode: z.string().trim().max(40).nullable().optional(),
  publicationScope: z.string().trim().max(300).nullable().optional(),
  tuitionAmount: z.number().min(0).nullable().optional(), tuitionPeriod: z.string().trim().max(80).nullable().optional(),
  scholarshipDetails: z.string().trim().max(3000).nullable().optional(),
  source: z.string().nullable().optional(), sourceUrl: z.string().url().nullable().optional(),
  sourceTitle: z.string().trim().max(250).nullable().optional(), sourceDate: z.string().date().nullable().optional(),
  sourceExcerpt: z.string().trim().max(3000).nullable().optional(),
  verificationStatus: schoolVerificationStatus.optional(),
  reviewStatus: z.enum(["pending", "approved", "rejected"]).optional(),
}).strict();
const quotaReviewBody = z.object({
  reviewStatus: z.enum(["approved", "rejected"]),
  verificationStatus: verificationStatusValue,
}).strict().superRefine((value, ctx) => {
  if (value.reviewStatus === "approved" && value.verificationStatus !== "verified") {
    ctx.addIssue({ code: "custom", path: ["verificationStatus"], message: "Duyệt bản ghi cần xác nhận nguồn chính thức." });
  }
  if (value.reviewStatus === "rejected" && value.verificationStatus === "verified") {
    ctx.addIssue({ code: "custom", path: ["verificationStatus"], message: "Bản ghi bị từ chối không thể đánh dấu đã xác minh." });
  }
});

function parseParams<T extends z.ZodType>(schema: T, value: unknown) {
  return schema.safeParse(value);
}

type PreparedProgramImport = {
  rowNumber: number;
  data: z.infer<typeof programImportRow>;
  parentKey: string | null;
  existingParentId: string | null;
  errors: string[];
};

async function analyzeProgramImport(schoolId: number, rawRows: unknown[]): Promise<PreparedProgramImport[]> {
  const [existingPrograms, units, campuses] = await Promise.all([
    db.select({
      id: programsTable.id, programCode: programsTable.programCode,
      programVersion: programsTable.programVersion, hierarchyLevel: programsTable.hierarchyLevel,
    }).from(programsTable).where(eq(programsTable.schoolId, schoolId)),
    db.select({ id: schoolUnitsTable.id }).from(schoolUnitsTable).where(eq(schoolUnitsTable.schoolId, schoolId)),
    db.select({ id: schoolCampusesTable.id }).from(schoolCampusesTable).where(eq(schoolCampusesTable.schoolId, schoolId)),
  ]);
  const existingKeys = new Map(existingPrograms.map(program => [
    `${program.programCode.toLocaleLowerCase()}::${program.programVersion}`,
    program,
  ]));
  const stagedKeys = new Map<string, number>();
  const stagedByCode = new Map<string, Array<{ key: string; level: number }>>();
  const unitIds = new Set(units.map(row => row.id));
  const campusIds = new Set(campuses.map(row => row.id));
  const result: PreparedProgramImport[] = [];

  for (const [index, raw] of rawRows.entries()) {
    const parsed = programImportRow.safeParse(raw);
    if (!parsed.success) {
      result.push({ rowNumber: index + 1, data: raw as PreparedProgramImport["data"], parentKey: null, existingParentId: null, errors: parsed.error.issues.map(issue => `${issue.path.join(".")}: ${issue.message}`) });
      continue;
    }
    const data = parsed.data;
    const key = `${data.programCode.toLocaleLowerCase()}::${data.programVersion}`;
    const errors: string[] = [];
    if (existingKeys.has(key) || stagedKeys.has(key)) errors.push("Mã chương trình và phiên bản đã tồn tại.");
    if (data.hierarchyLevel === 1 && data.parentProgramCode) errors.push("Cấp 1 không được có chương trình cha.");
    if (data.hierarchyLevel > 1 && !data.parentProgramCode) errors.push("Cần mã chương trình cha cho cấp này.");
    if (data.unitId && !unitIds.has(data.unitId)) errors.push("Đơn vị phụ trách không thuộc trường.");
    if (data.campusId && !campusIds.has(data.campusId)) errors.push("Cơ sở đào tạo không thuộc trường.");
    if (data.effectiveFrom && data.effectiveTo && data.effectiveFrom > data.effectiveTo) errors.push("Ngày kết thúc phải sau ngày bắt đầu.");
    let parentKey: string | null = null;
    let existingParentId: string | null = null;
    if (data.parentProgramCode) {
      const parentCode = data.parentProgramCode.toLocaleLowerCase();
      const staged = stagedByCode.get(parentCode) ?? [];
      const matchingStaged = staged.filter(parent => !data.parentProgramVersion || parent.key.endsWith(`::${data.parentProgramVersion}`));
      const matchingExisting = existingPrograms.filter(parent =>
        parent.programCode.toLocaleLowerCase() === parentCode
        && (!data.parentProgramVersion || parent.programVersion === data.parentProgramVersion));
      const matchCount = matchingStaged.length + matchingExisting.length;
      if (matchCount !== 1) {
        errors.push(matchCount ? "Mã cha khớp nhiều phiên bản; hãy chỉ định phiên bản cha." : "Không tìm thấy mã chương trình cha ở trường hoặc trong các dòng trước.");
      } else if (matchingStaged.length) {
        if (matchingStaged[0]!.level !== data.hierarchyLevel - 1) errors.push("Cấp cha phải thấp hơn một cấp.");
        parentKey = matchingStaged[0]!.key;
      } else {
        const parent = matchingExisting[0]!;
        if (parent.hierarchyLevel !== data.hierarchyLevel - 1) errors.push("Cấp cha phải thấp hơn một cấp.");
        existingParentId = parent.id;
      }
    }
    if (!errors.length) {
      stagedKeys.set(key, index);
      stagedByCode.set(data.programCode.toLocaleLowerCase(), [
        ...(stagedByCode.get(data.programCode.toLocaleLowerCase()) ?? []),
        { key, level: data.hierarchyLevel },
      ]);
    }
    result.push({ rowNumber: index + 1, data, parentKey, existingParentId, errors });
  }
  return result;
}

async function access(req: Request, res: Response, schoolId: number, roles: EducationRole[]) {
  return requireEducationAccess(req, res, schoolId, roles);
}

async function audit(schoolId: number, actorUserId: string, entityType: string, entityId: string, afterJson: unknown) {
  await db.insert(auditLogsTable).values({
    schoolId, actorUserId, entityType, entityId, action: "CREATE", beforeJson: null, afterJson,
  });
}

type PreparedOrganizationImportRow = {
  kind: OrganizationRecordKind;
  rowNumber: number;
  data: z.infer<typeof campusBody> | z.infer<typeof unitBody> | null;
  errors: string[];
};

function rawOrganizationCode(value: unknown, kind: OrganizationRecordKind): unknown {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const record = value as Record<string, unknown>;
  return kind === "campus" ? record["code"] : record["unitCode"];
}

async function analyzeOrganizationImport(schoolId: number, rawRows: unknown[]) {
  const [existingCampuses, existingUnits] = await Promise.all([
    db.select({ code: schoolCampusesTable.code }).from(schoolCampusesTable)
      .where(eq(schoolCampusesTable.schoolId, schoolId)),
    db.select({ code: schoolUnitsTable.unitCode }).from(schoolUnitsTable)
      .where(eq(schoolUnitsTable.schoolId, schoolId)),
  ]);

  const analyzed: PreparedOrganizationImportRow[] = [];
  const codeCandidates: Array<{ kind: OrganizationRecordKind; rowNumber: number; code: unknown }> = [];

  for (const [index, raw] of rawRows.entries()) {
    const envelope = organizationImportEnvelope.safeParse(raw);
    const rawRecord = raw && typeof raw === "object" && !Array.isArray(raw)
      ? raw as Record<string, unknown>
      : {};
    const kind: OrganizationRecordKind = envelope.success
      ? envelope.data.kind
      : rawRecord["kind"] === "unit" ? "unit" : "campus";
    const rowNumber = envelope.success
      ? envelope.data.rowNumber
      : typeof rawRecord["rowNumber"] === "number" && Number.isInteger(rawRecord["rowNumber"]) && rawRecord["rowNumber"] >= 2
        ? rawRecord["rowNumber"]
        : index + 2;

    if (!envelope.success) {
      analyzed.push({
        kind,
        rowNumber,
        data: null,
        errors: envelope.error.issues.map(issue => `${issue.path.join(".") || "row"}: ${issue.message}`),
      });
      codeCandidates.push({ kind, rowNumber, code: rawOrganizationCode(rawRecord["data"], kind) });
      continue;
    }

    const parsed = kind === "campus"
      ? campusBody.safeParse(envelope.data.data)
      : unitBody.safeParse(envelope.data.data);
    const rowErrors = !parsed.success
      ? parsed.error.issues.map(issue => `${issue.path.join(".") || "row"}: ${issue.message}`)
      : kind === "unit" && !["active", "inactive"].includes((parsed.data as z.infer<typeof unitBody>).status)
        ? ["status: Trạng thái hoạt động phải là active hoặc inactive."]
        : [];
    analyzed.push({
      kind,
      rowNumber,
      data: parsed.success ? parsed.data : null,
      errors: rowErrors,
    });
    codeCandidates.push({
      kind,
      rowNumber,
      code: rawOrganizationCode(envelope.data.data, kind),
    });
  }

  const duplicateErrors = findOrganizationCodeDuplicates(codeCandidates, {
    campuses: existingCampuses.map(row => row.code ?? ""),
    units: existingUnits.map(row => row.code),
  });
  const errorsByRow = new Map<string, string[]>();
  for (const duplicate of duplicateErrors) {
    const key = `${duplicate.kind}:${duplicate.rowNumber}`;
    errorsByRow.set(key, [...(errorsByRow.get(key) ?? []), duplicate.error]);
  }

  for (const row of analyzed) {
    row.errors.push(...(errorsByRow.get(`${row.kind}:${row.rowNumber}`) ?? []));
  }
  return analyzed;
}

router.get("/education/schools/:schoolId/overview", async (req, res): Promise<void> => {
  const parsed = parseParams(idParams, req.params);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const { schoolId } = parsed.data;
  const [school, units, programs, cycles, quotas] = await Promise.all([
    db.select({
      id: schoolsTable.id, name: schoolsTable.name, code: schoolsTable.code, region: schoolsTable.region,
      province: schoolsTable.province, description: schoolsTable.description, type: schoolsTable.type,
      ownership: schoolsTable.ownership, website: schoolsTable.website, verificationLevel: schoolsTable.verificationLevel,
    }).from(schoolsTable).where(eq(schoolsTable.id, schoolId)),
    db.select({ value: count() }).from(schoolUnitsTable).where(eq(schoolUnitsTable.schoolId, schoolId)),
    db.select({ value: count() }).from(programsTable).where(eq(programsTable.schoolId, schoolId)),
    db.select({ value: count() }).from(admissionCyclesTable).where(eq(admissionCyclesTable.schoolId, schoolId)),
    db.select({ value: count() }).from(admissionQuotasTable)
      .innerJoin(admissionCyclesTable, eq(admissionQuotasTable.admissionCycleId, admissionCyclesTable.id))
      .where(eq(admissionCyclesTable.schoolId, schoolId)),
  ]);
  if (!school[0]) { res.status(404).json({ error: "School not found" }); return; }
  res.json({ school: school[0], counts: { units: Number(units[0]?.value ?? 0), programs: Number(programs[0]?.value ?? 0), cycles: Number(cycles[0]?.value ?? 0), quotas: Number(quotas[0]?.value ?? 0) } });
});

router.get("/education/schools/:schoolId/profile", async (req, res): Promise<void> => {
  const params = GetSchoolProfileParams.safeParse(req.params);
  if (!params.success) { res.status(400).json({ error: params.error.message }); return; }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]);
  if (!auth) return;
  const [school] = await db.select(schoolProfileSelection).from(schoolsTable)
    .where(eq(schoolsTable.id, params.data.schoolId)).limit(1);
  if (!school) { res.status(404).json({ error: "School not found" }); return; }
  res.json(GetSchoolProfileResponse.parse(school));
});

router.put("/education/schools/:schoolId/profile", async (req, res): Promise<void> => {
  const params = UpdateSchoolProfileParams.safeParse(req.params);
  const body = UpdateSchoolProfileBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !params.success ? params.error.message : body.error?.message ?? "Invalid profile" });
    return;
  }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]);
  if (!auth) return;
  const normalized = UpdateSchoolProfileBody.safeParse({
    ...body.data,
    name: body.data.name.trim(),
    code: body.data.code?.trim() || null,
    region: body.data.region?.trim() || null,
    taxCode: body.data.taxCode?.trim() || null,
    province: body.data.province.trim(),
    address: body.data.address?.trim() || null,
    website: body.data.website?.trim() || null,
    logo: body.data.logo?.trim() || null,
    coverImage: body.data.coverImage?.trim() || null,
    description: body.data.description.trim(),
    type: body.data.type.trim(),
    ownership: body.data.ownership?.trim() || null,
    establishedYear: body.data.establishedYear?.trim() || null,
    studentCountNote: body.data.studentCountNote?.trim() || null,
    contactName: body.data.contactName?.trim() || null,
    contactPhone: body.data.contactPhone?.trim() || null,
    faculties: body.data.faculties?.trim() || null,
    businessPartnerships: body.data.businessPartnerships?.trim() || null,
    verificationSource: body.data.verificationSource?.trim() || null,
    verificationDate: body.data.verificationDate?.trim() || null,
    verificationLevel: body.data.verificationLevel?.trim() || null,
    profileVerificationStatus: body.data.profileVerificationStatus,
  });
  if (!normalized.success) { res.status(400).json({ error: normalized.error.message }); return; }
  if (normalized.data.profileVerificationStatus === "verified" && !normalized.data.verificationSource) {
    res.status(400).json({ error: "Cần có nguồn tham chiếu để đánh dấu hồ sơ trường đã xác minh." });
    return;
  }

  if (normalized.data.code) {
    const [duplicate] = await db.select({ id: schoolsTable.id }).from(schoolsTable)
      .where(and(eq(schoolsTable.code, normalized.data.code), ne(schoolsTable.id, params.data.schoolId)))
      .limit(1);
    if (duplicate) { res.status(409).json({ error: "Mã trường đã được sử dụng." }); return; }
  }

  const [before] = await db.select(schoolProfileSelection).from(schoolsTable)
    .where(eq(schoolsTable.id, params.data.schoolId)).limit(1);
  if (!before) { res.status(404).json({ error: "School not found" }); return; }
  const [updated] = await db.update(schoolsTable)
    .set({
      ...normalized.data,
      verificationDate: normalized.data.profileVerificationStatus === "verified"
        ? normalized.data.verificationDate || new Date().toISOString().slice(0, 10)
        : normalized.data.verificationDate,
      updatedAt: new Date(),
    })
    .where(eq(schoolsTable.id, params.data.schoolId))
    .returning(schoolProfileSelection);
  if (!updated) { res.status(404).json({ error: "School not found" }); return; }
  await db.insert(auditLogsTable).values({
    schoolId: params.data.schoolId,
    actorUserId: auth.userId,
    entityType: "school_profile",
    entityId: String(params.data.schoolId),
    action: "UPDATE",
    beforeJson: before,
    afterJson: updated,
  });
  res.json(UpdateSchoolProfileResponse.parse(updated));
});

router.get("/education/schools/:schoolId/units", async (req, res): Promise<void> => {
  const parsed = parseParams(idParams, req.params);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const auth = await access(req, res, parsed.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN", "ACADEMIC_OFFICER", "VIEWER"]);
  if (!auth) return;
  res.json(await db.select().from(schoolUnitsTable).where(eq(schoolUnitsTable.schoolId, parsed.data.schoolId)));
});

router.get("/education/schools/:schoolId/profile-history", async (req, res): Promise<void> => {
  const parsed = parseParams(idParams, req.params);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const auth = await access(req, res, parsed.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN", "ACADEMIC_OFFICER", "VIEWER"]);
  if (!auth) return;
  const rows = await db.select({
    id: auditLogsTable.id,
    entityType: auditLogsTable.entityType,
    entityId: auditLogsTable.entityId,
    action: auditLogsTable.action,
    beforeJson: auditLogsTable.beforeJson,
    afterJson: auditLogsTable.afterJson,
    createdAt: auditLogsTable.createdAt,
  }).from(auditLogsTable)
    .where(and(
      eq(auditLogsTable.schoolId, parsed.data.schoolId),
      inArray(auditLogsTable.entityType, ["school_profile", "school_unit", "school_campus", "school_contact", "school_evidence"]),
    ))
    .orderBy(desc(auditLogsTable.createdAt))
    .limit(30);
  res.json(rows);
});

router.get("/education/schools/:schoolId/campuses", async (req, res): Promise<void> => {
  const parsed = parseParams(idParams, req.params);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const auth = await access(req, res, parsed.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN", "ACADEMIC_OFFICER", "VIEWER"]);
  if (!auth) return;
  res.json(await db.select().from(schoolCampusesTable)
    .where(eq(schoolCampusesTable.schoolId, parsed.data.schoolId)).orderBy(schoolCampusesTable.name));
});

router.post("/education/schools/:schoolId/campuses", async (req, res): Promise<void> => {
  const params = parseParams(idParams, req.params);
  const body = campusBody.safeParse(req.body);
  if (!params.success || !body.success) { res.status(400).json({ error: !body.success ? body.error.message : params.error?.message ?? "Tham số trường không hợp lệ." }); return; }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]);
  if (!auth) return;
  const [row] = await db.insert(schoolCampusesTable).values({
    ...body.data,
    schoolId: params.data.schoolId,
    verifiedAt: body.data.verificationStatus === "verified" ? new Date() : null,
  }).returning();
  await audit(params.data.schoolId, auth.userId, "school_campus", row.id, row);
  res.status(201).json(row);
});

router.put("/education/schools/:schoolId/campuses", async (req, res): Promise<void> => {
  const params = parseParams(idParams, req.params);
  const id = entityIdQuery.safeParse(req.query);
  const body = campusBody.safeParse(req.body);
  if (!params.success || !id.success || !body.success) {
    res.status(400).json({ error: !body.success ? body.error.message : !id.success ? id.error.message : params.error?.message ?? "Tham số trường không hợp lệ." });
    return;
  }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]);
  if (!auth) return;
  const [before] = await db.select().from(schoolCampusesTable).where(and(
    eq(schoolCampusesTable.id, id.data.id), eq(schoolCampusesTable.schoolId, params.data.schoolId),
  ));
  if (!before) { res.status(404).json({ error: "Không tìm thấy cơ sở của trường này." }); return; }
  const [row] = await db.update(schoolCampusesTable).set({
    ...body.data,
    verifiedAt: body.data.verificationStatus === "verified" ? before.verifiedAt ?? new Date() : null,
    updatedAt: new Date(),
  }).where(and(eq(schoolCampusesTable.id, id.data.id), eq(schoolCampusesTable.schoolId, params.data.schoolId))).returning();
  await db.insert(auditLogsTable).values({
    schoolId: params.data.schoolId, actorUserId: auth.userId, entityType: "school_campus", entityId: row.id,
    action: "UPDATE", beforeJson: before, afterJson: row,
  });
  res.json(row);
});

router.get("/education/schools/:schoolId/contacts", async (req, res): Promise<void> => {
  const parsed = parseParams(idParams, req.params);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const auth = await access(req, res, parsed.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN", "ACADEMIC_OFFICER", "VIEWER"]);
  if (!auth) return;
  res.json(await db.select().from(schoolContactsTable)
    .where(eq(schoolContactsTable.schoolId, parsed.data.schoolId)).orderBy(schoolContactsTable.contactType));
});

router.post("/education/schools/:schoolId/contacts", async (req, res): Promise<void> => {
  const params = parseParams(idParams, req.params);
  const body = contactBody.safeParse(req.body);
  if (!params.success || !body.success) { res.status(400).json({ error: !body.success ? body.error.message : params.error?.message ?? "Tham số trường không hợp lệ." }); return; }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]);
  if (!auth) return;
  const [row] = await db.insert(schoolContactsTable).values({
    ...body.data,
    schoolId: params.data.schoolId,
    verifiedAt: body.data.verificationStatus === "verified" ? new Date() : null,
  }).returning();
  await audit(params.data.schoolId, auth.userId, "school_contact", row.id, row);
  res.status(201).json(row);
});

router.put("/education/schools/:schoolId/contacts", async (req, res): Promise<void> => {
  const params = parseParams(idParams, req.params);
  const id = entityIdQuery.safeParse(req.query);
  const body = contactBody.safeParse(req.body);
  if (!params.success || !id.success || !body.success) {
    res.status(400).json({ error: !body.success ? body.error.message : !id.success ? id.error.message : params.error?.message ?? "Tham số trường không hợp lệ." });
    return;
  }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]);
  if (!auth) return;
  const [before] = await db.select().from(schoolContactsTable).where(and(
    eq(schoolContactsTable.id, id.data.id), eq(schoolContactsTable.schoolId, params.data.schoolId),
  ));
  if (!before) { res.status(404).json({ error: "Không tìm thấy đầu mối của trường này." }); return; }
  const [row] = await db.update(schoolContactsTable).set({
    ...body.data,
    verifiedAt: body.data.verificationStatus === "verified" ? before.verifiedAt ?? new Date() : null,
    updatedAt: new Date(),
  }).where(and(eq(schoolContactsTable.id, id.data.id), eq(schoolContactsTable.schoolId, params.data.schoolId))).returning();
  await db.insert(auditLogsTable).values({
    schoolId: params.data.schoolId, actorUserId: auth.userId, entityType: "school_contact", entityId: row.id,
    action: "UPDATE", beforeJson: before, afterJson: row,
  });
  res.json(row);
});

router.get("/education/schools/:schoolId/programs", async (req, res): Promise<void> => {
  const parsed = parseParams(idParams, req.params);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  res.json(await db.select().from(programsTable).where(eq(programsTable.schoolId, parsed.data.schoolId)));
});

router.get("/education/schools/:schoolId/cycles", async (req, res): Promise<void> => {
  const parsed = parseParams(idParams, req.params);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  res.json(await db.select().from(admissionCyclesTable).where(eq(admissionCyclesTable.schoolId, parsed.data.schoolId)));
});

router.get("/education/schools/:schoolId/cycles/:cycleId/methods", async (req, res): Promise<void> => {
  const parsed = parseParams(cycleParams, req.params);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const cycle = await db.select({ id: admissionCyclesTable.id }).from(admissionCyclesTable)
    .where(and(eq(admissionCyclesTable.id, parsed.data.cycleId), eq(admissionCyclesTable.schoolId, parsed.data.schoolId)));
  if (!cycle[0]) { res.status(404).json({ error: "Admission cycle not found" }); return; }
  res.json(await db.select().from(admissionMethodsTable).where(eq(admissionMethodsTable.admissionCycleId, parsed.data.cycleId)));
});

router.get("/education/schools/:schoolId/cycles/:cycleId/quotas", async (req, res): Promise<void> => {
  const parsed = parseParams(cycleParams, req.params);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.message }); return; }
  const cycle = await db.select({ id: admissionCyclesTable.id }).from(admissionCyclesTable)
    .where(and(eq(admissionCyclesTable.id, parsed.data.cycleId), eq(admissionCyclesTable.schoolId, parsed.data.schoolId)));
  if (!cycle[0]) { res.status(404).json({ error: "Admission cycle not found" }); return; }
  res.json(await db.select().from(admissionQuotasTable).where(eq(admissionQuotasTable.admissionCycleId, parsed.data.cycleId)));
});

router.post("/education/schools/:schoolId/units", async (req, res): Promise<void> => {
  const params = parseParams(idParams, req.params); const body = unitBody.safeParse(req.body);
  if (!params.success || !body.success) { res.status(400).json({ error: !body.success ? body.error.message : params.error?.message ?? "Invalid parameters" }); return; }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]); if (!auth) return;
  const [row] = await db.insert(schoolUnitsTable).values({
    ...body.data, schoolId: params.data.schoolId,
    verifiedAt: body.data.verificationStatus === "verified" ? new Date() : null,
  }).returning();
  await audit(params.data.schoolId, auth.userId, "school_unit", row.id, row); res.status(201).json(row);
});

router.put("/education/schools/:schoolId/units/:id", async (req, res): Promise<void> => {
  const params = parseParams(entityIdParams, req.params);
  const body = unitBody.safeParse(req.body);
  if (!params.success || !body.success) { res.status(400).json({ error: !body.success ? body.error.message : params.error?.message ?? "Tham số trường không hợp lệ." }); return; }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]); if (!auth) return;
  const [before] = await db.select().from(schoolUnitsTable).where(and(
    eq(schoolUnitsTable.id, params.data.id), eq(schoolUnitsTable.schoolId, params.data.schoolId),
  ));
  if (!before) { res.status(404).json({ error: "Không tìm thấy đơn vị của trường này." }); return; }
  const [row] = await db.update(schoolUnitsTable).set({
    ...body.data,
    verifiedAt: body.data.verificationStatus === "verified" ? before.verifiedAt ?? new Date() : null,
  }).where(and(eq(schoolUnitsTable.id, params.data.id), eq(schoolUnitsTable.schoolId, params.data.schoolId))).returning();
  await db.insert(auditLogsTable).values({
    schoolId: params.data.schoolId, actorUserId: auth.userId, entityType: "school_unit", entityId: row.id,
    action: "UPDATE", beforeJson: before, afterJson: row,
  });
  res.json(row);
});

router.post("/education/schools/:schoolId/organization-import/preview", async (req, res): Promise<void> => {
  const params = parseParams(idParams, req.params);
  const body = organizationImportRequest.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !body.success ? body.error.message : params.error?.message ?? "Tham số trường không hợp lệ." });
    return;
  }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]);
  if (!auth) return;

  const analyzed = await analyzeOrganizationImport(params.data.schoolId, body.data.rows);
  const rows = analyzed.map(({ kind, rowNumber, errors }) => ({
    kind, rowNumber, errors, valid: errors.length === 0,
  }));
  res.json({
    rows,
    validCount: rows.filter(row => row.valid).length,
    errorCount: rows.filter(row => !row.valid).length,
  });
});

router.post("/education/schools/:schoolId/organization-import", async (req, res): Promise<void> => {
  const params = parseParams(idParams, req.params);
  const body = organizationImportRequest.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !body.success ? body.error.message : params.error?.message ?? "Tham số trường không hợp lệ." });
    return;
  }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]);
  if (!auth) return;

  const analyzed = await analyzeOrganizationImport(params.data.schoolId, body.data.rows);
  const invalidRows = analyzed.filter(row => row.errors.length > 0);
  if (invalidRows.length) {
    res.status(422).json({
      error: "Có dòng chưa hợp lệ; chưa lưu bản ghi nào.",
      rows: invalidRows.map(({ kind, rowNumber, errors }) => ({ kind, rowNumber, errors, valid: false })),
    });
    return;
  }

  const result = await db.transaction(async tx => {
    let campusCount = 0;
    let unitCount = 0;
    for (const row of analyzed) {
      if (!row.data) throw new Error("Dòng đã qua kiểm tra nhưng thiếu dữ liệu.");
      if (row.kind === "campus") {
        const data = row.data as z.infer<typeof campusBody>;
        const [created] = await tx.insert(schoolCampusesTable).values({
          ...data,
          schoolId: params.data.schoolId,
          verifiedAt: data.verificationStatus === "verified" ? new Date() : null,
        }).returning();
        if (!created) throw new Error("Không thể tạo cơ sở từ bảng tính.");
        await tx.insert(auditLogsTable).values({
          schoolId: params.data.schoolId,
          actorUserId: auth.userId,
          entityType: "school_campus",
          entityId: created.id,
          action: "CREATE",
          beforeJson: null,
          afterJson: created,
        });
        campusCount += 1;
      } else {
        const data = row.data as z.infer<typeof unitBody>;
        const [created] = await tx.insert(schoolUnitsTable).values({
          ...data,
          schoolId: params.data.schoolId,
          verifiedAt: data.verificationStatus === "verified" ? new Date() : null,
        }).returning();
        if (!created) throw new Error("Không thể tạo đơn vị từ bảng tính.");
        await tx.insert(auditLogsTable).values({
          schoolId: params.data.schoolId,
          actorUserId: auth.userId,
          entityType: "school_unit",
          entityId: created.id,
          action: "CREATE",
          beforeJson: null,
          afterJson: created,
        });
        unitCount += 1;
      }
    }
    return { campusCount, unitCount };
  });

  res.status(201).json(result);
});

router.post("/education/schools/:schoolId/programs", async (req, res): Promise<void> => {
  const params = parseParams(idParams, req.params); const body = programBody.safeParse(req.body);
  if (!params.success || !body.success) { res.status(400).json({ error: !body.success ? body.error.message : params.error?.message ?? "Invalid parameters" }); return; }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]); if (!auth) return;
  const value = body.data;
  if (value.unitId) {
    const unit = await db.select({ id: schoolUnitsTable.id }).from(schoolUnitsTable).where(and(eq(schoolUnitsTable.id, value.unitId), eq(schoolUnitsTable.schoolId, params.data.schoolId)));
    if (!unit[0]) { res.status(400).json({ error: "Đơn vị phụ trách không thuộc trường." }); return; }
  }
  if (value.campusId) {
    const campus = await db.select({ id: schoolCampusesTable.id }).from(schoolCampusesTable).where(and(eq(schoolCampusesTable.id, value.campusId), eq(schoolCampusesTable.schoolId, params.data.schoolId)));
    if (!campus[0]) { res.status(400).json({ error: "Cơ sở đào tạo không thuộc trường." }); return; }
  }
  const [duplicate] = await db.select({ id: programsTable.id }).from(programsTable).where(and(
    eq(programsTable.schoolId, params.data.schoolId),
    eq(programsTable.programCode, value.programCode),
    eq(programsTable.programVersion, value.programVersion ?? "1"),
  )).limit(1);
  if (duplicate) { res.status(409).json({ error: "Mã chương trình và phiên bản đã tồn tại trong trường." }); return; }
  const level = value.hierarchyLevel ?? 4;
  if (value.parentProgramId) {
    const [parent] = await db.select({ id: programsTable.id, hierarchyLevel: programsTable.hierarchyLevel })
      .from(programsTable).where(and(eq(programsTable.id, value.parentProgramId), eq(programsTable.schoolId, params.data.schoolId)));
    if (!parent || parent.hierarchyLevel !== level - 1) { res.status(400).json({ error: "Chương trình cha không thuộc trường hoặc không nằm ngay cấp trước." }); return; }
  } else if (level > 1 && value.hierarchyLevel != null) {
    res.status(400).json({ error: "Cần chọn chương trình cha cho cấp từ 2 đến 5." }); return;
  }
  const [row] = await db.insert(programsTable).values({
    ...value,
    hierarchyLevel: level,
    programVersion: value.programVersion ?? "1",
    schoolId: params.data.schoolId,
    verifiedAt: null,
  }).returning();
  await audit(params.data.schoolId, auth.userId, "program", row.id, row); res.status(201).json(row);
});

router.post("/education/schools/:schoolId/programs/import/preview", async (req, res): Promise<void> => {
  const params = parseParams(idParams, req.params);
  const rows = z.array(z.unknown()).min(1).max(1000).safeParse(req.body?.rows);
  if (!params.success || !rows.success) { res.status(400).json({ error: !rows.success ? rows.error.message : params.error?.message ?? "Invalid parameters" }); return; }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]); if (!auth) return;
  const analyzed = await analyzeProgramImport(params.data.schoolId, rows.data);
  res.json({ rows: analyzed.map(({ rowNumber, data, errors }) => ({ rowNumber, programCode: data?.programCode ?? "", programName: data?.programName ?? "", errors, valid: errors.length === 0 })), validCount: analyzed.filter(row => row.errors.length === 0).length, errorCount: analyzed.filter(row => row.errors.length > 0).length });
});

router.post("/education/schools/:schoolId/programs/import", async (req, res): Promise<void> => {
  const params = parseParams(idParams, req.params);
  const rows = z.array(z.unknown()).min(1).max(1000).safeParse(req.body?.rows);
  if (!params.success || !rows.success) { res.status(400).json({ error: !rows.success ? rows.error.message : params.error?.message ?? "Invalid parameters" }); return; }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]); if (!auth) return;
  const analyzed = await analyzeProgramImport(params.data.schoolId, rows.data);
  const errors = analyzed.filter(row => row.errors.length > 0);
  if (errors.length) {
    res.status(422).json({ error: "Có dòng chưa hợp lệ; chưa ghi dữ liệu nào.", rows: errors.map(row => ({ rowNumber: row.rowNumber, errors: row.errors })) });
    return;
  }
  const inserted = await db.transaction(async tx => {
    const importedIds = new Map<string, string>();
    const created = [];
    for (const item of analyzed) {
      const data = item.data;
      const parentKey = item.parentKey;
      const parentProgramId = parentKey ? importedIds.get(parentKey) : item.existingParentId;
      const [row] = await tx.insert(programsTable).values({
        schoolId: params.data.schoolId,
        unitId: data.unitId || null,
        campusId: data.campusId || null,
        parentProgramId: parentProgramId ?? null,
        hierarchyLevel: data.hierarchyLevel,
        programCode: data.programCode,
        programName: data.programName,
        catalogCode: data.catalogCode || null,
        programVersion: data.programVersion,
        degreeLevel: data.degreeLevel,
        effectiveFrom: data.effectiveFrom || null,
        effectiveTo: data.effectiveTo || null,
        sourceUrl: data.sourceUrl || null,
        sourceTitle: data.sourceTitle || null,
        sourceDate: data.sourceDate || null,
        verificationStatus: "unverified",
      }).returning();
      importedIds.set(`${data.programCode.toLocaleLowerCase()}::${data.programVersion}`, row!.id);
      created.push(row!);
      await tx.insert(auditLogsTable).values({
        schoolId: params.data.schoolId,
        actorUserId: auth.userId,
        entityType: "program",
        entityId: row!.id,
        action: "CREATE",
        beforeJson: null,
        afterJson: row,
      });
    }
    return created;
  });
  res.status(201).json({ importedCount: inserted.length, programs: inserted });
});

router.post("/education/schools/:schoolId/cycles", async (req, res): Promise<void> => {
  const params = parseParams(idParams, req.params); const body = cycleBody.safeParse(req.body);
  if (!params.success || !body.success) { res.status(400).json({ error: !body.success ? body.error.message : params.error?.message ?? "Invalid parameters" }); return; }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"]); if (!auth) return;
  const [row] = await db.insert(admissionCyclesTable).values({
    ...body.data, schoolId: params.data.schoolId,
    verifiedAt: null,
  }).returning();
  await audit(params.data.schoolId, auth.userId, "admission_cycle", row.id, row); res.status(201).json(row);
});

router.post("/education/schools/:schoolId/cycles/:cycleId/methods", async (req, res): Promise<void> => {
  const params = parseParams(cycleParams, req.params); const body = methodBody.safeParse(req.body);
  if (!params.success || !body.success) { res.status(400).json({ error: !body.success ? body.error.message : params.error?.message ?? "Invalid parameters" }); return; }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN", "ADMISSION_OFFICER"]); if (!auth) return;
  const cycle = await db.select({ id: admissionCyclesTable.id }).from(admissionCyclesTable).where(and(eq(admissionCyclesTable.id, params.data.cycleId), eq(admissionCyclesTable.schoolId, params.data.schoolId)));
  if (!cycle[0]) { res.status(400).json({ error: "Admission cycle does not belong to school" }); return; }
  const [row] = await db.insert(admissionMethodsTable).values({
    ...body.data, admissionCycleId: params.data.cycleId,
    verifiedAt: null,
  }).returning();
  await audit(params.data.schoolId, auth.userId, "admission_method", row.id, row); res.status(201).json(row);
});

router.post("/education/schools/:schoolId/cycles/:cycleId/quotas", async (req, res): Promise<void> => {
  const params = parseParams(cycleParams, req.params); const body = quotaBody.safeParse(req.body);
  if (!params.success || !body.success) { res.status(400).json({ error: !body.success ? body.error.message : params.error?.message ?? "Invalid parameters" }); return; }
  const auth = await access(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN", "ADMISSION_OFFICER"]); if (!auth) return;
  const cycle = await db.select({ id: admissionCyclesTable.id }).from(admissionCyclesTable).where(and(eq(admissionCyclesTable.id, params.data.cycleId), eq(admissionCyclesTable.schoolId, params.data.schoolId)));
  if (!cycle[0]) { res.status(400).json({ error: "Admission cycle does not belong to school" }); return; }
  const program = await db.select({ id: programsTable.id, hierarchyLevel: programsTable.hierarchyLevel }).from(programsTable).where(and(eq(programsTable.id, body.data.programId), eq(programsTable.schoolId, params.data.schoolId)));
  if (!program[0] || program[0].hierarchyLevel < 4) { res.status(400).json({ error: "Chỉ chương trình đào tạo cấp 4 hoặc 5 thuộc trường mới được gắn chỉ tiêu." }); return; }
  const method = await db.select({ id: admissionMethodsTable.id }).from(admissionMethodsTable).where(and(eq(admissionMethodsTable.id, body.data.methodId), eq(admissionMethodsTable.admissionCycleId, params.data.cycleId)));
  if (!method[0]) { res.status(400).json({ error: "Method does not belong to cycle" }); return; }
  if (body.data.reviewStatus && body.data.reviewStatus !== "pending") {
    res.status(403).json({ error: "Chỉ quản trị nền tảng mới được duyệt hoặc từ chối cấu hình." }); return;
  }
  const duplicateConditions = [
    eq(admissionQuotasTable.admissionCycleId, params.data.cycleId),
    eq(admissionQuotasTable.programId, body.data.programId),
    eq(admissionQuotasTable.methodId, body.data.methodId),
    body.data.combinationCode ? eq(admissionQuotasTable.combinationCode, body.data.combinationCode) : isNull(admissionQuotasTable.combinationCode),
  ];
  const [duplicate] = await db.select({ id: admissionQuotasTable.id }).from(admissionQuotasTable).where(and(...duplicateConditions)).limit(1);
  if (duplicate) { res.status(409).json({ error: "Đã có cấu hình cho tổ hợp này trong đợt tuyển sinh." }); return; }
  const [row] = await db.insert(admissionQuotasTable).values({
    ...body.data,
    admissionCycleId: params.data.cycleId,
    minimumScore: body.data.minimumScore == null ? body.data.minimumScore : String(body.data.minimumScore),
    tuitionAmount: body.data.tuitionAmount == null ? body.data.tuitionAmount : String(body.data.tuitionAmount),
    verifiedAt: null,
    reviewStatus: "pending",
  }).returning();
  await audit(params.data.schoolId, auth.userId, "admission_quota", row.id, row); res.status(201).json(row);
});

router.post("/education/schools/:schoolId/cycles/:cycleId/quotas/:quotaId/review", async (req, res): Promise<void> => {
  const params = parseParams(quotaReviewParams, req.params);
  const body = quotaReviewBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !body.success ? body.error.message : params.error?.message ?? "Invalid parameters" }); return;
  }
  const auth = await access(req, res, params.data.schoolId, ["SYSTEM_ADMIN", "SUPER_ADMIN"]); if (!auth) return;
  const [before] = await db.select().from(admissionQuotasTable).where(and(
    eq(admissionQuotasTable.id, params.data.quotaId),
    eq(admissionQuotasTable.admissionCycleId, params.data.cycleId),
  ));
  if (!before) { res.status(404).json({ error: "Không tìm thấy cấu hình chỉ tiêu trong đợt này." }); return; }
  if (body.data.verificationStatus === "verified"
    && (!before.sourceUrl?.startsWith("https://") || !before.sourceDate || !before.sourceExcerpt?.trim())) {
    res.status(400).json({ error: "Cần URL HTTPS, ngày nguồn và trích đoạn trước khi xác minh." }); return;
  }
  const [after] = await db.update(admissionQuotasTable).set({
    reviewStatus: body.data.reviewStatus,
    verificationStatus: body.data.verificationStatus,
    verifiedAt: body.data.verificationStatus === "verified" ? new Date() : null,
  }).where(and(
    eq(admissionQuotasTable.id, params.data.quotaId),
    eq(admissionQuotasTable.admissionCycleId, params.data.cycleId),
  )).returning();
  await db.insert(auditLogsTable).values({
    schoolId: params.data.schoolId, actorUserId: auth.userId, entityType: "admission_quota",
    entityId: params.data.quotaId, action: "UPDATE", beforeJson: before, afterJson: after,
  });
  res.json(after);
});

export default router;