# ANA: Thống kê tuyển dụng và thống kê trường

Màn hình: `/super-admin/analytics` (toàn hệ thống, từng doanh nghiệp, từng trường), `/employer/analytics` (doanh nghiệp, từng tin), `/school-admin/analytics` (trường, tin của trường). API: `/api/admin/analytics/*`, `/api/company/analytics/*`, `/api/school/analytics/*`. Dữ liệu: migration 0032 đến 0037, chỉ mục cho báo cáo ở 0040, mô hình dữ liệu và lượt tìm việc ở 0041. Công thức: `artifacts/api-server/src/recruitment/analytics-kpi.ts`.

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
| ANA-12 | Doanh thu, gói trả phí, hiệu quả tin VIP | Số lấy từ đơn hàng thật | Một phần | Doanh thu và gói trả phí ở ANA-60; hiệu quả tin VIP chưa có. GAP-29 |
| ANA-13 | Dự báo nhu cầu tuyển | | Chưa có | GAP-29 |

## Phần C: đặc thù của trường

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| ANA-14 | Phễu thực tập | Đăng ký, đủ điều kiện, có nơi, ba bên xác nhận, được đánh giá, hoàn thành; chia theo đợt, ngành, cách tìm nơi, doanh nghiệp | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-15 | Việc làm sinh viên | Đếm mỗi sinh viên một lần; chia theo ngành, năm tốt nghiệp, doanh nghiệp; ghi rõ chỉ gồm việc làm trên C-Co | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-16 | Phễu tuyển sinh | Câu hỏi, liên hệ, nộp hồ sơ, trúng tuyển, nhập học; thời gian trả lời; đạt chỉ tiêu theo đợt | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-17 | Tin của trường | Cùng cách tính với tin của doanh nghiệp | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-18 | Sự kiện của trường | Số đăng ký, mức lấp đầy; người đến dự xem ANA-59 | Đạt | T1 |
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

## Phần G: thị trường, marketing, kết quả sau tốt nghiệp, doanh thu và chăm sóc khách hàng

