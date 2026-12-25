-- 0028: kết nối ứng viên và tin tuyển dụng, đẩy tin phù hợp tới hai bên (thiết kế "Thuật toán kết nối và đẩy tin").
-- Only new tables and defaulted columns; nothing existing is rewritten.

-- Kỹ năng gõ khác nhau nhưng là một: "ReactJS" = "React". alias_slug and canonical_slug are cc_slugify / slugify outputs;
-- canonical_name is the name given to the skill when someone types an alias before anyone typed the usual name.
create table if not exists skill_aliases (
  alias_slug text primary key,
  canonical_slug text not null,
  canonical_name text not null,
  constraint skill_aliases_not_self check (alias_slug <> canonical_slug)
);
insert into skill_aliases (alias_slug, canonical_slug, canonical_name) values
  ('reactjs', 'react', 'React'), ('react-js', 'react', 'React'),
  ('nodejs', 'node-js', 'Node.js'), ('node', 'node-js', 'Node.js'),
  ('vuejs', 'vue-js', 'Vue.js'), ('vue', 'vue-js', 'Vue.js'),
  ('nextjs', 'next-js', 'Next.js'),
  ('angularjs', 'angular', 'Angular'),
  ('js', 'javascript', 'JavaScript'), ('ts', 'typescript', 'TypeScript'),
  ('golang', 'go', 'Go'),
  ('postgres', 'postgresql', 'PostgreSQL'), ('postgre-sql', 'postgresql', 'PostgreSQL'),
  ('ms-excel', 'excel', 'Excel'), ('microsoft-excel', 'excel', 'Excel'),
  ('ms-word', 'word', 'Word'), ('microsoft-word', 'word', 'Word'),
  ('ms-office', 'tin-hoc-van-phong', 'Tin học văn phòng'), ('microsoft-office', 'tin-hoc-van-phong', 'Tin học văn phòng'),
  ('english', 'tieng-anh', 'Tiếng Anh'), ('anh-van', 'tieng-anh', 'Tiếng Anh'),
  ('autocad-2d', 'autocad', 'AutoCAD'),
  ('photoshop-cs', 'photoshop', 'Photoshop'), ('adobe-photoshop', 'photoshop', 'Photoshop'),
  ('ai', 'tri-tue-nhan-tao', 'Trí tuệ nhân tạo'),
  ('ml', 'machine-learning', 'Machine Learning'),
  ('k8s', 'kubernetes', 'Kubernetes')
on conflict (alias_slug) do nothing;

-- Kỹ năng bắt buộc hay chỉ ưu tiên. Existing rows were all entered as requirements.
alter table job_posting_skills add column if not exists required boolean not null default true;

-- Việc cần ghép: một dòng mỗi khi tin lên sàn hoặc hồ sơ đủ để tìm việc. A live row per subject at most.
create table if not exists match_queue (
  id bigserial primary key,
  subject_kind text not null,
  subject_id bigint not null,
  enqueued_at timestamptz not null default now(),
  done_at timestamptz,
  constraint match_queue_kind_check check (subject_kind in ('posting', 'profile'))
);
create unique index if not exists match_queue_one_pending on match_queue (subject_kind, subject_id) where done_at is null;

-- Mỗi cặp đã đẩy một lần: tới ứng viên (audience 'candidate', recipient = user id, subject = posting id)
-- hoặc tới tin (audience 'posting', recipient = posting id, subject = profile id).
create table if not exists match_push_log (
  id bigserial primary key,
  audience text not null,
  recipient_id bigint not null,
  subject_id bigint not null,
  tier text not null,
  reasons text[] not null default '{}',
  created_at timestamptz not null default now(),
  notified_at timestamptz,
  emailed_at timestamptz,
  constraint match_push_log_audience_check check (audience in ('candidate', 'posting')),
  constraint match_push_log_tier_check check (tier in ('strong', 'good', 'possible'))
);
create unique index if not exists match_push_log_pair on match_push_log (audience, recipient_id, subject_id);
create index if not exists match_push_log_pending on match_push_log (audience, recipient_id) where notified_at is null or emailed_at is null;

-- Người dùng tự chọn nhịp nhận gợi ý; không có dòng nghĩa là mặc định.
create table if not exists notification_preferences (
  user_id bigint primary key references users(id) on delete cascade,
  job_matches text not null default 'instant',
  job_match_email boolean not null default true,
  candidate_matches text not null default 'daily',
  updated_at timestamptz not null default now(),
  constraint notification_preferences_jobs_check check (job_matches in ('instant', 'daily', 'off')),
  constraint notification_preferences_candidates_check check (candidate_matches in ('daily', 'off'))
);

-- Lần gần nhất người tuyển dụng của tin được báo có hồ sơ mới phù hợp; mỗi tin mỗi ngày tối đa một lần.
alter table job_postings add column if not exists match_digest_at timestamptz;
