# Phân hệ tuyển dụng v2: thay đổi và cách triển khai

## 1. Đã thêm gì

**Cơ sở dữ liệu** (chỉ thêm mới, không xóa hay sửa bảng cũ)

- `lib/db/src/schema/recruitment.ts`: 21 bảng mới gồm `users`, `company_memberships`, `job_postings` (gộp việc làm và thực tập), `candidate_profiles`, `resumes`, `job_applications`, `application_events`, `interviews`, `saved_jobs`, `job_alerts`, `notifications`, `company_reviews`, `salary_reports`, `profile_views`, `provinces`, `skills`...
- `lib/db/drizzle/0003_recruitment_core.sql`: tạo bảng, chỉ mục, trigger tìm kiếm toàn văn không dấu, 34 tỉnh thành.
- `lib/db/drizzle/0004_recruitment_backfill.sql`: chuyển dữ liệu từ `jobs`, `internships`, `candidates`, `applications`, `company_users` sang bảng mới. Chạy lại nhiều lần được, cuối file in bảng đối soát.

**API** (`artifacts/api-server/src/recruitment/`, tiền tố `/api/v2`)

| Nhóm | Đường dẫn chính |
| --- | --- |
| Công khai | `GET /job-postings`, `/job-postings/suggest`, `/job-postings/:slug`, `/meta`, `/skills`, `/salaries`, `/companies/:id/reviews` |
| Ứng viên | `/me`, `/me/profile`, `/me/resumes`, `POST /job-postings/:id/apply`, `/me/applications`, `/me/interviews`, `/me/saved-jobs`, `/me/job-alerts`, `/me/notifications`, `/me/recommended-jobs`, `/me/profile-views` |
| Nhà tuyển dụng | `POST /employer/companies`, `/employer/companies/:id/overview`, `/job-postings`, `/applications`, `/candidates`, `/members`, `PATCH /employer/applications/:id`, `/notes`, `/interviews` |
| Quản trị | `/api/admin/recruitment/moderation` và các quyết định duyệt tin, đánh giá, báo cáo lương |

Mọi đường dẫn riêng tư đều xác thực bằng Clerk và kiểm tra quyền sở hữu ở API. Vai trò trong công ty: Chủ sở hữu, Quản trị viên, Chuyên viên tuyển dụng, Quản lý tuyển dụng, Chỉ xem.

**Giao diện** (`artifacts/jobconnect/src/recruitment/`)

| Đường dẫn | Màn hình |
| --- | --- |
| `/viec-lam`, `/thuc-tap` | Tìm kiếm có bộ lọc, gợi ý từ khóa, sắp xếp, phân trang, lưu tin, tạo thông báo việc làm |
| `/viec-lam/:slug`, `/thuc-tap/:slug` | Chi tiết tin, ứng tuyển, lưu, chia sẻ, tin tương tự, dữ liệu JobPosting cho Google |
| `/candidate` | Tổng quan, việc gợi ý theo kỹ năng |
| `/candidate/profile`, `/candidate/cv` | Hồ sơ, kinh nghiệm, học vấn, kỹ năng, tạo và in CV |
| `/candidate/applied-jobs`, `/offers`, `/interviews` | Theo dõi đơn theo từng bước, rút đơn, xác nhận lịch phỏng vấn |
| `/candidate/saved-jobs`, `/job-alerts`, `/notifications`, `/profile-views` | Việc đã lưu, thông báo việc làm, thông báo, nhà tuyển dụng đã xem hồ sơ |
| `/employer` | Tổng quan và phễu tuyển dụng |
| `/employer/jobs`, `/internships`, `/jobs/create`, `/jobs/:id/edit` | Quản lý và soạn tin |
| `/employer/applications` | Xử lý hồ sơ theo bước, chấm điểm, ghi chú nội bộ, hẹn phỏng vấn |
| `/employer/candidates`, `/team`, `/notifications` | Tìm ứng viên, phân quyền nhóm, thông báo |

Các mục chưa có dữ liệu thật trong cổng nhà tuyển dụng (Gói dịch vụ, Cài đặt công ty, Campus tour) được gắn nhãn "Demo".

## 2. Triển khai

1. Sao lưu cơ sở dữ liệu.
2. Chạy lần lượt `psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f lib/db/drizzle/0003_recruitment_core.sql`, rồi `0004_recruitment_backfill.sql`, `0005_recruitment_engagement.sql`, `0006_recruitment_catalogue_sync.sql` theo đúng thứ tự. Cần quyền tạo extension `pg_trgm` và `unaccent`. Không dùng `drizzle-kit push --force`.
3. Xem bảng đối soát ở cuối bước 0004. Dòng bị lệch là dữ liệu cũ mồ côi (ví dụ đơn ứng tuyển trỏ tới tin đã xóa).
4. Đặt `ALTER DATABASE <tên> SET work_mem = '32MB';` để tìm kiếm theo từ khóa rộng không bị chậm.
5. Build và khởi động lại API, giao diện như bình thường. Ở môi trường thật, đặt `CORS_ALLOWED_ORIGINS` là danh sách địa chỉ web được phép gọi API, cách nhau bằng dấu phẩy.
6. Nếu chạy nhiều máy chủ API: tiến trình gửi thông báo việc làm chạy an toàn trên nhiều máy; muốn tắt trên máy nào thì đặt `JOB_ALERT_WORKER=off`.

