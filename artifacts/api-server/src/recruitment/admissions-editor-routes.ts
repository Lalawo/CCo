/**
 * Bàn làm việc tuyển sinh của trường (spec ADS-15..19).
 *
 * - ADS-15: tạo đợt từ mẫu, từ đợt năm trước hoặc để trống; sửa thông tin chung, lịch, hồ sơ, hỏi đáp.
 * - ADS-16: lưu cả danh sách phương thức một lần, có thang điểm, điều kiện và thành phần của phương thức kết hợp.
 * - ADS-17: lưu cả bảng ngành, chỉ tiêu, tổ hợp, học phí một lần; thêm nhiều ngành một lần.
 * - ADS-18: nhập điểm sàn, điểm chuẩn theo bảng. Bản ghi luôn là "chờ duyệt": chỉ quản trị nền tảng công bố được.
 * - ADS-19: công bố và gỡ đợt; máy chủ tự kiểm tra các mục bắt buộc.
 */
import { randomUUID } from "node:crypto";
import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import {
  db, admissionCyclesTable, admissionMethodsTable, admissionQuotasTable, admissionScoresTable, admissionScoreSourceHostsTable, auditLogsTable, programsTable,
  type AdmissionCycleDetails, type AdmissionMethodDetails,
} from "@workspace/db";
import { safeOfficialEvidenceUrl } from "../lib/admissionScorePolicy";
import { requireSchoolAccess } from "./access";
import { ADMISSION_ROLES } from "./admissions-routes";
import { HttpError, parse, plainText } from "./http";
import { userOf, type createAuth } from "./identity";

const C = admissionCyclesTable;
const M = admissionMethodsTable;
const Q = admissionQuotasTable;
const S = admissionScoresTable;
const P = programsTable;
type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const schoolParam = z.object({ schoolId: z.coerce.number().int().positive() });
const cycleParam = schoolParam.extend({ cycleId: z.uuid() });
const text = (max: number) => z.string().trim().max(max).transform(plainText);
const day = z.iso.date("Ngày không hợp lệ").nullable();
const webUrl = z.string().trim().max(2048).refine((v) => /^https?:\/\/[^\s/]+\.[^\s]+$/i.test(v), "Đường dẫn phải bắt đầu bằng http:// hoặc https://");
const code = z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9._-]{0,39}$/, "Mã chỉ gồm chữ không dấu, số, dấu chấm, gạch ngang");

const cycleDetails = z.object({
  intro: text(3000).optional(), highlights: z.array(text(160).pipe(z.string().min(1))).max(8).optional(),
  audience: text(3000).optional(), sourcingArea: text(1000).optional(), tieBreak: text(1500).optional(), conversionRule: text(3000).optional(),
  priorityPolicy: text(3000).optional(), scholarships: text(3000).optional(),
  hotline: text(120).optional(), email: z.union([z.literal(""), z.email("Email không hợp lệ").max(200)]).optional(), address: text(300).optional(),
  milestones: z.array(z.object({ label: text(200).pipe(z.string().min(1, "Nhập tên mốc")), date: day.optional(), endDate: day.optional(), note: text(500).optional() })
    .refine((m) => !m.date || !m.endDate || m.endDate >= m.date, "Mốc có ngày kết thúc trước ngày bắt đầu")).max(30).optional(),
  documents: z.array(z.object({ name: text(250).pipe(z.string().min(1, "Nhập tên giấy tờ")), note: text(300).optional(), required: z.boolean().optional() })).max(30).optional(),
  faqs: z.array(z.object({ q: text(300).pipe(z.string().min(1, "Nhập câu hỏi")), a: text(2000).pipe(z.string().min(1, "Nhập câu trả lời")) })).max(30).optional(),
});
const methodDetails = z.object({
  conditions: text(3000).optional(), threshold: text(1000).optional(), documents: text(2000).optional(), bonusPolicy: text(1000).optional(),
  scaleMaximum: z.number().positive().max(99_999).optional(), scoringBasis: text(200).optional(),
  components: z.array(z.object({ label: text(160).pipe(z.string().min(1, "Nhập tên thành phần")), weight: z.number().min(0).max(1) })).max(6).optional(),
}).refine((d) => !d.components?.length || Math.abs(d.components.reduce((a, c) => a + c.weight, 0) - 1) < 0.0005, "Tổng trọng số của phương thức kết hợp phải bằng 1,00");
const methodInput = z.object({
  id: z.uuid().optional(), code, name: text(200).pipe(z.string().min(3, "Nhập tên phương thức")), description: text(3000).nullable().optional(),
  startDate: day.optional(), endDate: day.optional(), details: methodDetails.default({}),
}).refine((m) => !m.startDate || !m.endDate || m.endDate >= m.startDate, "Phương thức có ngày kết thúc trước ngày bắt đầu");
const methodList = z.array(methodInput).max(20).refine((list) => new Set(list.map((m) => m.code)).size === list.length, "Mã phương thức bị trùng trong đợt");

