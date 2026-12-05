-- Additive development-only schema. Does not seed or publish any content.
BEGIN;
DO $website_development_guard$
BEGIN
  IF current_setting('app.cms_target_environment', true) IS DISTINCT FROM 'development' THEN
    RAISE EXCEPTION 'Website schema requires the explicit development target.';
  END IF;
  IF current_database() ~* '(^|[_-])(prod|production)([_-]|$)' THEN
    RAISE EXCEPTION 'Refusing development website DDL on a production-named database.';
  END IF;
END;
$website_development_guard$;
CREATE TABLE IF NOT EXISTS website_configuration (
  id text PRIMARY KEY,
  revision integer NOT NULL DEFAULT 0,
  published_revision integer NOT NULL DEFAULT 0,
  draft jsonb NOT NULL,
  published jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz
);
COMMIT;