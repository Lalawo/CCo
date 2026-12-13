import type { Answers, PairQuiz } from "./types";

// Trắc nghiệm 16 nhóm tính cách dựa trên khung bốn cặp xu hướng của Carl Jung, được phổ biến qua mô hình MBTI.
// Câu hỏi và mô tả là nội dung nguyên bản của CareerConnect; đây không phải bài MBTI® chính thức.

export const MBTI_QUIZ: PairQuiz = {
  slug: "mbti",
  name: "Trắc nghiệm 16 nhóm tính cách (khung MBTI)",
  menuLabel: "MBTI",
  framework: "Bốn cặp xu hướng tâm lý: Hướng ngoại – Hướng nội, Giác quan – Trực giác, Lý trí – Cảm xúc, Nguyên tắc – Linh hoạt.",
  summary: "32 cặp lựa chọn giúp bạn biết mình nghiêng về phía nào trong bốn cặp xu hướng và thuộc nhóm nào trong 16 nhóm tính cách.",
  minutes: 8,
  kind: "pair",
  intro: [
    {
      heading: "Bài trắc nghiệm này đo điều gì?",
      paragraphs: [
        "Mô hình 16 nhóm tính cách bắt nguồn từ lý thuyết các kiểu tâm lý của nhà tâm lý học Carl Jung và được hai mẹ con Katharine Briggs, Isabel Myers phát triển thành bộ chỉ báo MBTI. Mô hình mô tả bốn cặp xu hướng, mỗi người thường nghiêng về một phía trong mỗi cặp.",
        "Kết quả không nói bạn giỏi hay kém. Nó gợi ý cách bạn thường nạp năng lượng, tiếp nhận thông tin, ra quyết định và sắp xếp cuộc sống để bạn hiểu mình và chọn môi trường làm việc phù hợp hơn.",
      ],
      bullets: [
        "E – Hướng ngoại / I – Hướng nội: bạn nạp năng lượng từ thế giới bên ngoài hay từ không gian riêng.",
        "S – Giác quan / N – Trực giác: bạn chú ý đến dữ kiện cụ thể hay đến ý nghĩa, khả năng phía sau.",
        "T – Lý trí / F – Cảm xúc: khi quyết định, bạn ưu tiên logic khách quan hay giá trị và con người.",
        "J – Nguyên tắc / P – Linh hoạt: bạn thích kế hoạch rõ ràng hay giữ các lựa chọn mở.",
      ],
    },
    {
      heading: "Cách làm bài",
      paragraphs: ["Mỗi câu có hai mô tả. Chọn mô tả gần với bạn hơn trong đa số tình huống, không phải điều bạn mong muốn mình trở thành. Đừng suy nghĩ quá lâu: phản ứng đầu tiên thường chính xác nhất."],
    },
  ],
  disclaimer: "Đây là bài tự đánh giá tham khảo do CareerConnect biên soạn dựa trên khung lý thuyết công khai, không phải bài MBTI® chính thức và không dùng để chẩn đoán tâm lý hay quyết định tuyển dụng.",
  items: [
    { id: "m1", a: { text: "Sau một tuần bận rộn, tôi muốn gặp gỡ bạn bè để lấy lại năng lượng.", dim: "E" }, b: { text: "Sau một tuần bận rộn, tôi muốn có thời gian một mình để hồi phục.", dim: "I" } },
    { id: "m2", a: { text: "Tôi hay tập trung vào những gì đang thực sự diễn ra.", dim: "S" }, b: { text: "Tôi hay nghĩ đến những gì có thể xảy ra tiếp theo.", dim: "N" } },
    { id: "m3", a: { text: "Khi góp ý, tôi nói thẳng vấn đề để việc được sửa nhanh.", dim: "T" }, b: { text: "Khi góp ý, tôi cân nhắc cách nói để người nghe dễ tiếp nhận.", dim: "F" } },
    { id: "m4", a: { text: "Tôi thấy thoải mái khi lịch trình đã được chốt trước.", dim: "J" }, b: { text: "Tôi thích để ngỏ lịch trình để tùy cơ ứng biến.", dim: "P" } },
    { id: "m5", a: { text: "Tôi thường suy nghĩ kỹ rồi mới phát biểu trong cuộc họp.", dim: "I" }, b: { text: "Tôi thường vừa nói vừa nghĩ để làm rõ ý tưởng.", dim: "E" } },
    { id: "m6", a: { text: "Tôi thích làm theo hướng dẫn từng bước đã được kiểm chứng.", dim: "S" }, b: { text: "Tôi thích tự tìm một cách làm mới, dù chưa ai thử.", dim: "N" } },
    { id: "m7", a: { text: "Một quyết định tốt là quyết định công bằng với tất cả mọi người.", dim: "T" }, b: { text: "Một quyết định tốt là quyết định giữ được sự gắn kết của tập thể.", dim: "F" } },
    { id: "m8", a: { text: "Tôi bắt đầu công việc sớm để tránh dồn việc vào phút chót.", dim: "J" }, b: { text: "Tôi làm việc hiệu quả nhất khi hạn chót đến gần.", dim: "P" } },
    { id: "m9", a: { text: "Ở sự kiện đông người, tôi dễ dàng bắt chuyện với người lạ.", dim: "E" }, b: { text: "Ở sự kiện đông người, tôi thường trò chuyện sâu với vài người quen.", dim: "I" } },
    { id: "m10", a: { text: "Tôi bị cuốn hút bởi lý thuyết, mô hình và các ý tưởng trừu tượng.", dim: "N" }, b: { text: "Tôi bị cuốn hút bởi những thứ có thể áp dụng ngay vào thực tế.", dim: "S" } },
    { id: "m11", a: { text: "Người khác thường nhận xét tôi là người ấm áp, biết lắng nghe.", dim: "F" }, b: { text: "Người khác thường nhận xét tôi là người khách quan, rõ ràng.", dim: "T" } },
    { id: "m12", a: { text: "Bàn làm việc và thư mục của tôi thường được sắp xếp gọn gàng.", dim: "J" }, b: { text: "Tôi biết đồ của mình ở đâu dù trông có vẻ hơi bừa.", dim: "P" } },
    { id: "m13", a: { text: "Tôi thích làm việc nhóm, trao đổi liên tục với đồng đội.", dim: "E" }, b: { text: "Tôi thích được giao phần việc riêng và tập trung làm một mình.", dim: "I" } },
    { id: "m14", a: { text: "Khi đọc tài liệu, tôi chú ý đến số liệu và chi tiết cụ thể.", dim: "S" }, b: { text: "Khi đọc tài liệu, tôi chú ý đến thông điệp và bức tranh tổng thể.", dim: "N" } },
    { id: "m15", a: { text: "Tôi tin rằng tranh luận thẳng thắn giúp tìm ra đáp án đúng.", dim: "T" }, b: { text: "Tôi tin rằng sự đồng thuận giúp mọi người làm việc tốt hơn.", dim: "F" } },
    { id: "m16", a: { text: "Đi du lịch, tôi thích khám phá tự do, không cần lịch trình cố định.", dim: "P" }, b: { text: "Đi du lịch, tôi thích có lịch trình và đặt chỗ trước.", dim: "J" } },
    { id: "m17", a: { text: "Tôi cảm thấy cạn năng lượng nếu phải ở một mình quá lâu.", dim: "E" }, b: { text: "Tôi cảm thấy cạn năng lượng nếu phải giao tiếp liên tục cả ngày.", dim: "I" } },
    { id: "m18", a: { text: "Tôi tin vào kinh nghiệm thực tế hơn là linh cảm.", dim: "S" }, b: { text: "Tôi thường tin vào linh cảm, ngay cả khi chưa có đủ dữ kiện.", dim: "N" } },
    { id: "m19", a: { text: "Khi bạn bè gặp chuyện buồn, tôi muốn giúp họ tìm giải pháp.", dim: "T" }, b: { text: "Khi bạn bè gặp chuyện buồn, tôi muốn ở bên và chia sẻ cảm xúc với họ.", dim: "F" } },
    { id: "m20", a: { text: "Tôi thấy dễ chịu khi mọi việc đã được quyết định xong.", dim: "J" }, b: { text: "Tôi thấy dễ chịu khi còn nhiều lựa chọn để cân nhắc.", dim: "P" } },
    { id: "m21", a: { text: "Bạn bè biết khá rõ tôi đang nghĩ gì vì tôi hay chia sẻ.", dim: "E" }, b: { text: "Tôi thường giữ suy nghĩ cho riêng mình cho đến khi thật chắc chắn.", dim: "I" } },
    { id: "m22", a: { text: "Tôi thích những công việc có kết quả rõ ràng, đo đếm được.", dim: "S" }, b: { text: "Tôi thích những công việc cho phép sáng tạo và thử nghiệm.", dim: "N" } },
    { id: "m23", a: { text: "Khi đánh giá một kế hoạch, tôi hỏi: nó có hợp lý không?", dim: "T" }, b: { text: "Khi đánh giá một kế hoạch, tôi hỏi: nó ảnh hưởng thế nào đến mọi người?", dim: "F" } },
    { id: "m24", a: { text: "Tôi hay lập danh sách việc cần làm và đánh dấu khi hoàn thành.", dim: "J" }, b: { text: "Tôi thường làm việc theo cảm hứng hơn là theo danh sách.", dim: "P" } },
    { id: "m25", a: { text: "Tôi hào hứng khi được giới thiệu với nhiều người mới.", dim: "E" }, b: { text: "Tôi cần thời gian để cởi mở với người mới quen.", dim: "I" } },
    { id: "m26", a: { text: "Tôi hay nghĩ về tương lai và các xu hướng sắp tới.", dim: "N" }, b: { text: "Tôi tập trung vào hiện tại và những việc trước mắt.", dim: "S" } },
    { id: "m27", a: { text: "Tôi dễ bị tổn thương bởi những lời chỉ trích gay gắt.", dim: "F" }, b: { text: "Tôi xem lời chỉ trích là thông tin để cải thiện, ít bận tâm cảm xúc.", dim: "T" } },
    { id: "m28", a: { text: "Thay đổi kế hoạch vào phút chót khiến tôi khó chịu.", dim: "J" }, b: { text: "Thay đổi kế hoạch vào phút chót đôi khi khiến mọi việc thú vị hơn.", dim: "P" } },
    { id: "m29", a: { text: "Tôi học tốt nhất qua thảo luận và làm bài tập nhóm.", dim: "E" }, b: { text: "Tôi học tốt nhất qua tự đọc và suy ngẫm.", dim: "I" } },
    { id: "m30", a: { text: "Khi kể chuyện, tôi thuật lại theo đúng trình tự sự việc.", dim: "S" }, b: { text: "Khi kể chuyện, tôi hay nhảy giữa các ý và liên tưởng.", dim: "N" } },
    { id: "m31", a: { text: "Tôi sẵn sàng đưa ra quyết định khó dù có người không vui.", dim: "T" }, b: { text: "Tôi cố tìm cách để không ai cảm thấy bị bỏ lại phía sau.", dim: "F" } },
    { id: "m32", a: { text: "Tôi thích hoàn thành dứt điểm một việc trước khi bắt đầu việc khác.", dim: "J" }, b: { text: "Tôi thích làm song song nhiều việc và chuyển đổi linh hoạt.", dim: "P" } },
  ],
};

