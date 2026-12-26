/**
 * Thực tập ba bên (sinh viên, nhà trường, doanh nghiệp). DDL: `lib/db/drizzle/0009_internship_core.sql`.
 *
 * - internship_terms: đợt thực tập trường mở (học phần hoặc tốt nghiệp), có điều kiện và đối tượng.
 * - internship_registrations: sinh viên đăng ký một đợt và chọn đường vào (ứng tuyển, tự liên hệ, nhờ trường phân bổ).
 * - internship_placements: thỏa thuận thực tập; chỉ "confirmed" khi trường duyệt VÀ doanh nghiệp xác nhận.
 * - internship_confirmation_tokens: đường link xác nhận cho người hướng dẫn, không cần tài khoản.
 */
import { sql } from "drizzle-orm";
import { bigint, bigserial, boolean, check, date, index, integer, jsonb, numeric, pgTable, primaryKey, smallint, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { schoolsTable } from "./schools";
import { studentsTable } from "./students";
import { companiesTable } from "./companies";
import { programsTable, admissionCohortsTable, classesTable } from "./school-structure";
import { usersTable, candidateProfilesTable, resumesTable, jobApplicationsTable } from "./recruitment";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date());

export const INTERNSHIP_TERM_KINDS = ["course", "graduation"] as const;
export const INTERNSHIP_TERM_STATUSES = ["draft", "open", "closed", "grading", "archived"] as const;
export const INTERNSHIP_ROUTES = ["apply", "self_arranged", "school_assigned"] as const;
export const REGISTRATION_STATUSES = ["submitted", "eligible", "ineligible", "placed", "completed", "withdrawn"] as const;
export const PLACEMENT_STATUSES = ["pending", "confirmed", "grading", "completed", "rejected", "cancelled", "transferred"] as const;
export const WORK_SCHEDULES = ["full_time", "part_time"] as const;

export type GradingWeights = { company: number; advisor: number; report: number; defense: number };
export type EvaluationCriterion = { key: string; label: string; max: number };

export const internshipTermsTable = pgTable("internship_terms", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  publicId: uuid("public_id").notNull().defaultRandom().unique(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  name: text("name").notNull(),
  academicYear: text("academic_year").notNull(),
  semester: text("semester"),
  kind: text("kind").notNull(),
  registrationDeadline: date("registration_deadline", { mode: "string" }).notNull(),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  minWeeks: smallint("min_weeks").notNull().default(8),
  minCredits: smallint("min_credits"),
  minGpa: numeric("min_gpa", { precision: 4, scale: 2, mode: "number" }),
  gpaScale: smallint("gpa_scale"),
  prerequisiteNote: text("prerequisite_note"),
  allowedRoutes: text("allowed_routes").array().notNull().default(sql`'{apply,self_arranged,school_assigned}'::text[]`),
  creditCount: smallint("credit_count"),
  gradingWeights: jsonb("grading_weights").$type<GradingWeights>().notNull(),
  evaluationCriteria: jsonb("evaluation_criteria").$type<EvaluationCriterion[]>().notNull(),
  contactName: text("contact_name"),
  contactEmail: text("contact_email"),
  contactPhone: text("contact_phone"),
  status: text("status").notNull().default("draft"),
  createdBy: bigint("created_by", { mode: "number" }).references(() => usersTable.id),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("internship_terms_school_status").on(t.schoolId, t.status)]);

export const internshipTermTargetsTable = pgTable("internship_term_targets", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  termId: bigint("term_id", { mode: "number" }).notNull().references(() => internshipTermsTable.id, { onDelete: "cascade" }),
  programId: uuid("program_id").references(() => programsTable.id),
  cohortId: uuid("cohort_id").references(() => admissionCohortsTable.id),
  classId: uuid("class_id").references(() => classesTable.id),
}, (t) => [
  index("internship_term_targets_term").on(t.termId),
  check("internship_term_targets_one_check", sql`num_nonnulls(${t.programId}, ${t.cohortId}, ${t.classId}) = 1`),
]);

