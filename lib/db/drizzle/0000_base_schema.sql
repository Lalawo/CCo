-- Base schema for an EMPTY database only (everything except the recruitment v2 tables, which
-- 0003 creates). Generated from lib/db/src/schema with `drizzle-kit generate`; foreign keys were
-- moved after the indexes because one foreign key needs a unique index to exist first (that ordering
-- is why `drizzle-kit push` fails on an empty database).
-- Never run this file against a database that already has tables. Apply 0001 to 0006 after it.
CREATE TYPE "public"."school_import_row_status" AS ENUM('valid', 'error');

CREATE TYPE "public"."school_import_status" AS ENUM('preview', 'staged', 'committed', 'failed');

CREATE TABLE "companies" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"tax_code" text,
	"industry" text NOT NULL,
	"sub_industry" text,
	"province" text NOT NULL,
	"address" text,
	"website" text,
	"logo" text,
	"cover_image" text,
	"description" text NOT NULL,
	"size" text NOT NULL,
	"established_year" text,
	"contact_name" text,
	"contact_phone" text,
	"contact_email" text,
	"status" text DEFAULT 'active' NOT NULL,
	"review_decision" text,
	"review_note" text,
	"reviewed_at" timestamp with time zone,
	"reviewed_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "companies_tax_code_unique" UNIQUE("tax_code")
);

CREATE TABLE "schools" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"code" text,
	"region" text,
	"tax_code" text,
	"province" text NOT NULL,
	"address" text,
	"website" text,
	"logo" text,
	"description" text NOT NULL,
	"type" text NOT NULL,
	"ownership" text,
	"established_year" text,
	"student_count" integer,
	"student_count_note" text,
	"contact_name" text,
	"contact_phone" text,
	"faculties" text,
	"business_partnerships" text,
	"verification_source" text,
	"verification_date" text,
	"verification_level" text,
	"profile_verification_status" text DEFAULT 'unverified' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "schools_code_unique" UNIQUE("code")
);

CREATE TABLE "candidates" (
	"id" serial PRIMARY KEY NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"avatar" text,
	"major" text NOT NULL,
	"school_id" integer,
	"gpa" text,
	"experience_years" integer DEFAULT 0 NOT NULL,
	"current_title" text,
	"salary_expectation" integer,
	"skills" text DEFAULT '' NOT NULL,
	"bio" text,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "candidates_email_unique" UNIQUE("email")
);

