-- DEVELOPMENT ONLY. Before applying, connect to the development database and
-- set app.cms_target_environment to development in that same session:
--   SET app.cms_target_environment = 'development';
-- This script refuses to run without that explicit target acknowledgement
-- and refuses database names that look like production. It is additive only.
BEGIN;

DO $cms_development_guard$
BEGIN
  IF current_setting('app.cms_target_environment', true) IS DISTINCT FROM 'development' THEN
    RAISE EXCEPTION 'Discovery CMS schema is development-only; set app.cms_target_environment=development on the development connection.';
  END IF;
  IF current_database() ~* '(^|[_-])(prod|production)([_-]|$)' THEN
    RAISE EXCEPTION 'Refusing to apply development CMS DDL to a production-named database.';
  END IF;
END;
$cms_development_guard$;

CREATE TABLE IF NOT EXISTS discovery_content_records (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL,
  title text NOT NULL,
  summary text NOT NULL DEFAULT '',
  body text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'draft',
  school_id integer REFERENCES schools(id),
  year integer,
  source_url text NOT NULL DEFAULT '',
  tags text[] NOT NULL DEFAULT ARRAY[]::text[],
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  version integer NOT NULL DEFAULT 1,
  review_status text NOT NULL DEFAULT 'pending',
  verification_status text NOT NULL DEFAULT 'unverified',
  source_date date,
  source_level text,
  evidence text,
  review_notes text,
  reviewed_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  deleted_at timestamptz,
  CONSTRAINT discovery_content_kind_check CHECK (kind IN (
    'major', 'program', 'method', 'combination', 'quota', 'calendar', 'scholarship',
    'conversion', 'news', 'self-discovery', 'industry-guide', 'major-guide',
    'career-path', 'explore-guide'
  )),
  CONSTRAINT discovery_content_status_check CHECK (status IN ('draft', 'published')),
  CONSTRAINT discovery_content_review_status_check CHECK (review_status IN ('pending', 'approved', 'rejected')),
  CONSTRAINT discovery_content_verification_status_check CHECK (verification_status IN ('unverified', 'verified')),
  CONSTRAINT discovery_content_source_level_check CHECK (source_level IS NULL OR source_level IN ('school', 'ministry', 'official_document')),
  CONSTRAINT discovery_content_version_check CHECK (version > 0),
  CONSTRAINT discovery_content_year_check CHECK (year IS NULL OR year BETWEEN 2000 AND 2100),
  CONSTRAINT discovery_content_metadata_object_check CHECK (jsonb_typeof(metadata) = 'object'),
  CONSTRAINT discovery_content_reviewed_fields_check CHECK ((review_status = 'pending') = (reviewed_at IS NULL)),
  CONSTRAINT discovery_content_verified_proof_check CHECK (verification_status <> 'verified' OR (
    review_status = 'approved' AND source_url <> '' AND source_date IS NOT NULL
    AND source_level IS NOT NULL AND evidence IS NOT NULL AND evidence <> ''
  )),
  CONSTRAINT discovery_content_published_check CHECK (status <> 'published' OR review_status = 'approved'),
  CONSTRAINT discovery_content_admission_publication_proof_check CHECK (
    kind NOT IN ('major', 'program', 'method', 'combination', 'quota', 'calendar', 'scholarship', 'conversion', 'news')
    OR status <> 'published' OR verification_status = 'verified'
  )
);

CREATE INDEX IF NOT EXISTS discovery_content_public_idx
  ON discovery_content_records (status, review_status, kind, updated_at);
CREATE INDEX IF NOT EXISTS discovery_content_school_idx
  ON discovery_content_records (school_id, year);

CREATE TABLE IF NOT EXISTS discovery_content_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  record_id uuid NOT NULL REFERENCES discovery_content_records(id),
  version integer NOT NULL,
  action text NOT NULL,
  changed_by text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now(),
  snapshot jsonb NOT NULL,
  CONSTRAINT discovery_content_history_action_check CHECK (action IN ('created', 'edited', 'published', 'retracted', 'reviewed', 'deleted')),
  CONSTRAINT discovery_content_history_version_check CHECK (version > 0),
  CONSTRAINT discovery_content_history_snapshot_object_check CHECK (jsonb_typeof(snapshot) = 'object')
);

CREATE INDEX IF NOT EXISTS discovery_content_history_record_version_idx
  ON discovery_content_history (record_id, version);

COMMIT;