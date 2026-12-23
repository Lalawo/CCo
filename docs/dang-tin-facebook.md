# Đăng tin tuyển dụng lên Facebook

Trang quản trị: **Website & truyền thông → Đăng tin Facebook** (`/super-admin/facebook`).

## 1. Đăng vào group (dùng được ngay)

Facebook không cho phần mềm tự đăng vào group, kể cả group do bạn quản trị, nên bước dán và bấm đăng là của người.

1. Tab **Group của tôi**: dán danh sách, mỗi dòng gồm tên và link group. Hệ thống đoán tỉnh thành từ tên. Bấm **Sửa** nếu đoán sai.
2. Tab **Hàng chờ đăng group**: bấm **Chép và mở group**, dán, đăng, rồi quay lại bấm **Đã đăng**.
3. Tab **Hiệu quả**: xem group nào mang về nhiều lượt mở tin và hồ sơ nhất.

Group của tỉnh cũ đã sáp nhập (ví dụ Vũng Tàu nay thuộc TP.HCM) dùng thêm ô **Chỉ nhận tin có nhắc đến khu vực**, vì tin chỉ ghi tỉnh mới.

## 2. Đăng Fanpage: chọn 1 trong 3 mẫu

Mỗi tin có 3 mẫu: **Ngắn gọn**, **Gần gũi**, **Nêu quyền lợi**. Không bài nào tự lên Fanpage khi bạn chưa chọn.

1. Tab **Fanpage**: bấm **Chọn mẫu** ở tin cần đăng.
2. Chọn một mẫu, sửa lại nếu cần.
3. Bấm **Đăng mẫu đã chọn** để đăng ngay, hoặc **Xếp lịch đăng** để hệ thống đăng lần lượt theo giới hạn mỗi ngày và khoảng cách giữa hai bài.

Có hai nguồn mẫu, đều không mất phí:

| | Mẫu có sẵn | AI viết (Gemini) |
| --- | --- | --- |
| Cần khóa | Không, dùng được ngay | Cần khóa miễn phí của Google |
| Câu chữ | Ghép từ nội dung tin nên khá đều tay | Tự nhiên và đa dạng hơn |
| Độ đúng | Chỉ có thông tin trong tin | Có thể viết sai, phải đọc lại; số không có trong tin được báo màu cam |

### Bật AI miễn phí (một lần)

1. Đăng nhập <https://aistudio.google.com/apikey>, tạo khóa trong một dự án **không bật thanh toán**. Dự án như vậy hết lượt thì Google từ chối, không tính tiền.
2. Trên máy chủ, đặt `GEMINI_API_KEY` rồi triển khai lại. Không gửi khóa này cho người khác.

Giới hạn cần biết:

- Google không cam kết số lượt miễn phí. Theo một bài tổng hợp tháng 10/2026, Gemini 3.8 Flash có khoảng 20 lượt mỗi ngày và Gemini 3.5 Flash-Lite khoảng 500. Hệ thống dùng bản thứ nhất trước, hết lượt thì chuyển sang bản thứ hai. Số thật của bạn hiện trong Google AI Studio.
- Ở gói miễn phí, Google được dùng nội dung gửi lên để cải thiện sản phẩm và người của Google có thể đọc. Hệ thống chỉ gửi nội dung tin đã công khai, không gửi hồ sơ ứng viên.
- Google thay mẫu AI khá thường xuyên. Nếu gặp lỗi không tìm thấy mẫu, đặt tên mới vào `GEMINI_MODELS`.

### Kết nối Fanpage (một lần)

1. Vào <https://developers.facebook.com/apps>, tạo ứng dụng bằng tài khoản đang quản trị Fanpage.
2. Lấy mã người dùng có quyền `pages_show_list`, `pages_read_engagement`, `pages_manage_posts` trong Graph API Explorer.
3. [Đổi sang mã dài hạn](https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived), rồi gọi `/me/accounts` bằng mã đó. Mỗi Fanpage trong kết quả có `id` và `access_token`; mã Fanpage lấy theo cách này không có ngày hết hạn.
4. Chuyển ứng dụng sang chế độ **Live**. Ở chế độ phát triển, bài đăng chỉ người có vai trò trong ứng dụng nhìn thấy.
5. Trên máy chủ, đặt `FACEBOOK_PAGE_ID` và `FACEBOOK_PAGE_ACCESS_TOKEN`, kiểm tra `PUBLIC_APP_URL` là tên miền thật, rồi triển khai lại. Không gửi mã này cho người khác.
6. Tab **Fanpage**: bấm **Kiểm tra kết nối**.

Mã có thể mất hiệu lực khi đổi mật khẩu Facebook hoặc mất quyền quản trị Fanpage. Khi đó hệ thống tạm dừng lịch đăng, giữ lại các bài đang chờ và hiện lỗi ở tab Fanpage. Sau khi thay mã, bấm **Kiểm tra kết nối** để chạy tiếp.

## 3. Kiểm tra thẻ xem trước

Dán link một tin vào <https://developers.facebook.com/tools/debug/>. Facebook phải đọc được trang web từ Internet, nên bước này chỉ chạy với tên miền thật.