CREATE TABLE "jobs" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"company_id" integer,
	"school_id" integer,
	"location" text NOT NULL,
	"province" text DEFAULT '' NOT NULL,
	"industry" text DEFAULT '' NOT NULL,
	"job_type" text DEFAULT 'full-time' NOT NULL,
	"salary_min" integer,
	"salary_max" integer,
	"description" text NOT NULL,
	"requirements" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "internships" (
	"id" serial PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"company_id" integer NOT NULL,
	"school_id" integer,
	"location" text NOT NULL,
	"province" text DEFAULT '' NOT NULL,
	"industry" text DEFAULT '' NOT NULL,
	"duration" text NOT NULL,
	"stipend" integer,
	"description" text NOT NULL,
	"requirements" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "applications" (
	"id" serial PRIMARY KEY NOT NULL,
	"candidate_id" integer NOT NULL,
	"job_id" integer NOT NULL,
	"type" text DEFAULT 'job' NOT NULL,
	"status" text DEFAULT 'applied' NOT NULL,
	"note" text,
	"applied_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "career_fairs" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"location" text NOT NULL,
	"cover_image" text,
	"company_count" integer DEFAULT 0 NOT NULL,
	"attendee_count" integer DEFAULT 0 NOT NULL,
	"status" text DEFAULT 'upcoming' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "faculties" (
	"id" serial PRIMARY KEY NOT NULL,
	"school_id" integer NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "students" (
	"id" serial PRIMARY KEY NOT NULL,
	"school_id" integer NOT NULL,
	"faculty_id" integer,
	"student_code" text NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"major" text NOT NULL,
	"gpa" text,
	"graduation_year" integer,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "students_email_unique" UNIQUE("email")
);

CREATE TABLE "company_users" (
	"id" serial PRIMARY KEY NOT NULL,
	"company_id" integer NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"position" text NOT NULL,
	"role" text DEFAULT 'member' NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "admission_seasons" (
	"id" serial PRIMARY KEY NOT NULL,
	"school_id" integer NOT NULL,
	"name" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"quota" integer DEFAULT 0 NOT NULL,
	"applied" integer DEFAULT 0 NOT NULL,
	"passed_1" integer DEFAULT 0 NOT NULL,
	"passed_2" integer DEFAULT 0 NOT NULL,
	"enrolled" integer DEFAULT 0 NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"methods" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"timeline" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "admission_inquiries" (
	"id" serial PRIMARY KEY NOT NULL,
	"school_id" integer NOT NULL,
	"season_id" integer NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"interest" text,
	"note" text,
	"status" text DEFAULT 'new' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "site_feature_flags" (
	"key" text PRIMARY KEY NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "simulated_test_accounts" (
	"id" serial PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"full_name" text NOT NULL,
	"role" text NOT NULL,
	"profile_type" text NOT NULL,
	"profile_id" integer NOT NULL,
	"school_id" integer,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "simulated_test_accounts_email_unique" UNIQUE("email")
);

CREATE TABLE "job_crawler_items" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_key" text NOT NULL,
	"external_id" text NOT NULL,
	"source_url" text NOT NULL,
	"content_hash" text NOT NULL,
	"job_id" integer NOT NULL,
	"imported_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "job_crawler_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"source_key" text NOT NULL,
	"status" text DEFAULT 'running' NOT NULL,
	"dataset_jobs" integer DEFAULT 0 NOT NULL,
	"dataset_companies" integer DEFAULT 0 NOT NULL,
	"batch_limit" integer DEFAULT 0 NOT NULL,
	"delay_ms" integer DEFAULT 0 NOT NULL,
	"scanned" integer DEFAULT 0 NOT NULL,
	"imported" integer DEFAULT 0 NOT NULL,
	"duplicates" integer DEFAULT 0 NOT NULL,
	"failed" integer DEFAULT 0 NOT NULL,
	"error" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);

CREATE TABLE "job_crawler_sources" (
	"id" serial PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"base_url" text NOT NULL,
	"listing_url" text NOT NULL,
	"enabled" boolean DEFAULT false NOT NULL,
	"policy_status" text DEFAULT 'allowed' NOT NULL,
	"policy_note" text DEFAULT '' NOT NULL,
	"max_jobs" integer DEFAULT 10000 NOT NULL,
	"approval_mode" text DEFAULT 'manual' NOT NULL,
	"last_run_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "job_crawler_sources_key_unique" UNIQUE("key")
);

CREATE TABLE "job_industries" (
	"id" serial PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"slug" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "school_data_connections" (
	"id" serial PRIMARY KEY NOT NULL,
	"school_id" integer NOT NULL,
	"name" text NOT NULL,
	"method" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"endpoint" text,
	"host" text,
	"port" integer,
	"path" text,
	"schedule" text DEFAULT 'manual' NOT NULL,
	"sync_groups" text[] DEFAULT '{}' NOT NULL,
	"field_mapping" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"enabled" boolean DEFAULT true NOT NULL,
	"last_sync_at" timestamp with time zone,
	"last_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "school_data_sync_runs" (
	"id" serial PRIMARY KEY NOT NULL,
	"connection_id" integer NOT NULL,
	"group" text NOT NULL,
	"source" text DEFAULT 'manual' NOT NULL,
	"status" text DEFAULT 'completed' NOT NULL,
	"received" integer DEFAULT 0 NOT NULL,
	"created" integer DEFAULT 0 NOT NULL,
	"updated" integer DEFAULT 0 NOT NULL,
	"rejected" integer DEFAULT 0 NOT NULL,
	"error_summary" text,
	"started_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);

CREATE TABLE "admission_cohorts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"cohort_code" text NOT NULL,
	"admission_year" integer NOT NULL,
	"program_id" uuid NOT NULL,
	"name" text NOT NULL
);

CREATE TABLE "classes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"cohort_id" uuid NOT NULL,
	"class_code" text NOT NULL,
	"class_name" text NOT NULL,
	"advisor_id" uuid,
	"status" text DEFAULT 'active' NOT NULL
);

CREATE TABLE "programs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"unit_id" uuid,
	"campus_id" uuid,
	"parent_program_id" uuid,
	"hierarchy_level" integer DEFAULT 4 NOT NULL,
	"program_code" text NOT NULL,
	"program_name" text NOT NULL,
	"catalog_code" text,
	"program_version" text DEFAULT '1' NOT NULL,
	"degree_level" text NOT NULL,
	"training_type" text,
	"field_code" text,
	"field_name" text,
	"status" text DEFAULT 'active' NOT NULL,
	"effective_from" date,
	"effective_to" date,
	"source_url" text,
	"source_title" text,
	"source_date" date,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"verified_at" timestamp with time zone
);

CREATE TABLE "school_advisors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"advisor_code" text NOT NULL,
	"full_name" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL
);

CREATE TABLE "school_units" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"unit_code" text NOT NULL,
	"unit_name" text NOT NULL,
	"unit_type" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"source_reference" text,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"verified_at" timestamp with time zone,
	"effective_from" date,
	"effective_to" date
);

CREATE TABLE "student_placements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"student_id" integer NOT NULL,
	"program_id" uuid NOT NULL,
	"cohort_id" uuid,
	"class_id" uuid,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "school_campuses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"name" text NOT NULL,
	"code" text,
	"address" text,
	"province" text,
	"phone" text,
	"website" text,
	"source_reference" text,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "school_contacts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"contact_type" text NOT NULL,
	"name" text NOT NULL,
	"title" text,
	"email" text,
	"phone" text,
	"source_reference" text,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"verified_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "school_evidence_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"entity_type" text NOT NULL,
	"entity_id" text,
	"file_name" text NOT NULL,
	"object_path" text NOT NULL,
	"content_type" text NOT NULL,
	"size_bytes" integer NOT NULL,
	"uploaded_by_user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "school_evidence_documents_object_path_key" UNIQUE("object_path"),
	CONSTRAINT "school_evidence_documents_entity_type_check" CHECK ("school_evidence_documents"."entity_type" in ('school_profile', 'school_campus', 'school_unit', 'school_contact')),
	CONSTRAINT "school_evidence_documents_content_type_check" CHECK ("school_evidence_documents"."content_type" in ('application/pdf', 'image/jpeg', 'image/png')),
	CONSTRAINT "school_evidence_documents_size_bytes_check" CHECK ("school_evidence_documents"."size_bytes" between 1 and 20971520)
);

CREATE TABLE "admission_applications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"candidate_id" uuid NOT NULL,
	"admission_cycle_id" uuid NOT NULL,
	"application_code" text NOT NULL,
	"submitted_at" timestamp with time zone,
	"status" text DEFAULT 'draft' NOT NULL,
	CONSTRAINT "admission_applications_application_code_unique" UNIQUE("application_code")
);

CREATE TABLE "admission_candidates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"candidate_code" text NOT NULL,
	"national_id_hash" text,
	"full_name" text NOT NULL,
	"date_of_birth" date,
	"gender" text,
	"phone" text,
	"email" text,
	"high_school" text,
	"graduation_year" integer,
	"status" text DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admission_candidates_candidate_code_unique" UNIQUE("candidate_code"),
	CONSTRAINT "admission_candidates_national_id_hash_unique" UNIQUE("national_id_hash")
);

