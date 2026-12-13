import { AGREE_SCALE, likertScores, rankDims, type Answers, type LikertQuiz } from "./types";

// Trắc nghiệm DISC dựa trên mô hình hành vi của William Moulton Marston.
// Câu hỏi và diễn giải là nội dung nguyên bản của CareerConnect.

const statements: [string, string][] = [
  ["D", "Tôi thích được giao những mục tiêu đầy thử thách."],
  ["I", "Tôi dễ dàng bắt chuyện và tạo thiện cảm với người mới."],
  ["S", "Tôi làm việc tốt nhất trong môi trường ổn định, ít xáo trộn."],
  ["C", "Tôi kiểm tra kỹ số liệu trước khi gửi báo cáo."],
  ["D", "Khi nhóm do dự, tôi thường là người đưa ra quyết định."],
  ["I", "Tôi thích truyền cảm hứng và khích lệ tinh thần cho đồng đội."],
  ["S", "Tôi là người lắng nghe kiên nhẫn khi đồng nghiệp cần chia sẻ."],
  ["C", "Tôi muốn hiểu rõ tiêu chuẩn và yêu cầu trước khi bắt đầu."],
  ["D", "Tôi nói thẳng vào vấn đề, không vòng vo."],
  ["I", "Tôi thích những cuộc họp sôi nổi, nhiều ý tưởng."],
  ["S", "Tôi sẵn sàng hỗ trợ để cả nhóm cùng hoàn thành công việc."],
  ["C", "Tôi thấy khó chịu khi quy trình không rõ ràng hoặc bị bỏ qua."],
  ["D", "Tôi chấp nhận rủi ro để đạt kết quả nhanh hơn."],
  ["I", "Tôi lạc quan và thường nhìn thấy mặt tích cực của vấn đề."],
  ["S", "Tôi cần thời gian để thích nghi khi có thay đổi lớn."],
  ["C", "Tôi đưa ra quyết định dựa trên dữ liệu và phân tích logic."],
  ["D", "Tôi thấy hứng khởi khi được cạnh tranh."],
  ["I", "Tôi giỏi thuyết phục người khác ủng hộ ý tưởng của mình."],
  ["S", "Tôi trung thành và gắn bó lâu dài với tập thể."],
  ["C", "Tôi đặt chất lượng và sự chính xác lên hàng đầu."],
  ["D", "Tôi không ngại đối đầu khi thấy điều gì đó cần thay đổi."],
  ["I", "Tôi thích được ghi nhận trước mọi người."],
  ["S", "Tôi tránh xung đột và tìm cách giữ hòa khí."],
  ["C", "Tôi thích làm việc độc lập với nhiệm vụ đòi hỏi sự chuyên sâu."],
];

export const DISC_QUIZ: LikertQuiz = {
  slug: "disc",
  name: "Trắc nghiệm hành vi DISC",
  menuLabel: "DISC",
  framework: "Bốn phong cách hành vi: D – Thống trị, I – Ảnh hưởng, S – Kiên định, C – Tuân thủ.",
  summary: "24 nhận định giúp bạn hiểu phong cách làm việc, giao tiếp nổi trội và cách phối hợp hiệu quả với người khác.",
  minutes: 5,
  kind: "likert",
  scaleLabels: AGREE_SCALE,
  intro: [
    {
      heading: "Mô hình DISC là gì?",
      paragraphs: [
        "DISC bắt nguồn từ nghiên cứu của nhà tâm lý học William Moulton Marston về cách con người biểu hiện cảm xúc qua hành vi. Mô hình chia hành vi thành bốn phong cách dựa trên hai trục: nhịp độ (nhanh, chủ động hay chậm, thận trọng) và trọng tâm (hướng vào công việc hay hướng vào con người).",
        "Mỗi người đều có cả bốn phong cách với mức độ khác nhau. Phong cách nổi trội cho biết cách bạn thường phản ứng trong công việc, đặc biệt khi chịu áp lực.",
      ],
      bullets: [
        "D (Dominance – Thống trị): nhanh, quyết đoán, hướng vào kết quả.",
        "I (Influence – Ảnh hưởng): nhiệt tình, cởi mở, hướng vào con người.",
        "S (Steadiness – Kiên định): điềm tĩnh, hợp tác, coi trọng sự ổn định.",
        "C (Compliance – Tuân thủ): cẩn trọng, chính xác, coi trọng chất lượng.",
      ],
    },
    { heading: "Cách làm bài", paragraphs: ["Hãy nghĩ đến cách bạn thường hành xử trong môi trường học tập hoặc làm việc, rồi chọn mức độ phù hợp cho từng nhận định."] },
  ],
  disclaimer: "DISC mô tả phong cách hành vi, không đo năng lực hay trí tuệ. Kết quả mang tính tham khảo và không nên là căn cứ duy nhất cho quyết định tuyển dụng.",
  items: statements.map(([dim, text], i) => ({ id: `d${i + 1}`, dim, text })),
};

