import { sql } from "drizzle-orm";
import { date, integer, jsonb, numeric, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { programsTable } from "./school-structure";
import { schoolsTable } from "./schools";
import { studentsTable } from "./students";
import { admissionCohortsTable } from "./school-structure";

/** Nội dung công khai của một đợt tuyển sinh (ADS-15). Mọi mục đều tùy chọn để trường điền dần. */
export type AdmissionCycleDetails = {
  intro?: string; highlights?: string[]; audience?: string; sourcingArea?: string;
  tieBreak?: string; conversionRule?: string; priorityPolicy?: string; scholarships?: string;
  hotline?: string; email?: string; address?: string;
  milestones?: { label: string; date?: string | null; endDate?: string | null; note?: string }[];
  documents?: { name: string; note?: string; required?: boolean }[];
  faqs?: { q: string; a: string }[];
};
/** Cách xét của một phương thức. `components` chỉ dùng cho phương thức kết hợp, tổng trọng số bằng 1. */
export type AdmissionMethodDetails = {
  conditions?: string; threshold?: string; documents?: string; scaleMaximum?: number; scoringBasis?: string; bonusPolicy?: string;
  components?: { label: string; weight: number }[];
};

export const admissionCyclesTable = pgTable("admission_cycles", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  admissionYear: integer("admission_year").notNull(),
  cycleName: text("cycle_name").notNull(),
  status: text("status").notNull().default("draft"),
  source: text("source"),
  sourceUrl: text("source_url"),
  sourceDate: date("source_date", { mode: "string" }),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  startDate: date("start_date", { mode: "string" }),
  endDate: date("end_date", { mode: "string" }),
  applyUrl: text("apply_url"),
  details: jsonb("details").$type<AdmissionCycleDetails>().notNull().default({}),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
}, table => [uniqueIndex("admission_cycles_school_year_name").on(table.schoolId, table.admissionYear, table.cycleName)]);

export const admissionMethodsTable = pgTable("admission_methods", {
  id: uuid("id").defaultRandom().primaryKey(),
  admissionCycleId: uuid("admission_cycle_id").notNull().references(() => admissionCyclesTable.id),
  methodCode: text("method_code").notNull(),
  methodName: text("method_name").notNull(),
  description: text("description"),
  source: text("source"),
  sourceUrl: text("source_url"),
  sourceDate: date("source_date", { mode: "string" }),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  startDate: date("start_date", { mode: "string" }),
  endDate: date("end_date", { mode: "string" }),
  details: jsonb("details").$type<AdmissionMethodDetails>().notNull().default({}),
  sortOrder: integer("sort_order").notNull().default(0),
}, table => [uniqueIndex("admission_methods_cycle_code").on(table.admissionCycleId, table.methodCode)]);

