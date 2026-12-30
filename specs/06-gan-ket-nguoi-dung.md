# ENG: Gắn kết người dùng

Mục tiêu: người dùng có lý do quay lại mỗi tuần, và mọi con số hiển thị đều tính từ dữ liệu thật.

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| ENG-01 | Thông báo việc làm theo tiêu chí đã lưu | Có tin mới khớp thì tạo một thông báo trong ứng dụng; không khớp thì im lặng; không gửi lặp trong cùng chu kỳ | Đạt | T1 |
| ENG-02 | Thông báo khi đơn đổi bước và khi có lịch phỏng vấn | Ứng viên nhận thông báo kèm liên kết tới đơn | Đạt | T1 |
| ENG-03 | Theo dõi doanh nghiệp | Bấm theo dõi; khi doanh nghiệp có tin mới hiển thị lần đầu thì người theo dõi nhận thông báo, mỗi tin một lần | Đạt | T1 |
| ENG-04 | Đánh giá công ty ẩn danh có kiểm duyệt | Mỗi người một đánh giá cho mỗi công ty; chỉ hiện sau khi duyệt; không lộ tác giả | Đạt | T1 |
| ENG-05 | Chia sẻ lương ẩn danh | Gửi được, vào hàng chờ duyệt, chỉ tham gia số tổng hợp | Đạt | T1 |
| ENG-06 | Chuỗi ngày hoạt động | Mỗi ngày (giờ Việt Nam) có hoạt động thì chuỗi tăng 1; bỏ một ngày thì về 1; lưu kỷ lục | Một phần | Ngày đầu tiên trong T1; chuyển ngày chưa có kiểm thử tự động |
| ENG-07 | Huy hiệu từ hoạt động thật | 14 huy hiệu, mỗi huy hiệu có điều kiện đếm được từ dữ liệu; chưa đạt thì hiện tiến độ | Đạt | T1 |
| ENG-08 | Danh sách bước hoàn thiện hồ sơ | Nêu rõ từng bước còn thiếu và dẫn tới chỗ sửa | Đạt | T1 |
| ENG-09 | Mời bạn bằng mã | Mỗi người một mã cố định; người mới nhập mã một lần trong 7 ngày đầu; không tự mời mình; người mời được báo | Đạt | T1 |
| ENG-10 | Gửi thông báo qua email và Zalo | Thông báo việc làm, lịch phỏng vấn, bản tin tuần gửi ra ngoài ứng dụng; có nút hủy nhận | Một phần | Email cho việc quan trọng (lịch phỏng vấn, lời mời, tin nhắn), tắt được; cần SMTP và `PUBLIC_APP_URL`. Chưa có Zalo, bản tin tuần. GAP-04. T1 `role-workflows` (30/12/2026) |
| ENG-11 | Cài như ứng dụng và thông báo đẩy | Có manifest, cài được lên màn hình chính, nhận thông báo đẩy | Chưa có | GAP-13 |
| ENG-12 | Nhắn tin giữa ứng viên và nhà tuyển dụng sau khi nộp đơn | Hai bên trao đổi trong đơn | Đạt | Trao đổi ngay trong đơn, có đã xem và thông báo. T1 `role-workflows` (30/12/2026) |
