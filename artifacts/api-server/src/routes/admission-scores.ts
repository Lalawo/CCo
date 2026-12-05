import { Router, type IRouter } from "express";
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, ilike, inArray, isNotNull, isNull, or, sql } from "drizzle-orm";
import { z } from "zod/v4";
import {
  CompareAdmissionCutoffsQueryParams, CompareAdmissionCutoffsResponse,
  CreateSchoolAdmissionScoreBody, CreateSchoolAdmissionScoreParams, CreateSchoolAdmissionScoreResponse,
  DeleteSchoolAdmissionScoreParams, DeleteSchoolAdmissionScoreResponse,
  ListAdmissionScoresQueryParams, ListAdmissionScoresResponse,
  ListSchoolAdmissionSourceHostsParams, ListSchoolAdmissionSourceHostsResponse,
  ListSchoolAdmissionScoresParams, ListSchoolAdmissionScoresQueryParams, ListSchoolAdmissionScoresResponse,
  CreateSchoolAdmissionSourceHostBody, CreateSchoolAdmissionSourceHostParams, CreateSchoolAdmissionSourceHostResponse,
  ReviewSchoolAdmissionSourceHostBody, ReviewSchoolAdmissionSourceHostParams, ReviewSchoolAdmissionSourceHostResponse,
  ReviewSchoolAdmissionScoreBody, ReviewSchoolAdmissionScoreParams, ReviewSchoolAdmissionScoreResponse,
  UpdateSchoolAdmissionScoreBody, UpdateSchoolAdmissionScoreParams, UpdateSchoolAdmissionScoreResponse,
} from "@workspace/api-zod";
import {
  admissionScoresTable, admissionScoreSourceHostsTable, admissionCyclesTable, auditLogsTable, db,
  programsTable, schoolsTable,
} from "@workspace/db";
import { requireEducationAccess, type EducationRole } from "../middlewares/educationAccess";
import {
  admissionSourceHostTransition, canEditAdmissionScore, canReviewAdmissionScore, publicAdmissionScoreIssue,
  normalizeOfficialHostname, safeOfficialEvidenceUrl, safeOfficialSourceUrl, scoreComparisonIssue,
  scoreReviewProvenanceIssue,
} from "../lib/admissionScorePolicy";
import { lockAdmissionScoreRevision } from "../lib/admissionScoreRevision";
import {
  editorScoreFiltersSchema, publicScoreFiltersSchema, scoreRecordInputSchema, scoreReviewInputSchema,
  sourceHostRegistrationSchema, sourceHostReviewSchema,
} from "../lib/admissionScoreValidation";

const router: IRouter = Router();

const schoolParamsSchema = z.object({ schoolId: z.coerce.number().int().positive() }).strict();
const recordParamsSchema = schoolParamsSchema.extend({ id: z.string().uuid() }).strict();

const editorRoles: EducationRole[] = ["SUPER_ADMIN", "SYSTEM_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER"];
const viewRoles: EducationRole[] = [...editorRoles, "VIEWER"];
const platformRoles: EducationRole[] = ["SUPER_ADMIN", "SYSTEM_ADMIN"];

function parsed<T extends z.ZodType>(schema: T, input: unknown, res: any): z.output<T> | null {
  const result = schema.safeParse(input);
  if (!result.success) {
    res.status(400).json({ error: result.error.message });
    return null;
  }
  return result.data;
}

function validateGeneratedRequest(schema: any, input: unknown, res: any): boolean {
  const result = schema.safeParse(input);
  if (!result.success) {
    res.status(400).json({ error: result.error.message });
    return false;
  }
  return true;
}

function validateGeneratedResponse(schema: any, res: any, body: unknown): boolean {
  const result = schema.safeParse(body);
  if (!result.success) {
    res.status(500).json({ error: "Admission score response failed contract validation." });
    return false;
  }
  return true;
}

function sendGeneratedResponse(schema: any, res: any, body: unknown, status = 200): void {
  if (!validateGeneratedResponse(schema, res, body)) return;
  res.status(status).json(body);
}

function toScoreDto(row: any) {
  const { trustedHostname: _trustedHostname, sourceHostStatus: _sourceHostStatus,
    sourceHostVerifiedAt: _sourceHostVerifiedAt, sourceHostId: _sourceHostId,
    verifiedBy: _verifiedBy, createdAt: _createdAt, ...record } = row;
  return {
    ...record,
    scaleMaximum: Number(record.scaleMaximum),
    score: record.score == null ? null : Number(record.score),
  };
}

async function editorScoreDto(row: any) {
  const [labels] = await db.select({
    schoolName: schoolsTable.name,
    programCode: programsTable.programCode,
    programName: programsTable.programName,
  }).from(admissionScoresTable)
    .innerJoin(schoolsTable, eq(schoolsTable.id, admissionScoresTable.schoolId))
    .innerJoin(programsTable, and(
      eq(programsTable.id, admissionScoresTable.programId),
      eq(programsTable.schoolId, admissionScoresTable.schoolId),
    ))
    .where(eq(admissionScoresTable.id, row.id));
  return toScoreDto({ ...row, ...labels });
}

