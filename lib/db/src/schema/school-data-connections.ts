import { boolean, integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { schoolsTable } from "./schools";

export const schoolDataConnectionsTable = pgTable("school_data_connections", {
  id: serial("id").primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  name: text("name").notNull(),
  method: text("method").notNull(),
  status: text("status").notNull().default("draft"),
  endpoint: text("endpoint"),
  host: text("host"),
  port: integer("port"),
  path: text("path"),
  schedule: text("schedule").notNull().default("manual"),
  syncGroups: text("sync_groups").array().notNull().default([]),
  fieldMapping: jsonb("field_mapping").$type<Record<string, string>>().notNull().default({}),
  enabled: boolean("enabled").notNull().default(true),
  lastSyncAt: timestamp("last_sync_at", { withTimezone: true }),
  lastError: text("last_error"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const schoolDataSyncRunsTable = pgTable("school_data_sync_runs", {
  id: serial("id").primaryKey(),
  connectionId: integer("connection_id").notNull().references(() => schoolDataConnectionsTable.id),
  group: text("group").notNull(),
  source: text("source").notNull().default("manual"),
  status: text("status").notNull().default("completed"),
  received: integer("received").notNull().default(0),
  created: integer("created").notNull().default(0),
  updated: integer("updated").notNull().default(0),
  rejected: integer("rejected").notNull().default(0),
  errorSummary: text("error_summary"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
});

export const insertSchoolDataConnectionSchema = createInsertSchema(schoolDataConnectionsTable).omit({
  id: true, lastSyncAt: true, lastError: true, createdAt: true, updatedAt: true,
});
export const insertSchoolDataSyncRunSchema = createInsertSchema(schoolDataSyncRunsTable).omit({ id: true });
export type SchoolDataConnection = typeof schoolDataConnectionsTable.$inferSelect;
export type SchoolDataSyncRun = typeof schoolDataSyncRunsTable.$inferSelect;
export type InsertSchoolDataConnection = z.infer<typeof insertSchoolDataConnectionSchema>;