CREATE TABLE "admission_cycles" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"admission_year" integer NOT NULL,
	"cycle_name" text NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"source" text,
	"source_url" text,
	"source_date" date,
	"verified_at" timestamp with time zone,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"published_at" timestamp with time zone
);

CREATE TABLE "admission_methods" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"admission_cycle_id" uuid NOT NULL,
	"method_code" text NOT NULL,
	"method_name" text NOT NULL,
	"description" text,
	"source" text,
	"source_url" text,
	"source_date" date,
	"verified_at" timestamp with time zone,
	"verification_status" text DEFAULT 'unverified' NOT NULL
);

CREATE TABLE "admission_quotas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"admission_cycle_id" uuid NOT NULL,
	"program_id" uuid NOT NULL,
	"method_id" uuid NOT NULL,
	"quota" integer,
	"minimum_score" numeric(8, 3),
	"threshold_type" text,
	"combination_code" text,
	"publication_scope" text,
	"tuition_amount" numeric(14, 2),
	"tuition_period" text,
	"scholarship_details" text,
	"source" text,
	"source_url" text,
	"source_title" text,
	"source_date" date,
	"source_excerpt" text,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"verified_at" timestamp with time zone,
	"review_status" text DEFAULT 'pending' NOT NULL
);

CREATE TABLE "admission_results" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_choice_id" uuid NOT NULL,
	"result" text NOT NULL,
	"admission_score" numeric(8, 3),
	"rank" integer,
	"decision_at" timestamp with time zone,
	"source" text
);

CREATE TABLE "application_choices" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"application_id" uuid NOT NULL,
	"preference_no" integer NOT NULL,
	"program_id" uuid NOT NULL,
	"method_id" uuid NOT NULL,
	"combination_code" text,
	"score" numeric(8, 3),
	"status" text DEFAULT 'submitted' NOT NULL
);

CREATE TABLE "enrollments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"admission_result_id" uuid NOT NULL,
	"student_id" integer,
	"enrollment_code" text NOT NULL,
	"enrolled_at" timestamp with time zone,
	"enrollment_status" text DEFAULT 'pending' NOT NULL,
	"program_id" uuid NOT NULL,
	"cohort_id" uuid,
	CONSTRAINT "enrollments_admission_result_id_unique" UNIQUE("admission_result_id"),
	CONSTRAINT "enrollments_student_id_unique" UNIQUE("student_id"),
	CONSTRAINT "enrollments_enrollment_code_unique" UNIQUE("enrollment_code")
);

