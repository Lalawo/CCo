-- 0034: thống kê theo ngành, vị trí, địa điểm (specs/10-thong-ke-tuyen-dung.md, phần E). Only a new view, a new table and an index.
BEGIN;

-- ── Chiều phân tích của từng tin ────────────────────────────────────────────
-- One row per posting: the only place that decides which industry, position and location a posting belongs to.
-- Reports join it to the existing events and milestones, so there is no second set of figures to keep in step.
CREATE OR REPLACE VIEW recruitment_job_dimensions AS
SELECT x.job_id, x.company_id, x.school_id, x.kind, x.level, x.province_id, p.region, x.openings, x.published_at,
  x.industry_id, x.industry_inferred, f.id AS function_id, coalesce(f.parent_id, f.id) AS function_group_id,
  -- VND a month. A posting that only gives one end of its range counts with that end.
  CASE WHEN x.salary_negotiable THEN NULL ELSE coalesce((x.salary_min_vnd + x.salary_max_vnd) / 2, x.salary_min_vnd, x.salary_max_vnd) END AS salary_mid,
  CASE WHEN x.salary_negotiable THEN NULL ELSE coalesce(x.salary_min_vnd, x.salary_max_vnd) END AS salary_low,
  CASE WHEN x.salary_negotiable THEN NULL ELSE coalesce(x.salary_max_vnd, x.salary_min_vnd) END AS salary_high
FROM (
  SELECT jp.id AS job_id, jp.company_id, jp.school_id, jp.kind, jp.level, jp.province_id, jp.headcount AS openings, jp.published_at, jp.job_function_id,
    jp.salary_negotiable, jp.salary_min_vnd, jp.salary_max_vnd,
    -- A posting without its own industry takes the one of the company, and is marked so.
    coalesce(jp.industry_id, c.industry_id) AS industry_id, (jp.industry_id IS NULL AND c.industry_id IS NOT NULL) AS industry_inferred
  FROM job_postings jp LEFT JOIN companies c ON c.id = jp.company_id
) x
LEFT JOIN job_industries i ON i.id = x.industry_id
LEFT JOIN job_functions f ON f.id = coalesce(x.job_function_id, i.default_job_function_id)
LEFT JOIN provinces p ON p.id = x.province_id;

CREATE INDEX IF NOT EXISTS job_postings_published_at ON job_postings (published_at);

-- ── Phạm vi phòng ban của người phụ trách ───────────────────────────────────
-- A hiring manager with rows here only sees the reports of these departments. Without rows nothing changes for them.
CREATE TABLE IF NOT EXISTS company_membership_departments (
  membership_id bigint NOT NULL REFERENCES company_memberships(id) ON DELETE CASCADE,
  department_id integer NOT NULL REFERENCES company_departments(id) ON DELETE CASCADE,
  PRIMARY KEY (membership_id, department_id)
);

COMMIT;
