import type { Answers, ChoiceQuiz } from "./types";

// Bài luyện tư duy logic (IQ) gồm 20 câu nguyên bản của CareerConnect.
// Kết quả là số câu đúng và mức tham khảo, không phải chỉ số IQ đã chuẩn hóa.

export const IQ_QUIZ: ChoiceQuiz = {
  slug: "iq",
  name: "Trắc nghiệm tư duy logic (IQ)",
  menuLabel: "IQ",
  framework: "Năm nhóm năng lực tư duy: dãy số, ngôn ngữ, suy luận, tính toán và không gian.",
  summary: "20 câu hỏi tư duy trong khoảng 15 phút, có đáp án và lời giải chi tiết sau khi nộp bài.",
  minutes: 15,
  kind: "choice",
  intro: [
    {
      heading: "Bài trắc nghiệm này kiểm tra điều gì?",
      paragraphs: [
        "IQ (Intelligence Quotient – chỉ số thông minh) thường được dùng để chỉ khả năng suy luận, nhận ra quy luật và giải quyết vấn đề mới. Các bài kiểm tra IQ chuẩn được thực hiện có giám sát và so sánh kết quả với một nhóm tham chiếu lớn.",
        "Bài của CareerConnect là bài luyện tập giúp bạn làm quen với các dạng câu hỏi tư duy thường gặp trong vòng kiểm tra năng lực khi ứng tuyển. Sau khi nộp bài, bạn xem được đáp án và lời giải từng câu.",
      ],
      bullets: ["Dãy số và chữ cái: tìm quy luật", "Ngôn ngữ: quan hệ tương đồng, từ khác loại", "Suy luận: rút ra kết luận chắc chắn từ dữ kiện", "Tính toán: bài toán thực tế ngắn", "Không gian: hình khối, góc, vị trí"],
    },
    { heading: "Cách làm bài", paragraphs: ["Chọn một đáp án cho mỗi câu. Bạn nên làm liền một mạch, không dùng máy tính hay tra cứu, để kết quả phản ánh đúng khả năng hiện tại."] },
  ],
  disclaimer: "Kết quả là số câu trả lời đúng trong bài luyện tập này, không phải chỉ số IQ đã được chuẩn hóa và không dùng để chẩn đoán hay xếp loại trí tuệ.",
  items: [
    { id: "q1", topic: "Dãy số", text: "Số tiếp theo của dãy: 2, 6, 12, 20, 30, …", options: ["40", "42", "44", "36"], answer: 1, explanation: "Mỗi số bằng n × (n + 1): 1×2, 2×3, 3×4, 4×5, 5×6, nên số tiếp theo là 6×7 = 42." },
    { id: "q2", topic: "Dãy số", text: "Số tiếp theo của dãy: 3, 9, 27, 81, …", options: ["162", "324", "243", "252"], answer: 2, explanation: "Mỗi số gấp 3 lần số trước: 81 × 3 = 243." },
    { id: "q3", topic: "Dãy số", text: "Số tiếp theo của dãy: 1, 1, 2, 3, 5, 8, …", options: ["13", "11", "12", "16"], answer: 0, explanation: "Mỗi số bằng tổng hai số liền trước: 5 + 8 = 13." },
    { id: "q4", topic: "Dãy số", text: "Số tiếp theo của dãy: 5, 10, 8, 16, 14, …", options: ["26", "30", "32", "28"], answer: 3, explanation: "Quy luật xen kẽ: nhân 2 rồi trừ 2. 14 × 2 = 28." },
    { id: "q5", topic: "Dãy chữ", text: "Chữ cái tiếp theo của dãy: A, C, F, J, O, …", options: ["T", "U", "V", "S"], answer: 1, explanation: "Khoảng cách giữa các chữ tăng dần 2, 3, 4, 5, 6. O là chữ thứ 15, cộng 6 được chữ thứ 21 là U." },
    { id: "q6", topic: "Ngôn ngữ", text: "Bác sĩ với Bệnh viện giống như Giáo viên với …", options: ["Học sinh", "Bài giảng", "Trường học", "Sách vở"], answer: 2, explanation: "Quan hệ người làm nghề và nơi làm việc: giáo viên làm việc ở trường học." },
    { id: "q7", topic: "Ngôn ngữ", text: "Nóng với Lạnh giống như Cao với …", options: ["Thấp", "Rộng", "Dài", "Nặng"], answer: 0, explanation: "Quan hệ trái nghĩa: trái nghĩa của cao là thấp." },
    { id: "q8", topic: "Ngôn ngữ", text: "Từ nào khác loại với các từ còn lại?", options: ["Táo", "Cam", "Nho", "Cà rốt"], answer: 3, explanation: "Táo, cam, nho là trái cây; cà rốt là rau củ." },
    { id: "q9", topic: "Ngôn ngữ", text: "Từ nào khác loại với các từ còn lại?", options: ["Tam giác", "Hình vuông", "Khối cầu", "Hình tròn"], answer: 2, explanation: "Tam giác, hình vuông, hình tròn là hình phẳng; khối cầu là hình không gian." },
    { id: "q10", topic: "Suy luận", text: "Tất cả A là B. Một số B là C. Kết luận nào chắc chắn đúng?", options: ["Tất cả A là C", "Một số A là C", "Không A nào là C", "Chưa đủ dữ kiện để kết luận về quan hệ giữa A và C"], answer: 3, explanation: "Những B là C có thể không thuộc nhóm A, cũng có thể thuộc. Vì vậy không thể kết luận chắc chắn." },
    { id: "q11", topic: "Suy luận", text: "An cao hơn Bình. Bình cao hơn Chi. Dũng thấp hơn Chi. Ai thấp nhất?", options: ["An", "Bình", "Chi", "Dũng"], answer: 3, explanation: "Thứ tự từ cao đến thấp: An, Bình, Chi, Dũng." },
    { id: "q12", topic: "Suy luận", text: "Nếu hôm qua là thứ Sáu thì ngày kia là thứ mấy?", options: ["Chủ nhật", "Thứ Hai", "Thứ Ba", "Thứ Bảy"], answer: 1, explanation: "Hôm qua là thứ Sáu nên hôm nay là thứ Bảy. Ngày kia là hai ngày sau hôm nay: thứ Hai." },
    { id: "q13", topic: "Suy luận", text: "Nếu MEO được mã hóa thành NFP thì CHO được mã hóa thành gì?", options: ["DIP", "BGN", "DHP", "CIP"], answer: 0, explanation: "Mỗi chữ cái được thay bằng chữ cái liền sau trong bảng chữ cái: C→D, H→I, O→P." },
    { id: "q14", topic: "Tính toán", text: "Chiếc áo giá 200.000 đồng được giảm 20%, sau đó giảm tiếp 10% trên giá đã giảm. Giá cuối cùng là bao nhiêu?", options: ["140.000 đồng", "150.000 đồng", "144.000 đồng", "160.000 đồng"], answer: 2, explanation: "200.000 × 0,8 = 160.000; 160.000 × 0,9 = 144.000 đồng. Hai lần giảm không cộng thành 30%." },
    { id: "q15", topic: "Tính toán", text: "5 máy làm được 5 sản phẩm trong 5 phút. Hỏi 100 máy làm 100 sản phẩm trong bao lâu?", options: ["100 phút", "20 phút", "1 phút", "5 phút"], answer: 3, explanation: "Mỗi máy làm 1 sản phẩm trong 5 phút, nên 100 máy làm 100 sản phẩm cũng trong 5 phút." },
    { id: "q16", topic: "Tính toán", text: "Một quả bóng và một cây bút có tổng giá 11.000 đồng. Quả bóng đắt hơn cây bút 10.000 đồng. Cây bút giá bao nhiêu?", options: ["1.000 đồng", "500 đồng", "1.500 đồng", "100 đồng"], answer: 1, explanation: "Gọi giá bút là x thì bóng là x + 10.000. Ta có 2x + 10.000 = 11.000 nên x = 500 đồng." },
    { id: "q17", topic: "Tính toán", text: "Một bể nước có hai vòi. Vòi thứ nhất chảy đầy bể trong 3 giờ, vòi thứ hai trong 6 giờ. Mở cả hai vòi cùng lúc thì bao lâu đầy bể?", options: ["2 giờ", "4,5 giờ", "1,5 giờ", "3 giờ"], answer: 0, explanation: "Mỗi giờ hai vòi chảy được 1/3 + 1/6 = 1/2 bể, nên cần 2 giờ." },
    { id: "q18", topic: "Không gian", text: "Một khối lập phương được sơn đỏ toàn bộ mặt ngoài rồi cắt thành 27 khối nhỏ bằng nhau. Có bao nhiêu khối nhỏ có đúng 2 mặt được sơn?", options: ["8", "6", "12", "1"], answer: 2, explanation: "Khối có đúng 2 mặt sơn nằm ở giữa mỗi cạnh. Khối lập phương có 12 cạnh, mỗi cạnh có 1 khối như vậy." },
    { id: "q19", topic: "Không gian", text: "Đồng hồ chỉ 3 giờ 15 phút. Góc nhỏ giữa kim giờ và kim phút là bao nhiêu độ?", options: ["0°", "15°", "30°", "7,5°"], answer: 3, explanation: "Kim phút ở 90°. Kim giờ đã đi thêm 1/4 của 30° sau số 3, tức ở 97,5°. Góc giữa hai kim là 7,5°." },
    { id: "q20", topic: "Không gian", text: "Bạn đứng quay mặt về hướng Bắc, quay phải 90°, rồi quay lại phía sau (180°), rồi quay trái 90°. Bạn đang quay mặt về hướng nào?", options: ["Bắc", "Nam", "Đông", "Tây"], answer: 1, explanation: "Bắc → quay phải thành Đông → quay lại phía sau thành Tây → quay trái thành Nam." },
  ],
};