CREATE TABLE "course_registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" integer NOT NULL,
	"course_id" uuid NOT NULL,
	"semester" text NOT NULL,
	"academic_year" integer NOT NULL,
	"attempt_no" integer DEFAULT 1 NOT NULL,
	"status" text DEFAULT 'registered' NOT NULL
);

CREATE TABLE "courses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"course_code" text NOT NULL,
	"course_name" text NOT NULL,
	"credits" integer NOT NULL,
	"unit_id" uuid,
	"status" text DEFAULT 'active' NOT NULL
);

CREATE TABLE "grades" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"course_registration_id" uuid NOT NULL,
	"attendance_score" numeric(5, 2),
	"midterm_score" numeric(5, 2),
	"final_score" numeric(5, 2),
	"total_score" numeric(5, 2),
	"letter_grade" text,
	"passed" text,
	"graded_at" timestamp with time zone,
	CONSTRAINT "grades_course_registration_id_unique" UNIQUE("course_registration_id")
);

CREATE TABLE "student_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" integer NOT NULL,
	"old_status" text,
	"new_status" text NOT NULL,
	"effective_at" timestamp with time zone NOT NULL,
	"reason" text,
	"created_by" text
);

CREATE TABLE "tuition" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"student_id" integer NOT NULL,
	"academic_year" integer NOT NULL,
	"semester" text NOT NULL,
	"amount" numeric(14, 2) NOT NULL,
	"paid_amount" numeric(14, 2) DEFAULT '0' NOT NULL,
	"status" text DEFAULT 'unpaid' NOT NULL,
	"due_date" date,
	"paid_at" timestamp with time zone
);

CREATE TABLE "audit_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer,
	"actor_user_id" text,
	"entity_type" text NOT NULL,
	"entity_id" text NOT NULL,
	"action" text NOT NULL,
	"before_json" jsonb,
	"after_json" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "school_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE "school_import_rows" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"import_id" uuid NOT NULL,
	"entity" text NOT NULL,
	"row_number" integer NOT NULL,
	"status" "school_import_row_status" NOT NULL,
	"payload" jsonb NOT NULL,
	"errors" jsonb DEFAULT '[]'::jsonb NOT NULL
);

CREATE TABLE "school_imports" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"source_filename" text NOT NULL,
	"source_label" text NOT NULL,
	"status" "school_import_status" DEFAULT 'preview' NOT NULL,
	"errors" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"committed_at" timestamp with time zone
);

CREATE TABLE "admission_score_source_hosts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"hostname" text NOT NULL,
	"status" text DEFAULT 'active' NOT NULL,
	"evidence_url" text,
	"evidence_title" text,
	"evidence_excerpt" text,
	"verified_at" timestamp with time zone,
	"verified_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admission_score_source_hosts_status_check" CHECK ("admission_score_source_hosts"."status" in ('pending', 'active', 'disabled')),
	CONSTRAINT "admission_score_source_hosts_evidence_check" CHECK (("admission_score_source_hosts"."evidence_url" is null and "admission_score_source_hosts"."evidence_title" is null and "admission_score_source_hosts"."evidence_excerpt" is null)
      or ("admission_score_source_hosts"."evidence_url" is not null and btrim("admission_score_source_hosts"."evidence_url") <> ''
        and lower(left("admission_score_source_hosts"."evidence_url", 8)) = 'https://'
        and "admission_score_source_hosts"."evidence_title" is not null and btrim("admission_score_source_hosts"."evidence_title") <> ''
        and "admission_score_source_hosts"."evidence_excerpt" is not null and btrim("admission_score_source_hosts"."evidence_excerpt") <> '')),
	CONSTRAINT "admission_score_source_hosts_hostname_check" CHECK (char_length("admission_score_source_hosts"."hostname") between 4 and 253
      and "admission_score_source_hosts"."hostname" ~ '^[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?([.][A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$'
        and ("admission_score_source_hosts"."hostname" ~ '[.][A-Za-z]{2,63}$' or "admission_score_source_hosts"."hostname" ~ '[.]xn--[A-Za-z0-9-]{2,59}$')
      and "admission_score_source_hosts"."hostname" !~ '^[0-9]{1,3}([.][0-9]{1,3}){3}$'
      and "admission_score_source_hosts"."hostname" = lower("admission_score_source_hosts"."hostname")
      and lower("admission_score_source_hosts"."hostname") not like '%.local'
      and lower("admission_score_source_hosts"."hostname") not like '%.internal'
      and lower("admission_score_source_hosts"."hostname") not like '%.localhost'
      and lower("admission_score_source_hosts"."hostname") not like '%.lan'
      and lower("admission_score_source_hosts"."hostname") not like '%.home'
      and lower("admission_score_source_hosts"."hostname") not like '%.test'
      and lower("admission_score_source_hosts"."hostname") not like '%.invalid'
      and lower("admission_score_source_hosts"."hostname") not like '%.example'
      and lower("admission_score_source_hosts"."hostname") not like '%.onion')
);

