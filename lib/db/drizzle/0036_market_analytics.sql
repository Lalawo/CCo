-- 0036: lượt ghé website, nguồn đăng ký, chi phí marketing, lượt tìm ứng viên, điểm phù hợp lúc nộp, độ trễ API, báo cáo đã lưu (specs/10-thong-ke-tuyen-dung.md, phần G).
-- Only new tables and one new column. Nothing existing is changed or removed; safe to run again.
BEGIN;

-- Everything below is only known from this moment on; reports say so for earlier periods.
ALTER TABLE analytics_meta ADD COLUMN IF NOT EXISTS market_since timestamptz NOT NULL DEFAULT now();

-- ── Lượt ghé website ────────────────────────────────────────────────────────
-- One visit is one browser on one Vietnamese calendar day from one source and campaign. Raw rows live for 90 days, the totals for good.
CREATE TABLE IF NOT EXISTS site_visits (
  day date NOT NULL,
  visitor_id uuid NOT NULL,
  source text NOT NULL,
  medium text NOT NULL DEFAULT '',
  campaign text NOT NULL DEFAULT '',
  device text NOT NULL DEFAULT 'unknown',
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (day, visitor_id, source, campaign)
);
CREATE INDEX IF NOT EXISTS site_visits_visitor ON site_visits (visitor_id, created_at);
CREATE TABLE IF NOT EXISTS site_daily (
  day date NOT NULL,
  source text NOT NULL,
  campaign text NOT NULL DEFAULT '',
  visits integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, source, campaign)
);
-- Where a new account came from: the first visit of the browser it signed up in.
CREATE TABLE IF NOT EXISTS user_acquisition (
  user_id bigint PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  source text NOT NULL,
  medium text NOT NULL DEFAULT '',
  campaign text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

-- What the platform itself spends to bring people in or to win customers; entered by platform admins.
CREATE TABLE IF NOT EXISTS marketing_costs (
  id bigserial PRIMARY KEY,
  category text NOT NULL DEFAULT 'marketing',
  source text NOT NULL DEFAULT 'other',
  campaign text NOT NULL DEFAULT '',
  spent_on date NOT NULL,
  amount_vnd bigint NOT NULL,
  note text,
  created_by bigint REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT marketing_costs_category_check CHECK (category IN ('marketing', 'sales')),
  CONSTRAINT marketing_costs_amount_check CHECK (amount_vnd > 0)
);
CREATE INDEX IF NOT EXISTS marketing_costs_day ON marketing_costs (spent_on);

-- ── Tìm ứng viên và mức phù hợp ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS candidate_search_events (
  id bigserial PRIMARY KEY,
  company_id integer NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  filters jsonb NOT NULL DEFAULT '{}',
  result_count integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS candidate_search_events_company ON candidate_search_events (company_id, created_at);
CREATE INDEX IF NOT EXISTS candidate_search_events_time ON candidate_search_events (created_at);
-- How well the profile matched the posting at the moment of applying; later edits of either do not change it.
CREATE TABLE IF NOT EXISTS application_match_scores (
  application_id bigint PRIMARY KEY REFERENCES job_applications(id) ON DELETE CASCADE,
  score smallint NOT NULL,
  version smallint NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT application_match_scores_range_check CHECK (score BETWEEN 0 AND 100)
);

-- ── Độ trễ và lỗi của API ───────────────────────────────────────────────────
-- A histogram per hour: how many answers took at most `upper_ms`, and how many of them were server errors.
CREATE TABLE IF NOT EXISTS api_latency (
  hour timestamptz NOT NULL,
  upper_ms integer NOT NULL,
  requests integer NOT NULL DEFAULT 0,
  errors integer NOT NULL DEFAULT 0,
  PRIMARY KEY (hour, upper_ms)
);

-- ── Báo cáo đã lưu ──────────────────────────────────────────────────────────
-- A saved view is the address of a report: its tab and filters. Without a company and a school it belongs to the platform portal.
CREATE TABLE IF NOT EXISTS saved_reports (
  id bigserial PRIMARY KEY,
  owner_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  company_id integer REFERENCES companies(id) ON DELETE CASCADE,
  school_id integer REFERENCES schools(id) ON DELETE CASCADE,
  name text NOT NULL,
  query text NOT NULL,
  shared boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT saved_reports_owner_check CHECK (company_id IS NULL OR school_id IS NULL)
);
CREATE INDEX IF NOT EXISTS saved_reports_owner ON saved_reports (owner_id);
CREATE INDEX IF NOT EXISTS saved_reports_company ON saved_reports (company_id) WHERE company_id IS NOT NULL;
CREATE INDEX IF NOT EXISTS saved_reports_school ON saved_reports (school_id) WHERE school_id IS NOT NULL;

COMMIT;
