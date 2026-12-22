-- Ngành nghề hai cấp (nhóm ngành → chuyên môn) và phúc lợi có cấu trúc cho tin tuyển dụng. Chỉ thêm mới.
-- job_industries (danh mục phẳng cũ) giữ nguyên: nó là "Lĩnh vực" và còn được trang cũ, bộ đồng bộ dữ liệu cũ dùng.

create table if not exists job_functions (
  id serial primary key,
  parent_id integer references job_functions(id),
  label text not null,
  slug text not null,
  sort_order integer not null default 0,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create unique index if not exists job_functions_slug_unique on job_functions (slug);
create unique index if not exists job_functions_parent_label_unique on job_functions (coalesce(parent_id, 0), label);
create index if not exists job_functions_parent on job_functions (parent_id);

-- Nhóm ngành trước, rồi chuyên môn; slug của chuyên môn gắn slug nhóm vì một tên (vd "Thu Mua") có ở nhiều nhóm.
drop table if exists _jf_src;
create temp table _jf_src (group_sort int, group_label text, child_sort int, child_label text);
insert into _jf_src values
  (1, 'Bán Lẻ/Tiêu Dùng', 1, 'Quản Lý Cửa Hàng'),
  (1, 'Bán Lẻ/Tiêu Dùng', 2, 'Quản Lý Khu Vực'),
  (1, 'Bán Lẻ/Tiêu Dùng', 3, 'Thu Mua'),
  (1, 'Bán Lẻ/Tiêu Dùng', 4, 'Trợ Lý Bán Lẻ'),
  (2, 'Bảo Hiểm', 1, 'Định Phí Bảo Hiểm'),
  (2, 'Bảo Hiểm', 2, 'Bồi Thường Bảo Hiểm'),
  (2, 'Bảo Hiểm', 3, 'Tư Vấn Rủi Ro'),
  (2, 'Bảo Hiểm', 4, 'Bao Tiêu/Bảo Lãnh'),
  (3, 'Bất Động Sản', 1, 'Phân Tích Dự Án Bất Động Sản'),
  (3, 'Bất Động Sản', 2, 'Quản Lý Cơ Sở Vật Chất'),
  (3, 'Bất Động Sản', 3, 'Kinh Doanh Thương Mại, Cho Thuê & Quản Lý Tài Sản'),
  (3, 'Bất Động Sản', 4, 'Cho Thuê & Quản Lý Căn Hộ'),
  (3, 'Bất Động Sản', 5, 'Phát Triển Bất Động Sản'),
  (3, 'Bất Động Sản', 6, 'Định Giá'),
  (4, 'CEO & General Management', 1, 'CEO'),
  (4, 'CEO & General Management', 2, 'Quản Lý Cấp Cao'),
  (5, 'Chính Phủ/Phi Lợi Nhuận', 1, 'NGO/Phi Lợi Nhuận'),
  (5, 'Chính Phủ/Phi Lợi Nhuận', 2, 'Chính Sách, Quy Hoạch & Quy Định'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 1, 'Phân Tích Kinh Doanh/Phân Tích Hệ Thống'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 2, 'Quản Trị Cơ Sở Dữ Liệu'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 3, 'Data Engineer/Data Analyst/AI'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 4, 'Chuyển Đổi Số'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 5, 'Phần Cứng Máy Tính'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 6, 'Quản Lý Công Nghệ Thông Tin'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 7, 'IT Support/Help Desk'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 8, 'System/Cloud/DevOps Engineer'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 9, 'Quản Lý Dự Án Công Nghệ'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 10, 'QA/QC/Software Testing'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 11, 'Bảo Mật Công Nghệ Thông Tin'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 12, 'Phần Mềm Máy Tính'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 13, 'Viễn Thông'),
  (6, 'Công Nghệ Thông Tin/Viễn Thông', 14, 'UX/UI Design'),
  (7, 'Dệt May/Da Giày', 1, 'Quản Lý Đơn Hàng'),
  (7, 'Dệt May/Da Giày', 2, 'Phát Triển Sản Phẩm May Mặc'),
  (8, 'Dịch Vụ Ăn Uống', 1, 'Quầy Bar/Đồ Uống/Phục Vụ'),
  (8, 'Dịch Vụ Ăn Uống', 2, 'Đầu Bếp'),
  (8, 'Dịch Vụ Ăn Uống', 3, 'Quản Lý F&B'),
  (9, 'Dịch Vụ Khách Hàng', 1, 'Dịch Vụ Khách Hàng - Call Center'),
  (9, 'Dịch Vụ Khách Hàng', 2, 'Dịch Vụ Khách Hàng - Hướng Khách Hàng'),
  (10, 'Giáo Dục', 1, 'Tư Vấn Giáo Dục'),
  (10, 'Giáo Dục', 2, 'Quản Lý Giáo Dục'),
  (10, 'Giáo Dục', 3, 'Nghiên Cứu Học Thuật'),
  (10, 'Giáo Dục', 4, 'Dịch Vụ Sinh Viên/Hỗ Trợ Học Viên'),
  (10, 'Giáo Dục', 5, 'Giảng Dạy/Đào Tạo'),
  (11, 'Hành Chính Văn Phòng', 1, 'Hành Chính'),
  (11, 'Hành Chính Văn Phòng', 2, 'Điều Phối'),
  (11, 'Hành Chính Văn Phòng', 3, 'Biên Phiên Dịch'),
  (11, 'Hành Chính Văn Phòng', 4, 'Quản Lý Văn Phòng'),
  (11, 'Hành Chính Văn Phòng', 5, 'Thu Mua'),
  (11, 'Hành Chính Văn Phòng', 6, 'Lễ Tân/Tiếp Tân'),
  (11, 'Hành Chính Văn Phòng', 7, 'Trợ Lý Kinh Doanh'),
  (11, 'Hành Chính Văn Phòng', 8, 'Thư Ký'),
  (11, 'Hành Chính Văn Phòng', 9, 'Bảo Vệ'),
  (12, 'Hậu Cần/Xuất Nhập Khẩu/Kho Bãi', 1, 'Quản Lý Đội Xe'),
  (12, 'Hậu Cần/Xuất Nhập Khẩu/Kho Bãi', 2, 'Vận Tải/Giao Nhận Hàng Hóa'),
  (12, 'Hậu Cần/Xuất Nhập Khẩu/Kho Bãi', 3, 'Xuất Nhập Khẩu & Thủ Tục Hải Quan'),
  (12, 'Hậu Cần/Xuất Nhập Khẩu/Kho Bãi', 4, 'Thu Mua & Quản Trị Hàng Tồn Kho'),
  (12, 'Hậu Cần/Xuất Nhập Khẩu/Kho Bãi', 5, 'Quản Lý Chuỗi Cung Ứng'),
  (12, 'Hậu Cần/Xuất Nhập Khẩu/Kho Bãi', 6, 'Quản Lý Kho & Phân Phối'),
  (13, 'Kế Toán/Kiểm Toán', 1, 'Kế Toán Thanh Toán'),
  (13, 'Kế Toán/Kiểm Toán', 2, 'Kế Toán Công Nợ'),
  (13, 'Kế Toán/Kiểm Toán', 3, 'Kiểm Toán'),
  (13, 'Kế Toán/Kiểm Toán', 4, 'Kế Hoạch/Tư Vấn Doanh Nghiệp'),
  (13, 'Kế Toán/Kiểm Toán', 5, 'Kế Toán Chi Phí'),
  (13, 'Kế Toán/Kiểm Toán', 6, 'Kế Toán Tài Chính'),
  (13, 'Kế Toán/Kiểm Toán', 7, 'Kiểm Soát Viên Tài Chính'),
  (13, 'Kế Toán/Kiểm Toán', 8, 'Kế Toán Tổng Hợp'),
  (13, 'Kế Toán/Kiểm Toán', 9, 'Kế Toán Quản Trị'),
  (13, 'Kế Toán/Kiểm Toán', 10, 'Kế Toán Thuế'),
  (13, 'Kế Toán/Kiểm Toán', 11, 'Kế Toán Doanh Thu'),
  (14, 'Khoa Học & Kỹ Thuật', 1, 'Kỹ Thuật Ô Tô'),
  (14, 'Khoa Học & Kỹ Thuật', 2, 'Công Nghệ Sinh Học'),
  (14, 'Khoa Học & Kỹ Thuật', 3, 'Kỹ Thuật Hóa Học'),
  (14, 'Khoa Học & Kỹ Thuật', 4, 'Kỹ Thuật Điện/Điện Tử'),
  (14, 'Khoa Học & Kỹ Thuật', 5, 'Kỹ Thuật Môi Trường'),
  (14, 'Khoa Học & Kỹ Thuật', 6, 'Công Nghệ Thực Phẩm'),
  (14, 'Khoa Học & Kỹ Thuật', 7, 'Cơ Khí & Điện Lạnh'),
  (14, 'Khoa Học & Kỹ Thuật', 8, 'Khai Thác Mỏ'),
  (14, 'Khoa Học & Kỹ Thuật', 9, 'Điện/Nước/Chất Thải'),
  (15, 'Kiến Trúc/Xây Dựng', 1, 'Thiết Kế Kiến Trúc/Họa Viên Kiến Trúc'),
  (15, 'Kiến Trúc/Xây Dựng', 2, 'Xây Dựng'),
  (15, 'Kiến Trúc/Xây Dựng', 3, 'Phát Triển Dự Án/Đấu Thầu'),
  (15, 'Kiến Trúc/Xây Dựng', 4, 'An Toàn Lao Động'),
  (15, 'Kiến Trúc/Xây Dựng', 5, 'Thiết Kế Nội Thất'),
  (15, 'Kiến Trúc/Xây Dựng', 6, 'Quản Lý Dự Án'),
  (15, 'Kiến Trúc/Xây Dựng', 7, 'Thiết Kế & Quy Hoạch Đô Thị'),
  (16, 'Kinh Doanh', 1, 'Phát Triển Kinh Doanh/Bán Hàng'),
  (16, 'Kinh Doanh', 2, 'Bán Hàng Kỹ Thuật'),
  (16, 'Kinh Doanh', 3, 'Bán Hàng Qua Điện Thoại'),
  (17, 'Kỹ Thuật', 1, 'Cơ Khí Tự Động Hóa'),
  (17, 'Kỹ Thuật', 2, 'Kỹ Thuật CNC'),
  (17, 'Kỹ Thuật', 3, 'Bảo Trì/Bảo Dưỡng'),
  (17, 'Kỹ Thuật', 4, 'In Ấn'),
  (18, 'Ngân Hàng & Dịch Vụ Tài Chính', 1, 'Quản Lý Quan Hệ Khách Hàng'),
  (18, 'Ngân Hàng & Dịch Vụ Tài Chính', 2, 'Phân Tích & Báo Cáo Tài Chính'),
  (18, 'Ngân Hàng & Dịch Vụ Tài Chính', 3, 'Dịch Vụ Hỗ Trợ Khách Hàng'),
  (18, 'Ngân Hàng & Dịch Vụ Tài Chính', 4, 'Tuân Thủ & Kiểm Soát Rủi Ro'),
  (18, 'Ngân Hàng & Dịch Vụ Tài Chính', 5, 'Tín Dụng'),
  (18, 'Ngân Hàng & Dịch Vụ Tài Chính', 6, 'Thu Hồi Nợ'),
  (18, 'Ngân Hàng & Dịch Vụ Tài Chính', 7, 'Quản Lý Quỹ'),
  (18, 'Ngân Hàng & Dịch Vụ Tài Chính', 8, 'Đầu Tư Tài Chính'),
  (18, 'Ngân Hàng & Dịch Vụ Tài Chính', 9, 'Môi Giới & Giao Dịch Chứng Khoán'),
  (19, 'Nghệ Thuật, Truyền Thông/In Ấn/Xuất Bản', 1, 'Đạo Diễn Nghệ Thuật/Nhiếp Ảnh'),
  (19, 'Nghệ Thuật, Truyền Thông/In Ấn/Xuất Bản', 2, 'In Ấn & Xuất Bản'),
  (19, 'Nghệ Thuật, Truyền Thông/In Ấn/Xuất Bản', 3, 'Sản Xuất Chương Trình'),
  (20, 'Nhà Hàng - Khách Sạn/Du Lịch', 1, 'Bộ Phận Tiền Sảnh & Dịch Vụ Khách Hàng'),
  (20, 'Nhà Hàng - Khách Sạn/Du Lịch', 2, 'Đặt Phòng Khách Sạn'),
  (20, 'Nhà Hàng - Khách Sạn/Du Lịch', 3, 'Vệ Sinh Buồng Phòng'),
  (20, 'Nhà Hàng - Khách Sạn/Du Lịch', 4, 'Công Ty Kinh Doanh Lữ Hành'),
  (20, 'Nhà Hàng - Khách Sạn/Du Lịch', 5, 'Hướng Dẫn Viên Du Lịch'),
  (20, 'Nhà Hàng - Khách Sạn/Du Lịch', 6, 'Đại Lý Du Lịch'),
  (21, 'Nhân Sự/Tuyển Dụng', 1, 'Gắn Kết Nhân Viên'),
  (21, 'Nhân Sự/Tuyển Dụng', 2, 'Lương Thưởng & Phúc Lợi'),
  (21, 'Nhân Sự/Tuyển Dụng', 3, 'Nhân Sự Tổng Hợp'),
  (21, 'Nhân Sự/Tuyển Dụng', 4, 'Quản Trị Hiệu Suất & Sự Nghiệp'),
  (21, 'Nhân Sự/Tuyển Dụng', 5, 'Đào Tạo & Phát Triển'),
  (21, 'Nhân Sự/Tuyển Dụng', 6, 'Tuyển Dụng'),
  (22, 'Nông/Lâm/Ngư Nghiệp', NULL, NULL),
  (23, 'Pháp Lý', 1, 'Luật Tài Chính Ngân Hàng Thương Mại'),
  (23, 'Pháp Lý', 2, 'Luật Xây Dựng'),
  (23, 'Pháp Lý', 3, 'Tư Vấn Pháp Lý'),
  (23, 'Pháp Lý', 4, 'Luật Lao Động/Hưu Trí'),
  (23, 'Pháp Lý', 5, 'Luật Sở Hữu Trí Tuệ'),
  (23, 'Pháp Lý', 6, 'Thư Ký Luật & Trợ Lý Luật'),
  (23, 'Pháp Lý', 7, 'Quản Lý Thi Hành Pháp Luật'),
  (23, 'Pháp Lý', 8, 'Thư Ký Pháp Lý'),
  (23, 'Pháp Lý', 9, 'Luật Thuế'),
  (24, 'Sản Xuất', 1, 'Quy Trình & Lắp Ráp'),
  (24, 'Sản Xuất', 2, 'Vận Hành Máy Móc'),
  (24, 'Sản Xuất', 3, 'Phân Tích Sản Xuất'),
  (24, 'Sản Xuất', 4, 'Hoạch Định & Quản Lý Sản Xuất'),
  (24, 'Sản Xuất', 5, 'Đảm Bảo/Kiểm Soát/Quản Lý Chất Lượng'),
  (24, 'Sản Xuất', 6, 'Nghiên Cứu & Phát Triển'),
  (24, 'Sản Xuất', 7, 'Dược'),
  (24, 'Sản Xuất', 8, 'Phân Phối Dược Phẩm'),
  (25, 'Thiết Kế', 1, 'Thiết Kế Thời Trang/Trang Sức'),
  (25, 'Thiết Kế', 2, 'Thiết Kế Đồ Họa'),
  (25, 'Thiết Kế', 3, 'Thiết Kế Công Nghiệp/Kỹ Thuật'),
  (25, 'Thiết Kế', 4, 'Chỉnh Sửa Video'),
  (26, 'Tiếp Thị, Quảng Cáo/Truyền Thông', 1, 'Quản Lý Tài Khoản Khách Hàng'),
  (26, 'Tiếp Thị, Quảng Cáo/Truyền Thông', 2, 'Quản Lý Thương Hiệu'),
  (26, 'Tiếp Thị, Quảng Cáo/Truyền Thông', 3, 'Tiếp Thị Nội Dung'),
  (26, 'Tiếp Thị, Quảng Cáo/Truyền Thông', 4, 'Tiếp Thị Trực Tuyến'),
  (26, 'Tiếp Thị, Quảng Cáo/Truyền Thông', 5, 'Quản Lý Sự Kiện'),
  (26, 'Tiếp Thị, Quảng Cáo/Truyền Thông', 6, 'Nghiên Cứu & Phân Tích Thị Trường'),
  (26, 'Tiếp Thị, Quảng Cáo/Truyền Thông', 7, 'Tiếp Thị'),
  (26, 'Tiếp Thị, Quảng Cáo/Truyền Thông', 8, 'Quản Lý & Phát Triển Sản Phẩm'),
  (26, 'Tiếp Thị, Quảng Cáo/Truyền Thông', 9, 'Quan Hệ Công Chúng'),
  (26, 'Tiếp Thị, Quảng Cáo/Truyền Thông', 10, 'Tiếp Thị Thương Mại'),
  (27, 'Vận Tải', 1, 'Dịch Vụ Hàng Không'),
  (27, 'Vận Tải', 2, 'Dịch Vụ Vận Tải Công Cộng'),
  (27, 'Vận Tải', 3, 'Vận Tải Đường Sắt & Hàng Hải'),
  (27, 'Vận Tải', 4, 'Vận Tải Đường Bộ'),
  (28, 'Y Tế/Chăm Sóc Sức Khỏe', 1, 'Bác Sĩ/Điều Trị Đa Khoa/Điều Trị Nội Trú'),
  (28, 'Y Tế/Chăm Sóc Sức Khỏe', 2, 'Kỹ Thuật Viên Y Tế'),
  (28, 'Y Tế/Chăm Sóc Sức Khỏe', 3, 'Y Tá'),
  (28, 'Y Tế/Chăm Sóc Sức Khỏe', 4, 'Dược Sĩ'),
  (28, 'Y Tế/Chăm Sóc Sức Khỏe', 5, 'Tư Vấn Tâm Lý & Công Tác Xã Hội'),
  (29, 'Khác', NULL, NULL)
;
insert into job_functions (parent_id, label, slug, sort_order)
select distinct null::integer, group_label, cc_slugify(group_label), group_sort from _jf_src
on conflict do nothing;
insert into job_functions (parent_id, label, slug, sort_order)
select g.id, s.child_label, cc_slugify(s.group_label) || '--' || cc_slugify(s.child_label), s.child_sort
from _jf_src s join job_functions g on g.parent_id is null and g.label = s.group_label
where s.child_label is not null
on conflict do nothing;
drop table _jf_src;

alter table job_postings add column if not exists job_function_id integer references job_functions(id);
alter table job_postings add column if not exists benefit_codes text[] not null default '{}';
create index if not exists job_postings_job_function on job_postings (job_function_id, published_at desc)
  where status = 'published' and deleted_at is null;
create index if not exists job_postings_benefit_codes on job_postings using gin (benefit_codes)
  where status = 'published' and deleted_at is null;
do $$ begin
  alter table job_postings add constraint job_postings_benefit_codes_check check (benefit_codes <@ array[
    'award','bonus','canteen','health_check','childcare','phone','leave','team_activity','training','transport','laptop','library','travel','gift','other']::text[]);
exception when duplicate_object then null; end $$;

-- Lĩnh vực cũ → nhóm ngành mặc định, để tin cũ và tin đồng bộ từ bảng cũ vẫn có ngành nghề.
alter table job_industries add column if not exists default_job_function_id integer references job_functions(id);
update job_industries i set default_job_function_id = f.id
from (values
  ('cong-nghe-thong-tin', 'Công Nghệ Thông Tin/Viễn Thông'),
  ('ke-toan-kiem-toan', 'Kế Toán/Kiểm Toán'),
  ('marketing-truyen-thong', 'Tiếp Thị, Quảng Cáo/Truyền Thông'),
  ('kinh-doanh-ban-hang', 'Kinh Doanh'),
  ('nhan-su', 'Nhân Sự/Tuyển Dụng'),
  ('tai-chinh-ngan-hang', 'Ngân Hàng & Dịch Vụ Tài Chính'),
  ('san-xuat-ky-thuat', 'Sản Xuất'),
  ('logistics-chuoi-cung-ung', 'Hậu Cần/Xuất Nhập Khẩu/Kho Bãi'),
  ('du-lich-nha-hang-khach-san', 'Nhà Hàng - Khách Sạn/Du Lịch'),
  ('giao-duc-dao-tao', 'Giáo Dục'),
  ('thiet-ke-sang-tao', 'Thiết Kế'),
  ('cham-soc-khach-hang', 'Dịch Vụ Khách Hàng')
) m(industry_slug, group_label)
join job_functions f on f.parent_id is null and f.label = m.group_label
where i.slug = m.industry_slug and i.default_job_function_id is null;

create or replace function cc_job_function_default() returns trigger language plpgsql as $$
begin
  if new.job_function_id is null and new.industry_id is not null then
    new.job_function_id := (select default_job_function_id from job_industries where id = new.industry_id);
  end if;
  return new;
end $$;
drop trigger if exists cc_job_function_default on job_postings;
create trigger cc_job_function_default before insert or update of industry_id, job_function_id on job_postings
  for each row execute function cc_job_function_default();

update job_postings p set job_function_id = i.default_job_function_id
from job_industries i where i.id = p.industry_id and p.job_function_id is null and i.default_job_function_id is not null;

-- Dữ liệu mẫu ("[Mẫu]"): gán chuyên môn cụ thể và phúc lợi để bộ lọc có số liệu khi xem thử.
-- Gọi lại ở cuối deploy/sample-data.sql vì dữ liệu mẫu được nạp sau migration.
create or replace function cc_enrich_sample_postings() returns void language sql as $$
  update job_postings p set job_function_id = c.id
  from (values
    ('%phân tích dữ liệu%', 'Công Nghệ Thông Tin/Viễn Thông', 'Data Engineer/Data Analyst/AI'),
    ('%phân tích nghiệp vụ%', 'Công Nghệ Thông Tin/Viễn Thông', 'Phân Tích Kinh Doanh/Phân Tích Hệ Thống'),
    ('%kiểm thử%', 'Công Nghệ Thông Tin/Viễn Thông', 'QA/QC/Software Testing'),
    ('%lập trình%', 'Công Nghệ Thông Tin/Viễn Thông', 'Phần Mềm Máy Tính'),
    ('%kế toán thuế%', 'Kế Toán/Kiểm Toán', 'Kế Toán Thuế'),
    ('%kế toán tổng hợp%', 'Kế Toán/Kiểm Toán', 'Kế Toán Tổng Hợp'),
    ('%tư vấn tài chính%', 'Ngân Hàng & Dịch Vụ Tài Chính', 'Quản Lý Quan Hệ Khách Hàng'),
    ('%digital marketing%', 'Tiếp Thị, Quảng Cáo/Truyền Thông', 'Tiếp Thị Trực Tuyến'),
    ('%biên tập%', 'Tiếp Thị, Quảng Cáo/Truyền Thông', 'Tiếp Thị Nội Dung'),
    ('%chứng từ xuất nhập khẩu%', 'Hậu Cần/Xuất Nhập Khẩu/Kho Bãi', 'Xuất Nhập Khẩu & Thủ Tục Hải Quan'),
    ('%điều phối vận tải%', 'Hậu Cần/Xuất Nhập Khẩu/Kho Bãi', 'Quản Lý Đội Xe'),
    ('%kỹ sư cơ khí%', 'Khoa Học & Kỹ Thuật', 'Cơ Khí & Điện Lạnh'),
    ('%chất lượng%', 'Sản Xuất', 'Đảm Bảo/Kiểm Soát/Quản Lý Chất Lượng'),
    ('%lễ tân%', 'Nhà Hàng - Khách Sạn/Du Lịch', 'Bộ Phận Tiền Sảnh & Dịch Vụ Khách Hàng'),
    ('%giám sát nhà hàng%', 'Dịch Vụ Ăn Uống', 'Quản Lý F&B')
  ) m(pattern, group_label, child_label)
  join job_functions g on g.parent_id is null and g.label = m.group_label
  join job_functions c on c.parent_id = g.id and c.label = m.child_label
  join companies co on true
  where co.id = p.company_id and co.name like '[Mẫu]%' and lower(p.title) like m.pattern;

  update job_postings p set benefit_codes = case (p.id % 4)
      when 0 then array['bonus','health_check','training','laptop','team_activity']
      when 1 then array['bonus','leave','travel','canteen']
      when 2 then array['award','transport','phone','gift','training']
      else array['bonus','childcare','library','health_check','other'] end
  from companies co
  where co.id = p.company_id and co.name like '[Mẫu]%' and p.benefit_codes = '{}';
$$;
select cc_enrich_sample_postings();
