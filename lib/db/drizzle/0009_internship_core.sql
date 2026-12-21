-- 0009: thực tập ba bên, đợt 1 (spec INT-01 đến INT-07, INT-11).
-- Additive only: new tables, new nullable/defaulted columns. Nothing is dropped or rewritten.

-- Dữ liệu học tập trường cung cấp, dùng để kiểm tra điều kiện đăng ký thực tập.
alter table students add column if not exists date_of_birth date;
alter table students add column if not exists credits_earned smallint;
alter table students add column if not exists academic_year_no smallint;

-- Thông tin một tin thực tập cần để trường và sinh viên quyết định (INT-11).
alter table job_postings add column if not exists internship_start_date date;
alter table job_postings add column if not exists internship_end_date date;
alter table job_postings add column if not exists start_flexible boolean not null default false;
alter table job_postings add column if not exists min_weeks smallint;
alter table job_postings add column if not exists work_schedule text;
alter table job_postings add column if not exists days_per_week smallint;
alter table job_postings add column if not exists accepted_majors text[] not null default '{}';
alter table job_postings add column if not exists accepted_study_years smallint[] not null default '{}';
alter table job_postings add column if not exists accepted_internship_types text[] not null default '{}';
alter table job_postings add column if not exists mentor jsonb;
alter table job_postings add column if not exists signs_school_forms boolean;
alter table job_postings add column if not exists uses_school_evaluation boolean;
alter table job_postings add column if not exists supports_thesis text;
alter table job_postings add column if not exists requires_nda boolean not null default false;
alter table job_postings add column if not exists perks text[] not null default '{}';
alter table job_postings add column if not exists conversion_possible text;
alter table job_postings add column if not exists selection_steps text[] not null default '{}';

do $$ begin
  alter table job_postings add constraint job_postings_work_schedule_check
    check (work_schedule is null or work_schedule in ('full_time', 'part_time'));
  alter table job_postings add constraint job_postings_conversion_check
    check (conversion_possible is null or conversion_possible in ('yes', 'maybe', 'no'));
  alter table job_postings add constraint job_postings_supports_thesis_check
    check (supports_thesis is null or supports_thesis in ('yes', 'no', 'negotiable'));
exception when duplicate_object then null; end $$;

-- Đợt thực tập do trường mở.
create table if not exists internship_terms (
  id bigserial primary key,
  public_id uuid not null default gen_random_uuid() unique,
  school_id integer not null references schools(id),
  name text not null,
  academic_year text not null,
  semester text,
  kind text not null,
  registration_deadline date not null,
  start_date date not null,
  end_date date not null,
  min_weeks smallint not null default 8,
  min_credits smallint,
  min_gpa numeric(4, 2),
  gpa_scale smallint,
  prerequisite_note text,
  allowed_routes text[] not null default '{apply,self_arranged,school_assigned}',
  credit_count smallint,
  grading_weights jsonb not null default '{"company": 40, "advisor": 30, "report": 30, "defense": 0}',
  evaluation_criteria jsonb not null default '[]',
  contact_name text,
  contact_email text,
  contact_phone text,
  status text not null default 'draft',
  created_by bigint references users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint internship_terms_kind_check check (kind in ('course', 'graduation')),
  constraint internship_terms_status_check check (status in ('draft', 'open', 'closed', 'grading', 'archived')),
  constraint internship_terms_dates_check check (end_date > start_date and registration_deadline <= end_date),
  constraint internship_terms_gpa_scale_check check (gpa_scale is null or gpa_scale in (4, 10))
);
create index if not exists internship_terms_school_status on internship_terms (school_id, status);

-- Đối tượng của đợt. Đợt không có dòng nào ở đây áp dụng cho mọi sinh viên của trường.
create table if not exists internship_term_targets (
  id bigserial primary key,
  term_id bigint not null references internship_terms(id) on delete cascade,
  program_id uuid references programs(id),
  cohort_id uuid references admission_cohorts(id),
  class_id uuid references classes(id),
  constraint internship_term_targets_one_check check (num_nonnulls(program_id, cohort_id, class_id) = 1)
);
create index if not exists internship_term_targets_term on internship_term_targets (term_id);