## 3. Kiểm thử

- `cd artifacts/api-server && RECRUITMENT_TEST_DATABASE_URL=postgres://... pnpm run test:recruitment` chạy kịch bản đầu cuối trên PostgreSQL thật. Chỉ dùng cơ sở dữ liệu dùng thử vì bài kiểm thử xóa dữ liệu trong các bảng mới.
- `pnpm run typecheck` ở thư mục gốc.

## 4. Kết quả thử tải (PostgreSQL 16, 1 triệu tin, 500 nghìn doanh nghiệp, máy thử 4 nhân)

| Truy vấn | Thời gian |
| --- | --- |
| Trang danh sách mới nhất | khoảng 12 ms |
| Từ khóa rộng "ke toan" | khoảng 95 ms |
| Lọc tỉnh, ngành, lương | 130 đến 190 ms |
| Chi tiết tin kèm tin tương tự | khoảng 6 ms |
| Gợi ý từ khóa | khoảng 8 ms |
| Từ khóa rộng kèm sắp xếp theo lương | khoảng 940 ms (trường hợp xấu nhất) |

## 5. Việc cần làm trước khi mở cho hàng triệu người dùng

- Giới hạn tần suất đang lưu trong bộ nhớ từng máy. Khi chạy nhiều máy chủ cần chuyển sang Redis.
- Thêm bản sao chỉ đọc cho PostgreSQL và PgBouncer; cân nhắc OpenSearch khi vượt khoảng 5 triệu tin.
- Gói JavaScript giao diện hiện là một tệp 3,8 MB (có từ trước). Nên tách theo cổng bằng `React.lazy`.
- Gửi email, Zalo cho thông báo việc làm và lịch phỏng vấn (hiện chỉ có thông báo trong ứng dụng).
- Tải tệp CV dạng PDF (hiện CV được soạn trên web và in ra PDF).
- Màn hình duyệt tin cho quản trị (API đã có, chưa có giao diện).
- Đưa API v2 vào `openapi.yaml` để sinh mã tự động.
- Cổng sinh viên và cổng nhà trường vẫn dùng dữ liệu cũ, chưa nối sang bảng mới.

## 6. Bổ sung đợt 2 (05/12/2026)

Đặc tả đầy đủ và sổ khoảng lệch nằm trong thư mục `specs/`. Đọc `specs/README.md` trước.

**Quy trình doanh nghiệp**

- `/employer/settings` là Hồ sơ doanh nghiệp thật: sửa thông tin, logo, ảnh bìa, liên hệ. Mã số thuế không tự đổi được.
- Banner trạng thái xác minh hiện ghi chú của người duyệt. Lưu hồ sơ sau khi bị yêu cầu bổ sung sẽ gửi xét duyệt lại.
- Form đăng tin có xem trước, 7 gợi ý chất lượng, hạn nộp mặc định 60 ngày (tối đa 180), chặn nội dung thu phí ứng viên.
- Tin bị từ chối hiện lý do; gửi lại luôn qua duyệt. Tin hết hạn tự chuyển trạng thái và báo cho người đăng.
- Duyệt doanh nghiệp tự mở các tin đang chờ.

**Nhà trường**: `/school-admin/jobs`, `/school-admin/jobs/create`, `/school-admin/job-applications` dùng chung form, quy tắc duyệt và hộp hồ sơ với doanh nghiệp.

**Quản trị**: `/super-admin/recruitment-moderation` duyệt tin, đánh giá công ty, báo cáo lương.

**Sinh viên**: `/student/*` dùng dữ liệu thật, chung màn hình với cổng ứng viên nhưng menu riêng.

**Thu hút người dùng**: trang công ty `/doanh-nghiep/:id` (theo dõi, đánh giá, tỷ lệ xem hồ sơ), tra cứu lương `/luong`, trang Thành tích (chuỗi ngày, 14 huy hiệu, bước hoàn thiện hồ sơ, mã mời bạn).

**Một danh mục tin**: migration 0006 đồng bộ hai chiều giữa bảng `jobs`, `internships` cũ và `job_postings`, nên trang chủ, tìm kiếm chung, công cụ thu thập tin và cổng mới luôn thấy cùng một tập tin.

**Màn hình mẫu**: mọi màn hình còn dùng dữ liệu mẫu có dải thông báo "Màn hình minh họa". Danh sách ở `DEMO_PATHS` trong `artifacts/jobconnect/src/recruitment/shared.tsx`.
