-- Trang có sẵn (CareerViet, VietnamWorks) được nạp lại mỗi lần mở màn hình, nên khi xóa phải ghi nhớ. Chỉ thêm mới.
alter table job_crawler_sources add column if not exists removed_at timestamptz;