const cycleFields = z.object({
  cycleName: text(200).pipe(z.string().min(3, "Nhập tên đợt")), admissionYear: z.number().int().min(2000).max(2100),
  startDate: day, endDate: day, applyUrl: webUrl.nullable(), sourceUrl: webUrl.nullable(), details: cycleDetails,
});
const createCycle = cycleFields.partial().required({ cycleName: true, admissionYear: true }).extend({ methods: methodList.optional(), copyFrom: z.uuid().optional() });

const quotaRow = z.object({
  id: z.uuid().optional(), programId: z.uuid(), methodId: z.uuid(), quota: z.number().int().min(0).max(100_000).nullable(),
  combinations: z.array(code).max(30).default([]), tuitionAmount: z.number().min(0).max(999_999_999_999).nullable().optional(),
  tuitionPeriod: text(80).nullable().optional(), scholarshipDetails: text(3000).nullable().optional(),
});
const programInput = z.object({ code: z.string().trim().min(2, "Nhập mã ngành").max(80).transform(plainText), name: text(250).pipe(z.string().min(2, "Nhập tên ngành")), degreeLevel: z.enum(["Đại học", "Cao đẳng", "Trung cấp", "Thạc sĩ", "Tiến sĩ"]).default("Đại học") });

const threeDecimals = z.number().min(0).max(99_999.999).refine((v) => Math.abs(v * 1000 - Math.round(v * 1000)) < 1e-6, "Điểm tối đa 3 chữ số thập phân");
const scoreBatch = z.object({
  admissionYear: z.number().int().min(1990).max(2100), scoreType: z.enum(["FLOOR", "CUTOFF"]), methodCode: code, methodLabel: text(160).pipe(z.string().min(3, "Chọn phương thức")),
  scaleMaximum: threeDecimals.refine((v) => v > 0, "Thang điểm phải lớn hơn 0"), scoringBasis: text(200).pipe(z.string().min(1, "Nhập cách tính điểm")), cycleId: z.uuid().nullable().optional(),
  source: z.object({
    url: webUrl, title: text(250).pipe(z.string().min(3, "Nhập tên thông báo")), date: z.iso.date("Nhập ngày thông báo"), excerpt: text(3000).pipe(z.string().min(5, "Nhập trích đoạn thông báo")),
  }).nullable().optional(),
  rows: z.array(z.object({ programId: z.uuid(), combinationCode: code.nullable().optional(), score: threeDecimals })).min(1, "Nhập ít nhất một điểm").max(500),
}).superRefine((b, ctx) => {
  if (b.rows.some((r) => r.score > b.scaleMaximum)) ctx.addIssue({ code: "custom", path: ["rows"], message: `Có điểm vượt thang ${b.scaleMaximum}` });
  if (new Set(b.rows.map((r) => `${r.programId}|${r.combinationCode ?? ""}`)).size !== b.rows.length) ctx.addIssue({ code: "custom", path: ["rows"], message: "Một ngành và tổ hợp bị nhập hai lần" });
});

const log = (tx: Tx, schoolId: number, actor: string | null, entityType: string, entityId: string, action: string, afterJson?: unknown, beforeJson?: unknown) =>
  tx.insert(auditLogsTable).values({ schoolId, actorUserId: actor, entityType, entityId, action, afterJson, beforeJson });

/** Khóa đợt để hai người cùng lưu một bảng không ghi đè lẫn nhau giữa chừng. */
async function lockCycle(tx: Tx, schoolId: number, cycleId: string) {
  const [cycle] = await tx.select().from(C).where(and(eq(C.id, cycleId), eq(C.schoolId, schoolId))).for("update");
  if (!cycle) throw new HttpError(404, "Không tìm thấy đợt tuyển sinh của trường.");
  return cycle;
}
const isPublic = (c: { publishedAt: Date | null; status: string }) => !!c.publishedAt || ["open", "published", "active"].includes(c.status);

