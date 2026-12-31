/**
 * Recruitment core (v2): identity, job postings, candidate profiles, applications
 * and engagement tables.
 *
 * Additive by design: legacy `jobs`, `internships`, `candidates`, `applications`
 * stay untouched; `legacy_*_id` columns keep the mapping so old URLs can redirect.
 * The physical DDL (extensions, tsvector trigger, counters) lives in
 * `lib/db/drizzle/0003_recruitment_core.sql` — apply that file, do not `push --force`.
 */
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn, bigint, bigserial, boolean, check, customType, date, index, integer, jsonb, numeric,
  pgTable, primaryKey, serial, smallint, text, timestamp, uniqueIndex, uuid,
} from "drizzle-orm/pg-core";
import { companiesTable } from "./companies";
import { schoolsTable } from "./schools";
import { studentsTable } from "./students";
import { jobIndustriesTable } from "./job-industries";

const bytea = customType<{ data: Buffer }>({ dataType: () => "bytea" });
const tsvector = customType<{ data: string }>({ dataType: () => "tsvector" });
const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date());

export const ACCOUNT_TYPES = ["student", "candidate", "employer", "school", "platform"] as const;
export const JOB_KINDS = ["job", "internship"] as const;
export const INTERNSHIP_TRACKS = ["employment", "graduation_project"] as const;
export const JOB_LEVELS = ["intern", "fresher", "junior", "middle", "senior", "lead", "manager", "director"] as const;
export const EMPLOYMENT_TYPES = ["full_time", "part_time", "contract", "freelance", "internship", "seasonal"] as const;
export const WORK_MODES = ["onsite", "hybrid", "remote"] as const;
export const JOB_STATUSES = ["draft", "pending_review", "published", "paused", "closed", "expired", "rejected"] as const;
export const APPLICATION_STAGES = ["new", "screening", "interview", "offer", "hired", "rejected", "withdrawn"] as const;
/** Detailed state inside a stage. The database keeps the two in step (0032), so either one can be set. */
export const APPLICATION_STATUSES = [
  "applied", "under_review", "qualified", "shortlisted", "interview_invited", "interview_scheduled", "interviewed", "interview_passed", "interview_failed",
  "offer_sent", "offer_accepted", "offer_declined", "hired", "started", "probation_passed", "probation_failed", "rejected", "withdrawn",
] as const;
/** Company benefits a posting can tick, shown as icon tiles and filterable on job search. */
export const BENEFIT_CODES = ["award", "bonus", "canteen", "health_check", "childcare", "phone", "leave", "team_activity", "training", "transport", "laptop", "library", "travel", "gift", "other"] as const;
export const COMPANY_ROLES = ["OWNER", "ADMIN", "RECRUITER", "HIRING_MANAGER", "VIEWER"] as const;

const inList = (values: readonly string[]) => sql.raw(values.map((v) => `'${v}'`).join(", "));

// ── Master data ────────────────────────────────────────────────────────────
export const provincesTable = pgTable("provinces", {
  id: smallint("id").primaryKey(),
  code: text("code").notNull().unique(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  region: text("region").notNull(),
});

export const skillsTable = pgTable("skills", {
  id: integer("id").primaryKey().generatedAlwaysAsIdentity(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  category: text("category").notNull().default("hard"),
});

// ── Identity ───────────────────────────────────────────────────────────────
export const usersTable = pgTable("users", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  publicId: uuid("public_id").notNull().defaultRandom().unique(),
  /** Clerk user id. NULL only for legacy rows waiting to be claimed by e-mail. */
  authProviderId: text("auth_provider_id").unique(),
  email: text("email").notNull(),
  phone: text("phone"),
  fullName: text("full_name").notNull(),
  avatarUrl: text("avatar_url"),
  accountType: text("account_type"),
  status: text("status").notNull().default("active"),
  /** Shown to the person when a platform admin locks the account (0039). */
  suspendedReason: text("suspended_reason"),
  lastLoginAt: timestamp("last_login_at", { withTimezone: true }),
  /** Engagement: consecutive active days (Asia/Ho_Chi_Minh calendar) and invite tracking. */
  lastActiveOn: date("last_active_on", { mode: "string" }),
  streakDays: integer("streak_days").notNull().default(0),
  bestStreakDays: integer("best_streak_days").notNull().default(0),
  referralCode: text("referral_code").unique(),
  referredBy: bigint("referred_by", { mode: "number" }),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("users_referred_by").on(t.referredBy).where(sql`${t.referredBy} is not null`),
  uniqueIndex("users_email_lower_unique").on(sql`lower(${t.email})`),
  check("users_account_type_check", sql`${t.accountType} is null or ${t.accountType} in (${inList(ACCOUNT_TYPES)})`),
  check("users_status_check", sql`${t.status} in ('active','suspended','deleted')`),
]);

export const companyMembershipsTable = pgTable("company_memberships", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  userId: bigint("user_id", { mode: "number" }).notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  role: text("role").notNull(),
  status: text("status").notNull().default("active"),
  invitedBy: bigint("invited_by", { mode: "number" }).references(() => usersTable.id),
  createdAt: createdAt(),
}, (t) => [
  uniqueIndex("company_memberships_company_user").on(t.companyId, t.userId),
  index("company_memberships_user").on(t.userId),
  check("company_memberships_role_check", sql`${t.role} in (${inList(COMPANY_ROLES)})`),
  check("company_memberships_status_check", sql`${t.status} in ('invited','active','revoked')`),
]);

