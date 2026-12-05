-- Recruitment v2, step 4: one catalogue.
-- Screens and tools that still use the legacy tables (home page lists, public search, school pages,
-- job crawler, admin post form) and the v2 screens must show the same postings. Until every reader is
-- moved to job_postings, the two are kept in step by triggers:
--   jobs / internships  -> job_postings   (crawler-approved and admin-created postings reach v2 search)
--   job_postings        -> jobs / internships (employer and school postings reach the legacy lists)
-- pg_trigger_depth() stops the two directions from echoing each other. Additive; safe to re-run.
BEGIN;

CREATE OR REPLACE FUNCTION cc_province_id(text) RETURNS smallint LANGUAGE sql STABLE AS $$
  SELECT id FROM provinces WHERE name = $1 OR slug = cc_slugify($1) ORDER BY (name = $1) DESC LIMIT 1
$$;

-- ── legacy -> v2 ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION cc_sync_job_to_posting() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_company integer := (SELECT id FROM companies WHERE id = NEW.company_id);
  v_school  integer := CASE WHEN v_company IS NULL THEN (SELECT id FROM schools WHERE id = NEW.school_id) END;
  v_status  text := CASE WHEN NEW.status = 'active' THEN 'published' WHEN NEW.status = 'draft' THEN 'draft' ELSE 'closed' END;
BEGIN
  IF pg_trigger_depth() > 1 THEN RETURN NEW; END IF;
  IF v_company IS NULL AND v_school IS NULL THEN RETURN NEW; END IF;  -- a posting needs an owner
  UPDATE job_postings SET
      title = NEW.title, description = NEW.description, requirements = NEW.requirements,
      address = nullif(NEW.location, ''), province_id = coalesce(cc_province_id(NEW.province), province_id),
      industry_id = coalesce((SELECT id FROM job_industries WHERE label = NEW.industry), industry_id),
      salary_min_vnd = NEW.salary_min,
      salary_max_vnd = CASE WHEN NEW.salary_max >= coalesce(NEW.salary_min, 0) THEN NEW.salary_max END,
      salary_negotiable = NEW.salary_min IS NULL AND NEW.salary_max IS NULL,
      -- never override a moderation or expiry state with the legacy "active"
      status = CASE WHEN status IN ('pending_review', 'rejected', 'expired') AND v_status = 'published' THEN status ELSE v_status END,
      published_at = CASE WHEN v_status = 'published' THEN coalesce(published_at, now()) ELSE published_at END,
      updated_at = now()
    WHERE legacy_job_id = NEW.id;
  IF NOT FOUND THEN
    INSERT INTO job_postings (slug, kind, company_id, school_id, title, industry_id, province_id, address,
        employment_type, work_mode, salary_min_vnd, salary_max_vnd, salary_negotiable, description, requirements,
        status, source, published_at, legacy_job_id, created_at)
    VALUES (cc_slugify(NEW.title) || '-j' || NEW.id, 'job', v_company, v_school, NEW.title,
        (SELECT id FROM job_industries WHERE label = NEW.industry), cc_province_id(NEW.province), nullif(NEW.location, ''),
        CASE replace(lower(NEW.job_type), '-', '_') WHEN 'part_time' THEN 'part_time' WHEN 'contract' THEN 'contract'
          WHEN 'freelance' THEN 'freelance' ELSE 'full_time' END,
        CASE WHEN lower(NEW.job_type) = 'remote' THEN 'remote' ELSE 'onsite' END,
        NEW.salary_min, CASE WHEN NEW.salary_max >= coalesce(NEW.salary_min, 0) THEN NEW.salary_max END,
        NEW.salary_min IS NULL AND NEW.salary_max IS NULL, NEW.description, NEW.requirements, v_status,
        CASE WHEN EXISTS (SELECT 1 FROM job_crawler_items ci WHERE ci.job_id = NEW.id) THEN 'crawler' ELSE 'direct' END,
        CASE WHEN v_status = 'published' THEN NEW.created_at END, NEW.id, NEW.created_at)
    ON CONFLICT (legacy_job_id) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS cc_jobs_sync ON jobs;
CREATE TRIGGER cc_jobs_sync AFTER INSERT OR UPDATE ON jobs FOR EACH ROW EXECUTE FUNCTION cc_sync_job_to_posting();

CREATE OR REPLACE FUNCTION cc_sync_job_delete() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF pg_trigger_depth() > 1 THEN RETURN OLD; END IF;
  -- Soft delete keeps applications readable.
  UPDATE job_postings SET deleted_at = coalesce(deleted_at, now()), status = CASE WHEN status = 'published' THEN 'closed' ELSE status END, legacy_job_id = NULL
    WHERE legacy_job_id = OLD.id;
  RETURN OLD;
END $$;
DROP TRIGGER IF EXISTS cc_jobs_sync_delete ON jobs;
CREATE TRIGGER cc_jobs_sync_delete AFTER DELETE ON jobs FOR EACH ROW EXECUTE FUNCTION cc_sync_job_delete();

