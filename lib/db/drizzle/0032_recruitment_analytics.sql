-- 0032: thống kê tuyển dụng ba cấp (toàn hệ thống, từng doanh nghiệp, từng tin). Xem specs/10-thong-ke-tuyen-dung.md.
-- Only new tables, new columns with defaults and triggers; existing columns keep their meaning.
-- Triggers, not route code, write the history, so every path that changes a stage is counted the same way.
BEGIN;

-- ── Trạng thái chi tiết của hồ sơ ───────────────────────────────────────────
-- `stage` (7 bước) stays what screens and matching use; `status` (18 trạng thái) is the detailed state inside a stage.
ALTER TABLE job_applications ADD COLUMN IF NOT EXISTS status text;
ALTER TABLE job_applications ADD COLUMN IF NOT EXISTS status_changed_at timestamptz;
ALTER TABLE job_applications ADD COLUMN IF NOT EXISTS contacted_at timestamptz;
-- Kênh ứng viên đến từ: website, facebook, google… 'unknown' for applications sent before tracking.
ALTER TABLE job_applications ADD COLUMN IF NOT EXISTS channel text NOT NULL DEFAULT 'unknown';

CREATE OR REPLACE FUNCTION cc_status_stage(text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE
    WHEN $1 = 'applied' THEN 'new'
    WHEN $1 IN ('under_review', 'qualified', 'shortlisted') THEN 'screening'
    WHEN $1 IN ('interview_invited', 'interview_scheduled', 'interviewed', 'interview_passed') THEN 'interview'
    WHEN $1 IN ('offer_sent', 'offer_accepted') THEN 'offer'
    WHEN $1 IN ('hired', 'started', 'probation_passed', 'probation_failed') THEN 'hired'
    WHEN $1 IN ('rejected', 'interview_failed') THEN 'rejected'
    WHEN $1 IN ('withdrawn', 'offer_declined') THEN 'withdrawn' END
$$;
CREATE OR REPLACE FUNCTION cc_stage_status(text) RETURNS text LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE $1 WHEN 'new' THEN 'applied' WHEN 'screening' THEN 'under_review' WHEN 'interview' THEN 'interview_invited'
    WHEN 'offer' THEN 'offer_sent' ELSE $1 END
$$;
-- Order of the forward steps; NULL for the states that end an application.
CREATE OR REPLACE FUNCTION cc_status_rank(text) RETURNS integer LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE $1 WHEN 'applied' THEN 10 WHEN 'under_review' THEN 20 WHEN 'qualified' THEN 30 WHEN 'shortlisted' THEN 40
    WHEN 'interview_invited' THEN 50 WHEN 'interview_scheduled' THEN 55 WHEN 'interviewed' THEN 60 WHEN 'interview_passed' THEN 70
    WHEN 'offer_sent' THEN 80 WHEN 'offer_accepted' THEN 90 WHEN 'hired' THEN 100 WHEN 'started' THEN 110
    WHEN 'probation_passed' THEN 120 WHEN 'probation_failed' THEN 120 END
$$;

UPDATE job_applications SET status = cc_stage_status(stage) WHERE status IS NULL;
UPDATE job_applications a SET channel = 'facebook' WHERE source IS NOT NULL AND channel = 'unknown';
ALTER TABLE job_applications ALTER COLUMN status SET NOT NULL;
ALTER TABLE job_applications ALTER COLUMN status SET DEFAULT 'applied';
ALTER TABLE job_applications DROP CONSTRAINT IF EXISTS job_applications_status_check;
ALTER TABLE job_applications ADD CONSTRAINT job_applications_status_check CHECK (cc_status_stage(status) IS NOT NULL);

ALTER TABLE application_events DROP CONSTRAINT IF EXISTS application_events_type_check;
ALTER TABLE application_events ADD CONSTRAINT application_events_type_check
  CHECK (event_type IN ('applied','stage_changed','note','viewed','rated','withdrawn','interview_scheduled','status_changed','contacted'));

-- ── Lịch sử và mốc tuyển dụng ───────────────────────────────────────────────
-- Every change, never edited.
CREATE TABLE IF NOT EXISTS application_stage_history (
  id bigserial PRIMARY KEY,
  application_id bigint NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS application_stage_history_application ON application_stage_history (application_id, changed_at);
CREATE INDEX IF NOT EXISTS application_stage_history_time ON application_stage_history (changed_at);

-- What the KPIs count: one row per application and milestone, so saving a status twice never counts twice.
-- `inferred` marks a step that follows from a later one (an accepted offer was necessarily sent).
CREATE TABLE IF NOT EXISTS application_milestones (
  application_id bigint NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
  event_name text NOT NULL,
  event_id uuid NOT NULL DEFAULT gen_random_uuid(),
  reached_at timestamptz NOT NULL,
  inferred boolean NOT NULL DEFAULT false,
  PRIMARY KEY (application_id, event_name),
  CONSTRAINT application_milestones_name_check CHECK (event_name IN ('application_submitted','application_validated','application_rejected',
    'application_shortlisted','application_viewed','candidate_contacted','interview_invited','interview_confirmed','interview_attended',
    'interview_passed','interview_failed','offer_sent','offer_accepted','offer_declined','candidate_hired','candidate_started',
    'probation_passed','probation_failed','application_withdrawn'))
);
CREATE INDEX IF NOT EXISTS application_milestones_name_time ON application_milestones (event_name, reached_at);

CREATE OR REPLACE FUNCTION cc_milestone_rank(text) RETURNS integer LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE $1 WHEN 'application_validated' THEN 30 WHEN 'application_shortlisted' THEN 40 WHEN 'interview_invited' THEN 50
    WHEN 'interview_confirmed' THEN 50 WHEN 'interview_attended' THEN 60 WHEN 'interview_passed' THEN 70 WHEN 'offer_sent' THEN 80
    WHEN 'offer_accepted' THEN 90 WHEN 'candidate_hired' THEN 100 WHEN 'candidate_started' THEN 110
    WHEN 'probation_passed' THEN 120 WHEN 'probation_failed' THEN 120 END
$$;

-- Records what reaching `p_status` means. Steps are only inferred when they cannot have been skipped: a hire implies an accepted
-- offer, but it implies an interview only when the candidate had been invited to one.
CREATE OR REPLACE FUNCTION cc_reach_status(p_app bigint, p_status text, p_at timestamptz) RETURNS void LANGUAGE plpgsql AS $$
DECLARE
  v_rank integer := cc_status_rank(p_status);
  v_own  text := CASE p_status WHEN 'applied' THEN 'application_submitted' WHEN 'qualified' THEN 'application_validated'
    WHEN 'shortlisted' THEN 'application_shortlisted' WHEN 'interview_invited' THEN 'interview_invited' WHEN 'interview_scheduled' THEN 'interview_invited'
    WHEN 'interviewed' THEN 'interview_attended' WHEN 'interview_passed' THEN 'interview_passed' WHEN 'interview_failed' THEN 'interview_failed'
    WHEN 'offer_sent' THEN 'offer_sent' WHEN 'offer_accepted' THEN 'offer_accepted' WHEN 'offer_declined' THEN 'offer_declined'
    WHEN 'hired' THEN 'candidate_hired' WHEN 'started' THEN 'candidate_started' WHEN 'probation_passed' THEN 'probation_passed'
    WHEN 'probation_failed' THEN 'probation_failed' WHEN 'rejected' THEN 'application_rejected' WHEN 'withdrawn' THEN 'application_withdrawn' END;
  v_all  text[] := ARRAY[]::text[];
BEGIN
  IF p_status = 'interview_failed' THEN v_rank := 60; v_all := v_all || 'application_rejected'::text; END IF;
  IF p_status = 'offer_declined' THEN v_rank := 80; END IF;
  IF v_rank >= 30 THEN v_all := v_all || 'application_validated'::text; END IF;
  IF v_rank >= 40 THEN v_all := v_all || 'application_shortlisted'::text; END IF;
  IF v_rank BETWEEN 50 AND 70 THEN v_all := v_all || 'interview_invited'::text; END IF;
  IF v_rank BETWEEN 60 AND 70 THEN v_all := v_all || 'interview_attended'::text; END IF;
  IF v_rank >= 80 AND EXISTS (SELECT 1 FROM application_milestones WHERE application_id = p_app AND event_name = 'interview_invited') THEN
    v_all := v_all || ARRAY['interview_attended', 'interview_passed'];
  END IF;
  IF v_rank >= 80 THEN v_all := v_all || 'offer_sent'::text; END IF;
  IF v_rank >= 90 THEN v_all := v_all || 'offer_accepted'::text; END IF;
  IF v_rank >= 100 THEN v_all := v_all || 'candidate_hired'::text; END IF;
  IF v_rank >= 110 THEN v_all := v_all || 'candidate_started'::text; END IF;
  IF v_own IS NOT NULL THEN v_all := v_all || v_own; END IF;
  INSERT INTO application_milestones (application_id, event_name, reached_at, inferred)
    SELECT p_app, m, p_at, m IS DISTINCT FROM v_own FROM (SELECT DISTINCT unnest(v_all) AS m) x
    ON CONFLICT DO NOTHING;
END $$;

-- Keeps stage and status in step whichever of the two the caller sets.
CREATE OR REPLACE FUNCTION cc_application_status_before() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF NEW.stage <> 'new' AND NEW.status = 'applied' THEN NEW.status := cc_stage_status(NEW.stage); END IF;
    NEW.stage := cc_status_stage(NEW.status);
    NEW.status_changed_at := coalesce(NEW.status_changed_at, NEW.applied_at, now());
    RETURN NEW;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN NEW.stage := cc_status_stage(NEW.status);
  ELSIF NEW.stage IS DISTINCT FROM OLD.stage THEN NEW.status := cc_stage_status(NEW.stage);
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status AND NEW.status_changed_at IS NOT DISTINCT FROM OLD.status_changed_at THEN NEW.status_changed_at := now(); END IF;
  RETURN NEW;
END $$;
DROP TRIGGER IF EXISTS cc_application_status_before ON job_applications;
CREATE TRIGGER cc_application_status_before BEFORE INSERT OR UPDATE ON job_applications FOR EACH ROW EXECUTE FUNCTION cc_application_status_before();

CREATE OR REPLACE FUNCTION cc_application_status_after() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE v_old integer; v_new integer;
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO application_stage_history (application_id, to_status, changed_at) VALUES (NEW.id, NEW.status, NEW.status_changed_at);
    PERFORM cc_reach_status(NEW.id, 'applied', NEW.applied_at);
    IF NEW.status <> 'applied' THEN PERFORM cc_reach_status(NEW.id, NEW.status, NEW.status_changed_at); END IF;
    RETURN NULL;
  END IF;
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    INSERT INTO application_stage_history (application_id, from_status, to_status, changed_at) VALUES (NEW.id, OLD.status, NEW.status, NEW.status_changed_at);
    v_old := cc_status_rank(OLD.status); v_new := cc_status_rank(NEW.status);
    -- Moving back is a correction, so the later steps no longer count. Another interview round is not a correction.
    IF v_new < v_old AND NOT (OLD.stage = 'interview' AND NEW.stage = 'interview') THEN
      DELETE FROM application_milestones WHERE application_id = NEW.id AND cc_milestone_rank(event_name) > v_new;
    ELSIF OLD.status IN ('probation_passed', 'probation_failed') AND NEW.status IN ('probation_passed', 'probation_failed') THEN
      DELETE FROM application_milestones WHERE application_id = NEW.id AND event_name = OLD.status;
    END IF;
    -- An application that was closed by mistake and reopened is not a rejection or a withdrawal any more.
    IF v_old IS NULL THEN
      DELETE FROM application_milestones WHERE application_id = NEW.id
        AND event_name IN ('application_rejected', 'interview_failed', 'offer_declined', 'application_withdrawn');
    END IF;
    PERFORM cc_reach_status(NEW.id, NEW.status, NEW.status_changed_at);
  END IF;
  IF NEW.employer_viewed_at IS NOT NULL AND OLD.employer_viewed_at IS NULL THEN
    INSERT INTO application_milestones (application_id, event_name, reached_at) VALUES (NEW.id, 'application_viewed', NEW.employer_viewed_at) ON CONFLICT DO NOTHING;
  END IF;
  IF NEW.contacted_at IS NOT NULL AND OLD.contacted_at IS NULL THEN
    INSERT INTO application_milestones (application_id, event_name, reached_at) VALUES (NEW.id, 'candidate_contacted', NEW.contacted_at) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS cc_application_status_after ON job_applications;
CREATE TRIGGER cc_application_status_after AFTER INSERT OR UPDATE ON job_applications FOR EACH ROW EXECUTE FUNCTION cc_application_status_after();

CREATE OR REPLACE FUNCTION cc_interview_confirmed() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF NEW.candidate_confirmed_at IS NOT NULL THEN
    INSERT INTO application_milestones (application_id, event_name, reached_at) VALUES (NEW.application_id, 'interview_confirmed', NEW.candidate_confirmed_at) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS cc_interview_confirmed ON interviews;
CREATE TRIGGER cc_interview_confirmed AFTER INSERT OR UPDATE OF candidate_confirmed_at ON interviews FOR EACH ROW EXECUTE FUNCTION cc_interview_confirmed();

-- Lịch sử trạng thái tin: counts approvals, rejections, expiries and closings by the day they happened.
CREATE TABLE IF NOT EXISTS posting_status_history (
  id bigserial PRIMARY KEY,
  job_posting_id bigint NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL,
  changed_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS posting_status_history_posting ON posting_status_history (job_posting_id, changed_at);
CREATE INDEX IF NOT EXISTS posting_status_history_time ON posting_status_history (changed_at, to_status);
CREATE OR REPLACE FUNCTION cc_posting_status_history() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN INSERT INTO posting_status_history (job_posting_id, to_status) VALUES (NEW.id, NEW.status);
  ELSIF NEW.status IS DISTINCT FROM OLD.status THEN INSERT INTO posting_status_history (job_posting_id, from_status, to_status) VALUES (NEW.id, OLD.status, NEW.status);
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS cc_posting_status_history ON job_postings;
CREATE TRIGGER cc_posting_status_history AFTER INSERT OR UPDATE OF status ON job_postings FOR EACH ROW EXECUTE FUNCTION cc_posting_status_history();

-- ── Sự kiện hành vi trên tin (hiển thị, xem, click, lưu, chia sẻ, bấm ứng tuyển) ─────────
CREATE TABLE IF NOT EXISTS recruitment_events (
  id bigserial PRIMARY KEY,
  event_id uuid NOT NULL UNIQUE,
  event_name text NOT NULL,
  company_id integer REFERENCES companies(id) ON DELETE CASCADE,
  school_id integer REFERENCES schools(id) ON DELETE CASCADE,
  job_id bigint NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
  -- Account of a signed-in reader, otherwise only the random id of the browser.
  user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  session_id uuid,
  viewer_key text GENERATED ALWAYS AS (coalesce('u' || user_id::text, 's' || session_id::text)) STORED,
  source text NOT NULL DEFAULT 'unknown',
  device text NOT NULL DEFAULT 'unknown',
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT recruitment_events_name_check CHECK (event_name IN ('job_impression', 'job_view', 'job_click', 'job_save', 'job_share', 'apply_click')),
  CONSTRAINT recruitment_events_device_check CHECK (device IN ('mobile', 'tablet', 'desktop', 'unknown'))
);
CREATE INDEX IF NOT EXISTS recruitment_events_job ON recruitment_events (job_id, event_name, created_at);
CREATE INDEX IF NOT EXISTS recruitment_events_company_views ON recruitment_events (company_id, created_at) WHERE event_name = 'job_view';
CREATE INDEX IF NOT EXISTS recruitment_events_time ON recruitment_events (event_name, created_at);
CREATE INDEX IF NOT EXISTS recruitment_events_anonymous ON recruitment_events (session_id) WHERE user_id IS NULL;

-- Tổng theo ngày (giờ Việt Nam), cập nhật cùng lúc với sự kiện. Raw impressions can be purged without changing a report.
CREATE TABLE IF NOT EXISTS analytics_daily (
  day date NOT NULL,
  job_id bigint NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
  source text NOT NULL,
  device text NOT NULL,
  impressions integer NOT NULL DEFAULT 0,
  views integer NOT NULL DEFAULT 0,
  clicks integer NOT NULL DEFAULT 0,
  saves integer NOT NULL DEFAULT 0,
  shares integer NOT NULL DEFAULT 0,
  apply_clicks integer NOT NULL DEFAULT 0,
  PRIMARY KEY (day, job_id, source, device)
);
CREATE INDEX IF NOT EXISTS analytics_daily_job ON analytics_daily (job_id, day);

-- Ngày bắt đầu đo; reports say so instead of showing zero for earlier months.
CREATE TABLE IF NOT EXISTS analytics_meta (one boolean PRIMARY KEY DEFAULT true CHECK (one), tracking_since timestamptz NOT NULL DEFAULT now());
INSERT INTO analytics_meta DEFAULT VALUES ON CONFLICT DO NOTHING;

-- One log of every event in one shape, for looking up and checking any figure.
CREATE OR REPLACE VIEW recruitment_event_log AS
  SELECT event_id, event_name, company_id, school_id, job_id, NULL::bigint AS application_id, user_id, session_id, source, device, false AS inferred, created_at
    FROM recruitment_events
  UNION ALL
  SELECT m.event_id, m.event_name, jp.company_id, jp.school_id, a.job_posting_id, a.id, cp.user_id, NULL::uuid, a.channel, 'unknown', m.inferred, m.reached_at
    FROM application_milestones m JOIN job_applications a ON a.id = m.application_id JOIN job_postings jp ON jp.id = a.job_posting_id
    JOIN candidate_profiles cp ON cp.id = a.profile_id;

-- ── Phòng ban và chi phí tuyển dụng ─────────────────────────────────────────
CREATE TABLE IF NOT EXISTS company_departments (
  id serial PRIMARY KEY,
  company_id integer NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS company_departments_name ON company_departments (company_id, lower(name));
ALTER TABLE job_postings ADD COLUMN IF NOT EXISTS department_id integer REFERENCES company_departments(id) ON DELETE SET NULL;

CREATE TABLE IF NOT EXISTS recruitment_costs (
  id bigserial PRIMARY KEY,
  company_id integer NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  -- NULL: spent on hiring in general, not on one posting.
  job_posting_id bigint REFERENCES job_postings(id) ON DELETE SET NULL,
  category text NOT NULL,
  amount_vnd bigint NOT NULL,
  spent_on date NOT NULL,
  note text,
  created_by bigint REFERENCES users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT recruitment_costs_category_check CHECK (category IN ('posting', 'advertising', 'agency', 'event', 'referral', 'other')),
  CONSTRAINT recruitment_costs_amount_check CHECK (amount_vnd > 0)
);
CREATE INDEX IF NOT EXISTS recruitment_costs_company ON recruitment_costs (company_id, spent_on);

-- ── Dữ liệu đã có: dựng lại lịch sử từ nhật ký hồ sơ ────────────────────────
UPDATE job_applications a SET status_changed_at = coalesce(
  (SELECT max(e.created_at) FROM application_events e WHERE e.application_id = a.id AND e.to_stage = a.stage), a.applied_at)
  WHERE status_changed_at IS NULL;

DO $$
DECLARE r record;
BEGIN
  IF EXISTS (SELECT 1 FROM application_stage_history) THEN RETURN; END IF;
  FOR r IN SELECT id, applied_at FROM job_applications LOOP
    PERFORM cc_reach_status(r.id, 'applied', r.applied_at);
    INSERT INTO application_stage_history (application_id, to_status, changed_at) VALUES (r.id, 'applied', r.applied_at);
  END LOOP;
  FOR r IN
    SELECT e.application_id, cc_stage_status(e.from_stage) AS f, e.created_at,
      CASE WHEN e.event_type = 'interview_scheduled' AND e.to_stage = 'interview' THEN 'interview_scheduled' ELSE cc_stage_status(e.to_stage) END AS t
    FROM application_events e WHERE e.to_stage IS NOT NULL AND e.event_type <> 'applied' AND e.to_stage IS DISTINCT FROM e.from_stage ORDER BY e.created_at, e.id
  LOOP
    INSERT INTO application_stage_history (application_id, from_status, to_status, changed_at) VALUES (r.application_id, r.f, r.t, r.created_at);
    IF cc_status_rank(r.t) < cc_status_rank(r.f) THEN
      DELETE FROM application_milestones WHERE application_id = r.application_id AND cc_milestone_rank(event_name) > cc_status_rank(r.t);
    END IF;
    IF cc_status_rank(r.f) IS NULL THEN
      DELETE FROM application_milestones WHERE application_id = r.application_id AND event_name IN ('application_rejected', 'application_withdrawn');
    END IF;
    PERFORM cc_reach_status(r.application_id, r.t, r.created_at);
  END LOOP;
  -- Applications whose current stage never reached the log.
  FOR r IN SELECT id, status, status_changed_at FROM job_applications LOOP PERFORM cc_reach_status(r.id, r.status, r.status_changed_at); END LOOP;
  INSERT INTO application_milestones (application_id, event_name, reached_at)
    SELECT id, 'application_viewed', employer_viewed_at FROM job_applications WHERE employer_viewed_at IS NOT NULL ON CONFLICT DO NOTHING;
  INSERT INTO application_milestones (application_id, event_name, reached_at)
    SELECT application_id, 'interview_confirmed', min(candidate_confirmed_at) FROM interviews WHERE candidate_confirmed_at IS NOT NULL GROUP BY 1 ON CONFLICT DO NOTHING;
  -- Postings: only the dates that were recorded.
  INSERT INTO posting_status_history (job_posting_id, to_status, changed_at) SELECT id, 'draft', created_at FROM job_postings;
  INSERT INTO posting_status_history (job_posting_id, from_status, to_status, changed_at)
    SELECT id, 'pending_review', CASE WHEN status = 'rejected' THEN 'rejected' ELSE 'published' END, moderated_at FROM job_postings WHERE moderated_at IS NOT NULL;
  -- Saved jobs carry their own date.
  INSERT INTO recruitment_events (event_id, event_name, company_id, school_id, job_id, user_id, created_at)
    SELECT gen_random_uuid(), 'job_save', jp.company_id, jp.school_id, jp.id, s.user_id, s.created_at FROM saved_jobs s JOIN job_postings jp ON jp.id = s.job_posting_id;
  INSERT INTO analytics_daily (day, job_id, source, device, saves)
    SELECT (created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date, job_id, source, device, count(*) FROM recruitment_events WHERE event_name = 'job_save' GROUP BY 1, 2, 3, 4
    ON CONFLICT (day, job_id, source, device) DO UPDATE SET saves = excluded.saves;
END $$;

COMMIT;
