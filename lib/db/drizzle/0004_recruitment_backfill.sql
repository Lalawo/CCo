-- 0004_recruitment_backfill.sql
-- Copies legacy jobs / internships / candidates / applications into the v2 tables.
-- Read-only on legacy tables, idempotent (safe to re-run), nothing is deleted.
-- Take a backup first, then: psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f 0004_recruitment_backfill.sql
BEGIN;

-- Province text -> province_id (accent/spacing-insensitive, with common aliases).
CREATE TEMP TABLE _province_alias ON COMMIT DROP AS
  SELECT id, cc_slugify(name) AS key FROM provinces
  UNION ALL SELECT 26, unnest(ARRAY['ho-chi-minh','tp-ho-chi-minh','thanh-pho-ho-chi-minh','hcm','tphcm','sai-gon'])
  UNION ALL SELECT 1,  unnest(ARRAY['tp-ha-noi','thanh-pho-ha-noi'])
  UNION ALL SELECT 19, unnest(ARRAY['thua-thien-hue','tp-hue'])
  UNION ALL SELECT 20, unnest(ARRAY['tp-da-nang']);

-- 1. jobs -> job_postings
INSERT INTO job_postings (slug, kind, company_id, school_id, title, industry_id, province_id, address,
    employment_type, work_mode, salary_min_vnd, salary_max_vnd, salary_negotiable, description, requirements,
    status, source, published_at, legacy_job_id, created_at, updated_at)
SELECT cc_slugify(j.title) || '-j' || j.id, 'job',
    CASE WHEN c.id IS NOT NULL THEN j.company_id END,
    CASE WHEN c.id IS NULL THEN j.school_id END,
    j.title, i.id, pa.id, nullif(j.location, ''),
    CASE replace(lower(j.job_type), '-', '_')
      WHEN 'part_time' THEN 'part_time' WHEN 'contract' THEN 'contract' WHEN 'freelance' THEN 'freelance'
      WHEN 'internship' THEN 'internship' ELSE 'full_time' END,
    CASE WHEN lower(j.job_type) = 'remote' THEN 'remote' ELSE 'onsite' END,
    j.salary_min, CASE WHEN j.salary_max >= coalesce(j.salary_min, 0) THEN j.salary_max END,
    j.salary_min IS NULL AND j.salary_max IS NULL,
    j.description, j.requirements,
    CASE WHEN j.status = 'active' THEN 'published' WHEN j.status = 'draft' THEN 'draft' ELSE 'closed' END,
    CASE WHEN EXISTS (SELECT 1 FROM job_crawler_items ci WHERE ci.job_id = j.id) THEN 'crawler' ELSE 'direct' END,
    j.created_at, j.id, j.created_at, j.updated_at
FROM jobs j
LEFT JOIN companies c ON c.id = j.company_id
LEFT JOIN schools s ON s.id = j.school_id
LEFT JOIN job_industries i ON i.label = j.industry
LEFT JOIN LATERAL (SELECT id FROM _province_alias WHERE key = cc_slugify(j.province) LIMIT 1) pa ON true
WHERE (c.id IS NOT NULL OR s.id IS NOT NULL)          -- orphan rows are skipped, see report query below
ON CONFLICT (legacy_job_id) DO NOTHING;

-- 2. internships -> job_postings (employment track)
INSERT INTO job_postings (slug, kind, internship_track, company_id, title, industry_id, province_id, address,
    employment_type, level, salary_min_vnd, salary_negotiable, description, requirements,
    status, published_at, legacy_internship_id, created_at, updated_at)
SELECT cc_slugify(n.title) || '-i' || n.id, 'internship', 'employment', n.company_id, n.title, i.id, pa.id,
    nullif(n.location, ''), 'internship', 'intern', n.stipend, n.stipend IS NULL, n.description, n.requirements,
    CASE WHEN n.status = 'active' THEN 'published' WHEN n.status = 'draft' THEN 'draft' ELSE 'closed' END,
    n.created_at, n.id, n.created_at, n.updated_at
FROM internships n
JOIN companies c ON c.id = n.company_id
LEFT JOIN job_industries i ON i.label = n.industry
LEFT JOIN LATERAL (SELECT id FROM _province_alias WHERE key = cc_slugify(n.province) LIMIT 1) pa ON true
ON CONFLICT (legacy_internship_id) DO NOTHING;

-- 3. candidates -> users (unclaimed: auth_provider_id is NULL until first sign-in with the same e-mail)
INSERT INTO users (email, full_name, avatar_url, account_type, created_at)
SELECT DISTINCT ON (lower(c.email)) lower(c.email), c.full_name, c.avatar, 'candidate', c.created_at
FROM candidates c
WHERE NOT EXISTS (SELECT 1 FROM users u WHERE lower(u.email) = lower(c.email))
ORDER BY lower(c.email), c.id;

INSERT INTO candidate_profiles (user_id, legacy_candidate_id, headline, summary, years_experience,
    expected_salary_min_vnd, job_seeking_status, created_at)
SELECT u.id, c.id, c.current_title, c.bio, c.experience_years, c.salary_expectation,
    CASE WHEN c.status = 'active' THEN 'open' ELSE 'not_looking' END, c.created_at
FROM (SELECT DISTINCT ON (lower(email)) * FROM candidates ORDER BY lower(email), id) c
JOIN users u ON lower(u.email) = lower(c.email)
ON CONFLICT DO NOTHING;

