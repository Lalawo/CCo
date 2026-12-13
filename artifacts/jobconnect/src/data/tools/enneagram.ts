import { AGREE_SCALE, likertScores, rankDims, type Answers, type LikertQuiz } from "./types";

// Trắc nghiệm Enneagram: 9 nhóm tính cách. Câu hỏi và diễn giải là nội dung nguyên bản của CareerConnect.

const statements: [string, string][] = [
  ["1", "Tôi khó chịu khi thấy việc được làm qua loa, thiếu chuẩn mực."],
  ["2", "Tôi thấy vui nhất khi được người khác cần đến."],
  ["3", "Tôi đặt mục tiêu rõ ràng và muốn được ghi nhận khi đạt được."],
  ["4", "Tôi thường cảm thấy mình khác biệt so với số đông."],
  ["5", "Tôi muốn hiểu thật kỹ một vấn đề trước khi hành động."],
  ["6", "Tôi hay nghĩ trước đến các rủi ro có thể xảy ra."],
  ["7", "Tôi luôn có sẵn nhiều kế hoạch vui chơi, trải nghiệm mới."],
  ["8", "Tôi thẳng thắn đứng ra bảo vệ người yếu thế hoặc quan điểm của mình."],
  ["9", "Tôi sẵn sàng nhường nhịn để giữ không khí êm đẹp."],
  ["1", "Tôi có một tiếng nói bên trong luôn nhắc tôi phải làm đúng."],
  ["2", "Tôi dễ nhận ra người khác đang cần gì, kể cả khi họ chưa nói."],
  ["3", "Tôi điều chỉnh hình ảnh của mình cho phù hợp với từng môi trường."],
  ["4", "Cảm xúc của tôi sâu sắc và thay đổi nhiều hơn người khác."],
  ["5", "Tôi cần nhiều thời gian riêng để nạp lại năng lượng và suy nghĩ."],
  ["6", "Tôi coi trọng sự ổn định và những người, tổ chức đáng tin cậy."],
  ["7", "Tôi không thích bị gò bó vào một lựa chọn duy nhất."],
  ["8", "Tôi thích nắm quyền kiểm soát tình huống hơn là để người khác quyết."],
  ["9", "Tôi thường khó xác định điều mình thật sự muốn."],
  ["1", "Tôi tự phê bình bản thân khá nghiêm khắc khi mắc lỗi."],
  ["2", "Tôi thấy khó khăn khi phải nhờ người khác giúp mình."],
  ["3", "Tôi làm việc rất hăng say khi có thành tích để hướng tới."],
  ["4", "Tôi trân trọng sự chân thật, kể cả khi điều đó buồn bã."],
  ["5", "Tôi thích quan sát hơn là trở thành trung tâm của sự chú ý."],
  ["6", "Tôi thường hỏi ý kiến người khác trước khi ra quyết định quan trọng."],
  ["7", "Tôi nhanh chóng chuyển sang việc khác khi thấy nhàm chán."],
  ["8", "Tôi không ngại đối đầu khi cần thiết."],
  ["9", "Tôi dễ chấp nhận nhiều quan điểm khác nhau."],
  ["1", "Tôi thích sự ngăn nắp, rõ ràng và có trật tự."],
  ["2", "Tôi hay đặt nhu cầu của người khác lên trước nhu cầu của mình."],
  ["3", "Tôi lo lắng khi bị người khác nhìn nhận là thất bại."],
  ["4", "Tôi muốn thể hiện bản sắc riêng qua công việc và phong cách sống."],
  ["5", "Tôi tiết kiệm năng lượng, thời gian và không thích bị đòi hỏi quá nhiều."],
  ["6", "Tôi trung thành với nhóm và những cam kết đã đưa ra."],
  ["7", "Tôi luôn nhìn vào mặt tích cực, kể cả khi gặp khó khăn."],
  ["8", "Người khác thấy tôi mạnh mẽ, đôi khi hơi áp đảo."],
  ["9", "Tôi thường trì hoãn những việc có thể gây xung đột."],
];

