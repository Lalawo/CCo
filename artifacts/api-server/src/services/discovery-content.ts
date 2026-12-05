import { and, asc, desc, eq, inArray, isNotNull, isNull, ne, sql } from "drizzle-orm";
import {
  db,
  admissionScoreSourceHostsTable,
  discoveryContentHistoryTable,
  discoveryContentRecordsTable,
  schoolsTable,
  type DiscoveryContentRecord as DbDiscoveryContentRecord,
} from "@workspace/db";
import {
  assertDiscoveryContentPublicationAllowed,
  type DiscoveryContentInput,
  type DiscoveryContentPublication,
  type DiscoveryContentReview,
  type DiscoveryContentUpdate,
  DiscoveryContentValidationError,
  isDiscoveryAdmissionKind,
  isCalendarDate,
  validateDiscoveryContentReferences,
  type SchoolAdmissionNewsInput,
  type SchoolAdmissionNewsUpdate,
} from "./discovery-content-validation";
import { verifyAdmissionNewsSource } from "./admission-news-source-verification";

export class DiscoveryContentNotFoundError extends Error {
  constructor() {
    super("Discovery content record not found.");
    this.name = "DiscoveryContentNotFoundError";
  }
}

export class DiscoveryContentConflictError extends Error {
  constructor(message = "This record changed since it was loaded. Reload and try again.") {
    super(message);
    this.name = "DiscoveryContentConflictError";
  }
}

export class DiscoveryContentLibraryIdConflictError extends DiscoveryContentConflictError {
  constructor() {
    super("An active CMS edition already exists for this career-library article. Open that existing edition instead of importing another.");
    this.name = "DiscoveryContentLibraryIdConflictError";
  }
}

export type DiscoveryContentDto = {
  id: string;
  kind: string;
  title: string;
  summary: string;
  body: string;
  status: "draft" | "published";
  schoolId: number | null;
  schoolName: string | null;
  year: number | null;
  sourceUrl: string;
  tags: string[];
  metadata: Record<string, string>;
  createdAt: string;
  updatedAt: string;
  version: number;
  reviewStatus: "pending" | "approved" | "rejected";
  verificationStatus: "unverified" | "verified";
  sourceDate: string | null;
  sourceLevel: "school" | "ministry" | "official_document" | null;
  evidence: string | null;
  reviewedAt: string | null;
  submissionOrigin: "platform" | "school";
  submittedSourceDate: string | null;
  submittedAt: string | null;
  reviewMethod: "manual" | "automatic" | null;
  autoReviewReport: {
    outcome: "approved" | "manual_required";
    reasonCodes: string[];
    message: string;
    checkedAt: string;
  } | null;
};

export type DiscoveryContentAutoReviewResult = NonNullable<DiscoveryContentDto["autoReviewReport"]>;
export type DiscoveryContentPublicDto = Omit<
  DiscoveryContentDto,
  "submissionOrigin" | "submittedSourceDate" | "submittedAt" | "reviewMethod" | "autoReviewReport"
>;

export type DiscoveryContentHistoryDto = {
  id: string;
  recordId: string;
  version: number;
  action: string;
  changedBy: string;
  changedAt: string;
  snapshot: Record<string, unknown>;
};

function iso(value: Date): string {
  return value.toISOString();
}

function asDto(row: DbDiscoveryContentRecord, schoolName: string | null): DiscoveryContentDto {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    summary: row.summary,
    body: row.body,
    status: row.status as "draft" | "published",
    schoolId: row.schoolId,
    schoolName,
    year: row.year,
    sourceUrl: row.sourceUrl,
    tags: row.tags,
    metadata: row.metadata,
    createdAt: iso(row.createdAt),
    updatedAt: iso(row.updatedAt),
    version: row.version,
    reviewStatus: row.reviewStatus as DiscoveryContentDto["reviewStatus"],
    verificationStatus: row.verificationStatus as DiscoveryContentDto["verificationStatus"],
    sourceDate: row.sourceDate,
    sourceLevel: row.sourceLevel as DiscoveryContentDto["sourceLevel"],
    evidence: row.evidence,
    reviewedAt: row.reviewedAt ? iso(row.reviewedAt) : null,
    submissionOrigin: row.submissionOrigin as "platform" | "school",
    submittedSourceDate: row.submittedSourceDate,
    submittedAt: row.submittedAt ? iso(row.submittedAt) : null,
    reviewMethod: row.reviewMethod as DiscoveryContentDto["reviewMethod"],
    autoReviewReport: row.autoReviewReport,
  };
}

