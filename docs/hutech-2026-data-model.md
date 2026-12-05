# HUTECH 2026 — thiết kế dữ liệu trường, tuyển sinh và sinh viên

**Nguồn thiết kế:** `attached_assets/HUTECH_2026_Database_Template_TuyenSinh_SinhVien_1790156277614.xlsx` (20 sheet: README, 18 bảng nghiệp vụ, RELATIONSHIP, DATA_QUALITY). Đây là **bản thiết kế**, không phải lệnh tạo bảng hay việc nhập dữ liệu thật. Hồ sơ cá nhân và học tập trong file là **DEMO**. Dữ liệu 2026 cần xác nhận với HUTECH trước khi dùng trong quy trình tuyển sinh chính thức.

## 1. Ranh giới dữ liệu

| Nhóm | Sheet | Quy tắc |
| --- | --- | --- |
| Danh mục trường | 01–03 | 1 trường có nhiều đơn vị, 1 đơn vị có thể phụ trách nhiều chương trình; `MaDonVi_ThamKhao` chưa phải quan hệ quản lý được xác nhận. Template có 30 đơn vị và 64 chương trình. |
| Tuyển sinh | 04–06 | Đợt tuyển sinh, phương thức và cấu hình `(đợt, chương trình, phương thức)`. `ChiTieu`, `DiemChuan` trống là **NULL**, không phải 0. Điểm sàn theo từng phương thức và thang điểm riêng. |
| Hồ sơ cá nhân | 07–10, 12–18 | Thí sinh, nguyện vọng, kết quả, nhập học, sinh viên, lớp, đăng ký học phần, điểm, lịch sử trạng thái và học phí trong file là DEMO. Không nhập vào dữ liệu thực, không công khai, không dùng để gửi liên hệ. |
| Liên kết | 11, 19–20 | Khóa tuyển sinh liên kết đợt; sheet quan hệ và chất lượng dữ liệu là tài liệu thiết kế, không phải bản ghi nghiệp vụ. |

**Đối chiếu với CareerConnect:** `schools`, `faculties`, `students`, `admission_seasons` đã tồn tại. Khi triển khai, **mở rộng/ánh xạ chúng**, không tạo bảng trường và sinh viên trùng song song. Trường HUTECH hiện có `schools.id = 14`, mã tuyển sinh trong hệ thống là `DKC`; `HUTECH` trong template là bí danh của cùng trường, không được thay `DKC` một cách ngầm định. `admission_seasons` hiện chứa mùa mô phỏng; không cập nhật bản đó thành mùa thực bằng dữ liệu demo. Bảng `students` đang liên kết với trường và khoa, nhưng chưa có liên kết nhập học/khóa/lớp/học phần; cần migration có kiểm soát và dữ liệu thực được trường cấp.

## 2. ERD logic (không phải schema đang chạy)

```mermaid
erDiagram
  TRUONG ||--o{ DON_VI : co
  TRUONG ||--o{ CHUONG_TRINH : cong_bo
  DON_VI |o--o{ CHUONG_TRINH : phu_trach_tham_khao
  TRUONG ||--o{ DOT_TUYEN_SINH : mo
  DOT_TUYEN_SINH ||--o{ CHI_TIEU : cau_hinh
  CHUONG_TRINH ||--o{ CHI_TIEU : theo_nganh
  PHUONG_THUC ||--o{ CHI_TIEU : theo_phuong_thuc
  DOT_TUYEN_SINH ||--o{ NGUYEN_VONG : nhan
  THI_SINH ||--o{ NGUYEN_VONG : dang_ky
  CHUONG_TRINH ||--o{ NGUYEN_VONG : chon
  PHUONG_THUC ||--o{ NGUYEN_VONG : su_dung
  NGUYEN_VONG ||--o{ KET_QUA : qua_dot_xet
  KET_QUA ||--o| NHAP_HOC : trung_tuyen
  THI_SINH ||--o| SINH_VIEN : chuyen_doi
  NHAP_HOC ||--o| SINH_VIEN : tao_ho_so
  DOT_TUYEN_SINH ||--o| KHOA_TUYEN_SINH : hinh_thanh
  KHOA_TUYEN_SINH ||--o{ LOP : co
  CHUONG_TRINH ||--o{ LOP : dao_tao
  DON_VI ||--o{ LOP : quan_ly
  LOP ||--o{ SINH_VIEN : gom
  SINH_VIEN ||--o{ DANG_KY_HP : dang_ky
  HOC_PHAN ||--o{ DANG_KY_HP : duoc_dang_ky
  DANG_KY_HP ||--o| DIEM : co_ket_qua
  SINH_VIEN ||--o{ LICH_SU_TRANG_THAI : thay_doi
  SINH_VIEN ||--o{ HOC_PHI : phai_thu
```

