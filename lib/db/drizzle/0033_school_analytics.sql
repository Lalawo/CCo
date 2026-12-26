-- 0033: thống kê của trường (specs/10-thong-ke-tuyen-dung.md, phần C). Only a new table and a trigger.
-- Mốc tư vấn tuyển sinh: when each step was first reached, so a lead that later drops out still counts for the steps it passed.
BEGIN;

CREATE TABLE IF NOT EXISTS admission_inquiry_milestones (
  inquiry_id integer NOT NULL REFERENCES admission_inquiries(id) ON DELETE CASCADE,
  stage text NOT NULL,
  reached_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (inquiry_id, stage),
  CONSTRAINT admission_inquiry_milestones_stage_check CHECK (stage IN ('new', 'contacted', 'appointment', 'applied', 'admitted', 'enrolled', 'dropped'))
);

CREATE OR REPLACE FUNCTION cc_inquiry_rank(text) RETURNS integer LANGUAGE sql IMMUTABLE AS $$
  SELECT CASE $1 WHEN 'new' THEN 1 WHEN 'contacted' THEN 2 WHEN 'appointment' THEN 3 WHEN 'applied' THEN 4 WHEN 'admitted' THEN 5 WHEN 'enrolled' THEN 6 END
$$;

CREATE OR REPLACE FUNCTION cc_inquiry_milestones() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO admission_inquiry_milestones (inquiry_id, stage, reached_at) VALUES (NEW.id, 'new', NEW.created_at) ON CONFLICT DO NOTHING;
  END IF;
  IF TG_OP = 'INSERT' OR NEW.stage IS DISTINCT FROM OLD.stage THEN
    -- Moving back is a correction; a lead that is picked up again has not dropped out.
    DELETE FROM admission_inquiry_milestones WHERE inquiry_id = NEW.id AND NEW.stage <> 'dropped' AND (stage = 'dropped' OR cc_inquiry_rank(stage) > cc_inquiry_rank(NEW.stage));
    INSERT INTO admission_inquiry_milestones (inquiry_id, stage) VALUES (NEW.id, NEW.stage) ON CONFLICT DO NOTHING;
    -- Contact and application necessarily came before a later step. An appointment is optional, so it is never assumed.
    INSERT INTO admission_inquiry_milestones (inquiry_id, stage)
      SELECT NEW.id, s FROM unnest(ARRAY['contacted', 'applied', 'admitted']) s WHERE cc_inquiry_rank(s) < cc_inquiry_rank(NEW.stage) ON CONFLICT DO NOTHING;
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS cc_inquiry_milestones ON admission_inquiries;
CREATE TRIGGER cc_inquiry_milestones AFTER INSERT OR UPDATE OF stage ON admission_inquiries FOR EACH ROW EXECUTE FUNCTION cc_inquiry_milestones();

-- Existing questions: only the current step and what it implies are known.
INSERT INTO admission_inquiry_milestones (inquiry_id, stage, reached_at) SELECT id, 'new', created_at FROM admission_inquiries ON CONFLICT DO NOTHING;
INSERT INTO admission_inquiry_milestones (inquiry_id, stage, reached_at) SELECT id, stage, updated_at FROM admission_inquiries ON CONFLICT DO NOTHING;
INSERT INTO admission_inquiry_milestones (inquiry_id, stage, reached_at)
  SELECT i.id, s, i.updated_at FROM admission_inquiries i, unnest(ARRAY['contacted', 'applied', 'admitted']) s WHERE cc_inquiry_rank(s) < cc_inquiry_rank(i.stage) ON CONFLICT DO NOTHING;
INSERT INTO admission_inquiry_milestones (inquiry_id, stage, reached_at) SELECT id, 'contacted', replied_at FROM admission_inquiries WHERE replied_at IS NOT NULL ON CONFLICT DO NOTHING;

COMMIT;
