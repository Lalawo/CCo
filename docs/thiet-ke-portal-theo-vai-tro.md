# Thiết kế portal theo vai trò

Tài liệu này là quy ước cho mọi màn hình sau đăng nhập của CareerConnect. Nó trả lời ba câu hỏi cho từng vai trò: người này đến đây để làm việc gì, họ đi qua những bước nào, và màn hình, menu, dữ liệu, biểu mẫu phải ra sao để họ làm việc đó nhanh nhất. Giao diện công khai theo `docs/giao-dien-v3.md`.

Cập nhật 21/12/2026.

## 1. Nguyên tắc chung

1. **Menu theo việc phải làm, không theo bảng dữ liệu.** Nhóm menu đặt theo thứ tự công việc của vai trò (ví dụ nhà tuyển dụng: đăng tin → sàng lọc → thương hiệu → quản trị), không theo tên bảng hay tên mô-đun kỹ thuật.
2. **Một khung cho mọi không gian.** Năm cổng dùng chung `PortalShell` (`artifacts/jobconnect/src/components/layout/PortalShell.tsx`): cùng màu thương hiệu, cùng vị trí nút, cùng hành vi trên điện thoại. Người vừa là ứng viên vừa là nhà tuyển dụng không phải học lại giao diện.
3. **Một thao tác chính luôn trong tầm tay.** Mỗi vai trò có đúng một nút đỏ dưới thẻ danh tính: Tìm việc phù hợp, Tìm thực tập, Đăng tin tuyển dụng, Đăng tin cho sinh viên, Xử lý hàng chờ kiểm duyệt.
4. **Số đếm trên menu là số thật cần xử lý.** Huy hiệu số chỉ hiện khi có việc phải làm (hồ sơ mới, lịch chờ xác nhận, yêu cầu xác thực, hàng chờ duyệt). Không có huy hiệu trang trí, không có số cố định trong mã.
5. **Màn hình mẫu tự gắn nhãn.** Mục menu trỏ tới đường dẫn trong `DEMO_PATHS` tự có nhãn "Demo"; trang đó vẫn hiện dải "Màn hình minh họa". Không còn nhãn trạng thái triển khai ("Một phần", "Chưa triển khai") trong menu của người dùng.
6. **Không bịa số liệu.** Mọi chỉ số trên bảng điều khiển đếm từ cơ sở dữ liệu. Bảng điều khiển quản trị cũ (doanh thu, phần trăm tăng trưởng cố định) đã được thay.

### 1.1 Cấu trúc khung `PortalShell`

| Vùng | Nội dung | Ghi chú |
| --- | --- | --- |
| Đầu thanh bên | Logo, chấm màu vai trò, tên vai trò | Ứng viên đỏ thương hiệu, sinh viên xanh lá, nhà tuyển dụng xanh dương, nhà trường vàng, quản trị tím |
| Thẻ danh tính | Người hoặc tổ chức đang thao tác | Ứng viên: tên, chức danh, % hoàn thiện hồ sơ, chuỗi ngày. Nhà tuyển dụng: tên công ty, vai trò, trạng thái xác minh, chọn công ty khi có nhiều. Trường: tên trường, vai trò cán bộ |
| Nút chính | Thao tác thường làm nhất | Màu `#c51e4b` |
| Menu | Nhóm theo việc, mục đang mở có vạch đỏ bên trái | Liên kết ra trang công khai có dấu mũi tên ra ngoài |
| Chân thanh bên | Liên kết phụ, Chuyển không gian, Đăng xuất | "Chuyển không gian" liệt kê các vai trò khác của cùng tài khoản (công ty, trường, quản trị) |
| Thanh trên | Vị trí hiện tại, Đi nhanh tới (Ctrl K), Trang chủ, chuông thông báo, người dùng | Ô "Đi nhanh tới" tìm mọi mục menu theo tên và từ khóa |
| Thanh dưới trên điện thoại | Tối đa 5 đích đến | Có ở cổng ứng viên, sinh viên, nhà tuyển dụng |

## 2. Ứng viên (`/candidate`)

**Ai:** người đã đi làm hoặc mới tốt nghiệp, tìm việc chủ động hoặc thụ động.
**Đến để:** có hồ sơ đủ tốt, tìm đúng việc, biết đơn của mình đang ở đâu.

**Luồng chính:** tạo tài khoản → chọn "Ứng viên" → hoàn thiện hồ sơ (≥ 70%) → tạo CV → tìm việc, lưu tin, bật thông báo việc làm → ứng tuyển 1 chạm → theo dõi trạng thái → xác nhận lịch phỏng vấn → nhận đề nghị.

**Menu**

