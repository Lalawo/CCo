# ANA: Thống kê tuyển dụng và thống kê trường

Màn hình: `/super-admin/analytics` (toàn hệ thống, từng doanh nghiệp, từng trường), `/employer/analytics` (doanh nghiệp, từng tin), `/school-admin/analytics` (trường, tin của trường). API: `/api/admin/analytics/*`, `/api/company/analytics/*`, `/api/school/analytics/*`. Dữ liệu: migration 0032, 0033. Công thức: `artifacts/api-server/src/recruitment/analytics-kpi.ts`.

## Nguyên tắc tính

- Ba cấp dùng chung một hàm đếm (`countMetrics`), nên tổng các tin bằng số của doanh nghiệp, tổng các doanh nghiệp và trường bằng số toàn hệ thống. Chỉ tiêu đếm người (người xem, người ứng tuyển) không cộng được qua nhiều tin.
- Mẫu số bằng 0 thì trả `null` và hiện "Chưa có dữ liệu", không ghi 0%.
- "Phát sinh trong kỳ" và "tình trạng hiện tại" luôn nằm ở hai khối riêng. Ngày và tháng theo giờ Việt Nam. Kỳ trước có cùng số ngày, liền trước kỳ đang xem.
- Phễu có hai cách đọc: việc xảy ra trong kỳ, hoặc số phận của các hồ sơ nộp trong kỳ.
- Hồ sơ giữ mốc thời gian của mọi bước đã qua. Bị loại sau phỏng vấn vẫn được tính là đã phỏng vấn. "Được tuyển" và "đã đi làm" là hai mốc riêng.
- Lượt xem chỉ ghi từ ngày triển khai. Kỳ có phần trước ngày đó phải hiện ghi chú.

## Phần A: ghi nhận và API chung

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| ANA-01 | Ghi nhận hiển thị, xem, click, bấm ứng tuyển, chia sẻ, lưu tin | Bỏ bot, tin mẫu, thành viên của đơn vị đăng tin, sự kiện gửi lặp; không lưu địa chỉ IP | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-02 | Nguồn ứng viên | Lấy từ link rồi đến trang giới thiệu; hồ sơ cũ ghi "chưa xác định" | Đạt | T1; `test:visit-source` |
| ANA-03 | 18 trạng thái hồ sơ thống nhất và lịch sử đầy đủ | Trạng thái chi tiết và bước lớn luôn khớp; mỗi lần đổi lưu người đổi và ngày thực tế | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-04 | Ứng viên trả lời offer | Chỉ chủ hồ sơ trả lời, chỉ khi offer đang chờ | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-05 | Tách dữ liệu | Đơn vị lấy từ tài khoản đăng nhập, `company_id` hoặc `school_id` gửi lên phải là đơn vị người đó thuộc về, nếu không thì 403 | Đạt | T1, T2 |

