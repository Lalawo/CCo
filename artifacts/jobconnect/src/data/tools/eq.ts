import { AGREE_SCALE, likertScores, rankDims, type Answers, type LikertQuiz } from "./types";

// Trắc nghiệm trí tuệ cảm xúc (EQ) theo năm thành phần phổ biến của Daniel Goleman.
// Câu hỏi và diễn giải là nội dung nguyên bản của CareerConnect.

const statements: [string, string, boolean?][] = [
  ["awareness", "Tôi gọi tên được cảm xúc của mình khi nó xuất hiện (bực bội, lo lắng, hào hứng…)."],
  ["regulation", "Khi tức giận, tôi đợi bình tĩnh lại rồi mới trả lời."],
  ["motivation", "Tôi vẫn cố gắng hoàn thành mục tiêu dù gặp thất bại ban đầu."],
  ["empathy", "Tôi nhận ra khi đồng nghiệp đang buồn dù họ không nói ra."],
  ["social", "Tôi dễ dàng xây dựng mối quan hệ tốt với người mới."],
  ["awareness", "Tôi thường không hiểu vì sao mình lại phản ứng mạnh như vậy.", true],
  ["regulation", "Tôi hay nói hoặc làm điều khiến mình hối hận khi đang căng thẳng.", true],
  ["motivation", "Tôi tự đặt ra tiêu chuẩn cao cho công việc mà không cần ai nhắc."],
  ["empathy", "Tôi cố hiểu hoàn cảnh của người khác trước khi phán xét."],
  ["social", "Tôi có thể giúp hai người đang bất đồng tìm được điểm chung."],
  ["awareness", "Tôi biết rõ điểm mạnh và điểm yếu của bản thân."],
  ["regulation", "Tôi thích nghi khá nhanh khi kế hoạch bị thay đổi."],
  ["motivation", "Tôi thường bỏ cuộc khi công việc trở nên khó khăn.", true],
  ["empathy", "Tôi lắng nghe trọn vẹn mà không vội ngắt lời người khác."],
  ["social", "Tôi ngại đưa ra góp ý vì sợ làm mất lòng người khác.", true],
  ["awareness", "Tôi nhận ra tâm trạng của mình ảnh hưởng thế nào đến công việc."],
  ["regulation", "Tôi giữ được sự tập trung ngay cả khi bị áp lực về thời hạn."],
  ["motivation", "Tôi nhìn thấy cơ hội học hỏi trong những lần mắc sai lầm."],
  ["empathy", "Tôi thấy khó đặt mình vào vị trí của người có quan điểm khác.", true],
  ["social", "Tôi truyền đạt ý kiến rõ ràng và thuyết phục trong nhóm."],
  ["awareness", "Tôi đón nhận phản hồi về bản thân mà không thấy bị tấn công."],
  ["regulation", "Tôi có cách lành mạnh để giải tỏa căng thẳng (vận động, trò chuyện, nghỉ ngơi…)."],
  ["motivation", "Tôi lạc quan về khả năng cải thiện tình hình trong tương lai."],
  ["empathy", "Tôi để ý đến ngôn ngữ cơ thể và giọng nói của người đối diện."],
  ["social", "Tôi giải quyết xung đột bằng cách trao đổi thẳng thắn, tôn trọng."],
];

export const EQ_QUIZ: LikertQuiz = {
  slug: "eq",
  name: "Trắc nghiệm trí tuệ cảm xúc (EQ)",
  menuLabel: "EQ",
  framework: "Năm thành phần: Tự nhận thức, Tự điều chỉnh, Động lực nội tại, Đồng cảm, Kỹ năng xã hội.",
  summary: "25 nhận định giúp bạn tự đánh giá khả năng nhận biết, quản lý cảm xúc và xây dựng quan hệ trong công việc.",
  minutes: 5,
  kind: "likert",
  scaleLabels: AGREE_SCALE,
  intro: [
    {
      heading: "Trí tuệ cảm xúc là gì?",
      paragraphs: [
        "Trí tuệ cảm xúc (EQ – Emotional Quotient) là khả năng nhận biết, hiểu và điều tiết cảm xúc của bản thân, đồng thời thấu hiểu và ứng xử khéo léo với cảm xúc của người khác. Khái niệm được Peter Salovey và John Mayer đề xuất, sau đó phổ biến rộng rãi qua các tác phẩm của Daniel Goleman.",
        "Trong công việc, EQ ảnh hưởng đến cách bạn làm việc nhóm, xử lý áp lực, đón nhận phản hồi và dẫn dắt người khác. Khác với nhiều đặc điểm tính cách, EQ có thể rèn luyện và cải thiện theo thời gian.",
      ],
      bullets: [
        "Tự nhận thức: hiểu cảm xúc, điểm mạnh, điểm yếu của mình.",
        "Tự điều chỉnh: kiểm soát phản ứng bốc đồng, thích nghi với thay đổi.",
        "Động lực nội tại: theo đuổi mục tiêu vì giá trị bên trong, bền bỉ trước khó khăn.",
        "Đồng cảm: thấu hiểu cảm xúc và góc nhìn của người khác.",
        "Kỹ năng xã hội: giao tiếp, thuyết phục, hợp tác và giải quyết xung đột.",
      ],
    },
    { heading: "Cách làm bài", paragraphs: ["Một số câu được viết theo chiều ngược lại để kết quả khách quan hơn. Hãy trả lời trung thực theo hành vi thường ngày của bạn."] },
  ],
  disclaimer: "Đây là bài tự đánh giá tham khảo, không phải thang đo EQ đã chuẩn hóa và không dùng để chẩn đoán tâm lý.",
  items: statements.map(([dim, text, reverse], i) => ({ id: `q${i + 1}`, dim, text, reverse })),
};