export type EmergencyContact = { name: string; relation: string; phone: string };

export const internshipRegistrationsTable = pgTable("internship_registrations", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  publicId: uuid("public_id").notNull().defaultRandom().unique(),
  termId: bigint("term_id", { mode: "number" }).notNull().references(() => internshipTermsTable.id),
  profileId: bigint("profile_id", { mode: "number" }).notNull().references(() => candidateProfilesTable.id),
  studentId: integer("student_id").references(() => studentsTable.id),
  route: text("route").notNull(),
  availableFrom: date("available_from", { mode: "string" }).notNull(),
  availableTo: date("available_to", { mode: "string" }).notNull(),
  workSchedule: text("work_schedule").notNull().default("full_time"),
  daysPerWeek: smallint("days_per_week"),
  provinceIds: smallint("province_ids").array().notNull().default(sql`'{}'::smallint[]`),
  remoteOk: boolean("remote_ok").notNull().default(false),
  resumeId: bigint("resume_id", { mode: "number" }).references(() => resumesTable.id, { onDelete: "set null" }),
  shareGpa: boolean("share_gpa").notNull().default(false),
  emergencyContact: jsonb("emergency_contact").$type<EmergencyContact>(),
  note: text("note"),
  status: text("status").notNull().default("submitted"),
  eligibilityNote: text("eligibility_note"),
  decidedBy: bigint("decided_by", { mode: "number" }).references(() => usersTable.id),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex("internship_registrations_term_profile").on(t.termId, t.profileId),
  index("internship_registrations_term_status").on(t.termId, t.status),
]);

export const internshipPlacementsTable = pgTable("internship_placements", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  publicId: uuid("public_id").notNull().defaultRandom().unique(),
  registrationId: bigint("registration_id", { mode: "number" }).notNull().references(() => internshipRegistrationsTable.id),
  termId: bigint("term_id", { mode: "number" }).notNull().references(() => internshipTermsTable.id),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  profileId: bigint("profile_id", { mode: "number" }).notNull().references(() => candidateProfilesTable.id),
  route: text("route").notNull(),
  companyId: integer("company_id").references(() => companiesTable.id),
  companyName: text("company_name").notNull(),
  companyTaxCode: text("company_tax_code"),
  jobApplicationId: bigint("job_application_id", { mode: "number" }).references(() => jobApplicationsTable.id),
  position: text("position").notNull(),
  department: text("department"),
  workAddress: text("work_address"),
  jobDescription: text("job_description"),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  workSchedule: text("work_schedule").notNull().default("full_time"),
  daysPerWeek: smallint("days_per_week"),
  stipendVnd: bigint("stipend_vnd", { mode: "number" }),
  mentorName: text("mentor_name").notNull(),
  mentorTitle: text("mentor_title"),
  mentorEmail: text("mentor_email").notNull(),
  mentorPhone: text("mentor_phone"),
  status: text("status").notNull().default("pending"),
  schoolDecision: text("school_decision").notNull().default("pending"),
  schoolDecidedBy: bigint("school_decided_by", { mode: "number" }).references(() => usersTable.id),
  schoolDecidedAt: timestamp("school_decided_at", { withTimezone: true }),
  schoolNote: text("school_note"),
  companyDecision: text("company_decision").notNull().default("pending"),
  companyDecidedAt: timestamp("company_decided_at", { withTimezone: true }),
  companySignerName: text("company_signer_name"),
  companySignerTitle: text("company_signer_title"),
  companySignerEmail: text("company_signer_email"),
  companySignerIp: text("company_signer_ip"),
  companyNote: text("company_note"),
  cancelReason: text("cancel_reason"),
  offerId: bigint("offer_id", { mode: "number" }),
  advisorName: text("advisor_name"),
  advisorEmail: text("advisor_email"),
  reportUrl: text("report_url"),
  reportSummary: text("report_summary"),
  reportSubmittedAt: timestamp("report_submitted_at", { withTimezone: true }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex("internship_placements_one_live").on(t.registrationId).where(sql`${t.status} in ('pending', 'confirmed', 'grading')`),
  index("internship_placements_school_status").on(t.schoolId, t.status),
  index("internship_placements_profile").on(t.profileId),
]);

