# Triển khai C-Co lên Nhân Hòa Vibe Host

Tài liệu này dùng cho gói Vibe Host Builder (2 vCPU, 4 GB RAM, 5 GB NVMe, 5 tên miền, 5 project). Gói Starter (1 vCPU, 2 GB RAM, 3 GB) cũng chạy được, xem ghi chú ở mục 5. Tên nút trong bảng điều khiển của Nhân Hòa có thể khác đôi chút so với mô tả dưới đây, vì tài liệu được soạn từ trang giới thiệu dịch vụ chứ chưa được thử trên tài khoản thật.

## 1. Hệ thống chạy như thế nào

Kho mã có sẵn `Dockerfile` ở thư mục gốc. Một container duy nhất phục vụ cả giao diện và API trên một cổng (mặc định 8080), nên chỉ cần 2 trong 5 project của gói:

| Project | Nội dung |
| --- | --- |
| 1 | Cơ sở dữ liệu PostgreSQL 16 |
| 2 | Ứng dụng C-Co (chạy từ image dựng sẵn `ghcr.io/lalawo/cco:latest`, hoặc build từ GitHub) |

Mỗi lần khởi động, container tự đưa cơ sở dữ liệu lên phiên bản mới nhất (`deploy/migrate.sh`): cơ sở dữ liệu trống thì tạo toàn bộ bảng, cơ sở dữ liệu đã có thì chỉ chạy những tệp SQL chưa chạy. Script không xóa bảng hay dữ liệu.

## 2. Chuẩn bị

