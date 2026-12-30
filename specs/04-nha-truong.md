# SCH: Nhà trường

Màn hình: `/school-admin/*`. API: `/api/education/*`, `/api/school/*`, `/api/v2/school/*`.
Quyền: bản ghi `school_memberships` với vai trò `SCHOOL_ADMIN` của đúng trường, hoặc quản trị nền tảng.

## Quy trình tự phục vụ

1. Quản trị nền tảng tạo trường và cấp quyền `SCHOOL_ADMIN` cho tài khoản của trường.
2. Trường tự điền hồ sơ: giới thiệu, cơ sở, khoa, ngành, minh chứng.
3. Trường đăng tin tuyển dụng hoặc thực tập của chính trường. Tin dùng chung form, quy tắc duyệt và danh mục với tin của doanh nghiệp.
4. Trường nhận và xử lý hồ sơ ứng tuyển vào tin của trường.
5. Trường quản lý đào tạo, tuyển sinh, tin tuyển sinh, điểm chuẩn.

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| SCH-01 | Trường tự sửa hồ sơ | `PUT /education/schools/:id/profile` lưu thay đổi và ghi lịch sử | Một phần | Có API, màn hình Cài đặt và kiểm thử chính sách quyền; theo quét mã, chưa chạy thử phiên thật |
| SCH-02 | Chỉ quản trị của đúng trường thao tác được | Tài khoản trường khác hoặc doanh nghiệp nhận 403 | Đạt | T1 (tin của trường), T2, `educationAccessPolicy.test.js` |
| SCH-03 | Trường đăng tin tuyển dụng và thực tập | Tạo, sửa, gửi duyệt, tạm ẩn, đóng, xóa; tin hiện ở `/viec-lam` hoặc `/thuc-tap` với tên trường | Đạt | T1 |
| SCH-04 | Tin của trường chưa xác minh phải qua duyệt | Hồ sơ trường chưa "verified" thì tin vào Chờ duyệt | Đạt | T1 |
| SCH-05 | Trường xử lý hồ sơ ứng tuyển vào tin của mình | Xem danh sách, mở hồ sơ, đổi bước; doanh nghiệp khác không xem được | Một phần | API trong T1; màn hình `/school-admin/job-applications` chưa chạy thử phiên thật |
| SCH-06 | Tự đăng ký trường mới | Trường gửi yêu cầu mở tài khoản, nền tảng duyệt | Đạt | Gửi yêu cầu ngay trong không gian nhà trường, quản trị duyệt ở "Tài khoản nhà trường". T1 |
| SCH-07 | Quản lý đào tạo 5 mục (khoa, chương trình, khóa, lớp, sinh viên) | Thêm, sửa, nhập từ tệp | Một phần | Có API và kiểm thử nhập tệp; theo quét mã |
| SCH-08 | Quản lý tuyển sinh và tin tuyển sinh | Tạo đợt, nhận câu hỏi tư vấn, đăng tin có kiểm chứng nguồn | Một phần | Có API và kiểm thử xác minh nguồn; theo quét mã |
| SCH-09 | Quản lý điểm chuẩn có nguồn | Nhập điểm kèm nguồn, duyệt, lưu lịch sử sửa | Một phần | Có kiểm thử chính sách và lịch sử; theo quét mã |
| SCH-10 | Danh sách sinh viên của trường được bảo vệ | Chỉ quản trị trường đọc được email, điểm | Một phần | T2 xác nhận chính sách; chưa thử phiên thật |
| SCH-11 | Theo dõi thực tập của sinh viên | Trường xem sinh viên đang thực tập ở đâu, nhật ký, đánh giá | Một phần | Đợt, duyệt và xác nhận ba bên chạy dữ liệu thật (INT-01..07, T1); nhật ký và đánh giá ở đợt 2. Xem `08-thuc-tap-ba-ben.md` |
| SCH-12 | Logo, ảnh trường gửi kèm yêu cầu quyền quản trị | Người duyệt xem được ảnh; duyệt xong ảnh điền vào chỗ trường còn trống, không ghi đè ảnh đang có | Đạt | T1 |
