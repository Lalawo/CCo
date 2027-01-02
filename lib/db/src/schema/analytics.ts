/**
 * Thống kê tuyển dụng: sự kiện hành vi, mốc tuyển dụng, tổng theo ngày, phòng ban và chi phí.
 * The physical DDL, triggers and the `recruitment_event_log` view live in `lib/db/drizzle/0032_recruitment_analytics.sql`,
 * the view `recruitment_job_dimensions` in `0034_analytics_dimensions.sql`,
 * activity days, page views, follower history, targets and uptime in `0035_growth_analytics.sql`,
 * visits, sign-up sources, marketing costs, talent searches, match scores, API latency and saved reports in `0036_market_analytics.sql`,
 * graduate outcomes, service orders, sales leads, satisfaction answers and support tickets in `0037_outcomes_and_customers.sql`,
 * job searches and the views `bi_dim_job`, `bi_fact_…` in `0041_analytics_model.sql`.
 */
import { sql } from "drizzle-orm";
import { bigint, bigserial, boolean, check, date, index, integer, jsonb, numeric, pgTable, primaryKey, serial, smallint, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { companiesTable } from "./companies";
import { jobIndustriesTable } from "./job-industries";
import { companyMembershipsTable, jobApplicationsTable, jobFunctionsTable, jobPostingsTable, provincesTable, usersTable } from "./recruitment";
import { schoolsTable } from "./schools";
import { studentsTable } from "./students";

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
  // Also INCLUDEs the columns the reports read (0040), which drizzle cannot express.
  index("recruitment_events_views").on(t.createdAt).where(sql`${t.eventName} = 'job_view'`),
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
  /** Start of activity days, page views and uptime (0035). */
  growthSince: timestamp("growth_since", { withTimezone: true }).notNull().defaultNow(),
  /** Start of visits, sign-up sources, talent searches, match scores and API latency (0036). */
  marketSince: timestamp("market_since", { withTimezone: true }).notNull().defaultNow(),
  /** Start of job searches (0041). */
  searchSince: timestamp("search_since", { withTimezone: true }).notNull().defaultNow(),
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
}, (t) => [primaryKey({ columns: [t.applicationId, t.eventName] }), index("application_milestones_name_time").on(t.eventName, t.reachedAt), index("application_milestones_time").on(t.reachedAt)]);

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

// ── 0035: tăng trưởng, thương hiệu, mục tiêu, vận hành ──────────────────────
export const PAGE_TYPES = ["company", "school"] as const;

export const userActivityDaysTable = pgTable("user_activity_days", {
  userId: bigint("user_id", { mode: "number" }).notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  day: date("day", { mode: "string" }).notNull(),
}, (t) => [primaryKey({ columns: [t.userId, t.day] }), index("user_activity_days_day").on(t.day)]);

export const pageEventsTable = pgTable("page_events", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  eventId: uuid("event_id").notNull().unique(),
  pageType: text("page_type").$type<(typeof PAGE_TYPES)[number]>().notNull(),
  entityId: integer("entity_id").notNull(),
  userId: bigint("user_id", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  sessionId: uuid("session_id"),
  viewerKey: text("viewer_key").generatedAlwaysAs(sql`coalesce('u' || user_id::text, 's' || session_id::text)`),
  source: text("source").notNull().default("unknown"),
  device: text("device").notNull().default("unknown"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("page_events_entity").on(t.pageType, t.entityId, t.createdAt), index("page_events_time").on(t.createdAt),
  index("page_events_anonymous").on(t.sessionId).where(sql`${t.userId} is null`),
  check("page_events_type_check", sql`${t.pageType} in ('company', 'school')`),
]);

export const pageDailyTable = pgTable("page_daily", {
  day: date("day", { mode: "string" }).notNull(),
  pageType: text("page_type").$type<(typeof PAGE_TYPES)[number]>().notNull(),
  entityId: integer("entity_id").notNull(),
  source: text("source").notNull(),
  views: integer("views").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.day, t.pageType, t.entityId, t.source] }), index("page_daily_entity").on(t.pageType, t.entityId, t.day)]);

export const companyFollowerHistoryTable = pgTable("company_follower_history", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  userId: bigint("user_id", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  action: text("action").$type<"follow" | "unfollow">().notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("company_follower_history_company").on(t.companyId, t.createdAt), check("company_follower_history_action_check", sql`${t.action} in ('follow', 'unfollow')`)]);