function filterConditions(filters: {
  schoolId?: number; programId?: string; search?: string; year?: number;
  methodCode?: string; combinationCode?: string; type?: "FLOOR" | "CUTOFF";
}) {
  const conditions = [];
  if (filters.schoolId !== undefined) conditions.push(eq(admissionScoresTable.schoolId, filters.schoolId));
  if (filters.programId) conditions.push(eq(admissionScoresTable.programId, filters.programId));
  if (filters.search) {
    const pattern = `%${filters.search}%`;
    conditions.push(or(ilike(schoolsTable.name, pattern), ilike(programsTable.programName, pattern), ilike(programsTable.programCode, pattern)));
  }
  if (filters.year !== undefined) conditions.push(eq(admissionScoresTable.admissionYear, filters.year));
  if (filters.methodCode) conditions.push(eq(admissionScoresTable.methodCode, filters.methodCode));
  if (filters.combinationCode) conditions.push(eq(admissionScoresTable.combinationCode, filters.combinationCode));
  if (filters.type) conditions.push(eq(admissionScoresTable.scoreType, filters.type));
  return conditions;
}

const visibleRecord = and(
  eq(admissionScoresTable.permissionToPublish, true),
  or(
    and(
      eq(admissionScoresTable.status, "PUBLISHED"),
      isNotNull(admissionScoresTable.score),
      isNotNull(admissionScoresTable.verifiedAt),
      isNotNull(admissionScoresTable.sourceUrl),
      isNotNull(admissionScoresTable.sourceTitle),
      isNotNull(admissionScoresTable.sourceDate),
      sql`btrim(${admissionScoresTable.sourceTitle}) <> ''`,
      eq(admissionScoreSourceHostsTable.status, "active"),
      isNotNull(admissionScoreSourceHostsTable.verifiedAt),
      sql`lower(left(${admissionScoresTable.sourceUrl}, 8)) = 'https://'`,
      sql`lower(split_part(split_part(split_part(${admissionScoresTable.sourceUrl}, '/', 3), '?', 1), '#', 1)) in (lower(${admissionScoreSourceHostsTable.hostname}), lower(${admissionScoreSourceHostsTable.hostname} || ':443'))`,
    ),
    and(
      eq(admissionScoresTable.status, "NOT_PUBLISHED"),
      isNull(admissionScoresTable.score),
      isNotNull(admissionScoresTable.verifiedAt),
      isNotNull(admissionScoresTable.sourceUrl),
      isNotNull(admissionScoresTable.sourceTitle),
      isNotNull(admissionScoresTable.sourceDate),
      sql`btrim(${admissionScoresTable.sourceTitle}) <> ''`,
      eq(admissionScoreSourceHostsTable.status, "active"),
      isNotNull(admissionScoreSourceHostsTable.verifiedAt),
      sql`lower(left(${admissionScoresTable.sourceUrl}, 8)) = 'https://'`,
      sql`lower(split_part(split_part(split_part(${admissionScoresTable.sourceUrl}, '/', 3), '?', 1), '#', 1)) in (lower(${admissionScoreSourceHostsTable.hostname}), lower(${admissionScoreSourceHostsTable.hostname} || ':443'))`,
    ),
  ),
);

function publicRecordSelect() {
  return {
    id: admissionScoresTable.id,
    revision: admissionScoresTable.revision,
    schoolId: admissionScoresTable.schoolId,
    schoolName: schoolsTable.name,
    programId: admissionScoresTable.programId,
    programCode: programsTable.programCode,
    programName: programsTable.programName,
    admissionCycleId: admissionScoresTable.admissionCycleId,
    admissionYear: admissionScoresTable.admissionYear,
    publicationScope: admissionScoresTable.publicationScope,
    scoreType: admissionScoresTable.scoreType,
    methodCode: admissionScoresTable.methodCode,
    methodLabel: admissionScoresTable.methodLabel,
    combinationCode: admissionScoresTable.combinationCode,
    scaleMaximum: admissionScoresTable.scaleMaximum,
    scoringBasis: admissionScoresTable.scoringBasis,
    score: admissionScoresTable.score,
    status: admissionScoresTable.status,
    sourceUrl: admissionScoresTable.sourceUrl,
    sourceTitle: admissionScoresTable.sourceTitle,
    sourceDate: admissionScoresTable.sourceDate,
    sourceExcerpt: admissionScoresTable.sourceExcerpt,
    verifiedAt: admissionScoresTable.verifiedAt,
    updatedAt: admissionScoresTable.updatedAt,
    permissionToPublish: admissionScoresTable.permissionToPublish,
    notes: admissionScoresTable.notes,
    trustedHostname: admissionScoreSourceHostsTable.hostname,
    sourceHostStatus: admissionScoreSourceHostsTable.status,
    sourceHostVerifiedAt: admissionScoreSourceHostsTable.verifiedAt,
  };
}