export const MBTI_AXES: { left: string; right: string; leftName: string; rightName: string }[] = [
  { left: "E", right: "I", leftName: "Hướng ngoại", rightName: "Hướng nội" },
  { left: "S", right: "N", leftName: "Giác quan", rightName: "Trực giác" },
  { left: "T", right: "F", leftName: "Lý trí", rightName: "Cảm xúc" },
  { left: "J", right: "P", leftName: "Nguyên tắc", rightName: "Linh hoạt" },
];

export function scoreMbti(answers: Answers) {
  const count: Record<string, number> = {};
  for (const item of MBTI_QUIZ.items) {
    const choice = answers[item.id];
    if (choice === undefined) continue;
    const dim = choice === 0 ? item.a.dim : item.b.dim;
    count[dim] = (count[dim] ?? 0) + 1;
  }
  const axes = MBTI_AXES.map(axis => {
    const l = count[axis.left] ?? 0;
    const r = count[axis.right] ?? 0;
    const total = l + r || 1;
    const leftPct = Math.round((l / total) * 100);
    return { ...axis, leftPct, rightPct: 100 - leftPct, letter: l >= r ? axis.left : axis.right };
  });
  return { type: axes.map(a => a.letter).join(""), axes };
}

export type MbtiProfile = { code: string; name: string; group: string; summary: string; strengths: string[]; watchOuts: string[]; workStyle: string; careers: string[] };

