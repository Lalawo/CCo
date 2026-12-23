# SOC: Đăng tin lên Facebook

Màn hình: `/super-admin/facebook`. API: `/api/admin/recruitment/social/*` (chỉ quản trị nền tảng), `/api/v2/social/visits`, `/api/v2/share-cards/:publicId.png`. Dữ liệu: migration 0015, 0016.

Ràng buộc bên ngoài: Meta đã đóng Groups API từ 22/04/2024. Hệ thống không tự đăng vào group và không dùng công cụ giả lập trình duyệt, vì cách đó vi phạm điều khoản và dễ làm khóa tài khoản lẫn group.

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| SOC-01 | Khai báo nhiều group một lần | Dán danh sách tên và link; link trùng không tạo hai lần; link không phải group Facebook bị từ chối | Đạt | T1; `test:facebook-groups` |
| SOC-02 | Đoán tỉnh thành, ngành, loại tin từ tên group | Nhận cả tên tỉnh cũ đã sáp nhập; quản trị sửa lại được | Đạt | `test:facebook-groups` |
| SOC-03 | Ghép tin với group | Theo tỉnh thành, tên khu vực, ngành nghề, loại tin; để trống là không giới hạn | Đạt | T1 |
| SOC-04 | Chỉ chia sẻ tin thật đang hiển thị | Bỏ tin mẫu, tin thu thập, tin nháp, tin hết hạn, tin quá 21 ngày | Đạt | T1 |
| SOC-05 | Hàng chờ đăng group | Chép nội dung kèm link riêng, mở group, đánh dấu đã đăng hoặc bỏ qua, hoàn tác; nhắc khi đủ số bài trong ngày | Đạt | T1; thử trên trình duyệt với phiên giả lập |
| SOC-06 | Đăng bài đã chọn lên Fanpage | Chỉ đăng bài quản trị đã chọn, đăng ngay hoặc theo lịch; lịch gửi mỗi lần một tin, có giãn cách và giới hạn ngày, từ 7 đến 22 giờ; nhiều máy chủ không đăng trùng | Một phần | T1 với máy chủ Facebook giả; chưa thử với Fanpage thật |
| SOC-07 | Xử lý lỗi Fanpage | Mã truy cập hỏng thì tạm dừng lịch, giữ các bài đang chờ và báo; không rõ kết quả thì không tự đăng lại | Đạt | T1 |
| SOC-08 | Thẻ xem trước khi dán link | Mỗi tin có tiêu đề, mô tả và ảnh 1200×630 riêng trong HTML gốc | Đạt | T1 |
| SOC-09 | Đo hiệu quả theo group | Đếm lượt mở tin và hồ sơ ứng tuyển theo link; chỉ lưu số đếm | Đạt | T1 |
| SOC-10 | Ba mẫu bài Fanpage, không mất phí | Tin nào cũng có 3 mẫu khác nhau ghép từ nội dung tin, không cần khóa; không bài nào tự đăng khi chưa chọn; sửa được trước khi đăng; link, dòng cuối và hashtag do hệ thống thêm | Đạt | T1; thử trên trình duyệt với phiên giả lập |
| SOC-11 | AI viết 3 mẫu bằng gói miễn phí | Tùy chọn, dùng khóa Gemini; chỉ gửi nội dung tin công khai; hết lượt thì chuyển mẫu AI dự phòng, rồi về mẫu có sẵn; đánh dấu số không có trong tin, link, email, số điện thoại | Một phần | T1 với máy chủ Gemini giả; chưa thử với khóa thật |
| SOC-12 | Giữ trong lượt miễn phí | Chỉ viết sẵn tin trong 3 ngày, tối đa 60 tin mỗi 24 giờ; khóa hỏng hoặc hết lượt thì nghỉ một giờ; tắt được | Đạt | T1 |
