// Nội dung các trang thông tin công khai (giới thiệu, chính sách, an toàn, hỏi đáp).
// Văn bản pháp lý ở đây là bản nền để bộ phận pháp chế rà soát trước khi công bố chính thức.
export type InfoSection = { heading: string; paragraphs?: string[]; bullets?: string[] };
export type InfoPage = {
  slug: string;
  path: string;
  group: "about" | "policy" | "help";
  menuLabel: string;
  title: string;
  description: string;
  updated?: string;
  sections: InfoSection[];
};

export const CONTACT_EMAIL = "lienhe@careerconnect.vn";

export const INFO_PAGES: InfoPage[] = [
  {
    slug: "gioi-thieu", path: "/gioi-thieu", group: "about", menuLabel: "Giới thiệu",
    title: "Về CareerConnect",
    description: "Nền tảng nối người học, người tìm việc, doanh nghiệp và nhà trường trên cùng một hành trình nghề nghiệp, từ chọn ngành tới công việc đầu tiên và xa hơn.",
    sections: [
      { heading: "Vì sao có CareerConnect", paragraphs: [
        "Ở Việt Nam, thông tin chọn ngành, tìm thực tập và tìm việc đang nằm rải rác ở nhiều nơi. Học sinh chọn ngành chủ yếu qua điểm chuẩn; sinh viên tìm thực tập qua nhóm mạng xã hội; doanh nghiệp khó tiếp cận đúng ứng viên trẻ; nhà trường thiếu dữ liệu về việc làm của sinh viên sau tốt nghiệp.",
        "CareerConnect gom những mảnh rời đó lại: một hồ sơ đi theo bạn từ lúc tìm hiểu ngành học tới khi nhận lời mời làm việc, với dữ liệu được nhà trường xác thực và nhà tuyển dụng phản hồi rõ ràng.",
      ] },
      { heading: "Chúng tôi phục vụ ai", bullets: [
        "Học sinh và phụ huynh: tra cứu trường, ngành, điểm chuẩn, phương thức xét tuyển và làm trắc nghiệm hướng nghiệp.",
        "Sinh viên và người mới đi làm: tìm thực tập, việc làm cho người mới, tạo hồ sơ có xác thực học vấn và theo dõi từng đơn ứng tuyển.",
        "Người đi làm: tra cứu lương, tính thuế, bảo hiểm và tìm cơ hội chuyển việc.",
        "Nhà tuyển dụng: đăng tin, quản lý quy trình tuyển dụng và xây dựng thương hiệu tuyển dụng với sinh viên các trường đối tác.",
        "Nhà trường: xác thực học vấn của sinh viên, kết nối doanh nghiệp và theo dõi kết quả việc làm sau tốt nghiệp.",
      ] },
      { heading: "Những điều chúng tôi cam kết", bullets: [
        "Minh bạch: mỗi tin tuyển dụng hiển thị mức lương hoặc khoảng lương khi doanh nghiệp công bố, và ghi rõ nguồn với dữ liệu tuyển sinh.",
        "Phản hồi: ứng viên luôn thấy trạng thái hồ sơ của mình; nhà tuyển dụng chậm phản hồi sẽ được nhắc.",
        "An toàn: tin tuyển dụng được kiểm duyệt, doanh nghiệp được xác minh, và người dùng có thể báo cáo tin đáng ngờ ở mọi trang.",
        "Miễn phí cho người tìm việc: ứng viên không bao giờ phải trả phí để ứng tuyển trên CareerConnect.",
      ] },
    ],
  },
  {
    slug: "lien-he", path: "/lien-he", group: "about", menuLabel: "Liên hệ",
    title: "Liên hệ với chúng tôi",
    description: "Gửi câu hỏi, góp ý, yêu cầu hợp tác hoặc báo cáo vi phạm. Chúng tôi phản hồi trong giờ hành chính, từ thứ Hai đến thứ Sáu.",
    sections: [],
  },
  {
    slug: "tim-viec-an-toan", path: "/tim-viec-an-toan", group: "help", menuLabel: "Tìm việc an toàn",
    title: "Tìm việc an toàn, tránh lừa đảo",
    description: "Những dấu hiệu của tin tuyển dụng lừa đảo phổ biến ở Việt Nam và cách tự bảo vệ khi ứng tuyển, phỏng vấn và nhận việc.",
    sections: [
      { heading: "Nguyên tắc vàng", bullets: [
        "Không nộp bất kỳ khoản phí nào để được nhận việc: phí hồ sơ, phí đồng phục, phí đào tạo, tiền cọc hay \"phí kích hoạt tài khoản\".",
        "Không chuyển tiền, nạp tiền hay mua hàng hộ để \"làm nhiệm vụ\", \"chốt đơn\", \"tăng tương tác\" dù được hứa hoàn tiền kèm hoa hồng.",
        "Không giao bản gốc CCCD, bằng cấp, sổ hộ khẩu; không cung cấp mã OTP, mật khẩu ngân hàng cho bất kỳ ai.",
        "Không ký giấy tờ khi chưa đọc kỹ, đặc biệt là hợp đồng vay, hợp đồng mua bán hoặc giấy uỷ quyền.",
      ] },
      { heading: "Dấu hiệu tin tuyển dụng đáng ngờ", bullets: [
        "Lương cao bất thường so với yêu cầu: \"việc nhẹ lương cao\", \"làm tại nhà 1–2 giờ, thu nhập 500.000đ/ngày\".",
        "Không có tên công ty rõ ràng, địa chỉ mơ hồ, chỉ liên hệ qua Zalo, Telegram hoặc Facebook cá nhân.",
        "Tuyển gấp, không cần kinh nghiệm, không phỏng vấn, \"nhận việc ngay\".",
        "Mô tả công việc chung chung, tập trung vào thu nhập thay vì nhiệm vụ.",
        "Hẹn phỏng vấn ở quán cà phê, nhà riêng hoặc yêu cầu đi tỉnh khác, ra nước ngoài với chi phí do bạn ứng trước.",
        "Email tuyển dụng dùng hộp thư miễn phí thay vì tên miền công ty, hoặc giả mạo thương hiệu doanh nghiệp lớn.",
      ] },
      { heading: "Các chiêu lừa thường gặp", bullets: [
        "Cộng tác viên online, làm nhiệm vụ: ban đầu được trả vài chục nghìn đồng, sau đó bị yêu cầu nạp số tiền ngày càng lớn để \"rút hoa hồng\".",
        "Thu phí đào tạo, phí đồng phục: nộp tiền xong thì công ty biến mất hoặc công việc khác hoàn toàn so với tin đăng.",
        "Việc làm lương cao ở nước ngoài: bị giữ hộ chiếu, ép làm việc trái ý muốn. Chỉ đi qua doanh nghiệp được cấp phép đưa người lao động đi làm việc ở nước ngoài.",
        "Đa cấp trá hình: tuyển \"nhân viên kinh doanh\" nhưng yêu cầu mua sản phẩm và kéo thêm người.",
        "Thu thập thông tin cá nhân: xin ảnh CCCD hai mặt, ảnh chân dung cầm giấy tờ để mở tài khoản, vay tiền đứng tên bạn.",
      ] },
      { heading: "Trước khi đi phỏng vấn", bullets: [
        "Tra mã số thuế, địa chỉ của công ty trên Cổng thông tin quốc gia về đăng ký doanh nghiệp.",
        "Xem hồ sơ công ty và đánh giá của người đã làm trên CareerConnect.",
        "Gọi lại số tổng đài chính thức của công ty để xác nhận lịch hẹn nếu nghi ngờ.",
        "Báo cho người thân địa điểm, thời gian phỏng vấn; chọn nơi công cộng, giờ hành chính.",
      ] },
      { heading: "Nếu bạn nghi ngờ hoặc đã bị lừa", bullets: [
        "Dừng mọi giao dịch, không chuyển thêm tiền dù bị doạ hoặc hứa hoàn tiền.",
        "Giữ lại bằng chứng: ảnh chụp tin nhắn, tin đăng, số tài khoản, biên lai chuyển khoản.",
        "Báo ngay cho ngân hàng để yêu cầu phong toả giao dịch nếu vừa chuyển tiền.",
        "Trình báo cơ quan công an nơi gần nhất.",
        "Dùng nút \"Báo cáo tin\" trên trang tin tuyển dụng hoặc gửi email cho CareerConnect để chúng tôi gỡ tin và cảnh báo người dùng khác.",
      ] },
    ],
  },
  {
    slug: "hoi-dap", path: "/hoi-dap", group: "help", menuLabel: "Hỏi đáp",
    title: "Câu hỏi thường gặp",
    description: "Giải đáp nhanh cho người tìm việc, sinh viên, nhà tuyển dụng và nhà trường khi dùng CareerConnect.",
    sections: [],
  },
  {
    slug: "dieu-khoan-su-dung", path: "/dieu-khoan-su-dung", group: "policy", menuLabel: "Điều khoản sử dụng",
    title: "Điều khoản sử dụng",
    description: "Các quy định áp dụng khi bạn truy cập và sử dụng dịch vụ của CareerConnect.",
    updated: "21/12/2026",
    sections: [
      { heading: "1. Phạm vi áp dụng", paragraphs: [
        "Điều khoản này áp dụng cho mọi người dùng truy cập website CareerConnect.vn và các dịch vụ đi kèm, gồm người tìm việc, học sinh, sinh viên, nhà tuyển dụng, nhà trường và khách truy cập. Khi tạo tài khoản hoặc sử dụng dịch vụ, bạn đồng ý với điều khoản này cùng Chính sách bảo mật và Quy chế hoạt động.",
      ] },
      { heading: "2. Tài khoản", bullets: [
        "Bạn cần cung cấp thông tin chính xác, cập nhật và chịu trách nhiệm về mọi hoạt động trên tài khoản của mình.",
        "Mỗi người chỉ dùng một tài khoản cá nhân; tài khoản doanh nghiệp, nhà trường do người được tổ chức uỷ quyền quản lý.",
        "Hãy giữ bí mật thông tin đăng nhập và báo cho chúng tôi ngay khi phát hiện truy cập trái phép.",
      ] },
      { heading: "3. Quyền và nghĩa vụ của người tìm việc", bullets: [
        "Được sử dụng miễn phí các tính năng tìm việc, tạo hồ sơ, ứng tuyển và công cụ.",
        "Chịu trách nhiệm về tính trung thực của hồ sơ, bằng cấp, kinh nghiệm khai báo.",
        "Quyết định ai được xem hồ sơ của mình thông qua thiết lập hiển thị.",
      ] },
      { heading: "4. Quyền và nghĩa vụ của nhà tuyển dụng", bullets: [
        "Chỉ đăng tin cho vị trí có thật, của chính tổ chức mình hoặc khách hàng có hợp đồng uỷ quyền.",
        "Không thu bất kỳ khoản phí nào của ứng viên; không đăng tin có nội dung phân biệt đối xử về giới, tuổi, dân tộc, tôn giáo, tình trạng hôn nhân, khuyết tật trái pháp luật lao động.",
        "Chỉ dùng dữ liệu ứng viên cho mục đích tuyển dụng vị trí đã đăng, không chia sẻ cho bên thứ ba.",
        "Phản hồi ứng viên trong thời gian hợp lý và cập nhật trạng thái hồ sơ trên hệ thống.",
      ] },
      { heading: "5. Nội dung bị cấm", bullets: [
        "Tin tuyển dụng giả, đa cấp, việc làm yêu cầu đặt cọc hoặc nạp tiền.",
        "Nội dung vi phạm pháp luật, thuần phong mỹ tục, quyền sở hữu trí tuệ hoặc quyền riêng tư của người khác.",
        "Thu thập dữ liệu tự động (scraping), gửi thư rác, phát tán mã độc hoặc can thiệp vào hoạt động của hệ thống.",
      ] },
      { heading: "6. Kiểm duyệt và xử lý vi phạm", paragraphs: [
        "CareerConnect có quyền kiểm duyệt, từ chối, gỡ bỏ nội dung và tạm khoá hoặc chấm dứt tài khoản vi phạm điều khoản này. Với vi phạm có dấu hiệu tội phạm, chúng tôi phối hợp với cơ quan nhà nước có thẩm quyền theo quy định.",
      ] },
      { heading: "7. Giới hạn trách nhiệm", paragraphs: [
        "CareerConnect là nền tảng trung gian kết nối. Chúng tôi nỗ lực kiểm duyệt nhưng không bảo đảm kết quả tuyển dụng, không là một bên của hợp đồng lao động giữa ứng viên và nhà tuyển dụng. Kết quả từ các công cụ tính lương, thuế, bảo hiểm và trắc nghiệm chỉ mang tính tham khảo.",
      ] },
      { heading: "8. Sửa đổi điều khoản", paragraphs: [
        "Chúng tôi có thể cập nhật điều khoản này. Thay đổi quan trọng được thông báo trên website hoặc qua email ít nhất 7 ngày trước khi có hiệu lực.",
      ] },
    ],
  },
  {
    slug: "chinh-sach-bao-mat", path: "/chinh-sach-bao-mat", group: "policy", menuLabel: "Chính sách bảo mật",
    title: "Chính sách bảo vệ dữ liệu cá nhân",
    description: "Chúng tôi thu thập dữ liệu gì, dùng vào việc gì, chia sẻ với ai và bạn có những quyền gì đối với dữ liệu của mình.",
    updated: "21/12/2026",
    sections: [
      { heading: "1. Căn cứ", paragraphs: [
        "Chính sách này được xây dựng theo pháp luật Việt Nam về bảo vệ dữ liệu cá nhân, gồm Luật Bảo vệ dữ liệu cá nhân và các văn bản hướng dẫn, kế thừa Nghị định 13/2023/NĐ-CP. Chính sách áp dụng cho mọi dữ liệu cá nhân CareerConnect xử lý khi bạn sử dụng dịch vụ.",
      ] },
      { heading: "2. Dữ liệu chúng tôi thu thập", bullets: [
        "Thông tin tài khoản: họ tên, email, số điện thoại, ảnh đại diện.",
        "Hồ sơ nghề nghiệp: học vấn, kinh nghiệm, kỹ năng, CV, mong muốn công việc và mức lương.",
        "Hoạt động: việc làm đã xem, đã lưu, đơn ứng tuyển, kết quả trắc nghiệm bạn chọn lưu.",
        "Dữ liệu kỹ thuật: địa chỉ IP, loại thiết bị, trình duyệt, cookie cần thiết để đăng nhập và bảo mật.",
        "Chúng tôi không thu thập dữ liệu cá nhân nhạy cảm như tình trạng sức khoẻ, tôn giáo, quan điểm chính trị, trừ khi bạn tự nguyện cung cấp và đồng ý rõ ràng.",
      ] },
      { heading: "3. Mục đích xử lý", bullets: [
        "Cung cấp tính năng tìm việc, ứng tuyển, gợi ý việc làm phù hợp.",
        "Chuyển hồ sơ tới nhà tuyển dụng khi bạn ứng tuyển hoặc bật chế độ cho phép nhà tuyển dụng tìm thấy.",
        "Cho phép nhà trường xác thực thông tin học vấn bạn khai báo.",
        "Bảo mật tài khoản, phát hiện gian lận và tin tuyển dụng lừa đảo.",
        "Gửi thông báo về đơn ứng tuyển và, nếu bạn đồng ý, bản tin việc làm.",
      ] },
      { heading: "4. Chia sẻ dữ liệu", bullets: [
        "Nhà tuyển dụng: chỉ nhận hồ sơ khi bạn ứng tuyển hoặc cho phép hiển thị.",
        "Nhà trường: chỉ thấy thông tin học vấn khai báo là trường đó, để xác thực.",
        "Nhà cung cấp dịch vụ hạ tầng (lưu trữ, gửi email, đăng nhập) theo hợp đồng có điều khoản bảo mật.",
        "Cơ quan nhà nước có thẩm quyền khi có yêu cầu hợp pháp.",
        "Chúng tôi không bán dữ liệu cá nhân của bạn.",
      ] },
      { heading: "5. Lưu trữ và bảo mật", paragraphs: [
        "Dữ liệu được mã hoá khi truyền, phân quyền truy cập theo vai trò và lưu trong thời gian bạn còn sử dụng tài khoản. Khi bạn xoá tài khoản, dữ liệu được xoá hoặc ẩn danh trong vòng 30 ngày, trừ dữ liệu pháp luật yêu cầu lưu giữ.",
      ] },
      { heading: "6. Quyền của bạn", bullets: [
        "Được biết, đồng ý hoặc rút lại sự đồng ý.",
        "Truy cập, chỉnh sửa, yêu cầu cung cấp bản sao dữ liệu của mình.",
        "Yêu cầu xoá, hạn chế xử lý hoặc phản đối xử lý dữ liệu.",
        "Khiếu nại, tố cáo hoặc yêu cầu bồi thường theo quy định pháp luật.",
      ] },
      { heading: "7. Liên hệ về dữ liệu cá nhân", paragraphs: [
        `Gửi yêu cầu tới ${CONTACT_EMAIL} với tiêu đề "Dữ liệu cá nhân". Chúng tôi xác nhận trong 3 ngày làm việc và xử lý trong thời hạn pháp luật quy định.`,
      ] },
    ],
  },
  {
    slug: "quy-che-hoat-dong", path: "/quy-che-hoat-dong", group: "policy", menuLabel: "Quy chế hoạt động",
    title: "Quy chế hoạt động",
    description: "Nguyên tắc vận hành, quy trình đăng tin, kiểm duyệt và giải quyết khiếu nại trên CareerConnect.",
    updated: "21/12/2026",
    sections: [
      { heading: "1. Nguyên tắc chung", paragraphs: [
        "CareerConnect là nền tảng trực tuyến cung cấp thông tin việc làm, thực tập và tuyển sinh. Mọi thành viên tham gia trên cơ sở tự nguyện, bình đẳng và tuân thủ pháp luật Việt Nam.",
      ] },
      { heading: "2. Quy trình đăng tin tuyển dụng", bullets: [
        "Bước 1: Nhà tuyển dụng tạo tài khoản và hồ sơ công ty, cung cấp mã số thuế để xác minh.",
        "Bước 2: Soạn tin với đủ thông tin bắt buộc: chức danh, mô tả, yêu cầu, địa điểm, hình thức làm việc và mức lương hoặc khoảng lương (khuyến khích công bố).",
        "Bước 3: Tin được kiểm duyệt trước khi hiển thị, thường trong vòng 1 ngày làm việc.",
        "Bước 4: Tin hiển thị tới hạn nộp hồ sơ hoặc tới khi nhà tuyển dụng đóng tin.",
      ] },
      { heading: "3. Tiêu chí kiểm duyệt", bullets: [
        "Doanh nghiệp có thông tin pháp lý xác minh được.",
        "Nội dung đúng sự thật, không gây hiểu lầm về lương, phúc lợi, địa điểm.",
        "Không thu phí ứng viên, không phân biệt đối xử, không thuộc ngành nghề cấm.",
      ] },
      { heading: "4. Đánh giá và chia sẻ lương", paragraphs: [
        "Đánh giá công ty và dữ liệu lương do người dùng chia sẻ được kiểm duyệt để loại bỏ nội dung xúc phạm, lộ thông tin cá nhân hoặc không xác thực được. Người đăng được ẩn danh với công chúng.",
      ] },
      { heading: "5. Giải quyết khiếu nại", bullets: [
        `Gửi khiếu nại qua nút "Báo cáo" trên trang liên quan hoặc email ${CONTACT_EMAIL}.`,
        "Chúng tôi tiếp nhận và phản hồi trong 3 ngày làm việc; tạm ẩn nội dung bị báo cáo nếu có dấu hiệu lừa đảo.",
        "Các bên ưu tiên thương lượng; trường hợp không thống nhất được giải quyết theo quy định pháp luật.",
      ] },
    ],
  },
];