// ── Job functions: group (parent_id null) → specialisation. 0012. ─────────────
export const jobFunctionsTable = pgTable("job_functions", {
  id: serial("id").primaryKey(),
  parentId: integer("parent_id").references((): AnyPgColumn => jobFunctionsTable.id),
  label: text("label").notNull(),
  slug: text("slug").notNull().unique(),
  sortOrder: integer("sort_order").notNull().default(0),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
}, (t) => [index("job_functions_parent").on(t.parentId)]);

// ── Job postings (jobs + internships unified) ──────────────────────────────
export const jobPostingsTable = pgTable("job_postings", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  publicId: uuid("public_id").notNull().defaultRandom().unique(),
  slug: text("slug").notNull(),
  kind: text("kind").notNull().default("job"),
  internshipTrack: text("internship_track"),
  companyId: integer("company_id").references(() => companiesTable.id),
  schoolId: integer("school_id").references(() => schoolsTable.id),
  createdBy: bigint("created_by", { mode: "number" }).references(() => usersTable.id),
  title: text("title").notNull(),
  industryId: integer("industry_id").references(() => jobIndustriesTable.id),
  /** Group or specialisation; filled from the industry's default group when left empty (0012 trigger). */
  jobFunctionId: integer("job_function_id").references(() => jobFunctionsTable.id),
  provinceId: smallint("province_id").references(() => provincesTable.id),
  /** company_departments.id (0032). */
  departmentId: integer("department_id"),
  address: text("address"),
  level: text("level"),
  employmentType: text("employment_type").notNull().default("full_time"),
  workMode: text("work_mode").notNull().default("onsite"),
  headcount: smallint("headcount"),
  /** VND per month, gross. */
  salaryMin: bigint("salary_min_vnd", { mode: "number" }),
  salaryMax: bigint("salary_max_vnd", { mode: "number" }),
  salaryNegotiable: boolean("salary_negotiable").notNull().default(false),
  minYearsExperience: smallint("min_years_experience"),
  durationWeeks: smallint("duration_weeks"),
  description: text("description").notNull(),
  requirements: text("requirements").notNull(),
  benefits: text("benefits"),
  benefitCodes: text("benefit_codes").array().notNull().default(sql`'{}'::text[]`),
  status: text("status").notNull().default("draft"),
  source: text("source").notNull().default("direct"),
  sourceUrl: text("source_url"),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  expiresAt: timestamp("expires_at", { withTimezone: true }),
  featuredUntil: timestamp("featured_until", { withTimezone: true }),
  /** Reason shown to the poster when moderation rejects the posting. */
  moderationNote: text("moderation_note"),
  moderatedAt: timestamp("moderated_at", { withTimezone: true }),
  viewCount: integer("view_count").notNull().default(0),
  applyCount: integer("apply_count").notNull().default(0),
  searchVector: tsvector("search_vector"),
  /** 0009: what a school and a student need to know before an internship starts (INT-11). */
  /** Last time recruiters were told about new matching profiles for this posting (0028). */
  matchDigestAt: timestamp("match_digest_at", { withTimezone: true }),
  internshipStartDate: date("internship_start_date", { mode: "string" }),
  internshipEndDate: date("internship_end_date", { mode: "string" }),
  startFlexible: boolean("start_flexible").notNull().default(false),
  minWeeks: smallint("min_weeks"),
  workSchedule: text("work_schedule"),
  daysPerWeek: smallint("days_per_week"),
  acceptedMajors: text("accepted_majors").array().notNull().default(sql`'{}'::text[]`),
  acceptedStudyYears: smallint("accepted_study_years").array().notNull().default(sql`'{}'::smallint[]`),
  acceptedInternshipTypes: text("accepted_internship_types").array().notNull().default(sql`'{}'::text[]`),
  mentor: jsonb("mentor").$type<{ name: string; title?: string | null; email: string; phone?: string | null }>(),
  signsSchoolForms: boolean("signs_school_forms"),
  usesSchoolEvaluation: boolean("uses_school_evaluation"),
  supportsThesis: text("supports_thesis"),
  requiresNda: boolean("requires_nda").notNull().default(false),
  perks: text("perks").array().notNull().default(sql`'{}'::text[]`),
  conversionPossible: text("conversion_possible"),
  selectionSteps: text("selection_steps").array().notNull().default(sql`'{}'::text[]`),
  legacyJobId: integer("legacy_job_id"),
  legacyInternshipId: integer("legacy_internship_id"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  check("job_postings_kind_check", sql`${t.kind} in (${inList(JOB_KINDS)})`),
  check("job_postings_track_check", sql`(${t.kind} = 'internship') = (${t.internshipTrack} is not null) and (${t.internshipTrack} is null or ${t.internshipTrack} in (${inList(INTERNSHIP_TRACKS)}))`),
  check("job_postings_owner_check", sql`(${t.companyId} is null) <> (${t.schoolId} is null)`),
  check("job_postings_level_check", sql`${t.level} is null or ${t.level} in (${inList(JOB_LEVELS)})`),
  check("job_postings_employment_type_check", sql`${t.employmentType} in (${inList(EMPLOYMENT_TYPES)})`),
  check("job_postings_work_mode_check", sql`${t.workMode} in (${inList(WORK_MODES)})`),
  check("job_postings_status_check", sql`${t.status} in (${inList(JOB_STATUSES)})`),
  check("job_postings_salary_check", sql`${t.salaryMin} is null or ${t.salaryMax} is null or ${t.salaryMax} >= ${t.salaryMin}`),
  check("job_postings_published_check", sql`${t.status} <> 'published' or ${t.publishedAt} is not null`),
  uniqueIndex("job_postings_slug_unique").on(t.slug),
  uniqueIndex("job_postings_legacy_job").on(t.legacyJobId),
  uniqueIndex("job_postings_legacy_internship").on(t.legacyInternshipId),
  index("job_postings_public_feed").on(t.publishedAt.desc(), t.id.desc()).where(sql`${t.status} = 'published' and ${t.deletedAt} is null`),
  index("job_postings_company_status").on(t.companyId, t.status),
  index("job_postings_school_status").on(t.schoolId, t.status),
  index("job_postings_province").on(t.provinceId, t.publishedAt.desc()).where(sql`${t.status} = 'published' and ${t.deletedAt} is null`),
  index("job_postings_industry").on(t.industryId, t.publishedAt.desc()).where(sql`${t.status} = 'published' and ${t.deletedAt} is null`),
  index("job_postings_salary_feed").on(sql`coalesce(${t.salaryMax}, ${t.salaryMin}) desc nulls last`, t.id.desc()).where(sql`${t.status} = 'published' and ${t.deletedAt} is null`),
  index("job_postings_search").using("gin", t.searchVector),
]);