### Khóa và quan hệ đề xuất

| Bảng (sheet) | PK | FK / ràng buộc quan trọng |
| --- | --- | --- |
| TRUONG (01) | `id` nội bộ | `MaTruong` là mã nguồn/bí danh có phạm vi nguồn, không thay khóa `schools.id`. |
| DON_VI (02) | `id` | `school_id → schools.id`; `UNIQUE(school_id, MaDonVi)`. Ánh xạ `faculties` hiện có khi phù hợp. |
| CHUONG_TRINH (03) | `id` | `school_id → schools.id`; `unit_id → DON_VI.id` **nullable** cho mapping chưa xác nhận; `UNIQUE(school_id, NamTuyenSinh, MaCT)`; `MaXetTuyen` riêng với `MaCT`. |
| DOT_TUYEN_SINH (04) | `id` | `school_id → schools.id`; `UNIQUE(school_id, MaDot)`; tách dữ liệu thực khỏi mùa mô phỏng trong `admission_seasons`. |
| PHUONG_THUC (05) | `id` | `UNIQUE(school_id, MaPT)` nếu dùng mã phương thức theo trường; không suy diễn mã từ tên giữa hai file. |
| CHI_TIEU (06) | `id` | FK tới `DOT_TUYEN_SINH`, `CHUONG_TRINH`, `PHUONG_THUC`; `UNIQUE(admission_round_id, program_id, method_id)`; quota/floor/cutoff nullable, số không âm. |
| THI_SINH (07) | `id` | `school_id`, `MaThiSinh` unique trong trường; ngày sinh kiểu `date`, email/điện thoại là PII. Một thí sinh có thể có nhiều nguyện vọng. |
| NGUYEN_VONG (08) | `id` | FK tới thí sinh, đợt, chương trình, phương thức; `UNIQUE(admission_round_id, applicant_id, ThuTuNV)`; cấu hình chỉ tiêu tương ứng phải tồn tại. |
| KET_QUA (09) | `id` | `wish_id → NGUYEN_VONG.id`; `UNIQUE(wish_id, assessment_round)` nếu một nguyện vọng được xét nhiều lần. Không dùng `MaThiSinh` lặp để suy ra chủ sở hữu. |
| NHAP_HOC (10) | `id` | `result_id → KET_QUA.id UNIQUE`; chỉ kết quả hợp lệ mới xác nhận nhập học; không cần lưu `MaSinhVien` vòng ngược. |
| KHOA_TUYEN_SINH (11) | `id` | `admission_round_id → DOT_TUYEN_SINH.id`; `UNIQUE(school_id, MaKhoa)`; năm là số nguyên. |
| LOP (12) | `id` | FK tới khóa, chương trình, đơn vị; `UNIQUE(school_id, MaLop)`; mọi FK phải thuộc cùng trường. |
| SINH_VIEN (13) | `students.id` hiện có | Liên kết `enrollment_id → NHAP_HOC.id UNIQUE` (nullable cho hồ sơ cũ); `class_id → LOP.id`, `cohort_id → KHOA_TUYEN_SINH.id`. Giữ mã sinh viên hiện hành, không tạo sinh viên mới từ demo. |
| HOC_PHAN (14) | `id` | `UNIQUE(school_id, MaHocPhan)`; tín chỉ số nguyên không âm. |
| DANG_KY_HP (15) | `id` | FK tới sinh viên, học phần; `UNIQUE(student_id, course_id, academic_year, term)` (điều chỉnh nếu cho phép học lại trong cùng kỳ). |
| DIEM (16) | `id` | `course_registration_id → DANG_KY_HP.id UNIQUE`; điểm số dạng `numeric`, điểm chữ theo quy định trường. |
| LICH_SU_TRANG_THAI (17) | `id` | `student_id → students.id`, khoảng `TuNgay..DenNgay` không đảo; kiểm tra không chồng lấn nếu nghiệp vụ yêu cầu. |
| HOC_PHI (18) | `id` | `student_id → students.id`; `UNIQUE(student_id, academic_year, term, fee_type)` nếu nhiều khoản trong kỳ; `ConLai` tính từ phải thu − đã thu, không tin dữ liệu gửi từ client. |