CREATE TABLE "admission_scores" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"school_id" integer NOT NULL,
	"program_id" uuid NOT NULL,
	"admission_cycle_id" uuid,
	"admission_year" integer NOT NULL,
	"publication_scope" text,
	"score_type" text NOT NULL,
	"method_code" text NOT NULL,
	"method_label" text NOT NULL,
	"combination_code" text,
	"scale_maximum" numeric(8, 3) NOT NULL,
	"scoring_basis" text NOT NULL,
	"score" numeric(8, 3),
	"status" text DEFAULT 'UNVERIFIED' NOT NULL,
	"source_url" text,
	"source_title" text,
	"source_date" date,
	"source_excerpt" text,
	"source_host_id" uuid,
	"verified_at" timestamp with time zone,
	"verified_by" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"permission_to_publish" boolean DEFAULT false NOT NULL,
	"notes" text,
	"revision" uuid DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admission_scores_year_check" CHECK ("admission_scores"."admission_year" between 1900 and 2200),
	CONSTRAINT "admission_scores_type_check" CHECK ("admission_scores"."score_type" in ('FLOOR', 'CUTOFF')),
	CONSTRAINT "admission_scores_status_check" CHECK ("admission_scores"."status" in ('UNVERIFIED', 'NOT_PUBLISHED', 'PUBLISHED', 'RETRACTED')),
	CONSTRAINT "admission_scores_scale_check" CHECK ("admission_scores"."scale_maximum" > 0),
	CONSTRAINT "admission_scores_score_range_check" CHECK ("admission_scores"."score" is null or ("admission_scores"."score" >= 0 and "admission_scores"."score" <= "admission_scores"."scale_maximum")),
	CONSTRAINT "admission_scores_source_host_pair_check" CHECK (("admission_scores"."source_url" is null) = ("admission_scores"."source_host_id" is null))
);

CREATE TABLE "discovery_content_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"record_id" uuid NOT NULL,
	"version" integer NOT NULL,
	"action" text NOT NULL,
	"changed_by" text NOT NULL,
	"changed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"snapshot" jsonb NOT NULL,
	CONSTRAINT "discovery_content_history_action_check" CHECK ("discovery_content_history"."action" in (
    'created', 'edited', 'published', 'retracted', 'reviewed', 'deleted',
    'school_submitted', 'school_edited', 'school_deleted', 'auto_reviewed'
  )),
	CONSTRAINT "discovery_content_history_version_check" CHECK ("discovery_content_history"."version" > 0),
	CONSTRAINT "discovery_content_history_snapshot_object_check" CHECK (jsonb_typeof("discovery_content_history"."snapshot") = 'object')
);

