-- Đợt 2 của "Thuật toán kết nối và đẩy tin": nhà tuyển dụng mời ứng viên phù hợp ứng tuyển vào một tin.
-- One invitation per posting and profile; the candidate either applies (status 'applied') or declines.
create table if not exists job_invitations (
  id bigserial primary key,
  public_id uuid not null default gen_random_uuid() unique,
  job_posting_id bigint not null references job_postings(id) on delete cascade,
  profile_id bigint not null references candidate_profiles(id) on delete cascade,
  invited_by bigint references users(id) on delete set null,
  message text,
  status text not null default 'sent',
  created_at timestamptz not null default now(),
  answered_at timestamptz,
  constraint job_invitations_status_check check (status in ('sent', 'applied', 'declined')),
  constraint job_invitations_posting_profile unique (job_posting_id, profile_id)
);
create index if not exists job_invitations_profile on job_invitations (profile_id, created_at desc);
