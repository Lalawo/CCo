/**
 * Mẫu cho bàn làm việc tuyển sinh (ADS-15, ADS-16). Mẫu chỉ là chữ gợi ý: con số riêng của trường để trống bằng "____",
 * còn sót chỗ trống thì máy chủ chưa cho công bố.
 * Mã và tên phương thức theo Phụ lục V, Thông tư 95/2026/TT-BGDĐT:
 * https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/11/95-bgddt.signed.pdf
 */
import type { CycleDetails, MethodDraft } from "./admission-editor";

export const TEMPLATE_BLANK = "____";
export const REGULATION_URL = "https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/11/95-bgddt.signed.pdf";

export type MethodTemplate = MethodDraft & { hint: string };
export const METHOD_TEMPLATES: MethodTemplate[] = [
  {
    code: "100", name: "Sử dụng kết quả thi tốt nghiệp THPT", hint: "Phổ biến nhất, thang 30, xét theo tổ hợp môn",
    description: "Xét tổng điểm ba môn thi tốt nghiệp THPT theo tổ hợp đăng ký.", startDate: null, endDate: null,
    details: {
      scaleMaximum: 30, scoringBasis: "Tổng điểm 3 môn thi theo tổ hợp + điểm ưu tiên (nếu có)",
      conditions: "Đã tốt nghiệp THPT hoặc tương đương.\nCó kết quả thi tốt nghiệp THPT các môn thuộc tổ hợp xét tuyển.",
      threshold: "Đạt ngưỡng đầu vào do trường công bố sau khi có kết quả thi.", documents: "Đăng ký nguyện vọng trên hệ thống chung của Bộ Giáo dục và Đào tạo.",
    },
  },
  {
    code: "600", name: "Sử dụng phương thức kết hợp", hint: "Kết hợp nhiều loại điểm, tổng trọng số bằng 1",
    description: "Kết hợp điểm thi tốt nghiệp THPT, học bạ và kết quả khác theo trọng số đã công bố.", startDate: null, endDate: null,
    details: {
      scaleMaximum: 30, scoringBasis: "Tổng các điểm thành phần nhân trọng số",
      components: [{ label: "Điểm thi tốt nghiệp THPT", weight: 0.6 }, { label: "Kết quả học tập THPT (học bạ)", weight: 0.4 }],
      conditions: "Đã tốt nghiệp THPT hoặc tương đương.\nCó đủ các điểm thành phần nêu trong công thức.",
      threshold: "Đạt ngưỡng đầu vào do trường công bố.", documents: "Học bạ THPT (bản sao)\nMinh chứng thành tích hoặc chứng chỉ (nếu dùng để tính điểm)",
    },
  },
  {
    code: "402", name: "Sử dụng kết quả kỳ thi tuyển sinh của một cơ sở đào tạo", hint: "Đánh giá năng lực, đánh giá tư duy",
    description: "Xét kết quả kỳ thi đánh giá năng lực hoặc đánh giá tư duy.", startDate: null, endDate: null,
    details: {
      scaleMaximum: 1200, scoringBasis: "Tổng điểm bài thi theo thang của đơn vị tổ chức thi",
      conditions: "Đã tốt nghiệp THPT hoặc tương đương.\nCó kết quả kỳ thi còn thời hạn sử dụng.", threshold: "Tổng điểm từ ____ trở lên.", documents: "Giấy chứng nhận kết quả thi",
    },
  },
  {
    code: "401", name: "Sử dụng kết quả Kỳ thi tuyển sinh chung của các cơ sở đào tạo", hint: "Kỳ thi chung do nhiều trường tổ chức",
    description: "", startDate: null, endDate: null,
    details: { scaleMaximum: 100, scoringBasis: "Tổng điểm bài thi", conditions: "Đã tốt nghiệp THPT hoặc tương đương.\nCó kết quả kỳ thi còn thời hạn sử dụng.", threshold: "Tổng điểm từ ____ trở lên.", documents: "Giấy chứng nhận kết quả thi" },
  },
  {
    code: "403", name: "Sử dụng kết quả kỳ thi độc lập", hint: "Kỳ thi do tổ chức độc lập thực hiện",
    description: "", startDate: null, endDate: null,
    details: { scaleMaximum: 100, scoringBasis: "Tổng điểm bài thi", conditions: "Đã tốt nghiệp THPT hoặc tương đương.\nCó kết quả kỳ thi còn thời hạn sử dụng.", threshold: "Tổng điểm từ ____ trở lên.", documents: "Giấy chứng nhận kết quả thi" },
  },
  {
    code: "500", name: "Sử dụng các chứng chỉ quốc tế đủ điều kiện", hint: "SAT, ACT, A-Level, IB",
    description: "Xét chứng chỉ khảo thí quốc tế thuộc danh mục trường công nhận.", startDate: null, endDate: null,
    details: { scaleMaximum: 1600, scoringBasis: "Điểm chứng chỉ theo thang gốc", conditions: "Đã tốt nghiệp THPT hoặc tương đương.\nChứng chỉ còn hiệu lực đến ngày nộp hồ sơ.", threshold: "SAT từ ____, ACT từ ____ hoặc tương đương.", documents: "Bản sao chứng chỉ quốc tế" },
  },
  {
    code: "300", name: "Xét tuyển thẳng theo quy định của Quy chế tuyển sinh (Điều 8)", hint: "Không tính vào giới hạn số phương thức",
    description: "Dành cho thí sinh thuộc diện tuyển thẳng, ưu tiên xét tuyển.", startDate: null, endDate: null,
    details: { conditions: "Thuộc đối tượng tuyển thẳng, ưu tiên xét tuyển theo Quy chế tuyển sinh hiện hành.", documents: "Phiếu đăng ký xét tuyển thẳng\nMinh chứng thuộc diện tuyển thẳng (giải thưởng, giấy chứng nhận)" },
  },
  {
    code: "200", name: "Sử dụng kết quả học tập cấp THPT (học bạ)", hint: "Kiểm tra quy chế năm tuyển sinh trước khi dùng riêng học bạ",
    description: "Xét kết quả học tập THPT theo tổ hợp môn.", startDate: null, endDate: null,
    details: { scaleMaximum: 30, scoringBasis: "Tổng điểm trung bình 3 môn theo tổ hợp + điểm ưu tiên (nếu có)", conditions: "Đã tốt nghiệp THPT hoặc tương đương.", threshold: "Tổng điểm 3 môn từ ____ trở lên.", documents: "Học bạ THPT (bản sao)\nBằng tốt nghiệp hoặc giấy chứng nhận tốt nghiệp tạm thời" },
  },
];
/** Tuyển thẳng và cử tuyển không tính vào giới hạn số phương thức. */
export const UNCOUNTED_METHODS = ["300", "301"];

