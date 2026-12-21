# Giao diện v3: trang chủ mới và bộ khung chung cho trang công khai

Tài liệu này ghi lại các quy ước giao diện để mọi trang công khai trông và vận hành giống nhau. Khi làm trang mới, dùng lại các thành phần dưới đây thay vì tự viết phần đầu trang hay chọn màu riêng.

## 1. Nguyên tắc

- **Một hành trình, nhiều lối vào.** CareerConnect phục vụ năm nhóm: học sinh và phụ huynh, sinh viên, người đi làm, nhà tuyển dụng, nhà trường. Trang chủ cho mỗi nhóm một lối vào riêng nhưng dùng chung dữ liệu trường, doanh nghiệp, việc làm.
- **Không bịa số liệu.** Mọi con số trên giao diện lấy từ API (`/api/dashboard/stats`, `/api/v2/job-postings`). Mục "Chia sẻ từ cộng đồng" chỉ hiện khi có chia sẻ đã duyệt. Dữ liệu mẫu giữ nhãn `[Mẫu]`.
- **Mọi liên kết trỏ tới trang đã có.** Nội dung tĩnh của trang chủ nằm trong `src/pages/home-content.ts`.

## 2. Màu và kiểu chữ

| Vai trò | Giá trị |
| --- | --- |
| Màu thương hiệu (nút chính, liên kết), theo VietnamWorks | `#005aff`, khi rê chuột `#0047d1`, đậm `#003699` |
| Chữ thương hiệu trên nền trắng | `#005aff` (nền nhạt `#f0f4fd`) |
| Nền tối (phần đầu trang, chân trang, khối nổi bật) | `#0b1220` |
| Chữ tiêu đề | `#141d2f` |
| Chữ phụ | `#667085` |
| Viền thẻ | `#e6e8ed` / `#e8ebf0` |
| Tiêu đề | phông `font-display` (Outfit), đậm, `tracking` âm |

Bo góc: thẻ `rounded-2xl`, nút trong phần đầu trang `rounded-xl`, nút kêu gọi hành động `rounded-full`.

## 3. Phần đầu trang chung: `PageHero`

`src/components/public/PageHero.tsx` là phần đầu trang duy nhất cho trang công khai: nền tối có ánh màu thương hiệu, đường dẫn (breadcrumb), dòng nhãn nhỏ, tiêu đề, mô tả và một vùng con cho ô tìm kiếm, tab hoặc nút.

```tsx
<PageHero
  containerClassName="mx-auto max-w-6xl px-4"   // khớp với phần thân trang bên dưới
  crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Việc làm" }]}
  eyebrow="Nhãn nhỏ (tuỳ chọn)"
  title="Tìm việc làm"
  description="Mô tả ngắn"
  aside={<DemoTag />}                            // tuỳ chọn, nằm bên phải
>
  <form className="flex gap-2">
    <input className={heroField} />
    <button className={heroButton}>Tìm kiếm</button>
  </form>
</PageHero>
```

Ô nhập và nút trong phần đầu trang dùng `heroField` và `heroButton` để cao 48px, cùng màu, cùng viền.

Đang dùng ở: việc làm, thực tập, tra cứu lương, công cụ (mọi trang con), blog (trang chủ blog và chuyên mục), tìm kiếm, trường học, ngày hội việc làm, các trang tuyển sinh (cả chế độ minh họa), hướng nghiệp, so sánh và bản đồ. Trang danh bạ doanh nghiệp giữ bố cục ô tìm kiếm nổi nhưng dùng cùng nền và màu.

## 4. Trang chủ

Thứ tự các khối, từ trên xuống:

1. **Hero**: tiêu đề sửa được trong quản trị website, ô tìm việc theo từ khóa và tỉnh thành (34 tỉnh mới, gửi `tinh=<id>` sang `/viec-lam`), từ khóa tìm nhiều, bốn lối vào nhanh và bốn số liệu thật.
2. **Bạn đang ở giai đoạn nào?**: năm thẻ theo nhóm người dùng, mỗi thẻ ba liên kết và một nút chính.
3. **Việc làm nổi bật**: tab Mới nhất, Lương cao, Thực tập, Cho người mới, Từ xa / Hybrid, lấy từ API tuyển dụng v2, có mức lương, địa điểm, nhãn Nổi bật.
4. **Ngành nghề nổi bật**: 12 ngành kèm số tin đang mở, ngành có tin xếp trước; dải liên kết việc làm theo tỉnh thành.
5. **Hành trình 5 chặng**: hiểu bản thân, chọn ngành chọn trường, thực tập, việc đầu tiên, phát triển. Đây là điểm khác biệt so với trang chỉ đăng tuyển.
6. **Công cụ miễn phí**: Gross – Net, tra cứu lương, BHXH một lần, la bàn hướng nghiệp, MBTI, Holland.
7. **Tuyển sinh**: điểm chuẩn, điểm sàn, so sánh, phương thức, tổ hợp, học bổng.
8. **Company Tour**: chỉ hiện khi bật cờ tính năng.
9. **Doanh nghiệp đang tuyển dụng**.
10. **Cẩm nang nghề nghiệp**: ba bài mới nhất từ blog.
11. **Chia sẻ từ cộng đồng**: chỉ hiện khi có chia sẻ đã duyệt.
12. **Hai khối mời hợp tác**: nhà tuyển dụng và nhà trường.

Trên điện thoại, các khối thẻ theo nhóm, hành trình và công cụ chuyển thành hàng cuộn ngang; việc làm nổi bật hiện 5 tin, doanh nghiệp hiện 6.

## 5. Chân trang

Năm cột: giới thiệu và liên hệ, Người tìm việc, Học sinh & sinh viên, Nhà tuyển dụng & nhà trường, Công cụ & cẩm nang. Trên điện thoại hiển thị hai cột.

## Cập nhật v3.1

- **Hero trang chủ**: giữ bố cục cũ (căn giữa, ô tìm kiếm trắng có từ khoá + tỉnh/thành, chip "Phổ biến", 4 số liệu thật từ `/api/dashboard/stats`, sóng ở đáy). Các phần bên dưới theo giao diện mới.
- **Menu**: mỗi menu xổ xuống có cùng thứ tự: cột chính (mục có mô tả) → cột lọc nhanh (ngành nghề, địa điểm, chuyên mục…) → ô gợi ý bên phải. Danh sách ngành/tỉnh lấy từ `useMeta()`, bài blog mới lấy từ dữ liệu blog.
- **Màn hình chi tiết** (`artifacts/jobconnect/src/components/public/Detail.tsx`): tin tuyển dụng/thực tập, trường học, doanh nghiệp, bài blog dùng chung một trình tự đọc: đầu trang tối (breadcrumb → logo + tên → chip thông tin chính → nút hành động) → các mục nội dung bên trái → cột tóm tắt dính bên phải (trên điện thoại xuống cuối) → thanh hành động cố định ở đáy trên điện thoại cho tin tuyển dụng.
