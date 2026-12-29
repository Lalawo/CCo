/**
 * Danh mục KPI (specs/10-thong-ke-tuyen-dung.md, phần F và G): mã, tên, công thức, đơn vị.
 * The screens read names and formulas from here, so a figure is never explained in two different ways.
 */
export type KpiLevel = "platform" | "company" | "school";
export type KpiDefinition = {
  code: string; name: string; formula: string; unit: "count" | "percent" | "days" | "score" | "money" | "ms"; version: number;
  /** Who can see it. */
  levels: KpiLevel[];
  /** Levels that can set a target, and which way is better. */
  target?: { levels: KpiLevel[]; better: "higher" | "lower" };
};
/** Formulas changed since they were first published. A stored target keeps its number; the actual is measured the new way. */
const REVISED = new Set(["EMP-02", "EMP-07", "EMP-09", "JOB-10"]);
const define = (code: string, name: string, formula: string, unit: KpiDefinition["unit"], levels: KpiLevel[], target?: KpiDefinition["target"]): KpiDefinition => ({ code, name, formula, unit, version: REVISED.has(code) ? 2 : 1, levels, ...(target ? { target } : {}) });
const higher = (...levels: KpiLevel[]) => ({ levels, better: "higher" as const });
const P: KpiLevel[] = ["platform"], PC: KpiLevel[] = ["platform", "company"], ALL: KpiLevel[] = ["platform", "company", "school"], S: KpiLevel[] = ["school"], PS: KpiLevel[] = ["platform", "school"];

