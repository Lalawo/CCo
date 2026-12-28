-- Chỉ mục cho các danh sách đọc bảng cũ (jobs, internships, applications). Trước đây ba bảng này chỉ có khóa chính,
-- nên trang quản trị doanh nghiệp phải đọc toàn bộ bảng jobs một lần cho mỗi doanh nghiệp để đếm tin đang tuyển.
BEGIN;
CREATE INDEX IF NOT EXISTS jobs_company_status ON jobs (company_id, status);
CREATE INDEX IF NOT EXISTS jobs_status_created ON jobs (status, created_at DESC);
CREATE INDEX IF NOT EXISTS internships_company ON internships (company_id);
CREATE INDEX IF NOT EXISTS internships_status_created ON internships (status, created_at);
CREATE INDEX IF NOT EXISTS applications_job ON applications (job_id);
CREATE INDEX IF NOT EXISTS applications_candidate ON applications (candidate_id);
COMMIT;
