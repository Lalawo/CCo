# ANA: Thống kê tuyển dụng và thống kê trường

Màn hình: `/super-admin/analytics` (toàn hệ thống, từng doanh nghiệp, từng trường), `/employer/analytics` (doanh nghiệp, từng tin), `/school-admin/analytics` (trường, tin của trường). API: `/api/admin/analytics/*`, `/api/company/analytics/*`, `/api/school/analytics/*`. Dữ liệu: migration 0032 đến 0035. Công thức: `artifacts/api-server/src/recruitment/analytics-kpi.ts`.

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

## Phần E: năm chiều và hiệu quả tuyển dụng

Năm chiều là hệ thống, doanh nghiệp, ngành, vị trí, địa điểm. Hiệu quả tuyển dụng là lớp chỉ số chạy xuyên qua các chiều, không phải chiều thứ sáu.

- Kho phân tích: view `recruitment_job_dimensions` (migration 0034) quyết định ngành, vị trí, địa điểm của từng tin, một dòng mỗi tin. Các bảng sự kiện, mốc hồ sơ và `analytics_daily` ở mức từng tin mỗi ngày, mịn hơn bảng tổng hợp theo ngành, vị trí, địa điểm, nên không lưu thêm bảng tổng hợp thứ hai phải giữ cho khớp. Mọi chiều đều đếm bằng `countMetrics`.
- Tin thiếu ngành lấy ngành của doanh nghiệp; thiếu vị trí lấy vị trí mặc định của ngành; còn thiếu nữa thì vào nhóm "Chưa phân loại". Mỗi báo cáo ghi rõ bao nhiêu tin có đủ thông tin.
- Nhu cầu là số lượng cần tuyển ghi trên tin. Tăng trưởng nhu cầu so số cần tuyển của tin mới đăng trong kỳ với kỳ trước; kỳ trước bằng 0 thì không có phần trăm.
- Lương của một tin là điểm giữa khoảng lương ghi trên tin, đồng mỗi tháng. Tin thỏa thuận không tính. Xếp hạng lương cần ít nhất 3 tin.
- Cảnh báo chỉ xét nhóm đủ lớn, ngưỡng nằm ở `SIGNAL_RULES`.

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| ANA-30 | Báo cáo theo ngành, nhóm vị trí, vị trí, cấp bậc, tỉnh thành, vùng, doanh nghiệp | Tổng số tin, chỗ cần tuyển, hồ sơ, người được tuyển của các nhóm bằng tổng; người được đếm một lần trong mỗi nhóm; có lương, thời gian tuyển, tăng trưởng, xu hướng 12 tháng | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-31 | Lọc kết hợp và phân tích hai chiều | Lọc ngành, vị trí, cấp bậc, địa điểm, doanh nghiệp, thời gian cùng lúc; ô của bảng chéo bằng số khi lọc | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-32 | So sánh hai nhóm | Cùng kỳ, cùng bộ lọc | Đạt | Trình duyệt với phiên giả lập |
| ANA-33 | Điểm cần chú ý | Nhiều người xem ít ứng tuyển, nhiều hồ sơ ít tuyển, tuyển lâu, thiếu ứng viên, nhu cầu tăng nhanh hơn ứng viên | Đạt | T1 cho thiếu ứng viên và nhu cầu tăng nhanh |
| ANA-34 | Hiệu quả tuyển dụng | Tỷ lệ giữa hai bước liền nhau, thời gian từ lúc nộp hồ sơ, offer chờ trả lời, đang thử việc, vắng phỏng vấn | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-35 | Doanh nghiệp ngừng tuyển 30, 60, 90 ngày; nhu cầu tăng giảm | Mỗi doanh nghiệp ở đúng một nhóm | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-36 | Doanh nghiệp xem tin của mình theo chiều | Không thấy số của doanh nghiệp khác cùng ngành, vị trí hoặc địa điểm | Đạt | T1 |
| ANA-37 | Quản lý tuyển dụng xem thống kê theo phòng ban được phân quyền | Chủ sở hữu hoặc quản trị viên chọn phòng ban ở trang Nhóm; máy chủ giới hạn mọi báo cáo và ẩn chi phí chung. Chưa áp dụng cho trang Hồ sơ ứng tuyển, xem GAP-30 | Một phần | T1; trình duyệt với phiên giả lập |
| ANA-38 | Báo cáo và xuất tệp | Excel, CSV theo từng bảng; báo cáo tổng hợp in hoặc lưu PDF | Đạt | Tải tệp và tạo PDF trên trình duyệt |
| ANA-39 | Bản đồ địa lý, phường xã và lịch sử đổi địa giới; tin tuyển nhiều vị trí | | Chưa có | GAP-30. Hiện có ô mật độ theo vùng và tỉnh, danh mục tỉnh lưu trong cơ sở dữ liệu |

