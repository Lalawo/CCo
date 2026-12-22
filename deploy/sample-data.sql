-- SAMPLE DATA for trying out the interface. Every company, school and event here is fictional and
-- carries the "[Mẫu]" prefix so visitors can tell. Loaded only when SEED_SAMPLE_DATA=on and the
-- database has no companies yet. Remove it later with deploy/remove-sample-data.sql.
BEGIN;

-- Industry list: reference categories, kept after the sample data is removed.
INSERT INTO job_industries (label, slug, active, sort_order) VALUES
  ('Công nghệ thông tin', 'cong-nghe-thong-tin', true, 1),
  ('Kế toán - Kiểm toán', 'ke-toan-kiem-toan', true, 2),
  ('Marketing - Truyền thông', 'marketing-truyen-thong', true, 3),
  ('Kinh doanh - Bán hàng', 'kinh-doanh-ban-hang', true, 4),
  ('Nhân sự', 'nhan-su', true, 5),
  ('Tài chính - Ngân hàng', 'tai-chinh-ngan-hang', true, 6),
  ('Sản xuất - Kỹ thuật', 'san-xuat-ky-thuat', true, 7),
  ('Logistics - Chuỗi cung ứng', 'logistics-chuoi-cung-ung', true, 8),
  ('Du lịch - Nhà hàng - Khách sạn', 'du-lich-nha-hang-khach-san', true, 9),
  ('Giáo dục - Đào tạo', 'giao-duc-dao-tao', true, 10),
  ('Thiết kế - Sáng tạo', 'thiet-ke-sang-tao', true, 11),
  ('Chăm sóc khách hàng', 'cham-soc-khach-hang', true, 12)
ON CONFLICT DO NOTHING;

CREATE TEMP TABLE _c (k text PRIMARY KEY, id integer) ON COMMIT DROP;
WITH ins AS (
  INSERT INTO companies (name, industry, province, address, description, size, established_year, status, review_decision)
  SELECT '[Mẫu] ' || n, i, p, a, 'Dữ liệu mẫu để xem thử giao diện, không phải doanh nghiệp thật. ' || d, s, y, 'active', 'approved'
  FROM (VALUES
    ('Công ty Phần mềm Sao Mai', 'Công nghệ thông tin', 'TP.HCM', 'Quận 1, TP.HCM', 'Phát triển phần mềm quản lý cho doanh nghiệp vừa và nhỏ.', '50-199', '2016'),
    ('Công ty Giải pháp Số Bình Minh', 'Công nghệ thông tin', 'Hà Nội', 'Cầu Giấy, Hà Nội', 'Tư vấn và triển khai chuyển đổi số.', '200-499', '2012'),
    ('Công ty Kế toán An Tâm', 'Kế toán - Kiểm toán', 'Hà Nội', 'Đống Đa, Hà Nội', 'Dịch vụ kế toán, thuế và kiểm toán.', '10-49', '2018'),
    ('Công ty Truyền thông Lá Xanh', 'Marketing - Truyền thông', 'TP.HCM', 'Quận 3, TP.HCM', 'Dịch vụ tiếp thị số và sản xuất nội dung.', '10-49', '2019'),
    ('Công ty Vận tải Đường Mới', 'Logistics - Chuỗi cung ứng', 'Hải Phòng', 'Hải An, Hải Phòng', 'Giao nhận và kho vận.', '200-499', '2009'),
    ('Công ty Cơ khí Trường Sơn', 'Sản xuất - Kỹ thuật', 'Bình Dương', 'Thuận An, Bình Dương', 'Gia công cơ khí chính xác.', '500-999', '2005'),
    ('Khách sạn Biển Xanh', 'Du lịch - Nhà hàng - Khách sạn', 'Đà Nẵng', 'Sơn Trà, Đà Nẵng', 'Khách sạn nghỉ dưỡng ven biển.', '50-199', '2014'),
    ('Công ty Tài chính Vững Bước', 'Tài chính - Ngân hàng', 'TP.HCM', 'Quận 7, TP.HCM', 'Tư vấn tài chính cá nhân và doanh nghiệp.', '50-199', '2015')
  ) v(n, i, p, a, d, s, y)
  RETURNING id, name
)
INSERT INTO _c SELECT name, id FROM ins;

