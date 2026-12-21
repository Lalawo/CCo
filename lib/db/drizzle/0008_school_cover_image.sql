-- 0008: ảnh khuôn viên trường, hiện dưới logo trên thẻ trường ở /truong-hoc.
-- Additive only: one nullable column.
alter table schools add column if not exists cover_image text;
