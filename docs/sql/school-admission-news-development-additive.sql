-- DEVELOPMENT ONLY. Apply only to the development database after explicitly
-- setting app.cms_target_environment in this session. This migration is additive.
BEGIN;

DO $admission_news_development_guard$
BEGIN
  IF current_setting('app.cms_target_environment', true) IS DISTINCT FROM 'development' THEN
    RAISE EXCEPTION 'School admission news schema is development-only; set app.cms_target_environment=development on the development connection.';
  END IF;
  IF current_database() ~* '(^|[_-])(prod|production)([_-]|$)' THEN
    RAISE EXCEPTION 'Refusing to apply development school admission news DDL to a production-named database.';
  END IF;
  IF to_regclass('public.discovery_content_records') IS NULL OR
     to_regclass('public.discovery_content_history') IS NULL OR
     to_regclass('public.admission_score_source_hosts') IS NULL THEN
    RAISE EXCEPTION 'Apply the development CMS and admission score source-host schemas before school admission news.';
  END IF;
END;
$admission_news_development_guard$;

ALTER TABLE discovery_content_records
  ADD COLUMN IF NOT EXISTS submission_origin text NOT NULL DEFAULT 'platform',
  ADD COLUMN IF NOT EXISTS submitter_user_id text,
  ADD COLUMN IF NOT EXISTS submitted_at timestamptz,
  ADD COLUMN IF NOT EXISTS submitted_source_date date,
  ADD COLUMN IF NOT EXISTS review_method text,
  ADD COLUMN IF NOT EXISTS auto_review_report jsonb;

DO $admission_news_constraints$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'discovery_content_submission_origin_check') THEN
    ALTER TABLE discovery_content_records ADD CONSTRAINT discovery_content_submission_origin_check
      CHECK (submission_origin IN ('platform', 'school'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'discovery_content_submission_provenance_check') THEN
    ALTER TABLE discovery_content_records ADD CONSTRAINT discovery_content_submission_provenance_check
      CHECK (submission_origin = 'platform' OR (
        kind = 'news' AND school_id IS NOT NULL AND submitter_user_id IS NOT NULL AND submitted_at IS NOT NULL
      ));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'discovery_content_review_method_check') THEN
    ALTER TABLE discovery_content_records ADD CONSTRAINT discovery_content_review_method_check
      CHECK (review_method IS NULL OR review_method IN ('manual', 'automatic'));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'discovery_content_auto_review_report_check') THEN
    ALTER TABLE discovery_content_records ADD CONSTRAINT discovery_content_auto_review_report_check
      CHECK (auto_review_report IS NULL OR (
        jsonb_typeof(auto_review_report) = 'object'
        AND auto_review_report ? 'outcome'
        AND auto_review_report ? 'reasonCodes'
        AND auto_review_report ? 'message'
        AND auto_review_report ? 'checkedAt'
      ));
  END IF;
  IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'discovery_content_history_action_check') THEN
    ALTER TABLE discovery_content_history DROP CONSTRAINT discovery_content_history_action_check;
  END IF;
  ALTER TABLE discovery_content_history ADD CONSTRAINT discovery_content_history_action_check
    CHECK (action IN (
      'created', 'edited', 'published', 'retracted', 'reviewed', 'deleted',
      'school_submitted', 'school_edited', 'school_deleted', 'auto_reviewed'
    ));
END;
$admission_news_constraints$;

CREATE INDEX IF NOT EXISTS discovery_content_school_submission_idx
  ON discovery_content_records (school_id, submission_origin, updated_at);

COMMIT;