export const jobPostingSkillsTable = pgTable("job_posting_skills", {
  jobPostingId: bigint("job_posting_id", { mode: "number" }).notNull().references(() => jobPostingsTable.id, { onDelete: "cascade" }),
  skillId: integer("skill_id").notNull().references(() => skillsTable.id),
  /** false = nice to have; matching weighs required skills more (0028). */
  required: boolean("required").notNull().default(true),
}, (t) => [
  primaryKey({ columns: [t.jobPostingId, t.skillId] }),
  index("job_posting_skills_skill").on(t.skillId),
]);

// ── Candidate profile ──────────────────────────────────────────────────────
export const candidateProfilesTable = pgTable("candidate_profiles", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: bigint("user_id", { mode: "number" }).notNull().unique().references(() => usersTable.id, { onDelete: "cascade" }),
  studentId: integer("student_id").unique().references(() => studentsTable.id),
  legacyCandidateId: integer("legacy_candidate_id").unique(),
  headline: text("headline"),
  summary: text("summary"),
  dateOfBirth: date("date_of_birth", { mode: "string" }),
  provinceId: smallint("province_id").references(() => provincesTable.id),
  yearsExperience: numeric("years_experience", { precision: 4, scale: 1, mode: "number" }).notNull().default(0),
  currentLevel: text("current_level"),
  expectedSalaryMin: bigint("expected_salary_min_vnd", { mode: "number" }),
  expectedSalaryMax: bigint("expected_salary_max_vnd", { mode: "number" }),
  desiredTitles: text("desired_titles").array().notNull().default(sql`'{}'::text[]`),
  desiredProvinceIds: smallint("desired_province_ids").array().notNull().default(sql`'{}'::smallint[]`),
  desiredIndustryIds: integer("desired_industry_ids").array().notNull().default(sql`'{}'::integer[]`),
  jobSeekingStatus: text("job_seeking_status").notNull().default("open"),
  visibility: text("visibility").notNull().default("employers_only"),
  completeness: smallint("completeness").notNull().default(0),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  check("candidate_profiles_seeking_check", sql`${t.jobSeekingStatus} in ('actively_looking','open','not_looking')`),
  check("candidate_profiles_visibility_check", sql`${t.visibility} in ('public','employers_only','hidden')`),
  check("candidate_profiles_level_check", sql`${t.currentLevel} is null or ${t.currentLevel} in (${inList(JOB_LEVELS)})`),
  index("candidate_profiles_search").on(t.provinceId, t.currentLevel).where(sql`${t.visibility} <> 'hidden'`),
]);

