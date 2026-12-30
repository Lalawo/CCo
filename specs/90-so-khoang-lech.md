# GAP: Sổ khoảng lệch giữa spec và mã nguồn

Cập nhật 30/12/2026. Mức ưu tiên: P0 chặn phát hành với dữ liệu thật, P1 cần trước khi mở rộng người dùng, P2 cải thiện.

## Đã đóng trong đợt này

| Mã | Khoảng lệch | Cách đóng | Bằng chứng |
| --- | --- | --- | --- |
| GAP-01 | Hai danh mục tin tách rời: tin đăng qua cổng mới không hiện ở trang chủ, tìm kiếm chung, trang trường; tin từ công cụ thu thập và form quản trị không hiện ở `/viec-lam` | Đồng bộ hai chiều giữa bảng cũ và `job_postings` bằng trigger (migration 0006) | T1 |
| GAP-15 | Doanh nghiệp không có chỗ tự sửa thông tin; mục "Cài đặt công ty" là màn hình mẫu | API và màn hình Hồ sơ doanh nghiệp thật | T1 |
| GAP-16 | Tin bị từ chối không có lý do, người đăng không được báo; không có màn hình duyệt tin | Lý do bắt buộc, thông báo, trang `/super-admin/recruitment-moderation` | T1 |
| GAP-17 | Doanh nghiệp được xác minh nhưng tin đang chờ vẫn kẹt | Duyệt doanh nghiệp tự mở các tin chờ | T1 |
| GAP-18 | Doanh nghiệp bị từ chối hồ sơ vẫn tạo tin, tin kẹt mãi ở "Chờ duyệt" | Chặn kèm hướng dẫn cập nhật hồ sơ; lưu hồ sơ gửi xét duyệt lại | `employer-routes.ts` |
| GAP-19 | Tin không có hạn tồn tại vô thời hạn; tin hết hạn vẫn ghi "Đang hiển thị" trong cổng doanh nghiệp | Hạn mặc định 60 ngày, tối đa 180 ngày; tiến trình chuyển "Hết hạn" và báo người đăng | T1 |
| GAP-20 | Tin của trường ghi vào bảng cũ, không qua duyệt, không nhận được hồ sơ theo quy trình mới | Trường dùng chung form, quy tắc duyệt và hộp hồ sơ với doanh nghiệp | T1 |
| GAP-21 | Cổng sinh viên toàn dữ liệu mẫu, có điểm "khớp 96%" tự bịa, số thông báo giả | Cổng sinh viên dùng màn hình và dữ liệu thật; các mục còn mẫu gắn nhãn | T3; chưa thử phiên thật |
| GAP-22 | `/dang-tin` ghi tin vào bảng cũ, cho chọn công ty bất kỳ | Chuyển hướng về form đăng tin của cổng doanh nghiệp | `App.tsx` |
| GAP-23 | Tìm "node.js" không ra tin có "Node.js" | Chuẩn hóa văn bản tìm kiếm ở cả hai phía | T1 |
| GAP-24 | 20 màn hình dữ liệu mẫu không có nhãn, trái nguyên tắc sản phẩm | Dải thông báo "Màn hình minh họa" thống nhất trên mọi màn hình mẫu | `DEMO_PATHS` trong `recruitment/shared.tsx` |
| GAP-25 | Liên kết thông báo đổi bước trỏ sai đường dẫn (`/candidate/applied`) | Sửa thành `/candidate/applied-jobs` | `employer-routes.ts` |

| GAP-10 | Chưa có thao tác trường xác nhận học vấn của sinh viên | Migration 0007, API và màn hình `/school-admin/education-verification`; sinh viên chọn trường trong hồ sơ để gửi yêu cầu | T1 (21/12/2026) |
| GAP-08 | Chưa tải được tệp CV lên | Tệp lưu riêng tư trong cơ sở dữ liệu, đính kèm khi ứng tuyển (migration 0039) | T1 (30/12/2026) |
| GAP-09 | Chưa có nút báo cáo tin đáng ngờ | Nút trên trang tin, hàng chờ trong trang duyệt | T1 (30/12/2026) |
| GAP-11 | Trường chưa tự đăng ký được | Yêu cầu quản trị trường và bước duyệt | T1 (30/12/2026) |
| GAP-14 | Chưa có nhắn tin hai chiều trong đơn ứng tuyển | Bảng `application_messages`; ứng viên trả lời lịch phỏng vấn, nhà tuyển dụng đổi hoặc hủy lịch | T1 (30/12/2026) |
| GAP-33 | Trang `/demo-login` mở được trên bản thật và cho xem giao diện quản trị bằng tài khoản giả (API vẫn chặn) | Bỏ trang, tài khoản giả, API `/auth/test-login`, `/admin/users` cũ và các màn hình mẫu không còn đường dẫn | T3 (30/12/2026) |
| GAP-34 | Chưa có sơ đồ trang cho công cụ tìm kiếm | `/sitemap.xml` và dòng Sitemap trong `robots.txt`, không gồm nội dung mẫu | T1 (30/12/2026) |