-- Đăng ký đợt của sinh viên.
create table if not exists internship_registrations (
  id bigserial primary key,
  public_id uuid not null default gen_random_uuid() unique,
  term_id bigint not null references internship_terms(id),
  profile_id bigint not null references candidate_profiles(id),
  student_id integer references students(id),
  route text not null,
  available_from date not null,
  available_to date not null,
  work_schedule text not null default 'full_time',
  days_per_week smallint,
  province_ids smallint[] not null default '{}',
  remote_ok boolean not null default false,
  resume_id bigint references resumes(id) on delete set null,
  share_gpa boolean not null default false,
  emergency_contact jsonb,
  note text,
  status text not null default 'submitted',
  eligibility_note text,
  decided_by bigint references users(id),
  decided_at timestamptz,
  submitted_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint internship_registrations_route_check check (route in ('apply', 'self_arranged', 'school_assigned')),
  constraint internship_registrations_status_check check (status in ('submitted', 'eligible', 'ineligible', 'placed', 'completed', 'withdrawn')),
  constraint internship_registrations_schedule_check check (work_schedule in ('full_time', 'part_time')),
  constraint internship_registrations_dates_check check (available_to > available_from)
);
create unique index if not exists internship_registrations_term_profile on internship_registrations (term_id, profile_id);
create index if not exists internship_registrations_term_status on internship_registrations (term_id, status);

-- Thỏa thuận thực tập: nơi sinh viên, trường và doanh nghiệp cùng xác nhận.
create table if not exists internship_placements (
  id bigserial primary key,
  public_id uuid not null default gen_random_uuid() unique,
  registration_id bigint not null references internship_registrations(id),
  term_id bigint not null references internship_terms(id),
  school_id integer not null references schools(id),
  profile_id bigint not null references candidate_profiles(id),
  route text not null,
  company_id integer references companies(id),
  company_name text not null,
  company_tax_code text,
  job_application_id bigint references job_applications(id),
  position text not null,
  department text,
  work_address text,
  job_description text,
  start_date date not null,
  end_date date not null,
  work_schedule text not null default 'full_time',
  days_per_week smallint,
  stipend_vnd bigint,
  mentor_name text not null,
  mentor_title text,
  mentor_email text not null,
  mentor_phone text,
  status text not null default 'pending',
  school_decision text not null default 'pending',
  school_decided_by bigint references users(id),
  school_decided_at timestamptz,
  school_note text,
  company_decision text not null default 'pending',
  company_decided_at timestamptz,
  company_signer_name text,
  company_signer_title text,
  company_signer_email text,
  company_signer_ip text,
  company_note text,
  cancel_reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint internship_placements_route_check check (route in ('apply', 'self_arranged', 'school_assigned')),
  constraint internship_placements_status_check check (status in ('pending', 'confirmed', 'grading', 'completed', 'rejected', 'cancelled', 'transferred')),
  constraint internship_placements_school_decision_check check (school_decision in ('pending', 'approved', 'rejected')),
  constraint internship_placements_company_decision_check check (company_decision in ('pending', 'confirmed', 'declined')),
  constraint internship_placements_dates_check check (end_date > start_date)
);
-- Một thỏa thuận còn hiệu lực cho mỗi đăng ký (INT-03).
create unique index if not exists internship_placements_one_live
  on internship_placements (registration_id) where status in ('pending', 'confirmed', 'grading');
create index if not exists internship_placements_school_status on internship_placements (school_id, status);
create index if not exists internship_placements_company_status on internship_placements (company_id, status) where company_id is not null;
create index if not exists internship_placements_profile on internship_placements (profile_id);

-- Đường link để người hướng dẫn tại doanh nghiệp xác nhận mà không cần tài khoản (INT-04).
create table if not exists internship_confirmation_tokens (
  id bigserial primary key,
  placement_id bigint not null references internship_placements(id) on delete cascade,
  token_hash text not null unique,
  email text not null,
  expires_at timestamptz not null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists internship_confirmation_tokens_placement on internship_confirmation_tokens (placement_id);