1. Tài khoản Clerk (https://dashboard.clerk.com): tạo một ứng dụng, lấy `Publishable key` và `Secret key`. Khi chạy thật với tên miền riêng, tạo "Production instance" và thêm tên miền vào Clerk.
2. Tên miền đã trỏ về Vibe Host (hoặc dùng tên miền tạm của dịch vụ).

## 3. Các bước

1. **Tạo PostgreSQL.** Trong Vibe Host, tạo một dịch vụ PostgreSQL (phiên bản 16 nếu được chọn). Ghi lại chuỗi kết nối nội bộ dạng `postgres://USER:PASSWORD@HOST:5432/DBNAME`. Tài khoản cơ sở dữ liệu cần quyền tạo extension `pg_trgm` và `unaccent`.
2. **Tạo ứng dụng.** Có hai cách, nên dùng cách a:
   - **a. Từ Docker image (khuyên dùng).** Chọn tạo ứng dụng từ Docker image, nhập `ghcr.io/lalawo/cco:latest`, cổng `8080`. Image do GitHub Actions dựng sẵn mỗi lần đẩy mã lên `main` (workflow `docker-image`), ở chế độ công khai nên không cần tài khoản registry. Host không phải build nên không tốn RAM và đĩa tạm. Image nặng khoảng 80 MB nén, khoảng 250 MB khi giải nén.
   - **b. Build từ GitHub.** Kết nối GitHub, chọn kho `Lalawo/CCo`, nhánh `main`. Kiểu build chọn Dockerfile (đường dẫn `./Dockerfile`), không chọn tự nhận diện. Cổng ứng dụng: `8080`. Kho đang để riêng tư, nên phải cấp quyền cho Vibe Host (xem mục 4).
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

## 4. Vibe Host không kết nối được GitHub hoặc không tải được kho

Kho `Lalawo/CCo` để ở chế độ riêng tư (private). Vibe Host chỉ tải được kho công khai hoặc kho riêng tư đã được cấp quyền. Cách xử lý, theo thứ tự nên thử:

1. **Bỏ qua GitHub, dùng Docker image** `ghcr.io/lalawo/cco:latest` như bước 2a. Đây là cách ít lỗi nhất.
2. **Cấp quyền cho Vibe Host.** Khi GitHub hỏi quyền, chọn "All repositories" hoặc tích chọn `CCo`. Nếu đã kết nối rồi mà không thấy kho: vào GitHub, mục Settings, rồi Applications (tab "Installed GitHub Apps" hoặc "Authorized OAuth Apps"), mở ứng dụng của nhà cung cấp và thêm `CCo` vào danh sách kho được phép. Sau đó quay lại Vibe Host, ngắt kết nối GitHub rồi kết nối lại.
3. **Chỉ có ô "Git URL" hoặc "repo công khai".** Ô này không dùng được với kho riêng tư. Dùng cách 1, hoặc tải mã nguồn dạng zip (trên GitHub: nút Code, rồi Download ZIP; tệp nhỏ hơn 50 MB). Không nên chuyển kho sang công khai chỉ để triển khai.
4. **Build xong nhưng không chạy.** Thư mục gốc có cả `package.json` lẫn `main.py`, nên nếu để Vibe Host tự nhận diện, nó có thể chọn sai kiểu ứng dụng. Hãy chọn rõ kiểu build Dockerfile.

5. **Nhật ký có `/app/artifacts/api-server/src/index.ts`, `Node.js v24` hoặc `PORT environment variable is required`.** Vibe Host đang ở chế độ tự nhận diện: tự cài thư viện, tự build và tự chạy mã nguồn, không dùng `Dockerfile` hay image. Từ bản này repo chạy được cả ở chế độ đó. Nếu bảng điều khiển có ô lệnh, điền như sau (nếu không có ô thì Vibe Host tự dùng đúng các lệnh này):

   | Ô | Giá trị |
   | --- | --- |
   | Lệnh cài đặt (install) | `pnpm install --frozen-lockfile` |
   | Lệnh build | `pnpm run build` |
   | Lệnh chạy (start) | `pnpm start` |
   | Cổng | `8080` |

   Biến môi trường giống bước 3. Lệnh `pnpm start` tự dùng cổng 8080 nếu thiếu `PORT`, tự tạo và cập nhật bảng trong cơ sở dữ liệu (không cần `psql`), rồi phục vụ cả giao diện lẫn API. Khi chạy đúng, nhật ký có `migrate: database is up to date` rồi `Server listening`. Chế độ này tốn đĩa hơn image (khoảng 1 GB cho thư viện và bản build), vẫn vừa gói 5 GB.

## 5. Nếu build bị lỗi hết bộ nhớ hoặc hết dung lượng

Build từ mã nguồn cần khoảng 1,1 GB RAM và 1 đến 2 GB đĩa tạm (thư viện Node và bộ nhớ đệm build). Gói Builder đủ RAM, nhưng 5 GB đĩa dùng chung với cơ sở dữ liệu nên vẫn có thể đầy. Nếu build thất bại, chuyển sang dùng Docker image như bước 2a, các biến môi trường giữ nguyên. Image được cập nhật mỗi lần đẩy mã lên `main`; theo dõi ở tab Actions của kho.

## 6. Giới hạn của gói

- **Dung lượng 5 GB** là giới hạn chặt nhất: image ứng dụng (khoảng 250 MB), PostgreSQL và dữ liệu dùng chung. Đủ cho chạy thử và giai đoạn đầu, khoảng vài chục nghìn đến một trăm nghìn tin tuyển dụng. Mục tiêu 500.000 doanh nghiệp và hàng triệu hồ sơ cần cơ sở dữ liệu vài chục GB, RAM từ 8 đến 16 GB trở lên và nên tách máy chủ cơ sở dữ liệu riêng. Các con số này là ước lượng, cần đo lại bằng dữ liệu thật.
- **RAM 4 GB**: ứng dụng dùng khoảng 160 đến 500 MB, phần còn lại cho PostgreSQL. Nếu bảng điều khiển cho chỉnh, đặt `shared_buffers` khoảng 512 MB đến 1 GB. Trên gói Starter (2 GB) đặt khoảng 256 MB.
- **2 vCPU**: tìm kiếm theo từ khóa rộng sẽ chậm dần khi dữ liệu lớn.
- **Tên miền**: gói có 5 tên miền; một tên miền là đủ cho cả giao diện và API (API nằm ở `/api`).
- **Tải tệp minh chứng của trường** đang dùng kho lưu trữ của Replit nên chưa hoạt động trên Vibe Host. Các phần còn lại không phụ thuộc Replit.
- **Sao lưu**: cần bật sao lưu PostgreSQL trong bảng điều khiển hoặc tự chạy `pg_dump` định kỳ.
- Cơ sở dữ liệu mới chưa có dữ liệu trường học, doanh nghiệp hay tin đăng. Dữ liệu trên Replit (nếu có) cần được xuất bằng `pg_dump` và nhập sang.

## 7. Trang web trống sau khi triển khai

Cơ sở dữ liệu mới chưa có doanh nghiệp, trường hay tin đăng nên trang chủ hiện các con số 0. Có hai cách để có nội dung:

- **Tin mẫu khi mới ra mắt.** Lần triển khai đầu tiên tự nạp 30 doanh nghiệp giả định và 121 tin (109 việc làm, 12 thực tập), tên công ty có tiền tố `[Mẫu]`. Các tin này không nhận hồ sơ, không tính vào số liệu trang chủ và tự hết hạn sau 90 ngày. Gỡ sớm hơn ở trang quản trị "Duyệt tin, đánh giá, lương", hoặc chạy `psql "$DATABASE_URL" -f deploy/remove-sample-data.sql`. Không muốn nạp thì đặt `SEED_SAMPLE_DATA=off` trước khi triển khai.
- **Nội dung minh họa của sàn thực tập.** Lần triển khai đầu tiên có tính năng này tự bật 22 đơn sinh viên kèm CV, 10 doanh nghiệp, một cuộc trao đổi và một đợt của trường, đều mang nhãn Minh họa và nằm riêng khỏi dữ liệu thật. Nội dung ở `artifacts/api-server/src/recruitment/internship-samples.ts`, không ghi vào bảng người dùng hay bảng đơn. Tự ẩn khi sàn có từ 20 đơn thật; gỡ sớm hơn bằng cùng nút và cùng tệp SQL ở mục trên (gỡ một lần cho cả hai). `SEED_SAMPLE_DATA=off` cũng bỏ qua phần này.
- **Nhập dữ liệu thật.** Đăng ký tài khoản, tạo hồ sơ doanh nghiệp tại `/employer`, rồi đăng tin tại `/employer/jobs/create`. Tin của doanh nghiệp chưa được xác minh sẽ chờ quản trị viên duyệt.

## 8. Cập nhật phiên bản

Nếu build từ GitHub: đẩy mã lên nhánh `main` thì Vibe Host tự build và triển khai lại. Nếu dùng Docker image: đẩy mã lên `main`, chờ workflow `docker-image` chạy xong (khoảng vài phút), rồi bấm triển khai lại (redeploy) trong Vibe Host để tải image mới. Tệp SQL mới trong `lib/db/drizzle/` sẽ tự được áp dụng khi container khởi động. Muốn tắt việc tự chạy, đặt `RUN_MIGRATIONS=off`.

## 9. Tài khoản super admin

1. Thêm biến môi trường `SUPER_ADMIN_EMAIL` (email quản trị) và `SUPER_ADMIN_PASSWORD` (mật khẩu mạnh, chưa dùng ở nơi khác), rồi triển khai lại. Không ghi mật khẩu vào mã nguồn.
2. Nhật ký có dòng `super admin: ready` là xong. Đăng nhập rồi mở `/super-admin`.
3. Xóa `SUPER_ADMIN_PASSWORD` khỏi cấu hình.

Nếu email đã có tài khoản, hệ thống chỉ cấp quyền và giữ nguyên mật khẩu cũ. Clerk từ chối mật khẩu quá ngắn hoặc đã lộ (ví dụ dãy số liên tiếp), khi đó nhật ký ghi `super admin: setup failed` kèm lý do. Để thu hồi quyền, xóa cả `SUPER_ADMIN_EMAIL` rồi xóa dòng `SUPER_ADMIN` của người đó trong bảng `school_memberships`; nếu còn biến này, quyền được cấp lại khi khởi động.

## 10. Trang đăng nhập trống hoặc báo chưa kết nối được dịch vụ đăng nhập

- Nhật ký có dòng `sign-in will not work: ...` thì sửa đúng biến được nêu tên.
- Khóa `pk_live_` chỉ chạy trên tên miền đã khai báo trong Clerk (Production instance) và đã thêm các bản ghi DNS mà Clerk yêu cầu. Với tên miền tạm của Vibe Host, dùng cặp khóa `pk_test_` và `sk_test_`.
- Hai khóa phải cùng một ứng dụng và cùng môi trường Clerk.
- Mở `https://ten-mien/api/auth/status` để website tự kiểm tra. `"ok":true` là cấu hình đúng. Nếu không, `problems` nêu nguyên nhân: `missing_keys` (thiếu khóa), `invalid_keys` (sai định dạng), `keys_mismatch` (hai khóa khác ứng dụng hoặc khác môi trường), `wrong_domain` (khóa live chạy sai tên miền), `clerk_unreachable` (địa chỉ Clerk không trả lời), `secret_rejected` (secret key bị từ chối), `sign_up_closed` (Clerk đang tắt đăng ký công khai). Trang đăng nhập cũng hiện các lý do này. Kết quả được giữ lại một phút.

## 11. Cấp quyền cho tài khoản nhà trường

Tài khoản nhà trường mới đăng ký chọn trường và gửi yêu cầu ngay trong `/school-admin`. Super admin duyệt tại `/super-admin/recruitment-moderation`, thẻ "Tài khoản nhà trường". Chỉ duyệt khi chắc chắn người gửi thuộc trường đó, vì người được duyệt sửa được toàn bộ dữ liệu của trường.
