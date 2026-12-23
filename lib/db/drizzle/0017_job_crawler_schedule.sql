-- Thu thập tin: chọn trang web, chạy định kỳ, duyệt tất cả và duyệt tự động theo điều kiện. Chỉ thêm mới.
begin;

create table if not exists job_crawler_settings (
  id smallint primary key default 1 check (id = 1),
  schedule_enabled boolean not null default false,
  frequency text not null default 'daily' check (frequency in ('every_6h', 'every_12h', 'daily', 'weekly', 'monthly')),
  -- Giờ Việt Nam. weekday: 1 là thứ Hai, 7 là Chủ nhật. month_day dừng ở 28 để tháng nào cũng có ngày chạy.
  run_hour smallint not null default 2 check (run_hour between 0 and 23),
  run_minute smallint not null default 0 check (run_minute between 0 and 59),
  weekday smallint not null default 1 check (weekday between 1 and 7),
  month_day smallint not null default 1 check (month_day between 1 and 28),
  next_run_at timestamptz,
  last_scheduled_at timestamptz,
  auto_approve boolean not null default false,
  auto_min_description integer not null default 200 check (auto_min_description between 0 and 5000),
  auto_require_company boolean not null default true,
  auto_require_province boolean not null default true,
  auto_require_industry boolean not null default false,
  auto_blocked_keywords text[] not null default array['đặt cọc', 'nộp phí', 'phí giữ chỗ', 'phí hồ sơ', 'việc nhẹ lương cao'],
  updated_at timestamptz not null default now()
);
-- Trước đây chế độ duyệt nằm ở từng nguồn (approval_mode); nay dùng chung một thiết lập.
insert into job_crawler_settings (id, auto_approve)
  select 1, exists (select 1 from job_crawler_sources where approval_mode = 'automatic')
  on conflict do nothing;

-- 'careerviet': bộ đọc riêng. 'jsonld': đọc dữ liệu JobPosting chuẩn schema.org của trang bất kỳ.
alter table job_crawler_sources add column if not exists adapter text not null default 'jsonld';
update job_crawler_sources set adapter = 'careerviet' where key = 'careerviet';

alter table job_crawler_runs add column if not exists trigger text not null default 'manual';
alter table job_crawler_runs add column if not exists stop_requested boolean not null default false;
alter table job_crawler_runs add column if not exists skipped integer not null default 0;
alter table job_crawler_runs add column if not exists approved integer not null default 0;

-- Mỗi nguồn chỉ có một lượt đang chạy, kể cả khi bấm tay trùng lúc với lịch.
update job_crawler_runs set status = 'stopped', error = 'Lượt chạy dừng do dịch vụ được khởi động lại.', finished_at = now() where status = 'running';
create unique index if not exists job_crawler_runs_one_running on job_crawler_runs (source_key) where status = 'running';

-- Bộ thu thập ghi job_crawler_items sau khi tạo tin, nên các tin cũ bị ghi nhầm là đăng trực tiếp và thiếu link tin gốc.
update job_postings p set source = 'crawler', source_url = coalesce(p.source_url, i.source_url)
  from job_crawler_items i
  where i.job_id = p.legacy_job_id and p.company_id is not null and (p.source <> 'crawler' or p.source_url is null);

commit;
