# INT: Thực tập ba bên (sinh viên, nhà trường, doanh nghiệp)

Màn hình:
- Sinh viên: `/student/internships` (liên kết mã sinh viên, đăng ký đợt, khai nơi thực tập, theo dõi xác nhận).
- Nhà trường: `/school-admin/internship-terms` (đợt thực tập), `/school-admin/internship-queue` (hàng chờ duyệt), `/school-admin/internship-allocation` (phân bổ theo chỉ tiêu), `/school-admin/internships` (sinh viên thực tập), `/school-admin/internship-grades` (theo dõi và chấm điểm).
- Doanh nghiệp: `/employer/interns` (đề nghị tiếp nhận, thực tập sinh); thông tin thực tập trong form tin thực tập.
- Người hướng dẫn không có tài khoản: `/xac-nhan-thuc-tap/:token` (xác nhận), `/danh-gia-thuc-tap/:token` (đánh giá).
- Giấy tờ in: `/thuc-tap/giay-to/:publicId?loai=gioi-thieu|tiep-nhan|danh-gia`.

API: `/api/v2/me/internships*`, `/api/v2/me/student-link`, `/api/v2/school/:schoolId/internship-*`, `/api/v2/employer/.../internship-placements`, `/api/v2/internship-confirmations/:token`.
Bảng: `internship_terms`, `internship_term_targets`, `internship_registrations`, `internship_placements`, `internship_confirmation_tokens` (migration `0009_internship_core.sql`); `company_internship_offers`, `internship_logs`, `internship_evaluations`, `internship_grades` (migration `0010_internship_operations.sql`).
Thiết kế đầy đủ: tài liệu "Thiết kế tuyển sinh và thực tập" trong thư mục dự án.

## Ba đường tìm nơi thực tập

| Đường | Ai khởi tạo | Thỏa thuận sinh ra khi |
| --- | --- | --- |
| A. Ứng tuyển tin trên sàn | Sinh viên ứng tuyển, doanh nghiệp chọn "Trúng tuyển" | Doanh nghiệp chuyển hồ sơ sang Trúng tuyển; doanh nghiệp coi như đã xác nhận, chờ trường duyệt |
| B. Tự liên hệ | Sinh viên khai doanh nghiệp và người hướng dẫn | Sinh viên gửi đăng ký; trường duyệt rồi gửi link xác nhận cho người hướng dẫn |
| A2. Xin thực tập | Sinh viên gửi đề nghị thẳng cho doanh nghiệp, kể cả khi chưa có tin | Doanh nghiệp nhận kèm điều kiện, sinh viên chọn nơi đó; phần doanh nghiệp đã xác nhận, chờ trường duyệt |
| A3. Đăng đơn, doanh nghiệp mời | Sinh viên đăng một đơn kèm CV, doanh nghiệp đã xác minh đọc và mời | Sinh viên đồng ý trao đổi, sau đó như đường A2 |
| C. Trường phân bổ | Doanh nghiệp khai chỉ tiêu, nhà trường ghép | Trường ghép sinh viên vào chỉ tiêu; người hướng dẫn xác nhận qua link |

Thỏa thuận chỉ có hiệu lực (`confirmed`) khi trường đã duyệt và doanh nghiệp đã xác nhận. Một bên từ chối thì thỏa thuận thành `rejected` và đăng ký trở lại "Đủ điều kiện".