- Lượt ghé website, nguồn đăng ký, lượt tìm ứng viên, điểm phù hợp và độ trễ API chỉ có từ ngày triển khai migration 0036. Trước ngày đó hiện "Chưa có dữ liệu", không ghi 0.
- Khi chưa nhập đơn hàng nào, mọi số về tiền để trống. Từ đơn hàng đầu tiên, kỳ không có đơn mới ghi 0.
- Doanh nghiệp được xem số chung của thị trường, không xem được số của riêng một đơn vị khác.

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| ANA-50 | Thị trường nhân lực: chỗ tuyển, ứng viên tiếp cận được, chỉ số cạnh tranh, lương, chênh lệch kỳ vọng lương, kỹ năng | Tính theo tình hình lúc này; doanh nghiệp không thấy nhóm có dưới 3 đơn vị đăng tin; chỉ số cạnh tranh cần ít nhất 5 chỗ và 20 ứng viên | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-51 | Tìm ứng viên và mức phù hợp | Tìm lại y hệt trong 5 phút tính một lần; điểm phù hợp chốt lúc nộp hồ sơ, đổi hồ sơ sau đó không làm đổi điểm | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-52 | Hoạt động của từng người tuyển dụng | Chủ sở hữu và quản trị viên thấy cả nhóm, người khác chỉ thấy số của mình | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-53 | So sánh thương hiệu với doanh nghiệp cùng ngành | Chỉ hiện mức giữa của ít nhất 3 doanh nghiệp khác, không hiện tên | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-54 | Nguồn người dùng, chiến dịch, chi phí mỗi đăng ký | Nguồn lấy từ lần ghé đầu tiên trong 30 ngày trước khi đăng ký; không tính bot và quản trị nền tảng; chưa nhập chi phí thì để trống. Chưa có số từ Google Search Console, xem GAP-32 | Một phần | T1; trình duyệt với phiên giả lập |
| ANA-55 | Độ trễ và tỷ lệ lỗi của API, tỷ lệ thu thập tin thành công | Máy chủ ghi theo khung thời gian, không ghi địa chỉ hay người gọi | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-56 | Ba chỉ số tổng hợp PLI, RSI, E2E | Phần có dưới 20 đối tượng không được tính; thiếu một phần thì chia lại trọng số và nói rõ, thiếu hai phần thì không có điểm. Trọng số là giả định ban đầu, chỉ dùng nội bộ | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-57 | Lưu bộ lọc thành báo cáo và chia sẻ trong đơn vị | Chỉ lưu tham số lọc của trang thống kê; người ngoài đơn vị không thấy | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-58 | Kết quả sau tốt nghiệp | Trường ghi từng sinh viên, dán bảng khảo sát hoặc xác nhận người đã được tuyển trên C-Co; hệ thống không tự điền. Tỷ lệ biết kết quả và tỷ lệ có việc hoặc học tiếp luôn hiện cùng nhau. Trường chỉ thấy sinh viên của mình | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-59 | Điểm danh và tỷ lệ đến dự sự kiện | Mở trước giờ bắt đầu 3 tiếng; sự kiện chưa điểm danh ai thì không vào mẫu số và không ghi 0 | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-60 | Doanh thu, MRR, doanh nghiệp trả phí, ARPA, gia hạn, rời bỏ, CAC, LTV | Từ đơn hàng do quản trị nền tảng nhập. Thu ngày nào, hoàn ngày nào tính ngày đó; gói vừa hết hạn dưới 30 ngày ghi riêng, chưa tính là không gia hạn; đơn đã thanh toán không xóa được; LTV cần biên lợi nhuận gộp do người dùng nhập. Chưa nối với cổng thanh toán, xem GAP-29 | Một phần | T1; trình duyệt với phiên giả lập |
| ANA-61 | Khách hàng tiềm năng và tỷ lệ chuyển đổi | Chỉ tính chuyển đổi khi doanh nghiệp đã trả tiền một đơn từ ngày tiếp nhận trở đi | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-62 | Khảo sát một câu của ứng viên và doanh nghiệp | Ứng viên trả lời sau khi đơn có kết quả, doanh nghiệp sau khi tuyển được người, mỗi bên một lần cho mỗi đơn. Doanh nghiệp chỉ thấy điểm chung từ 5 câu trả lời trở lên và không thấy ý kiến | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-63 | Yêu cầu hỗ trợ của doanh nghiệp | Hạn 2 ngày làm việc, không tính thứ Bảy, Chủ nhật; chưa trừ ngày lễ. Doanh nghiệp được báo khi có trả lời và chỉ thấy yêu cầu của mình | Đạt | T1; trình duyệt với phiên giả lập |
| ANA-64 | Hiệu quả chi phí của tin | Cần giá trị một lượt tuyển do doanh nghiệp nhập; chi phí chung không gắn với tin thì không tính | Đạt | T1; trình duyệt với phiên giả lập |

## Phần H: màn hình Toàn cảnh

Trang thống kê của quản trị nền tảng có menu riêng bên trái, chia 19 mục cũ thành bốn nhóm, và mở đầu bằng mục Toàn cảnh. Toàn cảnh không có công thức mới ngoài ANA-66 và ANA-67: mọi khối khác đọc từ báo cáo đã có và mở được sang mục chi tiết.

| Mã | Nội dung | Quy tắc | Trạng thái | Kiểm chứng |
|---|---|---|---|---|
| ANA-65 | Toàn cảnh: thẻ KPI, xu hướng, bản đồ, nguồn, phễu, bảng so sánh, đồng hồ, cảnh báo | Bảng so sánh chỉ tô màu khi nhóm có ít nhất 20 trường hợp và lệch mức chung từ 10%, luôn kèm mũi tên. Không có biểu đồ nào dùng hai thang đo | Đạt | Trình duyệt với phiên và dữ liệu giả lập, 1440 và 390 px |
| ANA-66 | Người dùng quay lại theo tháng đăng ký | Tháng thứ k: số người của nhóm có hoạt động trong tháng lịch thứ k chia cho cả nhóm. Tháng chưa kết thúc được đánh dấu và không vào bình quân. Chỉ tính người đăng ký từ ngày bắt đầu ghi nhận | Đạt | T1 |
| ANA-67 | Từ học vấn đến ngành và kết quả | Đếm hồ sơ nộp trong kỳ, không đếm người. Học vấn là bằng cao nhất ứng viên đã ghi; kết quả là tình trạng lúc xem | Đạt | T1 |
| ANA-68 | Bản đồ 34 tỉnh, thành | Theo nơi làm việc của tin. Bình Dương còn trong danh mục cũ được gộp vào TP.HCM. Có Hoàng Sa và Trường Sa. Ranh giới của Cục Đo đạc, Bản đồ và Thông tin địa lý Việt Nam qua HDX, CC BY 3.0 IGO, phải ghi nguồn cạnh bản đồ; chưa gồm điều chỉnh Hà Nội, Phú Thọ hiệu lực 01/01/2027 | Đạt | Trình duyệt |

