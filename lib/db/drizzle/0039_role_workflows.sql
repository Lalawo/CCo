-- Hoàn thiện quy trình từng vai trò: tệp CV của ứng viên, nhắn tin trong đơn ứng tuyển, đổi và hủy lịch phỏng vấn,
-- báo cáo tin đáng ngờ, email báo việc quan trọng, lý do khóa tài khoản. Chỉ thêm, không xóa dữ liệu.
BEGIN;

-- ── Tệp CV (PDF, DOCX): riêng tư, chỉ chủ hồ sơ và bên nhận đơn ứng tuyển đọc được ──
CREATE TABLE IF NOT EXISTS resume_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  profile_id bigint NOT NULL REFERENCES candidate_profiles(id) ON DELETE CASCADE,
  filename text NOT NULL,
  content_type text NOT NULL,
  size integer NOT NULL,
  data bytea NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT resume_files_type_check CHECK (content_type IN ('application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document')),
  CONSTRAINT resume_files_size_check CHECK (size BETWEEN 1 AND 5242880)
);
CREATE INDEX IF NOT EXISTS resume_files_profile ON resume_files (profile_id, created_at DESC);
ALTER TABLE resumes ADD COLUMN IF NOT EXISTS file_id uuid REFERENCES resume_files(id) ON DELETE SET NULL;
-- Tệp đã gửi kèm đơn được giữ lại dù ứng viên xóa CV khỏi danh sách của mình.
ALTER TABLE job_applications ADD COLUMN IF NOT EXISTS resume_file_id uuid REFERENCES resume_files(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS job_applications_resume_file ON job_applications (resume_file_id) WHERE resume_file_id IS NOT NULL;

-- ── Tin nhắn hai chiều trong một đơn ứng tuyển ──
CREATE TABLE IF NOT EXISTS application_messages (
  id bigserial PRIMARY KEY,
  application_id bigint NOT NULL REFERENCES job_applications(id) ON DELETE CASCADE,
  sender_user_id bigint REFERENCES users(id) ON DELETE SET NULL,
  side text NOT NULL,
  body text NOT NULL,
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT application_messages_side_check CHECK (side IN ('candidate', 'employer')),
  CONSTRAINT application_messages_body_check CHECK (char_length(body) BETWEEN 1 AND 2000)
);
CREATE INDEX IF NOT EXISTS application_messages_application ON application_messages (application_id, id);
CREATE INDEX IF NOT EXISTS application_messages_unread ON application_messages (application_id, side) WHERE read_at IS NULL;

-- ── Phỏng vấn: ứng viên từ chối hoặc xin đổi giờ, bên tuyển dụng đổi giờ hoặc hủy ──
ALTER TABLE interviews ADD COLUMN IF NOT EXISTS candidate_response text;
ALTER TABLE interviews ADD COLUMN IF NOT EXISTS candidate_note text;
ALTER TABLE interviews ADD COLUMN IF NOT EXISTS candidate_responded_at timestamptz;
ALTER TABLE interviews ADD COLUMN IF NOT EXISTS cancel_reason text;
ALTER TABLE interviews DROP CONSTRAINT IF EXISTS interviews_candidate_response_check;
ALTER TABLE interviews ADD CONSTRAINT interviews_candidate_response_check CHECK (candidate_response IS NULL OR candidate_response IN ('confirmed', 'reschedule', 'declined'));
UPDATE interviews SET candidate_response = 'confirmed', candidate_responded_at = candidate_confirmed_at WHERE candidate_confirmed_at IS NOT NULL AND candidate_response IS NULL;
ALTER TABLE application_events DROP CONSTRAINT IF EXISTS application_events_type_check;
ALTER TABLE application_events ADD CONSTRAINT application_events_type_check
  CHECK (event_type IN ('applied','stage_changed','note','viewed','rated','withdrawn','interview_scheduled','status_changed','contacted','interview_changed','interview_answered'));

-- ── Báo cáo tin tuyển dụng đáng ngờ ──
CREATE TABLE IF NOT EXISTS posting_reports (
  id bigserial PRIMARY KEY,
  job_posting_id bigint NOT NULL REFERENCES job_postings(id) ON DELETE CASCADE,
  reporter_user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  reason text NOT NULL,
  detail text,
  status text NOT NULL DEFAULT 'open',
  resolution_note text,
  resolved_by bigint REFERENCES users(id) ON DELETE SET NULL,
  resolved_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT posting_reports_reason_check CHECK (reason IN ('fee', 'fake', 'wrong_info', 'closed', 'discrimination', 'other')),
  CONSTRAINT posting_reports_status_check CHECK (status IN ('open', 'dismissed', 'taken_down'))
);
CREATE UNIQUE INDEX IF NOT EXISTS posting_reports_one_open ON posting_reports (job_posting_id, reporter_user_id) WHERE status = 'open';
CREATE INDEX IF NOT EXISTS posting_reports_queue ON posting_reports (status, created_at);

-- ── Email báo việc quan trọng. Thông báo cũ được coi là đã xử lý để không gửi dồn khi vừa nâng cấp ──
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = current_schema() AND table_name = 'notifications' AND column_name = 'emailed_at') THEN
    ALTER TABLE notifications ADD COLUMN emailed_at timestamptz;
    UPDATE notifications SET emailed_at = created_at;
  END IF;
END $$;
CREATE INDEX IF NOT EXISTS notifications_to_email ON notifications (created_at) WHERE emailed_at IS NULL AND read_at IS NULL;
ALTER TABLE notification_preferences ADD COLUMN IF NOT EXISTS important_email boolean NOT NULL DEFAULT true;

-- ── Quản trị: lý do khóa tài khoản và chỉ mục cho màn hình nhật ký ──
ALTER TABLE users ADD COLUMN IF NOT EXISTS suspended_reason text;
CREATE INDEX IF NOT EXISTS audit_logs_created ON audit_logs (created_at DESC);
CREATE INDEX IF NOT EXISTS audit_logs_actor ON audit_logs (actor_user_id, created_at DESC);
COMMIT;
