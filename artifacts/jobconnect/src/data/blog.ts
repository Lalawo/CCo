// Nội dung mẫu cho chuyên trang Blog CareerConnect.
// Toàn bộ bài viết là nội dung nguyên bản, viết riêng cho CareerConnect.

export type BlogSubCategory = { slug: string; name: string; description: string };
export type BlogCategory = {
  slug: string;
  name: string;
  description: string;
  accent: string;
  children: BlogSubCategory[];
};

export type BlogSection = { heading: string; paragraphs: string[]; bullets?: string[] };
export type BlogPost = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  subCategory: string;
  author: string;
  publishedAt: string;
  readMinutes: number;
  tags: string[];
  featured?: boolean;
  sections: BlogSection[];
};

export const BLOG_CATEGORIES: BlogCategory[] = [
  {
    slug: "cam-nang-tim-viec",
    name: "Cẩm nang tìm việc",
    description: "Từ CV, thư xin việc đến buổi phỏng vấn: các bước chuẩn bị để ứng tuyển tự tin hơn.",
    accent: "#005aff",
    children: [
      { slug: "tao-cv-an-tuong", name: "Tạo CV ấn tượng", description: "Cách trình bày CV rõ ràng, đúng trọng tâm vị trí ứng tuyển." },
      { slug: "ky-nang-phong-van", name: "Kỹ năng phỏng vấn", description: "Chuẩn bị câu trả lời, câu hỏi ngược và tác phong khi phỏng vấn." },
      { slug: "kinh-nghiem-tim-viec", name: "Kinh nghiệm tìm việc", description: "Lập kế hoạch tìm việc, chọn kênh ứng tuyển và theo dõi hồ sơ." },
    ],
  },
  {
    slug: "phat-trien-su-nghiep",
    name: "Phát triển sự nghiệp",
    description: "Xây dựng năng lực, kỹ năng công sở và lộ trình thăng tiến bền vững.",
    accent: "#1f6feb",
    children: [
      { slug: "lo-trinh-thang-tien", name: "Lộ trình thăng tiến", description: "Mốc phát triển, cách đặt mục tiêu và trao đổi về thăng chức." },
      { slug: "phat-trien-nang-luc", name: "Phát triển năng lực", description: "Học tập liên tục, kỹ năng mềm và kỹ năng chuyên môn." },
      { slug: "ky-nang-cong-so", name: "Kỹ năng công sở", description: "Giao tiếp, làm việc nhóm và quản lý thời gian nơi làm việc." },
    ],
  },
  {
    slug: "kien-thuc-nganh-nghe",
    name: "Kiến thức ngành nghề",
    description: "Tìm hiểu công việc thực tế, mức độ phù hợp và cơ hội của từng ngành.",
    accent: "#0f8a6a",
    children: [
      { slug: "tim-hieu-nganh-nghe", name: "Tìm hiểu ngành nghề", description: "Công việc hằng ngày, yêu cầu và lộ trình của từng nghề." },
      { slug: "cong-nghe-thong-tin", name: "Công nghệ thông tin", description: "Vị trí, kỹ năng và xu hướng trong ngành CNTT." },
      { slug: "marketing", name: "Quảng cáo / Marketing", description: "Các vai trò trong marketing và kỹ năng cần có." },
    ],
  },
  {
    slug: "thi-truong-lao-dong",
    name: "Thị trường lao động",
    description: "Lương thưởng, môi trường làm việc và chuyển động của thị trường việc làm.",
    accent: "#b7791f",
    children: [
      { slug: "luong-thuong", name: "Lương thưởng", description: "Hiểu cấu trúc thu nhập và cách thương lượng lương." },
      { slug: "moi-truong-lam-viec", name: "Môi trường làm việc", description: "Đánh giá văn hoá doanh nghiệp trước khi nhận việc." },
      { slug: "quyen-loi-nguoi-lao-dong", name: "Quyền lợi người lao động", description: "Hợp đồng, thuế, bảo hiểm và những điều cần biết khi đi làm." },
    ],
  },
  {
    slug: "cam-nang-tuyen-dung",
    name: "Cẩm nang tuyển dụng",
    description: "Dành cho nhà tuyển dụng: viết tin, sàng lọc hồ sơ và tin tức sản phẩm CareerConnect.",
    accent: "#6b46c1",
    children: [
      { slug: "kinh-nghiem-tuyen-dung", name: "Kinh nghiệm tuyển dụng", description: "Viết mô tả công việc, sàng lọc và phỏng vấn ứng viên." },
      { slug: "tin-tuc-careerconnect", name: "Tin tức CareerConnect", description: "Tính năng mới và cập nhật từ CareerConnect." },
    ],
  },
];

const AUTHOR = "Ban biên tập CareerConnect";

