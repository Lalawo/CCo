-- Chỉ mục cho báo cáo thống kê: mọi báo cáo đều lọc theo khoảng thời gian rồi nối sang tin tuyển dụng. Các cột cần đọc nằm sẵn trong
-- chỉ mục, nên không phải mở từng dòng của những bảng lớn nhất. Trước đây lọc hồ sơ theo ngày nộp phải đọc cả bảng.
BEGIN;
CREATE INDEX IF NOT EXISTS recruitment_events_views ON recruitment_events (created_at) INCLUDE (job_id, viewer_key, source) WHERE event_name = 'job_view';
CREATE INDEX IF NOT EXISTS application_milestones_time ON application_milestones (reached_at) INCLUDE (application_id, event_name);
CREATE INDEX IF NOT EXISTS job_applications_applied ON job_applications (applied_at) INCLUDE (job_posting_id, profile_id, channel);
CREATE INDEX IF NOT EXISTS companies_sample ON companies (id) WHERE is_sample;
COMMIT;
