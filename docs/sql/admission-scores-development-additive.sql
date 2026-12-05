-- DEVELOPMENT ONLY. Additive, score-catalog-only migration. This does not
-- alter legacy admission methods/quotas or applicant/application tables.
-- Explicit opt-in is required by the psql command in docs/admission-score-contract.md.
-- Never use this as a production migration and never run drizzle-kit push.

DO $development_guard$
BEGIN
  IF current_setting('app.admission_score_migration_environment', true) IS DISTINCT FROM 'development' THEN
    RAISE EXCEPTION 'Admission score migration requires app.admission_score_migration_environment=development';
  END IF;
  IF current_database() ~* '(^|[_-])(prod|production)([_-]|$)' THEN
    RAISE EXCEPTION 'Refusing admission score migration against a production-named database';
  END IF;
END
$development_guard$;

BEGIN;

CREATE TABLE IF NOT EXISTS admission_score_source_hosts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id integer NOT NULL REFERENCES schools(id),
  hostname text NOT NULL,
  status text NOT NULL DEFAULT 'active',
  verified_at timestamptz,
  verified_by text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT admission_score_source_hosts_status_check
    CHECK (status IN ('active', 'disabled')),
  CONSTRAINT admission_score_source_hosts_hostname_check
    CHECK (
      char_length(hostname) BETWEEN 4 AND 253
      AND hostname ~ '^[A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?([.][A-Za-z0-9]([A-Za-z0-9-]{0,61}[A-Za-z0-9])?)+$'
      AND hostname !~ '^[0-9]{1,3}([.][0-9]{1,3}){3}$'
      AND hostname = lower(hostname)
      AND lower(hostname) NOT LIKE '%.local'
      AND lower(hostname) NOT LIKE '%.internal'
      AND lower(hostname) NOT LIKE '%.test'
      AND lower(hostname) NOT LIKE '%.invalid'
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS admission_score_source_hosts_school_hostname
  ON admission_score_source_hosts (school_id, hostname);

CREATE TABLE IF NOT EXISTS admission_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  school_id integer NOT NULL REFERENCES schools(id),
  program_id uuid NOT NULL REFERENCES programs(id),
  admission_year integer NOT NULL,
  score_type text NOT NULL,
  method_code text NOT NULL,
  method_label text NOT NULL,
  combination_code text,
  scale_maximum numeric(8, 3) NOT NULL,
  scoring_basis text NOT NULL,
  score numeric(8, 3),
  status text NOT NULL DEFAULT 'UNVERIFIED',
  source_url text,
  source_title text,
  source_date date,
  source_host_id uuid REFERENCES admission_score_source_hosts(id),
  verified_at timestamptz,
  verified_by text,
  updated_at timestamptz NOT NULL DEFAULT now(),
  permission_to_publish boolean NOT NULL DEFAULT false,
  notes text,
  revision uuid NOT NULL DEFAULT gen_random_uuid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT admission_scores_year_check CHECK (admission_year BETWEEN 1900 AND 2200),
  CONSTRAINT admission_scores_type_check CHECK (score_type IN ('FLOOR', 'CUTOFF')),
  CONSTRAINT admission_scores_status_check
    CHECK (status IN ('UNVERIFIED', 'NOT_PUBLISHED', 'PUBLISHED', 'RETRACTED')),
  CONSTRAINT admission_scores_scale_check CHECK (scale_maximum > 0),
  CONSTRAINT admission_scores_score_range_check
    CHECK (score IS NULL OR (score >= 0 AND score <= scale_maximum)),
  CONSTRAINT admission_scores_source_host_pair_check
    CHECK ((source_url IS NULL) = (source_host_id IS NULL))
);

ALTER TABLE admission_scores
  ADD COLUMN IF NOT EXISTS revision uuid NOT NULL DEFAULT gen_random_uuid();

CREATE INDEX IF NOT EXISTS admission_scores_public_filters
  ON admission_scores (school_id, admission_year, score_type, status);
CREATE INDEX IF NOT EXISTS admission_scores_program_filters
  ON admission_scores (program_id, admission_year, method_code);

COMMIT;