const method = (code: string): MethodDraft => {
  const { hint: _hint, ...m } = METHOD_TEMPLATES.find((t) => t.code === code)!;
  return structuredClone(m);
};
export const methodFromTemplate = method;

const DOCUMENTS = [
  { name: "Phiếu đăng ký xét tuyển (theo mẫu của trường)", required: true },
  { name: "Bằng tốt nghiệp THPT hoặc giấy chứng nhận tốt nghiệp tạm thời (bản sao)", required: true },
  { name: "Học bạ THPT (bản sao)", required: true },
  { name: "Căn cước công dân (bản sao)", required: true },
  { name: "Giấy tờ chứng nhận đối tượng ưu tiên", note: "Chỉ nộp khi thuộc diện ưu tiên", required: false },
];
const FAQS = [
  { q: "Tôi có thể đăng ký nhiều phương thức cùng lúc không?", a: "Có. Bạn được đăng ký nhiều phương thức, hệ thống xét theo thứ tự nguyện vọng và bạn trúng tuyển nguyện vọng cao nhất đủ điều kiện." },
  { q: "Học phí có thay đổi trong khóa học không?", a: "Trường công bố lộ trình học phí từng năm. Mức tăng tối đa dự kiến là ____% mỗi năm." },
  { q: "Trường có ký túc xá không?", a: "Trường có ____ chỗ ở ký túc xá, ưu tiên sinh viên năm nhất ở xa." },
];