## Yêu cầu

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| INT-01 | Trường mở đợt thực tập cho đúng đối tượng | Đợt có đối tượng là ngành, khóa hoặc lớp; sinh viên ngoài đối tượng không thấy đợt và không đăng ký được | Một phần | T1 (`internship.integration.test.ts`) kiểm tra người ngoài trường và đợt nháp không thấy; lọc theo ngành, khóa, lớp có mã nhưng chưa có kiểm thử riêng |
| INT-02 | Kiểm tra điều kiện khi đăng ký | Thiếu tín chỉ hoặc điểm TB thì bị chặn kèm lý do; thiếu dữ liệu thì vào hàng chờ cán bộ kiểm tra | Đạt | T1 |
| INT-03 | Một thỏa thuận còn hiệu lực mỗi đăng ký | Khai thỏa thuận thứ hai khi cái đầu còn chờ hoặc đã xác nhận trả 409; chỉ mục duy nhất `internship_placements_live_idx` | Đạt | T1 |
| INT-04 | Doanh nghiệp xác nhận không cần đăng nhập | Link hiệu lực 14 ngày, dùng một lần, lưu dạng băm; ghi họ tên, chức vụ, email nhận link, IP và thời điểm; tạo link mới làm link cũ hết hiệu lực | Đạt | T1 |
| INT-05 | Đường A nối với đợt của trường | Doanh nghiệp chuyển sang Trúng tuyển hồ sơ của sinh viên có đăng ký đợt thì sinh ra thỏa thuận chờ trường duyệt; đăng ký đợt sau khi đã trúng tuyển cũng nối được | Đạt | T1 (`internship.integration.test.ts`, `internship-requests.integration.test.ts`) |
| INT-06 | Chỉ "Đang thực tập" khi đủ hai xác nhận | Thiếu trường duyệt hoặc doanh nghiệp xác nhận thì không thành `confirmed` | Đạt | T1 |
| INT-07 | Điểm TB chỉ hiện cho doanh nghiệp khi sinh viên cho phép | Hồ sơ ứng tuyển và danh sách thực tập sinh phía doanh nghiệp không trả điểm khi `share_gpa = false` | Đạt | T1 |
| INT-08 | Nhật ký tuần và nhắc trễ | Tuần chưa nộp nhật ký sau 2 tuần là trễ; sinh viên nhận thông báo, giảng viên hướng dẫn nhận email; mỗi người tối đa một lần mỗi tuần; tuần chưa tới không nộp được; người hướng dẫn đã xác nhận thì khóa | Đạt | T1 (`internship.integration.test.ts`, test 2); tiến trình nền chạy mỗi giờ |
| INT-09 | Đánh giá theo mẫu của đợt | Phiếu hiện đúng tiêu chí của đợt; thiếu tiêu chí hoặc vượt điểm tối đa bị từ chối; người hướng dẫn đánh giá qua link 21 ngày dùng một lần hoặc trong cổng doanh nghiệp; sinh viên chỉ thấy điểm sau khi công bố, không thấy đề xuất tuyển dụng | Đạt | T1 |
| INT-10 | Điểm tổng theo trọng số của đợt | Điểm cuối bằng tổng có trọng số, thiếu thành phần có trọng số thì không lưu; chỉ công bố khi đợt ở trạng thái Đang chấm điểm; sau khi công bố điểm, nhật ký và đánh giá bị khóa | Đạt | T1 |
| INT-12 | Chỉ tiêu và phân bổ (đường C) | Doanh nghiệp khai chỉ tiêu theo đợt của trường; trường ghép sinh viên "nhờ trường phân bổ" đủ điều kiện; không vượt số chỉ tiêu; người hướng dẫn nhận link xác nhận | Đạt | T1. Gợi ý ghép dùng bộ xếp hạng tạm trong `internship-matching.ts` |
| INT-13 | Báo cáo cuối kỳ | Sinh viên nộp link https và tóm tắt; khóa sau khi công bố điểm | Đạt | T1 |
| INT-14 | Giấy tờ in được | Giấy giới thiệu, phiếu tiếp nhận, phiếu đánh giá lấy dữ liệu từ thỏa thuận; chỉ ba bên của thỏa thuận xem được | Một phần | T1 kiểm tra quyền; mẫu in chưa chạy thử trên trình duyệt |
| INT-11 | Tin thực tập đủ thông tin nhận sinh viên | Tin thực tập thiếu ngày bắt đầu, thời lượng, lịch làm, ngành nhận, loại thực tập hoặc người hướng dẫn không đăng được; nhận thực tập học phần hoặc tốt nghiệp thì phải đồng ý ký giấy của trường | Đạt | T1 (`recruitment.integration.test.ts`) |
| INT-15 | Sinh viên tìm và xin thực tập ở doanh nghiệp chưa đăng tin | Chỉ liệt kê doanh nghiệp đã xác minh, không phải doanh nghiệp mẫu, có người tuyển dụng và đang bật nhận; mỗi doanh nghiệp một đề nghị còn hiệu lực, tối đa 10 đề nghị cùng lúc; phải đồng ý chia sẻ liên hệ | Đạt | T1 (`internship-requests.integration.test.ts`) |
| INT-16 | Hai bên nhắn tin trong đề nghị | Chỉ sinh viên gửi và thành viên doanh nghiệp đó đọc được; trả lời cần vai trò Chuyên viên tuyển dụng trở lên; điểm TB ẩn khi sinh viên không chia sẻ; đề nghị đã kết thúc thì không nhắn thêm | Đạt | T1 |
| INT-17 | Doanh nghiệp nhận kèm điều kiện, sinh viên chọn | Từ chối phải có lý do; sinh viên chọn thì thỏa thuận sinh ra với phần doanh nghiệp đã xác nhận; chưa đăng ký đợt hoặc không đủ số tuần của trường thì báo rõ và chưa tạo thỏa thuận | Đạt | T1; chạy thử trên trình duyệt với đăng nhập giả lập |
| INT-18 | Chốt một nơi thì giải phóng các nơi còn lại | Thỏa thuận được xác nhận thì các đề nghị khác của sinh viên tự đóng và doanh nghiệp được báo | Đạt | T1 |
| INT-19 | Sinh viên đăng một đơn xin thực tập kèm CV cho nhiều doanh nghiệp | Mỗi sinh viên một đơn; cần CV có nội dung, từ 3 kỹ năng và đồng ý chia sẻ; email và số điện thoại trong đơn và CV bị che; tạm ẩn, sửa, xóa được; tự rời danh sách khi đã có nơi được xác nhận | Đạt | T1 (`internship-listings.integration.test.ts`); chạy thử trên trình duyệt với đăng nhập giả lập |
| INT-20 | Doanh nghiệp tìm đơn theo nhu cầu | Chỉ doanh nghiệp đã xác minh xem được; xếp theo ngành nhận, kỹ năng, tỉnh, thời gian và luôn kèm lý do bằng lời, không có điểm phần trăm, không dùng điểm TB; sinh viên biết ai đã xem | Đạt | T1; trình duyệt |
| INT-21 | Doanh nghiệp mời, sinh viên đồng ý thì mở liên hệ | Cần vai trò Chuyên viên tuyển dụng trở lên; tối đa 30 lời mời đang chờ; lời mời hết hạn sau 14 ngày; sinh viên không nhận thì CV kèm lời mời bị xóa và 30 ngày sau mới mời lại được | Đạt | T1; trình duyệt |
| INT-22 | Trang công khai `/thuc-tap/sinh-vien` cho doanh nghiệp | Chỉ gồm đơn sinh viên cho phép hiện; không có họ tên, tên trường, link sản phẩm hay CV | Đạt | T1; trình duyệt |
| INT-23 | Báo doanh nghiệp khi có đơn phù hợp | Tối đa một thông báo và một email mỗi ngày cho mỗi doanh nghiệp, chỉ khi có đơn mới khớp ngành hoặc từ hai kỹ năng | Đạt | T1; tiến trình nền chạy mỗi giờ |
| INT-24 | Trường thấy sinh viên chưa có nơi và nhắc | Chỉ sinh viên của trường mình; mỗi bạn được nhắc tối đa một lần trong 7 ngày; trường không xem CV hay tin nhắn | Đạt | T1; trình duyệt |
| INT-25 | Sàn thực tập của quản trị dùng số liệu thật | Giới thiệu đơn tới tối đa 5 doanh nghiệp đã xác minh mỗi lần, mỗi nơi một lần; ẩn đơn vi phạm phải có lý do gửi sinh viên; chỉ ra ngành thiếu doanh nghiệp | Đạt | T1; trình duyệt |
| INT-26 | Nội dung minh họa cho sàn mới, đủ các vai trò | Khách, sinh viên, doanh nghiệp, trường và quản trị đều thấy ví dụ trong khung riêng có nhãn Minh họa và tiền tố `[Mẫu]`; không tạo người dùng, công ty hay đơn trong cơ sở dữ liệu nên không vào số liệu, thông báo, email; không mời, không lưu được; tự ẩn khi có từ 20 đơn thật; gỡ cùng nút Gỡ nội dung mẫu | Đạt | T1 (`internship-samples.integration.test.ts`); trình duyệt |