export const candidateExperiencesTable = pgTable("candidate_experiences", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  profileId: bigint("profile_id", { mode: "number" }).notNull().references(() => candidateProfilesTable.id, { onDelete: "cascade" }),
  companyName: text("company_name").notNull(),
  title: text("title").notNull(),
  startDate: date("start_date", { mode: "string" }).notNull(),
  endDate: date("end_date", { mode: "string" }),
  description: text("description"),
}, (t) => [
  index("candidate_experiences_profile").on(t.profileId),
  check("candidate_experiences_dates_check", sql`${t.endDate} is null or ${t.endDate} >= ${t.startDate}`),
]);

export const candidateEducationsTable = pgTable("candidate_educations", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  profileId: bigint("profile_id", { mode: "number" }).notNull().references(() => candidateProfilesTable.id, { onDelete: "cascade" }),
  schoolId: integer("school_id").references(() => schoolsTable.id),
  schoolName: text("school_name").notNull(),
  major: text("major"),
  degree: text("degree"),
  gpa: numeric("gpa", { precision: 4, scale: 2, mode: "number" }),
  gpaScale: smallint("gpa_scale"),
  startYear: smallint("start_year"),
  endYear: smallint("end_year"),
  verifiedBySchool: boolean("verified_by_school").notNull().default(false),
  /** unverified → verified | rejected, decided by the school named in school_id (0007). */
  verificationStatus: text("verification_status").notNull().default("unverified"),
  verificationNote: text("verification_note"),
  verifiedAt: timestamp("verified_at", { withTimezone: true }),
  verifiedBy: bigint("verified_by", { mode: "number" }).references(() => usersTable.id),
}, (t) => [
  index("candidate_educations_profile").on(t.profileId),
  index("candidate_educations_school_status").on(t.schoolId, t.verificationStatus).where(sql`${t.schoolId} is not null`),
  check("candidate_educations_verification_status_check", sql`${t.verificationStatus} in ('unverified', 'verified', 'rejected')`),
  check("candidate_educations_gpa_scale_check", sql`${t.gpaScale} is null or ${t.gpaScale} in (4, 10)`),
]);

export const candidateSkillsTable = pgTable("candidate_skills", {
  profileId: bigint("profile_id", { mode: "number" }).notNull().references(() => candidateProfilesTable.id, { onDelete: "cascade" }),
  skillId: integer("skill_id").notNull().references(() => skillsTable.id),
  level: smallint("level"),
}, (t) => [
  primaryKey({ columns: [t.profileId, t.skillId] }),
  index("candidate_skills_skill").on(t.skillId),
]);

