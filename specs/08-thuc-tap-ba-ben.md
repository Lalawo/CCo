# INT: Thực tập ba bên (sinh viên, nhà trường, doanh nghiệp)

Màn hình:
- Sinh viên: `/student/internships` (liên kết mã sinh viên, đăng ký đợt, khai nơi thực tập, theo dõi xác nhận).
- Nhà trường: `/school-admin/internship-terms` (đợt thực tập), `/school-admin/internship-queue` (hàng chờ duyệt), `/school-admin/internships` (sinh viên thực tập).
- Doanh nghiệp: `/employer/interns` (đề nghị tiếp nhận, thực tập sinh); thông tin thực tập trong form tin thực tập.
- Người hướng dẫn không có tài khoản: `/xac-nhan-thuc-tap/:token`.

API: `/api/v2/me/internships*`, `/api/v2/me/student-link`, `/api/v2/school/:schoolId/internship-*`, `/api/v2/employer/.../internship-placements`, `/api/v2/internship-confirmations/:token`.
Bảng: `internship_terms`, `internship_term_targets`, `internship_registrations`, `internship_placements`, `internship_confirmation_tokens` (migration `0009_internship_core.sql`).
Thiết kế đầy đủ: tài liệu "Thiết kế tuyển sinh và thực tập" trong thư mục dự án.

## Ba đường tìm nơi thực tập

| Đường | Ai khởi tạo | Thỏa thuận sinh ra khi |
| --- | --- | --- |
| A. Ứng tuyển tin trên sàn | Sinh viên ứng tuyển, doanh nghiệp chọn "Trúng tuyển" | Doanh nghiệp chuyển hồ sơ sang Trúng tuyển; doanh nghiệp coi như đã xác nhận, chờ trường duyệt |
| B. Tự liên hệ | Sinh viên khai doanh nghiệp và người hướng dẫn | Sinh viên gửi đăng ký; trường duyệt rồi gửi link xác nhận cho người hướng dẫn |
| C. Trường phân bổ | Nhà trường ghép | Đợt 2 (bảng phân bổ) |

Thỏa thuận chỉ có hiệu lực (`confirmed`) khi trường đã duyệt và doanh nghiệp đã xác nhận. Một bên từ chối thì thỏa thuận thành `rejected` và đăng ký trở lại "Đủ điều kiện".

## Yêu cầu

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| INT-01 | Trường mở đợt thực tập cho đúng đối tượng | Đợt có đối tượng là ngành, khóa hoặc lớp; sinh viên ngoài đối tượng không thấy đợt và không đăng ký được | Một phần | T1 (`internship.integration.test.ts`) kiểm tra người ngoài trường và đợt nháp không thấy; lọc theo ngành, khóa, lớp có mã nhưng chưa có kiểm thử riêng |
| INT-02 | Kiểm tra điều kiện khi đăng ký | Thiếu tín chỉ hoặc điểm TB thì bị chặn kèm lý do; thiếu dữ liệu thì vào hàng chờ cán bộ kiểm tra | Đạt | T1 |
| INT-03 | Một thỏa thuận còn hiệu lực mỗi đăng ký | Khai thỏa thuận thứ hai khi cái đầu còn chờ hoặc đã xác nhận trả 409; chỉ mục duy nhất `internship_placements_live_idx` | Đạt | T1 |
| INT-04 | Doanh nghiệp xác nhận không cần đăng nhập | Link hiệu lực 14 ngày, dùng một lần, lưu dạng băm; ghi họ tên, chức vụ, email nhận link, IP và thời điểm; tạo link mới làm link cũ hết hiệu lực | Đạt | T1 |
| INT-05 | Đường A nối với đợt của trường | Doanh nghiệp chuyển sang Trúng tuyển hồ sơ của sinh viên có đăng ký đợt thì sinh ra thỏa thuận chờ trường duyệt | Đạt | T1 |
| INT-06 | Chỉ "Đang thực tập" khi đủ hai xác nhận | Thiếu trường duyệt hoặc doanh nghiệp xác nhận thì không thành `confirmed` | Đạt | T1 |
| INT-07 | Điểm TB chỉ hiện cho doanh nghiệp khi sinh viên cho phép | Hồ sơ ứng tuyển và danh sách thực tập sinh phía doanh nghiệp không trả điểm khi `share_gpa = false` | Đạt | T1 |
| INT-08 | Nhật ký tuần và nhắc trễ | Quá 2 tuần không nộp thì giảng viên hướng dẫn nhận thông báo | Chưa có | Đợt 2 |
| INT-09 | Đánh giá theo mẫu của đợt | Form doanh nghiệp hiện đúng tiêu chí trường cấu hình | Chưa có | Đợt 2 (tiêu chí đã lưu theo đợt) |
| INT-10 | Điểm tổng theo trọng số của đợt | Điểm cuối bằng tổng có trọng số; khoa duyệt mới công bố | Chưa có | Đợt 2 (trọng số đã lưu, tổng phải bằng 100) |
| INT-11 | Tin thực tập đủ thông tin nhận sinh viên | Tin thực tập thiếu ngày bắt đầu, thời lượng, lịch làm, ngành nhận, loại thực tập hoặc người hướng dẫn không đăng được; nhận thực tập học phần hoặc tốt nghiệp thì phải đồng ý ký giấy của trường | Đạt | T1 (`recruitment.integration.test.ts`) |

## Quyền và dữ liệu nhạy cảm

- Sinh viên chỉ thấy đăng ký của mình. Liên kết hồ sơ với dữ liệu trường cần mã sinh viên và ngày sinh, giới hạn 5 lần mỗi 10 phút; tự liên kết khi email tài khoản trùng email trường đã khai.
- Cán bộ trường chỉ thấy đăng ký và thỏa thuận của trường mình (`requireSchoolAccess`).
- Doanh nghiệp chỉ thấy thỏa thuận có `company_id` của mình; trả lời cần vai trò Chuyên viên tuyển dụng trở lên.
- Email người hướng dẫn trên tin thực tập không công khai; trang tin chỉ hiện tên và chức vụ.
- Người liên hệ khẩn cấp của sinh viên chỉ cán bộ trường xem được. Hiện lưu dạng văn bản thường trong cơ sở dữ liệu (xem GAP-02).

## Màn hình đã chạy thử

Các màn hình sau đăng nhập chưa chạy thử trên trình duyệt vì môi trường phát triển không có khóa Clerk thật; API phía sau nằm trong T1. Kiểm tra kiểu (T3) và điều hướng cổng trường (T4) đạt.
