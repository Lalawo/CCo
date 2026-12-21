-- Thực tập ba bên, đợt 2: nhật ký tuần, đánh giá của doanh nghiệp, chấm điểm, chỉ tiêu và phân bổ.
-- Chỉ thêm mới.

-- Link không cần tài khoản dùng cho hai việc: xác nhận tiếp nhận và đánh giá cuối kỳ.
alter table internship_confirmation_tokens add column if not exists purpose text not null default 'confirm';
do $$ begin
  alter table internship_confirmation_tokens add constraint internship_confirmation_tokens_purpose_check check (purpose in ('confirm', 'evaluate'));
exception when duplicate_object then null; end $$;

-- Chỉ tiêu doanh nghiệp nhận sinh viên theo đợt của một trường (đường C).
create table if not exists company_internship_offers (
  id bigserial primary key,
  public_id uuid not null default gen_random_uuid() unique,
  company_id integer not null references companies(id),
  term_id bigint not null references internship_terms(id),
  job_posting_id bigint references job_postings(id),
  position text not null,
  description text,
  majors text[] not null default '{}',
  slots smallint not null,
  work_address text,
  start_date date not null,
  end_date date not null,
  work_schedule text not null default 'full_time',
  days_per_week smallint,
  stipend_vnd bigint,
  mentor_name text not null,
  mentor_title text,
  mentor_email text not null,
  mentor_phone text,
  status text not null default 'open',
  created_by bigint references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint company_internship_offers_slots_check check (slots between 1 and 500),
  constraint company_internship_offers_status_check check (status in ('open', 'closed', 'withdrawn')),
  constraint company_internship_offers_schedule_check check (work_schedule in ('full_time', 'part_time')),
  constraint company_internship_offers_dates_check check (end_date > start_date)
);
create index if not exists company_internship_offers_term on company_internship_offers (term_id, status);
create index if not exists company_internship_offers_company on company_internship_offers (company_id);

alter table internship_placements add column if not exists offer_id bigint references company_internship_offers(id);
alter table internship_placements add column if not exists advisor_name text;
alter table internship_placements add column if not exists advisor_email text;
alter table internship_placements add column if not exists report_url text;
alter table internship_placements add column if not exists report_summary text;
alter table internship_placements add column if not exists report_submitted_at timestamptz;
create index if not exists internship_placements_offer on internship_placements (offer_id) where offer_id is not null;

-- Nhật ký tuần (F-SV2). Một dòng mỗi tuần; người hướng dẫn xác nhận hoặc nhận xét.
create table if not exists internship_logs (
  id bigserial primary key,
  placement_id bigint not null references internship_placements(id),
  week_no smallint not null,
  tasks text not null,
  outcomes text,
  issues text,
  hours smallint,
  submitted_at timestamptz not null default now(),
  mentor_status text not null default 'pending',
  mentor_comment text,
  mentor_at timestamptz,
  constraint internship_logs_week_check check (week_no between 1 and 60),
  constraint internship_logs_hours_check check (hours is null or hours between 0 and 80),
  constraint internship_logs_mentor_check check (mentor_status in ('pending', 'acknowledged', 'commented'))
);
create unique index if not exists internship_logs_placement_week on internship_logs (placement_id, week_no);

-- Đánh giá cuối kỳ của doanh nghiệp theo tiêu chí của đợt (F-DN2).
create table if not exists internship_evaluations (
  id bigserial primary key,
  placement_id bigint not null unique references internship_placements(id),
  criteria_scores jsonb not null,
  score numeric(4, 2) not null,
  absent_days smallint not null default 0,
  comment text,
  hire_recommendation text not null,
  evaluator_name text not null,
  evaluator_email text,
  submitted_at timestamptz not null default now(),
  constraint internship_evaluations_hire_check check (hire_recommendation in ('yes', 'maybe', 'no'))
);

-- Điểm thành phần, điểm tổng theo trọng số của đợt; công bố khi trường duyệt (INT-10).
create table if not exists internship_grades (
  id bigserial primary key,
  placement_id bigint not null unique references internship_placements(id),
  company_score numeric(4, 2),
  advisor_score numeric(4, 2),
  report_score numeric(4, 2),
  defense_score numeric(4, 2),
  final_score numeric(4, 2) not null,
  letter_grade text not null,
  graded_by bigint references users(id),
  graded_at timestamptz not null default now(),
  published_by bigint references users(id),
  published_at timestamptz
);
