import { and, eq } from "drizzle-orm";
import { z } from "zod/v4";

const contentKinds = [
  "major", "program", "method", "combination", "quota", "calendar", "scholarship",
  "conversion", "news", "self-discovery", "industry-guide", "major-guide",
  "career-path", "explore-guide",
] as const;
const sourceLevels = ["school", "ministry", "official_document"] as const;
const careerSections = ["self", "industry", "major", "roadmap", "opportunity"] as const;
const admissionKinds = [
  "major", "program", "method", "combination", "quota", "calendar", "scholarship", "conversion", "news",
] as const;
const metadataSchema = z.record(
  z.string().regex(/^[A-Za-z][A-Za-z0-9_]{0,63}$/),
  z.string().max(1000),
).superRefine((metadata, ctx) => {
  const entries = Object.entries(metadata);
  if (entries.length > 40) ctx.addIssue({ code: "custom", message: "metadata supports at most 40 fields." });
  for (const [key, value] of entries) {
    if (/(?:url|uri|href|link)$/i.test(key) && value.trim() && !safeContentUrl(value.trim())) {
      ctx.addIssue({ code: "custom", path: [key], message: `${key} must be a safe http(s) URL without credentials.` });
    }
  }
});

const discoveryContentBaseSchema = z.object({
  kind: z.enum(contentKinds),
  title: z.string().trim().min(1).max(200),
  summary: z.string().max(1000),
  body: z.string().max(20_000),
  schoolId: z.number().int().positive().nullable(),
  year: z.number().int().min(2000).max(2100).nullable(),
  sourceUrl: z.string().trim().max(2048),
  tags: z.array(z.string().trim().min(1).max(80)).max(30).refine(
    tags => new Set(tags).size === tags.length,
    "tags must be unique.",
  ),
  metadata: metadataSchema,
}).strict();