function asPublicDto(row: DbDiscoveryContentRecord, schoolName: string | null) {
  const {
    submissionOrigin: _submissionOrigin,
    submittedSourceDate: _submittedSourceDate,
    submittedAt: _submittedAt,
    reviewMethod: _reviewMethod,
    autoReviewReport: _autoReviewReport,
    ...record
  } = asDto(row, schoolName);
  return record;
}

function auditSnapshot(row: DbDiscoveryContentRecord, schoolName: string | null): Record<string, unknown> {
  return JSON.parse(JSON.stringify({ ...row, schoolName })) as Record<string, unknown>;
}

async function writeAudit(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  row: DbDiscoveryContentRecord,
  action: string,
  changedBy: string,
): Promise<void> {
  const [school] = row.schoolId
    ? await tx.select({ name: schoolsTable.name }).from(schoolsTable).where(eq(schoolsTable.id, row.schoolId)).limit(1)
    : [];
  await tx.insert(discoveryContentHistoryTable).values({
    recordId: row.id,
    version: row.version,
    action,
    changedBy,
    snapshot: auditSnapshot(row, school?.name ?? null),
  });
}

async function responseRecord(id: string, database: typeof db): Promise<DiscoveryContentDto> {
  const [result] = await database.select({
    record: discoveryContentRecordsTable,
    schoolName: schoolsTable.name,
  }).from(discoveryContentRecordsTable)
    .leftJoin(schoolsTable, eq(schoolsTable.id, discoveryContentRecordsTable.schoolId))
    .where(eq(discoveryContentRecordsTable.id, id))
    .limit(1);
  if (!result) throw new DiscoveryContentNotFoundError();
  return asDto(result.record, result.schoolName);
}

export async function listPublicDiscoveryContent(database: typeof db = db): Promise<DiscoveryContentPublicDto[]> {
  const rows = await database.select({
    record: discoveryContentRecordsTable,
    schoolName: schoolsTable.name,
  }).from(discoveryContentRecordsTable)
    .leftJoin(schoolsTable, eq(schoolsTable.id, discoveryContentRecordsTable.schoolId))
    .where(and(
      eq(discoveryContentRecordsTable.status, "published"),
      eq(discoveryContentRecordsTable.reviewStatus, "approved"),
      isNull(discoveryContentRecordsTable.deletedAt),
    ))
    .orderBy(desc(discoveryContentRecordsTable.updatedAt), asc(discoveryContentRecordsTable.id));
  return rows.map(({ record, schoolName }) => asPublicDto(record, schoolName));
}

export async function listAdminDiscoveryContent(database: typeof db = db): Promise<DiscoveryContentDto[]> {
  const rows = await database.select({
    record: discoveryContentRecordsTable,
    schoolName: schoolsTable.name,
  }).from(discoveryContentRecordsTable)
    .leftJoin(schoolsTable, eq(schoolsTable.id, discoveryContentRecordsTable.schoolId))
    .where(isNull(discoveryContentRecordsTable.deletedAt))
    .orderBy(desc(discoveryContentRecordsTable.updatedAt), asc(discoveryContentRecordsTable.id));
  return rows.map(({ record, schoolName }) => asDto(record, schoolName));
}