router.get("/admission-scores", async (req, res): Promise<void> => {
  const filters = parsed(publicScoreFiltersSchema, req.query, res);
  if (!filters || !validateGeneratedRequest(ListAdmissionScoresQueryParams, req.query, res)) return;
  const where = and(...filterConditions(filters), visibleRecord);
  const [count] = await db.select({ total: sql<number>`count(*)::int` })
    .from(admissionScoresTable)
    .innerJoin(programsTable, and(
      eq(programsTable.id, admissionScoresTable.programId),
      eq(programsTable.schoolId, admissionScoresTable.schoolId),
    ))
    .innerJoin(schoolsTable, eq(schoolsTable.id, admissionScoresTable.schoolId))
    .innerJoin(admissionScoreSourceHostsTable, and(
      eq(admissionScoreSourceHostsTable.id, admissionScoresTable.sourceHostId),
      eq(admissionScoreSourceHostsTable.schoolId, admissionScoresTable.schoolId),
    ))
    .where(where);
  const rows = await db.select(publicRecordSelect())
    .from(admissionScoresTable)
    .innerJoin(programsTable, and(
      eq(programsTable.id, admissionScoresTable.programId),
      eq(programsTable.schoolId, admissionScoresTable.schoolId),
    ))
    .innerJoin(schoolsTable, eq(schoolsTable.id, admissionScoresTable.schoolId))
    .innerJoin(admissionScoreSourceHostsTable, and(
      eq(admissionScoreSourceHostsTable.id, admissionScoresTable.sourceHostId),
      eq(admissionScoreSourceHostsTable.schoolId, admissionScoresTable.schoolId),
    ))
    .where(where)
    .orderBy(desc(admissionScoresTable.admissionYear), asc(schoolsTable.name), asc(programsTable.programName))
    .limit(filters.limit)
    .offset((filters.page - 1) * filters.limit);
  const data = rows.filter(row => publicAdmissionScoreIssue({
    status: row.status as any,
    permissionToPublish: row.permissionToPublish,
    score: row.score,
    verifiedAt: row.verifiedAt,
    sourceUrl: row.sourceUrl,
    sourceTitle: row.sourceTitle,
    sourceDate: row.sourceDate,
    sourceExcerpt: row.sourceExcerpt,
    trustedSourceHost: row.trustedHostname,
    sourceHostVerifiedAt: row.sourceHostVerifiedAt,
    sourceHostStatus: row.sourceHostStatus,
  }) === null).map(toScoreDto);
  sendGeneratedResponse(
    ListAdmissionScoresResponse,
    res,
    { data, page: filters.page, limit: filters.limit, total: Number(count?.total ?? 0) },
  );
});

router.get("/admission-scores/compare", async (req, res): Promise<void> => {
  const idsValue = req.query.ids;
  if (typeof idsValue !== "string") {
    res.status(400).json({ error: "Cần truyền 2–4 mã bản ghi trong ids." });
    return;
  }
  if (Object.keys(req.query).some(key => key !== "ids")) {
    res.status(400).json({ error: "Tham số so sánh không hợp lệ." });
    return;
  }
  if (!validateGeneratedRequest(CompareAdmissionCutoffsQueryParams, req.query, res)) return;
  const ids = idsValue.split(",").map(id => id.trim());
  if (ids.length < 2 || ids.length > 4 || ids.some(id => !z.string().uuid().safeParse(id).success) || new Set(ids).size !== ids.length) {
    res.status(400).json({ error: "Chỉ chấp nhận 2–4 mã UUID khác nhau." });
    return;
  }
  const rows = await db.select(publicRecordSelect())
    .from(admissionScoresTable)
    .innerJoin(programsTable, and(
      eq(programsTable.id, admissionScoresTable.programId),
      eq(programsTable.schoolId, admissionScoresTable.schoolId),
    ))
    .innerJoin(schoolsTable, eq(schoolsTable.id, admissionScoresTable.schoolId))
    .innerJoin(admissionScoreSourceHostsTable, and(
      eq(admissionScoreSourceHostsTable.id, admissionScoresTable.sourceHostId),
      eq(admissionScoreSourceHostsTable.schoolId, admissionScoresTable.schoolId),
    ))
    .where(and(
      inArray(admissionScoresTable.id, ids),
      visibleRecord,
      eq(admissionScoresTable.status, "PUBLISHED"),
      isNotNull(admissionScoresTable.score),
    ));
  if (rows.length !== ids.length || rows.some(row => publicAdmissionScoreIssue({
    status: row.status as any,
    permissionToPublish: row.permissionToPublish,
    score: row.score,
    verifiedAt: row.verifiedAt,
    sourceUrl: row.sourceUrl,
    sourceTitle: row.sourceTitle,
    sourceDate: row.sourceDate,
    sourceExcerpt: row.sourceExcerpt,
    trustedSourceHost: row.trustedHostname,
    sourceHostVerifiedAt: row.sourceHostVerifiedAt,
    sourceHostStatus: row.sourceHostStatus,
  }) !== null)) {
    res.status(404).json({ error: "Không tìm thấy đủ bản ghi điểm chuẩn được phép công khai." });
    return;
  }
  const requestedOrder = ids.map(id => rows.find(row => row.id.toLowerCase() === id.toLowerCase())!);
  const cutoffRows = requestedOrder.map(row => ({ ...row, scaleMaximum: Number(row.scaleMaximum) }));
  for (const row of cutoffRows) {
    if (row.scoreType !== "CUTOFF") {
      res.status(422).json({ error: "Chỉ có thể so sánh điểm chuẩn; không so sánh điểm sàn." });
      return;
    }
  }
  for (let i = 1; i < cutoffRows.length; i++) {
    const issue = scoreComparisonIssue(cutoffRows[0], cutoffRows[i]);
    if (issue) {
      res.status(422).json({ error: `Không thể so sánh: ${issue}` });
      return;
    }
  }
  sendGeneratedResponse(CompareAdmissionCutoffsResponse, res, { data: cutoffRows.map(toScoreDto) });
});