function refineDiscoveryContentInput(
  content: z.infer<typeof discoveryContentBaseSchema>,
  ctx: z.RefinementCtx,
): void {
  if (content.sourceUrl && !safeContentUrl(content.sourceUrl)) {
    ctx.addIssue({ code: "custom", path: ["sourceUrl"], message: "sourceUrl must be a safe http(s) URL without credentials." });
  }
  const metadata = content.metadata;
  const required = (key: string, label = key) => {
    if (!metadata[key]?.trim()) ctx.addIssue({ code: "custom", path: ["metadata", key], message: `${label} is required.` });
  };
  if (content.kind === "major" || content.kind === "program") {
    required("programCode");
    required("fieldName");
    required("degreeLevel");
  }
  if (content.kind === "method") required("methodCode");
  if (content.kind === "combination") {
    required("code");
    required("subjects");
  }
  if (content.kind === "quota") {
    required("value");
    required("programCode");
    required("methodCode");
    if (metadata.value && (!/^\d+$/.test(metadata.value) || !Number.isSafeInteger(Number(metadata.value)))) {
      ctx.addIssue({ code: "custom", path: ["metadata", "value"], message: "Quota must be a non-negative integer." });
    }
  }
  if (content.kind === "calendar") {
    required("startsAt");
    required("endsAt");
    if (metadata.startsAt && !isCalendarOrIsoDateTime(metadata.startsAt)) {
      ctx.addIssue({ code: "custom", path: ["metadata", "startsAt"], message: "startsAt must be a valid calendar date or ISO datetime." });
    }
    if (metadata.endsAt && !isCalendarOrIsoDateTime(metadata.endsAt)) {
      ctx.addIssue({ code: "custom", path: ["metadata", "endsAt"], message: "endsAt must be a valid calendar date or ISO datetime." });
    }
    if (metadata.startsAt && metadata.endsAt && Date.parse(metadata.startsAt) >= Date.parse(metadata.endsAt)) {
      ctx.addIssue({ code: "custom", path: ["metadata", "endsAt"], message: "endsAt must be later than startsAt." });
    }
  }
  if (content.kind === "scholarship") {
    required("amount");
    required("deadline");
    required("eligibility");
    if (metadata.amount && (!Number.isFinite(Number(metadata.amount)) || Number(metadata.amount) < 0)) {
      ctx.addIssue({ code: "custom", path: ["metadata", "amount"], message: "Scholarship amount must be a finite non-negative number." });
    }
    if (metadata.deadline && !isCalendarOrIsoDateTime(metadata.deadline)) {
      ctx.addIssue({ code: "custom", path: ["metadata", "deadline"], message: "deadline must be a valid calendar date or ISO datetime." });
    }
  }
  if (content.kind === "conversion") {
    if (content.schoolId === null || content.year === null || !content.sourceUrl) {
      ctx.addIssue({ code: "custom", path: ["metadata"], message: "Conversion tables require a school, year, and source URL." });
    }
    const scaleFrom = Number(metadata.scaleFrom);
    const scaleTo = Number(metadata.scaleTo);
    if (!metadata.scaleFrom?.trim() || !Number.isFinite(scaleFrom) || scaleFrom <= 0) {
      ctx.addIssue({ code: "custom", path: ["metadata", "scaleFrom"], message: "The source scale must be a positive finite number." });
    }
    if (!metadata.scaleTo?.trim() || !Number.isFinite(scaleTo) || scaleTo <= 0) {
      ctx.addIssue({ code: "custom", path: ["metadata", "scaleTo"], message: "The target scale must be a positive finite number." });
    }
    let points: unknown;
    try {
      points = JSON.parse(metadata.points ?? "");
    } catch {
      points = null;
    }
    if (!Array.isArray(points) || points.length < 1 || points.length > 200) {
      ctx.addIssue({ code: "custom", path: ["metadata", "points"], message: "Conversion points must be a non-empty exact-pair JSON array." });
    } else {
      const fromValues = new Set<number>();
      let priorFrom = -Infinity;
      let priorTo = -Infinity;
      for (const [index, point] of points.entries()) {
        if (!point || typeof point !== "object" || Array.isArray(point) ||
          Object.keys(point).sort().join(",") !== "from,to") {
          ctx.addIssue({ code: "custom", path: ["metadata", "points", index], message: "Each conversion point must contain only finite numeric from/to values." });
          continue;
        }
        const pair = point as { from?: unknown; to?: unknown };
        if (typeof pair.from !== "number" || !Number.isFinite(pair.from) ||
          typeof pair.to !== "number" || !Number.isFinite(pair.to)) {
          ctx.addIssue({ code: "custom", path: ["metadata", "points", index], message: "Each conversion point must contain only finite numeric from/to values." });
          continue;
        }
        if (pair.from < 0 || pair.to < 0 || pair.from > scaleFrom || pair.to > scaleTo) {
          ctx.addIssue({ code: "custom", path: ["metadata", "points", index], message: "Conversion points must be non-negative and within declared scales." });
        }
        if (fromValues.has(pair.from)) {
          ctx.addIssue({ code: "custom", path: ["metadata", "points", index, "from"], message: "Conversion input values must be unique." });
        }
        if (pair.from <= priorFrom || pair.to < priorTo) {
          ctx.addIssue({ code: "custom", path: ["metadata", "points", index], message: "Exact conversion pairs must be sorted by source value with non-decreasing target values." });
        }
        fromValues.add(pair.from);
        priorFrom = pair.from;
        priorTo = pair.to;
      }
    }
  }
  if (content.kind === "self-discovery" && !["R", "I", "A", "S", "E", "C"].includes(metadata.category ?? "")) {
    ctx.addIssue({ code: "custom", path: ["metadata", "category"], message: "category must be a valid RIASEC code." });
  }
  if (content.kind === "industry-guide" || content.kind === "career-path") {
    required("industrySlug");
    if (metadata.industrySlug && !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(metadata.industrySlug)) {
      ctx.addIssue({ code: "custom", path: ["metadata", "industrySlug"], message: "industrySlug must use canonical lowercase hyphenated form." });
    }
    if (metadata.industrySlug === "general") {
      if (metadata.contentType !== "article") {
        ctx.addIssue({ code: "custom", path: ["metadata", "contentType"], message: "The reserved general industry scope is only available to career articles." });
      }
      if (!(careerSections as readonly string[]).includes(metadata.careerSection ?? "")) {
        ctx.addIssue({ code: "custom", path: ["metadata", "careerSection"], message: "The reserved general industry scope requires a known career section." });
      }
    }
  }
  if (content.kind === "major-guide") required("programCode");
  if (content.kind === "career-path") {
    try {
      const steps = JSON.parse(metadata.steps ?? "");
      if (!Array.isArray(steps) || steps.filter(step => typeof step === "string" && step.trim()).length < 2) {
        ctx.addIssue({ code: "custom", path: ["metadata", "steps"], message: "A career path requires at least two steps." });
      }
    } catch {
      ctx.addIssue({ code: "custom", path: ["metadata", "steps"], message: "steps must be a JSON string array." });
    }
  }
  if (content.kind === "explore-guide" && !["schools", "majors", "programs", "map"].includes(metadata.tool ?? "")) {
    ctx.addIssue({ code: "custom", path: ["metadata", "tool"], message: "tool must be a supported discovery tool." });
  }
  if (["quota", "calendar", "scholarship"].includes(content.kind) &&
    (content.year === null || !content.sourceUrl)) {
    ctx.addIssue({ code: "custom", path: ["year"], message: "Admission data with quantities or deadlines requires a year and source URL." });
  }
}