CREATE TABLE "discovery_content_records" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"summary" text DEFAULT '' NOT NULL,
	"body" text DEFAULT '' NOT NULL,
	"status" text DEFAULT 'draft' NOT NULL,
	"school_id" integer,
	"year" integer,
	"source_url" text DEFAULT '' NOT NULL,
	"tags" text[] DEFAULT ARRAY[]::text[] NOT NULL,
	"metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"version" integer DEFAULT 1 NOT NULL,
	"review_status" text DEFAULT 'pending' NOT NULL,
	"verification_status" text DEFAULT 'unverified' NOT NULL,
	"source_date" date,
	"source_level" text,
	"evidence" text,
	"review_notes" text,
	"reviewed_at" timestamp with time zone,
	"submission_origin" text DEFAULT 'platform' NOT NULL,
	"submitter_user_id" text,
	"submitted_at" timestamp with time zone,
	"submitted_source_date" date,
	"review_method" text,
	"auto_review_report" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "discovery_content_kind_check" CHECK ("discovery_content_records"."kind" in (
    'major', 'program', 'method', 'combination', 'quota', 'calendar', 'scholarship',
    'conversion', 'news', 'self-discovery', 'industry-guide', 'major-guide',
    'career-path', 'explore-guide'
  )),
	CONSTRAINT "discovery_content_status_check" CHECK ("discovery_content_records"."status" in ('draft', 'published')),
	CONSTRAINT "discovery_content_review_status_check" CHECK ("discovery_content_records"."review_status" in ('pending', 'approved', 'rejected')),
	CONSTRAINT "discovery_content_verification_status_check" CHECK ("discovery_content_records"."verification_status" in ('unverified', 'verified')),
	CONSTRAINT "discovery_content_source_level_check" CHECK ("discovery_content_records"."source_level" is null or "discovery_content_records"."source_level" in ('school', 'ministry', 'official_document')),
	CONSTRAINT "discovery_content_version_check" CHECK ("discovery_content_records"."version" > 0),
	CONSTRAINT "discovery_content_year_check" CHECK ("discovery_content_records"."year" is null or "discovery_content_records"."year" between 2000 and 2100),
	CONSTRAINT "discovery_content_metadata_object_check" CHECK (jsonb_typeof("discovery_content_records"."metadata") = 'object'),
	CONSTRAINT "discovery_content_reviewed_fields_check" CHECK (("discovery_content_records"."review_status" = 'pending') = ("discovery_content_records"."reviewed_at" is null)),
	CONSTRAINT "discovery_content_submission_origin_check" CHECK ("discovery_content_records"."submission_origin" in ('platform', 'school')),
	CONSTRAINT "discovery_content_submission_provenance_check" CHECK ("discovery_content_records"."submission_origin" = 'platform' or (
    "discovery_content_records"."kind" = 'news' and "discovery_content_records"."school_id" is not null and "discovery_content_records"."submitter_user_id" is not null
    and "discovery_content_records"."submitted_at" is not null
  )),
	CONSTRAINT "discovery_content_review_method_check" CHECK ("discovery_content_records"."review_method" is null or "discovery_content_records"."review_method" in ('manual', 'automatic')),
	CONSTRAINT "discovery_content_auto_review_report_check" CHECK ("discovery_content_records"."auto_review_report" is null or (
    jsonb_typeof("discovery_content_records"."auto_review_report") = 'object'
    and "discovery_content_records"."auto_review_report" ? 'outcome'
    and "discovery_content_records"."auto_review_report" ? 'reasonCodes'
    and "discovery_content_records"."auto_review_report" ? 'message'
    and "discovery_content_records"."auto_review_report" ? 'checkedAt'
  )),
	CONSTRAINT "discovery_content_verified_proof_check" CHECK ("discovery_content_records"."verification_status" <> 'verified' or (
    "discovery_content_records"."review_status" = 'approved' and "discovery_content_records"."source_url" <> '' and "discovery_content_records"."source_date" is not null
    and "discovery_content_records"."source_level" is not null and "discovery_content_records"."evidence" is not null and "discovery_content_records"."evidence" <> ''
  )),
	CONSTRAINT "discovery_content_published_check" CHECK ("discovery_content_records"."status" <> 'published' or "discovery_content_records"."review_status" = 'approved'),
	CONSTRAINT "discovery_content_admission_publication_proof_check" CHECK ("discovery_content_records"."kind" not in (
    'major', 'program', 'method', 'combination', 'quota', 'calendar', 'scholarship', 'conversion', 'news'
  ) or "discovery_content_records"."status" <> 'published' or "discovery_content_records"."verification_status" = 'verified')
);

CREATE TABLE "website_configuration" (
	"id" text PRIMARY KEY NOT NULL,
	"revision" integer DEFAULT 0 NOT NULL,
	"published_revision" integer DEFAULT 0 NOT NULL,
	"draft" jsonb NOT NULL,
	"published" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone
);

CREATE UNIQUE INDEX "admission_seasons_one_active_per_school" ON "admission_seasons" USING btree ("school_id") WHERE "admission_seasons"."status" = 'active';

CREATE UNIQUE INDEX "job_crawler_source_external_idx" ON "job_crawler_items" USING btree ("source_key","external_id");

CREATE UNIQUE INDEX "job_industries_slug_unique" ON "job_industries" USING btree ("slug");

CREATE UNIQUE INDEX "job_industries_label_unique" ON "job_industries" USING btree ("label");

CREATE UNIQUE INDEX "admission_cohorts_school_code" ON "admission_cohorts" USING btree ("school_id","cohort_code");

CREATE UNIQUE INDEX "classes_school_code" ON "classes" USING btree ("school_id","class_code");

CREATE UNIQUE INDEX "programs_school_code_version" ON "programs" USING btree ("school_id","program_code","program_version");

CREATE UNIQUE INDEX "school_advisors_school_code" ON "school_advisors" USING btree ("school_id","advisor_code");

CREATE UNIQUE INDEX "school_units_school_code" ON "school_units" USING btree ("school_id","unit_code");

