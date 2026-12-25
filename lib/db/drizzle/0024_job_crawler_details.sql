-- Thu thập đầy đủ thông tin của tin và logo công ty. Chỉ thêm mới.
-- Logo được lưu tại đây để trang không phụ thuộc vào máy chủ ảnh của nguồn.
create table if not exists company_logos (
  company_id integer primary key references companies(id) on delete cascade,
  content_type text not null,
  data bytea not null,
  source_url text not null,
  fetched_at timestamptz not null default now()
);
-- Để trống nghĩa là tin được lấy trước khi có tính năng này, và lượt chạy sau sẽ đọc lại để bổ sung.
alter table job_crawler_items add column if not exists details_at timestamptz;
alter table job_crawler_runs add column if not exists enriched integer not null default 0;
alter table job_crawler_runs add column if not exists logos integer not null default 0;