export const discoveryContentInputSchema = discoveryContentBaseSchema.superRefine(refineDiscoveryContentInput);

export const discoveryContentUpdateSchema = discoveryContentBaseSchema.extend({
  expectedVersion: z.number().int().positive(),
}).strict().superRefine(refineDiscoveryContentInput);

const schoolAdmissionNewsBaseSchema = z.object({
  title: z.string().trim().min(1).max(200),
  summary: z.string().max(1000),
  body: z.string().max(20_000),
  year: z.number().int().min(2000).max(2100).nullable(),
  sourceUrl: z.string().trim().max(2048),
  sourceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
}).strict();

function refineSchoolAdmissionNewsInput(
  content: z.infer<typeof schoolAdmissionNewsBaseSchema>,
  ctx: z.RefinementCtx,
): void {
  if (!safeContentUrl(content.sourceUrl)) {
    ctx.addIssue({ code: "custom", path: ["sourceUrl"], message: "sourceUrl must be a safe http(s) URL without credentials." });
  }
  if (!isCalendarDate(content.sourceDate)) {
    ctx.addIssue({ code: "custom", path: ["sourceDate"], message: "sourceDate must be a real YYYY-MM-DD calendar date." });
  }
}

export const schoolAdmissionNewsInputSchema = schoolAdmissionNewsBaseSchema.superRefine(refineSchoolAdmissionNewsInput);
export const schoolAdmissionNewsUpdateSchema = schoolAdmissionNewsBaseSchema.extend({
  expectedVersion: z.number().int().positive(),
}).strict().superRefine(refineSchoolAdmissionNewsInput);

export const discoveryContentAutoReviewSchema = z.object({
  expectedVersion: z.number().int().positive(),
}).strict();

export const discoveryContentPublicationSchema = z.object({
  expectedVersion: z.number().int().positive(),
  status: z.enum(["published", "draft"]),
}).strict();

export const discoveryContentReviewSchema = z.object({
  expectedVersion: z.number().int().positive(),
  decision: z.enum(["approved", "rejected"]),
  sourceDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  sourceLevel: z.enum(sourceLevels).optional(),
  evidence: z.string().max(5000).refine(value => value.trim().length > 0, "evidence must not be blank.").optional(),
  notes: z.string().max(2000).optional(),
}).strict().superRefine((review, ctx) => {
  if (review.sourceDate && !isCalendarDate(review.sourceDate)) {
    ctx.addIssue({ code: "custom", path: ["sourceDate"], message: "sourceDate must be a real YYYY-MM-DD calendar date." });
  }
});

