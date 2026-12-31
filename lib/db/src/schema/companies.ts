import { sql } from "drizzle-orm";
import { type AnyPgColumn, index, pgTable, text, serial, integer, smallint, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { jobIndustriesTable } from "./job-industries";
import { provincesTable } from "./recruitment";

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
  /** Last time recruiters were told about matching students (INT-23). Written by the worker only. */
  internshipDigestAt: timestamp("internship_digest_at", { withTimezone: true }),
  /** Links to the shared catalogues, filled from `industry` and `province` by a trigger (0026). Never written by the API. */
  industryId: integer("industry_id").references(() => jobIndustriesTable.id, { onDelete: "set null" }),
  provinceId: smallint("province_id").references((): AnyPgColumn => provincesTable.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
}, (t) => [index("companies_industry").on(t.industryId), index("companies_province").on(t.provinceId), index("companies_sample").on(t.id).where(sql`${t.isSample}`)]);

export const insertCompanySchema = createInsertSchema(companiesTable).omit({ id: true, isSample: true, internshipDigestAt: true, industryId: true, provinceId: true, createdAt: true, updatedAt: true });
export type InsertCompany = z.infer<typeof insertCompanySchema>;
export type Company = typeof companiesTable.$inferSelect;