## Phần I: rà soát chỉ số và luồng xem theo vai

Mỗi vai đọc theo cùng thứ tự: một con số trả lời câu hỏi chính, rồi các phần đánh số từ kết quả đến nguyên nhân đến chi tiết. "Theo vai trò" của quản trị nền tảng gộp vào Toàn cảnh; liên kết cũ vẫn mở được. "Tin có người quản lý" là tin của trường hoặc của doanh nghiệp có thành viên đang hoạt động; tin thu thập từ website khác thuộc doanh nghiệp chưa có tài khoản thì không ai mở được hồ sơ.

| Mã | Nội dung | Quy tắc | Trạng thái | Kiểm chứng |
|---|---|---|---|---|
| ANA-69 | Tách tin không có người quản lý | Vẫn tính vào số tin, lượt xem, hồ sơ. Không tính vào phản hồi, hồ sơ chờ, đáp ứng nhu cầu, tỷ lệ tuyển trên bảng điều khiển. Doanh nghiệp nhận trang thì tin được tính như mọi tin khác | Đạt | T1 |
| ANA-70 | Doanh nghiệp chưa có tài khoản, đã có người ứng tuyển | Chỉ quản trị nền tảng xem, để mời doanh nghiệp nhận trang | Đạt | T1 |
| ANA-71 | Doanh nghiệp mới | Tính ngày có thành viên đầu tiên, không tính ngày tạo trang | Đạt | T1 |
| ANA-72 | Phễu và tỷ lệ tuyển trên bảng điều khiển | Theo dõi hồ sơ nộp trong kỳ đến hôm nay, một đơn vị là hồ sơ. Người xem và người ứng tuyển để riêng. Offer được nhận tính trên chính các offer gửi trong kỳ. Tỷ lệ sinh viên được tuyển cũng tính trên người ứng tuyển trong kỳ | Đạt | T1 |
| ANA-73 | Đáp ứng nhu cầu | Mỗi tin tính tối đa bằng số cần của tin đó; tuyển vượt không bù cho tin khác | Đạt | T1 |
| ANA-74 | Chỉ tiêu tuyển sinh theo đợt | Tính mọi hồ sơ của đợt, không cắt theo kỳ đang chọn | Đạt | Đọc mã; chưa có kiểm thử riêng |
| ANA-75 | Tháng chưa hết, nền nhỏ | Tháng đang chạy được đánh dấu. Kỳ trước dưới 10 thì ghi số, không ghi phần trăm thay đổi. Đồng hồ có vạch mục tiêu nếu đã đặt | Đạt | Trình duyệt với phiên giả lập |
| ANA-76 | Ảnh chia sẻ kết quả | Nền tảng, doanh nghiệp, trường, ứng viên tự tải; C-Co không tự đăng. Số người dưới 5 và tỷ lệ dưới 20 trường hợp không lên ảnh. Không tạo khi đang lọc hoặc khi người xem bị giới hạn phòng ban. Ảnh của ứng viên không có tên nhà tuyển dụng | Đạt | `test:share-card`; trình duyệt với phiên giả lập |

## Phần K: tốc độ tải