## Quyền và dữ liệu nhạy cảm

- Sinh viên chỉ thấy đăng ký của mình. Liên kết hồ sơ với dữ liệu trường cần mã sinh viên và ngày sinh, giới hạn 5 lần mỗi 10 phút; tự liên kết khi email tài khoản trùng email trường đã khai.
- Cán bộ trường chỉ thấy đăng ký và thỏa thuận của trường mình (`requireSchoolAccess`).
- Doanh nghiệp chỉ thấy thỏa thuận có `company_id` của mình; trả lời cần vai trò Chuyên viên tuyển dụng trở lên.
- Đề nghị thực tập chia sẻ email, số điện thoại và bản chụp CV của sinh viên với đúng một doanh nghiệp, sau khi sinh viên đồng ý.
- Đơn xin thực tập cho doanh nghiệp đã xác minh xem họ tên, đơn và bản CV đã che liên hệ. Email và số điện thoại chỉ mở cho doanh nghiệp mà sinh viên đồng ý trao đổi.
- Email người hướng dẫn trên tin thực tập không công khai; trang tin chỉ hiện tên và chức vụ.
- Người liên hệ khẩn cấp của sinh viên chỉ cán bộ trường xem được. Hiện lưu dạng văn bản thường trong cơ sở dữ liệu (xem GAP-02).

## Màn hình đã chạy thử

Luồng đăng đơn, mời, đồng ý, nhận, chọn nơi, nhắc sinh viên và sàn quản trị (INT-19 đến INT-25) đã chạy trên trình duyệt với đăng nhập giả lập, ở khổ máy tính và 390 px. Chưa chạy với khóa Clerk thật.

Các màn hình sau đăng nhập khác chưa chạy thử trên trình duyệt vì môi trường phát triển không có khóa Clerk thật; API phía sau nằm trong T1. Kiểm tra kiểu (T3) và điều hướng cổng trường (T4) đạt.