/** Without a company and a school the target is of the whole platform. */
export const kpiTargetsTable = pgTable("kpi_targets", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  kpiCode: text("kpi_code").notNull(),
  companyId: integer("company_id").references(() => companiesTable.id, { onDelete: "cascade" }),
  schoolId: integer("school_id").references(() => schoolsTable.id, { onDelete: "cascade" }),
  periodStart: date("period_start", { mode: "string" }).notNull(),
  periodEnd: date("period_end", { mode: "string" }).notNull(),
  target: numeric("target", { precision: 14, scale: 2, mode: "number" }).notNull(),
  createdBy: bigint("created_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("kpi_targets_one").on(t.kpiCode, sql`coalesce(${t.companyId}, 0)`, sql`coalesce(${t.schoolId}, 0)`, t.periodStart, t.periodEnd),
  check("kpi_targets_period_check", sql`${t.periodEnd} >= ${t.periodStart}`), check("kpi_targets_target_check", sql`${t.target} > 0`),
  check("kpi_targets_owner_check", sql`${t.companyId} is null or ${t.schoolId} is null`),
]);

/** One row per five minutes in which the server was running. */
export const uptimeChecksTable = pgTable("uptime_checks", {
  checkedAt: timestamp("checked_at", { withTimezone: true }).primaryKey(),
  ok: boolean("ok").notNull(),
  latencyMs: integer("latency_ms"),
});

/** One browser on one day from one source and campaign. */
export const siteVisitsTable = pgTable("site_visits", {
  day: date("day", { mode: "string" }).notNull(),
  visitorId: uuid("visitor_id").notNull(),
  source: text("source").notNull(),
  medium: text("medium").notNull().default(""),
  campaign: text("campaign").notNull().default(""),
  device: text("device").notNull().default("unknown"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.day, t.visitorId, t.source, t.campaign] }), index("site_visits_visitor").on(t.visitorId, t.createdAt)]);

export const siteDailyTable = pgTable("site_daily", {
  day: date("day", { mode: "string" }).notNull(),
  source: text("source").notNull(),
  campaign: text("campaign").notNull().default(""),
  visits: integer("visits").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.day, t.source, t.campaign] })]);