export async function createDiscoveryContent(
  content: DiscoveryContentInput,
  changedBy: string,
  database: typeof db = db,
): Promise<DiscoveryContentDto> {
  await validateDiscoveryContentReferences(content, database);
  const id = await database.transaction(async tx => {
    await assertNoActiveCareerLibraryEdition(tx, content);
    const [row] = await tx.insert(discoveryContentRecordsTable).values({
      kind: content.kind,
      title: content.title,
      summary: content.summary,
      body: content.body,
      schoolId: content.schoolId,
      year: content.year,
      sourceUrl: content.sourceUrl,
      tags: content.tags,
      metadata: content.metadata,
      status: "draft",
      reviewStatus: "pending",
      verificationStatus: "unverified",
      submissionOrigin: "platform",
      reviewMethod: null,
      autoReviewReport: null,
      version: 1,
    }).returning();
    await writeAudit(tx, row, "created", changedBy);
    return row.id;
  });
  return responseRecord(id, database);
}

async function lockRecord(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  id: string,
): Promise<DbDiscoveryContentRecord> {
  const [record] = await tx.select().from(discoveryContentRecordsTable)
    .where(and(eq(discoveryContentRecordsTable.id, id), isNull(discoveryContentRecordsTable.deletedAt)))
    .for("update");
  if (!record) throw new DiscoveryContentNotFoundError();
  return record;
}

function requireExpectedVersion(record: DbDiscoveryContentRecord, expectedVersion: number): void {
  if (record.version !== expectedVersion) throw new DiscoveryContentConflictError();
}

const careerArticleKinds = ["self-discovery", "industry-guide", "major-guide", "career-path"] as const;
const careerLibraryAdvisoryNamespace = "discovery-content-career-library-v1";

function careerLibraryId(content: Pick<DiscoveryContentInput, "kind" | "metadata">): string | undefined {
  if (!(careerArticleKinds as readonly string[]).includes(content.kind) ||
    content.metadata.contentType !== "article") return undefined;
  const libraryId = content.metadata.libraryId?.trim();
  return libraryId || undefined;
}

async function assertNoActiveCareerLibraryEdition(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  content: Pick<DiscoveryContentInput, "kind" | "metadata">,
  excludingId?: string,
): Promise<void> {
  const libraryId = careerLibraryId(content);
  if (!libraryId) return;

  await tx.execute(sql`
    SELECT pg_advisory_xact_lock(
      hashtext(${careerLibraryAdvisoryNamespace}),
      hashtext(${libraryId})
    )
  `);

  const conditions = [
    isNull(discoveryContentRecordsTable.deletedAt),
    inArray(discoveryContentRecordsTable.kind, careerArticleKinds),
    sql`btrim(${discoveryContentRecordsTable.metadata}->>'libraryId') = ${libraryId}`,
  ];
  if (excludingId) conditions.push(ne(discoveryContentRecordsTable.id, excludingId));

  const [existingEdition] = await tx.select({ id: discoveryContentRecordsTable.id })
    .from(discoveryContentRecordsTable)
    .where(and(...conditions))
    .limit(1);
  if (existingEdition) throw new DiscoveryContentLibraryIdConflictError();
}

export async function updateDiscoveryContent(
  id: string,
  content: DiscoveryContentUpdate,
  changedBy: string,
  database: typeof db = db,
): Promise<DiscoveryContentDto> {
  const { expectedVersion, ...input } = content;
  await database.transaction(async tx => {
    const record = await lockRecord(tx, id);
    requireExpectedVersion(record, expectedVersion);
    if (record.submissionOrigin === "school" &&
      (record.kind !== "news" || record.schoolId === null ||
        input.kind !== record.kind || input.kind !== "news" || input.schoolId !== record.schoolId)) {
      throw new DiscoveryContentValidationError("School-submitted admission news cannot change its content kind or school.");
    }
    await validateDiscoveryContentReferences(input, database);
    await assertNoActiveCareerLibraryEdition(tx, input, id);
    const [updated] = await tx.update(discoveryContentRecordsTable).set({
      kind: record.submissionOrigin === "school" ? record.kind : input.kind,
      title: input.title,
      summary: input.summary,
      body: input.body,
      schoolId: record.submissionOrigin === "school" ? record.schoolId : input.schoolId,
      year: input.year,
      sourceUrl: input.sourceUrl,
      tags: input.tags,
      metadata: input.metadata,
      status: "draft",
      version: record.version + 1,
      reviewStatus: "pending",
      verificationStatus: "unverified",
      sourceDate: null,
      sourceLevel: null,
      evidence: null,
      reviewNotes: null,
      reviewedAt: null,
      reviewMethod: null,
      autoReviewReport: null,
      updatedAt: new Date(),
    }).where(eq(discoveryContentRecordsTable.id, id)).returning();
    await writeAudit(tx, updated, "edited", changedBy);
  });
  return responseRecord(id, database);
}

