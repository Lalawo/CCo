# Triển khai C-Co lên Cloud Server (VPS)

Dùng cho Viettel IDC Cloud Server hoặc bất kỳ máy chủ ảo Linux nào có quyền root. Web Hosting dùng chung (cPanel, Plesk, PHP, MySQL) không chạy được C-Co vì hệ thống cần một tiến trình Node.js chạy liên tục và PostgreSQL.

Các bước dưới đây đã được kiểm tra cú pháp (`docker compose config`) và image đã được dựng thành công trên GitHub Actions, nhưng chưa được chạy thử trên một máy chủ Viettel IDC thật.

## 1. Cấu hình máy chủ

| Giai đoạn | Cấu hình tối thiểu | Ghi chú |
| --- | --- | --- |
| Chạy thử, ra mắt | 2 vCPU, 4 GB RAM, 20 GB SSD | Ứng dụng và PostgreSQL chung một máy |
| Có người dùng thật | 4 vCPU, 8 GB RAM, 80 GB SSD | Vẫn chung một máy, đặt `PG_SHARED_BUFFERS=2GB` |
| Quy mô lớn | Tách máy: 2 máy ứng dụng (4 vCPU, 4 GB) và 1 máy PostgreSQL (8 vCPU, 32 GB, từ 160 GB SSD) | Cần cân bằng tải và sao lưu ra ngoài |

Hệ điều hành: Ubuntu 22.04 hoặc 24.04 LTS, 64 bit (x86_64).

## 2. Cài đặt lần đầu

```sh
# Trên máy chủ, bằng tài khoản root
apt update && apt install -y git ca-certificates curl ufw
curl -fsSL https://get.docker.com | sh

# Tường lửa: chỉ mở SSH và web
ufw allow OpenSSH && ufw allow 80/tcp && ufw allow 443/tcp && ufw --force enable

git clone https://github.com/Lalawo/CCo.git /opt/cco
cd /opt/cco
cp .env.example .env
nano .env
```

Điền vào `.env`:

| Biến | Giá trị |
| --- | --- |
| `POSTGRES_PASSWORD` | mật khẩu mạnh, chỉ gồm chữ và số |
| `SITE_ADDRESS` | tên miền, ví dụ `careerconnect.vn` (để trống nếu chưa có tên miền, khi đó chạy HTTP ở cổng 80) |
| `CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` | khóa của Clerk |
| `PUBLIC_APP_URL`, `CORS_ALLOWED_ORIGINS` | `https://ten-mien` |

Xóa hoặc để trống dòng `DATABASE_URL` trong `.env`, vì `docker-compose.yml` tự đặt giá trị này.

Trỏ bản ghi A của tên miền về địa chỉ IP của máy chủ, rồi chạy:

```sh
docker compose up -d --build
docker compose logs -f app      # chờ dòng "Server listening"
```

Chứng chỉ HTTPS được cấp và gia hạn tự động (Let's Encrypt) khi tên miền đã trỏ đúng. Kiểm tra: `https://ten-mien/api/healthz`.

## 3. Cập nhật phiên bản

```sh
cd /opt/cco && git pull && docker compose up -d --build
```

Tệp SQL mới trong `lib/db/drizzle/` tự được áp dụng khi ứng dụng khởi động. Dữ liệu nằm trong volume `cco-db` và không bị ảnh hưởng khi build lại.

## 4. Sao lưu

```sh
crontab -e
# thêm dòng sau để sao lưu lúc 2 giờ sáng mỗi ngày, giữ 14 bản gần nhất
0 2 * * * cd /opt/cco && sh deploy/backup.sh >> /var/log/cco-backup.log 2>&1
```

Nên chép thêm thư mục `backups/` sang máy khác hoặc dịch vụ lưu trữ, vì bản sao lưu nằm cùng ổ đĩa với dữ liệu thì chưa đủ an toàn. Nên bật thêm dịch vụ backup hoặc snapshot của nhà cung cấp.

## 5. Chuyển dữ liệu từ nơi khác sang

```sh
# Ở nơi cũ
pg_dump "$DATABASE_URL" -Fc --no-owner > cco.dump
# Ở máy chủ mới, khi cơ sở dữ liệu còn trống (chạy trước lần "up" đầu tiên của app)
docker compose up -d db
docker compose exec -T db pg_restore -U cco -d cco --no-owner < cco.dump
docker compose up -d --build
```

## 6. Khi cần tách máy cơ sở dữ liệu

Cài PostgreSQL 16 trên máy riêng (cùng mạng nội bộ), bật extension `pg_trgm` và `unaccent`, chuyển dữ liệu như mục 5, rồi trên máy ứng dụng đặt `DATABASE_URL` trỏ tới máy đó và chỉ chạy `docker compose up -d app web`.
