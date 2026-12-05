# Triển khai C-Co lên Nhân Hòa Vibe Host

Tài liệu này dùng cho gói Vibe Host (đã soạn theo gói Starter: 1 vCPU, 2 GB RAM, 3 GB NVMe, 3 project). Tên nút trong bảng điều khiển của Nhân Hòa có thể khác đôi chút so với mô tả dưới đây, vì tài liệu được soạn từ trang giới thiệu dịch vụ chứ chưa được thử trên tài khoản thật.

## 1. Hệ thống chạy như thế nào

Kho mã có sẵn `Dockerfile` ở thư mục gốc. Một container duy nhất phục vụ cả giao diện và API trên một cổng (mặc định 8080), nên chỉ cần 2 trong 3 project của gói:

| Project | Nội dung |
| --- | --- |
| 1 | Cơ sở dữ liệu PostgreSQL 16 |
| 2 | Ứng dụng C-Co (build từ GitHub bằng `Dockerfile`) |

Mỗi lần khởi động, container tự đưa cơ sở dữ liệu lên phiên bản mới nhất (`deploy/migrate.sh`): cơ sở dữ liệu trống thì tạo toàn bộ bảng, cơ sở dữ liệu đã có thì chỉ chạy những tệp SQL chưa chạy. Script không xóa bảng hay dữ liệu.

## 2. Chuẩn bị

1. Tài khoản Clerk (https://dashboard.clerk.com): tạo một ứng dụng, lấy `Publishable key` và `Secret key`. Khi chạy thật với tên miền riêng, tạo "Production instance" và thêm tên miền vào Clerk.
2. Tên miền đã trỏ về Vibe Host (hoặc dùng tên miền tạm của dịch vụ).

## 3. Các bước

1. **Tạo PostgreSQL.** Trong Vibe Host, tạo một dịch vụ PostgreSQL (phiên bản 16 nếu được chọn). Ghi lại chuỗi kết nối nội bộ dạng `postgres://USER:PASSWORD@HOST:5432/DBNAME`. Tài khoản cơ sở dữ liệu cần quyền tạo extension `pg_trgm` và `unaccent`.
2. **Tạo ứng dụng từ GitHub.** Chọn kết nối GitHub, kho `Lalawo/CCo`, nhánh `main`. Kiểu build chọn Dockerfile (đường dẫn `./Dockerfile`). Cổng ứng dụng: `8080`.
3. **Khai báo biến môi trường** cho ứng dụng:

   | Biến | Giá trị |
   | --- | --- |
   | `DATABASE_URL` | chuỗi kết nối ở bước 1 |
   | `CLERK_PUBLISHABLE_KEY` | khóa publishable của Clerk |
   | `CLERK_SECRET_KEY` | khóa secret của Clerk |
   | `PUBLIC_APP_URL` | `https://ten-mien-cua-ban` |
   | `CORS_ALLOWED_ORIGINS` | `https://ten-mien-cua-ban` |
   | `PORT` | `8080` |

   Tùy chọn: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASSWORD`, `SMTP_FROM_EMAIL`, `SMTP_FROM_NAME` để gửi email. Không cần khai báo khóa Clerk lúc build, máy chủ tự đưa khóa publishable vào trang khi khởi động.
4. **Triển khai.** Lần đầu, nhật ký sẽ có các dòng `migrate: applying ...` rồi `Server listening`.
5. **Kiểm tra.** Mở `https://ten-mien/api/healthz` phải trả về `{"status":"ok"}`. Mở trang chủ, đăng ký thử một tài khoản.
6. **Gắn tên miền và SSL** trong bảng điều khiển (SSL được cấp tự động).

## 4. Nếu build bị lỗi hết bộ nhớ hoặc hết dung lượng

Bước build giao diện cần khoảng 1,1 GB RAM và vài trăm MB đĩa tạm. Trên gói Starter việc này sát giới hạn. Nếu build thất bại, dùng image dựng sẵn:

1. Trên GitHub, mở tab Actions của kho, chạy workflow `docker-image` (workflow cũng tự chạy mỗi lần đẩy mã lên `main`).
2. Vào Packages của kho, đặt gói `cco` ở chế độ Public (hoặc khai báo tài khoản registry trong Vibe Host).
3. Trong Vibe Host, tạo ứng dụng từ Docker image `ghcr.io/lalawo/cco:latest` thay cho build từ mã nguồn, các biến môi trường giữ nguyên.

## 5. Giới hạn của gói Starter

- **Dung lượng 3 GB** là giới hạn chặt nhất: image ứng dụng, PostgreSQL và dữ liệu dùng chung. Phù hợp cho chạy thử và giai đoạn đầu, khoảng vài chục nghìn tin tuyển dụng. Mục tiêu 500.000 doanh nghiệp và hàng triệu hồ sơ cần cơ sở dữ liệu vài chục GB, RAM từ 8 đến 16 GB trở lên và nên tách máy chủ cơ sở dữ liệu riêng. Các con số này là ước lượng, cần đo lại bằng dữ liệu thật.
- **RAM 2 GB**: ứng dụng dùng khoảng 160 đến 500 MB, phần còn lại cho PostgreSQL. Nên đặt `shared_buffers` khoảng 256 MB nếu bảng điều khiển cho chỉnh.
- **1 vCPU**: tìm kiếm theo từ khóa rộng sẽ chậm dần khi dữ liệu lớn.
- **Tải tệp minh chứng của trường** đang dùng kho lưu trữ của Replit nên chưa hoạt động trên Vibe Host. Các phần còn lại không phụ thuộc Replit.
- **Sao lưu**: cần bật sao lưu PostgreSQL trong bảng điều khiển hoặc tự chạy `pg_dump` định kỳ.
- Cơ sở dữ liệu mới chưa có dữ liệu trường học, doanh nghiệp hay tin đăng. Dữ liệu trên Replit (nếu có) cần được xuất bằng `pg_dump` và nhập sang.

## 6. Trang web trống sau khi triển khai

Cơ sở dữ liệu mới chưa có doanh nghiệp, trường hay tin đăng nên trang chủ hiện các con số 0. Có hai cách để có nội dung:

- **Xem thử nhanh bằng dữ liệu mẫu.** Thêm biến môi trường `SEED_SAMPLE_DATA=on` rồi triển khai lại (hoặc khởi động lại). Hệ thống nạp 8 doanh nghiệp, 3 trường, 16 việc làm, 8 tin thực tập và 1 sự kiện, tất cả là hư cấu và có tiền tố `[Mẫu]` trong tên. Dữ liệu mẫu chỉ được nạp một lần và chỉ khi chưa có doanh nghiệp nào. Trước khi mở cho người dùng thật, xóa bằng `psql "$DATABASE_URL" -f deploy/remove-sample-data.sql` và bỏ biến môi trường này.
- **Nhập dữ liệu thật.** Đăng ký tài khoản, tạo hồ sơ doanh nghiệp tại `/employer`, rồi đăng tin tại `/employer/jobs/create`. Tin của doanh nghiệp chưa được xác minh sẽ chờ quản trị viên duyệt.

## 7. Cập nhật phiên bản

Đẩy mã lên nhánh `main` thì Vibe Host tự build và triển khai lại. Tệp SQL mới trong `lib/db/drizzle/` sẽ tự được áp dụng khi container khởi động. Muốn tắt việc tự chạy, đặt `RUN_MIGRATIONS=off`.