async function saveMethods(tx: Tx, cycleId: string, methods: z.infer<typeof methodList>) {
  const existing = await tx.select({ id: M.id, code: M.methodCode }).from(M).where(eq(M.admissionCycleId, cycleId));
  const known = new Set(existing.map((m) => m.id));
  if (methods.some((m) => m.id && !known.has(m.id))) throw new HttpError(400, "Phương thức không thuộc đợt này.");
  const kept = new Set(methods.map((m) => m.id).filter(Boolean));
  const removed = existing.filter((m) => !kept.has(m.id));
  if (removed.length) {
    const ids = removed.map((m) => m.id);
    const [used] = await tx.select({ n: sql<number>`count(*)::int` }).from(Q).where(inArray(Q.methodId, ids));
    const [chosen] = (await tx.execute<{ n: number }>(sql`select count(*)::int as n from application_choices where method_id in (${sql.join(ids.map((i) => sql`${i}::uuid`), sql`, `)})`)).rows;
    if (used?.n || chosen?.n) throw new HttpError(409, "Phương thức bị xóa đang có chỉ tiêu hoặc hồ sơ thí sinh. Hãy xóa chỉ tiêu của phương thức đó trước.");
    await tx.delete(M).where(inArray(M.id, ids));
  }
  // Đổi mã qua mã tạm trước, để hoán đổi mã giữa hai phương thức không vướng ràng buộc duy nhất.
  for (const m of methods) if (m.id) await tx.update(M).set({ methodCode: `~${m.id}` }).where(eq(M.id, m.id));
  for (const [i, m] of methods.entries()) {
    const values = { methodCode: m.code, methodName: m.name, description: m.description || null, startDate: m.startDate ?? null, endDate: m.endDate ?? null, details: m.details as AdmissionMethodDetails, sortOrder: i };
    if (m.id) await tx.update(M).set(values).where(eq(M.id, m.id));
    else await tx.insert(M).values({ admissionCycleId: cycleId, ...values });
  }
}

/** Chỗ trống trong mẫu mà trường phải tự điền; còn sót thì chưa công bố được. */
const TEMPLATE_BLANK = "____";

/** ADS-19: những mục thí sinh cần để quyết định. Thiếu mục bắt buộc thì chưa công bố được. */
export function publishIssues(cycle: { startDate: string | null; endDate: string | null; details: AdmissionCycleDetails }, methods: { details: AdmissionMethodDetails }[], quotaRows: { quota: number | null }[]): string[] {
  const d = cycle.details;
  return [
    !cycle.startDate || !cycle.endDate ? "Chưa có thời gian nhận hồ sơ" : cycle.endDate < cycle.startDate ? "Ngày kết thúc trước ngày bắt đầu" : null,
    !d.audience?.trim() ? "Chưa có đối tượng và điều kiện dự tuyển" : null,
    !d.hotline?.trim() && !d.email?.trim() ? "Chưa có điện thoại hoặc email tư vấn" : null,
    !methods.length ? "Chưa có phương thức tuyển sinh" : null,
    !quotaRows.some((q) => (q.quota ?? 0) > 0) ? "Chưa có chỉ tiêu theo ngành" : null,
    JSON.stringify([d, methods.map((m) => m.details)]).includes(TEMPLATE_BLANK) ? `Còn chỗ trống ${TEMPLATE_BLANK} trong nội dung mẫu chưa điền` : null,
  ].filter((v): v is string => !!v);
}