export const RESPONSE_DAYS = 3;
export const CANDIDATE_REPLY_DAYS = 7;
export const RESULT_DAYS = 30;
const INDEX_NOTE = "luôn tính trên 12 tháng đến cuối kỳ, trọng số là giả định ban đầu";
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
  define("EMP-02", "Doanh nghiệp mới", "Doanh nghiệp có người quản lý tài khoản đầu tiên trong kỳ; trang tạo từ nguồn khác mà chưa ai nhận thì không tính", "count", P, higher("platform")),
  define("EMP-03", "Doanh nghiệp hoạt động", "Doanh nghiệp có đăng tin, xử lý hồ sơ hoặc mở sự kiện trong kỳ", "count", P, higher("platform")),
  define("EMP-07", "Phản hồi đúng hạn", `Hồ sơ được mở hoặc xử lý trong ${RESPONSE_DAYS} ngày chia hồ sơ nộp trong kỳ đã đủ ${RESPONSE_DAYS} ngày, không tính tin của doanh nghiệp chưa có tài khoản`, "percent", ALL, higher("platform", "company")),
  define("EMP-09", "Tỷ lệ trả kết quả", `Hồ sơ đã được tuyển, từ chối hoặc rút chia hồ sơ nộp trong kỳ đã đủ ${RESULT_DAYS} ngày, không tính tin của doanh nghiệp chưa có tài khoản`, "percent", ALL, higher("platform", "company")),
  define("JOB-10", "Đáp ứng nhu cầu", "Người được tuyển chia số cần tuyển của các tin hiển thị trong kỳ, mỗi tin tính tối đa bằng số cần của tin đó, không tính tin của doanh nghiệp chưa có tài khoản", "percent", ALL, higher("company")),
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
  define("USR-08", "Đăng ký qua giới thiệu", "Tài khoản mới có người giới thiệu chia tài khoản mới", "percent", P),
  define("LMI-03", "Nguồn cung tiếp cận được", "Hồ sơ đang mở tìm việc, không ẩn, đủ thông tin và có hoạt động trong 30 ngày", "count", PC),
  define("LMI-04", "Ứng viên trên mỗi chỗ tuyển", "Nguồn cung tiếp cận được chia số chỗ của tin đang hiển thị", "count", PC),
  define("LMI-06", "Lương trung vị theo tin", "Mức giữa của lương các tin đang hiển thị, cần ít nhất 3 tin ghi lương", "money", PC),
  define("LMI-07", "Chênh lệch kỳ vọng lương", "Lương mong muốn trung vị chia lương tin trung vị, trừ 1; cần ít nhất 5 ứng viên ghi mức mong muốn", "percent", PC),
  define("LMI-08", "Nhu cầu kỹ năng", "Số chỗ của các tin đang hiển thị yêu cầu kỹ năng đó", "count", PC),
  define("LMI-09", "Khoảng cách kỹ năng", "Nhu cầu kỹ năng trừ số ứng viên tiếp cận được có kỹ năng đó", "count", PC),
  define("LMI-10", "Chỉ số cạnh tranh", "100 × chỗ tuyển ÷ (chỗ tuyển + ứng viên tiếp cận được); càng cao càng khó tuyển, chỉ hiện khi có ít nhất 5 chỗ và 20 ứng viên", "score", PC),
  define("LMI-11", "Nguồn cung theo tỉnh, kinh nghiệm, học vấn", "Nguồn cung tiếp cận được chia theo thông tin trong hồ sơ", "count", PC),
  define("JOB-09", "Chi phí mỗi lượt bấm", "Chi phí loại quảng cáo chia số lượt bấm vào tin", "money", PC),
  define("CAN-03", "Phân bố mức phù hợp", "Hồ sơ nộp trong kỳ theo 80–100, 60–79, 40–59 và dưới 40 điểm, điểm chốt lúc nộp", "count", ALL),
  define("CAN-06", "Quay lại ứng tuyển", "Người nộp hồ sơ ở ít nhất 2 ngày khác nhau chia người ứng tuyển trong kỳ", "percent", ALL),
  define("TAL-01", "Lượt tìm ứng viên", "Số lần tìm ứng viên; cùng một người tìm lại y hệt trong 5 phút chỉ tính một lần", "count", PC),
  define("TAL-02", "Hồ sơ đã xem", "Số ứng viên khác nhau mà doanh nghiệp đã mở hồ sơ ứng tuyển", "count", PC),
  define("TAL-08", "Người được tuyển nhờ gợi ý", "Người được tuyển từng nhận gợi ý hoặc lời mời cho đúng tin đó trước khi nộp chia người được tuyển", "percent", ALL),
  define("TAL-09", "Hoạt động của người tuyển dụng", "Ngày hoạt động, hồ sơ đã xử lý, lời mời, lịch phỏng vấn và lượt tìm của từng người", "count", ["company"]),
  define("BRD-06", "Chuyển đổi thương hiệu", "Người xem trang doanh nghiệp rồi ứng tuyển vào doanh nghiệp đó trong 30 ngày chia người xem trang", "percent", PC),
  define("BRD-07", "So với cùng ngành", "Số của doanh nghiệp cạnh mức giữa của ít nhất 3 doanh nghiệp khác cùng ngành", "count", ["company"]),
  define("MAR-01", "Lượt ghé theo nguồn", "Số trình duyệt khác nhau mỗi ngày trên toàn website, theo nguồn, không tính bot và quản trị nền tảng", "count", P),
  define("MAR-02", "Đăng ký theo nguồn, chiến dịch", "Tài khoản mới theo nguồn của lần ghé đầu tiên trong 30 ngày trước khi đăng ký", "count", P),
  define("MAR-04", "Chi phí mỗi đăng ký", "Chi phí marketing đã nhập chia số tài khoản mới", "money", P),
  define("SYS-04", "Thu thập tin thành công", "Lần chạy hoàn tất chia lần chạy hoàn tất và lần chạy lỗi, không tính lần được dừng bằng tay", "percent", P),
  define("SYS-07", "Độ trễ API", "95% câu trả lời của máy chủ nhanh hơn hoặc bằng mức này", "ms", P),
  define("SYS-08", "Tỷ lệ lỗi", "Câu trả lời lỗi máy chủ (5xx) chia tổng câu trả lời", "percent", P),
  define("JOB-14", "Hiệu quả chi phí của tin", "(Số người được tuyển × giá trị một lượt tuyển do doanh nghiệp tự nhập − chi phí ghi cho tin) chia chi phí đó", "percent", ["company"]),
  define("CAN-07", "Hài lòng của ứng viên", "Điểm trung bình 1 đến 5 của câu hỏi sau khi đơn có kết quả; doanh nghiệp chỉ xem được khi có ít nhất 5 câu trả lời", "score", PC),
  define("EDU-09", "Tỷ lệ đến dự sự kiện", "Người được điểm danh chia người đã đăng ký, chỉ tính sự kiện có điểm danh", "percent", S),
  define("INT-09", "Biết kết quả sau tốt nghiệp", "Sinh viên đã rõ kết quả chia tổng sinh viên tốt nghiệp của năm đó trong danh sách trường khai", "percent", PS),
  define("INT-10", "Có việc hoặc học tiếp", "Có việc, tình nguyện, nghĩa vụ quân sự hoặc học tiếp, chia tổng của nhóm này và người còn tìm việc; luôn xem cùng tỷ lệ biết kết quả", "percent", PS),
  define("REV-01", "Khách hàng tiềm năng", "Doanh nghiệp vào quy trình bán hàng trong kỳ", "count", P),
  define("REV-02", "Tỷ lệ chuyển đổi khách hàng", "Khách hàng tiềm năng tiếp nhận trong kỳ đã trả tiền một đơn từ ngày đó trở đi chia khách hàng tiềm năng tiếp nhận trong kỳ", "percent", P),
  define("REV-03", "Doanh thu", "Tiền thu trong kỳ trừ tiền hoàn trong kỳ, theo ngày thu và ngày hoàn", "money", P, higher("platform")),
  define("REV-04", "Doanh thu định kỳ mỗi tháng (MRR)", "Giá trị gói VIP và gói thuê bao còn hiệu lực ngày cuối kỳ, chia số ngày của gói rồi nhân 30", "money", P),
  define("REV-05", "Doanh nghiệp trả phí", "Doanh nghiệp có đơn đã thanh toán còn hiệu lực trong kỳ", "count", P, higher("platform")),
  define("REV-06", "Doanh thu mỗi doanh nghiệp trả phí (ARPA)", "Doanh thu chia doanh nghiệp trả phí trong kỳ", "money", P),
  define("REV-07", "Tỷ lệ gia hạn", "Gói hết hạn trong kỳ được mua tiếp trong 30 ngày chia gói hết hạn trong kỳ đã qua đủ 30 ngày", "percent", P),
  define("REV-08", "Tỷ lệ rời bỏ", "Khách trả phí ngày đầu kỳ không còn trả phí ngày cuối kỳ chia khách trả phí ngày đầu kỳ", "percent", P, { levels: [], better: "lower" }),
  define("REV-09", "Chi phí có một khách hàng (CAC)", "Chi phí bán hàng và marketing đã nhập chia doanh nghiệp trả tiền lần đầu trong kỳ", "money", P, { levels: [], better: "lower" }),
  define("REV-10", "Giá trị vòng đời khách hàng (LTV)", "Doanh thu gói mỗi doanh nghiệp mỗi tháng × biên lợi nhuận gộp chia tỷ lệ rời bỏ mỗi tháng, tính trên 12 tháng", "money", P),
  define("CSM-05", "Hài lòng của doanh nghiệp", "Điểm trung bình 1 đến 5 của câu hỏi sau mỗi lượt tuyển", "score", P),
  define("CSM-06", "Hỗ trợ đúng hạn", "Yêu cầu trả lời trong 2 ngày làm việc chia yêu cầu đã đóng trong kỳ", "percent", P),
  define("PLI", "Chỉ số kết nối thị trường", `Tin mới có hồ sơ đạt trong 14 ngày đầu 40%, đủ nguồn cung 25%, ứng viên được phản hồi 35%; ${INDEX_NOTE}`, "score", P),
  define("RSI", "Chỉ số tuyển dụng thành công", `Đáp ứng nhu cầu 40%, tốc độ lấp đầy 20%, nhận việc 20%, qua thử việc 20%; ${INDEX_NOTE}`, "score", P),
  define("E2E", "Chỉ số từ trường đến việc làm", `Có chỗ thực tập 25%, hoàn thành 25%, doanh nghiệp đề xuất tuyển 20%, có việc hoặc học tiếp 30% (dùng số được tuyển trên C-Co khi còn ít kết quả sau tốt nghiệp); ${INDEX_NOTE}`, "score", P),
];
export const definitionsFor = (level: KpiLevel) => KPI_DEFINITIONS.filter((d) => d.levels.includes(level)).map(({ levels: _levels, target, ...d }) => ({ ...d, better: target?.better ?? null, can_target: !!target?.levels.includes(level) }));
export const targetable = (code: string, level: KpiLevel) => KPI_DEFINITIONS.find((d) => d.code === code && d.target?.levels.includes(level));
