# CAN: Ứng viên và sinh viên

Hai cổng tách biệt: `/candidate/*` cho người đi làm và `/student/*` cho sinh viên. Hai cổng dùng chung các màn hình tìm việc và ứng tuyển, khác nhau ở menu, nhãn và các mục dành riêng cho sinh viên (thực tập, thực tập tốt nghiệp, hoạt động trường).
API: `/api/v2/me/*`, `POST /api/v2/job-postings/:id/apply`.

## Quy trình chính

1. Tạo tài khoản (Clerk), lần đăng nhập đầu hệ thống tạo bản ghi người dùng. Nếu email đã xác minh trùng với hồ sơ cũ thì nhận lại hồ sơ đó.
2. Điền hồ sơ: thông tin cá nhân, kinh nghiệm, học vấn, kỹ năng, mong muốn.
3. Tạo CV từ hồ sơ, chọn CV mặc định.
4. Tìm việc, lưu tin, bật thông báo việc làm.
5. Ứng tuyển. Hệ thống chụp lại CV tại thời điểm nộp.
6. Theo dõi từng bước xử lý, nhận thông báo, xác nhận lịch phỏng vấn, rút đơn khi cần.

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| CAN-01 | Tự điền và sửa hồ sơ | Lưu hồ sơ trả lại đúng dữ liệu; mức hoàn thiện được tính lại | Đạt | T1 |
| CAN-02 | Chọn ai được xem hồ sơ | Hồ sơ "ẩn" không xuất hiện trong tìm ứng viên | Đạt | T1 |
| CAN-03 | Quản lý nhiều CV, một CV mặc định | Tạo, sửa, xóa, đặt mặc định; in ra PDF từ trình duyệt | Một phần | API trong T1; in PDF chưa chạy thử phiên thật |
| CAN-04 | Tải tệp CV có sẵn (PDF, DOCX) | Tải lên, lưu riêng tư, đính kèm khi ứng tuyển | Đạt | PDF, DOCX tối đa 5 MB, 5 tệp mỗi tài khoản; kiểm tra nội dung tệp, chặn macro; chỉ người nhận đơn mở được. T1 `role-workflows` (30/12/2026) |
| CAN-05 | Ứng tuyển một lần cho mỗi tin | Nộp lần hai trả 409; tin không công khai trả 404 | Đạt | T1 |
| CAN-06 | Theo dõi đơn theo bước | Thấy bước hiện tại, lịch sử, lời nhắn; không thấy ghi chú nội bộ và điểm chấm | Đạt | T1 |
| CAN-07 | Biết khi nhà tuyển dụng đã xem hồ sơ | Đơn có thời điểm xem; trang "NTD xem hồ sơ" đếm lượt | Đạt | T1 |
| CAN-08 | Rút đơn | Đơn chuyển "Đã rút"; nhà tuyển dụng không đổi bước được nữa | Đạt | T1 |
| CAN-09 | Xác nhận lịch phỏng vấn | Lịch hiện trong cổng; bấm xác nhận lưu thời điểm | Đạt | T1 |
| CAN-10 | Lưu tin | Lưu, bỏ lưu, xem danh sách | Đạt | T1 |
| CAN-11 | Gợi ý việc theo kỹ năng có giải thích | Mỗi gợi ý nêu kỹ năng khớp và kỹ năng còn thiếu; không có điểm phần trăm tự bịa | Đạt | T1 |
| CAN-12 | Cổng sinh viên dùng dữ liệu thật | `/student`, hồ sơ, CV, đơn, lịch, thông báo đọc từ API; không còn tin và điểm khớp mẫu | Một phần | Đã nối; chưa chạy thử phiên thật. Company Tour, Career Fair, Learning Hub, AI Coach vẫn là Demo có nhãn |
| CAN-13 | Thực tập tốt nghiệp qua nhà trường | Sinh viên nộp nguyện vọng, trường chuyển tới doanh nghiệp, theo dõi kết quả | Một phần | `/student/internships` chạy dữ liệu thật (INT-01..07, T1); nhật ký và đánh giá ở đợt 2. GAP-02 |
| CAN-14 | Học vấn được nhà trường xác nhận | Trường xác nhận thì hồ sơ có dấu "đã xác thực" | Đạt | `/school-admin/education-verification`. T1 |
