import { sql } from "drizzle-orm";
import { pgTable, text, serial, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const companiesTable = pgTable("companies", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  taxCode: text("tax_code").unique(),
  industry: text("industry").notNull(),
  subIndustry: text("sub_industry"),
  province: text("province").notNull(),
  address: text("address"),
  website: text("website"),
  logo: text("logo"),
  coverImage: text("cover_image"),
  description: text("description").notNull(),
  size: text("size").notNull(),
  establishedYear: text("established_year"),
  contactName: text("contact_name"),
  contactPhone: text("contact_phone"),
  contactEmail: text("contact_email"),
  status: text("status").notNull().default("active"),
  reviewDecision: text("review_decision"),
  reviewNote: text("review_note"),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  reviewedBy: text("reviewed_by"),
  /** Fictional company from deploy/sample-data.sql: labelled, cannot receive applications, left out of statistics. */
  isSample: boolean("is_sample").notNull().default(false),
  /** Nhận đề nghị thực tập sinh viên tự gửi (INT-15). */
  internshipOpen: boolean("internship_open").notNull().default(true),
  internshipMajors: text("internship_majors").array().notNull().default(sql`'{}'::text[]`),
  internshipNote: text("internship_note"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertCompanySchema = createInsertSchema(companiesTable).omit({ id: true, isSample: true, createdAt: true, updatedAt: true });
export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companiesTable.$inferSelect;
