# Bộ đặc tả CareerConnect (Spec-Driven Development)

Thư mục này là nguồn sự thật về việc hệ thống **phải làm gì**. Mã nguồn, kiểm thử và tài liệu triển khai đều đối chiếu về đây.

## Cách làm việc

1. **Viết hoặc sửa spec trước.** Mỗi yêu cầu có một mã cố định (ví dụ `EMP-07`), một câu mô tả hành vi và tiêu chí nghiệm thu kiểm chứng được.
2. **Lập kế hoạch kỹ thuật** từ spec: bảng dữ liệu, API, màn hình. Thay đổi cơ sở dữ liệu chỉ được thêm mới, không xóa và không ép đồng bộ schema.
3. **Viết kiểm thử theo tiêu chí nghiệm thu**, rồi mới viết mã cho đến khi kiểm thử qua.
4. **Cập nhật cột Trạng thái và Bằng chứng** trong spec ở cùng lần thay đổi. Một yêu cầu chỉ được ghi "Đạt" khi có bằng chứng chạy được.
5. **Ghi khoảng lệch** vào `90-so-khoang-lech.md` khi mã và spec khác nhau mà chưa sửa ngay.

## Quy ước trạng thái

| Ký hiệu | Nghĩa |
| --- | --- |
| Đạt | Đã có mã và có kiểm thử tự động hoặc đã chạy thử được ghi lại |
| Một phần | Có mã, nhưng thiếu kiểm thử tự động, hoặc chưa thử bằng phiên đăng nhập thật |
| Demo | Màn hình dùng dữ liệu mẫu, chưa nối dữ liệu thật |
| Chưa có | Chưa triển khai |

"Theo quét mã" trong cột Bằng chứng nghĩa là trạng thái được suy ra từ việc đọc mã tự động, chưa được chạy thử từng bước. Những dòng này cần người phụ trách phân hệ xác nhận.

## Danh sách spec

| Tệp | Phạm vi | Tiền tố mã |
| --- | --- | --- |
| `00-nguyen-tac-va-phi-chuc-nang.md` | Nguyên tắc sản phẩm, bảo mật, quy mô, hiệu năng | `NFR` |
| `01-danh-muc-viec-lam.md` | Tìm kiếm, chi tiết tin, trang công ty, tra cứu lương | `CAT` |
| `02-ung-vien-va-sinh-vien.md` | Hồ sơ, CV, ứng tuyển, theo dõi đơn, hai cổng riêng | `CAN` |
| `03-doanh-nghiep.md` | Đăng ký, hồ sơ doanh nghiệp, đăng tin, xử lý hồ sơ, nhóm | `EMP` |
| `04-nha-truong.md` | Hồ sơ trường, tin của trường, đào tạo, tuyển sinh | `SCH` |
| `05-quan-tri-va-kiem-duyet.md` | Duyệt doanh nghiệp, tin, đánh giá, lương; quản trị nền tảng | `ADM` |
| `06-gan-ket-nguoi-dung.md` | Thông báo, theo dõi, thành tích, chuỗi ngày, mời bạn | `ENG` |
| `07-tuyen-sinh-huong-nghiep-noi-dung.md` | Tuyển sinh, điểm chuẩn, hướng nghiệp, nội dung website | `ADS` |
| `08-thuc-tap-ba-ben.md` | Đợt thực tập, đăng ký, duyệt và xác nhận ba bên, đánh giá | `INT` |
| `09-dang-tin-facebook.md` | Đăng tin lên Fanpage, hàng chờ đăng group, thẻ xem trước, đo hiệu quả | `SOC` |
| `10-thong-ke-tuyen-dung.md` | Thống kê toàn hệ thống, doanh nghiệp, trường và từng tin | `ANA` |
| `90-so-khoang-lech.md` | Khoảng lệch giữa spec và mã, xếp theo mức ưu tiên | `GAP` |

## Cách chạy bằng chứng

| Bằng chứng | Lệnh |
| --- | --- |
| T1: kiểm thử đầu cuối API tuyển dụng trên PostgreSQL thật | `cd artifacts/api-server && RECRUITMENT_TEST_DATABASE_URL=... pnpm run test:recruitment` |
| T2: chính sách bảo vệ API | `node --test artifacts/api-server/src/middlewares/apiSecurityPolicy.test.js` |
| T3: kiểm tra kiểu toàn dự án | `pnpm run typecheck` |
| T5: toàn bộ kiểm thử đơn vị của web và API | `pnpm test` |
| T4: điều hướng cổng trường | `pnpm --filter @workspace/jobconnect run test:school-admin` |
| L1: thử tải 1 triệu tin, 500 nghìn doanh nghiệp | số liệu trong `docs/huong-dan-tuyen-dung-v2.md` mục 4 |
| B1: chạy thử trình duyệt màn hình công khai | ảnh chụp `/viec-lam`, `/viec-lam/:slug`, `/doanh-nghiep/:id`, `/luong` |

Các màn hình sau đăng nhập được mở trên trình duyệt với phiên đăng nhập giả lập (30/12/2026); chưa thử bằng khóa Clerk thật. Phần API phía sau chúng nằm trong T1.

## Tổng hợp trạng thái (05/12/2026)

| Spec | Số yêu cầu | Đạt | Một phần | Demo | Chưa có |
| --- | --- | --- | --- | --- | --- |
| NFR | 14 | 7 | 4 | 0 | 3 |
| CAT | 12 | 10 | 2 | 0 | 0 |
| CAN | 14 | 9 | 3 | 1 | 1 |
| EMP | 18 | 15 | 2 | 1 | 0 |
| SCH | 12 | 4 | 6 | 1 | 1 |
| ADM | 17 | 8 | 5 | 4 | 0 |
| ENG | 12 | 8 | 1 | 0 | 3 |
| ADS | 10 | 0 | 8 | 1 | 1 |
| ANA | 23 | 21 | 0 | 0 | 2 |
