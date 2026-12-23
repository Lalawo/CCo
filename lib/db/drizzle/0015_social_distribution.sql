-- Đăng tin lên Facebook: tự động lên Fanpage qua API chính thức, và hàng chờ đăng tay vào các group mà quản trị viên quản lý.
-- (Facebook đã đóng Groups API từ 22/04/2024 nên hệ thống không tự đăng vào group.) Chỉ thêm mới.
begin;

-- Danh mục tỉnh thành còn thiếu Cao Bằng (tỉnh không sáp nhập năm 2025) nên tin ở đây chưa phân loại được.
insert into provinces (id, code, name, slug, region) values (35, 'CB', 'Cao Bằng', 'cao-bang', 'north') on conflict do nothing;

create table if not exists social_groups (
  id serial primary key,
  name text not null,
  url text not null unique,
  -- Mảng rỗng nghĩa là "không giới hạn": mọi tỉnh, mọi ngành, mọi loại tin.
  province_ids smallint[] not null default '{}',
  -- Dành cho group của tỉnh cũ đã sáp nhập hoặc một khu vực: địa chỉ/nội dung tin phải có một trong các tên này.
  area_keywords text[] not null default '{}',
  function_ids integer[] not null default '{}',
  kinds text[] not null default '{}',
  daily_limit smallint not null default 5 check (daily_limit between 1 and 50),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Một dòng cho mỗi lần một tin đã được xử lý ở một nơi. group_id null là Fanpage.
create table if not exists social_shares (
  id bigserial primary key,
  job_posting_id bigint not null references job_postings(id) on delete cascade,
  group_id integer references social_groups(id) on delete cascade,
  status text not null check (status in ('publishing', 'posted', 'failed', 'skipped')),
  external_id text,
  error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists social_shares_once on social_shares (job_posting_id, coalesce(group_id, 0));
create index if not exists social_shares_group_day on social_shares (group_id, created_at desc);

create table if not exists social_settings (
  id smallint primary key default 1 check (id = 1),
  auto_page boolean not null default false,
  page_daily_limit smallint not null default 8 check (page_daily_limit between 1 and 50),
  page_gap_minutes smallint not null default 60 check (page_gap_minutes between 5 and 1440),
  footer text,
  last_error text,
  updated_at timestamptz not null default now()
);
insert into social_settings (id) values (1) on conflict do nothing;

-- Lượt mở tin từ link có mã nguồn: 'page' hoặc 'g<mã group>'. Chỉ lưu số đếm theo ngày, không lưu người xem.
create table if not exists social_visits (
  day date not null,
  job_posting_id bigint not null references job_postings(id) on delete cascade,
  source text not null,
  visits integer not null default 0,
  primary key (day, job_posting_id, source)
);
alter table job_applications add column if not exists source text;

commit;
