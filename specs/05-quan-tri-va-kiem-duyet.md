# ADM: Quản trị nền tảng và kiểm duyệt

Màn hình: `/super-admin/*`. API: `/api/admin/*`. Mọi đường dẫn `/api/admin/*` yêu cầu vai trò `SYSTEM_ADMIN` hoặc `SUPER_ADMIN` lưu trong cơ sở dữ liệu.

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| ADM-01 | Duyệt hồ sơ doanh nghiệp | Duyệt, yêu cầu bổ sung, từ chối; hai trường hợp sau phải có lý do; gửi email khi có SMTP | Một phần | Có API và màn hình `/super-admin/companies`; theo quét mã |
| ADM-02 | Duyệt doanh nghiệp thì báo trong ứng dụng và mở các tin đang chờ | Quản trị viên doanh nghiệp nhận thông báo; tin chờ duyệt chưa từng bị từ chối chuyển sang hiển thị | Đạt | T1 |
| ADM-03 | Hàng chờ duyệt tin | Xem nội dung, duyệt, từ chối kèm lý do; người đăng được báo | Đạt | T1 (API); màn hình `/super-admin/recruitment-moderation` chưa thử phiên thật |
| ADM-04 | Duyệt đánh giá công ty và báo cáo lương | Chỉ nội dung đã duyệt mới công khai | Đạt | T1 |
| ADM-05 | API quản trị từ chối người không phải quản trị | Người thường nhận 401 hoặc 403 | Đạt | T2 |
| ADM-06 | Quản lý danh mục ngành nghề, tỉnh thành | Thêm, sửa, xóa ngành | Một phần | Có API; theo quét mã |
| ADM-07 | Công cụ thu thập tin từ nguồn ngoài có duyệt | Tin thu thập chờ duyệt, trừ khi đạt điều kiện duyệt tự động (ADM-14); tin đã duyệt xuất hiện trong tìm kiếm kèm link tin gốc; tuân theo robots.txt; tin đã lấy không lấy lại | Một phần | T1 với trang tuyển dụng giả; CareerViet đọc từ trang danh sách công khai vì robots.txt cấm API nội bộ; phần này chưa chạy thử với trang thật |
| ADM-08 | Quản lý người dùng | Xem, khóa, mở khóa tài khoản | Đạt | Tìm, xem, khóa kèm lý do, mở khóa; tài khoản bị khóa mất mọi quyền ngay. T1 `role-workflows` (30/12/2026) |
| ADM-09 | Phân quyền | Cấp, thu hồi vai trò qua giao diện | Đạt | Chỉ quản trị cấp cao nhất cấp, thu hồi quyền nền tảng; quyền trong doanh nghiệp, trường do đơn vị tự quản lý. T1 `role-workflows` (30/12/2026) |
| ADM-10 | Nhật ký thao tác | Xem ai đã làm gì, khi nào | Đạt | Ghi mọi thao tác thay đổi qua `/admin`, lọc và tải CSV; chỉ giữ trường quyết định, không giữ dữ liệu cá nhân. T1 `role-workflows` (30/12/2026) |
| ADM-11 | Phân tích và thanh toán | Số liệu thật về lượt xem, doanh thu | Một phần | Thống kê và đơn hàng dùng dữ liệu thật; đơn hàng nhập tay. GAP-29 |
| ADM-12 | Mẫu email, thư viện ảnh, cấu hình tuyển dụng | Lưu và áp dụng cấu hình | Một phần | Thư viện ảnh và trang Hệ thống dùng dữ liệu thật. Đã bỏ màn hình mẫu "Mẫu email" và "Cấu hình tuyển dụng" vì chưa có chức năng phía sau. GAP-12 |
| ADM-13 | Duyệt tất cả tin thu thập đang chờ | Xác nhận trước khi đăng; báo số tin có cảnh báo và cho chọn chỉ duyệt tin không có cảnh báo; không đụng tới tin chờ duyệt của doanh nghiệp | Đạt | T1; thử trên trình duyệt với phiên giả lập |
| ADM-14 | Duyệt tự động theo điều kiện | Bật tắt được; điều kiện về tên công ty, tỉnh thành, ngành nghề, độ dài mô tả, từ khóa cảnh báo; tin không đạt vẫn chờ và ghi rõ lý do | Đạt | T1; thử trên trình duyệt với phiên giả lập |
| ADM-15 | Chọn trang web thu thập | Đánh dấu trang cần lấy; thêm trang mới có dữ liệu JobPosting, đọc thử trước khi thêm; từ chối trang đang khóa và địa chỉ mạng nội bộ; xóa được mọi trang, kể cả trang có sẵn, và trang đã xóa không tự hiện lại | Đạt | T1 |
| ADM-16 | Chạy định kỳ | Mỗi 6 giờ, 12 giờ, hàng ngày, tuần, tháng theo giờ Việt Nam; nhiều máy chủ không chạy trùng; lỡ giờ do máy chủ tắt thì chạy khi bật lại; dừng được giữa chừng | Đạt | T1 |
| ADM-17 | Lấy đầy đủ thông tin của tin thu thập | Lương, hạn nộp, cấp bậc, hình thức, làm từ xa, số lượng, kinh nghiệm, phúc lợi, kỹ năng, học vấn; logo, giới thiệu, địa chỉ, quy mô công ty; điều gì nguồn không ghi thì để trống; không ghi đè thông tin đã có; tin lấy trước đây được đọc lại một lần để bổ sung; tin nguồn báo hết hạn thì ngừng hiển thị | Đạt một phần | T1 với trang giả lập; chưa thử trên CareerViet thật |