INSERT INTO schools (name, code, region, province, address, description, type, ownership, established_year)
VALUES
  ('[Mẫu] Trường Đại học Phương Nam', 'MAU01', 'Miền Nam', 'TP.HCM', 'TP.HCM', 'Dữ liệu mẫu để xem thử giao diện, không phải trường thật.', 'Đại học', 'Tư thục', '1998'),
  ('[Mẫu] Trường Đại học Hồng Hà', 'MAU02', 'Miền Bắc', 'Hà Nội', 'Hà Nội', 'Dữ liệu mẫu để xem thử giao diện, không phải trường thật.', 'Đại học', 'Công lập', '1976'),
  ('[Mẫu] Trường Cao đẳng Kỹ thuật Miền Trung', 'MAU03', 'Miền Trung', 'Đà Nẵng', 'Đà Nẵng', 'Dữ liệu mẫu để xem thử giao diện, không phải trường thật.', 'Cao đẳng', 'Công lập', '2001');

INSERT INTO jobs (title, company_id, location, province, industry, job_type, salary_min, salary_max, description, requirements, status)
SELECT t, (SELECT id FROM _c WHERE k = '[Mẫu] ' || c), l, p, i, jt, smin, smax,
       'Tin tuyển dụng mẫu để xem thử giao diện. ' || d, r, 'active'
