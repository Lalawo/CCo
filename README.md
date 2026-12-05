# C-Co

Nền tảng kết nối việc làm, thực tập, tuyển sinh và hướng nghiệp cho doanh nghiệp, nhà trường, sinh viên và ứng viên.

## Công nghệ

pnpm monorepo, TypeScript, React + Vite (`artifacts/jobconnect`), Express 5 (`artifacts/api-server`), PostgreSQL 16 + Drizzle (`lib/db`), xác thực bằng Clerk.

## Chạy hệ thống

Yêu cầu: Node.js 20 trở lên, pnpm, PostgreSQL 16 (có quyền tạo extension `pg_trgm` và `unaccent`), một ứng dụng Clerk.

1. Cài thư viện: `pnpm install`
2. Tạo tệp `.env` từ `.env.example` và điền `DATABASE_URL`, các khóa Clerk.
3. Tạo và cập nhật cơ sở dữ liệu: `DATABASE_URL=... sh deploy/migrate.sh`. Trên cơ sở dữ liệu trống, script tạo toàn bộ bảng rồi chạy các tệp SQL trong `lib/db/drizzle/` theo thứ tự. Mỗi tệp chỉ chạy một lần và script không xóa dữ liệu. Không dùng `drizzle-kit push` trên cơ sở dữ liệu trống (lệnh này lỗi vì thứ tự tạo khóa ngoại) và không dùng `--force` trên cơ sở dữ liệu đã có dữ liệu.
4. Build: `PORT=8080 BASE_PATH=/ pnpm --filter @workspace/jobconnect run build` và `pnpm --filter @workspace/api-server run build`.
5. Chạy API: `PORT=8080 pnpm --filter @workspace/api-server run dev`
6. Chạy giao diện khi phát triển: `PORT=5173 BASE_PATH=/ pnpm --filter @workspace/jobconnect run dev`

Giao diện gọi API qua đường dẫn `/api` trên cùng tên miền. Cách đơn giản nhất là để máy chủ API phục vụ luôn giao diện: đặt `STATIC_DIR=artifacts/jobconnect/dist/public` khi chạy API, khi đó chỉ cần một tiến trình và một cổng.

## Chạy bằng Docker

`Dockerfile` ở thư mục gốc dựng một image phục vụ cả giao diện và API trên cổng 8080, tự cập nhật cơ sở dữ liệu khi khởi động.

- Cloud Server hoặc VPS (ví dụ Viettel IDC Cloud Server): xem `docs/trien-khai-cloud-server.md`. Tóm tắt: tạo `.env` (thêm `POSTGRES_PASSWORD`, `SITE_ADDRESS`), rồi `docker compose up -d --build`. HTTPS được cấp tự động.
- Nhân Hòa Vibe Host: xem `docs/trien-khai-vibe-host.md`.

## Kiểm tra

- `pnpm run typecheck`
- `cd artifacts/api-server && RECRUITMENT_TEST_DATABASE_URL=postgres://... pnpm run test:recruitment`. Chỉ dùng cơ sở dữ liệu thử nghiệm vì bài kiểm thử xóa dữ liệu trong các bảng tuyển dụng.

## Tài liệu

- `docs/huong-dan-tuyen-dung-v2.md`: phân hệ tuyển dụng v2 và cách triển khai.
- `specs/`: bộ đặc tả theo từng phân hệ và sổ khoảng lệch (`specs/90-so-khoang-lech.md`).
- `replit.md`: các nguyên tắc bắt buộc của dự án.

Một số màn hình vẫn là minh họa và được gắn nhãn rõ trên giao diện. Danh sách nằm trong `specs/`.
