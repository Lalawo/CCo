-- Gỡ toàn bộ doanh nghiệp và tin mẫu (companies.is_sample). Hàm tạo ở migration 0014; trang quản trị cũng gọi hàm này.
SELECT * FROM cc_remove_sample_data();
