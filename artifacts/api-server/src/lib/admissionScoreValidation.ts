import { z } from "zod/v4";
import { normalizeOfficialHostname, safeOfficialEvidenceUrl } from "./admissionScorePolicy";

const numericEightThree = z.number().refine(
  value => Math.abs(value * 1000 - Math.round(value * 1000)) < 0.0000001,
  "Value must fit numeric(8,3).",
);

export const publicScoreFiltersSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  schoolId: z.coerce.number().int().positive().optional(),
  programId: z.string().uuid().optional(),
  search: z.string().trim().min(1).max(100).optional(),
  year: z.coerce.number().int().min(1900).max(2200).optional(),
  methodCode: z.string().trim().regex(/^[A-Z0-9][A-Z0-9._-]{0,79}$/).optional(),
  combinationCode: z.string().trim().regex(/^[A-Z0-9][A-Z0-9._-]{0,39}$/).optional(),
  type: z.enum(["FLOOR", "CUTOFF"]).optional(),
}).strict();

export const editorScoreFiltersSchema = z.object({
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  programId: z.string().uuid().optional(),
  search: z.string().trim().min(1).max(100).optional(),
  year: z.coerce.number().int().min(1900).max(2200).optional(),
  methodCode: z.string().trim().regex(/^[A-Z0-9][A-Z0-9._-]{0,79}$/).optional(),
  combinationCode: z.string().trim().regex(/^[A-Z0-9][A-Z0-9._-]{0,39}$/).optional(),
  type: z.enum(["FLOOR", "CUTOFF"]).optional(),
}).strict();

export const scoreRecordInputSchema = z.object({
  programId: z.string().uuid(),
  admissionCycleId: z.string().uuid().nullable().optional(),
  admissionYear: z.number().int().min(1900).max(2200),
  publicationScope: z.string().trim().max(300).nullable().optional(),
  scoreType: z.enum(["FLOOR", "CUTOFF"]),
  methodCode: z.string().trim().regex(/^[A-Z0-9][A-Z0-9._-]{0,79}$/),
  methodLabel: z.string().trim().min(1).max(160),
  combinationCode: z.string().trim().regex(/^[A-Z0-9][A-Z0-9._-]{0,39}$/).nullable().optional(),
  scaleMaximum: numericEightThree.positive().max(99999.999),
  scoringBasis: z.string().trim().min(1).max(200),
  score: numericEightThree.min(0).max(99999.999).nullable().optional(),
  sourceUrl: z.string().url().max(2048).nullable().optional(),
  sourceTitle: z.string().trim().min(1).max(250).nullable().optional(),
  sourceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  sourceExcerpt: z.string().trim().min(1).max(3000).nullable().optional(),
  notes: z.string().trim().max(2000).nullable().optional(),
}).strict().superRefine((body, ctx) => {
  if (body.sourceDate) {
    const [year, month, day] = body.sourceDate.split("-").map(Number);
    const date = new Date(0);
    date.setUTCFullYear(year, month - 1, day);
    if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
      ctx.addIssue({ code: "custom", path: ["sourceDate"], message: "Ngày nguồn không phải ngày lịch hợp lệ." });
    }
  }
  if (body.score != null && body.score > body.scaleMaximum) {
    ctx.addIssue({ code: "custom", path: ["score"], message: "Điểm không được vượt quá thang điểm." });
  }
   if (!body.sourceUrl && (body.sourceTitle || body.sourceDate || body.sourceExcerpt)) {
    ctx.addIssue({ code: "custom", path: ["sourceUrl"], message: "Tiêu đề và ngày nguồn cần có URL nguồn." });
  }
});

export const scoreReviewInputSchema = z.object({
  status: z.enum(["UNVERIFIED", "NOT_PUBLISHED", "PUBLISHED", "RETRACTED"]),
  permissionToPublish: z.boolean(),
  verifiedOfficialSource: z.boolean(),
  expectedRevision: z.string().uuid(),
}).strict();

export const sourceHostRegistrationSchema = z.object({
  hostname: z.string().trim().min(4).max(253),
  evidenceUrl: z.string().trim().url().max(2048),
  evidenceTitle: z.string().trim().min(1).max(250),
  evidenceExcerpt: z.string().trim().min(1).max(3000),
}).strict().superRefine((body, ctx) => {
  if (!normalizeOfficialHostname(body.hostname)) {
    ctx.addIssue({ code: "custom", path: ["hostname"], message: "Host phải là tên DNS công khai hợp lệ, không dùng wildcard, IP hoặc tên cục bộ." });
  }
  if (!safeOfficialEvidenceUrl(body.evidenceUrl)) {
    ctx.addIssue({ code: "custom", path: ["evidenceUrl"], message: "URL bằng chứng phải dùng HTTPS trên host DNS công khai, không có thông tin đăng nhập hoặc cổng không chuẩn." });
  }
});

export const sourceHostReviewSchema = z.object({
  action: z.enum(["approve", "disable"]),
}).strict();