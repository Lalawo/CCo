-- DEVELOPMENT ONLY: additive education schema for a fresh development database.
-- Do not run this against the existing development database (these tables already
-- exist there). This script intentionally never alters, drops, truncates, or adds
-- constraints/indexes to existing tables. Production schema changes are managed
-- by the Publish flow; this is not a production migration.
--
-- Existing-table dependencies (schools.id and students.id) are INTEGER and are
-- referenced only from the new tables below.

BEGIN;

CREATE TYPE school_import_status AS ENUM ('preview', 'staged', 'committed', 'failed');
CREATE TYPE school_import_row_status AS ENUM ('valid', 'error');

-- 23 new tables. Foreign keys are attached below, after all tables exist.

CREATE TABLE school_units (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id INTEGER NOT NULL,
  unit_code TEXT NOT NULL,
  unit_name TEXT NOT NULL,
  unit_type TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active',
  effective_from DATE,
  effective_to DATE
);

CREATE TABLE programs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id INTEGER NOT NULL,
  unit_id UUID,
  program_code TEXT NOT NULL,
  program_name TEXT NOT NULL,
  degree_level TEXT NOT NULL,
  training_type TEXT,
  field_code TEXT,
  field_name TEXT,
  status TEXT NOT NULL DEFAULT 'active',
  effective_from DATE,
  effective_to DATE
);

CREATE TABLE admission_cohorts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id INTEGER NOT NULL,
  cohort_code TEXT NOT NULL,
  admission_year INTEGER NOT NULL,
  program_id UUID NOT NULL,
  name TEXT NOT NULL
);

CREATE TABLE school_advisors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id INTEGER NOT NULL,
  advisor_code TEXT NOT NULL,
  full_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE classes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id INTEGER NOT NULL,
  cohort_id UUID NOT NULL,
  class_code TEXT NOT NULL,
  class_name TEXT NOT NULL,
  advisor_id UUID,
  status TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE student_placements (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id INTEGER NOT NULL,
  student_id INTEGER NOT NULL,
  program_id UUID NOT NULL,
  cohort_id UUID,
  class_id UUID,
  assigned_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE admission_cycles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id INTEGER NOT NULL,
  admission_year INTEGER NOT NULL,
  cycle_name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'draft',
  source TEXT,
  published_at TIMESTAMPTZ
);

CREATE TABLE admission_methods (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  admission_cycle_id UUID NOT NULL,
  method_code TEXT NOT NULL,
  method_name TEXT NOT NULL,
  description TEXT,
  source TEXT
);

CREATE TABLE admission_quotas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  admission_cycle_id UUID NOT NULL,
  program_id UUID NOT NULL,
  method_id UUID NOT NULL,
  quota INTEGER,
  minimum_score NUMERIC(8, 3),
  threshold_type TEXT,
  source TEXT
);

CREATE TABLE admission_candidates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  candidate_code TEXT NOT NULL,
  national_id_hash TEXT,
  full_name TEXT NOT NULL,
  date_of_birth DATE,
  gender TEXT,
  phone TEXT,
  email TEXT,
  high_school TEXT,
  graduation_year INTEGER,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE admission_applications (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  candidate_id UUID NOT NULL,
  admission_cycle_id UUID NOT NULL,
  application_code TEXT NOT NULL,
  submitted_at TIMESTAMPTZ,
  status TEXT NOT NULL DEFAULT 'draft'
);

CREATE TABLE application_choices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  application_id UUID NOT NULL,
  preference_no INTEGER NOT NULL,
  program_id UUID NOT NULL,
  method_id UUID NOT NULL,
  combination_code TEXT,
  score NUMERIC(8, 3),
  status TEXT NOT NULL DEFAULT 'submitted'
);

CREATE TABLE admission_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  application_choice_id UUID NOT NULL,
  result TEXT NOT NULL,
  admission_score NUMERIC(8, 3),
  rank INTEGER,
  decision_at TIMESTAMPTZ,
  source TEXT
);

CREATE TABLE enrollments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  admission_result_id UUID NOT NULL,
  student_id INTEGER,
  enrollment_code TEXT NOT NULL,
  enrolled_at TIMESTAMPTZ,
  enrollment_status TEXT NOT NULL DEFAULT 'pending',
  program_id UUID NOT NULL,
  cohort_id UUID
);

CREATE TABLE courses (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id INTEGER NOT NULL,
  course_code TEXT NOT NULL,
  course_name TEXT NOT NULL,
  credits INTEGER NOT NULL,
  unit_id UUID,
  status TEXT NOT NULL DEFAULT 'active'
);

CREATE TABLE course_registrations (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id INTEGER NOT NULL,
  course_id UUID NOT NULL,
  semester TEXT NOT NULL,
  academic_year INTEGER NOT NULL,
  attempt_no INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'registered'
);

