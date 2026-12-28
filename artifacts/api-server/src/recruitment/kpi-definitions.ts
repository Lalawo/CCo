/**
 * Danh mục KPI giai đoạn 1 (specs/10-thong-ke-tuyen-dung.md, phần F): mã, tên, công thức, đơn vị.
 * The screens read names and formulas from here, so a figure is never explained in two different ways.
 */
export type KpiLevel = "platform" | "company" | "school";
export type KpiDefinition = {
  code: string; name: string; formula: string; unit: "count" | "percent" | "days" | "score"; version: number;
  /** Who can see it. */
  levels: KpiLevel[];
  /** Levels that can set a target, and which way is better. */
  target?: { levels: KpiLevel[]; better: "higher" | "lower" };
};
const define = (code: string, name: string, formula: string, unit: KpiDefinition["unit"], levels: KpiLevel[], target?: KpiDefinition["target"]): KpiDefinition => ({ code, name, formula, unit, version: 1, levels, ...(target ? { target } : {}) });
const higher = (...levels: KpiLevel[]) => ({ levels, better: "higher" as const });
const P: KpiLevel[] = ["platform"], PC: KpiLevel[] = ["platform", "company"], ALL: KpiLevel[] = ["platform", "company", "school"], S: KpiLevel[] = ["school"];

export const RESPONSE_DAYS = 3;
export const CANDIDATE_REPLY_DAYS = 7;
export const RESULT_DAYS = 30;
/** Fewer than this in the denominator: shown, and marked as a small sample. */
export const SMALL_SAMPLE = 20;
export const MIN_REVIEWS = 3;