FROM (VALUES
  ('Lập trình viên Frontend (React)', 'Công ty Phần mềm Sao Mai', 'Quận 1, TP.HCM', 'TP.HCM', 'Công nghệ thông tin', 'full-time', 15000000, 25000000, 'Xây dựng giao diện web cho sản phẩm quản lý bán hàng.', 'Có 1 năm kinh nghiệm React, TypeScript. Biết làm việc với REST API.'),
  ('Lập trình viên Backend (Node.js)', 'Công ty Phần mềm Sao Mai', 'Quận 1, TP.HCM', 'TP.HCM', 'Công nghệ thông tin', 'full-time', 18000000, 30000000, 'Phát triển API và dịch vụ nền cho hệ thống.', 'Có 2 năm kinh nghiệm Node.js, PostgreSQL.'),
  ('Kiểm thử phần mềm (QA)', 'Công ty Giải pháp Số Bình Minh', 'Cầu Giấy, Hà Nội', 'Hà Nội', 'Công nghệ thông tin', 'full-time', 12000000, 18000000, 'Viết và thực hiện kịch bản kiểm thử.', 'Cẩn thận, có kiến thức về quy trình kiểm thử.'),
  ('Chuyên viên phân tích nghiệp vụ', 'Công ty Giải pháp Số Bình Minh', 'Cầu Giấy, Hà Nội', 'Hà Nội', 'Công nghệ thông tin', 'full-time', 16000000, 26000000, 'Thu thập yêu cầu và viết tài liệu đặc tả.', 'Kỹ năng giao tiếp tốt, có kinh nghiệm viết tài liệu.'),
  ('Kế toán tổng hợp', 'Công ty Kế toán An Tâm', 'Đống Đa, Hà Nội', 'Hà Nội', 'Kế toán - Kiểm toán', 'full-time', 12000000, 17000000, 'Lập báo cáo tài chính và báo cáo thuế cho khách hàng.', 'Tốt nghiệp ngành kế toán, có 2 năm kinh nghiệm.'),
  ('Kế toán thuế', 'Công ty Kế toán An Tâm', 'Đống Đa, Hà Nội', 'Hà Nội', 'Kế toán - Kiểm toán', 'full-time', 10000000, 15000000, 'Kê khai và quyết toán thuế.', 'Nắm vững quy định thuế hiện hành.'),
  ('Chuyên viên Digital Marketing', 'Công ty Truyền thông Lá Xanh', 'Quận 3, TP.HCM', 'TP.HCM', 'Marketing - Truyền thông', 'full-time', 11000000, 18000000, 'Lập kế hoạch và chạy quảng cáo trên các nền tảng số.', 'Có kinh nghiệm quảng cáo Facebook, Google.'),
  ('Biên tập viên nội dung', 'Công ty Truyền thông Lá Xanh', 'Quận 3, TP.HCM', 'TP.HCM', 'Marketing - Truyền thông', 'part-time', 5000000, 8000000, 'Viết bài cho website và mạng xã hội.', 'Viết tốt, đúng chính tả.'),
  ('Nhân viên điều phối vận tải', 'Công ty Vận tải Đường Mới', 'Hải An, Hải Phòng', 'Hải Phòng', 'Logistics - Chuỗi cung ứng', 'full-time', 9000000, 14000000, 'Lên lịch và theo dõi các chuyến hàng.', 'Chịu được áp lực, thành thạo Excel.'),
  ('Nhân viên chứng từ xuất nhập khẩu', 'Công ty Vận tải Đường Mới', 'Hải An, Hải Phòng', 'Hải Phòng', 'Logistics - Chuỗi cung ứng', 'full-time', 10000000, 15000000, 'Chuẩn bị bộ chứng từ xuất nhập khẩu.', 'Tiếng Anh đọc hiểu tốt.'),
  ('Kỹ sư cơ khí', 'Công ty Cơ khí Trường Sơn', 'Thuận An, Bình Dương', 'Bình Dương', 'Sản xuất - Kỹ thuật', 'full-time', 14000000, 22000000, 'Thiết kế và giám sát gia công chi tiết.', 'Thành thạo AutoCAD hoặc SolidWorks.'),
  ('Nhân viên quản lý chất lượng', 'Công ty Cơ khí Trường Sơn', 'Thuận An, Bình Dương', 'Bình Dương', 'Sản xuất - Kỹ thuật', 'full-time', 10000000, 15000000, 'Kiểm tra chất lượng sản phẩm theo tiêu chuẩn.', 'Hiểu về ISO 9001 là lợi thế.'),
  ('Lễ tân khách sạn', 'Khách sạn Biển Xanh', 'Sơn Trà, Đà Nẵng', 'Đà Nẵng', 'Du lịch - Nhà hàng - Khách sạn', 'full-time', 7000000, 10000000, 'Đón tiếp và làm thủ tục cho khách.', 'Giao tiếp tiếng Anh cơ bản.'),
  ('Giám sát nhà hàng', 'Khách sạn Biển Xanh', 'Sơn Trà, Đà Nẵng', 'Đà Nẵng', 'Du lịch - Nhà hàng - Khách sạn', 'full-time', 10000000, 14000000, 'Quản lý ca làm việc của nhà hàng.', 'Có 2 năm kinh nghiệm ở vị trí tương đương.'),
  ('Chuyên viên tư vấn tài chính', 'Công ty Tài chính Vững Bước', 'Quận 7, TP.HCM', 'TP.HCM', 'Tài chính - Ngân hàng', 'full-time', 12000000, 25000000, 'Tư vấn giải pháp tài chính cho khách hàng.', 'Kỹ năng tư vấn và trình bày tốt.'),
  ('Chuyên viên phân tích dữ liệu', 'Công ty Tài chính Vững Bước', 'Quận 7, TP.HCM', 'TP.HCM', 'Tài chính - Ngân hàng', 'full-time', 16000000, 28000000, 'Phân tích dữ liệu khách hàng và lập báo cáo.', 'Thành thạo SQL, biết Python là lợi thế.')
) v(t, c, l, p, i, jt, smin, smax, d, r);