router.get("/education/schools/:schoolId/admission-scores", async (req, res): Promise<void> => {
  const path = parsed(schoolParamsSchema, req.params, res);
  const filters = parsed(editorScoreFiltersSchema, req.query, res);
  if (
    !path ||
    !validateGeneratedRequest(ListSchoolAdmissionScoresParams, req.params, res) ||
    !filters ||
    !validateGeneratedRequest(ListSchoolAdmissionScoresQueryParams, req.query, res) ||
    !await requireEducationAccess(req, res, path.schoolId, viewRoles)
  ) return;
  const where = and(eq(admissionScoresTable.schoolId, path.schoolId), ...filterConditions(filters));
  const [count] = await db.select({ total: sql<number>`count(*)::int` })
    .from(admissionScoresTable)
    .innerJoin(programsTable, and(eq(programsTable.id, admissionScoresTable.programId), eq(programsTable.schoolId, path.schoolId)))
    .innerJoin(schoolsTable, eq(schoolsTable.id, path.schoolId))
    .where(where);
  const rows = await db.select(publicRecordSelect())
    .from(admissionScoresTable)
    .innerJoin(programsTable, and(
      eq(programsTable.id, admissionScoresTable.programId),
      eq(programsTable.schoolId, path.schoolId),
    ))
    .innerJoin(schoolsTable, eq(schoolsTable.id, path.schoolId))
    .leftJoin(admissionScoreSourceHostsTable, and(
      eq(admissionScoreSourceHostsTable.id, admissionScoresTable.sourceHostId),
      eq(admissionScoreSourceHostsTable.schoolId, path.schoolId),
    ))
    .where(where)
    .orderBy(desc(admissionScoresTable.admissionYear), asc(programsTable.programName))
    .limit(filters.limit)
    .offset((filters.page - 1) * filters.limit);
  sendGeneratedResponse(
    ListSchoolAdmissionScoresResponse,
    res,
    { data: rows.map(toScoreDto), page: filters.page, limit: filters.limit, total: Number(count?.total ?? 0) },
  );
});

async function programBelongsToSchool(programId: string, schoolId: number): Promise<boolean> {
  const [program] = await db.select({ id: programsTable.id, hierarchyLevel: programsTable.hierarchyLevel }).from(programsTable)
    .where(and(eq(programsTable.id, programId), eq(programsTable.schoolId, schoolId)));
  return Boolean(program && program.hierarchyLevel >= 4);
}

async function resolveTrustedSource(schoolId: number, sourceUrl: string | null | undefined) {
  if (!sourceUrl) return { sourceHostId: null as string | null, sourceUrl: null as string | null };
  const hosts = await db.select().from(admissionScoreSourceHostsTable).where(and(
    eq(admissionScoreSourceHostsTable.schoolId, schoolId),
    eq(admissionScoreSourceHostsTable.status, "active"),
    isNotNull(admissionScoreSourceHostsTable.verifiedAt),
  ));
  const source = safeOfficialSourceUrl(sourceUrl, hosts.map(host => host.hostname));
  if (!source) return null;
  const host = hosts.find(candidate => candidate.hostname.toLowerCase().replace(/\.$/, "") === source.hostname);
  return host ? { sourceHostId: host.id, sourceUrl: source.normalizedUrl } : null;
}

