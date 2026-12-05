-- Recruitment v2, step 3: moderation feedback, engagement (streak, referral), expiry sweep index.
-- Additive only. Safe to re-run.
BEGIN;

ALTER TABLE job_postings ADD COLUMN IF NOT EXISTS moderation_note text;
ALTER TABLE job_postings ADD COLUMN IF NOT EXISTS moderated_at timestamptz;

ALTER TABLE users ADD COLUMN IF NOT EXISTS last_active_on date;
ALTER TABLE users ADD COLUMN IF NOT EXISTS streak_days integer NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS best_streak_days integer NOT NULL DEFAULT 0;
ALTER TABLE users ADD COLUMN IF NOT EXISTS referral_code text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS referred_by bigint REFERENCES users(id) ON DELETE SET NULL;
CREATE UNIQUE INDEX IF NOT EXISTS users_referral_code_unique ON users (referral_code);
CREATE INDEX IF NOT EXISTS users_referred_by ON users (referred_by) WHERE referred_by IS NOT NULL;

-- Lets the expiry sweep find due postings without scanning the feed.
CREATE INDEX IF NOT EXISTS job_postings_expiry_due ON job_postings (expires_at)
  WHERE status = 'published' AND expires_at IS NOT NULL;
-- Moderation queue.
CREATE INDEX IF NOT EXISTS job_postings_pending_review ON job_postings (created_at) WHERE status = 'pending_review';

COMMIT;
