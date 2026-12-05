-- DEVELOPMENT ONLY. Additive education-program and admissions-cycle extensions.
-- Existing values are preserved; admission values and verification are not backfilled.
BEGIN;

DO $education_catalog_development_guard$
BEGIN
  IF current_setting('app.education_catalog_migration_environment', true) IS DISTINCT FROM 'development' THEN
    RAISE EXCEPTION 'Education catalog schema requires app.education_catalog_migration_environment=development.';
  END IF;
  IF current_database() ~* '(^|[_-])(prod|production)([_-]|$)' THEN
    RAISE EXCEPTION 'Refusing development education catalog DDL on a production-named database.';
  END IF;
  IF to_regclass('public.programs') IS NULL
    OR to_regclass('public.admission_cycles') IS NULL
    OR to_regclass('public.admission_methods') IS NULL
    OR to_regclass('public.admission_quotas') IS NULL
    OR to_regclass('public.admission_scores') IS NULL
    OR to_regclass('public.schools') IS NULL THEN
    RAISE EXCEPTION 'Required education/admissions base tables are missing; apply base schemas first.';
  END IF;
END;
$education_catalog_development_guard$;

-- The repository already defines campus records, but older development
-- databases may not have received that additive table yet.
CREATE TABLE IF NOT EXISTS school_campuses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id integer NOT NULL REFERENCES schools(id),
  name text NOT NULL,
  code text,
  address text,
  province text,
  phone text,
  website text,
  source_reference text,
  verification_status text NOT NULL DEFAULT 'unverified',
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE programs
  ADD COLUMN IF NOT EXISTS campus_id uuid REFERENCES school_campuses(id),
  ADD COLUMN IF NOT EXISTS parent_program_id uuid REFERENCES programs(id),
  ADD COLUMN IF NOT EXISTS hierarchy_level integer NOT NULL DEFAULT 4,
  ADD COLUMN IF NOT EXISTS catalog_code text,
  ADD COLUMN IF NOT EXISTS program_version text NOT NULL DEFAULT '1',
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS source_title text,
  ADD COLUMN IF NOT EXISTS source_date date,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS verified_at timestamptz;

DROP INDEX IF EXISTS programs_school_code;
CREATE UNIQUE INDEX IF NOT EXISTS programs_school_code_version
  ON programs (school_id, program_code, program_version);

ALTER TABLE admission_cycles
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS source_date date,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified';

DROP INDEX IF EXISTS admission_cycles_school_year;
CREATE UNIQUE INDEX IF NOT EXISTS admission_cycles_school_year_name
  ON admission_cycles (school_id, admission_year, cycle_name);

ALTER TABLE admission_methods
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS source_date date,
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified';

ALTER TABLE admission_quotas
  ADD COLUMN IF NOT EXISTS combination_code text,
  ADD COLUMN IF NOT EXISTS publication_scope text,
  ADD COLUMN IF NOT EXISTS tuition_amount numeric(14, 2),
  ADD COLUMN IF NOT EXISTS tuition_period text,
  ADD COLUMN IF NOT EXISTS scholarship_details text,
  ADD COLUMN IF NOT EXISTS source_url text,
  ADD COLUMN IF NOT EXISTS source_title text,
  ADD COLUMN IF NOT EXISTS source_date date,
  ADD COLUMN IF NOT EXISTS source_excerpt text,
  ADD COLUMN IF NOT EXISTS verification_status text NOT NULL DEFAULT 'unverified',
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS review_status text NOT NULL DEFAULT 'pending';

DROP INDEX IF EXISTS admission_quotas_cycle_program_method;
CREATE UNIQUE INDEX IF NOT EXISTS admission_quotas_cycle_program_method_combination
  ON admission_quotas (admission_cycle_id, program_id, method_id, combination_code);

ALTER TABLE admission_scores
  ADD COLUMN IF NOT EXISTS admission_cycle_id uuid REFERENCES admission_cycles(id),
  ADD COLUMN IF NOT EXISTS publication_scope text;

CREATE INDEX IF NOT EXISTS admission_scores_cycle_filters
  ON admission_scores (admission_cycle_id, score_type, status);

COMMIT;
