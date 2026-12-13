import { INTEREST_SCALE, likertScores, rankDims, type Answers, type LikertQuiz } from "./types";

// Trắc nghiệm sở thích nghề nghiệp Holland (RIASEC) theo lý thuyết của John L. Holland.
// Câu hỏi và diễn giải là nội dung nguyên bản của CareerConnect.

const statements: [string, string][] = [
  ["R", "Sửa chữa đồ điện, xe máy hoặc thiết bị trong nhà."],
  ["I", "Tìm hiểu nguyên nhân của một hiện tượng tự nhiên."],
  ["A", "Vẽ, thiết kế hoặc trang trí một không gian."],
  ["S", "Giảng giải bài cho bạn bè hoặc em nhỏ."],
  ["E", "Thuyết phục người khác ủng hộ kế hoạch của mình."],
  ["C", "Sắp xếp hồ sơ, tài liệu theo một hệ thống rõ ràng."],
  ["R", "Lắp ráp mô hình, đồ nội thất theo bản vẽ."],
  ["I", "Giải các bài toán, câu đố logic khó."],
  ["A", "Viết truyện, thơ, kịch bản hoặc bài blog."],
  ["S", "Tham gia hoạt động tình nguyện, giúp đỡ cộng đồng."],
  ["E", "Đứng ra tổ chức và điều hành một sự kiện."],
  ["C", "Nhập liệu và kiểm tra số liệu trên bảng tính."],
  ["R", "Làm vườn, chăm sóc cây trồng hoặc vật nuôi."],
  ["I", "Làm thí nghiệm trong phòng thí nghiệm."],
  ["A", "Chơi nhạc cụ, hát hoặc biểu diễn."],
  ["S", "Lắng nghe và tư vấn khi bạn bè gặp chuyện buồn."],
  ["E", "Bán một sản phẩm hoặc dịch vụ cho khách hàng."],
  ["C", "Lập ngân sách và theo dõi thu chi."],
  ["R", "Vận hành máy móc, công cụ hoặc phương tiện."],
  ["I", "Đọc sách, báo khoa học và công nghệ."],
  ["A", "Chụp ảnh, quay và dựng video."],
  ["S", "Chăm sóc người bệnh, người già hoặc trẻ nhỏ."],
  ["E", "Khởi động một dự án kinh doanh của riêng mình."],
  ["C", "Làm theo quy trình, biểu mẫu có sẵn một cách chính xác."],
  ["R", "Làm việc ngoài trời, tham gia hoạt động thể chất."],
  ["I", "Phân tích dữ liệu để tìm quy luật."],
  ["A", "Nghĩ ra ý tưởng quảng cáo hoặc chiến dịch sáng tạo."],
  ["S", "Làm việc nhóm để hỗ trợ người khác phát triển."],
  ["E", "Đàm phán để đạt được thỏa thuận có lợi."],
  ["C", "Soát lỗi chính tả, định dạng văn bản."],
  ["R", "Sử dụng phần mềm vẽ kỹ thuật hoặc thiết kế cơ khí."],
  ["I", "Viết chương trình máy tính để giải quyết một vấn đề."],
  ["A", "Thiết kế thời trang, nội thất hoặc sản phẩm."],
  ["S", "Tổ chức sinh hoạt, trò chơi cho một nhóm người."],
  ["E", "Dẫn dắt đội nhóm hướng tới mục tiêu doanh số."],
  ["C", "Quản lý kho, kiểm kê hàng hóa."],
];