| Nhóm | Mục | Huy hiệu |
| --- | --- | --- |
| Tổng quan | Bảng điều khiển | |
| Hồ sơ của tôi | Hồ sơ cá nhân · CV của tôi · Nhà tuyển dụng đã xem | |
| Tìm việc | Tìm việc làm (công khai) · Việc đã lưu · Thông báo việc làm | |
| Ứng tuyển | Đơn ứng tuyển · Lịch phỏng vấn · Lời mời nhận việc | đơn đang xử lý · lịch chưa xác nhận · đề nghị |
| Phát triển sự nghiệp | Thành tích & mời bạn · Tính lương Gross – Net · Tra cứu lương | |

Thanh dưới điện thoại: Tổng quan · Việc làm · Đơn · Lịch PV · Hồ sơ.

**Bảng điều khiển:** lời chào và mức hoàn thiện → một "bước tiếp theo" duy nhất → 4 chỉ số bấm được → đơn gần đây và lịch sắp tới → việc gợi ý theo số kỹ năng trùng (không dùng điểm ước lượng).

**Biểu mẫu hồ sơ:** họ tên*, điện thoại, chức danh mong muốn, giới thiệu, tỉnh thành, số năm kinh nghiệm*, cấp bậc, mức lương mong muốn (triệu), trạng thái tìm việc, chế độ hiển thị (công khai / chỉ nhà tuyển dụng / ẩn), kinh nghiệm (lặp), học vấn (lặp), kỹ năng (≥ 3 để nhận gợi ý).
Học vấn: **trường** (gõ để chọn trong danh sách trường của hệ thống; chọn đúng thì yêu cầu xác thực tự gửi về trường), ngành, bằng cấp, GPA và thang điểm, năm bắt đầu, năm tốt nghiệp. Mỗi dòng hiện trạng thái: Đang chờ nhà trường xác nhận / Đã được nhà trường xác nhận (khóa sửa) / Nhà trường chưa xác nhận kèm lý do.

## 3. Sinh viên (`/student`)

**Ai:** sinh viên đang học, năm cuối, mới tốt nghiệp dưới 1 năm.
**Đến để:** hiểu mình hợp với gì, có được kỳ thực tập đầu tiên, rồi việc làm đầu tiên.

Dùng chung màn hình và dữ liệu với ứng viên, khác ở menu và lối vào:

| Nhóm | Mục |
| --- | --- |
| Tổng quan | Bảng điều khiển |
| Hồ sơ sinh viên | Hồ sơ & học vấn · CV của tôi · Nhà tuyển dụng đã xem |
| Thực tập & việc đầu tiên | Tìm thực tập · Thực tập tốt nghiệp (Demo) · Việc cho sinh viên · Việc đã lưu · Thông báo việc làm |
| Ứng tuyển | Đơn ứng tuyển · Lịch phỏng vấn |
| Định hướng & phát triển | Thành tích & mời bạn · Trắc nghiệm tính cách · La bàn hướng nghiệp · Tra cứu lương |
| Hoạt động (theo cờ tính năng) | Company Tour · Ngày hội việc làm · Learning Hub · AI Career Coach |

Nút chính: **Tìm thực tập**. Điểm khác biệt của sinh viên là học vấn được trường xác nhận (mục 5.3), nên mục hồ sơ được gọi là "Hồ sơ & học vấn".

## 4. Nhà tuyển dụng (`/employer`)

**Ai:** chủ doanh nghiệp nhỏ tự tuyển, chuyên viên nhân sự, trưởng nhóm tham gia phỏng vấn.
**Đến để:** đăng tin nhanh, không bỏ sót ứng viên tốt, biết tin nào hiệu quả.

**Luồng chính:** tạo hồ sơ doanh nghiệp (MST, ngành, quy mô, tỉnh) → chờ xác minh (vẫn soạn tin được) → đăng tin (đã xác minh: hiển thị ngay; chưa: vào hàng chờ duyệt) → nhận hồ sơ → sàng lọc trên bảng quy trình → hẹn phỏng vấn → đề nghị → trúng tuyển → đóng tin.

**Trạng thái tin:** `draft → pending_review → published → paused | closed | expired`, `pending_review → rejected (kèm lý do) → draft`. Hạn mặc định 60 ngày, tối đa 180.
**Trạng thái hồ sơ:** `new → screening → interview → offer → hired`, nhánh `rejected` từ mọi bước, `withdrawn` do ứng viên. Mỗi lần chuyển bước ứng viên nhận thông báo, kèm lời nhắn nếu có.

**Menu**