async function editorPayload(schoolId: number, cycleId: string) {
  const [cycle] = await db.select().from(C).where(and(eq(C.id, cycleId), eq(C.schoolId, schoolId)));
  if (!cycle) throw new HttpError(404, "Không tìm thấy đợt tuyển sinh của trường.");
  const [methods, quotas] = await Promise.all([
    db.select({ id: M.id, code: M.methodCode, name: M.methodName, description: M.description, startDate: M.startDate, endDate: M.endDate, details: M.details })
      .from(M).where(eq(M.admissionCycleId, cycleId)).orderBy(asc(M.sortOrder), asc(M.methodCode)),
    db.select({ id: Q.id, programId: Q.programId, methodId: Q.methodId, quota: Q.quota, combinations: Q.combinations, combinationCode: Q.combinationCode, tuitionAmount: Q.tuitionAmount, tuitionPeriod: Q.tuitionPeriod, scholarshipDetails: Q.scholarshipDetails })
      .from(Q).where(eq(Q.admissionCycleId, cycleId)).orderBy(asc(Q.id)),
  ]);
  return {
    cycle: {
      id: cycle.id, cycleName: cycle.cycleName, admissionYear: cycle.admissionYear, startDate: cycle.startDate, endDate: cycle.endDate, applyUrl: cycle.applyUrl, sourceUrl: cycle.sourceUrl,
      details: cycle.details, isPublic: isPublic(cycle), publishedAt: cycle.publishedAt, updatedAt: cycle.updatedAt,
    },
    methods,
    // Dữ liệu cũ mỗi dòng một tổ hợp vẫn đọc được như danh sách tổ hợp.
    quotas: quotas.map(({ combinationCode, tuitionAmount, ...q }) => ({ ...q, combinations: q.combinations.length ? q.combinations : combinationCode ? [combinationCode] : [], tuitionAmount: tuitionAmount == null ? null : Number(tuitionAmount) })),
    issues: publishIssues(cycle, methods, quotas),
  };
}