CREATE UNIQUE INDEX "student_placements_student" ON "student_placements" USING btree ("student_id");

CREATE INDEX "school_evidence_documents_tenant_entity" ON "school_evidence_documents" USING btree ("school_id","entity_type","entity_id");

CREATE UNIQUE INDEX "admission_cycles_school_year_name" ON "admission_cycles" USING btree ("school_id","admission_year","cycle_name");

CREATE UNIQUE INDEX "admission_methods_cycle_code" ON "admission_methods" USING btree ("admission_cycle_id","method_code");

CREATE UNIQUE INDEX "admission_quotas_cycle_program_method_combination" ON "admission_quotas" USING btree ("admission_cycle_id","program_id","method_id","combination_code");

CREATE UNIQUE INDEX "admission_results_choice" ON "admission_results" USING btree ("application_choice_id");

CREATE UNIQUE INDEX "application_choices_preference" ON "application_choices" USING btree ("application_id","preference_no");

CREATE UNIQUE INDEX "course_registrations_attempt" ON "course_registrations" USING btree ("student_id","course_id","academic_year","semester","attempt_no");

CREATE UNIQUE INDEX "courses_school_code" ON "courses" USING btree ("school_id","course_code");

CREATE UNIQUE INDEX "tuition_student_period" ON "tuition" USING btree ("student_id","academic_year","semester");

CREATE UNIQUE INDEX "school_memberships_user_school_role" ON "school_memberships" USING btree ("user_id","school_id","role");

CREATE UNIQUE INDEX "admission_score_source_hosts_school_hostname" ON "admission_score_source_hosts" USING btree ("school_id","hostname");

CREATE UNIQUE INDEX "admission_score_source_hosts_id_school_id_unique" ON "admission_score_source_hosts" USING btree ("id","school_id");

CREATE INDEX "admission_scores_public_filters" ON "admission_scores" USING btree ("school_id","admission_year","score_type","status");

CREATE INDEX "admission_scores_program_filters" ON "admission_scores" USING btree ("program_id","admission_year","method_code");

CREATE INDEX "admission_scores_cycle_filters" ON "admission_scores" USING btree ("admission_cycle_id","score_type","status");

CREATE INDEX "discovery_content_history_record_version_idx" ON "discovery_content_history" USING btree ("record_id","version");

CREATE INDEX "discovery_content_public_idx" ON "discovery_content_records" USING btree ("status","review_status","kind","updated_at");

CREATE INDEX "discovery_content_school_idx" ON "discovery_content_records" USING btree ("school_id","year");

CREATE INDEX "discovery_content_school_submission_idx" ON "discovery_content_records" USING btree ("school_id","submission_origin","updated_at");