| Nhóm | Mục | Huy hiệu |
| --- | --- | --- |
| Tổng quan | Hiệu quả tuyển dụng | |
| Tin đăng | Tin tuyển dụng · Tin thực tập | |
| Ứng viên | Hồ sơ ứng tuyển · Tìm ứng viên | hồ sơ mới chưa xử lý |
| Thương hiệu tuyển dụng | Hồ sơ doanh nghiệp · Trang công ty công khai · Kết nối mạng xã hội* · Company Tour* | |
| Quản trị | Nhóm tuyển dụng · Gói dịch vụ (Demo) | |

\* theo cờ tính năng. Thanh dưới điện thoại: Tổng quan · Tin đăng · Đăng tin · Hồ sơ · Thông báo.

**Hồ sơ ứng tuyển** có hai cách xem, nhớ theo trình duyệt:
- *Danh sách*: lọc theo tin và theo bước, mở bảng chi tiết bên phải.
- *Bảng quy trình*: 6 cột Mới nộp · Đang xem xét · Phỏng vấn · Đề nghị · Trúng tuyển · Không phù hợp. Kéo thả thẻ để chuyển bước; trên màn hình cảm ứng dùng ô "Chuyển bước…" trong thẻ. Chuyển sang "Không phù hợp" luôn hỏi xác nhận. Thẻ chưa xem có chấm đỏ.

**Bảng chi tiết hồ sơ:** bước hiện tại, cấp bậc, kinh nghiệm, liên hệ → đánh giá sao nội bộ → chuyển bước kèm lời nhắn → đặt lịch phỏng vấn (ngày, giờ, thời lượng, hình thức, liên kết hoặc địa điểm) → thư giới thiệu → CV tại thời điểm nộp → kỹ năng, kinh nghiệm, học vấn (có dấu "Trường xác nhận") → lịch sử và ghi chú nội bộ.

**Biểu mẫu tin:** tiêu đề*, loại (việc làm / thực tập, hướng thực tập), ngành*, tỉnh*, địa chỉ, hình thức làm việc, cấp bậc, kinh nghiệm tối thiểu, mức lương từ – đến hoặc thỏa thuận, số lượng, mô tả*, yêu cầu*, quyền lợi, kỹ năng, hạn nộp.

## 5. Nhà trường (`/school-admin`)

**Ai:** ba phòng ban của một trường: tuyển sinh, đào tạo, công tác sinh viên / quan hệ doanh nghiệp.
**Đến để:** tuyển đủ chỉ tiêu, quản lý dữ liệu đào tạo, và chứng minh sinh viên ra trường có việc.

**Menu** (mỗi phòng ban một nhóm)

| Nhóm | Mục | Huy hiệu |
| --- | --- | --- |
| Tổng quan | Bảng điều khiển · Báo cáo & kết quả | |
| Tuyển sinh | Đợt & hồ sơ tuyển sinh · Điểm chuẩn & điểm sàn · Tin tuyển sinh | |
| Đào tạo | Khoa / Viện · Ngành & chương trình · Khóa · Lớp · Sinh viên đào tạo | |
| Việc làm & doanh nghiệp | **Kết quả việc làm** · **Xác thực học vấn** · Sinh viên trên nền tảng · Tin tuyển dụng của trường · Hồ sơ ứng tuyển · Doanh nghiệp đối tác · Thực tập (Demo) · Đón doanh nghiệp tham quan* | yêu cầu xác thực chờ xử lý |
| Hồ sơ trường | Thông tin & cài đặt · Kết nối dữ liệu · Kết nối mạng xã hội* | |

Nút chính: **Đăng tin cho sinh viên**. Chân menu: Trang trường công khai.

### 5.1 Kết quả việc làm (`/school-admin/career-outcomes`)

Phễu đếm **người**, không đếm đơn: sinh viên có hồ sơ → đã ứng tuyển → được mời phỏng vấn → nhận đề nghị → trúng tuyển, kèm tỷ lệ so với bước trước. Thêm: số hồ sơ đã được trường xác nhận, số sinh viên đang tích cực tìm việc, kết quả theo khóa tốt nghiệp, doanh nghiệp tuyển nhiều sinh viên của trường (gợi ý mời hợp tác), phân bố trạng thái đơn.
API: `GET /api/v2/school/:schoolId/career-outcomes`. Trường chỉ thấy số tổng hợp, không đọc được nội dung hồ sơ gửi doanh nghiệp.

### 5.2 Xác thực học vấn (`/school-admin/education-verification`)

Ba ô đếm (Chờ xác nhận, Đã xác nhận, Không xác nhận) đồng thời là bộ lọc; tìm theo tên, email, ngành. Mỗi yêu cầu hiện ngành, bằng cấp, niên khóa, GPA khai báo. "Không xác nhận" bắt buộc có lý do, có sẵn bốn lý do hay gặp. Sinh viên nhận thông báo ngay ở cả hai kết quả.
API: `GET /api/v2/school/:schoolId/education-verifications?status=&q=` và `POST /api/v2/school/:schoolId/education-verifications/:id` với `{ decision: "verified" | "rejected", note }`.