export const ENNEAGRAM_QUIZ: LikertQuiz = {
  slug: "enneagram",
  name: "Trắc nghiệm tính cách Enneagram",
  menuLabel: "Enneagram",
  framework: "Chín nhóm tính cách, mỗi nhóm gắn với một động lực cốt lõi và một nỗi sợ sâu thẳm.",
  summary: "36 nhận định giúp bạn nhận ra động lực bên trong đang chi phối cách bạn suy nghĩ, cảm nhận và hành động.",
  minutes: 7,
  kind: "likert",
  scaleLabels: AGREE_SCALE,
  intro: [
    {
      heading: "Enneagram là gì?",
      paragraphs: [
        "Enneagram (đọc là en-nê-a-gram) là mô hình mô tả chín nhóm tính cách được sắp xếp trên một hình chín cánh. Khác với các mô hình tập trung vào hành vi bên ngoài, Enneagram chú ý đến động lực bên trong: điều mỗi người khao khát nhất và điều họ sợ nhất.",
        "Hiểu nhóm Enneagram của mình giúp bạn nhận ra thói quen phản ứng khi căng thẳng, điều thật sự khiến bạn có động lực, và cách phát triển cân bằng hơn trong công việc lẫn các mối quan hệ.",
      ],
    },
    { heading: "Cách làm bài", paragraphs: ["Với mỗi nhận định, chọn mức độ đúng với bạn trong phần lớn cuộc sống, đặc biệt là từ khi trưởng thành. Kết quả cho thấy nhóm nổi trội nhất cùng mức độ của cả chín nhóm."] },
  ],
  disclaimer: "Kết quả mang tính tham khảo để tự phản tư. Enneagram không phải công cụ chẩn đoán tâm lý và không nên dùng để đánh giá ứng viên.",
  items: statements.map(([dim, text], i) => ({ id: `e${i + 1}`, dim, text })),
};

export const ENNEAGRAM_ORDER = ["1", "2", "3", "4", "5", "6", "7", "8", "9"];

export function scoreEnneagram(answers: Answers) {
  const scores = likertScores(ENNEAGRAM_QUIZ.items, answers);
  const ranked = rankDims(scores, ENNEAGRAM_ORDER);
  return { scores, ranked, primary: ranked[0], wingCandidates: wings(ranked[0]).sort((a, b) => scores[b] - scores[a]) };
}

function wings(type: string): string[] {
  const n = Number(type);
  return [String(n === 1 ? 9 : n - 1), String(n === 9 ? 1 : n + 1)];
}

export type EnneagramProfile = { name: string; coreDesire: string; coreFear: string; summary: string; strengths: string[]; growth: string[]; atWork: string };

