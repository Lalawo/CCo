-- 0019: sinh viên chủ động xin thực tập và trao đổi với doanh nghiệp (spec INT-15 đến INT-18).
-- Additive only: new tables, new defaulted columns. Nothing is dropped or rewritten.

-- Doanh nghiệp bật/tắt nhận đề nghị thực tập và ghi ngành, yêu cầu để sinh viên biết trước khi gửi.
alter table companies add column if not exists internship_open boolean not null default true;
alter table companies add column if not exists internship_majors text[] not null default '{}';
alter table companies add column if not exists internship_note text;

create table if not exists internship_requests (
  id bigserial primary key,
  public_id uuid not null default gen_random_uuid() unique,
  profile_id bigint not null references candidate_profiles(id) on delete cascade,
  company_id integer not null references companies(id),
  purpose text not null,
  position text not null,
  thesis_topic text,
  introduction text not null,
  school_name text not null,
  major text not null,
  start_date date not null,
  end_date date not null,
  work_schedule text not null default 'full_time',
  days_per_week smallint,
  resume_snapshot jsonb,
  share_gpa boolean not null default false,
  status text not null default 'sent',
  company_viewed_at timestamptz,
  student_read_at timestamptz not null default now(),
  company_read_at timestamptz,
  offer jsonb,
  decision_note text,
  decided_by bigint references users(id),
  decided_at timestamptz,
  placement_id bigint references internship_placements(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint internship_requests_purpose_check check (purpose in ('graduation', 'course', 'other')),
  constraint internship_requests_status_check check (status in ('sent', 'discussing', 'accepted', 'declined', 'withdrawn')),
  constraint internship_requests_schedule_check check (work_schedule in ('full_time', 'part_time')),
  constraint internship_requests_dates_check check (end_date > start_date)
);
-- Mỗi sinh viên chỉ có một đề nghị còn hiệu lực với một doanh nghiệp.
create unique index if not exists internship_requests_one_live on internship_requests (profile_id, company_id) where status in ('sent', 'discussing', 'accepted');
create index if not exists internship_requests_company_status on internship_requests (company_id, status, created_at);

create table if not exists internship_request_messages (
  id bigserial primary key,
  request_id bigint not null references internship_requests(id) on delete cascade,
  sender text not null,
  author_user_id bigint references users(id),
  body text not null,
  created_at timestamptz not null default now(),
  constraint internship_request_messages_sender_check check (sender in ('student', 'company'))
);
create index if not exists internship_request_messages_request on internship_request_messages (request_id, created_at);
