import { sql } from "drizzle-orm";
import { customType, pgTable, text, serial, integer, smallint, boolean, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { companiesTable } from "./companies";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });

export const jobCrawlerSourcesTable = pgTable("job_crawler_sources", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
  baseUrl: text("base_url").notNull(),
  listingUrl: text("listing_url").notNull(),
  adapter: text("adapter").notNull().default("jsonld"),
  /** Picked by the admin: collected by the schedule and by "run all". */
  enabled: boolean("enabled").notNull().default(false),
  policyStatus: text("policy_status").notNull().default("allowed"),
  policyNote: text("policy_note").notNull().default(""),
  maxJobs: integer("max_jobs").notNull().default(10000),
  /** Replaced by job_crawler_settings.auto_approve; kept so an older release still runs on this schema. */
  approvalMode: text("approval_mode").notNull().default("manual"),
  lastRunAt: timestamp("last_run_at", { withTimezone: true }),
  /** Built-in sites are seeded again on every start, so removing one hides its row instead of deleting it. */
  removedAt: timestamp("removed_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const jobCrawlerRunsTable = pgTable("job_crawler_runs", {
  id: serial("id").primaryKey(),
  sourceKey: text("source_key").notNull(),
  status: text("status").notNull().default("running"),
  datasetJobs: integer("dataset_jobs").notNull().default(0),
  datasetCompanies: integer("dataset_companies").notNull().default(0),
  batchLimit: integer("batch_limit").notNull().default(0),
  delayMs: integer("delay_ms").notNull().default(0),
  scanned: integer("scanned").notNull().default(0),
  imported: integer("imported").notNull().default(0),
  duplicates: integer("duplicates").notNull().default(0),
  failed: integer("failed").notNull().default(0),
  skipped: integer("skipped").notNull().default(0),
  approved: integer("approved").notNull().default(0),
  /** Postings taken before full details were read, and completed by this run. */
  enriched: integer("enriched").notNull().default(0),
  logos: integer("logos").notNull().default(0),
  trigger: text("trigger").notNull().default("manual"),
  stopRequested: boolean("stop_requested").notNull().default(false),
  error: text("error"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
}, (table) => [
  uniqueIndex("job_crawler_runs_one_running").on(table.sourceKey).where(sql`${table.status} = 'running'`),
]);

/** One row (id = 1). Times are Vietnam time. */
export const jobCrawlerSettingsTable = pgTable("job_crawler_settings", {
  id: smallint("id").primaryKey().default(1),
  scheduleEnabled: boolean("schedule_enabled").notNull().default(false),
  frequency: text("frequency").notNull().default("daily"),
  runHour: smallint("run_hour").notNull().default(2),
  runMinute: smallint("run_minute").notNull().default(0),
  weekday: smallint("weekday").notNull().default(1),
  monthDay: smallint("month_day").notNull().default(1),
  nextRunAt: timestamp("next_run_at", { withTimezone: true }),
  lastScheduledAt: timestamp("last_scheduled_at", { withTimezone: true }),
  autoApprove: boolean("auto_approve").notNull().default(false),
  autoMinDescription: integer("auto_min_description").notNull().default(200),
  autoRequireCompany: boolean("auto_require_company").notNull().default(true),
  autoRequireProvince: boolean("auto_require_province").notNull().default(true),
  autoRequireIndustry: boolean("auto_require_industry").notNull().default(false),
  autoBlockedKeywords: text("auto_blocked_keywords").array().notNull()
    .default(sql`array['đặt cọc', 'nộp phí', 'phí giữ chỗ', 'phí hồ sơ', 'việc nhẹ lương cao']`),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const jobCrawlerItemsTable = pgTable("job_crawler_items", {
  id: serial("id").primaryKey(),
  sourceKey: text("source_key").notNull(),
  externalId: text("external_id").notNull(),
  sourceUrl: text("source_url").notNull(),
  contentHash: text("content_hash").notNull(),
  jobId: integer("job_id").notNull(),
  /** Null: taken before full details were read; a later run reads the page again. */
  detailsAt: timestamp("details_at", { withTimezone: true }),
  importedAt: timestamp("imported_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  uniqueIndex("job_crawler_source_external_idx").on(table.sourceKey, table.externalId),
]);

/** Logos copied from the source, served by GET /companies/:id/logo. companies.logo stays the one field pages read. */
export const companyLogosTable = pgTable("company_logos", {
  companyId: integer("company_id").primaryKey().references(() => companiesTable.id, { onDelete: "cascade" }),
  contentType: text("content_type").notNull(),
  data: bytea("data").notNull(),
  sourceUrl: text("source_url").notNull(),
  fetchedAt: timestamp("fetched_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertJobCrawlerSourceSchema = createInsertSchema(jobCrawlerSourcesTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertJobCrawlerRunSchema = createInsertSchema(jobCrawlerRunsTable).omit({ id: true, startedAt: true });
export const insertJobCrawlerItemSchema = createInsertSchema(jobCrawlerItemsTable).omit({ id: true, importedAt: true, updatedAt: true });
export type JobCrawlerSource = typeof jobCrawlerSourcesTable.$inferSelect;
export type JobCrawlerRun = typeof jobCrawlerRunsTable.$inferSelect;
export type JobCrawlerItem = typeof jobCrawlerItemsTable.$inferSelect;
export type JobCrawlerSettings = typeof jobCrawlerSettingsTable.$inferSelect;
