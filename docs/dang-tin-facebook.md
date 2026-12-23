# Đăng tin tuyển dụng lên Facebook

Trang quản trị: **Website & truyền thông → Đăng tin Facebook** (`/super-admin/facebook`).

## 1. Đăng vào group (dùng được ngay)

Facebook không cho phần mềm tự đăng vào group, kể cả group do bạn quản trị, nên bước dán và bấm đăng là của người.

1. Tab **Group của tôi**: dán danh sách, mỗi dòng gồm tên và link group. Hệ thống đoán tỉnh thành từ tên. Bấm **Sửa** nếu đoán sai.
2. Tab **Hàng chờ đăng group**: bấm **Chép và mở group**, dán, đăng, rồi quay lại bấm **Đã đăng**.
3. Tab **Hiệu quả**: xem group nào mang về nhiều lượt mở tin và hồ sơ nhất.

Group của tỉnh cũ đã sáp nhập (ví dụ Vũng Tàu nay thuộc TP.HCM) dùng thêm ô **Chỉ nhận tin có nhắc đến khu vực**, vì tin chỉ ghi tỉnh mới.

## 2. Tự động đăng Fanpage (cần kết nối một lần)

1. Vào <https://developers.facebook.com/apps>, tạo ứng dụng bằng tài khoản đang quản trị Fanpage.
2. Lấy mã người dùng có quyền `pages_show_list`, `pages_read_engagement`, `pages_manage_posts` trong Graph API Explorer.
3. [Đổi sang mã dài hạn](https://developers.facebook.com/docs/facebook-login/guides/access-tokens/get-long-lived), rồi gọi `/me/accounts` bằng mã đó. Mỗi Fanpage trong kết quả có `id` và `access_token`; mã Fanpage lấy theo cách này không có ngày hết hạn.
4. Chuyển ứng dụng sang chế độ **Live**. Ở chế độ phát triển, bài đăng chỉ người có vai trò trong ứng dụng nhìn thấy.
5. Trên máy chủ, đặt `FACEBOOK_PAGE_ID` và `FACEBOOK_PAGE_ACCESS_TOKEN`, kiểm tra `PUBLIC_APP_URL` là tên miền thật, rồi triển khai lại. Không gửi mã này cho người khác.
6. Tab **Fanpage**: bấm **Kiểm tra kết nối**, bật **Tự động đăng tin mới lên Fanpage** và lưu.

Mã có thể mất hiệu lực khi đổi mật khẩu Facebook hoặc mất quyền quản trị Fanpage. Khi đó hệ thống tự dừng và hiện lỗi ở tab Fanpage.

## 3. Kiểm tra thẻ xem trước

Dán link một tin vào <https://developers.facebook.com/tools/debug/>. Facebook phải đọc được trang web từ Internet, nên bước này chỉ chạy với tên miền thật.