export const HOLLAND_QUIZ: LikertQuiz = {
  slug: "holland",
  name: "Trắc nghiệm sở thích nghề nghiệp Holland",
  menuLabel: "Holland",
  framework: "Sáu nhóm sở thích nghề nghiệp RIASEC: Kỹ thuật, Nghiên cứu, Nghệ thuật, Xã hội, Quản lý, Nghiệp vụ.",
  summary: "36 hoạt động quen thuộc giúp bạn tìm ra mã Holland ba chữ cái và các ngành nghề phù hợp với sở thích.",
  minutes: 6,
  kind: "likert",
  scaleLabels: INTEREST_SCALE,
  intro: [
    {
      heading: "Lý thuyết Holland là gì?",
      paragraphs: [
        "Nhà tâm lý học John L. Holland cho rằng con người làm việc hiệu quả và hài lòng hơn khi môi trường nghề nghiệp phù hợp với sở thích của họ. Ông chia sở thích và môi trường nghề nghiệp thành sáu nhóm, viết tắt là RIASEC.",
        "Mỗi người thường có ba nhóm nổi trội nhất, ghép lại thành mã Holland (ví dụ: IAS, ESC). Mã này giúp bạn khoanh vùng các ngành học và nghề nghiệp đáng tìm hiểu.",
      ],
      bullets: [
        "R – Realistic (Kỹ thuật): thích làm việc với máy móc, công cụ, vật thể, hoạt động ngoài trời.",
        "I – Investigative (Nghiên cứu): thích quan sát, phân tích, giải quyết vấn đề bằng tư duy.",
        "A – Artistic (Nghệ thuật): thích sáng tạo, tự do biểu đạt, làm việc không theo khuôn mẫu.",
        "S – Social (Xã hội): thích giúp đỡ, giảng dạy, chăm sóc và làm việc với con người.",
        "E – Enterprising (Quản lý): thích lãnh đạo, thuyết phục, kinh doanh và chấp nhận rủi ro.",
        "C – Conventional (Nghiệp vụ): thích công việc có trật tự, số liệu, quy trình rõ ràng.",
      ],
    },
    { heading: "Cách làm bài", paragraphs: ["Đánh giá mức độ bạn thích từng hoạt động, không cần quan tâm bạn đã làm giỏi hay chưa. Chỉ cần nghĩ: nếu được làm việc này thường xuyên, bạn có thấy hứng thú không?"] },
  ],
  disclaimer: "Kết quả cho biết xu hướng sở thích, không đo năng lực và không thay thế tư vấn hướng nghiệp chuyên sâu. Hãy kết hợp với điểm mạnh, giá trị và cơ hội thực tế khi chọn ngành.",
  items: statements.map(([dim, text], i) => ({ id: `h${i + 1}`, dim, text })),
};

export const HOLLAND_ORDER = ["R", "I", "A", "S", "E", "C"];

export function scoreHolland(answers: Answers) {
  const scores = likertScores(HOLLAND_QUIZ.items, answers);
  const ranked = rankDims(scores, HOLLAND_ORDER);
  return { scores, ranked, code: ranked.slice(0, 3).join("") };
}

export type HollandProfile = { name: string; english: string; color: string; summary: string; traits: string[]; environments: string; careers: string[]; majors: string[] };