/** A CV the candidate already has, as PDF or DOCX (0039). Private: read only by its owner and by who received it with an application. */
export const resumeFilesTable = pgTable("resume_files", {
  id: uuid("id").primaryKey().defaultRandom(),
  profileId: bigint("profile_id", { mode: "number" }).notNull().references(() => candidateProfilesTable.id, { onDelete: "cascade" }),
  filename: text("filename").notNull(),
  contentType: text("content_type").notNull(),
  size: integer("size").notNull(),
  data: bytea("data").notNull(),
  createdAt: createdAt(),
}, (t) => [index("resume_files_profile").on(t.profileId, t.createdAt.desc())]);

export const resumesTable = pgTable("resumes", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  profileId: bigint("profile_id", { mode: "number" }).notNull().references(() => candidateProfilesTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  template: text("template").notNull().default("classic"),
  /** Snapshot of the CV content (builder output). */
  data: jsonb("data").$type<Record<string, unknown>>().notNull().default({}),
  /** Set for an uploaded file; `data` is then empty. */
  fileId: uuid("file_id").references(() => resumeFilesTable.id, { onDelete: "set null" }),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
}, (t) => [
  index("resumes_profile").on(t.profileId),
  uniqueIndex("resumes_one_default").on(t.profileId).where(sql`${t.isDefault}`),
]);

// ── Applications / ATS ─────────────────────────────────────────────────────
export const jobApplicationsTable = pgTable("job_applications", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  publicId: uuid("public_id").notNull().defaultRandom().unique(),
  jobPostingId: bigint("job_posting_id", { mode: "number" }).notNull().references(() => jobPostingsTable.id),
  profileId: bigint("profile_id", { mode: "number" }).notNull().references(() => candidateProfilesTable.id),
  resumeId: bigint("resume_id", { mode: "number" }).references(() => resumesTable.id, { onDelete: "set null" }),
  /** CV content frozen at apply time so later edits do not change what the employer saw. */
  resumeSnapshot: jsonb("resume_snapshot").$type<Record<string, unknown>>(),
  /** The uploaded CV sent with this application. Kept when the candidate removes the CV from their list. */
  resumeFileId: uuid("resume_file_id").references(() => resumeFilesTable.id, { onDelete: "set null" }),
  coverLetter: text("cover_letter"),
  stage: text("stage").notNull().default("new"),
  status: text("status").$type<(typeof APPLICATION_STATUSES)[number]>().notNull().default("applied"),
  /** When the current status was reached. Set it with `status` to record something that happened on an earlier day. */
  statusChangedAt: timestamp("status_changed_at", { withTimezone: true }),
  contactedAt: timestamp("contacted_at", { withTimezone: true }),
  /** Where the applicant came from (EVENT_SOURCES); `source` below names the exact Facebook link. */
  channel: text("channel").notNull().default("unknown"),
  rejectionReason: text("rejection_reason"),
  rating: smallint("rating"),
  employerViewedAt: timestamp("employer_viewed_at", { withTimezone: true }),
  legacyApplicationId: integer("legacy_application_id").unique(),
  /** Facebook link the applicant came from: "page" or "g<social_groups.id>". */
  source: text("source"),
  appliedAt: timestamp("applied_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: updatedAt(),
}, (t) => [
  uniqueIndex("job_applications_posting_profile").on(t.jobPostingId, t.profileId),
  index("job_applications_posting_stage").on(t.jobPostingId, t.stage, t.appliedAt.desc()),
  index("job_applications_applied").on(t.appliedAt),
  index("job_applications_profile").on(t.profileId, t.appliedAt.desc()),
  check("job_applications_stage_check", sql`${t.stage} in (${inList(APPLICATION_STAGES)})`),
  check("job_applications_rating_check", sql`${t.rating} is null or ${t.rating} between 1 and 5`),
]);

export const applicationEventsTable = pgTable("application_events", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  applicationId: bigint("application_id", { mode: "number" }).notNull().references(() => jobApplicationsTable.id, { onDelete: "cascade" }),
  actorUserId: bigint("actor_user_id", { mode: "number" }).references(() => usersTable.id),
  eventType: text("event_type").notNull(),
  fromStage: text("from_stage"),
  toStage: text("to_stage"),
  note: text("note"),
  /** Internal notes are never returned to the candidate. */
  isPrivate: boolean("is_private").notNull().default(false),
  createdAt: createdAt(),
}, (t) => [
  index("application_events_application").on(t.applicationId, t.createdAt),
  check("application_events_type_check", sql`${t.eventType} in ('applied','stage_changed','note','viewed','rated','withdrawn','interview_scheduled','status_changed','contacted','interview_changed','interview_answered')`),
]);

