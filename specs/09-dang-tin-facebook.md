# SOC: Đăng tin lên Facebook

Màn hình: `/super-admin/facebook`. API: `/api/admin/recruitment/social/*` (chỉ quản trị nền tảng), `/api/v2/social/visits`, `/api/v2/share-cards/:publicId.png`. Dữ liệu: migration 0015.

Ràng buộc bên ngoài: Meta đã đóng Groups API từ 22/04/2024. Hệ thống không tự đăng vào group và không dùng công cụ giả lập trình duyệt, vì cách đó vi phạm điều khoản và dễ làm khóa tài khoản lẫn group.

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| SOC-01 | Khai báo nhiều group một lần | Dán danh sách tên và link; link trùng không tạo hai lần; link không phải group Facebook bị từ chối | Đạt | T1; `test:facebook-groups` |
| SOC-02 | Đoán tỉnh thành, ngành, loại tin từ tên group | Nhận cả tên tỉnh cũ đã sáp nhập; quản trị sửa lại được | Đạt | `test:facebook-groups` |
| SOC-03 | Ghép tin với group | Theo tỉnh thành, tên khu vực, ngành nghề, loại tin; để trống là không giới hạn | Đạt | T1 |
| SOC-04 | Chỉ chia sẻ tin thật đang hiển thị | Bỏ tin mẫu, tin thu thập, tin nháp, tin hết hạn, tin quá 21 ngày | Đạt | T1 |
| SOC-05 | Hàng chờ đăng group | Chép nội dung kèm link riêng, mở group, đánh dấu đã đăng hoặc bỏ qua, hoàn tác; nhắc khi đủ số bài trong ngày | Đạt | T1; thử trên trình duyệt với phiên giả lập |
| SOC-06 | Tự động đăng Fanpage | Tắt sẵn; mỗi lần một tin, có giãn cách và giới hạn ngày, từ 7 đến 22 giờ; nhiều máy chủ không đăng trùng | Một phần | T1 với máy chủ Facebook giả; chưa thử với Fanpage thật |
| SOC-07 | Xử lý lỗi Fanpage | Mã truy cập hỏng thì dừng tự động và báo; không rõ kết quả thì không tự đăng lại | Đạt | T1 |
| SOC-08 | Thẻ xem trước khi dán link | Mỗi tin có tiêu đề, mô tả và ảnh 1200×630 riêng trong HTML gốc | Đạt | T1 |
| SOC-09 | Đo hiệu quả theo group | Đếm lượt mở tin và hồ sơ ứng tuyển theo link; chỉ lưu số đếm | Đạt | T1 |