async function lockSchoolAdmissionNews(
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  id: string,
  schoolId: number,
): Promise<DbDiscoveryContentRecord> {
  const [record] = await tx.select().from(discoveryContentRecordsTable)
    .where(and(
      eq(discoveryContentRecordsTable.id, id),
      eq(discoveryContentRecordsTable.schoolId, schoolId),
      eq(discoveryContentRecordsTable.submissionOrigin, "school"),
      eq(discoveryContentRecordsTable.kind, "news"),
      isNull(discoveryContentRecordsTable.deletedAt),
    ))
    .for("update");
  if (!record) throw new DiscoveryContentNotFoundError();
  return record;
}

export async function listSchoolAdmissionNews(
  schoolId: number,
  database: typeof db = db,
): Promise<DiscoveryContentDto[]> {
  const rows = await database.select({
    record: discoveryContentRecordsTable,
    schoolName: schoolsTable.name,
  }).from(discoveryContentRecordsTable)
    .leftJoin(schoolsTable, eq(schoolsTable.id, discoveryContentRecordsTable.schoolId))
    .where(and(
      eq(discoveryContentRecordsTable.schoolId, schoolId),
      eq(discoveryContentRecordsTable.kind, "news"),
      eq(discoveryContentRecordsTable.submissionOrigin, "school"),
      isNull(discoveryContentRecordsTable.deletedAt),
    ))
    .orderBy(desc(discoveryContentRecordsTable.updatedAt), asc(discoveryContentRecordsTable.id));
  return rows.map(({ record, schoolName }) => asDto(record, schoolName));
}

export async function createSchoolAdmissionNews(
  schoolId: number,
  content: SchoolAdmissionNewsInput,
  changedBy: string,
  database: typeof db = db,
): Promise<DiscoveryContentDto> {
  const id = await database.transaction(async tx => {
    const submittedAt = new Date();
    const [row] = await tx.insert(discoveryContentRecordsTable).values({
      kind: "news",
      title: content.title,
      summary: content.summary,
      body: content.body,
      status: "draft",
      schoolId,
      year: content.year,
      sourceUrl: content.sourceUrl,
      tags: [],
      metadata: {},
      version: 1,
      reviewStatus: "pending",
      verificationStatus: "unverified",
      sourceDate: null,
      sourceLevel: null,
      evidence: null,
      reviewNotes: null,
      reviewedAt: null,
      submissionOrigin: "school",
      submitterUserId: changedBy,
      submittedAt,
      submittedSourceDate: content.sourceDate,
      reviewMethod: null,
      autoReviewReport: null,
    }).returning();
    await writeAudit(tx, row, "school_submitted", changedBy);
    return row.id;
  });
  return responseRecord(id, database);
}

export async function updateSchoolAdmissionNews(
  schoolId: number,
  id: string,
  content: SchoolAdmissionNewsUpdate,
  changedBy: string,
  database: typeof db = db,
): Promise<DiscoveryContentDto> {
  const { expectedVersion, ...input } = content;
  await database.transaction(async tx => {
    const record = await lockSchoolAdmissionNews(tx, id, schoolId);
    requireExpectedVersion(record, expectedVersion);
    const [updated] = await tx.update(discoveryContentRecordsTable).set({
      title: input.title,
      summary: input.summary,
      body: input.body,
      year: input.year,
      sourceUrl: input.sourceUrl,
      status: "draft",
      version: record.version + 1,
      reviewStatus: "pending",
      verificationStatus: "unverified",
      sourceDate: null,
      sourceLevel: null,
      evidence: null,
      reviewNotes: null,
      reviewedAt: null,
      submitterUserId: changedBy,
      submittedAt: new Date(),
      submittedSourceDate: input.sourceDate,
      reviewMethod: null,
      autoReviewReport: null,
      updatedAt: new Date(),
    }).where(eq(discoveryContentRecordsTable.id, id)).returning();
    await writeAudit(tx, updated, "school_edited", changedBy);
  });
  return responseRecord(id, database);
}

