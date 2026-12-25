-- 0027: đơn xin thực tập của sinh viên cho nhiều doanh nghiệp cùng xem, và lời mời từ doanh nghiệp (spec INT-19 đến INT-24).
-- New tables and defaulted columns; the only replaced objects are one check constraint and one index, both widened to know 'invited'.

create table if not exists internship_listings (
  id bigserial primary key,
  public_id uuid not null default gen_random_uuid() unique,
  profile_id bigint not null unique references candidate_profiles(id) on delete cascade,
  purpose text not null,
  position text not null,
  wishes text not null,
  strengths text not null,
  thesis_topic text,
  skills text[] not null default '{}',
  portfolio_url text,
  school_name text not null,
  major text not null,
  study_year smallint,
  start_date date not null,
  end_date date not null,
  work_schedule text not null default 'full_time',
  days_per_week smallint,
  province_ids smallint[] not null default '{}',
  remote_ok boolean not null default false,
  resume_id bigint references resumes(id) on delete set null,
  resume_snapshot jsonb not null,
  share_gpa boolean not null default false,
  public_preview boolean not null default false,
  consent_at timestamptz not null default now(),
  status text not null default 'open',
  moderation_note text,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint internship_listings_purpose_check check (purpose in ('graduation', 'course', 'other')),
  constraint internship_listings_status_check check (status in ('open', 'paused', 'placed', 'hidden')),
  constraint internship_listings_schedule_check check (work_schedule in ('full_time', 'part_time')),
  constraint internship_listings_dates_check check (end_date > start_date)
);
create index if not exists internship_listings_open on internship_listings (published_at desc) where status = 'open';

-- Mỗi dòng là quan hệ giữa một đơn và một doanh nghiệp: đã xem, đã lưu, được CareerConnect giới thiệu.
create table if not exists internship_listing_companies (
  listing_id bigint not null references internship_listings(id) on delete cascade,
  company_id integer not null references companies(id) on delete cascade,
  viewed_at timestamptz,
  saved_at timestamptz,
  introduced_at timestamptz,
  primary key (listing_id, company_id)
);
create index if not exists internship_listing_companies_company on internship_listing_companies (company_id);

-- Lần gần nhất doanh nghiệp được báo có sinh viên phù hợp; mỗi ngày tối đa một lần.
alter table companies add column if not exists internship_digest_at timestamptz;

-- Doanh nghiệp mời: cùng bảng với đề nghị của sinh viên, vì sau khi sinh viên đồng ý thì hai luồng giống nhau.
alter table internship_requests add column if not exists initiated_by text not null default 'student';
alter table internship_requests add column if not exists invite jsonb;
alter table internship_requests drop constraint if exists internship_requests_status_check;
alter table internship_requests add constraint internship_requests_status_check check (status in ('invited', 'sent', 'discussing', 'accepted', 'declined', 'withdrawn'));
alter table internship_requests drop constraint if exists internship_requests_initiated_check;
alter table internship_requests add constraint internship_requests_initiated_check check (initiated_by in ('student', 'company'));
drop index if exists internship_requests_one_live;
create unique index internship_requests_one_live on internship_requests (profile_id, company_id) where status in ('invited', 'sent', 'discussing', 'accepted');