export const DISC_ORDER = ["D", "I", "S", "C"];

export function scoreDisc(answers: Answers) {
  const scores = likertScores(DISC_QUIZ.items, answers);
  const ranked = rankDims(scores, DISC_ORDER);
  return { scores, ranked, primary: ranked[0], secondary: ranked[1] };
}

export type DiscProfile = { name: string; color: string; summary: string; strengths: string[]; watchOuts: string[]; communicate: string; motivators: string; careers: string[] };

export const DISC_PROFILES: Record<string, DiscProfile> = {
  D: { name: "Thống trị (Dominance)", color: "#c0392b", summary: "Bạn hướng đến kết quả, ra quyết định nhanh và thích kiểm soát tình huống. Thử thách khiến bạn hứng khởi.", strengths: ["Quyết đoán, dám chịu trách nhiệm", "Giải quyết vấn đề nhanh", "Thúc đẩy tiến độ"], watchOuts: ["Có thể thiếu kiên nhẫn", "Dễ bị xem là áp đặt", "Bỏ qua chi tiết và cảm xúc người khác"], communicate: "Khi làm việc với người nhóm D: nói ngắn gọn, đi thẳng vào kết quả, đưa ra lựa chọn thay vì mệnh lệnh.", motivators: "Quyền tự quyết, mục tiêu lớn, cơ hội thăng tiến.", careers: ["Quản lý, điều hành", "Kinh doanh, phát triển thị trường", "Khởi nghiệp", "Quản lý dự án"] },
  I: { name: "Ảnh hưởng (Influence)", color: "#e6a417", summary: "Bạn nhiệt tình, giao tiếp tốt và giỏi tạo cảm hứng. Bạn kết nối mọi người và mang lại năng lượng tích cực.", strengths: ["Thuyết phục, truyền cảm hứng", "Xây dựng mạng lưới quan hệ", "Sáng tạo, lạc quan"], watchOuts: ["Dễ mất tập trung vào chi tiết", "Hứa nhiều hơn khả năng làm", "Ngại công việc lặp lại"], communicate: "Khi làm việc với người nhóm I: tạo không khí thân thiện, ghi nhận ý tưởng, chốt lại cam kết bằng văn bản.", motivators: "Sự công nhận, môi trường vui vẻ, cơ hội giao lưu.", careers: ["Marketing, truyền thông", "Bán hàng, tư vấn", "Đào tạo", "Tổ chức sự kiện"] },
  S: { name: "Kiên định (Steadiness)", color: "#2e8b57", summary: "Bạn điềm tĩnh, đáng tin cậy và giỏi hỗ trợ đồng đội. Bạn tạo sự ổn định và gắn kết cho tập thể.", strengths: ["Kiên nhẫn, biết lắng nghe", "Trung thành, bền bỉ", "Làm việc nhóm tốt"], watchOuts: ["Ngại thay đổi", "Khó từ chối", "Chậm đưa ra quyết định khi bị dồn ép"], communicate: "Khi làm việc với người nhóm S: giải thích lý do thay đổi, cho thời gian thích nghi, thể hiện sự quan tâm chân thành.", motivators: "Sự ổn định, môi trường hòa hợp, được tin tưởng.", careers: ["Hành chính, nhân sự", "Chăm sóc khách hàng", "Y tế, giáo dục", "Điều phối, hỗ trợ vận hành"] },
  C: { name: "Tuân thủ (Compliance)", color: "#2f5d9e", summary: "Bạn cẩn trọng, logic và đặt chất lượng lên hàng đầu. Bạn giỏi phân tích, kiểm tra và làm việc theo tiêu chuẩn.", strengths: ["Chính xác, tỉ mỉ", "Tư duy phân tích", "Tuân thủ quy trình"], watchOuts: ["Cầu toàn, chậm ra quyết định", "Ngại rủi ro", "Có thể quá phê phán"], communicate: "Khi làm việc với người nhóm C: cung cấp dữ liệu, tiêu chuẩn rõ ràng và thời gian để xem xét.", motivators: "Tiêu chuẩn rõ, chuyên môn sâu, công việc có ý nghĩa logic.", careers: ["Kế toán, kiểm toán", "Phân tích dữ liệu", "Kỹ sư, lập trình", "Kiểm soát chất lượng"] },
};