export async function softDeleteSchoolAdmissionNews(
  schoolId: number,
  id: string,
  expectedVersion: number,
  changedBy: string,
  database: typeof db = db,
): Promise<void> {
  await database.transaction(async tx => {
    const record = await lockSchoolAdmissionNews(tx, id, schoolId);
    requireExpectedVersion(record, expectedVersion);
    const [updated] = await tx.update(discoveryContentRecordsTable).set({
      status: "draft",
      version: record.version + 1,
      deletedAt: new Date(),
      reviewStatus: "pending",
      verificationStatus: "unverified",
      sourceDate: null,
      sourceLevel: null,
      evidence: null,
      reviewNotes: null,
      reviewedAt: null,
      reviewMethod: null,
      autoReviewReport: null,
      updatedAt: new Date(),
    }).where(eq(discoveryContentRecordsTable.id, id)).returning();
    await writeAudit(tx, updated, "school_deleted", changedBy);
  });
}

export async function autoReviewSchoolAdmissionNews(
  id: string,
  expectedVersion: number,
  changedBy: string,
  database: typeof db = db,
  /** Internal verifier injection seam for deterministic server-side tests; never sourced from request data. */
  sourceVerifier: typeof verifyAdmissionNewsSource = verifyAdmissionNewsSource,
): Promise<{ record: DiscoveryContentDto; result: DiscoveryContentAutoReviewResult }> {
  const [candidate] = await database.select().from(discoveryContentRecordsTable)
    .where(and(
      eq(discoveryContentRecordsTable.id, id),
      eq(discoveryContentRecordsTable.kind, "news"),
      eq(discoveryContentRecordsTable.submissionOrigin, "school"),
      isNull(discoveryContentRecordsTable.deletedAt),
    ))
    .limit(1);
  if (!candidate) throw new DiscoveryContentNotFoundError();
  if (candidate.version !== expectedVersion) throw new DiscoveryContentConflictError();
  if (candidate.status !== "draft" || candidate.reviewStatus !== "pending") {
    throw new DiscoveryContentValidationError("Automatic verification is available only for pending draft school submissions.");
  }
  if (!candidate.schoolId) throw new DiscoveryContentValidationError("School submissions must have a school identity.");

  const hosts = await database.select({
    hostname: admissionScoreSourceHostsTable.hostname,
  }).from(admissionScoreSourceHostsTable).where(and(
    eq(admissionScoreSourceHostsTable.schoolId, candidate.schoolId),
    eq(admissionScoreSourceHostsTable.status, "active"),
    isNotNull(admissionScoreSourceHostsTable.verifiedAt),
    isNotNull(admissionScoreSourceHostsTable.verifiedBy),
    isNotNull(admissionScoreSourceHostsTable.evidenceUrl),
    isNotNull(admissionScoreSourceHostsTable.evidenceTitle),
    isNotNull(admissionScoreSourceHostsTable.evidenceExcerpt),
  ));

  let checked: {
    outcome: "verified" | "manual_required";
    reasonCodes: string[];
    message: string;
    checkedAt: string;
    sourceDate?: string;
    evidence?: string;
  };
  if (hosts.length === 0) {
    checked = {
      outcome: "manual_required",
      reasonCodes: ["no_trusted_official_hosts"],
      message: "No active, human-reviewed official source host is registered for this school; manual review is required.",
      checkedAt: new Date().toISOString(),
    };
  } else {
    try {
      checked = await sourceVerifier({
        sourceUrl: candidate.sourceUrl,
        title: candidate.title,
        summary: candidate.summary,
        body: candidate.body,
        year: candidate.year,
        submittedSourceDate: candidate.submittedSourceDate,
        trustedHostnames: hosts.map(host => host.hostname),
      });
    } catch {
      checked = {
        outcome: "manual_required",
        reasonCodes: ["source_verification_unavailable"],
        message: "The official source could not be verified automatically; manual review is required.",
        checkedAt: new Date().toISOString(),
      };
    }
  }

  const checkedAtIsValid = Number.isFinite(Date.parse(checked.checkedAt));
  const hasDerivedProof = !!checked.sourceDate && isCalendarDate(checked.sourceDate) &&
    !!checked.evidence?.trim() && checked.evidence.length <= 5000;
  let verified = checked.outcome === "verified" && checkedAtIsValid && hasDerivedProof;
  const checkedAt = checkedAtIsValid ? new Date(checked.checkedAt).toISOString() : new Date().toISOString();
  let result: DiscoveryContentAutoReviewResult = verified ? {
    outcome: "approved",
    reasonCodes: checked.reasonCodes,
    message: checked.message,
    checkedAt,
  } : {
    outcome: "manual_required",
    reasonCodes: checked.outcome === "verified"
      ? [...checked.reasonCodes, ...(!checkedAtIsValid ? ["invalid_verifier_timestamp"] : []), ...(!hasDerivedProof ? ["verified_source_proof_missing_or_invalid"] : [])]
      : checked.reasonCodes,
    message: checked.outcome === "verified" && !hasDerivedProof
      ? "The source verifier did not provide valid official publication-date evidence; manual review is required."
      : checked.outcome === "verified" && !checkedAtIsValid
        ? "The source verifier returned an invalid check time; manual review is required."
        : checked.message,
    checkedAt,
  };

  await database.transaction(async tx => {
    const record = await lockRecord(tx, id);
    requireExpectedVersion(record, expectedVersion);
    if (record.kind !== "news" || record.submissionOrigin !== "school" ||
      record.status !== "draft" || record.reviewStatus !== "pending") {
      throw new DiscoveryContentConflictError();
    }
    if (verified) {
      let sourceHostname: string | null = null;
      try {
        sourceHostname = new URL(record.sourceUrl).hostname.toLowerCase().replace(/\.$/, "");
      } catch {
        sourceHostname = null;
      }
      const [stillTrustedHost] = sourceHostname
        ? await tx.select({ id: admissionScoreSourceHostsTable.id })
          .from(admissionScoreSourceHostsTable)
          .where(and(
            eq(admissionScoreSourceHostsTable.schoolId, record.schoolId!),
            eq(admissionScoreSourceHostsTable.hostname, sourceHostname),
            eq(admissionScoreSourceHostsTable.status, "active"),
            isNotNull(admissionScoreSourceHostsTable.verifiedAt),
            isNotNull(admissionScoreSourceHostsTable.verifiedBy),
            isNotNull(admissionScoreSourceHostsTable.evidenceUrl),
            isNotNull(admissionScoreSourceHostsTable.evidenceTitle),
            isNotNull(admissionScoreSourceHostsTable.evidenceExcerpt),
          ))
          .for("share")
          .limit(1)
        : [];
      if (!stillTrustedHost) {
        result = {
          outcome: "manual_required",
          reasonCodes: ["trusted_source_host_changed"],
          message: "The reviewed official source host is no longer active and verified; manual review is required.",
          checkedAt,
        };
        verified = false;
      }
    }
    const [updated] = await tx.update(discoveryContentRecordsTable).set({
      status: "draft",
      version: record.version + 1,
      reviewStatus: verified ? "approved" : "pending",
      verificationStatus: verified ? "verified" : "unverified",
      sourceDate: verified ? checked.sourceDate! : null,
      sourceLevel: verified ? "official_document" : null,
      evidence: verified ? checked.evidence!.trim() : null,
      reviewNotes: null,
      reviewedAt: verified ? new Date() : null,
      reviewMethod: "automatic",
      autoReviewReport: result,
      updatedAt: new Date(),
    }).where(eq(discoveryContentRecordsTable.id, id)).returning();
    await writeAudit(tx, updated, "auto_reviewed", changedBy);
  });
  return { record: await responseRecord(id, database), result };
}

