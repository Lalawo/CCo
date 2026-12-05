import { pgTable, text, serial, integer, boolean, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const jobCrawlerSourcesTable = pgTable("job_crawler_sources", {
  id: serial("id").primaryKey(),
  key: text("key").notNull().unique(),
  name: text("name").notNull(),
  baseUrl: text("base_url").notNull(),
  listingUrl: text("listing_url").notNull(),
  enabled: boolean("enabled").notNull().default(false),
  policyStatus: text("policy_status").notNull().default("allowed"),
  policyNote: text("policy_note").notNull().default(""),
  maxJobs: integer("max_jobs").notNull().default(10000),
  approvalMode: text("approval_mode").notNull().default("manual"),
  lastRunAt: timestamp("last_run_at", { withTimezone: true }),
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
  error: text("error"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const jobCrawlerItemsTable = pgTable("job_crawler_items", {
  id: serial("id").primaryKey(),
  sourceKey: text("source_key").notNull(),
  externalId: text("external_id").notNull(),
  sourceUrl: text("source_url").notNull(),
  contentHash: text("content_hash").notNull(),
  jobId: integer("job_id").notNull(),
  importedAt: timestamp("imported_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (table) => [
  uniqueIndex("job_crawler_source_external_idx").on(table.sourceKey, table.externalId),
]);

export const insertJobCrawlerSourceSchema = createInsertSchema(jobCrawlerSourcesTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertJobCrawlerRunSchema = createInsertSchema(jobCrawlerRunsTable).omit({ id: true, startedAt: true });
export const insertJobCrawlerItemSchema = createInsertSchema(jobCrawlerItemsTable).omit({ id: true, importedAt: true, updatedAt: true });
export type JobCrawlerSource = typeof jobCrawlerSourcesTable.$inferSelect;
export type JobCrawlerRun = typeof jobCrawlerRunsTable.$inferSelect;
export type JobCrawlerItem = typeof jobCrawlerItemsTable.$inferSelect;