/** Conversation inside one application (ENG-12). `side` says who wrote; the other side marks it read. */
export const applicationMessagesTable = pgTable("application_messages", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  applicationId: bigint("application_id", { mode: "number" }).notNull().references(() => jobApplicationsTable.id, { onDelete: "cascade" }),
  senderUserId: bigint("sender_user_id", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  side: text("side").$type<"candidate" | "employer">().notNull(),
  body: text("body").notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [
  index("application_messages_application").on(t.applicationId, t.id),
  index("application_messages_unread").on(t.applicationId, t.side).where(sql`${t.readAt} is null`),
  check("application_messages_side_check", sql`${t.side} in ('candidate', 'employer')`),
]);

export const INTERVIEW_RESPONSES = ["confirmed", "reschedule", "declined"] as const;
export const interviewsTable = pgTable("interviews", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  applicationId: bigint("application_id", { mode: "number" }).notNull().references(() => jobApplicationsTable.id, { onDelete: "cascade" }),
  mode: text("mode").notNull(),
  scheduledStart: timestamp("scheduled_start", { withTimezone: true }).notNull(),
  scheduledEnd: timestamp("scheduled_end", { withTimezone: true }).notNull(),
  locationOrLink: text("location_or_link"),
  note: text("note"),
  status: text("status").notNull().default("scheduled"),
  candidateConfirmedAt: timestamp("candidate_confirmed_at", { withTimezone: true }),
  candidateResponse: text("candidate_response").$type<(typeof INTERVIEW_RESPONSES)[number]>(),
  candidateNote: text("candidate_note"),
  candidateRespondedAt: timestamp("candidate_responded_at", { withTimezone: true }),
  cancelReason: text("cancel_reason"),
  createdAt: createdAt(),
}, (t) => [
  index("interviews_application").on(t.applicationId),
  check("interviews_candidate_response_check", sql`${t.candidateResponse} is null or ${t.candidateResponse} in (${inList(INTERVIEW_RESPONSES)})`),
  check("interviews_mode_check", sql`${t.mode} in ('onsite','video','phone')`),
  check("interviews_status_check", sql`${t.status} in ('scheduled','completed','cancelled','no_show')`),
  check("interviews_time_check", sql`${t.scheduledEnd} > ${t.scheduledStart}`),
]);

// ── Engagement ─────────────────────────────────────────────────────────────
export const savedJobsTable = pgTable("saved_jobs", {
  userId: bigint("user_id", { mode: "number" }).notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  jobPostingId: bigint("job_posting_id", { mode: "number" }).notNull().references(() => jobPostingsTable.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.jobPostingId] })]);

export type JobAlertCriteria = {
  q?: string;
  kind?: (typeof JOB_KINDS)[number];
  provinceId?: number;
  industryId?: number;
  level?: (typeof JOB_LEVELS)[number];
  workMode?: (typeof WORK_MODES)[number];
  salaryMin?: number;
};

export const jobAlertsTable = pgTable("job_alerts", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: bigint("user_id", { mode: "number" }).notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  criteria: jsonb("criteria").$type<JobAlertCriteria>().notNull(),
  frequency: text("frequency").notNull().default("daily"),
  active: boolean("active").notNull().default(true),
  lastSentAt: timestamp("last_sent_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [
  index("job_alerts_user").on(t.userId),
  index("job_alerts_due").on(t.frequency, t.lastSentAt).where(sql`${t.active}`),
  check("job_alerts_frequency_check", sql`${t.frequency} in ('instant','daily','weekly')`),
]);

export const notificationsTable = pgTable("notifications", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: bigint("user_id", { mode: "number" }).notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  type: text("type").notNull(),
  title: text("title").notNull(),
  body: text("body"),
  link: text("link"),
  readAt: timestamp("read_at", { withTimezone: true }),
  /** When it was also sent by e-mail (0039); only the important kinds are. */
  emailedAt: timestamp("emailed_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [index("notifications_user").on(t.userId, t.createdAt.desc())]);

export const companyFollowersTable = pgTable("company_followers", {
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  userId: bigint("user_id", { mode: "number" }).notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.companyId, t.userId] }), index("company_followers_user").on(t.userId)]);