export const KPI_DEFINITIONS: KpiDefinition[] = [
  define("PLT-01", "Kết nối thành công", "Người được tuyển vào tin việc làm cộng sinh viên có nơi thực tập được ba bên xác nhận trong kỳ, mỗi người đếm một lần", "count", P, higher("platform")),
  define("PLT-02", "Tổng người dùng", "Tài khoản chưa xóa, chia theo loại tài khoản", "count", P),
  define("PLT-04", "Hồ sơ ứng tuyển", "Số hồ sơ nộp trong kỳ", "count", ALL, higher("platform", "company")),
  define("PLT-05", "Người được tuyển", "Số hồ sơ đạt bước được tuyển trong kỳ", "count", ALL, higher("platform", "company")),
  define("PLT-07", "Mức đạt mục tiêu", "Thực tế chia mục tiêu của kỳ", "percent", ALL),
  define("USR-01", "Người dùng mới", "Tài khoản tạo trong kỳ, chia theo loại", "count", P, higher("platform")),
  define("USR-03", "Người dùng hoạt động theo ngày, tuần, tháng", "Số tài khoản khác nhau có hoạt động trong 1, 7 và 30 ngày, không gồm quản trị nền tảng", "count", P),
  define("USR-04", "Độ gắn bó", "Số người hoạt động trung bình mỗi ngày trong 30 ngày chia số người hoạt động trong 30 ngày đó", "percent", P),
  define("USR-05", "Hồ sơ hoàn thiện", "Hồ sơ ứng viên có độ hoàn thiện từ 80 trở lên chia tổng hồ sơ ứng viên", "percent", P),
  define("USR-06", "Giữ chân sau 7, 30, 90 ngày", "Người quay lại trong ngày 1–7, 8–30, 31–90 sau khi đăng ký chia số người đăng ký đã qua đủ khoảng ngày đó", "percent", P),
  define("USR-07", "Đang tích cực tìm việc", "Hồ sơ ghi đang tích cực tìm việc chia tổng hồ sơ ứng viên", "percent", P),
  define("EMP-02", "Doanh nghiệp mới", "Doanh nghiệp tạo trong kỳ", "count", P, higher("platform")),
  define("EMP-03", "Doanh nghiệp hoạt động", "Doanh nghiệp có đăng tin, xử lý hồ sơ hoặc mở sự kiện trong kỳ", "count", P, higher("platform")),
  define("EMP-07", "Phản hồi đúng hạn", `Hồ sơ được mở hoặc xử lý trong ${RESPONSE_DAYS} ngày chia hồ sơ nộp trong kỳ đã đủ ${RESPONSE_DAYS} ngày`, "percent", ALL, higher("platform", "company")),
  define("EMP-09", "Tỷ lệ trả kết quả", `Hồ sơ đã được tuyển, từ chối hoặc rút chia hồ sơ nộp trong kỳ đã đủ ${RESULT_DAYS} ngày`, "percent", ALL, higher("platform", "company")),
  define("JOB-10", "Đáp ứng nhu cầu", "Người được tuyển chia số cần tuyển của các tin hiển thị trong kỳ", "percent", ALL, higher("company")),
  define("JOB-11", "Tuổi tin", "Tin đang hiển thị chia theo số ngày từ lúc đăng", "count", ALL),
  define("JOB-13", "Xếp loại hiệu quả tin", "Số hồ sơ của tin so với mức giữa của tin cùng nhóm vị trí và vùng: dưới một nửa là thấp, từ gấp rưỡi là cao", "count", ALL),
  define("CAN-04", "Ứng viên được phản hồi", `Hồ sơ được mở, liên hệ hoặc có kết quả trong ${CANDIDATE_REPLY_DAYS} ngày chia hồ sơ nộp trong kỳ đã đủ ${CANDIDATE_REPLY_DAYS} ngày`, "percent", ALL),
  define("CAN-05", "Hồ sơ mỗi người ứng tuyển", "Hồ sơ nộp trong kỳ chia số người ứng tuyển", "count", ALL),
  define("REC-09", "Thời gian tuyển", "Trung bình số ngày từ lúc nộp hồ sơ đến lúc được tuyển", "days", ALL, { levels: ["company"], better: "lower" }),
  define("INT-02", "Tỷ lệ có nơi thực tập", "Sinh viên có nơi thực tập được ba bên xác nhận chia sinh viên đủ điều kiện, theo đăng ký gửi trong kỳ", "percent", S, higher("school")),
  define("INT-03", "Tỷ lệ hoàn thành thực tập", "Sinh viên hoàn thành chia sinh viên có nơi đã xác nhận, theo đăng ký gửi trong kỳ", "percent", S, higher("school")),
  define("INT-08", "Sinh viên được tuyển", "Sinh viên được tuyển chia sinh viên đã ứng tuyển trên C-Co, mỗi người một lần", "percent", S, higher("school")),
  define("BRD-01", "Lượt xem trang doanh nghiệp", "Số lượt và số người xem trang doanh nghiệp, không tính bot, tải lại trang và người của doanh nghiệp", "count", PC),
  define("BRD-02", "Người theo dõi", "Số người theo dõi hiện tại và mức tăng trong kỳ", "count", PC),
  define("BRD-03", "Điểm đánh giá", `Trung bình điểm của đánh giá đã duyệt, cần ít nhất ${MIN_REVIEWS} đánh giá`, "score", PC),
  define("BRD-04", "Số đánh giá và xu hướng điểm", "Đánh giá đã duyệt theo tháng gửi", "count", PC),
  define("BRD-05", "Sẵn sàng giới thiệu", "Đánh giá chọn “có” chia đánh giá có trả lời câu này", "percent", PC),
  define("MAR-06", "Nguồn chưa xác định", "Hồ sơ không rõ nguồn chia hồ sơ nộp trong kỳ", "percent", ALL),
  define("CSM-03", "Giữ chân doanh nghiệp", "Doanh nghiệp hoạt động ở cả kỳ này và kỳ trước chia doanh nghiệp hoạt động ở kỳ trước", "percent", P),
  define("CSM-04", "Số ngày đến tin đầu tiên", "Mức giữa của số ngày từ lúc tạo doanh nghiệp đến tin đầu tiên được duyệt, theo doanh nghiệp có tin đầu tiên trong kỳ", "days", P),
  define("SYS-06", "Thời gian hoạt động của website", "Số khoảng 5 phút máy chủ trả lời được chia tổng số khoảng 5 phút từ lúc bắt đầu đo", "percent", P),
];
export const definitionsFor = (level: KpiLevel) => KPI_DEFINITIONS.filter((d) => d.levels.includes(level)).map(({ levels: _levels, target, ...d }) => ({ ...d, better: target?.better ?? null, can_target: !!target?.levels.includes(level) }));
export const targetable = (code: string, level: KpiLevel) => KPI_DEFINITIONS.find((d) => d.code === code && d.target?.levels.includes(level));
