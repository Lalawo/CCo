-- 0035: người dùng hoạt động, lượt xem trang, lịch sử theo dõi, mục tiêu theo kỳ, uptime (specs/10-thong-ke-tuyen-dung.md, phần F).
-- Only new tables and one new column. Nothing existing is changed or removed; safe to run again.
BEGIN;

-- Activity, page views and uptime are only known from this moment on; reports say so for earlier periods.
ALTER TABLE analytics_meta ADD COLUMN IF NOT EXISTS growth_since timestamptz NOT NULL DEFAULT now();

-- ── Ngày hoạt động của tài khoản ────────────────────────────────────────────
-- One row per account per Vietnamese calendar day, written by the first signed-in request of that day.
CREATE TABLE IF NOT EXISTS user_activity_days (
  user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  day date NOT NULL,
  PRIMARY KEY (user_id, day)
);
CREATE INDEX IF NOT EXISTS user_activity_days_day ON user_activity_days (day);

-- ── Lượt xem trang doanh nghiệp và trang trường ─────────────────────────────
-- Raw views are kept for 90 days to tell repeats apart and to count people; the daily totals are kept for good.
CREATE TABLE IF NOT EXISTS page_events (
  id bigserial PRIMARY KEY,
  event_id uuid NOT NULL UNIQUE,
  page_type text NOT NULL,
  entity_id integer NOT NULL,
  user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  session_id uuid,
  viewer_key text GENERATED ALWAYS AS (coalesce('u' || user_id::text, 's' || session_id::text)) STORED,
  source text NOT NULL DEFAULT 'unknown',
  device text NOT NULL DEFAULT 'unknown',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT page_events_type_check CHECK (page_type IN ('company', 'school'))
);
CREATE INDEX IF NOT EXISTS page_events_entity ON page_events (page_type, entity_id, created_at);
CREATE INDEX IF NOT EXISTS page_events_time ON page_events (created_at);
CREATE INDEX IF NOT EXISTS page_events_anonymous ON page_events (session_id) WHERE user_id IS NULL;

CREATE TABLE IF NOT EXISTS page_daily (
  day date NOT NULL,
  page_type text NOT NULL,
  entity_id integer NOT NULL,
  source text NOT NULL,
  views integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, page_type, entity_id, source)
);
CREATE INDEX IF NOT EXISTS page_daily_entity ON page_daily (page_type, entity_id, day);

-- ── Lịch sử theo dõi doanh nghiệp ───────────────────────────────────────────
CREATE TABLE IF NOT EXISTS company_follower_history (
  id bigserial PRIMARY KEY,
  company_id integer NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  action text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT company_follower_history_action_check CHECK (action IN ('follow', 'unfollow'))
);
CREATE INDEX IF NOT EXISTS company_follower_history_company ON company_follower_history (company_id, created_at);
-- Everyone who follows today started on a known day. Those who stopped before today were never recorded.
INSERT INTO company_follower_history (company_id, user_id, action, created_at)
SELECT company_id, user_id, 'follow', created_at FROM company_followers WHERE NOT EXISTS (SELECT 1 FROM company_follower_history);

-- ── Mục tiêu theo kỳ ────────────────────────────────────────────────────────
-- Without a company and a school the target is of the whole platform.
CREATE TABLE IF NOT EXISTS kpi_targets (
  id bigserial PRIMARY KEY,
  kpi_code text NOT NULL,
  company_id integer REFERENCES companies(id) ON DELETE CASCADE,
  school_id integer REFERENCES schools(id) ON DELETE CASCADE,
  period_start date NOT NULL,
  period_end date NOT NULL,
  target numeric(14, 2) NOT NULL,
  created_by bigint REFERENCES users(id) ON DELETE SET NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT kpi_targets_period_check CHECK (period_end >= period_start),
  CONSTRAINT kpi_targets_target_check CHECK (target > 0),
  CONSTRAINT kpi_targets_owner_check CHECK (company_id IS NULL OR school_id IS NULL)
);
CREATE UNIQUE INDEX IF NOT EXISTS kpi_targets_one ON kpi_targets (kpi_code, coalesce(company_id, 0), coalesce(school_id, 0), period_start, period_end);

-- ── Uptime ──────────────────────────────────────────────────────────────────
-- One row per five minutes in which the site answered or failed. A missing row means the server was not running.
CREATE TABLE IF NOT EXISTS uptime_checks (
  checked_at timestamptz PRIMARY KEY,
  ok boolean NOT NULL,
  latency_ms integer
);

COMMIT;
