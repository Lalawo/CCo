-- Tuyển sinh hợp nhất (ADS-11..14). Chỉ thêm mới.

-- admission_cycles là nguồn chuẩn; mùa tuyển sinh cũ được nối về đợt chuẩn rồi ngừng ghi mới.
alter table admission_seasons add column if not exists admission_cycle_id uuid references admission_cycles(id);

-- Câu hỏi tư vấn trở thành hàng chờ có bước xử lý (F-TS1, màn hình Tư vấn tuyển sinh).
alter table admission_inquiries alter column season_id drop not null;
alter table admission_inquiries add column if not exists public_id uuid not null default gen_random_uuid();
alter table admission_inquiries add column if not exists admission_cycle_id uuid references admission_cycles(id);
alter table admission_inquiries add column if not exists program_ids uuid[] not null default '{}';
alter table admission_inquiries add column if not exists method_code text;
alter table admission_inquiries add column if not exists user_id bigint references users(id);
alter table admission_inquiries add column if not exists asker_role text;
alter table admission_inquiries add column if not exists graduation_year smallint;
alter table admission_inquiries add column if not exists question text;
alter table admission_inquiries add column if not exists source text;
alter table admission_inquiries add column if not exists consent_at timestamptz;
alter table admission_inquiries add column if not exists stage text not null default 'new';
alter table admission_inquiries add column if not exists assigned_to text;
alter table admission_inquiries add column if not exists next_action_at date;
alter table admission_inquiries add column if not exists reply text;
alter table admission_inquiries add column if not exists replied_at timestamptz;
alter table admission_inquiries add column if not exists replied_by bigint references users(id);
alter table admission_inquiries add column if not exists updated_at timestamptz not null default now();
do $$ begin
  alter table admission_inquiries add constraint admission_inquiries_stage_check
    check (stage in ('new', 'contacted', 'appointment', 'applied', 'admitted', 'enrolled', 'dropped'));
exception when duplicate_object then null; end $$;
create unique index if not exists admission_inquiries_public_id on admission_inquiries (public_id);
create index if not exists admission_inquiries_school_stage on admission_inquiries (school_id, stage, created_at desc);
create index if not exists admission_inquiries_user on admission_inquiries (user_id) where user_id is not null;

-- Nhập học → tài khoản sinh viên (ADS-14).
alter table students add column if not exists invite_sent_at timestamptz;
alter table students add column if not exists activated_user_id bigint references users(id);