export const BLOG_POSTS: BlogPost[] = [
  {
    slug: "cv-mot-trang-cho-sinh-vien-moi-ra-truong",
    title: "CV một trang cho sinh viên mới ra trường: nên viết gì khi chưa có nhiều kinh nghiệm?",
    excerpt: "Khi chưa có kinh nghiệm đi làm, đồ án, hoạt động ngoại khoá và kỹ năng có minh chứng chính là chất liệu tốt nhất cho CV.",
    category: "cam-nang-tim-viec", subCategory: "tao-cv-an-tuong", author: AUTHOR, publishedAt: "2026-12-10", readMinutes: 5,
    tags: ["CV", "Sinh viên", "Fresher"], featured: true,
    sections: [
      { heading: "Bắt đầu từ mục tiêu ứng tuyển", paragraphs: ["Một CV tốt không kể hết mọi thứ bạn từng làm, mà chọn những gì liên quan đến vị trí đang ứng tuyển. Hãy đọc kỹ mô tả công việc, gạch chân 4–5 yêu cầu chính và dùng chúng làm khung cho CV."] },
      { heading: "Biến đồ án và hoạt động thành kinh nghiệm", paragraphs: ["Nhà tuyển dụng quan tâm bạn đã làm gì và kết quả ra sao. Mỗi dự án nên có một dòng mô tả vai trò và một dòng kết quả có số liệu nếu có."], bullets: ["Vai trò: bạn phụ trách phần nào?", "Công cụ: bạn dùng phần mềm, ngôn ngữ hay phương pháp nào?", "Kết quả: điểm số, số người tham gia, sản phẩm hoàn thành."] },
      { heading: "Giữ bố cục gọn trong một trang", paragraphs: ["Dùng một phông chữ dễ đọc, căn lề thống nhất và tránh khối chữ dài. Đặt thông tin liên hệ ở đầu trang, tiếp theo là học vấn, dự án, kỹ năng và hoạt động."] },
    ],
  },
  {
    slug: "5-loi-trinh-bay-cv-khien-ho-so-bi-bo-qua",
    title: "5 lỗi trình bày khiến CV bị bỏ qua chỉ sau vài giây",
    excerpt: "Lỗi chính tả, email thiếu chuyên nghiệp hay file đặt tên tuỳ tiện có thể làm hồ sơ mất điểm trước khi được đọc kỹ.",
    category: "cam-nang-tim-viec", subCategory: "tao-cv-an-tuong", author: AUTHOR, publishedAt: "2026-12-02", readMinutes: 4,
    tags: ["CV", "Ứng tuyển"],
    sections: [
      { heading: "Những lỗi thường gặp", paragraphs: ["Phần lớn lỗi trình bày đều dễ sửa nếu bạn dành thêm mười phút rà soát trước khi gửi."], bullets: ["Sai chính tả hoặc lẫn tiếng Anh, tiếng Việt không thống nhất.", "Địa chỉ email mang tính đùa vui thay vì họ tên.", "Tên file chung chung như “cv_final_moi.pdf”.", "Liệt kê nhiệm vụ mà thiếu kết quả.", "Ảnh đại diện không phù hợp môi trường công sở."] },
      { heading: "Cách tự kiểm tra", paragraphs: ["Đọc to CV một lượt, nhờ một người bạn đọc lại và xuất file PDF đặt tên theo mẫu “HoTen_ViTri.pdf”."] },
    ],
  },
  {
    slug: "tra-loi-cau-hoi-gioi-thieu-ban-than",
    title: "Trả lời câu hỏi “Hãy giới thiệu về bản thân” trong 60 giây",
    excerpt: "Một khung ba phần đơn giản giúp bạn mở đầu buổi phỏng vấn mạch lạc: hiện tại, quá khứ và lý do ứng tuyển.",
    category: "cam-nang-tim-viec", subCategory: "ky-nang-phong-van", author: AUTHOR, publishedAt: "2026-12-08", readMinutes: 4,
    tags: ["Phỏng vấn", "Giao tiếp"], featured: true,
    sections: [
      { heading: "Khung ba phần", paragraphs: ["Câu hỏi mở đầu là cơ hội để bạn định hướng buổi phỏng vấn. Hãy nói ngắn, có trình tự và kết nối với vị trí."], bullets: ["Hiện tại: bạn đang học hoặc làm gì.", "Quá khứ: một hai trải nghiệm nổi bật liên quan.", "Tương lai: vì sao bạn muốn vị trí này ở công ty này."] },
      { heading: "Luyện tập nhưng đừng học thuộc", paragraphs: ["Ghi các ý chính thay vì cả đoạn văn. Tập nói trước gương hoặc ghi âm để điều chỉnh tốc độ và độ dài, mục tiêu khoảng 60–90 giây."] },
    ],
  },
  {
    slug: "cau-hoi-nen-hoi-lai-nha-tuyen-dung",
    title: "Những câu hỏi nên hỏi lại nhà tuyển dụng cuối buổi phỏng vấn",
    excerpt: "Câu hỏi ngược cho thấy bạn đã tìm hiểu kỹ và giúp bạn đánh giá công việc có thật sự phù hợp hay không.",
    category: "cam-nang-tim-viec", subCategory: "ky-nang-phong-van", author: AUTHOR, publishedAt: "2026-11-27", readMinutes: 3,
    tags: ["Phỏng vấn"],
    sections: [
      { heading: "Gợi ý câu hỏi", paragraphs: ["Chọn hai hoặc ba câu phù hợp với cuộc trò chuyện, tránh hỏi những gì đã có trong tin tuyển dụng."], bullets: ["Ba tháng đầu, người ở vị trí này cần đạt được điều gì?", "Đội ngũ hiện có bao nhiêu người và phối hợp ra sao?", "Công ty hỗ trợ đào tạo như thế nào cho nhân sự mới?"] },
    ],
  },
  {
    slug: "lap-ke-hoach-tim-viec-trong-30-ngay",
    title: "Lập kế hoạch tìm việc trong 30 ngày",
    excerpt: "Chia quá trình tìm việc thành từng tuần với đầu việc cụ thể giúp bạn bớt áp lực và theo dõi được tiến độ.",
    category: "cam-nang-tim-viec", subCategory: "kinh-nghiem-tim-viec", author: AUTHOR, publishedAt: "2026-12-05", readMinutes: 5,
    tags: ["Tìm việc", "Kế hoạch"],
    sections: [
      { heading: "Tuần 1–2: chuẩn bị", paragraphs: ["Xác định nhóm vị trí mục tiêu, cập nhật CV và hồ sơ trên CareerConnect, lưu sẵn danh sách doanh nghiệp quan tâm."] },
      { heading: "Tuần 3–4: ứng tuyển và theo dõi", paragraphs: ["Đặt mục tiêu số hồ sơ mỗi ngày, ghi lại trạng thái từng đơn và bật thông báo việc làm để không bỏ lỡ tin mới."], bullets: ["Ưu tiên chất lượng hơn số lượng.", "Gửi email cảm ơn sau mỗi buổi phỏng vấn.", "Rút kinh nghiệm sau mỗi lần bị từ chối."] },
    ],
  },
  {
    slug: "dat-muc-tieu-nghe-nghiep-3-nam",
    title: "Đặt mục tiêu nghề nghiệp 3 năm: từ nhân viên mới đến người được tin giao việc",
    excerpt: "Mục tiêu ba năm đủ xa để định hướng nhưng đủ gần để chia nhỏ thành các bước có thể đo lường.",
    category: "phat-trien-su-nghiep", subCategory: "lo-trinh-thang-tien", author: AUTHOR, publishedAt: "2026-12-09", readMinutes: 6,
    tags: ["Thăng tiến", "Mục tiêu"], featured: true,
    sections: [
      { heading: "Năm đầu: làm tốt việc được giao", paragraphs: ["Nắm vững quy trình, hiểu người mình phối hợp và tạo được sự tin cậy qua các việc nhỏ."] },
      { heading: "Năm hai và ba: mở rộng phạm vi", paragraphs: ["Chủ động nhận thêm việc liên phòng ban, hướng dẫn người mới và trao đổi định kỳ với quản lý về hướng phát triển."], bullets: ["Đặt mục tiêu theo quý thay vì theo năm.", "Ghi lại thành tích để dùng khi đánh giá.", "Tìm một người cố vấn trong hoặc ngoài công ty."] },
    ],
  },
  {
    slug: "hoc-ky-nang-moi-moi-quy",
    title: "Học một kỹ năng mới mỗi quý mà không bị quá tải",
    excerpt: "Học tập liên tục không cần nhiều thời gian, chỉ cần đều đặn và gắn với công việc thực tế.",
    category: "phat-trien-su-nghiep", subCategory: "phat-trien-nang-luc", author: AUTHOR, publishedAt: "2026-11-30", readMinutes: 4,
    tags: ["Kỹ năng", "Học tập"],
    sections: [
      { heading: "Chọn kỹ năng có ích ngay", paragraphs: ["Ưu tiên kỹ năng bạn có thể áp dụng trong công việc hiện tại để được luyện tập thường xuyên."] },
      { heading: "Nhịp học gợi ý", paragraphs: ["Mỗi tuần ba buổi, mỗi buổi 30 phút; cuối mỗi tháng làm một sản phẩm nhỏ để kiểm chứng."] },
    ],
  },
  {
    slug: "viet-email-cong-viec-ro-rang",
    title: "Viết email công việc rõ ràng: tiêu đề, nội dung và lời kết",
    excerpt: "Email ngắn gọn, có hành động cụ thể giúp người nhận phản hồi nhanh hơn và giảm hiểu nhầm.",
    category: "phat-trien-su-nghiep", subCategory: "ky-nang-cong-so", author: AUTHOR, publishedAt: "2026-12-06", readMinutes: 3,
    tags: ["Giao tiếp", "Công sở"],
    sections: [
      { heading: "Nguyên tắc cơ bản", paragraphs: ["Người đọc nên hiểu bạn cần gì chỉ sau câu đầu tiên."], bullets: ["Tiêu đề nêu rõ chủ đề và hạn chót nếu có.", "Mỗi đoạn một ý, tối đa ba đến bốn câu.", "Kết thúc bằng việc cần làm và thời hạn."] },
    ],
  },
  {
    slug: "mot-ngay-cua-chuyen-vien-phan-tich-du-lieu",
    title: "Một ngày làm việc của chuyên viên phân tích dữ liệu",
    excerpt: "Không chỉ viết truy vấn, người phân tích dữ liệu dành nhiều thời gian để hiểu câu hỏi kinh doanh và trình bày kết quả.",
    category: "kien-thuc-nganh-nghe", subCategory: "tim-hieu-nganh-nghe", author: AUTHOR, publishedAt: "2026-12-07", readMinutes: 5,
    tags: ["Dữ liệu", "Ngành nghề"],
    sections: [
      { heading: "Công việc chính", paragraphs: ["Một ngày điển hình gồm làm rõ yêu cầu, lấy và làm sạch dữ liệu, phân tích và trình bày kết quả cho các bộ phận."] },
      { heading: "Kỹ năng cần có", paragraphs: ["SQL, một công cụ trực quan hoá, tư duy thống kê cơ bản và khả năng kể chuyện bằng số liệu."] },
    ],
  },
  {
    slug: "lo-trinh-tro-thanh-lap-trinh-vien-web",
    title: "Lộ trình trở thành lập trình viên web cho người mới bắt đầu",
    excerpt: "Từ HTML, CSS đến một framework và dự án cá nhân: các chặng nên đi qua trước khi ứng tuyển vị trí fresher.",
    category: "kien-thuc-nganh-nghe", subCategory: "cong-nghe-thong-tin", author: AUTHOR, publishedAt: "2026-12-04", readMinutes: 6,
    tags: ["CNTT", "Lập trình"], featured: true,
    sections: [
      { heading: "Nền tảng", paragraphs: ["Nắm chắc HTML, CSS, JavaScript và Git trước khi học framework."] },
      { heading: "Dự án để chứng minh", paragraphs: ["Hai đến ba dự án nhỏ có mã nguồn công khai và bản chạy thử thường thuyết phục hơn nhiều chứng chỉ."], bullets: ["Một trang giới thiệu cá nhân.", "Một ứng dụng có đăng nhập và lưu dữ liệu.", "Một dự án làm theo nhóm."] },
    ],
  },
  {
    slug: "cac-vi-tri-pho-bien-trong-nganh-marketing",
    title: "Các vị trí phổ biến trong ngành marketing và điểm khác nhau",
    excerpt: "Content, performance, brand hay CRM: mỗi vai trò đòi hỏi bộ kỹ năng và cách đo lường kết quả riêng.",
    category: "kien-thuc-nganh-nghe", subCategory: "marketing", author: AUTHOR, publishedAt: "2026-11-28", readMinutes: 5,
    tags: ["Marketing"],
    sections: [
      { heading: "Tổng quan các vai trò", paragraphs: ["Hiểu khác biệt giữa các vị trí giúp bạn chọn hướng đi phù hợp với thế mạnh."], bullets: ["Content: lên ý tưởng và sản xuất nội dung.", "Performance: tối ưu quảng cáo theo chỉ số.", "Brand: xây dựng hình ảnh thương hiệu dài hạn.", "CRM: chăm sóc và giữ chân khách hàng."] },
    ],
  },
  {
    slug: "hieu-dung-luong-gross-va-net",
    title: "Hiểu đúng lương gross và lương net trước khi nhận offer",
    excerpt: "Chênh lệch giữa hai con số đến từ bảo hiểm và thuế thu nhập cá nhân. Nắm rõ để so sánh offer chính xác.",
    category: "thi-truong-lao-dong", subCategory: "luong-thuong", author: AUTHOR, publishedAt: "2026-12-03", readMinutes: 4,
    tags: ["Lương", "Offer"],
    sections: [
      { heading: "Khái niệm", paragraphs: ["Lương gross là tổng thu nhập trước khấu trừ; lương net là số tiền thực nhận sau khi trừ bảo hiểm bắt buộc và thuế."] },
      { heading: "Khi so sánh offer", paragraphs: ["Hỏi rõ phụ cấp, thưởng và phúc lợi đi kèm; dùng công cụ Tra cứu lương của CareerConnect để tham khảo mặt bằng chung."] },
    ],
  },
  {
    slug: "danh-gia-van-hoa-doanh-nghiep-truoc-khi-nhan-viec",
    title: "Đánh giá văn hoá doanh nghiệp trước khi nhận việc",
    excerpt: "Quan sát trong buổi phỏng vấn, đọc trang doanh nghiệp và trò chuyện với nhân viên là ba nguồn thông tin hữu ích.",
    category: "thi-truong-lao-dong", subCategory: "moi-truong-lam-viec", author: AUTHOR, publishedAt: "2026-11-25", readMinutes: 4,
    tags: ["Văn hoá", "Doanh nghiệp"],
    sections: [
      { heading: "Dấu hiệu nên chú ý", paragraphs: ["Cách công ty phản hồi ứng viên phần nào phản ánh cách họ đối xử với nhân viên."], bullets: ["Quy trình tuyển dụng có rõ ràng, đúng hẹn không?", "Người phỏng vấn có trả lời thẳng thắn về khó khăn?", "Tỷ lệ nghỉ việc và cơ hội đào tạo ra sao?"] },
    ],
  },
  {
    slug: "viet-mo-ta-cong-viec-thu-hut-ung-vien",
    title: "Viết mô tả công việc thu hút đúng ứng viên",
    excerpt: "Một tin tuyển dụng rõ ràng về nhiệm vụ, yêu cầu và quyền lợi giúp giảm hồ sơ không phù hợp ngay từ đầu.",
    category: "cam-nang-tuyen-dung", subCategory: "kinh-nghiem-tuyen-dung", author: AUTHOR, publishedAt: "2026-12-01", readMinutes: 5,
    tags: ["Nhà tuyển dụng", "Tin tuyển dụng"],
    sections: [
      { heading: "Cấu trúc gợi ý", paragraphs: ["Ứng viên thường lướt nhanh, vì vậy hãy đặt thông tin quan trọng lên đầu."], bullets: ["Tóm tắt vị trí trong hai câu.", "Nhiệm vụ chính, tối đa sáu gạch đầu dòng.", "Yêu cầu bắt buộc tách riêng yêu cầu ưu tiên.", "Khoảng lương và phúc lợi cụ thể."] },
    ],
  },
  {
    slug: "careerconnect-ra-mat-chuyen-trang-blog",
    title: "CareerConnect ra mắt chuyên trang Blog hướng nghiệp và việc làm",
    excerpt: "Chuyên trang Blog tập hợp cẩm nang tìm việc, phát triển sự nghiệp, kiến thức ngành nghề và cẩm nang tuyển dụng.",
    category: "cam-nang-tuyen-dung", subCategory: "tin-tuc-careerconnect", author: AUTHOR, publishedAt: "2026-12-12", readMinutes: 2,
    tags: ["CareerConnect", "Cập nhật"],
    sections: [
      { heading: "Có gì trên Blog?", paragraphs: ["Bài viết được sắp xếp theo năm chuyên mục chính, mỗi chuyên mục có các chủ đề con để bạn dễ tìm đọc."] },
      { heading: "Kết nối với việc làm", paragraphs: ["Cuối mỗi bài là gợi ý việc làm, thực tập và công cụ liên quan trên CareerConnect để bạn áp dụng ngay."] },
    ],
  },

  {
    slug: "nhan-dien-tin-tuyen-dung-lua-dao",
    title: "7 dấu hiệu nhận diện tin tuyển dụng lừa đảo và cách tự bảo vệ",
    excerpt: "Việc nhẹ lương cao, nộp phí giữ chỗ, làm nhiệm vụ online… Những chiêu lừa quen thuộc nhắm vào sinh viên và người mới đi làm.",
    category: "cam-nang-tim-viec", subCategory: "kinh-nghiem-tim-viec", author: AUTHOR, publishedAt: "2026-12-20", readMinutes: 5,
    tags: ["An toàn", "Lừa đảo", "Sinh viên"], featured: true,
    sections: [
      { heading: "Vì sao người mới tìm việc dễ bị lừa", paragraphs: ["Sinh viên và người mới ra trường thường cần việc gấp, chưa quen quy trình tuyển dụng và tin vào lời hứa thu nhập nhanh. Kẻ gian biết điều đó nên tập trung vào nhóm này qua mạng xã hội và ứng dụng nhắn tin."] },
      { heading: "Bảy dấu hiệu cần cảnh giác", paragraphs: [], bullets: ["Thu nhập cao bất thường so với công việc đơn giản.", "Yêu cầu nộp phí hồ sơ, đồng phục, đào tạo hoặc đặt cọc.", "Giao \"nhiệm vụ\" cần nạp tiền trước rồi mới được rút hoa hồng.", "Chỉ liên lạc qua Zalo, Telegram, không có địa chỉ công ty rõ ràng.", "Không phỏng vấn, nhận việc ngay.", "Hẹn gặp ở quán cà phê, nhà riêng hoặc yêu cầu đi xa với chi phí bạn tự ứng.", "Đòi ảnh CCCD hai mặt, ảnh chân dung cầm giấy tờ hoặc mã OTP."] },
      { heading: "Kiểm tra trước khi ứng tuyển", paragraphs: ["Tra mã số thuế công ty trên Cổng thông tin quốc gia về đăng ký doanh nghiệp, xem hồ sơ và đánh giá công ty trên CareerConnect, và gọi số tổng đài chính thức để xác nhận khi nghi ngờ."] },
      { heading: "Đã lỡ chuyển tiền thì làm gì", paragraphs: ["Dừng ngay mọi giao dịch, báo ngân hàng, giữ lại toàn bộ tin nhắn và biên lai, rồi trình báo công an nơi gần nhất. Đừng tin những lời hứa \"nạp thêm để rút toàn bộ\"."] },
    ],
  },
  {
    slug: "cach-viet-thu-xin-viec-ngan-gon",
    title: "Viết thư xin việc ngắn gọn trong 150 chữ: cấu trúc ba đoạn",
    excerpt: "Thư xin việc không cần dài. Ba đoạn đúng trọng tâm đủ khiến nhà tuyển dụng mở CV của bạn.",
    category: "cam-nang-tim-viec", subCategory: "tao-cv-an-tuong", author: AUTHOR, publishedAt: "2026-12-18", readMinutes: 4,
    tags: ["Thư xin việc", "Cover letter"],
    sections: [
      { heading: "Đoạn 1: Bạn là ai, ứng tuyển vị trí gì", paragraphs: ["Nêu tên, vị trí ứng tuyển và nơi bạn thấy tin. Thêm một câu cho thấy bạn hiểu công ty, ví dụ sản phẩm hay dự án bạn quan tâm."] },
      { heading: "Đoạn 2: Vì sao bạn phù hợp", paragraphs: ["Chọn hai yêu cầu quan trọng nhất trong tin tuyển dụng và đưa một bằng chứng cho mỗi yêu cầu. Bằng chứng có con số sẽ thuyết phục hơn tính từ."] },
      { heading: "Đoạn 3: Lời kết và bước tiếp theo", paragraphs: ["Cảm ơn người đọc, cho biết bạn sẵn sàng trao đổi và để lại số điện thoại. Kiểm tra chính tả, tên công ty và tên người nhận trước khi gửi."] },
    ],
  },
  {
    slug: "phuong-phap-star-tra-loi-phong-van",
    title: "Phương pháp STAR: trả lời câu hỏi tình huống khi phỏng vấn",
    excerpt: "Bối cảnh, nhiệm vụ, hành động, kết quả: bốn bước giúp câu trả lời của bạn rõ ràng và có bằng chứng.",
    category: "cam-nang-tim-viec", subCategory: "ky-nang-phong-van", author: AUTHOR, publishedAt: "2026-12-16", readMinutes: 5,
    tags: ["Phỏng vấn", "STAR"],
    sections: [
      { heading: "STAR là gì", paragraphs: ["STAR gồm Situation (bối cảnh), Task (nhiệm vụ của bạn), Action (hành động bạn làm) và Result (kết quả). Nhà tuyển dụng dùng câu hỏi tình huống vì cách bạn đã xử lý trong quá khứ là chỉ báo tốt cho cách bạn sẽ làm."] },
      { heading: "Phân bổ thời lượng", paragraphs: [], bullets: ["Bối cảnh và nhiệm vụ: khoảng 20% câu trả lời.", "Hành động: khoảng 60%, nói \"tôi\" thay vì \"chúng tôi\".", "Kết quả: khoảng 20%, có số liệu hoặc phản hồi cụ thể, kèm bài học rút ra."] },
      { heading: "Chuẩn bị sẵn ba câu chuyện", paragraphs: ["Một lần giải quyết xung đột, một lần làm việc dưới áp lực thời hạn và một lần mắc lỗi rồi sửa. Ba câu chuyện này đủ dùng cho phần lớn câu hỏi tình huống. Xem thêm bộ câu hỏi mẫu tại mục Công cụ > Câu hỏi phỏng vấn."] },
    ],
  },
  {
    slug: "phong-van-online-can-chuan-bi-gi",
    title: "Phỏng vấn online: danh sách kiểm tra 10 phút trước giờ hẹn",
    excerpt: "Mạng, âm thanh, ánh sáng, khung hình và tài liệu: những thứ cần kiểm tra để buổi phỏng vấn qua video suôn sẻ.",
    category: "cam-nang-tim-viec", subCategory: "ky-nang-phong-van", author: AUTHOR, publishedAt: "2026-12-14", readMinutes: 3,
    tags: ["Phỏng vấn", "Online"],
    sections: [
      { heading: "Kỹ thuật", paragraphs: [], bullets: ["Vào thử đường link trước 10 phút, cài sẵn ứng dụng nếu cần.", "Dùng tai nghe có micro để giảm tiếng vọng.", "Sạc đầy pin, tắt thông báo và các ứng dụng không cần thiết.", "Chuẩn bị phương án dự phòng: mạng di động, số điện thoại người phỏng vấn."] },
      { heading: "Khung hình", paragraphs: [], bullets: ["Camera ngang tầm mắt, ánh sáng chiếu từ phía trước.", "Phông nền gọn gàng, trung tính.", "Trang phục như đi phỏng vấn trực tiếp."] },
      { heading: "Trong buổi phỏng vấn", paragraphs: ["Nhìn vào camera khi nói, để màn hình ghi chú ngắn bên cạnh nhưng đừng đọc. Nếu mất kết nối, bình tĩnh gọi lại và tóm tắt ý đang nói dở."] },
    ],
  },
  {
    slug: "ke-hoach-tim-viec-30-ngay",
    title: "Kế hoạch tìm việc 30 ngày cho sinh viên năm cuối",
    excerpt: "Chia việc tìm việc thành bốn tuần: định hướng, chuẩn bị hồ sơ, ứng tuyển có chọn lọc và theo dõi phỏng vấn.",
    category: "cam-nang-tim-viec", subCategory: "kinh-nghiem-tim-viec", author: AUTHOR, publishedAt: "2026-12-11", readMinutes: 6,
    tags: ["Sinh viên", "Kế hoạch", "Fresher"],
    sections: [
      { heading: "Tuần 1: Biết mình muốn gì", paragraphs: ["Làm một bài trắc nghiệm Holland hoặc MBTI, chọn 2–3 vị trí mục tiêu và đọc 10 tin tuyển dụng cho mỗi vị trí để liệt kê kỹ năng hay được yêu cầu."] },
      { heading: "Tuần 2: Chuẩn bị hồ sơ", paragraphs: ["Hoàn thiện hồ sơ trên CareerConnect, nhờ nhà trường xác thực học vấn, viết CV một trang và một mẫu thư xin việc có thể chỉnh nhanh cho từng công ty."] },
      { heading: "Tuần 3: Ứng tuyển có chọn lọc", paragraphs: ["Mỗi ngày gửi 2–3 hồ sơ được chỉnh theo tin tuyển dụng thay vì rải hàng chục hồ sơ giống nhau. Ghi lại ngày nộp và trạng thái."] },
      { heading: "Tuần 4: Phỏng vấn và theo dõi", paragraphs: ["Luyện trả lời theo STAR, gửi email cảm ơn sau mỗi buổi phỏng vấn và hỏi lại nhà tuyển dụng nếu sau 7 ngày chưa có phản hồi."] },
    ],
  },
  {
    slug: "30-60-90-ngay-dau-tien-o-cong-viec-moi",
    title: "30 – 60 – 90 ngày đầu ở công việc mới: làm gì để qua thử việc",
    excerpt: "Ba giai đoạn học hỏi, đóng góp và chủ động giúp bạn để lại ấn tượng tốt trong thời gian thử việc.",
    category: "phat-trien-su-nghiep", subCategory: "ky-nang-cong-so", author: AUTHOR, publishedAt: "2026-12-19", readMinutes: 5,
    tags: ["Thử việc", "Người mới"],
    sections: [
      { heading: "30 ngày đầu: lắng nghe và học", paragraphs: ["Hiểu mục tiêu của nhóm, cách quản lý đánh giá kết quả và các quy trình nội bộ. Hỏi nhiều nhưng ghi chép lại để không hỏi lại một điều hai lần."] },
      { heading: "60 ngày: hoàn thành việc được giao thật chắc", paragraphs: ["Nhận một đầu việc cụ thể và làm trọn vẹn, đúng hạn. Chủ động báo tiến độ trước khi được hỏi."] },
      { heading: "90 ngày: đề xuất cải tiến", paragraphs: ["Khi đã hiểu công việc, đề xuất một cải tiến nhỏ có lợi cho nhóm. Hẹn quản lý trao đổi về kết quả thử việc và mục tiêu sáu tháng tới."] },
    ],
  },
  {
    slug: "xay-dung-ho-so-nang-luc-portfolio",
    title: "Xây dựng portfolio khi chưa có kinh nghiệm đi làm",
    excerpt: "Portfolio không chỉ cho dân thiết kế. Lập trình, marketing, phân tích dữ liệu đều có thể chứng minh năng lực bằng sản phẩm.",
    category: "phat-trien-su-nghiep", subCategory: "phat-trien-nang-luc", author: AUTHOR, publishedAt: "2026-12-13", readMinutes: 5,
    tags: ["Portfolio", "Sinh viên"],
    sections: [
      { heading: "Chọn 3 sản phẩm tốt nhất", paragraphs: ["Nhà tuyển dụng thường xem nhanh. Ba sản phẩm chất lượng, liên quan đến vị trí mục tiêu tốt hơn mười sản phẩm làm dở."] },
      { heading: "Mỗi sản phẩm kể một câu chuyện", paragraphs: [], bullets: ["Vấn đề cần giải quyết là gì?", "Bạn đã làm gì, dùng công cụ nào?", "Kết quả và điều bạn sẽ làm khác nếu làm lại."] },
      { heading: "Gợi ý theo ngành", paragraphs: [], bullets: ["Lập trình: kho mã nguồn có hướng dẫn chạy và bản demo.", "Marketing: kế hoạch nội dung cho một thương hiệu thật, kèm số liệu từ trang cá nhân hoặc câu lạc bộ.", "Phân tích dữ liệu: một báo cáo từ bộ dữ liệu công khai với kết luận rõ ràng."] },
    ],
  },
  {
    slug: "nganh-logistics-lam-gi",
    title: "Ngành Logistics làm gì? Vị trí, kỹ năng và lộ trình cho người mới",
    excerpt: "Từ nhân viên chứng từ, điều phối vận tải tới quản lý chuỗi cung ứng: bức tranh thực tế của ngành logistics.",
    category: "kien-thuc-nganh-nghe", subCategory: "tim-hieu-nganh-nghe", author: AUTHOR, publishedAt: "2026-12-17", readMinutes: 6,
    tags: ["Logistics", "Ngành nghề"],
    sections: [
      { heading: "Logistics gồm những mảng nào", paragraphs: ["Logistics là việc đưa hàng hoá từ nơi sản xuất tới người dùng đúng lúc, đúng chỗ với chi phí hợp lý. Các mảng chính gồm giao nhận vận tải quốc tế, kho bãi, vận tải nội địa, thủ tục hải quan và lập kế hoạch chuỗi cung ứng."] },
      { heading: "Vị trí phù hợp người mới", paragraphs: [], bullets: ["Nhân viên chứng từ xuất nhập khẩu.", "Nhân viên chăm sóc khách hàng logistics.", "Nhân viên điều phối kho, điều phối vận tải.", "Nhân viên mua hàng, kế hoạch."] },
      { heading: "Kỹ năng cần có", paragraphs: [], bullets: ["Tiếng Anh đọc hiểu chứng từ và giao tiếp email.", "Excel ở mức thành thạo hàm tra cứu và bảng tổng hợp.", "Hiểu điều kiện Incoterms và quy trình hải quan cơ bản.", "Cẩn thận, chịu được áp lực thời hạn."] },
    ],
  },
  {
    slug: "data-analyst-cho-nguoi-moi-bat-dau",
    title: "Data Analyst cho người mới: học gì, làm dự án gì để xin việc",
    excerpt: "SQL, Excel, công cụ trực quan hoá và tư duy kinh doanh: lộ trình 6 tháng cho người muốn vào nghề phân tích dữ liệu.",
    category: "kien-thuc-nganh-nghe", subCategory: "cong-nghe-thong-tin", author: AUTHOR, publishedAt: "2026-12-15", readMinutes: 6,
    tags: ["Dữ liệu", "CNTT", "Lộ trình"],
    sections: [
      { heading: "Công việc hằng ngày", paragraphs: ["Data Analyst trả lời câu hỏi kinh doanh bằng dữ liệu: doanh số tuần này giảm vì đâu, khách hàng nào sắp rời đi, chiến dịch nào hiệu quả. Phần lớn thời gian dành cho làm sạch dữ liệu và trình bày kết quả."] },
      { heading: "Lộ trình 6 tháng", paragraphs: [], bullets: ["Tháng 1–2: Excel và SQL (truy vấn, nối bảng, gom nhóm).", "Tháng 3: thống kê cơ bản và tư duy đặt câu hỏi kinh doanh.", "Tháng 4: Power BI hoặc Tableau để dựng báo cáo.", "Tháng 5–6: hai dự án hoàn chỉnh với dữ liệu thật và một bài viết trình bày kết quả."] },
      { heading: "Khi ứng tuyển", paragraphs: ["Đưa đường dẫn dự án lên đầu CV. Trong phỏng vấn, hãy kể cách bạn từ câu hỏi đi tới kết luận, không chỉ liệt kê công cụ đã dùng."] },
    ],
  },
  {
    slug: "doc-hieu-phieu-luong",
    title: "Đọc hiểu phiếu lương: lương gross, net, bảo hiểm và thuế",
    excerpt: "Vì sao lương thực nhận thấp hơn con số trong hợp đồng? Giải thích từng dòng trên phiếu lương.",
    category: "thi-truong-lao-dong", subCategory: "luong-thuong", author: AUTHOR, publishedAt: "2026-12-19", readMinutes: 5,
    tags: ["Lương", "Thuế TNCN", "Bảo hiểm"],
    sections: [
      { heading: "Gross và net", paragraphs: ["Lương gross là tổng thu nhập trước khi trừ bảo hiểm và thuế; lương net là số tiền bạn thực nhận. Khi thương lượng, hãy hỏi rõ con số là gross hay net."] },
      { heading: "Các khoản bị trừ", paragraphs: [], bullets: ["Bảo hiểm bắt buộc phần người lao động đóng: bảo hiểm xã hội, bảo hiểm y tế, bảo hiểm thất nghiệp, tính trên mức lương đóng bảo hiểm.", "Thuế thu nhập cá nhân: tính trên thu nhập sau khi trừ bảo hiểm và các khoản giảm trừ gia cảnh.", "Các khoản khác nếu có: đoàn phí, tạm ứng."] },
      { heading: "Phụ cấp nào không tính thuế", paragraphs: ["Một số khoản như tiền ăn giữa ca trong mức quy định, phụ cấp điện thoại, công tác phí theo quy chế có thể không tính vào thu nhập chịu thuế. Hãy xem quy chế lương của công ty."] },
      { heading: "Tự tính nhanh", paragraphs: ["Dùng công cụ Tính lương Gross – Net và Quyết toán thuế TNCN trên CareerConnect để kiểm tra phiếu lương của bạn."] },
    ],
  },
  {
    slug: "tro-cap-that-nghiep-can-biet",
    title: "Trợ cấp thất nghiệp: điều kiện, mức hưởng và thủ tục cần biết",
    excerpt: "Nghỉ việc chưa có việc mới? Bạn có thể được nhận trợ cấp thất nghiệp nếu đã đóng đủ bảo hiểm thất nghiệp.",
    category: "thi-truong-lao-dong", subCategory: "quyen-loi-nguoi-lao-dong", author: AUTHOR, publishedAt: "2026-12-18", readMinutes: 5,
    tags: ["Bảo hiểm thất nghiệp", "Quyền lợi"],
    sections: [
      { heading: "Điều kiện chính", paragraphs: [], bullets: ["Đã chấm dứt hợp đồng lao động đúng quy định (không đơn phương nghỉ trái luật).", "Đã đóng bảo hiểm thất nghiệp đủ thời gian tối thiểu theo luật trong khoảng thời gian trước khi nghỉ.", "Nộp hồ sơ tại trung tâm dịch vụ việc làm trong thời hạn quy định.", "Chưa tìm được việc làm sau thời gian chờ."] },
      { heading: "Mức hưởng và thời gian hưởng", paragraphs: ["Theo Luật Việc làm 2025, mức hưởng hằng tháng bằng 60% bình quân tiền lương đóng bảo hiểm thất nghiệp của 6 tháng gần nhất, có mức trần theo lương tối thiểu vùng. Đóng đủ 12 đến dưới 36 tháng được hưởng 3 tháng, sau đó cứ thêm 12 tháng đóng được thêm 1 tháng, tối đa 12 tháng."] },
      { heading: "Ước tính số tiền", paragraphs: ["Dùng công cụ Tính trợ cấp thất nghiệp trên CareerConnect để ước tính. Kết quả chỉ mang tính tham khảo; mức hưởng chính thức do cơ quan có thẩm quyền quyết định."] },
    ],
  },
  {
    slug: "hop-dong-lao-dong-can-doc-ky",
    title: "Ký hợp đồng lao động lần đầu: 8 điều khoản cần đọc kỹ",
    excerpt: "Loại hợp đồng, lương, thời gian thử việc, bảo hiểm, nghỉ phép… những điều khoản ảnh hưởng trực tiếp tới quyền lợi của bạn.",
    category: "thi-truong-lao-dong", subCategory: "quyen-loi-nguoi-lao-dong", author: AUTHOR, publishedAt: "2026-12-16", readMinutes: 5,
    tags: ["Hợp đồng", "Quyền lợi", "Người mới"],
    sections: [
      { heading: "Tám điều khoản cần kiểm tra", paragraphs: [], bullets: ["Loại hợp đồng: xác định thời hạn hay không xác định thời hạn.", "Công việc và địa điểm làm việc có đúng như đã trao đổi.", "Mức lương, hình thức và kỳ trả lương; lương đóng bảo hiểm.", "Thời gian thử việc và mức lương thử việc (không thấp hơn 85% lương chính thức).", "Thời giờ làm việc, làm thêm giờ và cách tính lương làm thêm.", "Số ngày nghỉ phép năm.", "Bảo hiểm xã hội, y tế, thất nghiệp.", "Điều kiện chấm dứt hợp đồng và thời hạn báo trước."] },
      { heading: "Những điểm bất thường", paragraphs: ["Cẩn thận với điều khoản phạt khi nghỉ việc, yêu cầu đặt cọc hoặc giữ bằng gốc. Người sử dụng lao động không được giữ bản chính giấy tờ tuỳ thân, văn bằng của người lao động."] },
    ],
  },
  {
    slug: "viet-tin-tuyen-dung-thu-hut-sinh-vien",
    title: "Viết tin tuyển dụng thu hút sinh viên: 6 điều Gen Z muốn thấy",
    excerpt: "Khoảng lương rõ ràng, lộ trình học hỏi và thời gian phản hồi là những điều sinh viên đọc đầu tiên.",
    category: "cam-nang-tuyen-dung", subCategory: "kinh-nghiem-tuyen-dung", author: AUTHOR, publishedAt: "2026-12-17", readMinutes: 4,
    tags: ["Tuyển dụng", "Gen Z", "Tin tuyển dụng"],
    sections: [
      { heading: "Sáu điều nên có", paragraphs: [], bullets: ["Khoảng lương hoặc mức phụ cấp thực tập cụ thể.", "Một ngày làm việc trông như thế nào.", "Người hướng dẫn và những gì ứng viên sẽ học được.", "Hình thức làm việc: tại văn phòng, hybrid hay từ xa, có linh hoạt lịch học không.", "Quy trình tuyển dụng gồm mấy vòng, mất bao lâu.", "Cam kết thời gian phản hồi hồ sơ."] },
      { heading: "Nên tránh", paragraphs: ["Danh sách yêu cầu quá dài cho vị trí thực tập, từ ngữ chung chung như \"môi trường năng động\" mà không có ví dụ, và yêu cầu không liên quan tới công việc."] },
    ],
  },
  {
    slug: "careerconnect-ra-mat-cong-cu-tai-chinh",
    title: "CareerConnect ra mắt bộ công cụ thuế, trợ cấp thất nghiệp và câu hỏi phỏng vấn",
    excerpt: "Bốn công cụ mới giúp người đi làm tính thuế cả năm, ước tính trợ cấp thất nghiệp, lập kế hoạch tiết kiệm và luyện phỏng vấn.",
    category: "cam-nang-tuyen-dung", subCategory: "tin-tuc-careerconnect", author: AUTHOR, publishedAt: "2026-12-21", readMinutes: 2,
    tags: ["CareerConnect", "Công cụ"],
    sections: [
      { heading: "Có gì mới", paragraphs: [], bullets: ["Quyết toán thuế TNCN: biết mình được hoàn hay phải nộp thêm.", "Tính trợ cấp thất nghiệp theo Luật Việc làm 2025.", "Kế hoạch tiết kiệm với lãi kép.", "Bộ câu hỏi phỏng vấn kèm câu trả lời mẫu."] },
      { heading: "Trang thông tin mới", paragraphs: ["Chúng tôi cũng bổ sung các trang Giới thiệu, Hỏi đáp, Tìm việc an toàn, Điều khoản sử dụng, Chính sách bảo mật và Quy chế hoạt động ở chân trang."] },
    ],
  },
];

export const sortedPosts = () => [...BLOG_POSTS].sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
export const findCategory = (slug: string) => BLOG_CATEGORIES.find(c => c.slug === slug);
export const findSubCategory = (parent: string, slug: string) => findCategory(parent)?.children.find(c => c.slug === slug);
export const findPost = (slug: string) => BLOG_POSTS.find(p => p.slug === slug);
export const formatBlogDate = (iso: string) => new Date(`${iso}T00:00:00`).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" });

export const BLOG_MENU_ITEMS = [
  { id: "blog-home", label: "Trang chủ Blog", href: "/blog" },
  ...BLOG_CATEGORIES.map(c => ({
    id: `blog-${c.slug}`,
    label: c.name,
    children: [{ id: `blog-${c.slug}-all`, label: "Tất cả bài viết", href: `/blog/chuyen-muc/${c.slug}` }, ...c.children.map(s => ({ id: `blog-${c.slug}-${s.slug}`, label: s.name, href: `/blog/chuyen-muc/${c.slug}/${s.slug}` }))],
  })),
];
