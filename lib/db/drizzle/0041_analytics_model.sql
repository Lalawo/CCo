-- 0041: mô hình dữ liệu cho báo cáo tương tác kiểu Power BI, và ghi nhận lượt tìm việc (specs/10-thong-ke-tuyen-dung.md, phần L).
-- Only new objects and one new column. Nothing existing is changed or removed; safe to run again.
BEGIN;

ALTER TABLE analytics_meta ADD COLUMN IF NOT EXISTS search_since timestamptz NOT NULL DEFAULT now();

-- ── Lượt tìm việc ───────────────────────────────────────────────────────────
-- What people look for on the job search page. A filter with several choices is left empty: counting only the first would be wrong.
CREATE TABLE IF NOT EXISTS job_search_events (
  id bigserial PRIMARY KEY,
  user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  session_id uuid NOT NULL,
  viewer_key text GENERATED ALWAYS AS (coalesce('u' || user_id::text, 's' || session_id::text)) STORED,
  kind text,
  term text,
  industry_id integer REFERENCES job_industries(id) ON DELETE SET NULL,
  function_group_id integer REFERENCES job_functions(id) ON DELETE SET NULL,
  province_id smallint REFERENCES provinces(id) ON DELETE SET NULL,
  level text,
  -- Every filter of the search, only to recognise the same search made again.
  fingerprint text NOT NULL,
  result_count integer NOT NULL,
  source text NOT NULL DEFAULT 'unknown',
  device text NOT NULL DEFAULT 'unknown',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS job_search_events_time ON job_search_events (created_at);
CREATE INDEX IF NOT EXISTS job_search_events_repeat ON job_search_events (session_id, created_at);
CREATE INDEX IF NOT EXISTS job_search_events_user ON job_search_events (user_id) WHERE user_id IS NOT NULL;

-- ── Mô hình hình sao ────────────────────────────────────────────────────────
-- One dimension table of postings, three fact tables that point to it, one fact table of searches with the same industry, position,
-- province, level and source. No names, contacts or CVs of people, so Power BI Desktop can also read these views directly.
CREATE OR REPLACE VIEW bi_dim_job AS
SELECT d.job_id, jp.public_id, jp.title, d.kind, d.level, d.region, d.province_id, p.name AS province, d.industry_id, i.label AS industry,
  d.function_group_id, g.label AS function_group, d.function_id, f.label AS function, d.company_id, d.school_id, coalesce(c.name, s.name) AS owner_name,
  coalesce(d.openings, 0) AS openings, d.salary_mid,
  CASE WHEN d.salary_mid IS NULL THEN 'none' WHEN d.salary_mid < 10000000 THEN 'under_10' WHEN d.salary_mid < 15000000 THEN '10_15'
    WHEN d.salary_mid < 20000000 THEN '15_20' WHEN d.salary_mid < 30000000 THEN '20_30' ELSE '30_plus' END AS salary_band,
  -- Somebody on C-Co can open the applications: a school, or a company with an active member.
  (d.company_id IS NULL OR EXISTS (SELECT 1 FROM company_memberships m WHERE m.company_id = d.company_id AND m.status = 'active')) AS managed,
  (jp.deleted_at IS NULL AND jp.status = 'published' AND coalesce(jp.expires_at > now(), true)) AS on_show, d.published_at
FROM recruitment_job_dimensions d JOIN job_postings jp ON jp.id = d.job_id
LEFT JOIN companies c ON c.id = d.company_id LEFT JOIN schools s ON s.id = d.school_id LEFT JOIN provinces p ON p.id = d.province_id
LEFT JOIN job_industries i ON i.id = d.industry_id LEFT JOIN job_functions g ON g.id = d.function_group_id LEFT JOIN job_functions f ON f.id = d.function_id
WHERE NOT coalesce(c.is_sample, false);

-- One row per application: the day it was sent and how far it has got.
CREATE OR REPLACE VIEW bi_fact_application AS
SELECT a.id AS application_id, a.job_posting_id AS job_id, a.applied_at, a.channel AS source,
  CASE WHEN a.stage IN ('hired', 'rejected', 'withdrawn') THEN a.stage ELSE 'open' END AS outcome, m.valid, m.interviewed, m.offered, m.hired
FROM job_applications a CROSS JOIN LATERAL (
  SELECT count(*) FILTER (WHERE event_name = 'application_validated')::int AS valid, count(*) FILTER (WHERE event_name = 'interview_attended')::int AS interviewed,
    count(*) FILTER (WHERE event_name = 'offer_sent')::int AS offered, count(*) FILTER (WHERE event_name = 'candidate_hired')::int AS hired
  FROM application_milestones x WHERE x.application_id = a.id) m;

-- One row per posting, day, source and device.
CREATE OR REPLACE VIEW bi_fact_engagement AS
SELECT day, job_id, source, device, impressions, views, clicks, saves, shares, apply_clicks FROM analytics_daily;

-- One row per search. What was typed is left out: it may hold a name or a phone number, and only the report knows how many people typed it.
CREATE OR REPLACE VIEW bi_fact_search AS
SELECT id AS search_id, created_at AS searched_at, kind, industry_id, function_group_id, province_id, level, source, device, result_count, (result_count = 0)::int AS empty FROM job_search_events;

COMMIT;