export const MBTI_PROFILES: Record<string, MbtiProfile> = {
  ISTJ: { code: "ISTJ", name: "Người kiểm soát tận tụy", group: "Nhóm Người bảo vệ", summary: "Bạn đáng tin cậy, làm việc có hệ thống và coi trọng cam kết. Khi đã nhận một việc, bạn theo đến cùng và ít khi để sót chi tiết.", strengths: ["Kỷ luật, đúng hẹn", "Ghi nhớ và xử lý chi tiết chính xác", "Tôn trọng quy trình và trách nhiệm"], watchOuts: ["Có thể ngại thay đổi đột ngột", "Đôi khi quá cứng nhắc với quy định", "Ít bộc lộ cảm xúc khiến người khác khó hiểu ý"], workStyle: "Phát huy tốt trong môi trường có quy trình rõ ràng, vai trò minh bạch và tiêu chuẩn chất lượng cao.", careers: ["Kế toán, kiểm toán", "Quản lý chất lượng", "Phân tích dữ liệu vận hành", "Luật, pháp chế", "Quản trị hệ thống"] },
  ISFJ: { code: "ISFJ", name: "Người chăm sóc thầm lặng", group: "Nhóm Người bảo vệ", summary: "Bạn chu đáo, kiên nhẫn và luôn để ý đến nhu cầu của người xung quanh. Bạn làm tốt những việc âm thầm nhưng giữ cho tập thể vận hành trơn tru.", strengths: ["Tận tâm và trung thành", "Ghi nhớ chi tiết về con người", "Kiên nhẫn, ổn định"], watchOuts: ["Khó nói lời từ chối", "Dễ ôm việc của người khác", "Ngại xung đột nên giữ bức xúc trong lòng"], workStyle: "Hợp với môi trường hòa nhã, nơi công sức hỗ trợ người khác được ghi nhận.", careers: ["Điều dưỡng, y tế", "Hành chính nhân sự", "Giáo viên tiểu học, mầm non", "Chăm sóc khách hàng", "Thư viện, lưu trữ"] },
  INFJ: { code: "INFJ", name: "Người cố vấn sâu sắc", group: "Nhóm Người lý tưởng", summary: "Bạn có trực giác tốt về con người, sống theo giá trị và mong muốn tạo ra thay đổi có ý nghĩa. Bạn thường nhìn ra động cơ phía sau lời nói.", strengths: ["Thấu hiểu người khác", "Tầm nhìn dài hạn", "Kiên định với giá trị"], watchOuts: ["Dễ cầu toàn và tự tạo áp lực", "Cần nhiều thời gian riêng để hồi phục", "Khó buông bỏ khi thấy điều sai"], workStyle: "Phát huy khi công việc gắn với một sứ mệnh rõ ràng và có không gian để suy nghĩ sâu.", careers: ["Tư vấn tâm lý, hướng nghiệp", "Viết lách, biên tập", "Phát triển tổ chức", "Công tác xã hội", "Thiết kế trải nghiệm người dùng"] },
  INTJ: { code: "INTJ", name: "Nhà chiến lược độc lập", group: "Nhóm Người phân tích", summary: "Bạn tư duy hệ thống, thích lập kế hoạch dài hạn và luôn tìm cách cải tiến. Bạn tự tin vào lập luận của mình khi đã phân tích kỹ.", strengths: ["Tư duy chiến lược", "Độc lập, tự học tốt", "Đặt tiêu chuẩn cao"], watchOuts: ["Có thể bị xem là xa cách", "Thiếu kiên nhẫn với cách làm kém hiệu quả", "Đánh giá thấp yếu tố cảm xúc trong tập thể"], workStyle: "Hợp với vai trò có quyền tự chủ, vấn đề phức tạp và mục tiêu dài hạn.", careers: ["Kỹ sư phần mềm, kiến trúc hệ thống", "Phân tích chiến lược", "Nghiên cứu khoa học", "Tài chính đầu tư", "Quản lý sản phẩm"] },
  ISTP: { code: "ISTP", name: "Người thợ cả linh hoạt", group: "Nhóm Người khám phá", summary: "Bạn thực tế, bình tĩnh và giỏi xử lý sự cố. Bạn muốn hiểu mọi thứ vận hành ra sao bằng cách tự tay thử nghiệm.", strengths: ["Giải quyết vấn đề nhanh", "Bình tĩnh trong khủng hoảng", "Khéo tay, giỏi công cụ"], watchOuts: ["Dễ chán việc lặp lại", "Ít chia sẻ kế hoạch với người khác", "Có thể bỏ qua cam kết dài hạn"], workStyle: "Hợp với công việc thực hành, có tính kỹ thuật và cho phép tự quyết cách làm.", careers: ["Kỹ thuật viên, kỹ sư cơ khí – điện", "An ninh mạng", "Vận hành máy móc, ô tô", "Phi công, điều phối", "Kỹ thuật hiện trường"] },
  ISFP: { code: "ISFP", name: "Người nghệ sĩ dịu dàng", group: "Nhóm Người khám phá", summary: "Bạn nhạy cảm với cái đẹp, sống tình cảm và trân trọng tự do cá nhân. Bạn thể hiện bản thân qua hành động và sản phẩm hơn là lời nói.", strengths: ["Óc thẩm mỹ", "Linh hoạt, cởi mở", "Tôn trọng sự khác biệt"], watchOuts: ["Ngại cạnh tranh và xung đột", "Khó lập kế hoạch dài hạn", "Dễ tự ti khi bị phê bình"], workStyle: "Phát huy trong môi trường thân thiện, ít áp lực hành chính và có chỗ cho sáng tạo.", careers: ["Thiết kế đồ họa, thời trang", "Nhiếp ảnh, quay dựng", "Ẩm thực, pha chế", "Vật lý trị liệu", "Chăm sóc sắc đẹp"] },
  INFP: { code: "INFP", name: "Người hòa giải lý tưởng", group: "Nhóm Người lý tưởng", summary: "Bạn giàu trí tưởng tượng, sống theo giá trị riêng và luôn tìm ý nghĩa trong việc mình làm. Bạn đồng cảm sâu sắc với người khác.", strengths: ["Sáng tạo và giàu cảm xúc", "Chân thành", "Khả năng viết, diễn đạt"], watchOuts: ["Dễ lý tưởng hóa", "Khó làm việc thiếu ý nghĩa với bản thân", "Trì hoãn khi thiếu cảm hứng"], workStyle: "Hợp với công việc có giá trị nhân văn, có tự do sáng tạo và nhịp độ phù hợp.", careers: ["Viết nội dung, biên kịch", "Tư vấn, trị liệu", "Giáo dục", "Thiết kế", "Tổ chức phi lợi nhuận"] },
  INTP: { code: "INTP", name: "Nhà tư duy logic", group: "Nhóm Người phân tích", summary: "Bạn tò mò, thích phân tích và đặt câu hỏi “tại sao”. Bạn có thể đắm chìm hàng giờ để hiểu một vấn đề đến tận gốc.", strengths: ["Tư duy phản biện", "Nhìn ra mâu thuẫn trong lập luận", "Học nhanh lĩnh vực mới"], watchOuts: ["Dễ bỏ dở khi đã hiểu xong vấn đề", "Ít quan tâm thủ tục", "Có thể bị xem là lạnh lùng khi tranh luận"], workStyle: "Phát huy khi được giải bài toán khó, ít họp hành và có quyền thử nghiệm.", careers: ["Lập trình, khoa học dữ liệu", "Nghiên cứu", "Toán ứng dụng, tài chính định lượng", "Kiến trúc giải pháp", "Giảng dạy đại học"] },
  ESTP: { code: "ESTP", name: "Người hành động năng nổ", group: "Nhóm Người khám phá", summary: "Bạn nhanh nhạy, thích thử thách và giỏi nắm bắt cơ hội ngay lúc nó xuất hiện. Bạn học nhanh nhất khi được lao vào làm.", strengths: ["Phản ứng nhanh", "Thuyết phục, giao tiếp tốt", "Thực tế, dám chấp nhận rủi ro"], watchOuts: ["Thiếu kiên nhẫn với kế hoạch dài", "Dễ bỏ qua hệ quả lâu dài", "Chán nản với việc giấy tờ"], workStyle: "Hợp với môi trường năng động, có mục tiêu ngắn hạn và kết quả thấy ngay.", careers: ["Kinh doanh, bán hàng", "Môi giới bất động sản", "Quản lý sự kiện", "Cảnh sát, cứu hộ", "Khởi nghiệp"] },
  ESFP: { code: "ESFP", name: "Người truyền cảm hứng vui vẻ", group: "Nhóm Người khám phá", summary: "Bạn hoạt bát, yêu cuộc sống và dễ mang lại không khí vui vẻ cho tập thể. Bạn thích trải nghiệm thực tế và kết nối với mọi người.", strengths: ["Thân thiện, dễ gần", "Nhạy bén với nhu cầu tức thời của người khác", "Linh hoạt ứng biến"], watchOuts: ["Ngại lập kế hoạch tài chính, dài hạn", "Dễ phân tâm", "Né tránh vấn đề nặng nề"], workStyle: "Phát huy khi được làm việc với con người, có sự đa dạng và không khí tích cực.", careers: ["Du lịch, khách sạn", "Tổ chức sự kiện", "Bán lẻ, chăm sóc khách hàng", "Biểu diễn, MC", "Huấn luyện thể thao"] },
  ENFP: { code: "ENFP", name: "Người truyền lửa sáng tạo", group: "Nhóm Người lý tưởng", summary: "Bạn nhiệt huyết, giàu ý tưởng và giỏi kết nối con người. Bạn nhìn thấy tiềm năng ở khắp nơi và thích khởi động những điều mới.", strengths: ["Sáng tạo, nhiều ý tưởng", "Truyền cảm hứng", "Thích nghi nhanh"], watchOuts: ["Dễ bắt đầu nhiều việc nhưng khó hoàn tất", "Không thích chi tiết hành chính", "Cảm xúc thay đổi nhanh"], workStyle: "Hợp với môi trường cởi mở, đổi mới, có cơ hội gặp gỡ và thử nghiệm.", careers: ["Marketing, truyền thông", "Đào tạo, huấn luyện", "Tuyển dụng, nhân sự", "Báo chí", "Khởi nghiệp sáng tạo"] },
  ENTP: { code: "ENTP", name: "Người tranh luận sắc sảo", group: "Nhóm Người phân tích", summary: "Bạn thông minh, thích tranh luận và luôn tìm góc nhìn mới. Bạn hứng thú với các vấn đề chưa có lời giải và thích thách thức lối mòn.", strengths: ["Tư duy đổi mới", "Lập luận nhanh", "Tự tin trước thử thách"], watchOuts: ["Dễ chán khi phải triển khai chi tiết", "Có thể tranh luận chỉ để thắng", "Coi nhẹ quy trình"], workStyle: "Phát huy ở môi trường thay đổi nhanh, khuyến khích phản biện và ý tưởng mới.", careers: ["Khởi nghiệp, phát triển kinh doanh", "Tư vấn chiến lược", "Luật sư tranh tụng", "Quản lý sản phẩm", "Sáng tạo quảng cáo"] },
  ESTJ: { code: "ESTJ", name: "Người điều hành quyết đoán", group: "Nhóm Người bảo vệ", summary: "Bạn có tố chất tổ chức, quyết đoán và coi trọng hiệu quả. Bạn giỏi biến mục tiêu thành kế hoạch và giữ mọi người đi đúng hướng.", strengths: ["Tổ chức, quản lý tốt", "Trách nhiệm cao", "Ra quyết định rõ ràng"], watchOuts: ["Có thể áp đặt", "Thiếu kiên nhẫn với cách làm khác", "Ít để ý cảm xúc của đồng đội"], workStyle: "Hợp với vai trò quản lý, vận hành có mục tiêu đo lường được.", careers: ["Quản lý vận hành, sản xuất", "Quản lý dự án", "Tài chính ngân hàng", "Hành chính công", "Logistics"] },
  ESFJ: { code: "ESFJ", name: "Người kết nối tận tình", group: "Nhóm Người bảo vệ", summary: "Bạn hòa đồng, chu đáo và thích giúp đỡ người khác. Bạn giữ cho tập thể gắn kết và luôn để ý ai đang cần hỗ trợ.", strengths: ["Kỹ năng giao tiếp, chăm sóc", "Có trách nhiệm với cộng đồng", "Tổ chức hoạt động tập thể"], watchOuts: ["Quá bận tâm đến đánh giá của người khác", "Khó chấp nhận phê bình", "Ngại thay đổi truyền thống"], workStyle: "Phát huy khi làm việc với con người trong môi trường hợp tác, có quy chuẩn rõ.", careers: ["Nhân sự", "Giáo dục", "Y tế, điều dưỡng", "Quan hệ khách hàng", "Tổ chức sự kiện"] },
  ENFJ: { code: "ENFJ", name: "Người dẫn dắt truyền cảm hứng", group: "Nhóm Người lý tưởng", summary: "Bạn có sức hút, biết khích lệ và giúp người khác phát triển. Bạn giỏi kết nối mọi người quanh một mục tiêu chung.", strengths: ["Lãnh đạo bằng sự đồng cảm", "Giao tiếp thuyết phục", "Tận tâm với sự phát triển của người khác"], watchOuts: ["Dễ ôm đồm trách nhiệm", "Bỏ quên nhu cầu bản thân", "Nhạy cảm với bất đồng"], workStyle: "Hợp với vai trò dẫn dắt, đào tạo và làm việc với cộng đồng.", careers: ["Đào tạo, phát triển nhân tài", "Quản lý đội nhóm", "Giáo dục, hướng nghiệp", "Truyền thông, PR", "Công tác cộng đồng"] },
  ENTJ: { code: "ENTJ", name: "Nhà chỉ huy chiến lược", group: "Nhóm Người phân tích", summary: "Bạn tự tin, quyết đoán và hướng đến mục tiêu lớn. Bạn nhìn ra cách tổ chức nguồn lực để đạt kết quả nhanh nhất.", strengths: ["Tầm nhìn và tham vọng", "Ra quyết định nhanh", "Giỏi tổ chức hệ thống"], watchOuts: ["Có thể thiếu kiên nhẫn", "Dễ áp đặt ý kiến", "Đánh giá thấp yếu tố cảm xúc"], workStyle: "Phát huy ở vị trí lãnh đạo, có thử thách lớn và quyền ra quyết định.", careers: ["Quản lý cấp cao, điều hành", "Tư vấn quản trị", "Đầu tư, tài chính doanh nghiệp", "Khởi nghiệp", "Luật kinh doanh"] },
};