ALTER TABLE "faculties" ADD CONSTRAINT "faculties_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "students" ADD CONSTRAINT "students_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "students" ADD CONSTRAINT "students_faculty_id_faculties_id_fk" FOREIGN KEY ("faculty_id") REFERENCES "public"."faculties"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "company_users" ADD CONSTRAINT "company_users_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "school_data_connections" ADD CONSTRAINT "school_data_connections_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "school_data_sync_runs" ADD CONSTRAINT "school_data_sync_runs_connection_id_school_data_connections_id_fk" FOREIGN KEY ("connection_id") REFERENCES "public"."school_data_connections"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_cohorts" ADD CONSTRAINT "admission_cohorts_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_cohorts" ADD CONSTRAINT "admission_cohorts_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "classes" ADD CONSTRAINT "classes_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "classes" ADD CONSTRAINT "classes_cohort_id_admission_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "public"."admission_cohorts"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "classes" ADD CONSTRAINT "classes_advisor_id_school_advisors_id_fk" FOREIGN KEY ("advisor_id") REFERENCES "public"."school_advisors"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "programs" ADD CONSTRAINT "programs_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "programs" ADD CONSTRAINT "programs_unit_id_school_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."school_units"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "programs" ADD CONSTRAINT "programs_campus_id_school_campuses_id_fk" FOREIGN KEY ("campus_id") REFERENCES "public"."school_campuses"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "programs" ADD CONSTRAINT "programs_parent_program_id_programs_id_fk" FOREIGN KEY ("parent_program_id") REFERENCES "public"."programs"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "school_advisors" ADD CONSTRAINT "school_advisors_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "school_units" ADD CONSTRAINT "school_units_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "student_placements" ADD CONSTRAINT "student_placements_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "student_placements" ADD CONSTRAINT "student_placements_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "student_placements" ADD CONSTRAINT "student_placements_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "student_placements" ADD CONSTRAINT "student_placements_cohort_id_admission_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "public"."admission_cohorts"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "student_placements" ADD CONSTRAINT "student_placements_class_id_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "school_campuses" ADD CONSTRAINT "school_campuses_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "school_contacts" ADD CONSTRAINT "school_contacts_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "school_evidence_documents" ADD CONSTRAINT "school_evidence_documents_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_applications" ADD CONSTRAINT "admission_applications_candidate_id_admission_candidates_id_fk" FOREIGN KEY ("candidate_id") REFERENCES "public"."admission_candidates"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_applications" ADD CONSTRAINT "admission_applications_admission_cycle_id_admission_cycles_id_fk" FOREIGN KEY ("admission_cycle_id") REFERENCES "public"."admission_cycles"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_cycles" ADD CONSTRAINT "admission_cycles_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_methods" ADD CONSTRAINT "admission_methods_admission_cycle_id_admission_cycles_id_fk" FOREIGN KEY ("admission_cycle_id") REFERENCES "public"."admission_cycles"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_quotas" ADD CONSTRAINT "admission_quotas_admission_cycle_id_admission_cycles_id_fk" FOREIGN KEY ("admission_cycle_id") REFERENCES "public"."admission_cycles"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_quotas" ADD CONSTRAINT "admission_quotas_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_quotas" ADD CONSTRAINT "admission_quotas_method_id_admission_methods_id_fk" FOREIGN KEY ("method_id") REFERENCES "public"."admission_methods"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_results" ADD CONSTRAINT "admission_results_application_choice_id_application_choices_id_fk" FOREIGN KEY ("application_choice_id") REFERENCES "public"."application_choices"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "application_choices" ADD CONSTRAINT "application_choices_application_id_admission_applications_id_fk" FOREIGN KEY ("application_id") REFERENCES "public"."admission_applications"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "application_choices" ADD CONSTRAINT "application_choices_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "application_choices" ADD CONSTRAINT "application_choices_method_id_admission_methods_id_fk" FOREIGN KEY ("method_id") REFERENCES "public"."admission_methods"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_admission_result_id_admission_results_id_fk" FOREIGN KEY ("admission_result_id") REFERENCES "public"."admission_results"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "enrollments" ADD CONSTRAINT "enrollments_cohort_id_admission_cohorts_id_fk" FOREIGN KEY ("cohort_id") REFERENCES "public"."admission_cohorts"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "course_registrations" ADD CONSTRAINT "course_registrations_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "course_registrations" ADD CONSTRAINT "course_registrations_course_id_courses_id_fk" FOREIGN KEY ("course_id") REFERENCES "public"."courses"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "courses" ADD CONSTRAINT "courses_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "courses" ADD CONSTRAINT "courses_unit_id_school_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."school_units"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "grades" ADD CONSTRAINT "grades_course_registration_id_course_registrations_id_fk" FOREIGN KEY ("course_registration_id") REFERENCES "public"."course_registrations"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "student_status_history" ADD CONSTRAINT "student_status_history_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "tuition" ADD CONSTRAINT "tuition_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "school_memberships" ADD CONSTRAINT "school_memberships_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "school_import_rows" ADD CONSTRAINT "school_import_rows_import_id_school_imports_id_fk" FOREIGN KEY ("import_id") REFERENCES "public"."school_imports"("id") ON DELETE cascade ON UPDATE no action;

ALTER TABLE "admission_score_source_hosts" ADD CONSTRAINT "admission_score_source_hosts_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_scores" ADD CONSTRAINT "admission_scores_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_scores" ADD CONSTRAINT "admission_scores_program_id_programs_id_fk" FOREIGN KEY ("program_id") REFERENCES "public"."programs"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_scores" ADD CONSTRAINT "admission_scores_admission_cycle_id_admission_cycles_id_fk" FOREIGN KEY ("admission_cycle_id") REFERENCES "public"."admission_cycles"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_scores" ADD CONSTRAINT "admission_scores_source_host_id_admission_score_source_hosts_id_fk" FOREIGN KEY ("source_host_id") REFERENCES "public"."admission_score_source_hosts"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "admission_scores" ADD CONSTRAINT "admission_scores_source_host_school_fk" FOREIGN KEY ("source_host_id","school_id") REFERENCES "public"."admission_score_source_hosts"("id","school_id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "discovery_content_history" ADD CONSTRAINT "discovery_content_history_record_id_discovery_content_records_id_fk" FOREIGN KEY ("record_id") REFERENCES "public"."discovery_content_records"("id") ON DELETE no action ON UPDATE no action;

ALTER TABLE "discovery_content_records" ADD CONSTRAINT "discovery_content_records_school_id_schools_id_fk" FOREIGN KEY ("school_id") REFERENCES "public"."schools"("id") ON DELETE no action ON UPDATE no action;