INSERT INTO internships (title, company_id, location, province, industry, duration, stipend, description, requirements, status)
SELECT t, (SELECT id FROM _c WHERE k = '[Mẫu] ' || c), l, p, i, du, st,
       'Tin thực tập mẫu để xem thử giao diện. ' || d, r, 'active'
FROM (VALUES
  ('Thực tập sinh Lập trình Web', 'Công ty Phần mềm Sao Mai', 'Quận 1, TP.HCM', 'TP.HCM', 'Công nghệ thông tin', '3 tháng', 4000000, 'Tham gia phát triển tính năng nhỏ cùng nhóm sản phẩm.', 'Sinh viên năm 3, năm 4 ngành công nghệ thông tin.'),
  ('Thực tập sinh Kiểm thử', 'Công ty Giải pháp Số Bình Minh', 'Cầu Giấy, Hà Nội', 'Hà Nội', 'Công nghệ thông tin', '3 tháng', 3500000, 'Hỗ trợ kiểm thử thủ công.', 'Cẩn thận, ham học hỏi.'),
  ('Thực tập sinh Kế toán', 'Công ty Kế toán An Tâm', 'Đống Đa, Hà Nội', 'Hà Nội', 'Kế toán - Kiểm toán', '4 tháng', 3000000, 'Hỗ trợ nhập liệu và sắp xếp chứng từ.', 'Sinh viên năm cuối ngành kế toán.'),
  ('Thực tập sinh Marketing', 'Công ty Truyền thông Lá Xanh', 'Quận 3, TP.HCM', 'TP.HCM', 'Marketing - Truyền thông', '3 tháng', 3000000, 'Hỗ trợ sản xuất nội dung mạng xã hội.', 'Yêu thích viết và thiết kế.'),
  ('Thực tập sinh Logistics', 'Công ty Vận tải Đường Mới', 'Hải An, Hải Phòng', 'Hải Phòng', 'Logistics - Chuỗi cung ứng', '3 tháng', 3500000, 'Hỗ trợ theo dõi đơn hàng.', 'Sinh viên ngành logistics, kinh tế.'),
  ('Thực tập sinh Kỹ thuật cơ khí', 'Công ty Cơ khí Trường Sơn', 'Thuận An, Bình Dương', 'Bình Dương', 'Sản xuất - Kỹ thuật', '6 tháng', 4500000, 'Học việc tại xưởng gia công.', 'Sinh viên ngành cơ khí.'),
  ('Thực tập sinh Lễ tân', 'Khách sạn Biển Xanh', 'Sơn Trà, Đà Nẵng', 'Đà Nẵng', 'Du lịch - Nhà hàng - Khách sạn', '3 tháng', 3000000, 'Hỗ trợ bộ phận lễ tân.', 'Sinh viên ngành du lịch, khách sạn.'),
  ('Thực tập sinh Phân tích tài chính', 'Công ty Tài chính Vững Bước', 'Quận 7, TP.HCM', 'TP.HCM', 'Tài chính - Ngân hàng', '4 tháng', 4000000, 'Hỗ trợ tổng hợp số liệu và lập báo cáo.', 'Sinh viên ngành tài chính, thành thạo Excel.')
) v(t, c, l, p, i, du, st, d, r);

INSERT INTO career_fairs (name, description, start_date, end_date, location, company_count, attendee_count, status)
VALUES ('[Mẫu] Ngày hội việc làm sinh viên', 'Sự kiện mẫu để xem thử giao diện, không phải sự kiện thật.',
        current_date + 30, current_date + 31, 'TP.HCM', 0, 0, 'upcoming');

-- Ngành nghề chi tiết và phúc lợi cho tin mẫu (hàm tạo ở migration 0012).
SELECT cc_enrich_sample_postings();

COMMIT;