export async function setDiscoveryContentPublication(
  id: string,
  publication: DiscoveryContentPublication,
  changedBy: string,
  database: typeof db = db,
): Promise<DiscoveryContentDto> {
  await database.transaction(async tx => {
    const record = await lockRecord(tx, id);
    requireExpectedVersion(record, publication.expectedVersion);
    assertDiscoveryContentPublicationAllowed(record, publication.status);
    const [updated] = await tx.update(discoveryContentRecordsTable).set({
      status: publication.status,
      version: record.version + 1,
      updatedAt: new Date(),
    }).where(eq(discoveryContentRecordsTable.id, id)).returning();
    await writeAudit(tx, updated, publication.status === "published" ? "published" : "retracted", changedBy);
  });
  return responseRecord(id, database);
}

export async function reviewDiscoveryContent(
  id: string,
  review: DiscoveryContentReview,
  changedBy: string,
  database: typeof db = db,
): Promise<DiscoveryContentDto> {
  await database.transaction(async tx => {
    const record = await lockRecord(tx, id);
    requireExpectedVersion(record, review.expectedVersion);
    const isAdmission = isDiscoveryAdmissionKind(record.kind);
    if (review.decision === "approved" && isAdmission &&
      (!record.sourceUrl || !review.sourceDate || !review.sourceLevel || !review.evidence)) {
      throw new DiscoveryContentValidationError("Admission approval requires a source URL, calendar date, exact supporting evidence, and explicit source level.");
    }
    const [updated] = await tx.update(discoveryContentRecordsTable).set({
      status: "draft",
      version: record.version + 1,
      reviewStatus: review.decision,
      verificationStatus: review.decision === "approved" && isAdmission ? "verified" : "unverified",
      sourceDate: review.sourceDate ?? null,
      sourceLevel: review.sourceLevel ?? null,
      evidence: review.evidence ?? null,
      reviewNotes: review.notes ?? null,
      reviewedAt: new Date(),
      reviewMethod: "manual",
      autoReviewReport: null,
      updatedAt: new Date(),
    }).where(eq(discoveryContentRecordsTable.id, id)).returning();
    await writeAudit(tx, updated, "reviewed", changedBy);
  });
  return responseRecord(id, database);
}