async function canWrite(req: any, res: any, schoolId: number) {
  const auth = await requireEducationAccess(req, res, schoolId, editorRoles);
  if (!auth) return null;
  if (!canEditAdmissionScore(auth.role)) {
    res.status(403).json({ error: "Vai trò này chỉ được xem dữ liệu điểm." });
    return null;
  }
  return auth;
}

function toAdmissionSourceHostDto(row: any, audit: any[] = []) {
  return {
    id: row.id,
    schoolId: row.schoolId,
    hostname: row.hostname,
    status: row.status,
    evidenceUrl: row.evidenceUrl ?? null,
    evidenceTitle: row.evidenceTitle ?? null,
    evidenceExcerpt: row.evidenceExcerpt ?? null,
    verifiedAt: row.verifiedAt ?? null,
    verifiedBy: row.verifiedBy ?? null,
    createdAt: row.createdAt,
    audit: audit.map(entry => ({
      id: entry.id,
      actorUserId: entry.actorUserId ?? null,
      action: entry.action,
      beforeJson: entry.beforeJson ?? null,
      afterJson: entry.afterJson ?? null,
      createdAt: entry.createdAt,
    })),
  };
}

async function hostAuditRows(schoolId: number, ids: string[]) {
  if (ids.length === 0) return [];
  return db.select().from(auditLogsTable).where(and(
    eq(auditLogsTable.schoolId, schoolId),
    eq(auditLogsTable.entityType, "admission_source_host"),
    inArray(auditLogsTable.entityId, ids),
  )).orderBy(desc(auditLogsTable.createdAt));
}

router.get("/education/schools/:schoolId/admission-source-hosts", async (req, res): Promise<void> => {
  const path = parsed(schoolParamsSchema, req.params, res);
  if (
    !path ||
    !validateGeneratedRequest(ListSchoolAdmissionSourceHostsParams, req.params, res) ||
    !await requireEducationAccess(req, res, path.schoolId, viewRoles)
  ) return;
  const hosts = await db.select().from(admissionScoreSourceHostsTable)
    .where(eq(admissionScoreSourceHostsTable.schoolId, path.schoolId))
    .orderBy(asc(admissionScoreSourceHostsTable.hostname));
  const audits = await hostAuditRows(path.schoolId, hosts.map(host => host.id));
  const data = hosts.map(host => toAdmissionSourceHostDto(
    host,
    audits.filter(entry => entry.entityId === host.id),
  ));
  sendGeneratedResponse(ListSchoolAdmissionSourceHostsResponse, res, { data, total: data.length });
});

router.post("/education/schools/:schoolId/admission-source-hosts", async (req, res): Promise<void> => {
  const path = parsed(schoolParamsSchema, req.params, res);
  if (!path || !validateGeneratedRequest(CreateSchoolAdmissionSourceHostParams, req.params, res)) return;
  const auth = await requireEducationAccess(req, res, path.schoolId, platformRoles);
  if (!auth || !canReviewAdmissionScore(auth.role)) {
    if (auth) res.status(403).json({ error: "Chỉ quản trị nền tảng được đăng ký host nguồn chính thức." });
    return;
  }
  const body = parsed(sourceHostRegistrationSchema, req.body, res);
  if (!body || !validateGeneratedRequest(CreateSchoolAdmissionSourceHostBody, req.body, res)) return;
  const hostname = normalizeOfficialHostname(body.hostname);
  const evidenceUrl = safeOfficialEvidenceUrl(body.evidenceUrl);
  if (!hostname || !evidenceUrl) {
    res.status(400).json({ error: "Host hoặc URL bằng chứng không an toàn." });
    return;
  }
  const [existing] = await db.select({ id: admissionScoreSourceHostsTable.id })
    .from(admissionScoreSourceHostsTable)
    .where(and(
      eq(admissionScoreSourceHostsTable.schoolId, path.schoolId),
      eq(admissionScoreSourceHostsTable.hostname, hostname),
    ));
  if (existing) {
    res.status(409).json({ error: "Host này đã được đăng ký cho trường." });
    return;
  }
  try {
    const result = await db.transaction(async tx => {
      const [row] = await tx.insert(admissionScoreSourceHostsTable).values({
        schoolId: path.schoolId,
        hostname,
        status: "pending",
        evidenceUrl,
        evidenceTitle: body.evidenceTitle,
        evidenceExcerpt: body.evidenceExcerpt,
      }).returning();
      const [audit] = await tx.insert(auditLogsTable).values({
        schoolId: path.schoolId,
        actorUserId: auth.userId,
        entityType: "admission_source_host",
        entityId: row.id,
        action: "registered",
        afterJson: row,
      }).returning();
      return { row, audit };
    });
    sendGeneratedResponse(
      CreateSchoolAdmissionSourceHostResponse,
      res,
      toAdmissionSourceHostDto(result.row, [result.audit]),
      201,
    );
  } catch (error) {
    if ((error as { code?: string }).code === "23505") {
      res.status(409).json({ error: "Host này đã được đăng ký cho trường." });
      return;
    }
    throw error;
  }
});

