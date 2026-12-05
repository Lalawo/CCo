import { integer, jsonb, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const schoolImportStatus = pgEnum("school_import_status", [
  "preview",
  "staged",
  "committed",
  "failed",
]);

export const schoolImportRowStatus = pgEnum("school_import_row_status", [
  "valid",
  "error",
]);

/** Additive import audit envelope. It deliberately contains no personal-data sheets. */
export const schoolImportsTable = pgTable("school_imports", {
  id: uuid("id").defaultRandom().primaryKey(),
  sourceFilename: text("source_filename").notNull(),
  sourceLabel: text("source_label").notNull(),
  status: schoolImportStatus("status").notNull().default("preview"),
  errors: jsonb("errors").$type<string[]>().notNull().default([]),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  committedAt: timestamp("committed_at", { withTimezone: true }),
});

export const schoolImportRowsTable = pgTable("school_import_rows", {
  id: uuid("id").defaultRandom().primaryKey(),
  importId: uuid("import_id").notNull().references(() => schoolImportsTable.id, { onDelete: "cascade" }),
  entity: text("entity").notNull(),
  rowNumber: integer("row_number").notNull(),
  status: schoolImportRowStatus("status").notNull(),
  payload: jsonb("payload").notNull(),
  errors: jsonb("errors").$type<string[]>().notNull().default([]),
});

export const insertSchoolImportSchema = createInsertSchema(schoolImportsTable).omit({ id: true, createdAt: true });
export const insertSchoolImportRowSchema = createInsertSchema(schoolImportRowsTable).omit({ id: true });
export type InsertSchoolImport = z.infer<typeof insertSchoolImportSchema>;
export type SchoolImport = typeof schoolImportsTable.$inferSelect;
export type InsertSchoolImportRow = z.infer<typeof insertSchoolImportRowSchema>;
export type SchoolImportRow = typeof schoolImportRowsTable.$inferSelect;