## 3. Quy trình và quyền truy cập

1. Công bố danh mục trường/đơn vị/chương trình và điểm sàn **chỉ sau khi xác minh nguồn**; giới hạn dữ liệu công khai vào thông tin tuyển sinh. `ChiTieu` tổng 10.230 của file trước không được phân bổ tùy ý xuống 64 chương trình.
2. Thí sinh tạo nhiều nguyện vọng trong một đợt; kết quả xét tuyển gắn với từng nguyện vọng. Không gộp thí sinh và sinh viên.
3. Chỉ kết quả trúng tuyển được phép xác nhận nhập học; nhập học thành công mới liên kết/tạo hồ sơ sinh viên, tránh tạo trùng khi gửi lại yêu cầu.
4. Lớp thuộc khóa và chương trình; đăng ký học phần thuộc sinh viên; điểm thuộc lượt đăng ký; học phí và lịch sử trạng thái thuộc sinh viên.
5. Mọi truy vấn ghi/đọc nhạy cảm cần tenant-scoping theo `school_id` từ phiên xác thực phía server, không nhận `schoolId` tự khai từ client làm căn cứ phân quyền. Sinh viên chỉ xem dữ liệu của chính mình; nhân viên trường cần phân quyền theo vai trò; không mở endpoint công khai cho các sheet 07–18.

## 4. Kiểm tra nhập liệu và nguồn

- Kiểm tra mã tham chiếu trong từng sheet, khóa trùng, bản ghi mồ côi, cùng trường trên tất cả FK, định dạng ngày tháng và `NULL` có chủ ý. Các FK được khảo sát trong template đều tham chiếu đến mã hiện có, nhưng điều đó **không xác minh** dữ liệu demo.
- Điểm sàn THPT, học bạ, ĐGNL và V-SAT là **bốn thang điểm khác nhau**; không so sánh trực tiếp hoặc cộng gộp. Mã PT03/PT04 của hai file không đồng nhất thứ tự: đối chiếu bằng **tên phương thức/ngữ cảnh nguồn**, không sao chép mã một cách mù quáng.
- Template mới có 64 chương trình; file trước chỉ liệt kê 57. Bảy chương trình bổ sung chưa có thời lượng, tín chỉ, văn bằng hay tổ hợp xét tuyển trong hai nguồn, nên giữ trống các trường đó.
- Trường nguồn phải có `source_url`, `source_date`, `verified_at`, `verification_level` cho thông tin tuyển sinh khi chuyển sang vận hành. Nếu không có bằng chứng chính thức thì hiển thị “Chưa xác minh”; nếu nguồn chính thức chưa công bố, hiển thị “Chưa công bố”.
- Dùng khu vực nhập thử riêng cho các sheet DEMO; không di chuyển chúng vào bảng thật, không xuất bản hồ sơ cá nhân, không gửi email/SMS dựa trên dữ liệu demo.