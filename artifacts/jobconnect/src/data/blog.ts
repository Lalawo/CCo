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
    accent: "#bd1e46",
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