router.post("/education/schools/:schoolId/admission-source-hosts/:id/review", async (req, res): Promise<void> => {
  const path = parsed(recordParamsSchema, req.params, res);
  if (!path || !validateGeneratedRequest(ReviewSchoolAdmissionSourceHostParams, req.params, res)) return;
  const auth = await requireEducationAccess(req, res, path.schoolId, platformRoles);
  if (!auth || !canReviewAdmissionScore(auth.role)) {
    if (auth) res.status(403).json({ error: "Chỉ quản trị nền tảng được duyệt hoặc vô hiệu hóa host." });
    return;
  }
  const body = parsed(sourceHostReviewSchema, req.body, res);
  if (!body || !validateGeneratedRequest(ReviewSchoolAdmissionSourceHostBody, req.body, res)) return;
  const result = await db.transaction(async tx => {
    const [before] = await tx.select().from(admissionScoreSourceHostsTable).where(and(
      eq(admissionScoreSourceHostsTable.id, path.id),
      eq(admissionScoreSourceHostsTable.schoolId, path.schoolId),
    )).for("update");
    if (!before) return { kind: "missing" as const };
    const transition = admissionSourceHostTransition(before.status, body.action);
    if (!transition) return { kind: "already-state" as const };
    const update = transition.verifyNow
      ? { status: transition.status, verifiedAt: new Date(), verifiedBy: auth.userId }
      : { status: transition.status };
    const [after] = await tx.update(admissionScoreSourceHostsTable).set(update).where(and(
      eq(admissionScoreSourceHostsTable.id, path.id),
      eq(admissionScoreSourceHostsTable.schoolId, path.schoolId),
    )).returning();
    const [audit] = await tx.insert(auditLogsTable).values({
      schoolId: path.schoolId,
      actorUserId: auth.userId,
      entityType: "admission_source_host",
      entityId: after.id,
      action: body.action === "approve" ? "approved" : "disabled",
      beforeJson: before,
      afterJson: after,
    }).returning();
    return { kind: "ok" as const, row: after, audit };
  });
  if (result.kind === "missing") {
    res.status(404).json({ error: "Không tìm thấy host thuộc trường." });
  } else if (result.kind === "already-state") {
    res.status(409).json({ error: "Host đã ở trạng thái yêu cầu." });
  } else {
    const audits = await hostAuditRows(path.schoolId, [result.row.id]);
    sendGeneratedResponse(
      ReviewSchoolAdmissionSourceHostResponse,
      res,
      toAdmissionSourceHostDto(result.row, audits),
    );
  }
});

router.post("/education/schools/:schoolId/admission-scores", async (req, res): Promise<void> => {
  const path = parsed(schoolParamsSchema, req.params, res);
  if (!path || !validateGeneratedRequest(CreateSchoolAdmissionScoreParams, req.params, res)) return;
  const auth = await canWrite(req, res, path.schoolId);
  if (!auth) return;
  const body = parsed(scoreRecordInputSchema, req.body, res);
  if (!body || !validateGeneratedRequest(CreateSchoolAdmissionScoreBody, req.body, res)) return;
  if (!await programBelongsToSchool(body.programId, path.schoolId)) {
    res.status(400).json({ error: "Chương trình không thuộc trường được chỉ định." });
    return;
  }
  if (body.admissionCycleId) {
    const [cycle] = await db.select({ id: admissionCyclesTable.id }).from(admissionCyclesTable).where(and(
      eq(admissionCyclesTable.id, body.admissionCycleId),
      eq(admissionCyclesTable.schoolId, path.schoolId),
      eq(admissionCyclesTable.admissionYear, body.admissionYear),
    ));
    if (!cycle) { res.status(400).json({ error: "Đợt tuyển sinh không thuộc trường hoặc không khớp năm." }); return; }
  }
  const source = await resolveTrustedSource(path.schoolId, body.sourceUrl);
  if (!source) {
    res.status(400).json({ error: "Nguồn phải dùng HTTPS trên host chính thức đã được platform duyệt cho trường." });
    return;
  }
  const [created] = await db.transaction(async tx => {
    const [row] = await tx.insert(admissionScoresTable).values({
      schoolId: path.schoolId,
      programId: body.programId,
      admissionCycleId: body.admissionCycleId ?? null,
      admissionYear: body.admissionYear,
      publicationScope: body.publicationScope ?? null,
      scoreType: body.scoreType,
      methodCode: body.methodCode,
      methodLabel: body.methodLabel,
      combinationCode: body.combinationCode ?? null,
      scaleMaximum: String(body.scaleMaximum),
      scoringBasis: body.scoringBasis,
      score: body.score == null ? null : String(body.score),
      status: "UNVERIFIED",
      sourceUrl: source.sourceUrl,
      sourceHostId: source.sourceHostId,
      sourceTitle: body.sourceTitle ?? null,
      sourceDate: body.sourceDate ?? null,
      sourceExcerpt: body.sourceExcerpt ?? null,
      notes: body.notes ?? null,
      permissionToPublish: false,
    }).returning();
    await tx.insert(auditLogsTable).values({
      schoolId: path.schoolId, actorUserId: auth.userId, entityType: "admission_score",
      entityId: row.id, action: "created", afterJson: row,
    });
    return [row];
  });
  sendGeneratedResponse(CreateSchoolAdmissionScoreResponse, res, await editorScoreDto(created), 201);
});