export const FAQ_GROUPS: { id: string; label: string; items: [string, string][] }[] = [
  { id: "ung-vien", label: "Người tìm việc", items: [
    ["Ứng tuyển trên CareerConnect có mất phí không?", "Không. Người tìm việc dùng miễn phí mọi tính năng: tìm việc, tạo hồ sơ, ứng tuyển, công cụ tính lương và trắc nghiệm. Nếu ai đó yêu cầu bạn nộp phí để được nhận việc, đó là dấu hiệu lừa đảo."],
    ["Làm sao biết nhà tuyển dụng đã xem hồ sơ của tôi?", "Vào mục Đơn ứng tuyển trong không gian ứng viên. Mỗi đơn hiển thị trạng thái: Đã nộp, Đang xem xét, Phỏng vấn, Đề nghị làm việc, Không phù hợp, kèm thời điểm cập nhật."],
    ["Tôi có cần CV riêng không?", "Bạn có thể ứng tuyển bằng hồ sơ trực tuyến trên CareerConnect, và đính kèm thêm CV riêng nếu muốn. Hồ sơ đầy đủ giúp bạn nhận gợi ý việc làm sát hơn."],
    ["Làm sao để nhà tuyển dụng tìm thấy tôi?", "Hoàn thiện hồ sơ và bật chế độ \"Cho phép nhà tuyển dụng tìm thấy\" trong phần cài đặt hồ sơ. Bạn có thể tắt bất cứ lúc nào."],
  ] },
  { id: "sinh-vien", label: "Học sinh, sinh viên", items: [
    ["Xác thực học vấn là gì?", "Khi bạn khai báo đang học hoặc đã tốt nghiệp ở một trường đối tác, nhà trường có thể xác nhận thông tin đó. Hồ sơ có dấu xác thực được nhà tuyển dụng tin tưởng hơn."],
    ["Thông tin điểm chuẩn lấy ở đâu?", "Từ thông báo chính thức của các trường. Mỗi số liệu đều ghi nguồn; dữ liệu chưa xác minh được đánh dấu rõ."],
    ["Chưa có kinh nghiệm thì ứng tuyển việc gì?", "Hãy lọc việc làm theo cấp bậc Thực tập hoặc Mới tốt nghiệp, và dùng các dự án học tập, hoạt động câu lạc bộ, việc làm thêm làm bằng chứng năng lực trong hồ sơ."],
  ] },
  { id: "nha-tuyen-dung", label: "Nhà tuyển dụng", items: [
    ["Đăng tin tuyển dụng như thế nào?", "Tạo tài khoản nhà tuyển dụng, hoàn thiện hồ sơ công ty rồi vào Đăng tin. Tin được kiểm duyệt trước khi hiển thị, thường trong 1 ngày làm việc."],
    ["Vì sao tin của tôi bị từ chối?", "Thường do thiếu thông tin bắt buộc, mô tả không rõ công việc, có nội dung thu phí ứng viên hoặc phân biệt đối xử. Lý do cụ thể được ghi trong thông báo từ chối để bạn sửa và gửi lại."],
    ["Làm sao tiếp cận sinh viên các trường?", "Đăng tin thực tập hoặc việc cho người mới, tham gia ngày hội việc làm và kết nối với nhà trường đối tác trong không gian nhà tuyển dụng."],
  ] },
  { id: "nha-truong", label: "Nhà trường", items: [
    ["Nhà trường tham gia CareerConnect như thế nào?", `Gửi email tới ${CONTACT_EMAIL} để được cấp không gian nhà trường. Cán bộ trường sẽ quản lý trang trường, thông tin tuyển sinh, xác thực học vấn và theo dõi việc làm của sinh viên.`],
    ["Dữ liệu việc làm sau tốt nghiệp được tính ra sao?", "Từ đơn ứng tuyển và kết quả tuyển dụng của sinh viên có học vấn đã được trường xác thực. Nhà trường chỉ thấy số liệu tổng hợp và hồ sơ sinh viên của trường mình."],
  ] },
  { id: "tai-khoan", label: "Tài khoản & dữ liệu", items: [
    ["Làm sao xoá tài khoản?", `Gửi yêu cầu tới ${CONTACT_EMAIL} từ email đăng ký. Dữ liệu được xoá hoặc ẩn danh trong vòng 30 ngày.`],
    ["Tôi thấy tin tuyển dụng đáng ngờ, phải làm gì?", "Không chuyển tiền, không cung cấp giấy tờ, và báo cho chúng tôi qua nút Báo cáo trên tin hoặc email. Xem thêm hướng dẫn tại trang Tìm việc an toàn."],
  ] },
];

export const findInfoPage = (slug: string) => INFO_PAGES.find(page => page.slug === slug);
