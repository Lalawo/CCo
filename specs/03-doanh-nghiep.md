# EMP: Doanh nghiệp tự phục vụ

Màn hình: `/employer/*`. API: `/api/v2/employer/*`.
Vai trò trong doanh nghiệp, từ thấp đến cao: Chỉ xem, Quản lý tuyển dụng, Chuyên viên tuyển dụng, Quản trị viên, Chủ sở hữu.

## Quy trình đăng ký và đăng tin

```
Tạo tài khoản → Đăng ký doanh nghiệp (mã số thuế) → trạng thái "Chờ xác minh"
     → Hoàn thiện hồ sơ doanh nghiệp
     → Soạn tin (lưu nháp) → Xem trước → Gửi
          ├─ Doanh nghiệp đã xác minh  → tin hiển thị ngay
          └─ Doanh nghiệp chưa xác minh → "Chờ duyệt"
                 ├─ Quản trị duyệt        → hiển thị, báo cho người đăng và người theo dõi
                 ├─ Quản trị từ chối + lý do → người đăng sửa → gửi lại → luôn duyệt lại
                 └─ Doanh nghiệp được xác minh → các tin chờ duyệt (chưa từng bị từ chối) tự hiển thị
Tin đang hiển thị → Tạm ẩn / Đóng / Hết hạn (tự động) → Gia hạn và đăng lại
```

## Trạng thái tin

| Từ | Sang | Ai | Điều kiện |
| --- | --- | --- | --- |
| Nháp | Đang hiển thị hoặc Chờ duyệt | Chuyên viên trở lên | Doanh nghiệp không bị từ chối hồ sơ |
| Chờ duyệt | Đang hiển thị, Bị từ chối | Quản trị nền tảng | Từ chối phải có lý do |
| Chờ duyệt | Nháp | Chuyên viên trở lên | Rút lại để sửa |
| Bị từ chối | Chờ duyệt | Chuyên viên trở lên | Luôn qua duyệt lại |
| Đang hiển thị | Tạm ẩn, Đã đóng | Chuyên viên trở lên | |
| Đang hiển thị | Hết hạn | Hệ thống | Quá hạn nộp hồ sơ |
| Tạm ẩn, Đã đóng, Hết hạn | Đang hiển thị | Chuyên viên trở lên | Hạn nộp phải ở tương lai |

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| EMP-01 | Tự đăng ký doanh nghiệp bằng mã số thuế | Tạo doanh nghiệp "chờ xác minh", người đăng ký là Chủ sở hữu; mã số thuế trùng trả 409 | Đạt | T1 |
| EMP-02 | Tự sửa hồ sơ doanh nghiệp | Quản trị viên trở lên sửa tên, ngành, quy mô, giới thiệu, logo, ảnh bìa, liên hệ; người ngoài nhận 403 | Đạt | T1 |
| EMP-03 | Mã số thuế không tự đổi được | Gửi mã số thuế khác trong yêu cầu sửa thì giá trị cũ được giữ | Đạt | T1 |
| EMP-04 | Đường dẫn website, logo phải an toàn | `javascript:` và giao thức lạ bị từ chối 400 | Đạt | T1 |
| EMP-05 | Biết lý do khi hồ sơ cần bổ sung hoặc bị từ chối | Banner hiện ghi chú của người duyệt; lưu hồ sơ gửi xét duyệt lại | Một phần | API trong T1; banner chưa chạy thử phiên thật |
| EMP-06 | Tải ảnh logo, ảnh bìa trực tiếp | Chọn tệp ảnh khi đăng ký hoặc trong hồ sơ; hệ thống lưu, trả đường dẫn và hiện ở trang công ty, danh sách, tin tuyển dụng, trang quản trị; tệp không phải ảnh bị từ chối | Đạt | T1 |
| EMP-07 | Soạn tin với đủ trường và kiểm tra hợp lệ | Thiếu tiêu đề, mô tả, yêu cầu, lương sai thứ tự, hạn quá khứ đều bị chặn kèm thông báo tiếng Việt | Đạt | T1 |
| EMP-08 | Lưu nháp trước khi đăng | Tin mới luôn ở trạng thái Nháp và không công khai | Đạt | T1 |
| EMP-09 | Xem trước và gợi ý chất lượng | Form có khung xem trước và 7 gợi ý (lương cụ thể, độ dài mô tả, kỹ năng...) tính từ nội dung đã nhập | Một phần | Có mã; chưa chạy thử phiên thật |
| EMP-10 | Doanh nghiệp chưa xác minh phải qua duyệt | Bấm đăng thì tin vào "Chờ duyệt", không công khai | Đạt | T1 |
| EMP-11 | Tin có hạn nộp mặc định | Không nhập hạn thì hết hạn sau 60 ngày kể từ lúc gửi; hạn tối đa 180 ngày | Đạt | T1 |
| EMP-12 | Chặn tin thu phí ứng viên | Nội dung có "đặt cọc", "nộp phí" bị từ chối 400 | Đạt | `employer-routes.ts` `normalizePosting` |
| EMP-13 | Giới hạn số tin tạo mỗi ngày | Quá 50 tin trong 24 giờ trả 429 | Đạt | `employer-routes.ts` |
| EMP-14 | Biết kết quả duyệt và lý do | Người đăng nhận thông báo duyệt hoặc từ chối; lý do hiện trong danh sách và form sửa | Đạt | T1 |
| EMP-15 | Xử lý hồ sơ theo bước | Đổi bước, chấm điểm, ghi chú nội bộ, hẹn phỏng vấn; ứng viên nhận thông báo | Đạt | T1 |
| EMP-16 | Tìm ứng viên chỉ khi đã xác minh | Doanh nghiệp chưa xác minh nhận 403; thông tin liên hệ chỉ hiện sau khi ứng viên nộp đơn | Đạt | T1 |
| EMP-17 | Mời thành viên và phân quyền | Mời bằng email, người được mời có quyền ngay lần đăng nhập đầu; "Chỉ xem" không đổi được bước | Đạt | T1 |
| EMP-18 | Gói dịch vụ và thanh toán | Chọn gói, thanh toán, xuất hóa đơn | Một phần | `/employer/billing` đọc đơn hàng thật của công ty; chưa thanh toán trực tuyến, chưa xuất hóa đơn. GAP-29 |
