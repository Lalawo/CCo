-- 0023: tài khoản nhà trường tự gửi yêu cầu quản trị trường; quản trị nền tảng duyệt thì mới có quyền.
-- Additive only: one new table.
create table if not exists school_access_requests (
  id bigserial primary key,
  user_id bigint not null references users(id) on delete cascade,
  school_id integer not null references schools(id) on delete cascade,
  position text not null,
  phone text not null,
  note text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  decision_note text,
  decided_by bigint references users(id) on delete set null,
  decided_at timestamptz,
  created_at timestamptz not null default now()
);
-- Mỗi tài khoản chỉ có một yêu cầu đang chờ.
create unique index if not exists school_access_requests_one_pending on school_access_requests (user_id) where status = 'pending';
create index if not exists school_access_requests_status on school_access_requests (status, created_at);
