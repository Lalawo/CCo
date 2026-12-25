-- Bật nội dung minh họa của sàn thực tập: đơn sinh viên kèm CV, doanh nghiệp nhận thực tập, một cuộc trao đổi và một đợt của trường.
-- Nội dung nằm trong artifacts/api-server/src/recruitment/internship-samples.ts, không tạo người dùng, công ty hay đơn nào trong cơ sở dữ liệu.
--
-- deploy/migrate.sh và deploy/start.mjs chạy tệp này đúng một lần (ghi nhận tên "sample-internships-1"), trừ khi SEED_SAMPLE_DATA=off.
-- Tự ẩn khi sàn có từ 20 đơn thật. Gỡ sớm hơn: trang quản trị "Duyệt tin, đánh giá, lương", hoặc chạy deploy/remove-sample-data.sql.
INSERT INTO site_feature_flags (key, enabled) VALUES ('internship_samples', true) ON CONFLICT (key) DO NOTHING;
