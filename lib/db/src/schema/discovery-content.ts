import { sql } from "drizzle-orm";
import {
  check,
  date,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uuid,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { schoolsTable } from "./schools";

export const discoveryContentKinds = [
  "major",
  "program",
  "method",
  "combination",
  "quota",
  "calendar",
  "scholarship",
  "conversion",
  "news",
  "self-discovery",
  "industry-guide",
  "major-guide",
  "career-path",
  "explore-guide",
] as const;

export const discoveryAdmissionKinds = [
  "major",
  "program",
  "method",
  "combination",
  "quota",
  "calendar",
  "scholarship",
  "conversion",
  "news",
] as const;

export const discoveryContentRecordsTable = pgTable("discovery_content_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  kind: text("kind").notNull(),
  title: text("title").notNull(),
  summary: text("summary").notNull().default(""),
  body: text("body").notNull().default(""),
  status: text("status").notNull().default("draft"),
  schoolId: integer("school_id").references(() => schoolsTable.id),
  year: integer("year"),
  sourceUrl: text("source_url").notNull().default(""),
  tags: text("tags").array().notNull().default(sql`ARRAY[]::text[]`),
  metadata: jsonb("metadata").$type<Record<string, string>>().notNull().default(sql`'{}'::jsonb`),
  version: integer("version").notNull().default(1),
  reviewStatus: text("review_status").notNull().default("pending"),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  sourceDate: date("source_date", { mode: "string" }),
  sourceLevel: text("source_level"),
  evidence: text("evidence"),
  reviewNotes: text("review_notes"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  submissionOrigin: text("submission_origin").notNull().default("platform"),
  submitterUserId: text("submitter_user_id"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  submittedSourceDate: date("submitted_source_date", { mode: "string" }),
  reviewMethod: text("review_method"),
  autoReviewReport: jsonb("auto_review_report").$type<{
    outcome: "approved" | "manual_required";
    reasonCodes: string[];
    message: string;
    checkedAt: string;
  }>(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, table => [
  index("discovery_content_public_idx").on(table.status, table.reviewStatus, table.kind, table.updatedAt),
  index("discovery_content_school_idx").on(table.schoolId, table.year),
  index("discovery_content_school_submission_idx").on(table.schoolId, table.submissionOrigin, table.updatedAt),
  check("discovery_content_kind_check", sql`${table.kind} in (
    'major', 'program', 'method', 'combination', 'quota', 'calendar', 'scholarship',
    'conversion', 'news', 'self-discovery', 'industry-guide', 'major-guide',
    'career-path', 'explore-guide'
  )`),
  check("discovery_content_status_check", sql`${table.status} in ('draft', 'published')`),
  check("discovery_content_review_status_check", sql`${table.reviewStatus} in ('pending', 'approved', 'rejected')`),
  check("discovery_content_verification_status_check", sql`${table.verificationStatus} in ('unverified', 'verified')`),
  check("discovery_content_source_level_check", sql`${table.sourceLevel} is null or ${table.sourceLevel} in ('school', 'ministry', 'official_document')`),
  check("discovery_content_version_check", sql`${table.version} > 0`),
  check("discovery_content_year_check", sql`${table.year} is null or ${table.year} between 2000 and 2100`),
  check("discovery_content_metadata_object_check", sql`jsonb_typeof(${table.metadata}) = 'object'`),
  check("discovery_content_reviewed_fields_check", sql`(${table.reviewStatus} = 'pending') = (${table.reviewedAt} is null)`),
  check("discovery_content_submission_origin_check", sql`${table.submissionOrigin} in ('platform', 'school')`),
  check("discovery_content_submission_provenance_check", sql`${table.submissionOrigin} = 'platform' or (
    ${table.kind} = 'news' and ${table.schoolId} is not null and ${table.submitterUserId} is not null
    and ${table.submittedAt} is not null
  )`),
  check("discovery_content_review_method_check", sql`${table.reviewMethod} is null or ${table.reviewMethod} in ('manual', 'automatic')`),
  check("discovery_content_auto_review_report_check", sql`${table.autoReviewReport} is null or (
    jsonb_typeof(${table.autoReviewReport}) = 'object'
    and ${table.autoReviewReport} ? 'outcome'
    and ${table.autoReviewReport} ? 'reasonCodes'
    and ${table.autoReviewReport} ? 'message'
    and ${table.autoReviewReport} ? 'checkedAt'
  )`),
  check("discovery_content_verified_proof_check", sql`${table.verificationStatus} <> 'verified' or (
    ${table.reviewStatus} = 'approved' and ${table.sourceUrl} <> '' and ${table.sourceDate} is not null
    and ${table.sourceLevel} is not null and ${table.evidence} is not null and ${table.evidence} <> ''
  )`),
  check("discovery_content_published_check", sql`${table.status} <> 'published' or ${table.reviewStatus} = 'approved'`),
  check("discovery_content_admission_publication_proof_check", sql`${table.kind} not in (
    'major', 'program', 'method', 'combination', 'quota', 'calendar', 'scholarship', 'conversion', 'news'
  ) or ${table.status} <> 'published' or ${table.verificationStatus} = 'verified'`),
]);

export const discoveryContentHistoryTable = pgTable("discovery_content_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  recordId: uuid("record_id").notNull().references(() => discoveryContentRecordsTable.id),
  version: integer("version").notNull(),
  action: text("action").notNull(),
  changedBy: text("changed_by").notNull(),
  changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
  snapshot: jsonb("snapshot").$type<Record<string, unknown>>().notNull(),
}, table => [
  index("discovery_content_history_record_version_idx").on(table.recordId, table.version),
  check("discovery_content_history_action_check", sql`${table.action} in (
    'created', 'edited', 'published', 'retracted', 'reviewed', 'deleted',
    'school_submitted', 'school_edited', 'school_deleted', 'auto_reviewed'
  )`),
  check("discovery_content_history_version_check", sql`${table.version} > 0`),
  check("discovery_content_history_snapshot_object_check", sql`jsonb_typeof(${table.snapshot}) = 'object'`),
]);

export const insertDiscoveryContentRecordSchema = createInsertSchema(discoveryContentRecordsTable).omit({
  id: true,
  version: true,
  reviewStatus: true,
  verificationStatus: true,
  sourceDate: true,
  sourceLevel: true,
  evidence: true,
  reviewNotes: true,
  reviewedAt: true,
  createdAt: true,
  updatedAt: true,
  deletedAt: true,
});
export type InsertDiscoveryContentRecord = z.infer<typeof insertDiscoveryContentRecordSchema>;
export type DiscoveryContentRecord = typeof discoveryContentRecordsTable.$inferSelect;
export type DiscoveryContentHistory = typeof discoveryContentHistoryTable.$inferSelect;