export const companyReviewsTable = pgTable("company_reviews", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  companyId: integer("company_id").notNull().references(() => companiesTable.id, { onDelete: "cascade" }),
  userId: bigint("user_id", { mode: "number" }).notNull().references(() => usersTable.id),
  employmentStatus: text("employment_status").notNull(),
  jobTitle: text("job_title"),
  ratingOverall: smallint("rating_overall").notNull(),
  ratingSalary: smallint("rating_salary"),
  ratingCulture: smallint("rating_culture"),
  ratingManagement: smallint("rating_management"),
  pros: text("pros").notNull(),
  cons: text("cons").notNull(),
  recommend: boolean("recommend"),
  moderationStatus: text("moderation_status").notNull().default("pending"),
  createdAt: createdAt(),
}, (t) => [
  uniqueIndex("company_reviews_company_user").on(t.companyId, t.userId),
  index("company_reviews_public").on(t.companyId, t.createdAt.desc()).where(sql`${t.moderationStatus} = 'approved'`),
  check("company_reviews_rating_check", sql`${t.ratingOverall} between 1 and 5`),
  check("company_reviews_status_check", sql`${t.moderationStatus} in ('pending','approved','rejected')`),
  check("company_reviews_employment_check", sql`${t.employmentStatus} in ('current','former','intern','interviewed')`),
]);

export const salaryReportsTable = pgTable("salary_reports", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  userId: bigint("user_id", { mode: "number" }).notNull().references(() => usersTable.id),
  companyId: integer("company_id").references(() => companiesTable.id),
  jobTitle: text("job_title").notNull(),
  level: text("level").notNull(),
  provinceId: smallint("province_id").references(() => provincesTable.id),
  yearsExperience: smallint("years_experience"),
  monthlyGross: bigint("monthly_gross_vnd", { mode: "number" }).notNull(),
  moderationStatus: text("moderation_status").notNull().default("pending"),
  createdAt: createdAt(),
}, (t) => [
  index("salary_reports_lookup").on(t.level, t.provinceId).where(sql`${t.moderationStatus} = 'approved'`),
  check("salary_reports_level_check", sql`${t.level} in (${inList(JOB_LEVELS)})`),
  check("salary_reports_amount_check", sql`${t.monthlyGross} between 1000000 and 2000000000`),
  check("salary_reports_status_check", sql`${t.moderationStatus} in ('pending','approved','rejected')`),
]);

export const profileViewsTable = pgTable("profile_views", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  profileId: bigint("profile_id", { mode: "number" }).notNull().references(() => candidateProfilesTable.id, { onDelete: "cascade" }),
  viewerCompanyId: integer("viewer_company_id").references(() => companiesTable.id, { onDelete: "set null" }),
  viewedAt: timestamp("viewed_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("profile_views_profile").on(t.profileId, t.viewedAt.desc())]);

export type User = typeof usersTable.$inferSelect;
export type CompanyMembership = typeof companyMembershipsTable.$inferSelect;
export type JobPosting = typeof jobPostingsTable.$inferSelect;
export type CandidateProfile = typeof candidateProfilesTable.$inferSelect;
export type JobApplication = typeof jobApplicationsTable.$inferSelect;
export type Resume = typeof resumesTable.$inferSelect;

export const REPORT_REASONS = ["fee", "fake", "wrong_info", "closed", "discrimination", "other"] as const;
/** A signed-in person tells the platform a posting looks wrong (CAT-12). */
export const postingReportsTable = pgTable("posting_reports", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  jobPostingId: bigint("job_posting_id", { mode: "number" }).notNull().references(() => jobPostingsTable.id, { onDelete: "cascade" }),
  reporterUserId: bigint("reporter_user_id", { mode: "number" }).notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  reason: text("reason").$type<(typeof REPORT_REASONS)[number]>().notNull(),
  detail: text("detail"),
  status: text("status").$type<"open" | "dismissed" | "taken_down">().notNull().default("open"),
  resolutionNote: text("resolution_note"),
  resolvedBy: bigint("resolved_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  resolvedAt: timestamp("resolved_at", { withTimezone: true }),
  createdAt: createdAt(),
}, (t) => [
  uniqueIndex("posting_reports_one_open").on(t.jobPostingId, t.reporterUserId).where(sql`${t.status} = 'open'`),
  index("posting_reports_queue").on(t.status, t.createdAt),
  check("posting_reports_reason_check", sql`${t.reason} in (${inList(REPORT_REASONS)})`),
]);