CREATE OR REPLACE FUNCTION cc_sync_internship_to_posting() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_status text := CASE WHEN NEW.status = 'active' THEN 'published' WHEN NEW.status = 'draft' THEN 'draft' ELSE 'closed' END;
BEGIN
  IF pg_trigger_depth() > 1 THEN RETURN NEW; END IF;
  IF NOT EXISTS (SELECT 1 FROM companies WHERE id = NEW.company_id) THEN RETURN NEW; END IF;
  UPDATE job_postings SET
      title = NEW.title, description = NEW.description, requirements = NEW.requirements, address = nullif(NEW.location, ''),
      province_id = coalesce(cc_province_id(NEW.province), province_id),
      industry_id = coalesce((SELECT id FROM job_industries WHERE label = NEW.industry), industry_id),
      salary_min_vnd = NEW.stipend, salary_negotiable = NEW.stipend IS NULL,
      status = CASE WHEN status IN ('pending_review', 'rejected', 'expired') AND v_status = 'published' THEN status ELSE v_status END,
      published_at = CASE WHEN v_status = 'published' THEN coalesce(published_at, now()) ELSE published_at END,
      updated_at = now()
    WHERE legacy_internship_id = NEW.id;
  IF NOT FOUND THEN
    INSERT INTO job_postings (slug, kind, internship_track, company_id, title, industry_id, province_id, address,
        employment_type, level, salary_min_vnd, salary_negotiable, description, requirements, status, published_at,
        legacy_internship_id, created_at)
    VALUES (cc_slugify(NEW.title) || '-i' || NEW.id, 'internship', 'employment', NEW.company_id, NEW.title,
        (SELECT id FROM job_industries WHERE label = NEW.industry), cc_province_id(NEW.province), nullif(NEW.location, ''),
        'internship', 'intern', NEW.stipend, NEW.stipend IS NULL, NEW.description, NEW.requirements, v_status,
        CASE WHEN v_status = 'published' THEN NEW.created_at END, NEW.id, NEW.created_at)
    ON CONFLICT (legacy_internship_id) DO NOTHING;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS cc_internships_sync ON internships;
CREATE TRIGGER cc_internships_sync AFTER INSERT OR UPDATE ON internships FOR EACH ROW EXECUTE FUNCTION cc_sync_internship_to_posting();

-- ── v2 -> legacy ────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION cc_sync_posting_to_legacy() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE
  v_live     boolean := NEW.status = 'published' AND NEW.deleted_at IS NULL;
  v_status   text := CASE WHEN NEW.status = 'published' AND NEW.deleted_at IS NULL THEN 'active' ELSE 'closed' END;
  v_province text := coalesce((SELECT name FROM provinces WHERE id = NEW.province_id), '');
  v_industry text := coalesce((SELECT label FROM job_industries WHERE id = NEW.industry_id), '');
  v_location text := coalesce(nullif(NEW.address, ''), nullif((SELECT name FROM provinces WHERE id = NEW.province_id), ''), 'Chưa cập nhật');
  v_id       integer;
BEGIN
  IF pg_trigger_depth() > 1 THEN RETURN NEW; END IF;
  IF NEW.kind = 'internship' AND NEW.company_id IS NOT NULL THEN
    IF NEW.legacy_internship_id IS NOT NULL THEN
      UPDATE internships SET title = NEW.title, location = v_location, province = v_province, industry = v_industry,
          duration = coalesce(NEW.duration_weeks || ' tuần', duration), stipend = NEW.salary_min_vnd::integer,
          description = NEW.description, requirements = NEW.requirements, status = v_status, updated_at = now()
        WHERE id = NEW.legacy_internship_id;
    ELSIF v_live THEN
      INSERT INTO internships (title, company_id, location, province, industry, duration, stipend, description, requirements, status)
      VALUES (NEW.title, NEW.company_id, v_location, v_province, v_industry, coalesce(NEW.duration_weeks || ' tuần', 'Thỏa thuận'),
          NEW.salary_min_vnd::integer, NEW.description, NEW.requirements, 'active') RETURNING id INTO v_id;
      UPDATE job_postings SET legacy_internship_id = v_id WHERE id = NEW.id;
    END IF;
  ELSIF NEW.kind = 'job' THEN
    IF NEW.legacy_job_id IS NOT NULL THEN
      UPDATE jobs SET title = NEW.title, location = v_location, province = v_province, industry = v_industry,
          salary_min = NEW.salary_min_vnd::integer, salary_max = NEW.salary_max_vnd::integer,
          description = NEW.description, requirements = NEW.requirements, status = v_status, updated_at = now()
        WHERE id = NEW.legacy_job_id;
    ELSIF v_live THEN
      INSERT INTO jobs (title, company_id, school_id, location, province, industry, job_type, salary_min, salary_max, description, requirements, status)
      VALUES (NEW.title, NEW.company_id, NEW.school_id, v_location, v_province, v_industry,
          CASE WHEN NEW.work_mode = 'remote' THEN 'remote' WHEN NEW.employment_type = 'part_time' THEN 'part-time'
            WHEN NEW.employment_type IN ('contract', 'freelance', 'seasonal') THEN 'contract' ELSE 'full-time' END,
          NEW.salary_min_vnd::integer, NEW.salary_max_vnd::integer, NEW.description, NEW.requirements, 'active') RETURNING id INTO v_id;
      UPDATE job_postings SET legacy_job_id = v_id WHERE id = NEW.id;
    END IF;
  END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS cc_postings_sync ON job_postings;
CREATE TRIGGER cc_postings_sync AFTER INSERT OR UPDATE OF status, deleted_at, title, description, requirements, address,
    province_id, industry_id, salary_min_vnd, salary_max_vnd, duration_weeks, expires_at
  ON job_postings FOR EACH ROW EXECUTE FUNCTION cc_sync_posting_to_legacy();

-- Postings created in v2 before this migration get their legacy row now.
UPDATE job_postings SET status = status
  WHERE status = 'published' AND deleted_at IS NULL AND legacy_job_id IS NULL AND legacy_internship_id IS NULL
    AND (kind = 'job' OR company_id IS NOT NULL);

COMMIT;