router.put("/education/schools/:schoolId/admission-scores/:id", async (req, res): Promise<void> => {
  const path = parsed(recordParamsSchema, req.params, res);
  if (!path || !validateGeneratedRequest(UpdateSchoolAdmissionScoreParams, req.params, res)) return;
  const auth = await canWrite(req, res, path.schoolId);
  if (!auth) return;
  const body = parsed(scoreRecordInputSchema, req.body, res);
  if (!body || !validateGeneratedRequest(UpdateSchoolAdmissionScoreBody, req.body, res)) return;
  if (!await programBelongsToSchool(body.programId, path.schoolId)) {
    res.status(400).json({ error: "Chương trình không thuộc trường được chỉ định." });
    return;
  }
  if (body.admissionCycleId) {
    const [cycle] = await db.select({ id: admissionCyclesTable.id }).from(admissionCyclesTable).where(and(
      eq(admissionCyclesTable.id, body.admissionCycleId),
      eq(admissionCyclesTable.schoolId, path.schoolId),
      eq(admissionCyclesTable.admissionYear, body.admissionYear),
    ));
    if (!cycle) { res.status(400).json({ error: "Đợt tuyển sinh không thuộc trường hoặc không khớp năm." }); return; }
  }
  const source = await resolveTrustedSource(path.schoolId, body.sourceUrl);
  if (!source) {
    res.status(400).json({ error: "Nguồn phải dùng HTTPS trên host chính thức đã được platform duyệt cho trường." });
    return;
  }
  const result = await db.transaction(async tx => {
    const [before] = await tx.select().from(admissionScoresTable).where(and(
      eq(admissionScoresTable.id, path.id), eq(admissionScoresTable.schoolId, path.schoolId),
    )).for("update");
    if (!before) return null;
    const [after] = await tx.update(admissionScoresTable).set({
      programId: body.programId,
      admissionCycleId: body.admissionCycleId ?? null,
      admissionYear: body.admissionYear,
      publicationScope: body.publicationScope ?? null,
      scoreType: body.scoreType,
      methodCode: body.methodCode,
      methodLabel: body.methodLabel,
      combinationCode: body.combinationCode ?? null,
      scaleMaximum: String(body.scaleMaximum),
      scoringBasis: body.scoringBasis,
      score: body.score == null ? null : String(body.score),
      sourceUrl: source.sourceUrl,
      sourceHostId: source.sourceHostId,
      sourceTitle: body.sourceTitle ?? null,
      sourceDate: body.sourceDate ?? null,
      sourceExcerpt: body.sourceExcerpt ?? null,
      notes: body.notes ?? null,
      status: "UNVERIFIED",
      permissionToPublish: false,
      verifiedAt: null,
      verifiedBy: null,
      revision: randomUUID(),
      updatedAt: new Date(),
    }).where(and(eq(admissionScoresTable.id, path.id), eq(admissionScoresTable.schoolId, path.schoolId))).returning();
    await tx.insert(auditLogsTable).values({
      schoolId: path.schoolId, actorUserId: auth.userId, entityType: "admission_score",
      entityId: after.id, action: "updated", beforeJson: before, afterJson: after,
    });
    return after;
  });
  if (!result) {
    res.status(404).json({ error: "Không tìm thấy bản ghi thuộc trường được phép." });
    return;
  }
  sendGeneratedResponse(UpdateSchoolAdmissionScoreResponse, res, await editorScoreDto(result));
});

