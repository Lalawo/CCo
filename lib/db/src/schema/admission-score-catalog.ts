import { sql } from "drizzle-orm";
import {
  boolean, check, date, foreignKey, index, integer, numeric, pgTable, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import { schoolsTable } from "./schools";
import { programsTable } from "./school-structure";
import { admissionCyclesTable } from "./admissions";

/**
 * Reviewed, school-owned HTTPS hosts. Score editors cannot create or alter this
 * allowlist; it is maintained by platform review/seed operations.
 */
export const admissionScoreSourceHostsTable = pgTable("admission_score_source_hosts", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  hostname: text("hostname").notNull(),
  status: text("status").notNull().default("active"),
  evidenceUrl: text("evidence_url"),
  evidenceTitle: text("evidence_title"),
  evidenceExcerpt: text("evidence_excerpt"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  verifiedBy: text("verified_by"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  uniqueIndex("admission_score_source_hosts_school_hostname").on(table.schoolId, table.hostname),
  uniqueIndex("admission_score_source_hosts_id_school_id_unique").on(table.id, table.schoolId),
  check("admission_score_source_hosts_status_check", sql`${table.status} in ('pending', 'active', 'disabled')`),
  check(
    "admission_score_source_hosts_evidence_check",
    sql`(${table.evidenceUrl} is null and ${table.evidenceTitle} is null and ${table.evidenceExcerpt} is null)
      or (${table.evidenceUrl} is not null and btrim(${table.evidenceUrl}) <> ''
        and lower(left(${table.evidenceUrl}, 8)) = 'https://'
        and ${table.evidenceTitle} is not null and btrim(${table.evidenceTitle}) <> ''
        and ${table.evidenceExcerpt} is not null and btrim(${table.evidenceExcerpt}) <> '')`,
  ),
  check(
    "admission_score_source_hosts_hostname_check",
    sql`char_length(${table.hostname}) between 4 and 253
      and ${table.hostname} ~ '^[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?([.][A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$'
        and (${table.hostname} ~ '[.][A-Za-z]{2,63}$' or ${table.hostname} ~ '[.]xn--[A-Za-z0-9-]{2,59}$')
      and ${table.hostname} !~ '^[0-9]{1,3}([.][0-9]{1,3}){3}$'
      and ${table.hostname} = lower(${table.hostname})
      and lower(${table.hostname}) not like '%.local'
      and lower(${table.hostname}) not like '%.internal'
      and lower(${table.hostname}) not like '%.localhost'
      and lower(${table.hostname}) not like '%.lan'
      and lower(${table.hostname}) not like '%.home'
      and lower(${table.hostname}) not like '%.test'
      and lower(${table.hostname}) not like '%.invalid'
      and lower(${table.hostname}) not like '%.example'
      and lower(${table.hostname}) not like '%.onion'`,
  ),
]);

export const admissionScoresTable = pgTable("admission_scores", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  programId: uuid("program_id").notNull().references(() => programsTable.id),
  admissionCycleId: uuid("admission_cycle_id").references(() => admissionCyclesTable.id),
  admissionYear: integer("admission_year").notNull(),
  publicationScope: text("publication_scope"),
  scoreType: text("score_type").notNull(),
  methodCode: text("method_code").notNull(),
  methodLabel: text("method_label").notNull(),
  combinationCode: text("combination_code"),
  scaleMaximum: numeric("scale_maximum", { precision: 8, scale: 3 }).notNull(),
  scoringBasis: text("scoring_basis").notNull(),
  score: numeric("score", { precision: 8, scale: 3 }),
  status: text("status").notNull().default("UNVERIFIED"),
  sourceUrl: text("source_url"),
  sourceTitle: text("source_title"),
  sourceDate: date("source_date", { mode: "string" }),
  sourceExcerpt: text("source_excerpt"),
  sourceHostId: uuid("source_host_id").references(() => admissionScoreSourceHostsTable.id),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  verifiedBy: text("verified_by"),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  permissionToPublish: boolean("permission_to_publish").notNull().default(false),
  notes: text("notes"),
  revision: uuid("revision").notNull().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  index("admission_scores_public_filters").on(table.schoolId, table.admissionYear, table.scoreType, table.status),
  index("admission_scores_program_filters").on(table.programId, table.admissionYear, table.methodCode),
  index("admission_scores_cycle_filters").on(table.admissionCycleId, table.scoreType, table.status),
  check("admission_scores_year_check", sql`${table.admissionYear} between 1900 and 2200`),
  check("admission_scores_type_check", sql`${table.scoreType} in ('FLOOR', 'CUTOFF')`),
  check("admission_scores_status_check", sql`${table.status} in ('UNVERIFIED', 'NOT_PUBLISHED', 'PUBLISHED', 'RETRACTED')`),
  check("admission_scores_scale_check", sql`${table.scaleMaximum} > 0`),
  check("admission_scores_score_range_check", sql`${table.score} is null or (${table.score} >= 0 and ${table.score} <= ${table.scaleMaximum})`),
  check("admission_scores_source_host_pair_check", sql`(${table.sourceUrl} is null) = (${table.sourceHostId} is null)`),
  foreignKey({
    name: "admission_scores_source_host_school_fk",
    columns: [table.sourceHostId, table.schoolId],
    foreignColumns: [admissionScoreSourceHostsTable.id, admissionScoreSourceHostsTable.schoolId],
  }),
]);

export type AdmissionScoreSourceHost = typeof admissionScoreSourceHostsTable.$inferSelect;
export type AdmissionScore = typeof admissionScoresTable.$inferSelect;