export const internshipConfirmationTokensTable = pgTable("internship_confirmation_tokens", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  placementId: bigint("placement_id", { mode: "number" }).notNull().references(() => internshipPlacementsTable.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  email: text("email").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  usedAt: timestamp("used_at", { withTimezone: true }),
  purpose: text("purpose").notNull().default("confirm"),
  createdAt: createdAt(),
});

export const OFFER_STATUSES = ["open", "closed", "withdrawn"] as const;
export const HIRE_RECOMMENDATIONS = ["yes", "maybe", "no"] as const;

/** Chỉ tiêu doanh nghiệp nhận sinh viên theo đợt của một trường (đường C). */
export const companyInternshipOffersTable = pgTable("company_internship_offers", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  publicId: uuid("public_id").notNull().defaultRandom().unique(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id),
  termId: bigint("term_id", { mode: "number" }).notNull().references(() => internshipTermsTable.id),
  jobPostingId: bigint("job_posting_id", { mode: "number" }),
  position: text("position").notNull(),
  description: text("description"),
  majors: text("majors").array().notNull().default(sql`'{}'::text[]`),
  slots: smallint("slots").notNull(),
  workAddress: text("work_address"),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  workSchedule: text("work_schedule").notNull().default("full_time"),
  daysPerWeek: smallint("days_per_week"),
  stipendVnd: bigint("stipend_vnd", { mode: "number" }),
  mentorName: text("mentor_name").notNull(),
  mentorTitle: text("mentor_title"),
  mentorEmail: text("mentor_email").notNull(),
  mentorPhone: text("mentor_phone"),
  status: text("status").notNull().default("open"),
  createdBy: bigint("created_by", { mode: "number" }).references(() => usersTable.id),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("company_internship_offers_term").on(t.termId, t.status), index("company_internship_offers_company").on(t.companyId)]);

/** Nhật ký tuần (F-SV2). */
export const internshipLogsTable = pgTable("internship_logs", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  placementId: bigint("placement_id", { mode: "number" }).notNull().references(() => internshipPlacementsTable.id),
  weekNo: smallint("week_no").notNull(),
  tasks: text("tasks").notNull(),
  outcomes: text("outcomes"),
  issues: text("issues"),
  hours: smallint("hours"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
  mentorStatus: text("mentor_status").notNull().default("pending"),
  mentorComment: text("mentor_comment"),
  mentorAt: timestamp("mentor_at", { withTimezone: true }),
}, (t) => [uniqueIndex("internship_logs_placement_week").on(t.placementId, t.weekNo)]);

