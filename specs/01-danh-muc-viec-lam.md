# CAT: Danh mục việc làm công khai

Người dùng: khách chưa đăng nhập, sinh viên, ứng viên.
Màn hình: `/viec-lam`, `/thuc-tap`, `/viec-lam/:slug`, `/thuc-tap/:slug`, `/doanh-nghiep`, `/doanh-nghiep/:id`, `/luong`.
API: `GET /api/v2/job-postings`, `/job-postings/suggest`, `/job-postings/:ref`, `/companies`, `/companies/facets`, `/companies/:id/profile`, `/companies/:id/reviews`, `/salaries`, `/meta`, `/skills`.

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| CAT-01 | Tìm việc theo từ khóa, có dấu hoặc không dấu | "ke toan" và "Kế toán" cho cùng kết quả; "node.js" tìm được tin có "Node.js" | Đạt | T1 |
| CAT-02 | Lọc theo tỉnh, ngành, cấp bậc, hình thức, lương tối thiểu, kinh nghiệm, thời gian đăng | Mỗi bộ lọc thu hẹp kết quả và nằm trên URL để chia sẻ được | Đạt | T1, B1 |
| CAT-03 | Chỉ tin đã duyệt, còn hạn, chưa xóa mới hiển thị | Tin nháp, chờ duyệt, bị từ chối, đã đóng trả 404 ở trang chi tiết; tin hết hạn theo CAT-13 | Đạt | T1 |
| CAT-04 | Phân trang có giới hạn độ sâu | Quá 2.000 kết quả đầu thì trả danh sách rỗng kèm cờ `tooDeep` | Đạt | `job-search.ts`, T1 |
| CAT-05 | Gợi ý từ khóa khi gõ | Từ 2 ký tự trở lên trả tiêu đề và công ty gợi ý | Một phần | Có mã, đo tải 8 ms; chưa có kiểm thử tự động |
| CAT-06 | Trang chi tiết có đủ lương, địa điểm, hạn nộp, mô tả, yêu cầu, quyền lợi, tin tương tự | Hiển thị đúng dữ liệu đã lưu; có dữ liệu có cấu trúc JobPosting cho công cụ tìm kiếm | Đạt | B1 |
| CAT-07 | Liên kết cũ dạng số vẫn mở được | `/viec-lam/123` chuyển tới tin tương ứng | Đạt | `JobPostingPage.tsx`, đã chạy thử |
| CAT-08 | Một danh mục tin duy nhất | Tin đăng qua cổng doanh nghiệp xuất hiện ở trang chủ và tìm kiếm chung; tin từ công cụ thu thập và form quản trị xuất hiện ở `/viec-lam` | Đạt | T1 (đồng bộ hai chiều, migration 0006) |
| CAT-09 | Trang công ty công khai | Có giới thiệu, việc đang tuyển, đánh giá đã duyệt, số người theo dõi; không lộ mã số thuế và thông tin liên hệ | Đạt | T1, B1 |
| CAT-10 | Tỷ lệ phản hồi của doanh nghiệp chỉ hiện khi đủ mẫu | Dưới 5 hồ sơ trong 90 ngày thì ghi "Chưa đủ dữ liệu" | Đạt | T1, B1 |
| CAT-11 | Tra cứu lương chỉ hiện số tổng hợp | Mỗi cấp bậc cần từ 3 chia sẻ đã duyệt; không xem được chia sẻ riêng lẻ | Đạt | T1, B1 |
| CAT-12 | Cảnh báo an toàn trên mọi tin | Trang chi tiết có dòng cảnh báo không đặt cọc, không nộp phí | Đạt | Cảnh báo và nút "Báo cáo tin" trên trang chi tiết; quản trị giữ hoặc gỡ tin. T1 `role-workflows` (30/12/2026) |
| CAT-13 | Tin hết hạn không còn trong danh sách, mở lại thì hiện mờ | Quá hạn nộp là rời ngay tìm kiếm, trang chủ và các số đếm; liên kết trực tiếp và mục Đã lưu vẫn mở được, hiện mờ kèm nhãn "Đã hết hạn", không nhận hồ sơ, không cho công cụ tìm kiếm lập chỉ mục | Đạt | T1, B1 |
| CAT-14 | Danh bạ doanh nghiệp dùng chung danh mục với tin tuyển dụng | Lọc theo đủ 29 nhóm ngành nghề, các chuyên môn và mọi tỉnh thành; doanh nghiệp khớp khi ngành (tỉnh) trong hồ sơ hoặc của tin còn hạn đúng lựa chọn; số đếm bằng số kết quả; từ khóa không dấu tìm theo tên, lĩnh vực, vị trí đang tuyển; hồ sơ bị từ chối không hiện | Đạt | T1, B1 (khóa ngoại và trigger ở migration 0026) |
