-- Logo và ảnh bìa do doanh nghiệp, trường tải lên từ máy. Chỉ thêm mới.
create table if not exists uploaded_images (
  -- SHA-256 của nội dung, nên cùng một ảnh chỉ lưu một lần và địa chỉ ảnh không bao giờ đổi nội dung.
  id text primary key,
  content_type text not null,
  data bytea not null,
  created_by bigint references users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists uploaded_images_owner on uploaded_images (created_by, created_at);
-- Ảnh gửi kèm yêu cầu quản trị trường; chỉ đưa vào hồ sơ trường khi yêu cầu được duyệt.
alter table school_access_requests add column if not exists logo text;
alter table school_access_requests add column if not exists cover_image text;
