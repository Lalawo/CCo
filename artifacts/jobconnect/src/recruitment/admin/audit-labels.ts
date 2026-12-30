/** Vietnamese names for what audit_logs stores as paths and codes. Anything new shows its own code until it is added here. */
const ENTITY: Record<string, string> = {
  "recruitment/accounts/status": "Khóa, mở tài khoản", "recruitment/accounts/platform-role": "Quyền quản trị nền tảng",
  "recruitment/job-postings/decision": "Duyệt tin tuyển dụng", "recruitment/activity/postings": "Gỡ, xóa tin đăng", "recruitment/activity/events": "Duyệt, gỡ sự kiện", "recruitment/reports/decision": "Báo cáo tin đáng ngờ",
  "recruitment/company-reviews/decision": "Duyệt đánh giá công ty", "recruitment/salary-reports/decision": "Duyệt báo cáo lương", "recruitment/school-access/decision": "Duyệt tài khoản nhà trường", "recruitment/sample-data/remove": "Gỡ dữ liệu mẫu",
  "recruitment/admission-scores/review": "Duyệt điểm tuyển sinh", "recruitment/internship-exchange/listings/introduce": "Giới thiệu sinh viên cho doanh nghiệp", "recruitment/internship-exchange/listings/visibility": "Ẩn, hiện đơn tìm thực tập",
  "recruitment/social/shares": "Ghi lượt chia sẻ Facebook", "recruitment/social/shares/undo": "Bỏ ghi lượt chia sẻ Facebook", "recruitment/social/groups": "Nhóm Facebook", "recruitment/social/page/settings": "Cài đặt fanpage",
  "recruitment/social/page/test": "Đăng thử fanpage", "recruitment/social/page/postings": "Đăng tin lên fanpage", "recruitment/social/page/postings/drafts": "Nội dung bài fanpage", "recruitment/social/page/postings/unqueue": "Bỏ bài khỏi hàng chờ fanpage",
  "companies": "Doanh nghiệp", "companies/review": "Xác minh doanh nghiệp", "job-industries": "Ngành nghề", "website": "Nội dung website", "website/publish": "Xuất bản website",
  "discovery-content": "Nội dung khám phá", "discovery-content/review": "Duyệt nội dung khám phá", "discovery-content/auto-review": "Duyệt tự động nội dung khám phá", "discovery-content/publication": "Xuất bản nội dung khám phá",
  "site-features/career-fair": "Bật, tắt Ngày hội việc làm", "site-features/company-tour": "Bật, tắt Company Tour", "site-features/social-marketing": "Bật, tắt Social Marketing", "site-features/development": "Bật, tắt chế độ thử nghiệm",
  "job-crawler/config": "Cấu hình thu thập tin", "job-crawler/auto-approval": "Tự duyệt tin thu thập", "job-crawler/sources": "Nguồn thu thập tin", "job-crawler/sources/run": "Chạy thu thập tin", "job-crawler/sources/stop": "Dừng thu thập tin",
  "job-crawler/run": "Chạy thu thập tin", "job-crawler/approve-all": "Duyệt mọi tin thu thập", "job-crawler/jobs/review": "Duyệt tin thu thập",
  "analytics/orders": "Đơn hàng", "analytics/leads": "Khách hàng tiềm năng", "analytics/support-tickets/close": "Trả lời yêu cầu hỗ trợ", "analytics/gross-margin": "Biên lợi nhuận gộp", "analytics/costs": "Chi phí tuyển dụng",
  "analytics/marketing-costs": "Chi phí marketing", "analytics/targets": "Mục tiêu thống kê", "analytics/reports": "Báo cáo đã lưu",
  admission_score: "Điểm tuyển sinh", admission_quota: "Chỉ tiêu tuyển sinh", admission_cycle: "Đợt tuyển sinh", admission_method: "Phương thức xét tuyển", admission_result: "Kết quả xét tuyển", admission_source_host: "Nguồn điểm được phép",
  application: "Hồ sơ tuyển sinh", candidate: "Thí sinh", choice: "Nguyện vọng", class: "Lớp", cohort: "Khóa", course: "Học phần", enrollment: "Nhập học", grade: "Điểm học tập", placement: "Nơi thực tập", program: "Ngành, chương trình", registration: "Đăng ký học",
  school_access_request: "Yêu cầu quản trị trường", school_advisor: "Cố vấn của trường", school_campus: "Cơ sở của trường", school_contact: "Liên hệ của trường", school_evidence: "Minh chứng của trường", school_membership: "Quyền cán bộ trường",
  school_profile: "Hồ sơ trường", school_unit: "Khoa, viện", student: "Sinh viên", student_status: "Tình trạng sinh viên", tuition: "Học phí",
};
const ACTION: Record<string, string> = {
  POST: "Thực hiện", PUT: "Cập nhật", PATCH: "Cập nhật", DELETE: "Xóa", create: "Thêm", created: "Thêm", update: "Cập nhật", updated: "Cập nhật", upserted: "Cập nhật", delete: "Xóa", deleted: "Xóa",
  approved: "Duyệt", rejected: "Từ chối", archive: "Lưu trữ", archived: "Lưu trữ", publish: "Xuất bản", published: "Xuất bản", verify: "Xác minh", verified: "Xác minh",
};
export const entityLabel = (type: string): string => ENTITY[type] ?? ENTITY[type.toLowerCase()] ?? type;
export const actionLabel = (action: string): string => ACTION[action] ?? ACTION[action.toLowerCase()] ?? action.replace(/_/g, " ").toLowerCase();