export const HOLLAND_PROFILES: Record<string, HollandProfile> = {
  R: { name: "Kỹ thuật", english: "Realistic", color: "#8a5a2b", summary: "Bạn thích làm việc bằng tay, với máy móc, công cụ hoặc thiên nhiên. Bạn coi trọng kết quả cụ thể, thực tế.", traits: ["Thực tế, thẳng thắn", "Khéo tay, bền bỉ", "Thích hoạt động thể chất"], environments: "Xưởng sản xuất, công trường, phòng kỹ thuật, nông trại, môi trường ngoài trời.", careers: ["Kỹ sư cơ khí, điện, xây dựng", "Kỹ thuật viên ô tô", "Lập trình nhúng, IoT", "Nông nghiệp công nghệ cao", "Kiến trúc cảnh quan"], majors: ["Kỹ thuật cơ khí", "Kỹ thuật điện – điện tử", "Kỹ thuật xây dựng", "Công nghệ ô tô", "Nông học"] },
  I: { name: "Nghiên cứu", english: "Investigative", color: "#2f5d9e", summary: "Bạn tò mò, thích tìm hiểu và giải quyết vấn đề bằng phân tích. Bạn bị cuốn hút bởi câu hỏi “tại sao”.", traits: ["Tư duy logic", "Độc lập", "Ham học hỏi"], environments: "Phòng nghiên cứu, phòng thí nghiệm, nhóm phát triển công nghệ, môi trường học thuật.", careers: ["Nhà khoa học dữ liệu", "Kỹ sư phần mềm", "Dược sĩ, bác sĩ", "Nhà nghiên cứu sinh học", "Chuyên viên phân tích tài chính"], majors: ["Khoa học máy tính", "Khoa học dữ liệu", "Y khoa, dược học", "Công nghệ sinh học", "Toán – thống kê"] },
  A: { name: "Nghệ thuật", english: "Artistic", color: "#8e44ad", summary: "Bạn giàu trí tưởng tượng, thích sáng tạo và thể hiện bản thân. Bạn làm tốt nhất khi không bị gò bó.", traits: ["Sáng tạo", "Nhạy cảm, có óc thẩm mỹ", "Độc lập, phá cách"], environments: "Studio, agency sáng tạo, tòa soạn, nhà hát, môi trường làm việc linh hoạt.", careers: ["Thiết kế đồ họa, UI/UX", "Biên tập, sáng tạo nội dung", "Kiến trúc sư", "Đạo diễn, quay dựng", "Nhạc sĩ, diễn viên"], majors: ["Thiết kế đồ họa", "Kiến trúc", "Báo chí – truyền thông", "Ngôn ngữ", "Nghệ thuật biểu diễn"] },
  S: { name: "Xã hội", english: "Social", color: "#2e8b57", summary: "Bạn thích giúp đỡ, giảng dạy và kết nối với người khác. Bạn cảm thấy ý nghĩa khi tạo ra thay đổi tích cực cho cộng đồng.", traits: ["Thân thiện, đồng cảm", "Giao tiếp tốt", "Kiên nhẫn"], environments: "Trường học, bệnh viện, tổ chức xã hội, bộ phận nhân sự, chăm sóc khách hàng.", careers: ["Giáo viên, giảng viên", "Chuyên viên tư vấn tâm lý", "Điều dưỡng", "Chuyên viên nhân sự, đào tạo", "Công tác xã hội"], majors: ["Sư phạm", "Tâm lý học", "Điều dưỡng", "Công tác xã hội", "Quản trị nhân lực"] },
  E: { name: "Quản lý", english: "Enterprising", color: "#c0392b", summary: "Bạn năng động, tự tin và thích dẫn dắt người khác. Bạn hứng thú với kinh doanh, cạnh tranh và tạo ảnh hưởng.", traits: ["Tham vọng, quyết đoán", "Thuyết phục", "Dám chấp nhận rủi ro"], environments: "Doanh nghiệp, công ty khởi nghiệp, bộ phận kinh doanh, môi trường cạnh tranh.", careers: ["Quản lý kinh doanh", "Chuyên viên marketing", "Luật sư", "Nhà khởi nghiệp", "Quản lý dự án"], majors: ["Quản trị kinh doanh", "Marketing", "Luật kinh tế", "Kinh doanh quốc tế", "Quản trị khách sạn – du lịch"] },
  C: { name: "Nghiệp vụ", english: "Conventional", color: "#5d6d7e", summary: "Bạn chu đáo, chính xác và thích làm việc có trật tự. Bạn làm tốt với dữ liệu, con số và quy trình.", traits: ["Cẩn thận, có tổ chức", "Đáng tin cậy", "Kiên trì với chi tiết"], environments: "Văn phòng, ngân hàng, phòng kế toán, cơ quan hành chính, bộ phận vận hành.", careers: ["Kế toán, kiểm toán", "Chuyên viên ngân hàng", "Thư ký, trợ lý hành chính", "Chuyên viên logistics", "Quản trị cơ sở dữ liệu"], majors: ["Kế toán", "Tài chính – ngân hàng", "Hệ thống thông tin quản lý", "Logistics", "Quản trị văn phòng"] },
};