export const userAcquisitionTable = pgTable("user_acquisition", {
  userId: bigint("user_id", { mode: "number" }).primaryKey().references(() => usersTable.id, { onDelete: "cascade" }),
  source: text("source").notNull(),
  medium: text("medium").notNull().default(""),
  campaign: text("campaign").notNull().default(""),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const MARKETING_COST_CATEGORIES = ["marketing", "sales"] as const;
/** What the platform itself spends, as opposed to `recruitment_costs` of a company. */
export const marketingCostsTable = pgTable("marketing_costs", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  category: text("category").$type<(typeof MARKETING_COST_CATEGORIES)[number]>().notNull().default("marketing"),
  source: text("source").notNull().default("other"),
  campaign: text("campaign").notNull().default(""),
  spentOn: date("spent_on", { mode: "string" }).notNull(),
  amount: bigint("amount_vnd", { mode: "number" }).notNull(),
  note: text("note"),
  createdBy: bigint("created_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("marketing_costs_day").on(t.spentOn), check("marketing_costs_category_check", sql`${t.category} in ('marketing', 'sales')`), check("marketing_costs_amount_check", sql`${t.amount} > 0`)]);

export const candidateSearchEventsTable = pgTable("candidate_search_events", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  userId: bigint("user_id", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  filters: jsonb("filters").$type<Record<string, unknown>>().notNull().default({}),
  resultCount: integer("result_count").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("candidate_search_events_company").on(t.companyId, t.createdAt), index("candidate_search_events_time").on(t.createdAt)]);

/** Fixed at the moment of applying. */
export const applicationMatchScoresTable = pgTable("application_match_scores", {
  applicationId: bigint("application_id", { mode: "number" }).primaryKey().references(() => jobApplicationsTable.id, { onDelete: "cascade" }),
  score: smallint("score").notNull(),
  version: smallint("version").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [check("application_match_scores_range_check", sql`${t.score} between 0 and 100`)]);

/** Histogram of answer times per hour. */
export const apiLatencyTable = pgTable("api_latency", {
  hour: timestamp("hour", { withTimezone: true }).notNull(),
  upperMs: integer("upper_ms").notNull(),
  requests: integer("requests").notNull().default(0),
  errors: integer("errors").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.hour, t.upperMs] })]);

/** The address of a report: its tab and filters. */
export const savedReportsTable = pgTable("saved_reports", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  ownerId: bigint("owner_id", { mode: "number" }).notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  companyId: integer("company_id").references(() => companiesTable.id, { onDelete: "cascade" }),
  schoolId: integer("school_id").references(() => schoolsTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  query: text("query").notNull(),
  shared: boolean("shared").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("saved_reports_owner").on(t.ownerId), index("saved_reports_company").on(t.companyId).where(sql`${t.companyId} is not null`), index("saved_reports_school").on(t.schoolId).where(sql`${t.schoolId} is not null`),
  check("saved_reports_owner_check", sql`${t.companyId} is null or ${t.schoolId} is null`),
]);

// ── 0037: kết quả sau tốt nghiệp, khách hàng, khảo sát, hỗ trợ ──────────────
export const OUTCOME_STATUSES = ["employed", "service", "military", "further_study", "seeking", "not_seeking"] as const;
export const OUTCOME_SOURCES = ["survey", "school", "platform"] as const;
/** What a graduate does now, as the school knows it. */
export const graduateOutcomesTable = pgTable("graduate_outcomes", {
  studentId: integer("student_id").primaryKey().references(() => studentsTable.id, { onDelete: "cascade" }),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id, { onDelete: "cascade" }),
  status: text("status").$type<(typeof OUTCOME_STATUSES)[number]>().notNull(),
  sameField: boolean("same_field"),
  source: text("source").$type<(typeof OUTCOME_SOURCES)[number]>().notNull().default("survey"),
  note: text("note"),
  recordedBy: bigint("recorded_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("graduate_outcomes_school").on(t.schoolId),
  check("graduate_outcomes_status_check", sql`${t.status} in ('employed', 'service', 'military', 'further_study', 'seeking', 'not_seeking')`), check("graduate_outcomes_source_check", sql`${t.source} in ('survey', 'school', 'platform')`),
]);

export const ORDER_PRODUCTS = ["posting", "vip", "subscription", "advertising", "other"] as const;
export const ORDER_STATUSES = ["pending", "paid", "cancelled"] as const;
export const serviceOrdersTable = pgTable("service_orders", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  companyId: integer("company_id").references(() => companiesTable.id, { onDelete: "set null" }),
  companyName: text("company_name").notNull(),
  product: text("product").$type<(typeof ORDER_PRODUCTS)[number]>().notNull(),
  planName: text("plan_name").notNull(),
  amount: bigint("amount_vnd", { mode: "number" }).notNull(),
  refunded: bigint("refunded_vnd", { mode: "number" }).notNull().default(0),
  refundedOn: date("refunded_on", { mode: "string" }),
  status: text("status").$type<(typeof ORDER_STATUSES)[number]>().notNull().default("pending"),
  orderedOn: date("ordered_on", { mode: "string" }).notNull(),
  paidOn: date("paid_on", { mode: "string" }),
  startsOn: date("starts_on", { mode: "string" }).notNull(),
  endsOn: date("ends_on", { mode: "string" }).notNull(),
  note: text("note"),
  createdBy: bigint("created_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("service_orders_company").on(t.companyId, t.startsOn), index("service_orders_paid").on(t.paidOn).where(sql`${t.status} = 'paid'`),
  check("service_orders_product_check", sql`${t.product} in ('posting', 'vip', 'subscription', 'advertising', 'other')`), check("service_orders_status_check", sql`${t.status} in ('pending', 'paid', 'cancelled')`),
  check("service_orders_paid_check", sql`(${t.status} = 'paid') = (${t.paidOn} is not null)`), check("service_orders_amount_check", sql`${t.amount} > 0 and ${t.refunded} between 0 and ${t.amount}`),
  check("service_orders_refund_check", sql`(${t.refunded} > 0) = (${t.refundedOn} is not null) and (${t.refunded} = 0 or ${t.status} = 'paid')`), check("service_orders_span_check", sql`${t.endsOn} >= ${t.startsOn}`),
]);

export const LEAD_STATUSES = ["new", "contacted", "proposal", "won", "lost"] as const;
export const salesLeadsTable = pgTable("sales_leads", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  companyId: integer("company_id").references(() => companiesTable.id, { onDelete: "set null" }),
  companyName: text("company_name").notNull(),
  contact: text("contact"),
  source: text("source").notNull().default("other"),
  status: text("status").$type<(typeof LEAD_STATUSES)[number]>().notNull().default("new"),
  openedOn: date("opened_on", { mode: "string" }).notNull(),
  note: text("note"),
  createdBy: bigint("created_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("sales_leads_opened").on(t.openedOn), check("sales_leads_status_check", sql`${t.status} in ('new', 'contacted', 'proposal', 'won', 'lost')`)]);

/** Assumptions a person has to enter before a figure can be worked out. */
export const analyticsSettingsTable = pgTable("analytics_settings", {
  key: text("key").$type<"gross_margin" | "hire_value">().notNull(),
  companyId: integer("company_id").references(() => companiesTable.id, { onDelete: "cascade" }),
  value: numeric("value", { precision: 16, scale: 2, mode: "number" }).notNull(),
  updatedBy: bigint("updated_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("analytics_settings_once").on(t.key, sql`coalesce(${t.companyId}, 0)`),
  check("analytics_settings_key_check", sql`(${t.key} = 'gross_margin' and ${t.companyId} is null and ${t.value} > 0 and ${t.value} <= 100) or (${t.key} = 'hire_value' and ${t.companyId} is not null and ${t.value} > 0)`),
]);

/** One question, one answer per application and side. */
export const satisfactionResponsesTable = pgTable("satisfaction_responses", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  audience: text("audience").$type<"candidate" | "employer">().notNull(),
  applicationId: bigint("application_id", { mode: "number" }).notNull().references(() => jobApplicationsTable.id, { onDelete: "cascade" }),
  userId: bigint("user_id", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  score: smallint("score").notNull(),
  comment: text("comment"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  uniqueIndex("satisfaction_responses_once").on(t.audience, t.applicationId), index("satisfaction_responses_time").on(t.audience, t.createdAt),
  check("satisfaction_responses_audience_check", sql`${t.audience} in ('candidate', 'employer')`), check("satisfaction_responses_score_check", sql`${t.score} between 1 and 5`),
]);

export const TICKET_TOPICS = ["posting", "candidates", "account", "billing", "other"] as const;
export const supportTicketsTable = pgTable("support_tickets", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  createdBy: bigint("created_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  topic: text("topic").$type<(typeof TICKET_TOPICS)[number]>().notNull(),
  subject: text("subject").notNull(),
  body: text("body").notNull(),
  status: text("status").$type<"open" | "closed">().notNull().default("open"),
  dueAt: timestamp("due_at", { withTimezone: true }).notNull(),
  reply: text("reply"),
  closedAt: timestamp("closed_at", { withTimezone: true }),
  closedBy: bigint("closed_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  index("support_tickets_company").on(t.companyId, t.createdAt), index("support_tickets_open").on(t.dueAt).where(sql`${t.status} = 'open'`), index("support_tickets_closed").on(t.closedAt).where(sql`${t.status} = 'closed'`),
  check("support_tickets_topic_check", sql`${t.topic} in ('posting', 'candidates', 'account', 'billing', 'other')`), check("support_tickets_status_check", sql`${t.status} in ('open', 'closed')`), check("support_tickets_closed_check", sql`(${t.status} = 'closed') = (${t.closedAt} is not null)`),
]);

// ── 0041: lượt tìm việc ─────────────────────────────────────────────────────
/** One search on the job search page. A filter with several choices is null here, like a filter that was not used. */
export const jobSearchEventsTable = pgTable("job_search_events", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: bigint("user_id", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  sessionId: uuid("session_id").notNull(),
  viewerKey: text("viewer_key").generatedAlwaysAs(sql`coalesce('u' || user_id::text, 's' || session_id::text)`),
  kind: text("kind"),
  term: text("term"),
  industryId: integer("industry_id").references(() => jobIndustriesTable.id, { onDelete: "set null" }),
  functionGroupId: integer("function_group_id").references(() => jobFunctionsTable.id, { onDelete: "set null" }),
  provinceId: smallint("province_id").references(() => provincesTable.id, { onDelete: "set null" }),
  level: text("level"),
  fingerprint: text("fingerprint").notNull(),
  resultCount: integer("result_count").notNull(),
  source: text("source").notNull().default("unknown"),
  device: text("device").notNull().default("unknown"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("job_search_events_time").on(t.createdAt), index("job_search_events_repeat").on(t.sessionId, t.createdAt), index("job_search_events_user").on(t.userId).where(sql`${t.userId} is not null`)]);