export type DiscoveryContentInput = z.infer<typeof discoveryContentInputSchema>;
export type DiscoveryContentUpdate = z.infer<typeof discoveryContentUpdateSchema>;
export type SchoolAdmissionNewsInput = z.infer<typeof schoolAdmissionNewsInputSchema>;
export type SchoolAdmissionNewsUpdate = z.infer<typeof schoolAdmissionNewsUpdateSchema>;
export type DiscoveryContentAutoReviewInput = z.infer<typeof discoveryContentAutoReviewSchema>;
export type DiscoveryContentPublication = z.infer<typeof discoveryContentPublicationSchema>;
export type DiscoveryContentReview = z.infer<typeof discoveryContentReviewSchema>;

export class DiscoveryContentValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "DiscoveryContentValidationError";
  }
}

export function safeContentUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) &&
      !!url.hostname && !url.username && !url.password;
  } catch {
    return false;
  }
}

export function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function isCalendarOrIsoDateTime(value: string): boolean {
  if (isCalendarDate(value)) return true;
  if (!/^\d{4}-\d{2}-\d{2}T/.test(value)) return false;
  const datePart = value.slice(0, 10);
  return isCalendarDate(datePart) && Number.isFinite(Date.parse(value));
}

export async function validateDiscoveryContentReferences(
  content: DiscoveryContentInput,
  database?: typeof import("@workspace/db").db,
): Promise<void> {
  const { db, jobIndustriesTable, programsTable, schoolsTable } = await import("@workspace/db");
  const referenceDb = database ?? db;
  if (content.schoolId !== null) {
    const [school] = await referenceDb.select({ id: schoolsTable.id })
      .from(schoolsTable)
      .where(eq(schoolsTable.id, content.schoolId))
      .limit(1);
    if (!school) throw new DiscoveryContentValidationError("schoolId must identify an existing school.");
  }

  const programCode = content.metadata.programCode?.trim();
  if (content.schoolId !== null && programCode) {
    const [program] = await referenceDb.select({ id: programsTable.id })
      .from(programsTable)
      .where(and(eq(programsTable.schoolId, content.schoolId), eq(programsTable.programCode, programCode)))
      .limit(1);
    if (!program) throw new DiscoveryContentValidationError("programCode must belong to the selected school.");
  }

  if (content.kind === "industry-guide" || content.kind === "career-path") {
    const isReservedEditorialScope = content.metadata.industrySlug === "general" &&
      content.metadata.contentType === "article" &&
      (careerSections as readonly string[]).includes(content.metadata.careerSection ?? "");
    if (!isReservedEditorialScope) {
      const [industry] = await referenceDb.select({ id: jobIndustriesTable.id })
        .from(jobIndustriesTable)
        .where(eq(jobIndustriesTable.slug, content.metadata.industrySlug))
        .limit(1);
      if (!industry) throw new DiscoveryContentValidationError("industrySlug must identify a canonical industry.");
    }
  }
}

export function isDiscoveryAdmissionKind(kind: string): boolean {
  return (admissionKinds as readonly string[]).includes(kind);
}

export function assertDiscoveryContentPublicationAllowed(
  record: {
    kind: string;
    reviewStatus: string;
    verificationStatus: string;
    sourceUrl: string;
    sourceDate: string | null;
    sourceLevel: string | null;
    evidence: string | null;
  },
  status: "published" | "draft",
): void {
  if (record.reviewStatus !== "approved") {
    throw new DiscoveryContentValidationError("Content must have approved review before publication can be changed.");
  }
  if (status === "published" && isDiscoveryAdmissionKind(record.kind) &&
    (record.verificationStatus !== "verified" || !record.sourceUrl || !record.sourceDate ||
      !record.sourceLevel || !record.evidence)) {
    throw new DiscoveryContentValidationError("Admission content requires verified official evidence before publication.");
  }
}