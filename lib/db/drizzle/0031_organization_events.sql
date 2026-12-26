-- Sự kiện do doanh nghiệp và nhà trường tổ chức (ngày hội việc làm, hội thảo, tư vấn tuyển sinh…).
-- Same life cycle as job_postings: draft -> pending_review (owner not verified) -> published, or rejected with a note.
create table if not exists org_events (
  id bigserial primary key,
  public_id uuid not null default gen_random_uuid() unique,
  slug text not null unique,
  company_id integer references companies(id) on delete cascade,
  school_id integer references schools(id) on delete cascade,
  created_by bigint references users(id) on delete set null,
  title text not null,
  event_type text not null,
  mode text not null default 'onsite',
  province_id smallint references provinces(id),
  address text,
  online_url text,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  registration_deadline timestamptz,
  capacity integer,
  description text not null,
  cover_image text,
  status text not null default 'draft',
  moderation_note text,
  moderated_at timestamptz,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint org_events_owner_check check ((company_id is null) <> (school_id is null)),
  constraint org_events_type_check check (event_type in ('job_fair', 'career_talk', 'workshop', 'admission', 'internship', 'open_day', 'other')),
  constraint org_events_mode_check check (mode in ('onsite', 'online', 'hybrid')),
  constraint org_events_status_check check (status in ('draft', 'pending_review', 'published', 'cancelled', 'rejected')),
  constraint org_events_time_check check (ends_at > starts_at),
  constraint org_events_capacity_check check (capacity is null or capacity > 0)
);
create index if not exists org_events_public on org_events (starts_at) where status = 'published' and deleted_at is null;
create index if not exists org_events_company on org_events (company_id, starts_at desc) where company_id is not null;
create index if not exists org_events_school on org_events (school_id, starts_at desc) where school_id is not null;
create index if not exists org_events_pending on org_events (created_at) where status = 'pending_review' and deleted_at is null;

create table if not exists org_event_registrations (
  id bigserial primary key,
  event_id bigint not null references org_events(id) on delete cascade,
  user_id bigint not null references users(id) on delete cascade,
  full_name text not null,
  email text not null,
  phone text,
  note text,
  created_at timestamptz not null default now(),
  constraint org_event_registrations_once unique (event_id, user_id)
);
create index if not exists org_event_registrations_user on org_event_registrations (user_id, created_at desc);
