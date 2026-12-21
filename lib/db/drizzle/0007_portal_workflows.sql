-- 0007: school verification of candidate education (CAN-14 / GAP-10).
-- Additive only: new nullable/defaulted columns, an index, and a backfill from the existing flag.
alter table candidate_educations add column if not exists verification_status text not null default 'unverified';
alter table candidate_educations add column if not exists verification_note text;
alter table candidate_educations add column if not exists verified_at timestamptz;
alter table candidate_educations add column if not exists verified_by bigint references users(id);

do $$ begin
  alter table candidate_educations add constraint candidate_educations_verification_status_check
    check (verification_status in ('unverified', 'verified', 'rejected'));
exception when duplicate_object then null; end $$;

update candidate_educations set verification_status = 'verified'
  where verified_by_school and verification_status <> 'verified';

create index if not exists candidate_educations_school_status
  on candidate_educations (school_id, verification_status) where school_id is not null;