export function admissionsEditorRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  const access = async (res: Parameters<typeof userOf>[0], schoolId: number) => {
    const user = userOf(res);
    await requireSchoolAccess(user, schoolId, ADMISSION_ROLES);
    return user.authProviderId;
  };

  router.get("/:schoolId/admission-editor/programs", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await access(res, schoolId);
    res.json(await db.select({ id: P.id, code: P.programCode, name: P.programName, degreeLevel: P.degreeLevel }).from(P)
      .where(and(eq(P.schoolId, schoolId), eq(P.status, "active"), sql`${P.hierarchyLevel} >= 4`)).orderBy(asc(P.programName)).limit(1000));
  });

  /** Thêm nhiều ngành một lần (dán từ Excel). Mã đã có thì bỏ qua, không sửa tên ngành cũ. */
  router.post("/:schoolId/admission-editor/programs", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    const actor = await access(res, schoolId);
    const { items } = parse(z.object({ items: z.array(programInput).min(1, "Nhập ít nhất một ngành").max(300) }), req.body);
    const unique = [...new Map(items.map((i) => [i.code.toLowerCase(), i])).values()];
    const created = await db.transaction(async (tx) => {
      const rows = await tx.insert(P).values(unique.map((i) => ({ schoolId, programCode: i.code, programName: i.name, degreeLevel: i.degreeLevel }))).onConflictDoNothing().returning({ id: P.id, code: P.programCode });
      for (const r of rows) await log(tx, schoolId, actor, "program", r.id, "created", r);
      return rows;
    });
    res.status(201).json({ created: created.length, skipped: items.length - created.length });
  });

  /** ADS-15: tạo đợt trống, từ mẫu (nội dung mẫu gửi kèm) hoặc sao chép đợt cũ. */
  router.post("/:schoolId/admission-editor/cycles", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    const actor = await access(res, schoolId);
    const { copyFrom, methods, ...body } = parse(createCycle, req.body);
    const id = await db.transaction(async (tx) => {
      const [same] = await tx.select({ id: C.id }).from(C).where(and(eq(C.schoolId, schoolId), eq(C.admissionYear, body.admissionYear), eq(C.cycleName, body.cycleName)));
      if (same) throw new HttpError(409, `Trường đã có "${body.cycleName}" năm ${body.admissionYear}. Hãy đặt tên khác.`);
      let details = (body.details ?? {}) as AdmissionCycleDetails;
      let applyUrl = body.applyUrl ?? null;
      const source = copyFrom ? await lockCycle(tx, schoolId, copyFrom) : null;
      if (source) {
        // Ngày của năm cũ không còn đúng: giữ tên mốc, để trống ngày cho trường điền lại.
        details = { ...source.details, milestones: source.details.milestones?.map(({ date: _d, endDate: _e, ...m }) => m) };
        applyUrl = source.applyUrl;
      }
      const [cycle] = await tx.insert(C).values({ schoolId, ...body, details, applyUrl, status: "draft" }).returning({ id: C.id });
      if (source) {
        const oldMethods = await tx.select().from(M).where(eq(M.admissionCycleId, source.id));
        const idMap = new Map<string, string>();
        for (const m of oldMethods) {
          const [copy] = await tx.insert(M).values({ admissionCycleId: cycle!.id, methodCode: m.methodCode, methodName: m.methodName, description: m.description, details: m.details, sortOrder: m.sortOrder }).returning({ id: M.id });
          idMap.set(m.id, copy!.id);
        }
        const oldQuotas = await tx.select().from(Q).where(eq(Q.admissionCycleId, source.id));
        if (oldQuotas.length) await tx.insert(Q).values(oldQuotas.map((q) => ({
          admissionCycleId: cycle!.id, programId: q.programId, methodId: idMap.get(q.methodId)!, quota: q.quota, combinationCode: q.combinationCode, combinations: q.combinations,
          tuitionAmount: q.tuitionAmount, tuitionPeriod: q.tuitionPeriod, scholarshipDetails: q.scholarshipDetails,
        })));
      } else if (methods?.length) await saveMethods(tx, cycle!.id, methods.map(({ id: _id, ...m }) => m));
      await log(tx, schoolId, actor, "admission_cycle", cycle!.id, copyFrom ? "copied" : "created", { ...body, copyFrom });
      return cycle!.id;
    });
    res.status(201).json(await editorPayload(schoolId, id));
  });

  router.get("/:schoolId/admission-editor/cycles/:cycleId", async (req, res) => {
    const { schoolId, cycleId } = parse(cycleParam, req.params);
    await access(res, schoolId);
    res.json(await editorPayload(schoolId, cycleId));
  });

  router.patch("/:schoolId/admission-editor/cycles/:cycleId", async (req, res) => {
    const { schoolId, cycleId } = parse(cycleParam, req.params);
    const actor = await access(res, schoolId);
    const { details, ...body } = parse(cycleFields.partial(), req.body);
    await db.transaction(async (tx) => {
      const before = await lockCycle(tx, schoolId, cycleId);
      const next = { ...before, ...body, details: { ...before.details, ...details } as AdmissionCycleDetails };
      if (next.startDate && next.endDate && next.endDate < next.startDate) throw new HttpError(400, "Ngày kết thúc phải sau ngày bắt đầu.");
      await tx.update(C).set({ ...body, details: next.details, verificationStatus: "unverified", verifiedAt: null, updatedAt: new Date() }).where(eq(C.id, cycleId));
      await log(tx, schoolId, actor, "admission_cycle", cycleId, "updated", { ...body, details });
    });
    res.json(await editorPayload(schoolId, cycleId));
  });

  /** ADS-16 */
  router.put("/:schoolId/admission-editor/cycles/:cycleId/methods", async (req, res) => {
    const { schoolId, cycleId } = parse(cycleParam, req.params);
    const actor = await access(res, schoolId);
    const { methods } = parse(z.object({ methods: methodList }), req.body);
    await db.transaction(async (tx) => {
      await lockCycle(tx, schoolId, cycleId);
      await saveMethods(tx, cycleId, methods);
      await tx.update(C).set({ updatedAt: new Date() }).where(eq(C.id, cycleId));
      await log(tx, schoolId, actor, "admission_cycle", cycleId, "methods_saved", methods);
    });
    res.json(await editorPayload(schoolId, cycleId));
  });

  /** ADS-17: thay cả bảng chỉ tiêu. Dòng không gửi lại là dòng trường đã xóa. */
  router.put("/:schoolId/admission-editor/cycles/:cycleId/quotas", async (req, res) => {
    const { schoolId, cycleId } = parse(cycleParam, req.params);
    const actor = await access(res, schoolId);
    const { rows } = parse(z.object({ rows: z.array(quotaRow).max(3000) }), req.body);
    if (new Set(rows.map((r) => `${r.programId}|${r.methodId}|${[...r.combinations].sort().join(",")}`)).size !== rows.length) throw new HttpError(400, "Một ngành và phương thức bị nhập hai lần.");
    await db.transaction(async (tx) => {
      await lockCycle(tx, schoolId, cycleId);
      const [methods, programs, existing] = await Promise.all([
        tx.select({ id: M.id }).from(M).where(eq(M.admissionCycleId, cycleId)),
        tx.select({ id: P.id }).from(P).where(eq(P.schoolId, schoolId)),
        tx.select().from(Q).where(eq(Q.admissionCycleId, cycleId)),
      ]);
      const methodIds = new Set(methods.map((m) => m.id)), programIds = new Set(programs.map((p) => p.id)), known = new Map(existing.map((q) => [q.id, q]));
      if (rows.some((r) => !methodIds.has(r.methodId) || !programIds.has(r.programId) || (r.id && !known.has(r.id)))) throw new HttpError(400, "Có ngành hoặc phương thức không thuộc đợt này. Hãy tải lại trang.");
      const kept = new Set(rows.map((r) => r.id).filter(Boolean));
      const removed = existing.map((q) => q.id).filter((id) => !kept.has(id));
      if (removed.length) await tx.delete(Q).where(inArray(Q.id, removed));
      // combination_code cũ được chuyển vào combinations; để trống nên không vướng ràng buộc duy nhất.
      for (const r of rows) {
        const values = {
          programId: r.programId, methodId: r.methodId, quota: r.quota, combinations: r.combinations, combinationCode: null,
          tuitionAmount: r.tuitionAmount == null ? null : String(r.tuitionAmount), tuitionPeriod: r.tuitionPeriod || null, scholarshipDetails: r.scholarshipDetails || null,
        };
        const before = r.id ? known.get(r.id) : undefined;
        if (before) {
          const same = before.programId === r.programId && before.methodId === r.methodId && before.quota === r.quota && before.combinationCode === null
            && before.combinations.join() === r.combinations.join() && Number(before.tuitionAmount ?? -1) === Number(values.tuitionAmount ?? -1)
            && before.tuitionPeriod === values.tuitionPeriod && before.scholarshipDetails === values.scholarshipDetails;
          // Dòng đã sửa thì lần duyệt trước không còn đúng.
          if (!same) await tx.update(Q).set({ ...values, reviewStatus: "pending", verificationStatus: "unverified", verifiedAt: null }).where(eq(Q.id, before.id));
        } else await tx.insert(Q).values({ admissionCycleId: cycleId, ...values });
      }
      await tx.update(C).set({ updatedAt: new Date() }).where(eq(C.id, cycleId));
      await log(tx, schoolId, actor, "admission_cycle", cycleId, "quotas_saved", { rows: rows.length, total: rows.reduce((a, r) => a + (r.quota ?? 0), 0) });
    });
    res.json(await editorPayload(schoolId, cycleId));
  });

  /** ADS-19 */
  router.post("/:schoolId/admission-editor/cycles/:cycleId/publish", async (req, res) => {
    const { schoolId, cycleId } = parse(cycleParam, req.params);
    const actor = await access(res, schoolId);
    const { publish } = parse(z.object({ publish: z.boolean() }), req.body);
    await db.transaction(async (tx) => {
      const cycle = await lockCycle(tx, schoolId, cycleId);
      if (publish) {
        const [methods, quotas] = await Promise.all([
          tx.select({ details: M.details }).from(M).where(eq(M.admissionCycleId, cycleId)),
          tx.select({ quota: Q.quota }).from(Q).where(eq(Q.admissionCycleId, cycleId)),
        ]);
        const issues = publishIssues(cycle, methods, quotas);
        if (issues.length) throw new HttpError(409, `Chưa công bố được: ${issues.join("; ")}.`);
      }
      await tx.update(C).set({ status: publish ? "open" : "draft", publishedAt: publish ? new Date() : null, updatedAt: new Date() }).where(eq(C.id, cycleId));
      await log(tx, schoolId, actor, "admission_cycle", cycleId, publish ? "published" : "unpublished");
    });
    res.json(await editorPayload(schoolId, cycleId));
  });

  router.delete("/:schoolId/admission-editor/cycles/:cycleId", async (req, res) => {
    const { schoolId, cycleId } = parse(cycleParam, req.params);
    const actor = await access(res, schoolId);
    await db.transaction(async (tx) => {
      const cycle = await lockCycle(tx, schoolId, cycleId);
      if (isPublic(cycle)) throw new HttpError(409, "Đợt đang công bố. Hãy gỡ khỏi trang công khai trước khi xóa.");
      const [used] = (await tx.execute<{ n: number }>(sql`select ((select count(*) from admission_applications where admission_cycle_id = ${cycleId}) + (select count(*) from admission_scores where admission_cycle_id = ${cycleId})
        + (select count(*) from admission_inquiries where admission_cycle_id = ${cycleId}) + (select count(*) from admission_seasons where admission_cycle_id = ${cycleId}))::int as n`)).rows;
      if (used?.n) throw new HttpError(409, "Đợt đã có hồ sơ, điểm hoặc câu hỏi tư vấn nên không xóa được.");
      await tx.delete(Q).where(eq(Q.admissionCycleId, cycleId));
      await tx.delete(M).where(eq(M.admissionCycleId, cycleId));
      await tx.delete(C).where(eq(C.id, cycleId));
      await log(tx, schoolId, actor, "admission_cycle", cycleId, "deleted", undefined, cycle);
    });
    res.json({ deleted: true });
  });

  // ── ADS-18: điểm ──
  router.get("/:schoolId/admission-editor/scores", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await access(res, schoolId);
    const q = parse(z.object({ year: z.coerce.number().int().min(1990).max(2100).optional() }), req.query);
    const [rows, years] = await Promise.all([
      db.select({
        id: S.id, programId: S.programId, programCode: P.programCode, programName: P.programName, admissionYear: S.admissionYear, scoreType: S.scoreType, methodCode: S.methodCode, methodLabel: S.methodLabel,
        combinationCode: S.combinationCode, scaleMaximum: S.scaleMaximum, scoringBasis: S.scoringBasis, score: S.score, status: S.status, sourceUrl: S.sourceUrl, sourceTitle: S.sourceTitle, sourceDate: S.sourceDate, sourceExcerpt: S.sourceExcerpt, notes: S.notes,
        hostStatus: admissionScoreSourceHostsTable.status,
      }).from(S).innerJoin(P, eq(P.id, S.programId)).leftJoin(admissionScoreSourceHostsTable, eq(admissionScoreSourceHostsTable.id, S.sourceHostId))
        .where(and(eq(S.schoolId, schoolId), q.year ? eq(S.admissionYear, q.year) : undefined)).orderBy(desc(S.admissionYear), asc(P.programName)).limit(3000),
      db.selectDistinct({ year: S.admissionYear }).from(S).where(eq(S.schoolId, schoolId)).orderBy(desc(S.admissionYear)),
    ]);
    res.json({ rows: rows.map((r) => ({ ...r, scaleMaximum: Number(r.scaleMaximum), score: r.score == null ? null : Number(r.score) })), years: years.map((y) => y.year) });
  });

  /**
   * Nhập điểm theo bảng. Ngành đã có điểm cùng năm, loại, phương thức, tổ hợp thì cập nhật; dòng không đổi thì bỏ qua để
   * điểm đang công bố không phải duyệt lại. Tên miền nguồn chưa có thì ghi "pending": tự nó không cho phép công bố điều gì.
   */
  router.put("/:schoolId/admission-editor/scores", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    const actor = await access(res, schoolId);
    const body = parse(scoreBatch, req.body);
    const sourceUrl = body.source ? safeOfficialEvidenceUrl(body.source.url) : null;
    if (body.source && !sourceUrl) throw new HttpError(400, "Đường dẫn thông báo phải là trang https công khai của trường.");
    const result = await db.transaction(async (tx) => {
      const owned = await tx.select({ id: P.id }).from(P).where(and(eq(P.schoolId, schoolId), inArray(P.id, [...new Set(body.rows.map((r) => r.programId))])));
      if (owned.length !== new Set(body.rows.map((r) => r.programId)).size) throw new HttpError(400, "Có ngành không thuộc trường.");
      if (body.cycleId) {
        const cycle = await lockCycle(tx, schoolId, body.cycleId);
        if (cycle.admissionYear !== body.admissionYear) throw new HttpError(400, "Năm của điểm không khớp năm của đợt.");
      }
      let hostId: string | null = null, hostStatus: string | null = null;
      if (sourceUrl) {
        const hostname = new URL(sourceUrl).hostname;
        const hostWhere = and(eq(admissionScoreSourceHostsTable.schoolId, schoolId), eq(admissionScoreSourceHostsTable.hostname, hostname));
        const [added] = await tx.insert(admissionScoreSourceHostsTable).values({ schoolId, hostname, status: "pending" }).onConflictDoNothing().returning();
        if (added) await log(tx, schoolId, actor, "admission_source_host", added.id, "requested", added);
        const [host] = await tx.select().from(admissionScoreSourceHostsTable).where(hostWhere);
        hostId = host!.id; hostStatus = host!.status;
        if (hostStatus === "disabled") throw new HttpError(400, `Trang ${hostname} đã bị quản trị nền tảng ngừng dùng làm nguồn điểm.`);
      }
      const existing = await tx.select().from(S).where(and(eq(S.schoolId, schoolId), eq(S.admissionYear, body.admissionYear), eq(S.scoreType, body.scoreType), eq(S.methodCode, body.methodCode))).for("update");
      const byKey = new Map(existing.map((s) => [`${s.programId}|${s.combinationCode ?? ""}`, s]));
      let created = 0, updated = 0, unchanged = 0;
      for (const r of body.rows) {
        const before = byKey.get(`${r.programId}|${r.combinationCode ?? ""}`);
        const source = body.source ? { sourceUrl, sourceHostId: hostId, sourceTitle: body.source.title, sourceDate: body.source.date, sourceExcerpt: body.source.excerpt }
          : before ? { sourceUrl: before.sourceUrl, sourceHostId: before.sourceHostId, sourceTitle: before.sourceTitle, sourceDate: before.sourceDate, sourceExcerpt: before.sourceExcerpt }
            : { sourceUrl: null, sourceHostId: null, sourceTitle: null, sourceDate: null, sourceExcerpt: null };
        const facts = { methodLabel: body.methodLabel, scoringBasis: body.scoringBasis, ...source };
        // Điểm bị trả lại mà trường lưu lại nguyên vẹn là gửi duyệt lại, nên không bỏ qua.
        if (before && before.status !== "RETRACTED" && before.score != null && Number(before.score) === r.score && Number(before.scaleMaximum) === body.scaleMaximum
          && (Object.keys(facts) as (keyof typeof facts)[]).every((k) => (before[k] ?? null) === (facts[k] ?? null))) { unchanged++; continue; }
        const values = {
          ...facts, ...(before?.status === "RETRACTED" ? { notes: null } : {}), score: String(r.score), scaleMaximum: String(body.scaleMaximum), admissionCycleId: body.cycleId ?? before?.admissionCycleId ?? null,
          status: "UNVERIFIED", permissionToPublish: false, verifiedAt: null, verifiedBy: null, revision: randomUUID(), updatedAt: new Date(),
        };
        const [after] = before ? await tx.update(S).set(values).where(eq(S.id, before.id)).returning()
          : await tx.insert(S).values({ schoolId, programId: r.programId, admissionYear: body.admissionYear, scoreType: body.scoreType, methodCode: body.methodCode, combinationCode: r.combinationCode ?? null, ...values }).returning();
        await log(tx, schoolId, actor, "admission_score", after!.id, before ? "updated" : "created", after, before);
        if (before) updated++; else created++;
      }
      return { created, updated, unchanged, hostStatus };
    });
    res.json(result);
  });

  /** Xóa điểm nhập nhầm. Điểm đang công bố phải do quản trị nền tảng gỡ trước, để người xem không mất dấu. */
  router.delete("/:schoolId/admission-editor/scores/:scoreId", async (req, res) => {
    const { schoolId, scoreId } = parse(schoolParam.extend({ scoreId: z.uuid() }), req.params);
    const actor = await access(res, schoolId);
    await db.transaction(async (tx) => {
      const [before] = await tx.select().from(S).where(and(eq(S.id, scoreId), eq(S.schoolId, schoolId))).for("update");
      if (!before) throw new HttpError(404, "Không tìm thấy điểm của trường.");
      if (["PUBLISHED", "NOT_PUBLISHED"].includes(before.status)) throw new HttpError(409, "Điểm đang công bố. Hãy nhờ quản trị nền tảng gỡ trước khi xóa.");
      await tx.delete(S).where(eq(S.id, scoreId));
      await log(tx, schoolId, actor, "admission_score", scoreId, "deleted", undefined, before);
    });
    res.json({ deleted: true });
  });

  return router;
}
