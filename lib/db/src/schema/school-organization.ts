import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { schoolsTable } from "./schools";

export const schoolCampusesTable = pgTable("school_campuses", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  name: text("name").notNull(),
  code: text("code"),
  address: text("address"),
  province: text("province"),
  phone: text("phone"),
  website: text("website"),
  sourceReference: text("source_reference"),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const schoolContactsTable = pgTable("school_contacts", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  contactType: text("contact_type").notNull(),
  name: text("name").notNull(),
  title: text("title"),
  email: text("email"),
  phone: text("phone"),
  sourceReference: text("source_reference"),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const schoolEvidenceDocumentsTable = pgTable("school_evidence_documents", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  entityType: text("entity_type").notNull(),
  entityId: text("entity_id"),
  fileName: text("file_name").notNull(),
  objectPath: text("object_path").notNull().unique("school_evidence_documents_object_path_key"),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  uploadedByUserId: text("uploaded_by_user_id").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [
  check("school_evidence_documents_entity_type_check", sql`${table.entityType} in ('school_profile', 'school_campus', 'school_unit', 'school_contact')`),
  check("school_evidence_documents_content_type_check", sql`${table.contentType} in ('application/pdf', 'image/jpeg', 'image/png')`),
  check("school_evidence_documents_size_bytes_check", sql`${table.sizeBytes} between 1 and 20971520`),
  index("school_evidence_documents_tenant_entity").on(table.schoolId, table.entityType, table.entityId),
]);

export const insertSchoolCampusSchema = createInsertSchema(schoolCampusesTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSchoolContactSchema = createInsertSchema(schoolContactsTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSchoolEvidenceDocumentSchema = createInsertSchema(schoolEvidenceDocumentsTable).omit({ id: true, createdAt: true });
export type InsertSchoolCampus = z.infer<typeof insertSchoolCampusSchema>;
export type SchoolCampus = typeof schoolCampusesTable.$inferSelect;
export type InsertSchoolContact = z.infer<typeof insertSchoolContactSchema>;
export type SchoolContact = typeof schoolContactsTable.$inferSelect;
export type InsertSchoolEvidenceDocument = z.infer<typeof insertSchoolEvidenceDocumentSchema>;
export type SchoolEvidenceDocument = typeof schoolEvidenceDocumentsTable.$inferSelect;