router.delete("/education/schools/:schoolId/admission-scores/:id", async (req, res): Promise<void> => {
  const path = parsed(recordParamsSchema, req.params, res);
  if (!path || !validateGeneratedRequest(DeleteSchoolAdmissionScoreParams, req.params, res)) return;
  const auth = await canWrite(req, res, path.schoolId);
  if (!auth) return;
  const deleted = await db.transaction(async tx => {
    const [before] = await tx.select().from(admissionScoresTable).where(and(
      eq(admissionScoresTable.id, path.id), eq(admissionScoresTable.schoolId, path.schoolId),
    ));
    if (!before) return false;
    await tx.delete(admissionScoresTable).where(and(
      eq(admissionScoresTable.id, path.id), eq(admissionScoresTable.schoolId, path.schoolId),
    ));
    await tx.insert(auditLogsTable).values({
      schoolId: path.schoolId, actorUserId: auth.userId, entityType: "admission_score",
      entityId: before.id, action: "deleted", beforeJson: before,
    });
    return true;
  });
  if (!deleted) {
    res.status(404).json({ error: "Không tìm thấy bản ghi thuộc trường được phép." });
    return;
  }
  if (!validateGeneratedResponse(DeleteSchoolAdmissionScoreResponse, res, undefined)) return;
  res.status(204).end();
});

router.post("/education/schools/:schoolId/admission-scores/:id/review", async (req, res): Promise<void> => {
  const path = parsed(recordParamsSchema, req.params, res);
  if (!path || !validateGeneratedRequest(ReviewSchoolAdmissionScoreParams, req.params, res)) return;
  const auth = await requireEducationAccess(req, res, path.schoolId, platformRoles);
  if (!auth) return;
  if (!canReviewAdmissionScore(auth.role)) {
    res.status(403).json({ error: "Chỉ platform admin được xác minh và duyệt công bố điểm." });
    return;
  }
  const body = parsed(scoreReviewInputSchema, req.body, res);
  if (!body || !validateGeneratedRequest(ReviewSchoolAdmissionScoreBody, req.body, res)) return;
  if (
    body.permissionToPublish !== ["PUBLISHED", "NOT_PUBLISHED"].includes(body.status) ||
    (body.status === "PUBLISHED" && !body.verifiedOfficialSource) ||
    (body.status === "NOT_PUBLISHED" && !body.verifiedOfficialSource)
  ) {
    res.status(400).json({ error: "Trạng thái và quyền công bố không hợp lệ; nội dung công khai cần xác minh nguồn." });
    return;
  }
  const result = await db.transaction(async tx => {
    const locked = await lockAdmissionScoreRevision(tx, path.id, path.schoolId, body.expectedRevision);
    if (locked.kind === "missing") return { kind: "missing" as const };
    if (locked.kind === "stale") return { kind: "stale" as const };
    const before = locked.row;
    if (body.status === "PUBLISHED" && before.score == null) return { kind: "missing-score" as const };
    if (body.status === "NOT_PUBLISHED" && before.score != null) return { kind: "unexpected-score" as const };
    if (scoreReviewProvenanceIssue(body.status, before)) return { kind: "missing-provenance" as const };
    let verifiedAt: Date | null = null;
    let verifiedBy: string | null = null;
    if (body.verifiedOfficialSource) {
      const source = await resolveTrustedSource(path.schoolId, before.sourceUrl);
      if (!source?.sourceHostId || source.sourceHostId !== before.sourceHostId) {
        return { kind: "untrusted-source" as const };
      }
      verifiedAt = new Date();
      verifiedBy = auth.userId;
    }
    const [after] = await tx.update(admissionScoresTable).set({
      status: body.status,
      permissionToPublish: body.permissionToPublish,
      verifiedAt,
      verifiedBy,
      revision: randomUUID(),
      updatedAt: new Date(),
    }).where(and(
      eq(admissionScoresTable.id, path.id),
      eq(admissionScoresTable.schoolId, path.schoolId),
      eq(admissionScoresTable.revision, body.expectedRevision),
    )).returning();
    if (!after) return { kind: "stale" as const };
    await tx.insert(auditLogsTable).values({
      schoolId: path.schoolId, actorUserId: auth.userId, entityType: "admission_score",
      entityId: after.id, action: "reviewed", beforeJson: before, afterJson: after,
    });
    return { kind: "ok" as const, row: after };
  });
  if (result.kind === "missing") {
    res.status(404).json({ error: "Không tìm thấy bản ghi thuộc trường." });
  } else if (result.kind === "stale") {
    res.status(409).json({ error: "Bản ghi đã thay đổi; hãy tải lại trước khi duyệt." });
  } else if (result.kind === "missing-score") {
    res.status(400).json({ error: "Không thể công bố khi chưa có điểm số." });
  } else if (result.kind === "unexpected-score") {
    res.status(400).json({ error: "Điểm chưa công bố phải không có giá trị số." });
  } else if (result.kind === "untrusted-source") {
    res.status(400).json({ error: "Nguồn không thuộc host chính thức đã được platform duyệt." });
  } else if (result.kind === "missing-provenance") {
    res.status(400).json({ error: "Cần tiêu đề, ngày và trích đoạn nguồn chính thức trước khi duyệt công khai." });
  } else {
    sendGeneratedResponse(ReviewSchoolAdmissionScoreResponse, res, await editorScoreDto(result.row));
  }
});

export default router;