export const EQ_ORDER = ["awareness", "regulation", "motivation", "empathy", "social"];

export const EQ_COMPONENTS: Record<string, { name: string; high: string; tips: string[] }> = {
  awareness: { name: "Tự nhận thức", high: "Bạn hiểu rõ cảm xúc và giới hạn của mình, nên ít bị bất ngờ trước phản ứng của bản thân.", tips: ["Ghi nhật ký cảm xúc 5 phút mỗi tối", "Hỏi một người tin cậy về điểm mạnh, điểm yếu của bạn", "Tạm dừng và gọi tên cảm xúc trước khi phản hồi"] },
  regulation: { name: "Tự điều chỉnh", high: "Bạn giữ được bình tĩnh dưới áp lực và thích nghi tốt khi tình huống thay đổi.", tips: ["Áp dụng quy tắc chờ 10 giây trước khi trả lời khi bực bội", "Chia nhỏ công việc lớn để giảm căng thẳng", "Duy trì thói quen ngủ đủ và vận động"] },
  motivation: { name: "Động lực nội tại", high: "Bạn bền bỉ theo đuổi mục tiêu và nhìn thất bại như một phần của quá trình học hỏi.", tips: ["Viết ra lý do cá nhân phía sau mỗi mục tiêu", "Ghi nhận các tiến bộ nhỏ hằng tuần", "Biến thất bại thành câu hỏi: lần sau mình sẽ làm khác điều gì?"] },
  empathy: { name: "Đồng cảm", high: "Bạn nhạy bén với cảm xúc và nhu cầu của người khác, giúp họ cảm thấy được lắng nghe.", tips: ["Luyện lắng nghe chủ động: tóm tắt lại ý người nói trước khi đáp", "Đặt câu hỏi mở thay vì đưa lời khuyên ngay", "Quan sát ngôn ngữ cơ thể trong các cuộc trò chuyện"] },
  social: { name: "Kỹ năng xã hội", high: "Bạn giao tiếp hiệu quả, xây dựng quan hệ tốt và giải quyết bất đồng một cách xây dựng.", tips: ["Tập góp ý theo cấu trúc: sự việc – tác động – đề xuất", "Chủ động kết nối với một đồng nghiệp mới mỗi tuần", "Tham gia điều phối một hoạt động nhóm nhỏ"] },
};

export function scoreEq(answers: Answers) {
  const scores = likertScores(EQ_QUIZ.items, answers);
  const ranked = rankDims(scores, EQ_ORDER);
  const overall = Math.round(EQ_ORDER.reduce((s, d) => s + (scores[d] ?? 0), 0) / EQ_ORDER.length);
  return { scores, ranked, overall, band: eqBand(overall) };
}

export function eqBand(overall: number): { label: string; text: string } {
  if (overall >= 80) return { label: "Rất cao", text: "Bạn có nền tảng trí tuệ cảm xúc vững vàng. Hãy dùng thế mạnh này để hỗ trợ và dẫn dắt người khác." };
  if (overall >= 65) return { label: "Cao", text: "Bạn quản lý cảm xúc và các mối quan hệ khá tốt. Tập trung vào thành phần thấp nhất để phát triển cân bằng hơn." };
  if (overall >= 45) return { label: "Trung bình", text: "Bạn có những điểm mạnh rõ ràng nhưng vẫn còn tình huống khiến cảm xúc chi phối. Các gợi ý bên dưới giúp bạn cải thiện từng bước." };
  return { label: "Cần phát triển", text: "EQ hoàn toàn có thể rèn luyện. Bắt đầu với thói quen nhỏ như gọi tên cảm xúc và tạm dừng trước khi phản ứng." };
}
