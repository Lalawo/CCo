# Vận hành module Trường học & Tuyển sinh 2026

## Phạm vi

Module mới dùng các bảng riêng cho đơn vị, chương trình, tuyển sinh, hồ sơ, ghi danh, lớp, học phần, điểm, học phí và nhật ký. `schools.id` và `students.id` giữ nguyên dạng số; bảng mới dùng UUID. Không nhập các sheet chứa người học minh họa từ workbook HUTECH.

Các khu vực dành cho trường:

- `/school-admin/education`: chuyển đến **Quản lý đào tạo**.
- `/school-admin/education/units`: Khoa / Viện.
- `/school-admin/education/programs`: Ngành / Chương trình.
- `/school-admin/education/cohorts`: Khóa tuyển sinh.
- `/school-admin/education/classes`: Lớp.
- `/school-admin/education/students`: Sinh viên.

Hai liên kết cũ `/school-admin/education/workflow` và `/school-admin/education/governance` chuyển về Quản lý đào tạo để không làm hỏng dấu trang. Các endpoint và bảng hiện có không bị xóa.

Portal School Admin không có bộ chọn trường: máy chủ xác định đúng một trường từ membership Clerk của tài khoản. Khi chưa có membership, Quản lý đào tạo hiển thị danh mục công khai của HUTECH (ID 14); ba mục Khóa tuyển sinh, Lớp, Sinh viên không tải danh sách riêng tư. Nút Thêm trong chế độ này chỉ tạo bản nháp tạm trong bộ nhớ trang và không ghi vào cơ sở dữ liệu; tải lại sẽ mất. Với tài khoản có quyền trường phù hợp, Thêm sử dụng API ghi thực và danh sách được làm mới. Sinh viên thật chỉ được tạo từ hồ sơ nhập học hợp lệ. API chứa ứng viên, hồ sơ, sinh viên, học phí và nhật ký **bắt buộc** phiên Clerk hợp lệ và membership gắn với trường. Quyền từ tài khoản demo trong localStorage không cấp quyền cho API này.

## Cấp quyền ban đầu

Chỉ người vận hành workspace chạy lệnh dưới đây sau khi người dùng **đã đăng nhập bằng Clerk** và cung cấp đúng Clerk user ID của họ. Không dùng email demo hay tạo endpoint tự cấp quyền.

```bash
pnpm --filter @workspace/scripts grant:school -- <Clerk_user_ID> <school_ID> SCHOOL_ADMIN
```

Ví dụ ID trường HUTECH/DKC hiện tại là `14`; hãy tra lại ID trước khi cấp quyền ở môi trường khác. Các role hợp lệ: `SUPER_ADMIN`, `SYSTEM_ADMIN`, `SCHOOL_ADMIN`, `ADMISSION_OFFICER`, `ACADEMIC_OFFICER`, `FINANCE_OFFICER`, `VIEWER`. Hai role toàn hệ thống vẫn phải được cấp bằng lệnh của operator; **không cấp tùy tiện** vì cho phép truy cập mọi trường.

## Nhập danh mục HUTECH ở môi trường phát triển

Workbook đính kèm `HUTECH_2026_Database_Template_TuyenSinh_SinhVien_1790156277614.xlsx` là mẫu dữ liệu; mã `HUTECH` bên trong được ánh xạ sang trường `DKC` đang có. Lệnh chỉ đọc các sheet 01–06, ghi từng dòng vào staging, kiểm tra khóa ngoại/mã trùng/số lượng, rồi mới commit trong một giao dịch. Các bản ghi đã tồn tại không bị ghi đè. Chỉ tiêu và điểm sàn trống giữ `NULL`; trạng thái nguồn là **imported/unverified**, không phải số liệu chính thức.

```bash
pnpm --filter @workspace/scripts hutech:phase1 -- "$PWD/attached_assets/HUTECH_2026_Database_Template_TuyenSinh_SinhVien_1790156277614.xlsx" --preview
pnpm --filter @workspace/scripts hutech:phase1 -- "$PWD/attached_assets/HUTECH_2026_Database_Template_TuyenSinh_SinhVien_1790156277614.xlsx" --commit
```

Tệp `Master_Education_Database_2026_335_TuyenSinh_Standardized.xlsx` được nêu trong tài liệu kiến trúc **chưa có** trong workspace; 335 trường hiện hữu được giữ lại, không lấy mẫu HUTECH thay thế tệp chuẩn. Đừng nhập dữ liệu cá nhân trong workbook mẫu thành hồ sơ thật.

## Schema

Trên cơ sở dữ liệu phát triển hiện hữu, `drizzle-kit push` yêu cầu xử lý một unique constraint trên `schools` và gợi ý truncate 335 bản ghi. **Không chấp nhận tùy chọn đó, không chạy `push --force`.** Chỉ các bảng mới đã được bổ sung; bảng cũ không bị thay đổi. Migration cộng thêm dành cho database phát triển mới nằm ở `docs/sql/education-2026-additive.sql` (không chạy trên database đang có). Việc xuất bản schema trên database do Replit quản lý đi theo Publish, không chạy migration production thủ công.

## Giới hạn hiện tại

- Nhập Excel đang là quy trình staging qua CLI cho bộ HUTECH 01–06. Giao diện upload/detect/map/preview/commit cho workbook 335 trường cần đúng tệp nguồn và bước xây dựng riêng.
- API cũ của ứng dụng chưa được chuyển hết sang cơ chế phân quyền membership mới; các endpoint mới đã được giới hạn theo trường, nhưng không thể coi toàn bộ ứng dụng cũ đã được rà soát bảo mật.
- Chỉ có danh mục HUTECH được nhập từ workbook. Luồng thí sinh → sinh viên có form/API thật nhưng không tạo người học demo vào dữ liệu chính thức.