export const admissionQuotasTable = pgTable("admission_quotas", {
  id: uuid("id").defaultRandom().primaryKey(),
  admissionCycleId: uuid("admission_cycle_id").notNull().references(() => admissionCyclesTable.id),
  programId: uuid("program_id").notNull().references(() => programsTable.id),
  methodId: uuid("method_id").notNull().references(() => admissionMethodsTable.id),
  quota: integer("quota"),
  minimumScore: numeric("minimum_score", { precision: 8, scale: 3 }),
  thresholdType: text("threshold_type"),
  combinationCode: text("combination_code"),
  publicationScope: text("publication_scope"),
  tuitionAmount: numeric("tuition_amount", { precision: 14, scale: 2 }),
  tuitionPeriod: text("tuition_period"),
  scholarshipDetails: text("scholarship_details"),
  source: text("source"),
  sourceUrl: text("source_url"),
  sourceTitle: text("source_title"),
  sourceDate: date("source_date", { mode: "string" }),
  sourceExcerpt: text("source_excerpt"),
  verificationStatus: text("verification_status").notNull().default("unverified"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  reviewStatus: text("review_status").notNull().default("pending"),
  combinations: text("combinations").array().notNull().default(sql`'{}'::text[]`),
}, table => [uniqueIndex("admission_quotas_cycle_program_method_combination").on(table.admissionCycleId, table.programId, table.methodId, table.combinationCode)]);

export const admissionCandidatesTable = pgTable("admission_candidates", {
  id: uuid("id").defaultRandom().primaryKey(),
  candidateCode: text("candidate_code").notNull().unique(),
  nationalIdHash: text("national_id_hash").unique(),
  fullName: text("full_name").notNull(),
  dateOfBirth: date("date_of_birth", { mode: "string" }),
  gender: text("gender"),
  phone: text("phone"),
  email: text("email"),
  highSchool: text("high_school"),
  graduationYear: integer("graduation_year"),
  status: text("status").notNull().default("active"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const admissionApplicationsTable = pgTable("admission_applications", {
  id: uuid("id").defaultRandom().primaryKey(),
  candidateId: uuid("candidate_id").notNull().references(() => admissionCandidatesTable.id),
  admissionCycleId: uuid("admission_cycle_id").notNull().references(() => admissionCyclesTable.id),
  applicationCode: text("application_code").notNull().unique(),
  submittedAt: timestamp("submitted_at", { withTimezone: true }),
  status: text("status").notNull().default("draft"),
});

export const applicationChoicesTable = pgTable("application_choices", {
  id: uuid("id").defaultRandom().primaryKey(),
  applicationId: uuid("application_id").notNull().references(() => admissionApplicationsTable.id),
  preferenceNo: integer("preference_no").notNull(),
  programId: uuid("program_id").notNull().references(() => programsTable.id),
  methodId: uuid("method_id").notNull().references(() => admissionMethodsTable.id),
  combinationCode: text("combination_code"),
  score: numeric("score", { precision: 8, scale: 3 }),
  status: text("status").notNull().default("submitted"),
}, table => [uniqueIndex("application_choices_preference").on(table.applicationId, table.preferenceNo)]);

export const admissionResultsTable = pgTable("admission_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  applicationChoiceId: uuid("application_choice_id").notNull().references(() => applicationChoicesTable.id),
  result: text("result").notNull(),
  admissionScore: numeric("admission_score", { precision: 8, scale: 3 }),
  rank: integer("rank"),
  decisionAt: timestamp("decision_at", { withTimezone: true }),
  source: text("source"),
}, table => [uniqueIndex("admission_results_choice").on(table.applicationChoiceId)]);

export const enrollmentsTable = pgTable("enrollments", {
  id: uuid("id").defaultRandom().primaryKey(),
  admissionResultId: uuid("admission_result_id").notNull().unique().references(() => admissionResultsTable.id),
  studentId: integer("student_id").unique().references(() => studentsTable.id),
  enrollmentCode: text("enrollment_code").notNull().unique(),
  enrolledAt: timestamp("enrolled_at", { withTimezone: true }),
  enrollmentStatus: text("enrollment_status").notNull().default("pending"),
  programId: uuid("program_id").notNull().references(() => programsTable.id),
  cohortId: uuid("cohort_id").references(() => admissionCohortsTable.id),
});

export const schemas = {
  admissionCyclesTable, admissionMethodsTable, admissionQuotasTable, admissionCandidatesTable,
  admissionApplicationsTable, applicationChoicesTable, admissionResultsTable, enrollmentsTable,
};
export const insertAdmissionCycleSchema = createInsertSchema(admissionCyclesTable).omit({ id: true });
export const insertAdmissionMethodSchema = createInsertSchema(admissionMethodsTable).omit({ id: true });
export const insertAdmissionQuotaSchema = createInsertSchema(admissionQuotasTable).omit({ id: true });
export const insertAdmissionCandidateSchema = createInsertSchema(admissionCandidatesTable).omit({ id: true, createdAt: true });
export const insertAdmissionApplicationSchema = createInsertSchema(admissionApplicationsTable).omit({ id: true });
export const insertApplicationChoiceSchema = createInsertSchema(applicationChoicesTable).omit({ id: true });
export const insertAdmissionResultSchema = createInsertSchema(admissionResultsTable).omit({ id: true });
export const insertEnrollmentSchema = createInsertSchema(enrollmentsTable).omit({ id: true });
export type InsertAdmissionCycle = z.infer<typeof insertAdmissionCycleSchema>;
export type AdmissionCycle = typeof admissionCyclesTable.$inferSelect;
export type InsertAdmissionMethodRecord = z.infer<typeof insertAdmissionMethodSchema>;
export type AdmissionMethodRecord = typeof admissionMethodsTable.$inferSelect;
export type InsertAdmissionQuota = z.infer<typeof insertAdmissionQuotaSchema>;
export type AdmissionQuota = typeof admissionQuotasTable.$inferSelect;
export type InsertAdmissionCandidate = z.infer<typeof insertAdmissionCandidateSchema>;
export type AdmissionCandidate = typeof admissionCandidatesTable.$inferSelect;
export type InsertAdmissionApplication = z.infer<typeof insertAdmissionApplicationSchema>;
export type AdmissionApplication = typeof admissionApplicationsTable.$inferSelect;
export type InsertApplicationChoice = z.infer<typeof insertApplicationChoiceSchema>;
export type ApplicationChoice = typeof applicationChoicesTable.$inferSelect;
export type InsertAdmissionResult = z.infer<typeof insertAdmissionResultSchema>;
export type AdmissionResult = typeof admissionResultsTable.$inferSelect;
export type InsertEnrollment = z.infer<typeof insertEnrollmentSchema>;
export type Enrollment = typeof enrollmentsTable.$inferSelect;