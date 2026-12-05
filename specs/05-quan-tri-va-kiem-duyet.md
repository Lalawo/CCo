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
| ADM-07 | Công cụ thu thập tin từ nguồn ngoài có duyệt | Tin thu thập phải được duyệt mới công khai; tin đã duyệt xuất hiện trong tìm kiếm | Một phần | Có API; tin đã duyệt vào danh mục chung qua đồng bộ (T1). Luồng thu thập chưa chạy thử |
| ADM-08 | Quản lý người dùng | Xem, khóa, mở khóa tài khoản | Demo | Màn hình chỉ đọc; thao tác khóa chưa có mutation. GAP-12 |
| ADM-09 | Phân quyền | Cấp, thu hồi vai trò qua giao diện | Demo | `/super-admin/permissions` dùng dữ liệu mẫu. GAP-12 |
| ADM-10 | Nhật ký thao tác | Xem ai đã làm gì, khi nào | Demo | Bảng `audit_logs` có, màn hình `/super-admin/logs` dùng dữ liệu mẫu. GAP-12 |
| ADM-11 | Phân tích và thanh toán | Số liệu thật về lượt xem, doanh thu | Demo | `/super-admin/analytics`, `/payments` dùng dữ liệu mẫu. GAP-12 |
| ADM-12 | Mẫu email, thư viện ảnh, cấu hình tuyển dụng | Lưu và áp dụng cấu hình | Demo | Ba màn hình dùng dữ liệu mẫu. GAP-12 |