export type CycleTemplate = { key: string; name: string; hint: string; build: (year: number) => { cycleName: string; details: CycleDetails; methods: MethodDraft[] } };
export const CYCLE_TEMPLATES: CycleTemplate[] = [
  {
    key: "university", name: "Đại học chính quy", hint: "3 phương thức, lịch xét tuyển chung, hồ sơ và 3 câu hỏi thường gặp",
    build: (year) => ({
      cycleName: `Tuyển sinh đại học chính quy ${year}`,
      methods: [method("100"), method("600"), method("300")],
      details: {
        intro: `Trường tuyển sinh đại học chính quy năm ${year} trên phạm vi cả nước. Thông tin dưới đây gồm phương thức xét tuyển, chỉ tiêu từng ngành, học phí, học bổng và lịch nhận hồ sơ.`,
        audience: "Thí sinh đã tốt nghiệp THPT hoặc trình độ tương đương.\nCó đủ sức khỏe để học tập theo quy định hiện hành.", sourcingArea: "Tuyển sinh trên phạm vi cả nước và thí sinh quốc tế.",
        tieBreak: "Khi nhiều thí sinh cùng điểm ở cuối danh sách, trường ưu tiên thí sinh có thứ tự nguyện vọng cao hơn.",
        conversionRule: "Điểm của các phương thức được quy về cùng một thang theo bảng quy đổi trường công bố cùng ngưỡng đầu vào.",
        priorityPolicy: "Áp dụng ưu tiên khu vực và ưu tiên đối tượng theo Quy chế tuyển sinh hiện hành.",
        scholarships: "Học bổng đầu vào: ____ suất, trị giá ____% học phí năm nhất cho thí sinh có điểm xét tuyển cao nhất từng ngành.\nHọc bổng khuyến khích học tập xét theo từng học kỳ.",
        milestones: [
          { label: "Trường công bố thông tin tuyển sinh" },
          { label: "Nhận hồ sơ xét tuyển thẳng" },
          year === 2027
            ? { label: "Đăng ký và điều chỉnh nguyện vọng trên hệ thống của Bộ", date: "2027-07-01", endDate: "2027-07-13", note: "Đến 16 giờ 30 ngày 13/7, theo kế hoạch chung của Bộ GD&ĐT." }
            : { label: "Đăng ký và điều chỉnh nguyện vọng trên hệ thống của Bộ" },
          year === 2027 ? { label: "Thông báo trúng tuyển đợt 1", date: "2027-08-12", note: "Sau 17 giờ, theo kế hoạch chung của Bộ GD&ĐT." } : { label: "Thông báo trúng tuyển đợt 1" },
          { label: "Xác nhận nhập học trực tuyến" },
          { label: "Làm thủ tục nhập học tại trường" },
        ],
        documents: DOCUMENTS, faqs: FAQS,
      },
    }),
  },
  {
    key: "college", name: "Cao đẳng chính quy", hint: "Xét học bạ và điểm thi, nhận hồ sơ nhiều đợt",
    build: (year) => ({
      cycleName: `Tuyển sinh cao đẳng chính quy ${year}`,
      methods: [method("200"), method("100")],
      details: {
        intro: `Trường tuyển sinh cao đẳng chính quy năm ${year}, học đi đôi với thực hành và thực tập tại doanh nghiệp.`,
        audience: "Thí sinh đã tốt nghiệp THPT hoặc trình độ tương đương.", sourcingArea: "Tuyển sinh trên phạm vi cả nước.",
        scholarships: "Học bổng đầu vào: ____ suất, trị giá ____% học phí học kỳ một.",
        milestones: [{ label: "Nhận hồ sơ đợt 1" }, { label: "Công bố kết quả đợt 1" }, { label: "Nhận hồ sơ đợt 2" }, { label: "Công bố kết quả đợt 2" }, { label: "Nhập học" }],
        documents: DOCUMENTS, faqs: FAQS.slice(1),
      },
    }),
  },
  {
    key: "transfer", name: "Liên thông, vừa làm vừa học", hint: "Dành cho người đi làm và người đã có bằng",
    build: (year) => ({
      cycleName: `Tuyển sinh liên thông, vừa làm vừa học ${year}`, methods: [],
      details: {
        intro: "Chương trình học buổi tối và cuối tuần, công nhận tín chỉ đã học.",
        audience: "Người đã có bằng trung cấp, cao đẳng hoặc đại học thuộc ngành phù hợp.", sourcingArea: "Tuyển sinh trên phạm vi cả nước.",
        milestones: [{ label: "Nhận hồ sơ" }, { label: "Xét tuyển và công bố kết quả" }, { label: "Khai giảng" }],
        documents: [
          { name: "Phiếu đăng ký dự tuyển (theo mẫu của trường)", required: true }, { name: "Bằng và bảng điểm cao nhất đã có (bản sao công chứng)", required: true },
          { name: "Căn cước công dân (bản sao)", required: true }, { name: "Giấy xác nhận công tác", note: "Nếu đăng ký hệ vừa làm vừa học", required: false },
        ],
        faqs: [{ q: "Lịch học như thế nào?", a: "Lớp học vào ____ mỗi tuần." }],
      },
    }),
  },
  { key: "blank", name: "Để trống", hint: "Tự nhập từ đầu", build: (year) => ({ cycleName: `Đợt tuyển sinh ${year}`, details: {}, methods: [] }) },
];

/** Tổ hợp hay dùng để chọn nhanh; trường vẫn nhập được mã khác. */
export const COMBINATIONS: Record<string, string> = {
  A00: "Toán, Lý, Hóa", A01: "Toán, Lý, Anh", B00: "Toán, Hóa, Sinh", B08: "Toán, Sinh, Anh", C00: "Văn, Sử, Địa", C01: "Văn, Toán, Lý", C03: "Văn, Toán, Sử", C04: "Văn, Toán, Địa",
  D01: "Toán, Văn, Anh", D07: "Toán, Hóa, Anh", D09: "Toán, Sử, Anh", D10: "Toán, Địa, Anh", D14: "Văn, Sử, Anh", D15: "Văn, Địa, Anh",
  X02: "Toán, Văn, Tin", X06: "Toán, Lý, Tin", X26: "Toán, Anh, Tin", V00: "Toán, Lý, Vẽ", V01: "Toán, Văn, Vẽ",
};

/** Giới hạn số phương thức theo quy chế từ năm 2027 (không tính tuyển thẳng, cử tuyển). Chỉ dùng để nhắc, không chặn lưu. */
export function methodLimits(year: number): { school: number; program: number } | null {
  if (year < 2027) return null;
  return { school: 5, program: year >= 2028 ? 2 : 3 };
}