export function scoreIq(answers: Answers) {
  const correct = IQ_QUIZ.items.filter(item => answers[item.id] === item.answer).length;
  const byTopic: Record<string, { correct: number; total: number }> = {};
  for (const item of IQ_QUIZ.items) {
    byTopic[item.topic] ??= { correct: 0, total: 0 };
    byTopic[item.topic].total += 1;
    if (answers[item.id] === item.answer) byTopic[item.topic].correct += 1;
  }
  return { correct, total: IQ_QUIZ.items.length, byTopic, band: iqBand(correct) };
}

export function iqBand(correct: number): { label: string; text: string } {
  if (correct >= 18) return { label: "Rất tốt", text: "Bạn nhận ra quy luật nhanh và suy luận chặt chẽ ở hầu hết các dạng câu hỏi. Hãy thử sức với các bài kiểm tra năng lực tư duy có giới hạn thời gian để luyện tốc độ." };
  if (correct >= 14) return { label: "Tốt", text: "Bạn xử lý tốt phần lớn dạng câu hỏi. Xem lại lời giải những câu sai để nắm thêm các mẹo nhận diện quy luật." };
  if (correct >= 9) return { label: "Khá", text: "Bạn có nền tảng tư duy ổn. Luyện thêm các dạng dãy số và suy luận sẽ giúp bạn tự tin hơn trong các vòng kiểm tra năng lực." };
  return { label: "Cần luyện thêm", text: "Đừng nản lòng: các dạng câu hỏi tư duy cải thiện rõ rệt khi luyện tập đều đặn. Hãy đọc kỹ lời giải và làm lại sau vài ngày." };
}