/** Đánh giá cuối kỳ của doanh nghiệp (F-DN2). `score` là điểm quy về thang 10. */
export const internshipEvaluationsTable = pgTable("internship_evaluations", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  placementId: bigint("placement_id", { mode: "number" }).notNull().unique().references(() => internshipPlacementsTable.id),
  criteriaScores: jsonb("criteria_scores").$type<Record<string, number>>().notNull(),
  score: numeric("score", { precision: 4, scale: 2 }).notNull(),
  absentDays: smallint("absent_days").notNull().default(0),
  comment: text("comment"),
  hireRecommendation: text("hire_recommendation").notNull(),
  evaluatorName: text("evaluator_name").notNull(),
  evaluatorEmail: text("evaluator_email"),
  submittedAt: timestamp("submitted_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Điểm thực tập (INT-10). */
export const internshipGradesTable = pgTable("internship_grades", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  placementId: bigint("placement_id", { mode: "number" }).notNull().unique().references(() => internshipPlacementsTable.id),
  companyScore: numeric("company_score", { precision: 4, scale: 2 }),
  advisorScore: numeric("advisor_score", { precision: 4, scale: 2 }),
  reportScore: numeric("report_score", { precision: 4, scale: 2 }),
  defenseScore: numeric("defense_score", { precision: 4, scale: 2 }),
  finalScore: numeric("final_score", { precision: 4, scale: 2 }).notNull(),
  letterGrade: text("letter_grade").notNull(),
  gradedBy: bigint("graded_by", { mode: "number" }).references(() => usersTable.id),
  gradedAt: timestamp("graded_at", { withTimezone: true }).notNull().defaultNow(),
  publishedBy: bigint("published_by", { mode: "number" }).references(() => usersTable.id),
  publishedAt: timestamp("published_at", { withTimezone: true }),
});

export const INTERNSHIP_REQUEST_STATUSES = ["invited", "sent", "discussing", "accepted", "declined", "withdrawn"] as const;
export const INTERNSHIP_REQUEST_PURPOSES = ["graduation", "course", "other"] as const;
/** Điều kiện doanh nghiệp đưa ra khi nhận; trở thành thỏa thuận khi sinh viên chọn nơi này. */
export type InternshipRequestOffer = {
  position: string; department: string | null; workAddress: string; jobDescription: string; startDate: string; endDate: string;
  workSchedule: (typeof WORK_SCHEDULES)[number]; daysPerWeek: number | null; stipendVnd: number | null;
  mentorName: string; mentorTitle: string | null; mentorEmail: string; mentorPhone: string | null;
};

/** Đề nghị thực tập sinh viên gửi thẳng cho doanh nghiệp (INT-15). DDL: `0019_internship_requests.sql`. */
export const internshipRequestsTable = pgTable("internship_requests", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  publicId: uuid("public_id").notNull().defaultRandom().unique(),
  profileId: bigint("profile_id", { mode: "number" }).notNull().references(() => candidateProfilesTable.id, { onDelete: "cascade" }),
  companyId: integer("company_id").notNull().references(() => companiesTable.id),
  purpose: text("purpose").notNull(),
  position: text("position").notNull(),
  thesisTopic: text("thesis_topic"),
  introduction: text("introduction").notNull(),
  schoolName: text("school_name").notNull(),
  major: text("major").notNull(),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  workSchedule: text("work_schedule").notNull().default("full_time"),
  daysPerWeek: smallint("days_per_week"),
  resumeSnapshot: jsonb("resume_snapshot").$type<{ title: string; data: Record<string, unknown> }>(),
  shareGpa: boolean("share_gpa").notNull().default(false),
  status: text("status").notNull().default("sent"),
  /** 0027: "company" when the company invited the student from their listing (INT-21). */
  initiatedBy: text("initiated_by").$type<"student" | "company">().notNull().default("student"),
  invite: jsonb("invite").$type<{ position: string; stipendVnd: number | null; workAddress: string | null }>(),
  companyViewedAt: timestamp("company_viewed_at", { withTimezone: true }),
  studentReadAt: timestamp("student_read_at", { withTimezone: true }).notNull().defaultNow(),
  companyReadAt: timestamp("company_read_at", { withTimezone: true }),
  offer: jsonb("offer").$type<InternshipRequestOffer>(),
  decisionNote: text("decision_note"),
  decidedBy: bigint("decided_by", { mode: "number" }).references(() => usersTable.id),
  decidedAt: timestamp("decided_at", { withTimezone: true }),
  placementId: bigint("placement_id", { mode: "number" }).references(() => internshipPlacementsTable.id, { onDelete: "set null" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex("internship_requests_one_live").on(t.profileId, t.companyId).where(sql`${t.status} in ('invited', 'sent', 'discussing', 'accepted')`),
  index("internship_requests_company_status").on(t.companyId, t.status, t.createdAt),
]);

export const internshipRequestMessagesTable = pgTable("internship_request_messages", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  requestId: bigint("request_id", { mode: "number" }).notNull().references(() => internshipRequestsTable.id, { onDelete: "cascade" }),
  sender: text("sender").notNull(),
  authorUserId: bigint("author_user_id", { mode: "number" }).references(() => usersTable.id),
  body: text("body").notNull(),
  createdAt: createdAt(),
}, (t) => [index("internship_request_messages_request").on(t.requestId, t.createdAt)]);

export const INTERNSHIP_LISTING_STATUSES = ["open", "paused", "placed", "hidden"] as const;
/** Đơn xin thực tập cho nhiều doanh nghiệp cùng xem, mỗi sinh viên một đơn (INT-19). DDL: `0027_internship_listings.sql`. */
export const internshipListingsTable = pgTable("internship_listings", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  publicId: uuid("public_id").notNull().defaultRandom().unique(),
  profileId: bigint("profile_id", { mode: "number" }).notNull().unique().references(() => candidateProfilesTable.id, { onDelete: "cascade" }),
  purpose: text("purpose").$type<(typeof INTERNSHIP_REQUEST_PURPOSES)[number]>().notNull(),
  position: text("position").notNull(),
  wishes: text("wishes").notNull(),
  strengths: text("strengths").notNull(),
  thesisTopic: text("thesis_topic"),
  skills: text("skills").array().notNull().default(sql`'{}'::text[]`),
  portfolioUrl: text("portfolio_url"),
  schoolName: text("school_name").notNull(),
  major: text("major").notNull(),
  studyYear: smallint("study_year"),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }).notNull(),
  workSchedule: text("work_schedule").$type<(typeof WORK_SCHEDULES)[number]>().notNull().default("full_time"),
  daysPerWeek: smallint("days_per_week"),
  provinceIds: smallint("province_ids").array().notNull().default(sql`'{}'::smallint[]`),
  remoteOk: boolean("remote_ok").notNull().default(false),
  resumeId: bigint("resume_id", { mode: "number" }).references(() => resumesTable.id, { onDelete: "set null" }),
  /** CV without e-mail and phone: a company gets those only when the student agrees to talk. */
  resumeSnapshot: jsonb("resume_snapshot").$type<{ title: string; data: Record<string, unknown> }>().notNull(),
  shareGpa: boolean("share_gpa").notNull().default(false),
  publicPreview: boolean("public_preview").notNull().default(false),
  consentAt: timestamp("consent_at", { withTimezone: true }).notNull().defaultNow(),
  status: text("status").$type<(typeof INTERNSHIP_LISTING_STATUSES)[number]>().notNull().default("open"),
  moderationNote: text("moderation_note"),
  publishedAt: timestamp("published_at", { withTimezone: true }).notNull().defaultNow(),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [index("internship_listings_open").on(t.publishedAt.desc()).where(sql`${t.status} = 'open'`)]);

export const internshipListingCompaniesTable = pgTable("internship_listing_companies", {
  listingId: bigint("listing_id", { mode: "number" }).notNull().references(() => internshipListingsTable.id, { onDelete: "cascade" }),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  viewedAt: timestamp("viewed_at", { withTimezone: true }),
  savedAt: timestamp("saved_at", { withTimezone: true }),
  introducedAt: timestamp("introduced_at", { withTimezone: true }),
}, (t) => [primaryKey({ columns: [t.listingId, t.companyId] }), index("internship_listing_companies_company").on(t.companyId)]);

export type InternshipListing = typeof internshipListingsTable.$inferSelect;
export type InternshipRequest = typeof internshipRequestsTable.$inferSelect;
export type InternshipTerm = typeof internshipTermsTable.$inferSelect;
export type InternshipRegistration = typeof internshipRegistrationsTable.$inferSelect;
export type InternshipPlacement = typeof internshipPlacementsTable.$inferSelect;
export type CompanyInternshipOffer = typeof companyInternshipOffersTable.$inferSelect;