CREATE TABLE grades (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  course_registration_id UUID NOT NULL,
  attendance_score NUMERIC(5, 2),
  midterm_score NUMERIC(5, 2),
  final_score NUMERIC(5, 2),
  total_score NUMERIC(5, 2),
  letter_grade TEXT,
  passed TEXT,
  graded_at TIMESTAMPTZ
);

CREATE TABLE student_status_history (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id INTEGER NOT NULL,
  old_status TEXT,
  new_status TEXT NOT NULL,
  effective_at TIMESTAMPTZ NOT NULL,
  reason TEXT,
  created_by TEXT
);

CREATE TABLE tuition (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  student_id INTEGER NOT NULL,
  academic_year INTEGER NOT NULL,
  semester TEXT NOT NULL,
  amount NUMERIC(14, 2) NOT NULL,
  paid_amount NUMERIC(14, 2) NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'unpaid',
  due_date DATE,
  paid_at TIMESTAMPTZ
);

CREATE TABLE school_memberships (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id INTEGER NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  school_id INTEGER,
  actor_user_id TEXT,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL,
  before_json JSONB,
  after_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE school_imports (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  source_filename TEXT NOT NULL,
  source_label TEXT NOT NULL,
  status school_import_status NOT NULL DEFAULT 'preview',
  errors JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  committed_at TIMESTAMPTZ
);

CREATE TABLE school_import_rows (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  import_id UUID NOT NULL,
  entity TEXT NOT NULL,
  row_number INTEGER NOT NULL,
  status school_import_row_status NOT NULL,
  payload JSONB NOT NULL,
  errors JSONB NOT NULL DEFAULT '[]'::jsonb
);

-- Foreign keys are added only to new tables, except for the intentional
-- references to the pre-existing schools and students tables.

ALTER TABLE school_units
  ADD CONSTRAINT school_units_school_id_fkey FOREIGN KEY (school_id) REFERENCES schools (id);
ALTER TABLE programs
  ADD CONSTRAINT programs_school_id_fkey FOREIGN KEY (school_id) REFERENCES schools (id),
  ADD CONSTRAINT programs_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES school_units (id);
ALTER TABLE admission_cohorts
  ADD CONSTRAINT admission_cohorts_school_id_fkey FOREIGN KEY (school_id) REFERENCES schools (id),
  ADD CONSTRAINT admission_cohorts_program_id_fkey FOREIGN KEY (program_id) REFERENCES programs (id);
ALTER TABLE school_advisors
  ADD CONSTRAINT school_advisors_school_id_fkey FOREIGN KEY (school_id) REFERENCES schools (id);
ALTER TABLE classes
  ADD CONSTRAINT classes_school_id_fkey FOREIGN KEY (school_id) REFERENCES schools (id),
  ADD CONSTRAINT classes_cohort_id_fkey FOREIGN KEY (cohort_id) REFERENCES admission_cohorts (id),
  ADD CONSTRAINT classes_advisor_id_fkey FOREIGN KEY (advisor_id) REFERENCES school_advisors (id);
ALTER TABLE student_placements
  ADD CONSTRAINT student_placements_school_id_fkey FOREIGN KEY (school_id) REFERENCES schools (id),
  ADD CONSTRAINT student_placements_student_id_fkey FOREIGN KEY (student_id) REFERENCES students (id),
  ADD CONSTRAINT student_placements_program_id_fkey FOREIGN KEY (program_id) REFERENCES programs (id),
  ADD CONSTRAINT student_placements_cohort_id_fkey FOREIGN KEY (cohort_id) REFERENCES admission_cohorts (id),
  ADD CONSTRAINT student_placements_class_id_fkey FOREIGN KEY (class_id) REFERENCES classes (id);
ALTER TABLE admission_cycles
  ADD CONSTRAINT admission_cycles_school_id_fkey FOREIGN KEY (school_id) REFERENCES schools (id);
ALTER TABLE admission_methods
  ADD CONSTRAINT admission_methods_admission_cycle_id_fkey FOREIGN KEY (admission_cycle_id) REFERENCES admission_cycles (id);
ALTER TABLE admission_quotas
  ADD CONSTRAINT admission_quotas_admission_cycle_id_fkey FOREIGN KEY (admission_cycle_id) REFERENCES admission_cycles (id),
  ADD CONSTRAINT admission_quotas_program_id_fkey FOREIGN KEY (program_id) REFERENCES programs (id),
  ADD CONSTRAINT admission_quotas_method_id_fkey FOREIGN KEY (method_id) REFERENCES admission_methods (id);
ALTER TABLE admission_applications
  ADD CONSTRAINT admission_applications_candidate_id_fkey FOREIGN KEY (candidate_id) REFERENCES admission_candidates (id),
  ADD CONSTRAINT admission_applications_admission_cycle_id_fkey FOREIGN KEY (admission_cycle_id) REFERENCES admission_cycles (id);
ALTER TABLE application_choices
  ADD CONSTRAINT application_choices_application_id_fkey FOREIGN KEY (application_id) REFERENCES admission_applications (id),
  ADD CONSTRAINT application_choices_program_id_fkey FOREIGN KEY (program_id) REFERENCES programs (id),
  ADD CONSTRAINT application_choices_method_id_fkey FOREIGN KEY (method_id) REFERENCES admission_methods (id);
ALTER TABLE admission_results
  ADD CONSTRAINT admission_results_application_choice_id_fkey FOREIGN KEY (application_choice_id) REFERENCES application_choices (id);
ALTER TABLE enrollments
  ADD CONSTRAINT enrollments_admission_result_id_fkey FOREIGN KEY (admission_result_id) REFERENCES admission_results (id),
  ADD CONSTRAINT enrollments_student_id_fkey FOREIGN KEY (student_id) REFERENCES students (id),
  ADD CONSTRAINT enrollments_program_id_fkey FOREIGN KEY (program_id) REFERENCES programs (id),
  ADD CONSTRAINT enrollments_cohort_id_fkey FOREIGN KEY (cohort_id) REFERENCES admission_cohorts (id);
ALTER TABLE courses
  ADD CONSTRAINT courses_school_id_fkey FOREIGN KEY (school_id) REFERENCES schools (id),
  ADD CONSTRAINT courses_unit_id_fkey FOREIGN KEY (unit_id) REFERENCES school_units (id);
ALTER TABLE course_registrations
  ADD CONSTRAINT course_registrations_student_id_fkey FOREIGN KEY (student_id) REFERENCES students (id),
  ADD CONSTRAINT course_registrations_course_id_fkey FOREIGN KEY (course_id) REFERENCES courses (id);
ALTER TABLE grades
  ADD CONSTRAINT grades_course_registration_id_fkey FOREIGN KEY (course_registration_id) REFERENCES course_registrations (id);
ALTER TABLE student_status_history
  ADD CONSTRAINT student_status_history_student_id_fkey FOREIGN KEY (student_id) REFERENCES students (id);
ALTER TABLE tuition
  ADD CONSTRAINT tuition_student_id_fkey FOREIGN KEY (student_id) REFERENCES students (id);
ALTER TABLE school_memberships
  ADD CONSTRAINT school_memberships_school_id_fkey FOREIGN KEY (school_id) REFERENCES schools (id);
ALTER TABLE audit_logs
  ADD CONSTRAINT audit_logs_school_id_fkey FOREIGN KEY (school_id) REFERENCES schools (id);
ALTER TABLE school_import_rows
  ADD CONSTRAINT school_import_rows_import_id_fkey FOREIGN KEY (import_id) REFERENCES school_imports (id) ON DELETE CASCADE;

-- Unique indexes declared by the Drizzle schema.

CREATE UNIQUE INDEX school_units_school_code ON school_units (school_id, unit_code);
CREATE UNIQUE INDEX programs_school_code ON programs (school_id, program_code);
CREATE UNIQUE INDEX admission_cohorts_school_code ON admission_cohorts (school_id, cohort_code);
CREATE UNIQUE INDEX school_advisors_school_code ON school_advisors (school_id, advisor_code);
CREATE UNIQUE INDEX classes_school_code ON classes (school_id, class_code);
CREATE UNIQUE INDEX student_placements_student ON student_placements (student_id);
CREATE UNIQUE INDEX admission_cycles_school_year ON admission_cycles (school_id, admission_year);
CREATE UNIQUE INDEX admission_methods_cycle_code ON admission_methods (admission_cycle_id, method_code);
CREATE UNIQUE INDEX admission_quotas_cycle_program_method ON admission_quotas (admission_cycle_id, program_id, method_id);
CREATE UNIQUE INDEX admission_candidates_candidate_code ON admission_candidates (candidate_code);
CREATE UNIQUE INDEX admission_candidates_national_id_hash ON admission_candidates (national_id_hash);
CREATE UNIQUE INDEX admission_applications_application_code ON admission_applications (application_code);
CREATE UNIQUE INDEX application_choices_preference ON application_choices (application_id, preference_no);
CREATE UNIQUE INDEX admission_results_choice ON admission_results (application_choice_id);
CREATE UNIQUE INDEX enrollments_admission_result_id ON enrollments (admission_result_id);
CREATE UNIQUE INDEX enrollments_student_id ON enrollments (student_id);
CREATE UNIQUE INDEX enrollments_enrollment_code ON enrollments (enrollment_code);
CREATE UNIQUE INDEX courses_school_code ON courses (school_id, course_code);
CREATE UNIQUE INDEX course_registrations_attempt ON course_registrations (student_id, course_id, academic_year, semester, attempt_no);
CREATE UNIQUE INDEX grades_course_registration_id ON grades (course_registration_id);
CREATE UNIQUE INDEX tuition_student_period ON tuition (student_id, academic_year, semester);
CREATE UNIQUE INDEX school_memberships_user_school_role ON school_memberships (user_id, school_id, role);

COMMIT;