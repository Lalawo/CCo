-- 0020: bàn làm việc tuyển sinh cho trường (spec ADS-15 đến ADS-19).
-- Additive only: new defaulted columns. Nothing is dropped or rewritten.

-- Nội dung công khai của đợt: giới thiệu, đối tượng, liên hệ, mốc lịch, hồ sơ, học bổng, hỏi đáp.
alter table admission_cycles add column if not exists start_date date;
alter table admission_cycles add column if not exists end_date date;
alter table admission_cycles add column if not exists apply_url text;
alter table admission_cycles add column if not exists details jsonb not null default '{}'::jsonb;
alter table admission_cycles add column if not exists updated_at timestamptz not null default now();

-- Từng phương thức: điều kiện, hồ sơ, thang điểm, cách tính, thành phần của phương thức kết hợp.
alter table admission_methods add column if not exists start_date date;
alter table admission_methods add column if not exists end_date date;
alter table admission_methods add column if not exists details jsonb not null default '{}'::jsonb;
alter table admission_methods add column if not exists sort_order integer not null default 0;

-- Một dòng chỉ tiêu dùng chung cho nhiều tổ hợp môn (A00, A01, D01…). combination_code cũ giữ nguyên để đọc.
alter table admission_quotas add column if not exists combinations text[] not null default '{}';
