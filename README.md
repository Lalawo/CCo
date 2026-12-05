# C-Co

Nền tảng kết nối việc làm, thực tập, tuyển sinh và hướng nghiệp cho doanh nghiệp, nhà trường, sinh viên và ứng viên.

## Công nghệ

pnpm monorepo, TypeScript, React + Vite (`artifacts/jobconnect`), Express 5 (`artifacts/api-server`), PostgreSQL 16 + Drizzle (`lib/db`), xác thực bằng Clerk.

## Chạy hệ thống

Yêu cầu: Node.js 20 trở lên, pnpm, PostgreSQL 16 (có quyền tạo extension `pg_trgm` và `unaccent`), một ứng dụng Clerk.

1. Cài thư viện: `pnpm install`
2. Tạo tệp `.env` từ `.env.example` và điền `DATABASE_URL`, các khóa Clerk.
3. Tạo các bảng nền trên cơ sở dữ liệu trống: `pnpm --filter @workspace/db run push`. Không dùng tùy chọn `--force` trên cơ sở dữ liệu đã có dữ liệu.
4. Chạy các tệp SQL theo đúng thứ tự (chạy lại nhiều lần được):

   ```sh
   for f in 0003_recruitment_core 0004_recruitment_backfill 0005_recruitment_engagement 0006_recruitment_catalogue_sync; do
     psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f lib/db/drizzle/$f.sql
   done
   ```

5. Chạy API: `PORT=8080 pnpm --filter @workspace/api-server run dev`
6. Chạy giao diện: `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/jobconnect run dev`

Giao diện gọi API qua đường dẫn `/api` trên cùng tên miền. Khi triển khai, đặt một reverse proxy (Nginx, Caddy hoặc tương đương) chuyển `/api` tới máy chủ API và phần còn lại tới giao diện.

## Kiểm tra

- `pnpm run typecheck`
- `cd artifacts/api-server && RECRUITMENT_TEST_DATABASE_URL=postgres://... pnpm run test:recruitment`. Chỉ dùng cơ sở dữ liệu thử nghiệm vì bài kiểm thử xóa dữ liệu trong các bảng tuyển dụng.

## Tài liệu

- `docs/huong-dan-tuyen-dung-v2.md`: phân hệ tuyển dụng v2 và cách triển khai.
- `specs/`: bộ đặc tả theo từng phân hệ và sổ khoảng lệch (`specs/90-so-khoang-lech.md`).
- `replit.md`: các nguyên tắc bắt buộc của dự án.

Một số màn hình vẫn là minh họa và được gắn nhãn rõ trên giao diện. Danh sách nằm trong `specs/`.