## Còn mở

| Mã | Mức | Khoảng lệch | Yêu cầu liên quan | Hướng xử lý đề xuất |
| --- | --- | --- | --- | --- |
| GAP-02 | P1 | Thực tập qua nhà trường: đợt, đăng ký, duyệt và xác nhận ba bên đã chạy thật (`08-thuc-tap-ba-ben.md`). Nhật ký, đánh giá, chấm điểm, phân bổ và giấy tờ đã có (INT-08..14). Còn lại: người liên hệ khẩn cấp chưa được mã hóa khi lưu; giấy tờ in chưa chạy thử trên trình duyệt; gợi ý ghép là bản tạm | CAN-13, SCH-11, INT-14 | Mã hóa cột liên hệ khẩn cấp; thay bộ gợi ý ghép bằng bản đầy đủ |
| GAP-26 | P0 | Chưa chạy thử bất kỳ màn hình sau đăng nhập nào bằng phiên Clerk thật | mọi dòng "Một phần" | Cấu hình khóa Clerk cho môi trường thử, chạy kịch bản bấm tay theo từng spec |
| GAP-07 | P1 | Đã vá mức critical ngày 30/12/2026 (proxy-addr) và các gói body-parser, undici, http-proxy-middleware. Còn 4 cảnh báo high: zod 3, parse5, domutils, cần nâng phiên bản lớn | NFR-14 | Nâng Orval, zod 4 và cheerio; chạy lại codegen và build |
| GAP-03 | P1 | Giới hạn tần suất lưu trong bộ nhớ từng máy | NFR-08, NFR-13 | Chuyển sang Redis trước khi chạy nhiều máy chủ |
| GAP-04 | P1 | Email việc quan trọng đã có nhưng chỉ chạy khi máy chủ có SMTP và `PUBLIC_APP_URL`; chưa có Zalo và bản tin tuần | ENG-10 | Khai báo biến trên nơi chạy web; nối Zalo OA khi có tài khoản |
| GAP-12 | P2 | Chưa sửa được mẫu email và cấu hình tuyển dụng qua giao diện; danh sách người dùng chưa lọc theo tỉnh | ADM-08, ADM-12 | Làm khi đã gửi email ổn định |
| GAP-06 | P1 | API `/api/v2` chưa có trong OpenAPI nên chưa sinh mã tự động | NFR-11 | Bổ sung vào `openapi.yaml` sau khi nâng Orval (GAP-07) |
| GAP-05 | P2 | Gói JavaScript một tệp khoảng 950 KB nén | NFR-12 | Tách theo cổng bằng `React.lazy` |
| GAP-13 | P2 | Chưa cài được như ứng dụng, chưa có thông báo đẩy | ENG-11 | Manifest, service worker, khóa VAPID |
| GAP-27 | P2 | Các trang đọc bảng cũ (trang chủ, tìm kiếm chung, trang trường) vẫn phụ thuộc đồng bộ trigger | CAT-08 | Chuyển dần sang đọc `job_postings`, sau đó bỏ trigger |
| GAP-29 | P2 | Doanh thu lấy từ đơn hàng nhập tay, chưa nối với cổng thanh toán; thống kê chưa có hiệu quả tin VIP, dự báo nhu cầu, số tin bị báo cáo | ANA-12, ANA-13, ANA-60 | Làm sau khi có đơn hàng và thanh toán thật |
| GAP-30 | P2 | Thống kê theo chiều: chưa có cấp phường xã, lịch sử đổi địa giới và ranh giới bản đồ; mỗi tin chỉ có một vị trí; giới hạn phòng ban chưa áp dụng cho trang Hồ sơ ứng tuyển | ANA-37, ANA-39 | Thêm danh mục đơn vị hành chính có thời hạn hiệu lực; bảng liên kết tin và vị trí nếu cần tin tuyển nhiều vị trí |
| GAP-31 | P2 | Thống kê tăng trưởng: uptime do máy chủ tự đo nên không thấy lỗi đường truyền hay tên miền; chưa có lượt xem theo từng ngành của trường vì chưa có trang công khai cho từng ngành; số người xem trang chỉ đếm được trong 90 ngày gần nhất | ANA-46, ANA-49 | Thêm dịch vụ theo dõi từ bên ngoài; làm trang ngành rồi ghi lượt xem |
| GAP-32 | P2 | Chưa có lượt hiển thị, lượt bấm và vị trí trên Google | ANA-54 | Cấp quyền đọc Google Search Console cho C-Co rồi nối dữ liệu |
| GAP-28 | P2 | Phân hệ tuyển sinh, hướng nghiệp, nội dung chưa được đối chiếu từng yêu cầu | toàn bộ ADS | Người phụ trách xác nhận từng dòng trong `07-...md` |