INSERT INTO candidate_educations (profile_id, school_id, school_name, major, gpa)
SELECT p.id, s.id, coalesce(s.name, 'Chưa cập nhật'), c.major,
    CASE WHEN c.gpa ~ '^\d{1,2}(\.\d{1,2})?$' THEN c.gpa::numeric END
FROM candidates c
JOIN candidate_profiles p ON p.legacy_candidate_id = c.id
LEFT JOIN schools s ON s.id = c.school_id
WHERE c.major <> '' AND NOT EXISTS (SELECT 1 FROM candidate_educations e WHERE e.profile_id = p.id);

-- 4. candidates.skills ("React, Node.js, ...") -> skills + candidate_skills
WITH raw AS (
  SELECT p.id AS profile_id, trim(x) AS name
  FROM candidates c
  JOIN candidate_profiles p ON p.legacy_candidate_id = c.id
  CROSS JOIN LATERAL regexp_split_to_table(c.skills, '[,;]') x
  WHERE trim(x) <> '' AND length(trim(x)) <= 60 AND cc_slugify(x) <> ''
), ins AS (
  INSERT INTO skills (name, slug)
  SELECT DISTINCT ON (cc_slugify(name)) name, cc_slugify(name) FROM raw ORDER BY cc_slugify(name), name
  ON CONFLICT (slug) DO NOTHING RETURNING 1
)
SELECT count(*) FROM ins;

INSERT INTO candidate_skills (profile_id, skill_id)
SELECT DISTINCT p.id, s.id
FROM candidates c
JOIN candidate_profiles p ON p.legacy_candidate_id = c.id
CROSS JOIN LATERAL regexp_split_to_table(c.skills, '[,;]') x
JOIN skills s ON s.slug = cc_slugify(x)
WHERE cc_slugify(x) <> ''
ON CONFLICT DO NOTHING;

-- 5. applications -> job_applications (type decides which legacy table job_id points to)
INSERT INTO job_applications (job_posting_id, profile_id, stage, legacy_application_id, applied_at, updated_at)
SELECT jp.id, p.id,
    CASE a.status WHEN 'applied' THEN 'new' WHEN 'screening' THEN 'screening' WHEN 'interview' THEN 'interview'
      WHEN 'offer' THEN 'offer' WHEN 'hired' THEN 'hired' WHEN 'rejected' THEN 'rejected' ELSE 'new' END,
    a.id, a.applied_at, a.updated_at
FROM applications a
JOIN candidate_profiles p ON p.legacy_candidate_id = a.candidate_id
JOIN job_postings jp ON (a.type = 'internship' AND jp.legacy_internship_id = a.job_id)
                     OR (a.type <> 'internship' AND jp.legacy_job_id = a.job_id)
ORDER BY a.applied_at
ON CONFLICT DO NOTHING;

INSERT INTO application_events (application_id, event_type, to_stage, created_at)
SELECT ja.id, 'applied', 'new', ja.applied_at FROM job_applications ja
WHERE ja.legacy_application_id IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM application_events e WHERE e.application_id = ja.id);

-- 6. company_users -> users + company_memberships (first admin of each company becomes OWNER)
INSERT INTO users (email, full_name, account_type, created_at)
SELECT DISTINCT ON (lower(cu.email)) lower(cu.email), cu.full_name, 'employer', cu.created_at
FROM company_users cu
WHERE NOT EXISTS (SELECT 1 FROM users u WHERE lower(u.email) = lower(cu.email))
ORDER BY lower(cu.email), cu.id;

INSERT INTO company_memberships (company_id, user_id, role, status)
SELECT cu.company_id, u.id,
    CASE WHEN lower(cu.role) IN ('owner') THEN 'OWNER' WHEN lower(cu.role) IN ('admin','employer_admin') THEN 'ADMIN'
         WHEN lower(cu.role) IN ('hiring_manager') THEN 'HIRING_MANAGER' ELSE 'RECRUITER' END,
    CASE WHEN cu.status = 'active' THEN 'active' ELSE 'revoked' END
FROM company_users cu JOIN users u ON lower(u.email) = lower(cu.email)
ON CONFLICT DO NOTHING;

COMMIT;

-- ── Reconciliation report (run after the backfill; every "missing" number should be explained) ──
SELECT 'jobs' AS entity, (SELECT count(*) FROM jobs) AS legacy,
       (SELECT count(*) FROM job_postings WHERE legacy_job_id IS NOT NULL) AS migrated
UNION ALL SELECT 'internships', (SELECT count(*) FROM internships),
       (SELECT count(*) FROM job_postings WHERE legacy_internship_id IS NOT NULL)
UNION ALL SELECT 'candidates', (SELECT count(*) FROM candidates),
       (SELECT count(*) FROM candidate_profiles WHERE legacy_candidate_id IS NOT NULL)
UNION ALL SELECT 'applications', (SELECT count(*) FROM applications),
       (SELECT count(*) FROM job_applications WHERE legacy_application_id IS NOT NULL)
UNION ALL SELECT 'postings without province', NULL,
       (SELECT count(*) FROM job_postings WHERE province_id IS NULL)
UNION ALL SELECT 'postings without industry', NULL,
       (SELECT count(*) FROM job_postings WHERE industry_id IS NULL);