## Phần F: tăng trưởng, thương hiệu, mục tiêu và vận hành

Danh mục KPI, công thức và ngưỡng nằm ở `artifacts/api-server/src/recruitment/kpi-definitions.ts`; người dùng đọc được công thức ngay trong tab Mục tiêu.

- Kết nối thành công là chỉ số chính: người được tuyển vào tin việc làm cộng sinh viên có nơi thực tập được ba bên xác nhận, mỗi người đếm một lần.
- Hoạt động của người dùng, lượt xem trang doanh nghiệp, trang trường và uptime chỉ có từ ngày triển khai migration 0035. Trước ngày đó hiện "Chưa có dữ liệu", không ghi 0.
- Tỷ lệ theo hạn (phản hồi 3 ngày, 7 ngày, kết quả 30 ngày) chỉ tính hồ sơ đã qua đủ số ngày. Tỷ lệ quay lại chỉ tính người đã qua đủ khoảng ngày đó.
- Mẫu dưới 20 ghi "mẫu còn nhỏ". Điểm đánh giá cần ít nhất 3 đánh giá đã duyệt.
- Mục tiêu dạng số lượng so với phần thời gian đã qua của kỳ; dạng tỷ lệ và thời gian so thẳng với mục tiêu.

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| ANA-40 | Kết nối thành công theo kỳ và 12 tháng | Người vừa được tuyển vừa có nơi thực tập chỉ đếm một lần trong tổng | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-41 | Người dùng: tổng, mới, hoạt động ngày, 7 ngày, 30 ngày, độ gắn bó, hồ sơ hoàn thiện, đang tích cực tìm việc | Không tính quản trị nền tảng và tài khoản đã xóa; độ gắn bó cần đủ 30 ngày ghi nhận | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-42 | Tỷ lệ quay lại theo tháng đăng ký | Chỉ tính người đăng ký từ ngày bắt đầu ghi nhận và đã qua đủ khoảng ngày | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-43 | Trả lời ứng viên: phản hồi đúng hạn, có kết quả, hồ sơ mỗi người, hồ sơ chưa rõ nguồn | Hồ sơ chưa đủ số ngày không vào mẫu số | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-44 | Tuổi tin và xếp loại tin so với tin tương tự | So với tin cùng nhóm vị trí và vùng, cần ít nhất 5 tin của 3 đơn vị; không lộ số của đơn vị khác | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-45 | Thương hiệu tuyển dụng | Lượt xem trang bỏ bot, tải lại và người của doanh nghiệp; người theo dõi tăng giảm; điểm, số đánh giá, sẵn sàng giới thiệu chỉ từ đánh giá đã duyệt | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-46 | Lượt xem trang của trường | Trang giới thiệu và trang tuyển sinh; chưa có trang công khai cho từng ngành nên chưa có lượt xem theo ngành, xem GAP-31 | Một phần | T1; trình duyệt với phiên giả lập |
| ANA-47 | Mục tiêu theo tháng, quý, năm | Chủ sở hữu và quản trị viên của doanh nghiệp, quản trị trường, quản trị nền tảng đặt mục tiêu cho đơn vị mình; quản trị nền tảng chỉ đọc mục tiêu của đơn vị | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-48 | Giữ chân doanh nghiệp và số ngày đến tin đầu tiên | Hoạt động nghĩa là đăng tin, xử lý hồ sơ hoặc mở sự kiện trong kỳ | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-49 | Thời gian hoạt động của website | Máy chủ tự gọi chính nó mỗi phút, khoảng 5 phút không ghi được là gián đoạn; không thấy lỗi đường truyền, xem GAP-31 | Một phần | T1; trình duyệt với phiên giả lập |