export async function softDeleteDiscoveryContent(
  id: string,
  expectedVersion: number,
  changedBy: string,
  database: typeof db = db,
): Promise<void> {
  await database.transaction(async tx => {
    const record = await lockRecord(tx, id);
    requireExpectedVersion(record, expectedVersion);
    const [updated] = await tx.update(discoveryContentRecordsTable).set({
      status: "draft",
      version: record.version + 1,
      deletedAt: new Date(),
      updatedAt: new Date(),
    }).where(eq(discoveryContentRecordsTable.id, id)).returning();
    await writeAudit(tx, updated, "deleted", changedBy);
  });
}

export async function getDiscoveryContentHistory(id: string, database: typeof db = db): Promise<DiscoveryContentHistoryDto[]> {
  const [record] = await database.select({ id: discoveryContentRecordsTable.id })
    .from(discoveryContentRecordsTable)
    .where(eq(discoveryContentRecordsTable.id, id))
    .limit(1);
  if (!record) throw new DiscoveryContentNotFoundError();
  const rows = await database.select().from(discoveryContentHistoryTable)
    .where(eq(discoveryContentHistoryTable.recordId, id))
    .orderBy(asc(discoveryContentHistoryTable.version), asc(discoveryContentHistoryTable.changedAt));
  return rows.map(row => ({
    id: row.id,
    recordId: row.recordId,
    version: row.version,
    action: row.action,
    changedBy: row.changedBy,
    changedAt: iso(row.changedAt),
    snapshot: row.snapshot,
  }));
}