### 5.3 Dữ liệu

Migration `0007_portal_workflows.sql` (chỉ thêm, không xóa) bổ sung vào `candidate_educations`:

| Cột | Kiểu | Ý nghĩa |
| --- | --- | --- |
| `verification_status` | text, mặc định `unverified` | `unverified`, `verified`, `rejected` |
| `verification_note` | text | lý do khi không xác nhận |
| `verified_at` | timestamptz | thời điểm quyết định |
| `verified_by` | bigint → `users.id` | cán bộ quyết định |

Cột cũ `verified_by_school` giữ nguyên và luôn đồng bộ (true khi `verified`). Khi sinh viên lưu lại hồ sơ mà không sửa dòng đã bị từ chối, dòng đó giữ trạng thái từ chối thay vì quay lại hàng chờ; sửa ngành, trường hoặc niên khóa thì dòng mới vào hàng chờ.

## 6. Quản trị nền tảng (`/super-admin`)

**Ai:** đội vận hành CareerConnect.
**Đến để:** giữ sàn sạch (duyệt tin, doanh nghiệp, đánh giá, lương), giữ chất lượng phản hồi, duy trì danh mục và nội dung.

**Menu**

| Nhóm | Mục |
| --- | --- |
| Điều hành | Trung tâm điều hành · Phân tích (Demo) |
| Kiểm duyệt | Duyệt tin, đánh giá, lương (huy hiệu hàng chờ) · Kiểm duyệt nội dung |
| Đối tác & người dùng | Doanh nghiệp · Trường học · Người dùng |
| Dữ liệu tuyển dụng | Ngành nghề & kỹ năng · Tỉnh thành · Cấu hình tuyển dụng · Thu thập tin |
| Tuyển sinh & hướng nghiệp | Dữ liệu tuyển sinh · Nội dung hướng nghiệp · Công cụ khám phá · Company Tour* · Sàn thực tập |
| Website & truyền thông | Trang & nội dung · Cài đặt website · Mẫu email · Thư viện ảnh · Social Marketing* |
| Hệ thống | Phân quyền · Nhật ký thao tác · Thanh toán · Hệ thống |

**Trung tâm điều hành** (`GET /api/admin/recruitment/overview`): bốn hàng chờ (tin chờ duyệt, doanh nghiệp chờ xác minh, đánh giá, báo cáo lương) → sáu chỉ số sàn kèm thay đổi 7 ngày → biểu đồ 14 ngày lượt ứng tuyển và tin mới → **chất lượng phản hồi**: số hồ sơ chờ quá 7 ngày chưa được mở và doanh nghiệp chậm nhất, số tin hết hạn trong 7 ngày.

## 7. Giao diện bên ngoài

Hai trang giới thiệu mới, đọc trước khi đăng ký:

| Trang | Nội dung | Lối vào |
| --- | --- | --- |
| `/nha-tuyen-dung` | 4 bước bắt đầu, 6 tính năng, cam kết chất lượng tin, câu hỏi thường gặp, số liệu thật | nút "Nhà tuyển dụng" trên đầu trang, khối Nhà tuyển dụng ở trang chủ, chân trang |
| `/nha-truong` | 4 bước kết nối trường, góc làm việc của từng phòng ban, nguyên tắc dữ liệu, câu hỏi thường gặp | khối Nhà trường ở trang chủ, chân trang |

Số liệu trên hai trang ẩn khi bằng 0 để không quảng bá con số rỗng.

## 8. Còn mở (theo thứ tự nên làm)

| Việc | Vai trò | Ghi chú |
| --- | --- | --- |
| Thực tập ba bên: trường duyệt nơi thực tập, nhật ký tuần, đánh giá của doanh nghiệp | sinh viên, trường, NTD | GAP-02. Dùng `job_postings` loại `internship`, hướng `graduation_project` |
| Trường tự đăng ký và được duyệt như doanh nghiệp | trường, quản trị | GAP-11. Trang `/nha-truong` hiện hướng dẫn liên hệ email |
| Hàng chờ xác minh doanh nghiệp trong API v2 | quản trị | Hiện đếm được ở Trung tâm điều hành, thao tác vẫn ở màn hình Doanh nghiệp cũ |
| Nhắn tin hai chiều trong đơn ứng tuyển | ứng viên, NTD | GAP-14 |
| Gửi email/Zalo cho các thông báo đã có | mọi vai trò | GAP-04 |
| Nút báo cáo tin đáng ngờ đổ về hàng chờ kiểm duyệt | ứng viên, quản trị | GAP-09 |
