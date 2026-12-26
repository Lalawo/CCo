/**
 * Thống kê tuyển dụng: sự kiện hành vi, mốc tuyển dụng, tổng theo ngày, phòng ban và chi phí.
 * The physical DDL, triggers and the `recruitment_event_log` view live in `lib/db/drizzle/0032_recruitment_analytics.sql`,
 * the view `recruitment_job_dimensions` in `0034_analytics_dimensions.sql`.
 */
import { sql } from "drizzle-orm";
import { bigint, bigserial, boolean, check, date, index, integer, pgTable, primaryKey, serial, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { companiesTable } from "./companies";
import { companyMembershipsTable, jobApplicationsTable, jobPostingsTable, usersTable } from "./recruitment";
import { schoolsTable } from "./schools";

export const BEHAVIOUR_EVENTS = ["job_impression", "job_view", "job_click", "job_save", "job_share", "apply_click"] as const;
export const EVENT_SOURCES = ["website", "facebook", "google", "zalo", "tiktok", "linkedin", "email", "other", "unknown"] as const;
export const EVENT_DEVICES = ["mobile", "tablet", "desktop", "unknown"] as const;
export const COST_CATEGORIES = ["posting", "advertising", "agency", "event", "referral", "other"] as const;

export const recruitmentEventsTable = pgTable("recruitment_events", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  eventId: uuid("event_id").notNull().unique(),
  eventName: text("event_name").$type<(typeof BEHAVIOUR_EVENTS)[number]>().notNull(),
  companyId: integer("company_id").references(() => companiesTable.id, { onDelete: "cascade" }),
  schoolId: integer("school_id").references(() => schoolsTable.id, { onDelete: "cascade" }),
  jobId: bigint("job_id", { mode: "number" }).notNull().references(() => jobPostingsTable.id, { onDelete: "cascade" }),
  userId: bigint("user_id", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  sessionId: uuid("session_id"),
  /** One person: the account when signed in, otherwise the browser. */
  viewerKey: text("viewer_key").generatedAlwaysAs(sql`coalesce('u' || user_id::text, 's' || session_id::text)`),
  source: text("source").notNull().default("unknown"),
  device: text("device").notNull().default("unknown"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("recruitment_events_job").on(t.jobId, t.eventName, t.createdAt),
  index("recruitment_events_company_views").on(t.companyId, t.createdAt).where(sql`${t.eventName} = 'job_view'`),
  index("recruitment_events_time").on(t.eventName, t.createdAt),
  index("recruitment_events_anonymous").on(t.sessionId).where(sql`${t.userId} is null`),
]);

export const analyticsDailyTable = pgTable("analytics_daily", {
  day: date("day", { mode: "string" }).notNull(),
  jobId: bigint("job_id", { mode: "number" }).notNull().references(() => jobPostingsTable.id, { onDelete: "cascade" }),
  source: text("source").notNull(),
  device: text("device").notNull(),
  impressions: integer("impressions").notNull().default(0),
  views: integer("views").notNull().default(0),
  clicks: integer("clicks").notNull().default(0),
  saves: integer("saves").notNull().default(0),
  shares: integer("shares").notNull().default(0),
  applyClicks: integer("apply_clicks").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.day, t.jobId, t.source, t.device] }), index("analytics_daily_job").on(t.jobId, t.day)]);

export const analyticsMetaTable = pgTable("analytics_meta", {
  one: boolean("one").primaryKey().default(true),
  trackingSince: timestamp("tracking_since", { withTimezone: true }).notNull().defaultNow(),
});

export const applicationStageHistoryTable = pgTable("application_stage_history", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  applicationId: bigint("application_id", { mode: "number" }).notNull().references(() => jobApplicationsTable.id, { onDelete: "cascade" }),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("application_stage_history_application").on(t.applicationId, t.changedAt), index("application_stage_history_time").on(t.changedAt)]);

export const applicationMilestonesTable = pgTable("application_milestones", {
  applicationId: bigint("application_id", { mode: "number" }).notNull().references(() => jobApplicationsTable.id, { onDelete: "cascade" }),
  eventName: text("event_name").notNull(),
  eventId: uuid("event_id").notNull().defaultRandom(),
  reachedAt: timestamp("reached_at", { withTimezone: true }).notNull(),
  inferred: boolean("inferred").notNull().default(false),
}, (t) => [primaryKey({ columns: [t.applicationId, t.eventName] }), index("application_milestones_name_time").on(t.eventName, t.reachedAt)]);

export const postingStatusHistoryTable = pgTable("posting_status_history", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  jobPostingId: bigint("job_posting_id", { mode: "number" }).notNull().references(() => jobPostingsTable.id, { onDelete: "cascade" }),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  changedAt: timestamp("changed_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("posting_status_history_posting").on(t.jobPostingId, t.changedAt), index("posting_status_history_time").on(t.changedAt, t.toStatus)]);

export const companyDepartmentsTable = pgTable("company_departments", {
  id: serial("id").primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [uniqueIndex("company_departments_name").on(t.companyId, sql`lower(${t.name})`)]);

/** Departments a hiring manager is limited to in the reports (0034). No rows: the whole company. */
export const companyMembershipDepartmentsTable = pgTable("company_membership_departments", {
  membershipId: bigint("membership_id", { mode: "number" }).notNull().references(() => companyMembershipsTable.id, { onDelete: "cascade" }),
  departmentId: integer("department_id").notNull().references(() => companyDepartmentsTable.id, { onDelete: "cascade" }),
}, (t) => [primaryKey({ columns: [t.membershipId, t.departmentId] })]);

export const recruitmentCostsTable = pgTable("recruitment_costs", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  jobPostingId: bigint("job_posting_id", { mode: "number" }).references(() => jobPostingsTable.id, { onDelete: "set null" }),
  category: text("category").$type<(typeof COST_CATEGORIES)[number]>().notNull(),
  amount: bigint("amount_vnd", { mode: "number" }).notNull(),
  spentOn: date("spent_on", { mode: "string" }).notNull(),
  note: text("note"),
  createdBy: bigint("created_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("recruitment_costs_company").on(t.companyId, t.spentOn),
  check("recruitment_costs_category_check", sql`${t.category} in ('posting', 'advertising', 'agency', 'event', 'referral', 'other')`),
  check("recruitment_costs_amount_check", sql`${t.amount} > 0`),
]);
