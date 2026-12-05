import { date, integer, pgTable, text, timestamp, uniqueIndex, uuid, type AnyPgColumn } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { schoolsTable } from "./schools";
import { studentsTable } from "./students";
import { schoolCampusesTable } from "./school-organization";

export const schoolUnitsTable = pgTable("school_units", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  unitCode: text("unit_code").notNull(),
  unitName: text("unit_name").notNull(),
  unitType: text("unit_type").notNull(),
  status: text("status").notNull().default("active"),
  sourceReference: text("source_reference"),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  effectiveFrom: date("effective_from", { mode: "string" }),
  effectiveTo: date("effective_to", { mode: "string" }),
}, table => [uniqueIndex("school_units_school_code").on(table.schoolId, table.unitCode)]);

export const programsTable = pgTable("programs", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  unitId: uuid("unit_id").references(() => schoolUnitsTable.id),
  campusId: uuid("campus_id").references(() => schoolCampusesTable.id),
  parentProgramId: uuid("parent_program_id").references((): AnyPgColumn => programsTable.id),
  hierarchyLevel: integer("hierarchy_level").notNull().default(4),
  programCode: text("program_code").notNull(),
  programName: text("program_name").notNull(),
  catalogCode: text("catalog_code"),
  programVersion: text("program_version").notNull().default("1"),
  degreeLevel: text("degree_level").notNull(),
  trainingType: text("training_type"),
  fieldCode: text("field_code"),
  fieldName: text("field_name"),
  status: text("status").notNull().default("active"),
  effectiveFrom: date("effective_from", { mode: "string" }),
  effectiveTo: date("effective_to", { mode: "string" }),
  sourceUrl: text("source_url"),
  sourceTitle: text("source_title"),
  sourceDate: date("source_date", { mode: "string" }),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
}, table => [uniqueIndex("programs_school_code_version").on(table.schoolId, table.programCode, table.programVersion)]);

export const admissionCohortsTable = pgTable("admission_cohorts", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  cohortCode: text("cohort_code").notNull(),
  admissionYear: integer("admission_year").notNull(),
  programId: uuid("program_id").notNull().references(() => programsTable.id),
  name: text("name").notNull(),
}, table => [uniqueIndex("admission_cohorts_school_code").on(table.schoolId, table.cohortCode)]);

export const schoolAdvisorsTable = pgTable("school_advisors", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  advisorCode: text("advisor_code").notNull(),
  fullName: text("full_name").notNull(),
  status: text("status").notNull().default("active"),
}, table => [uniqueIndex("school_advisors_school_code").on(table.schoolId, table.advisorCode)]);

export const classesTable = pgTable("classes", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  cohortId: uuid("cohort_id").notNull().references(() => admissionCohortsTable.id),
  classCode: text("class_code").notNull(),
  className: text("class_name").notNull(),
  advisorId: uuid("advisor_id").references(() => schoolAdvisorsTable.id),
  status: text("status").notNull().default("active"),
}, table => [uniqueIndex("classes_school_code").on(table.schoolId, table.classCode)]);

// Additive bridge: existing students retain their integer primary keys.
export const studentPlacementsTable = pgTable("student_placements", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  studentId: integer("student_id").notNull().references(() => studentsTable.id),
  programId: uuid("program_id").notNull().references(() => programsTable.id),
  cohortId: uuid("cohort_id").references(() => admissionCohortsTable.id),
  classId: uuid("class_id").references(() => classesTable.id),
  assignedAt: timestamp("assigned_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [uniqueIndex("student_placements_student").on(table.studentId)]);

export const insertSchoolUnitSchema = createInsertSchema(schoolUnitsTable).omit({ id: true });
export const insertProgramSchema = createInsertSchema(programsTable).omit({ id: true });
export const insertAdmissionCohortSchema = createInsertSchema(admissionCohortsTable).omit({ id: true });
export const insertSchoolAdvisorSchema = createInsertSchema(schoolAdvisorsTable).omit({ id: true });
export const insertClassSchema = createInsertSchema(classesTable).omit({ id: true });
export const insertStudentPlacementSchema = createInsertSchema(studentPlacementsTable).omit({ id: true, assignedAt: true });
export type InsertSchoolUnit = z.infer<typeof insertSchoolUnitSchema>;
export type SchoolUnit = typeof schoolUnitsTable.$inferSelect;
export type InsertProgram = z.infer<typeof insertProgramSchema>;
export type Program = typeof programsTable.$inferSelect;
export type InsertAdmissionCohort = z.infer<typeof insertAdmissionCohortSchema>;
export type AdmissionCohort = typeof admissionCohortsTable.$inferSelect;
export type SchoolAdvisor = typeof schoolAdvisorsTable.$inferSelect;
export type InsertClass = z.infer<typeof insertClassSchema>;
export type Class = typeof classesTable.$inferSelect;
export type StudentPlacement = typeof studentPlacementsTable.$inferSelect;