- Báo cáo toàn hệ thống (`/api/admin/analytics/*`) được máy chủ giữ lại trong bộ nhớ (`analytics-reuse.ts`). Trong 5 phút đầu, mở lại là có ngay. Sau 5 phút, trang vẫn hiện số cũ trước rồi tự tính lại và thay số mới. Quá 12 giờ thì tính lại từ đầu.
- Đầu trang ghi giờ tính số liệu cũ nhất đang hiện, kèm nút Làm mới để tính lại ngay. Sửa chi phí, đơn hàng, mục tiêu hoặc khách tiềm năng trong menu này thì các kết quả đã giữ bị xóa.
- Không giữ: danh sách người dùng tự sửa (mục tiêu, báo cáo đã lưu, đơn hàng, khách tiềm năng, chi phí), ô tìm kiếm, và báo cáo của từng doanh nghiệp hoặc trường.
- Các báo cáo của một màn hình thường hỏi cùng một con số cùng lúc, nên `countMetrics` chỉ tính một lần cho những lời gọi giống nhau đang chạy.
- Màn hình Toàn cảnh tải phần đầu trước, các chương 2 đến 4 tải sau. `trend=0` ở `/dimensions/:by` bỏ phần 12 tháng khi màn hình không vẽ.

## Phần L: báo cáo tương tác kiểu Power BI

Mục "Báo cáo tương tác" mở đầu trang thống kê của quản trị nền tảng; Toàn cảnh và các mục khác giữ nguyên. Một lời gọi `/model` trả về các bảng số liệu dùng chung chiều (mô hình hình sao), trình duyệt tự lọc nên bấm vào biểu đồ nào thì cả trang đổi ngay. Doanh nghiệp và trường có trang Luồng tuyển dụng và Mô hình dữ liệu trên tin của mình.

| Mã | Nội dung | Quy tắc | Trạng thái | Kiểm chứng |
|---|---|---|---|---|
| ANA-77 | Mô hình hình sao | Hồ sơ, lượt xem, lượt tìm việc, tin mới, tin đang hiển thị, ứng viên nối với cùng các chiều. Chỉ có số cộng được; người xem không trùng và trung vị xem ở mục khác. Kỳ trước để riêng để so sánh. Kỳ trên 92 ngày gộp theo tháng; quá 60.000 dòng thì yêu cầu chọn kỳ ngắn hơn | Đạt | T1 |
| ANA-78 | View `bi_dim_job`, `bi_fact_application`, `bi_fact_engagement`, `bi_fact_search` | Không có tên, liên hệ, CV của ứng viên hay từ khóa đã gõ. Không gồm doanh nghiệp mẫu. Power BI Desktop có thể đọc trực tiếp bằng một tài khoản cơ sở dữ liệu chỉ đọc các view này | Đạt | T1 qua `/model`; chưa nối thử Power BI Desktop |
| ANA-79 | Ghi lượt tìm việc | Chỉ trang tìm việc. Không ghi: bot, quản trị nền tảng, trang kết quả thứ hai trở đi, tìm không có điều kiện, cùng một lượt tìm trong 30 phút. Chọn nhiều giá trị ở một điều kiện thì để trống điều kiện đó. Giữ 400 ngày rồi xóa. Có từ ngày triển khai 0041 | Đạt | T1 |
| ANA-80 | Từ khóa được tìm nhiều | Chỉ hiện từ khóa có từ 3 người tìm trong kỳ. Có dấu và không dấu là một | Đạt | T1 |
| ANA-81 | Trang Luồng tuyển dụng | Nguồn đến ngành đến kết quả, phễu, cây phân rã. Tính trên hồ sơ nộp trong kỳ, kết quả là lúc xem. Phễu và tỷ lệ trên thẻ chỉ gồm tin có người quản lý; tỷ lệ dưới 20 hồ sơ ghi "mẫu nhỏ" | Đạt | T1; trình duyệt với dữ liệu mô phỏng, 1440 và 390 px |
| ANA-82 | Trang Nhu cầu thông tin | Người tìm gì, lượt tìm không ra tin, tỷ trọng lượt xem so với chỗ đang tuyển. Chỉ quản trị nền tảng | Đạt | Như trên |
| ANA-83 | Trang Thị trường | Chỗ đang tuyển và ứng viên tiếp cận được là lúc này, không theo kỳ. Chỉ quản trị nền tảng | Đạt | T1; như trên |
| ANA-84 | Lọc chéo | Bấm để lọc, Ctrl để chọn thêm, bấm lại để bỏ. Lựa chọn nằm trên địa chỉ trang nên gửi được và lưu được. Biểu đồ không theo được một điều kiện thì ghi rõ | Đạt | `model.test.ts`; trình duyệt |
