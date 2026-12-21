# ADS: Tuyển sinh, hướng nghiệp và nội dung

Các phân hệ này không thuộc phạm vi phát triển của đợt tuyển dụng v2. Trạng thái dưới đây lấy từ quét mã tự động, danh sách API và các tệp kiểm thử có sẵn; **chưa chạy thử từng bước**. Mỗi dòng cần người phụ trách xác nhận trước khi ghi "Đạt". Tài liệu nền: `CAREERCONNECT_SYSTEM_AUDIT.md`, `docs/admission-score-contract.md`, `docs/school-module-operations.md`.

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| ADS-01 | Danh mục trường công khai | Tìm, lọc theo tỉnh, xem chi tiết không cần đăng nhập; không lộ trạng thái xác minh nội bộ | Một phần | `schools.integration.test.ts`; theo quét mã |
| ADS-02 | Thông tin tuyển sinh theo trường | Xem phương thức, chỉ tiêu, lịch; gửi câu hỏi tư vấn có kiểm tra số điện thoại | Một phần | Có API `/admissions`; theo quét mã |
| ADS-03 | Điểm sàn, điểm chuẩn có nguồn | Mỗi điểm có nguồn và năm; so sánh giữa các trường | Một phần | Kiểm thử chính sách, kiểm tra hợp lệ và lịch sử sửa; theo quét mã |
| ADS-04 | Tin tuyển sinh có kiểm chứng nguồn | Tin từ trường phải dẫn nguồn thuộc tên miền đã duyệt | Một phần | `admission-news-source-verification.test.js`; theo quét mã |
| ADS-05 | Thư viện nghề và khám phá ngành | Nội dung do quản trị soạn, có quy trình duyệt | Một phần | Kiểm thử dữ liệu và quy tắc quản lý; theo quét mã |
| ADS-06 | Công cụ so sánh trường, ngành, bản đồ trường | So sánh từ dữ liệu đã lưu | Một phần | Có màn hình và kiểm thử trạng thái; theo quét mã |
| ADS-07 | Tìm kiếm chung toàn trang | Một ô tìm cho việc làm, thực tập, trường, doanh nghiệp | Một phần | `/search` đọc việc làm qua bảng cũ, đã được đồng bộ với danh mục mới (CAT-08) |
| ADS-08 | Nội dung website do quản trị soạn và xuất bản | Sửa nháp, xuất bản, trang công khai đọc bản đã xuất bản | Một phần | `website.integration.test.ts`; theo quét mã |
| ADS-09 | Career fair và tham quan doanh nghiệp | Đăng sự kiện, đăng ký tham gia, bật tắt theo cấu hình | Demo | Danh sách đọc API; cổng sinh viên và doanh nghiệp của hai mục này dùng dữ liệu mẫu có nhãn |
| ADS-10 | Sự kiện hợp nhất (`/events`) | Một danh mục sự kiện chung | Chưa có | Bản audit mục 5 |
| ADS-11 | Một nguồn chuẩn cho đợt tuyển sinh | Đợt, phương thức, chỉ tiêu lấy từ `admission_cycles/methods/quotas`; số hồ sơ, trúng tuyển, nhập học, câu hỏi, điểm công bố tự tính, không nhập tay; mùa cũ chỉ đọc và nối về đợt chuẩn; trang công khai mặc định dùng dữ liệu thật khi nền tảng đã có dữ liệu công bố | Đạt | `admissions.integration.test.ts`; `admissions-demo-mode.test.ts`; bảng "Đợt tuyển sinh chuẩn" ở `/school-admin/admissions` |
| ADS-12 | Điểm công khai chỉ từ điểm đã công bố | Trang trường chỉ hiện `admission_scores` trạng thái PUBLISHED (3 năm gần nhất); `minimum_score` của chỉ tiêu không ra ngoài | Một phần | `admissions.integration.test.ts`. Chưa tự chuyển `minimum_score` thành dòng điểm chờ duyệt |
| ADS-13 | Tư vấn tuyển sinh là hàng chờ | Form F-TS1 (người hỏi, năm tốt nghiệp, ngành, phương thức, câu hỏi, đồng ý liên hệ, giới hạn 10 lần/giờ); trường xử lý theo bước, phân công, hẹn lại, trả lời; người hỏi nhận thông báo và email, xem ở "Tư vấn của tôi" | Đạt | `admissions.integration.test.ts`; `/school-admin/admission-inquiries`; `/candidate/admission-inquiries` |
| ADS-14 | Nhập học tạo tài khoản sinh viên | Sinh viên tạo từ nhập học được mời ngay; trường mời hàng loạt, không mời lại trong 3 ngày; đăng nhập bằng email trường khai thì hồ sơ tự nối, tài khoản thành sinh viên, học vấn được xác nhận | Đạt | `admissions.integration.test.ts`; `/school-admin/student-accounts` |