## Phần B: hệ thống, doanh nghiệp, tin

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| ANA-06 | Tổng quan doanh nghiệp và từng tin | Đủ chỉ tiêu, so với kỳ trước, lọc theo ngày, tin, phòng ban, nguồn | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-07 | Phễu 10 bước và 12 tỷ lệ | Mỗi bước có phần trăm so với người xem và mức rơi so với bước trước | Đạt | T1 |
| ANA-08 | Hiệu quả và chi phí | Thời gian tuyển, thời gian lấp đầy, đáp ứng nhu cầu; chi phí do doanh nghiệp tự nhập | Đạt | T1 |
| ANA-09 | Đối soát | Từng con số mở ra được danh sách sự kiện tạo nên nó; người xem được ẩn danh | Đạt | T1 |
| ANA-10 | Thống kê toàn hệ thống | Doanh nghiệp, trường, tin, ứng viên, hồ sơ; mở được từng đơn vị | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-20 | Bộ lọc toàn hệ thống | Theo loại đơn vị, ngành và tỉnh thành của đơn vị, loại tin, nguồn; các nhóm cộng lại bằng tổng | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-21 | Biểu đồ ở mọi tab | Theo ngày hoặc tháng, xếp hạng đơn vị và tin, theo ngành, tỉnh thành, nguồn, tỷ lệ qua 6 tháng; đổi được chỉ tiêu | Đạt | Trình duyệt với phiên giả lập |
| ANA-22 | Báo cáo trao đổi với một doanh nghiệp hoặc trường | Tìm nhanh theo tên; một trang gồm kết quả chính, phễu, so sánh với mặt bằng; in hoặc lưu PDF bằng trình duyệt | Đạt | T1; tệp PDF tạo trên trình duyệt |
| ANA-23 | Mặt bằng chung không lộ số của một đơn vị | Cần ít nhất 3 đơn vị khác có số liệu, nếu không thì không hiện; ưu tiên cùng ngành; chỉ quản trị nền tảng xem | Đạt | T1 |
| ANA-24 | Bảng điều khiển theo vai trò của doanh nghiệp | Mở tab Thống kê thấy ngay góc nhìn hợp với vai trò trong công ty: Lãnh đạo (kết quả, offer, thời gian, chi phí, phòng ban, nguồn), Nhân viên tuyển dụng (hồ sơ tồn, thời gian từng bước, tin cần chú ý, chất lượng nguồn), Trưởng bộ phận (từng vị trí, kết quả phỏng vấn, cấp bậc). Đổi góc nhìn không đổi quyền xem | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-25 | Bảng điều khiển theo vai trò của nền tảng | Ban giám đốc, Kinh doanh (doanh nghiệp nên liên hệ trước, mỗi nơi thuộc đúng một nhóm), Vận hành (tin chờ duyệt, doanh nghiệp để hồ sơ quá 3 ngày) | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-26 | Kiểu biểu đồ | Đường, cột nhóm, thanh nhóm, tròn, cột kèm đường tỷ lệ (hai khung chung trục tháng, không dùng hai thang đo), phễu, thời gian chờ; biểu đồ nào cũng xem được dạng bảng số | Đạt | Trình duyệt với phiên giả lập |
| ANA-27 | Kết quả ứng tuyển của ứng viên | Từ 3 đơn trở lên, trang Việc đã ứng tuyển có biểu đồ trạng thái và mức phản hồi, chỉ từ đơn của chính người đó | Đạt | Trình duyệt với phiên giả lập |
| ANA-28 | Giữ chân 12 tháng, thăng tiến, mức hài lòng của quản lý | | Chưa có | C-Co chưa ghi nhận các dữ liệu này; chỉ số gần nhất là hoàn thành thử việc |
| ANA-11 | Xuất Excel | Tệp có cùng số với màn hình | Đạt | Tải và đọc lại tệp trên trình duyệt |
| ANA-12 | Doanh thu, gói trả phí, hiệu quả tin VIP | Số lấy từ đơn hàng thật | Chưa có | Chưa có dữ liệu đơn hàng, API trả `null`. GAP-29 |
| ANA-13 | Dự báo nhu cầu tuyển | | Chưa có | GAP-29 |

## Phần C: đặc thù của trường

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| ANA-14 | Phễu thực tập | Đăng ký, đủ điều kiện, có nơi, ba bên xác nhận, được đánh giá, hoàn thành; chia theo đợt, ngành, cách tìm nơi, doanh nghiệp | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-15 | Việc làm sinh viên | Đếm mỗi sinh viên một lần; chia theo ngành, năm tốt nghiệp, doanh nghiệp; ghi rõ chỉ gồm việc làm trên C-Co | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-16 | Phễu tuyển sinh | Câu hỏi, liên hệ, nộp hồ sơ, trúng tuyển, nhập học; thời gian trả lời; đạt chỉ tiêu theo đợt | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-17 | Tin của trường | Cùng cách tính với tin của doanh nghiệp | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-18 | Sự kiện của trường | Số đăng ký và mức lấp đầy; người đến dự là `null` vì chưa có điểm danh | Đạt | T1 |
| ANA-19 | Cán bộ tuyển sinh | Chỉ xem được phần Tuyển sinh | Đạt | T1 |
| ANA-29 | Bảng điều khiển theo vai trò của trường | Ban giám hiệu, Thực tập và quan hệ doanh nghiệp, Tuyển sinh; cán bộ tuyển sinh chỉ có góc nhìn Tuyển sinh | Đạt | T1; trình duyệt với phiên giả lập |
