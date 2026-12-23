-- Bài Fanpage: mỗi tin có 3 mẫu, quản trị viên chọn một mẫu rồi mẫu đó mới được đăng. Bảng này giữ 3 mẫu do AI viết. Chỉ thêm mới.
begin;

create table if not exists social_page_drafts (
  job_posting_id bigint primary key references job_postings(id) on delete cascade,
  -- Rỗng khi chưa soạn được; có đúng 3 mẫu khi đã soạn xong.
  variants text[] not null default '{}',
  error text,
  attempts smallint not null default 0,
  -- Có giá trị trong lúc AI đang soạn, để hai máy chủ không soạn trùng.
  claimed_at timestamptz,
  generated_at timestamptz,
  created_at timestamptz not null default now()
);

-- 'queued': đã chọn mẫu, chờ tới lượt đăng. message: nội dung đã chọn (chưa gồm link, dòng cuối bài và hashtag).
alter table social_shares add column if not exists message text;
alter table social_shares drop constraint if exists social_shares_status_check;
alter table social_shares add constraint social_shares_status_check check (status in ('queued', 'publishing', 'posted', 'failed', 'skipped'));

-- auto_page (0015) không còn dùng: không bài nào tự lên Fanpage khi quản trị viên chưa chọn mẫu.
alter table social_settings add column if not exists auto_draft boolean not null default true;
alter table social_settings add column if not exists page_paused boolean not null default false;
alter table social_settings add column if not exists ai_error text;
alter table social_settings add column if not exists ai_error_at timestamptz;

commit;
