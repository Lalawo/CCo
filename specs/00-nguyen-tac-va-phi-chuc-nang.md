# NFR: Nguyên tắc sản phẩm và yêu cầu phi chức năng

## Nguyên tắc không được vi phạm

Lấy từ `replit.md` (mục Product guardrails). Mọi spec khác phải tuân theo.

- Không hiển thị điểm số, xếp hạng, độ khớp AI, kết quả nộp đơn hay lời chứng thực tự bịa như dữ liệu thật. Nội dung mẫu phải gắn nhãn "Demo".
- Xác thực và quyền theo tổ chức do API kiểm tra. Vai trò chọn trên trình duyệt không cấp quyền.
- Không reset, truncate hay ép đồng bộ schema cơ sở dữ liệu để xử lý xung đột.
- Danh mục trường công khai xem được không cần đăng nhập. Hồ sơ sinh viên và hồ sơ tuyển sinh riêng tư phải được bảo vệ.
- Giữ cổng sinh viên và cổng ứng viên tách biệt, giữ hai loại thực tập (trải nghiệm và tốt nghiệp).

## Quy mô mục tiêu

500.000 doanh nghiệp, 2.000.000 sinh viên, 3.000 trường, 1.000.000 ứng viên.

## Yêu cầu

| Mã | Yêu cầu | Tiêu chí nghiệm thu | Trạng thái | Bằng chứng |
| --- | --- | --- | --- | --- |
| NFR-01 | Mọi API riêng tư từ chối người chưa đăng nhập | Gọi không có phiên trả 401 | Đạt | T1, T2 |
| NFR-02 | Người dùng chỉ đọc và sửa được dữ liệu của mình hoặc của tổ chức mình | Người ngoài công ty hoặc trường gọi API quản lý nhận 403 | Đạt | T1 (stranger, ceo với tin của trường) |
| NFR-03 | Định danh công khai không lộ số thứ tự nội bộ | Tin, đơn, người dùng dùng UUID hoặc slug | Đạt | T1 |
| NFR-04 | Văn bản người dùng nhập được làm sạch thẻ HTML | Tiêu đề, mô tả, đánh giá lưu dạng văn bản thuần | Đạt | `recruitment/http.ts` `plainText`, T1 |
| NFR-05 | Trang danh sách việc làm trả lời dưới 300 ms với 1 triệu tin | Đo trên PostgreSQL 16 | Đạt | L1: 12 ms đến 190 ms |
| NFR-06 | Tìm theo từ khóa rộng kèm sắp xếp theo lương dưới 1 giây | Đo trên 1 triệu tin | Một phần | L1: khoảng 940 ms, sát ngưỡng |
| NFR-07 | Thay đổi schema chỉ thêm mới, chạy lại được | Chạy 0003 đến 0006 trên cơ sở dữ liệu mới và trên cơ sở dữ liệu đã có dữ liệu | Đạt | đã chạy trên hai cơ sở dữ liệu thử |
| NFR-08 | Giới hạn tần suất cho thao tác ghi | Vượt ngưỡng trả 429 | Một phần | Có, nhưng lưu trong bộ nhớ từng máy. Xem GAP-03 |
| NFR-09 | CORS chỉ cho phép nguồn gốc đã khai báo ở môi trường thật | Đặt `CORS_ALLOWED_ORIGINS` thì nguồn khác bị từ chối | Một phần | Đã có biến cấu hình, chưa đặt giá trị cho môi trường thật |
| NFR-10 | Tin tuyển dụng hết hạn tự rời danh sách công khai | Sau hạn nộp, tin không còn trong tìm kiếm và chuyển trạng thái | Đạt | T1 |
| NFR-11 | Hợp đồng API được mô tả trong OpenAPI | Mọi đường dẫn có trong `openapi.yaml` | Chưa có | `/api/v2` chưa có trong OpenAPI. Xem GAP-06 |
| NFR-12 | Gói JavaScript tải lần đầu dưới 500 KB nén | Đo sau build | Chưa có | Hiện khoảng 950 KB nén, một tệp. Xem GAP-05 |
| NFR-13 | Chạy được nhiều máy chủ API song song | Tiến trình nền không gửi trùng | Một phần | Thông báo việc làm và quét hết hạn dùng khóa hàng; giới hạn tần suất thì chưa |
| NFR-14 | Thư viện phụ thuộc không có lỗ hổng mức nghiêm trọng | Quét phụ thuộc không còn mức critical | Chưa có | Bản audit 01/10/2026 ghi 11 critical. Xem GAP-07 |