export const ENNEAGRAM_PROFILES: Record<string, EnneagramProfile> = {
  "1": { name: "Người cầu toàn", coreDesire: "Sống đúng đắn, tốt đẹp và có giá trị.", coreFear: "Trở nên sai trái, hư hỏng hoặc thiếu chuẩn mực.", summary: "Bạn có lương tâm nghề nghiệp cao, luôn muốn cải thiện mọi thứ cho tốt hơn và giữ đúng nguyên tắc.", strengths: ["Chính trực, đáng tin", "Tỉ mỉ, đặt tiêu chuẩn cao", "Có trách nhiệm với cộng đồng"], growth: ["Chấp nhận rằng “đủ tốt” đôi khi là đủ", "Bớt tự trách khi mắc lỗi", "Cho phép mình nghỉ ngơi và vui chơi"], atWork: "Phù hợp với vai trò kiểm soát chất lượng, pháp chế, kiểm toán, biên tập, quản lý quy trình." },
  "2": { name: "Người giúp đỡ", coreDesire: "Được yêu thương và cảm thấy mình có ích.", coreFear: "Không được ai cần đến hoặc không được yêu quý.", summary: "Bạn ấm áp, hào phóng và giỏi xây dựng mối quan hệ. Bạn thường là người đầu tiên đưa tay giúp đỡ.", strengths: ["Đồng cảm, chu đáo", "Giỏi kết nối con người", "Tận tâm hỗ trợ"], growth: ["Nhận ra và nói ra nhu cầu của bản thân", "Biết nói không khi quá tải", "Giúp đỡ mà không chờ được đáp lại"], atWork: "Phù hợp với nhân sự, chăm sóc khách hàng, giáo dục, y tế, công tác xã hội." },
  "3": { name: "Người thành đạt", coreDesire: "Thành công, có giá trị và được ngưỡng mộ.", coreFear: "Trở nên vô dụng, thất bại trong mắt người khác.", summary: "Bạn năng động, hướng đến mục tiêu và biết cách thể hiện bản thân hiệu quả. Bạn truyền động lực cho người xung quanh.", strengths: ["Định hướng kết quả", "Thích nghi nhanh", "Tự tin, có sức thuyết phục"], growth: ["Tách giá trị bản thân khỏi thành tích", "Chú ý đến cảm xúc thật của mình", "Dành thời gian cho các mối quan hệ"], atWork: "Phù hợp với kinh doanh, marketing, quản lý, khởi nghiệp, các vai trò có KPI rõ ràng." },
  "4": { name: "Người cá tính", coreDesire: "Tìm ra bản sắc riêng và ý nghĩa của bản thân.", coreFear: "Không có bản sắc, trở nên tầm thường.", summary: "Bạn sâu sắc, giàu cảm xúc và có óc thẩm mỹ. Bạn muốn sống chân thật với chính mình.", strengths: ["Sáng tạo, độc đáo", "Thấu hiểu nỗi đau của người khác", "Chân thành"], growth: ["Bớt so sánh mình với người khác", "Trân trọng những điều bình thường", "Hành động dù cảm xúc chưa sẵn sàng"], atWork: "Phù hợp với thiết kế, nghệ thuật, viết lách, tư vấn, xây dựng thương hiệu." },
  "5": { name: "Người quan sát", coreDesire: "Hiểu biết sâu và đủ năng lực.", coreFear: "Bất lực, thiếu hiểu biết, bị cạn kiệt.", summary: "Bạn điềm tĩnh, ham học và có khả năng tập trung cao. Bạn thích tìm hiểu đến tận gốc vấn đề.", strengths: ["Phân tích sâu", "Khách quan", "Tự chủ, độc lập"], growth: ["Chia sẻ suy nghĩ và cảm xúc nhiều hơn", "Hành động trước khi chắc chắn tuyệt đối", "Tham gia vào nhóm thay vì chỉ quan sát"], atWork: "Phù hợp với nghiên cứu, công nghệ, phân tích dữ liệu, kỹ thuật, học thuật." },
  "6": { name: "Người trung thành", coreDesire: "Có sự an toàn và chỗ dựa vững chắc.", coreFear: "Bị bỏ rơi, không có ai hỗ trợ.", summary: "Bạn có trách nhiệm, chu đáo và đáng tin cậy. Bạn giỏi dự đoán vấn đề và chuẩn bị phương án dự phòng.", strengths: ["Trung thành với tập thể", "Nhìn ra rủi ro sớm", "Chăm chỉ, có tổ chức"], growth: ["Tin vào phán đoán của chính mình", "Phân biệt lo lắng và rủi ro thật", "Chấp nhận sự không chắc chắn"], atWork: "Phù hợp với quản trị rủi ro, an toàn, vận hành, pháp chế, kiểm thử phần mềm." },
  "7": { name: "Người nhiệt huyết", coreDesire: "Được tự do, hạnh phúc và có nhiều trải nghiệm.", coreFear: "Bị mắc kẹt trong đau khổ hoặc thiếu thốn.", summary: "Bạn lạc quan, nhiều năng lượng và đầy ý tưởng. Bạn mang lại niềm vui và sự mới mẻ cho tập thể.", strengths: ["Sáng tạo, đa năng", "Lạc quan, tích cực", "Học nhanh nhiều lĩnh vực"], growth: ["Theo đuổi việc đến cùng", "Đối diện cảm xúc khó chịu thay vì né tránh", "Tập trung vào ít mục tiêu hơn"], atWork: "Phù hợp với sáng tạo nội dung, sự kiện, du lịch, khởi nghiệp, phát triển kinh doanh." },
  "8": { name: "Người thách thức", coreDesire: "Tự chủ và bảo vệ bản thân, người thân.", coreFear: "Bị kiểm soát hoặc tổn thương.", summary: "Bạn mạnh mẽ, quyết đoán và dám chịu trách nhiệm. Bạn đứng ra bảo vệ lẽ phải và người của mình.", strengths: ["Lãnh đạo tự nhiên", "Dứt khoát, dám làm", "Bảo vệ người khác"], growth: ["Lắng nghe trước khi phản ứng", "Cho phép mình thể hiện sự mềm mỏng", "Chia sẻ quyền kiểm soát"], atWork: "Phù hợp với quản lý điều hành, khởi nghiệp, luật sư, bán hàng doanh nghiệp, xử lý khủng hoảng." },
  "9": { name: "Người hòa bình", coreDesire: "Bình yên bên trong và hòa hợp với mọi người.", coreFear: "Mất kết nối, xung đột và chia rẽ.", summary: "Bạn điềm đạm, dễ chịu và có khả năng hòa giải. Bạn nhìn thấy điểm hợp lý trong nhiều quan điểm.", strengths: ["Kiên nhẫn, bao dung", "Hòa giải xung đột", "Tạo sự ổn định cho nhóm"], growth: ["Lên tiếng cho ý kiến của mình", "Xác định ưu tiên rõ ràng", "Tránh trì hoãn việc quan trọng"], atWork: "Phù hợp với hòa giải, tư vấn, nhân sự, hỗ trợ khách hàng, điều phối dự án." },
};
