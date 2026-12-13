// La bàn hướng nghiệp: nội dung định hướng do CareerConnect biên soạn cho từng khối ngành.
// Đây là mô tả lộ trình phổ biến để tham khảo, không phải thống kê từ dữ liệu ứng viên.

export type CompassStage = { stage: string; years: string; roles: string[]; focus: string };
export type CompassField = {
  slug: string;
  name: string;
  majors: string[];
  holland: string;
  intro: string;
  roles: string[];
  employers: string[];
  path: CompassStage[];
  hardSkills: string[];
  softSkills: string[];
  certificates: string[];
  searchKeyword: string;
};

export const COMPASS_FIELDS: CompassField[] = [
  {
    slug: "cong-nghe-thong-tin", name: "Công nghệ thông tin", majors: ["Khoa học máy tính", "Kỹ thuật phần mềm", "Hệ thống thông tin", "An toàn thông tin", "Trí tuệ nhân tạo"], holland: "IRC",
    intro: "Khối ngành có nhu cầu tuyển dụng lớn và lộ trình rõ ràng theo năng lực. Người học có thể đi sâu chuyên môn kỹ thuật hoặc chuyển dần sang quản lý sản phẩm, dự án.",
    roles: ["Lập trình viên web, di động", "Kỹ sư kiểm thử (QA/QC)", "Kỹ sư dữ liệu, phân tích dữ liệu", "Kỹ sư DevOps, hạ tầng đám mây", "Chuyên viên an ninh mạng"],
    employers: ["Công ty phần mềm, gia công phần mềm", "Ngân hàng, công ty tài chính", "Doanh nghiệp thương mại điện tử", "Công ty khởi nghiệp công nghệ", "Bộ phận CNTT của tập đoàn"],
    path: [
      { stage: "Khởi đầu", years: "0–2 năm", roles: ["Thực tập sinh", "Lập trình viên Fresher/Junior"], focus: "Thành thạo một ngôn ngữ, quy trình Git, viết mã sạch và làm việc theo Agile." },
      { stage: "Phát triển", years: "3–5 năm", roles: ["Lập trình viên Middle/Senior", "Trưởng nhóm kỹ thuật"], focus: "Thiết kế hệ thống, tối ưu hiệu năng, hướng dẫn người mới." },
      { stage: "Chuyên gia / Quản lý", years: "5 năm trở lên", roles: ["Kiến trúc sư giải pháp", "Quản lý kỹ thuật", "Giám đốc công nghệ (CTO)"], focus: "Định hướng công nghệ, quản lý đội ngũ và ngân sách." },
    ],
    hardSkills: ["Cấu trúc dữ liệu và giải thuật", "Cơ sở dữ liệu SQL/NoSQL", "Điện toán đám mây", "Kiểm thử tự động"], softSkills: ["Tự học", "Giải quyết vấn đề", "Làm việc nhóm", "Tiếng Anh chuyên ngành"], certificates: ["Chứng chỉ điện toán đám mây (AWS, Azure, Google Cloud)", "Chứng chỉ ISTQB cho kiểm thử", "Chứng chỉ an ninh mạng (CompTIA Security+, CEH)"], searchKeyword: "lập trình",
  },
  {
    slug: "kinh-te-quan-tri", name: "Kinh tế – Quản trị kinh doanh", majors: ["Quản trị kinh doanh", "Kinh doanh quốc tế", "Thương mại điện tử", "Kinh tế học"], holland: "ESC",
    intro: "Khối ngành đa dụng, có thể làm ở hầu hết doanh nghiệp. Lợi thế nằm ở kỹ năng giao tiếp, tư duy kinh doanh và khả năng ra quyết định dựa trên số liệu.",
    roles: ["Chuyên viên kinh doanh", "Chuyên viên phát triển thị trường", "Chuyên viên mua hàng", "Trợ lý giám đốc", "Chuyên viên vận hành"],
    employers: ["Doanh nghiệp sản xuất, phân phối", "Tập đoàn đa quốc gia", "Công ty bán lẻ", "Doanh nghiệp xuất nhập khẩu"],
    path: [
      { stage: "Khởi đầu", years: "0–2 năm", roles: ["Nhân viên kinh doanh", "Chuyên viên vận hành"], focus: "Hiểu sản phẩm, khách hàng, quy trình bán hàng và báo cáo." },
      { stage: "Phát triển", years: "3–5 năm", roles: ["Trưởng nhóm kinh doanh", "Quản lý khu vực"], focus: "Quản lý chỉ tiêu, đội nhóm và quan hệ khách hàng lớn." },
      { stage: "Quản lý", years: "5 năm trở lên", roles: ["Giám đốc kinh doanh", "Giám đốc vận hành"], focus: "Chiến lược tăng trưởng, ngân sách và phát triển tổ chức." },
    ],
    hardSkills: ["Phân tích thị trường", "Excel, báo cáo số liệu", "Đàm phán hợp đồng", "Quản lý dự án"], softSkills: ["Giao tiếp, thuyết phục", "Lãnh đạo", "Quản lý thời gian"], certificates: ["Chứng chỉ quản lý dự án (PMP, CAPM)", "Chứng chỉ tiếng Anh (IELTS, TOEIC)"], searchKeyword: "kinh doanh",
  },
  {
    slug: "marketing-truyen-thong", name: "Marketing – Truyền thông", majors: ["Marketing", "Quan hệ công chúng", "Báo chí", "Truyền thông đa phương tiện"], holland: "AES",
    intro: "Ngành kết hợp sáng tạo và phân tích. Kỹ năng số (quảng cáo trực tuyến, đo lường dữ liệu) ngày càng quan trọng bên cạnh khả năng viết và kể chuyện.",
    roles: ["Chuyên viên digital marketing", "Chuyên viên nội dung", "Chuyên viên thương hiệu", "Chuyên viên PR, tổ chức sự kiện", "Chuyên viên SEO"],
    employers: ["Agency quảng cáo, truyền thông", "Phòng marketing doanh nghiệp", "Tòa soạn, nền tảng số", "Thương hiệu tiêu dùng"],
    path: [
      { stage: "Khởi đầu", years: "0–2 năm", roles: ["Thực tập sinh marketing", "Chuyên viên nội dung"], focus: "Viết nội dung, vận hành kênh, đọc chỉ số cơ bản." },
      { stage: "Phát triển", years: "3–5 năm", roles: ["Trưởng nhóm marketing", "Quản lý thương hiệu"], focus: "Lập kế hoạch chiến dịch, quản lý ngân sách, đo lường hiệu quả." },
      { stage: "Quản lý", years: "5 năm trở lên", roles: ["Giám đốc marketing", "Giám đốc truyền thông"], focus: "Chiến lược thương hiệu và tăng trưởng." },
    ],
    hardSkills: ["Quảng cáo trực tuyến", "Phân tích web", "Viết nội dung", "Thiết kế cơ bản"], softSkills: ["Sáng tạo", "Nắm bắt xu hướng", "Thuyết trình"], certificates: ["Chứng chỉ Google Ads, Google Analytics", "Chứng chỉ Meta Blueprint"], searchKeyword: "marketing",
  },
  {
    slug: "tai-chinh-ke-toan", name: "Tài chính – Kế toán – Ngân hàng", majors: ["Kế toán", "Kiểm toán", "Tài chính – Ngân hàng", "Bảo hiểm"], holland: "CEI",
    intro: "Khối ngành đòi hỏi sự chính xác và hiểu biết quy định. Chứng chỉ nghề nghiệp quốc tế giúp tăng tốc thăng tiến rõ rệt.",
    roles: ["Kế toán viên", "Kiểm toán viên", "Chuyên viên tín dụng", "Chuyên viên phân tích tài chính", "Giao dịch viên ngân hàng"],
    employers: ["Ngân hàng thương mại", "Công ty kiểm toán", "Công ty chứng khoán, bảo hiểm", "Phòng tài chính doanh nghiệp"],
    path: [
      { stage: "Khởi đầu", years: "0–2 năm", roles: ["Kế toán viên", "Trợ lý kiểm toán", "Giao dịch viên"], focus: "Nắm chuẩn mực kế toán, thuế và phần mềm kế toán." },
      { stage: "Phát triển", years: "3–5 năm", roles: ["Kế toán tổng hợp", "Kiểm toán viên chính", "Chuyên viên phân tích"], focus: "Lập báo cáo tài chính, phân tích và kiểm soát rủi ro." },
      { stage: "Quản lý", years: "5 năm trở lên", roles: ["Kế toán trưởng", "Giám đốc tài chính (CFO)"], focus: "Hoạch định tài chính, quản trị dòng tiền và tuân thủ." },
    ],
    hardSkills: ["Chuẩn mực kế toán Việt Nam và quốc tế", "Luật thuế", "Excel nâng cao", "Phân tích báo cáo tài chính"], softSkills: ["Cẩn thận, trung thực", "Tư duy logic", "Quản lý áp lực thời hạn"], certificates: ["Chứng chỉ kế toán trưởng", "ACCA, CPA", "CFA"], searchKeyword: "kế toán",
  },
  {
    slug: "ky-thuat-cong-nghiep", name: "Kỹ thuật – Công nghiệp", majors: ["Kỹ thuật cơ khí", "Kỹ thuật điện – điện tử", "Tự động hóa", "Kỹ thuật ô tô"], holland: "RIC",
    intro: "Ngành gắn với sản xuất, máy móc và công nghệ. Nhu cầu cao ở các khu công nghiệp, nhà máy FDI và lĩnh vực năng lượng.",
    roles: ["Kỹ sư thiết kế cơ khí", "Kỹ sư điện", "Kỹ sư tự động hóa", "Kỹ sư bảo trì", "Kỹ sư quản lý sản xuất"],
    employers: ["Nhà máy sản xuất, FDI", "Công ty năng lượng", "Doanh nghiệp ô tô, xe máy", "Công ty xây lắp điện"],
    path: [
      { stage: "Khởi đầu", years: "0–2 năm", roles: ["Kỹ sư thực tập", "Kỹ thuật viên"], focus: "Đọc bản vẽ, vận hành, an toàn lao động." },
      { stage: "Phát triển", years: "3–5 năm", roles: ["Kỹ sư chính", "Trưởng ca, trưởng bộ phận"], focus: "Cải tiến quy trình, quản lý chất lượng." },
      { stage: "Quản lý", years: "5 năm trở lên", roles: ["Quản lý nhà máy", "Giám đốc kỹ thuật"], focus: "Hiệu suất sản xuất, đầu tư thiết bị, quản lý đội ngũ." },
    ],
    hardSkills: ["AutoCAD, SolidWorks", "PLC, hệ thống điều khiển", "Lean, 5S, Kaizen"], softSkills: ["Kỷ luật", "Giải quyết sự cố", "Làm việc theo ca, nhóm"], certificates: ["Chứng chỉ an toàn lao động", "Six Sigma"], searchKeyword: "kỹ sư",
  },
  {
    slug: "y-duoc", name: "Y – Dược – Sức khỏe", majors: ["Y khoa", "Dược học", "Điều dưỡng", "Kỹ thuật xét nghiệm"], holland: "ISR",
    intro: "Ngành có thời gian đào tạo dài và yêu cầu chứng chỉ hành nghề, nhưng ổn định và có ý nghĩa xã hội cao.",
    roles: ["Bác sĩ", "Dược sĩ", "Điều dưỡng", "Kỹ thuật viên xét nghiệm", "Trình dược viên"],
    employers: ["Bệnh viện công và tư", "Phòng khám", "Công ty dược phẩm", "Chuỗi nhà thuốc"],
    path: [
      { stage: "Khởi đầu", years: "0–2 năm", roles: ["Thực hành có hướng dẫn", "Điều dưỡng, dược sĩ mới"], focus: "Hoàn thành thời gian thực hành để được cấp giấy phép hành nghề." },
      { stage: "Phát triển", years: "3–5 năm", roles: ["Bác sĩ, dược sĩ chính", "Điều dưỡng trưởng nhóm"], focus: "Chuyên sâu một chuyên khoa, học sau đại học." },
      { stage: "Chuyên gia / Quản lý", years: "5 năm trở lên", roles: ["Trưởng khoa", "Quản lý nhà thuốc, phòng khám"], focus: "Chuyên môn sâu, đào tạo, quản lý cơ sở." },
    ],
    hardSkills: ["Kiến thức lâm sàng", "Quy trình an toàn người bệnh", "Ngoại ngữ chuyên ngành"], softSkills: ["Đồng cảm", "Chịu áp lực", "Giao tiếp với người bệnh"], certificates: ["Giấy phép hành nghề khám bệnh, chữa bệnh", "Chứng chỉ hành nghề dược"], searchKeyword: "dược",
  },
  {
    slug: "giao-duc", name: "Giáo dục – Đào tạo", majors: ["Sư phạm các môn", "Giáo dục mầm non", "Tâm lý học giáo dục", "Ngôn ngữ"], holland: "SAE",
    intro: "Ngoài trường học, người học sư phạm còn có thể làm ở trung tâm ngoại ngữ, nền tảng giáo dục trực tuyến và bộ phận đào tạo doanh nghiệp.",
    roles: ["Giáo viên", "Giảng viên trung tâm", "Chuyên viên đào tạo doanh nghiệp", "Chuyên viên phát triển nội dung học tập", "Chuyên viên tư vấn tuyển sinh"],
    employers: ["Trường công lập, tư thục", "Trung tâm ngoại ngữ, kỹ năng", "Công ty công nghệ giáo dục", "Phòng nhân sự – đào tạo doanh nghiệp"],
    path: [
      { stage: "Khởi đầu", years: "0–2 năm", roles: ["Giáo viên, trợ giảng"], focus: "Phương pháp giảng dạy, quản lý lớp học." },
      { stage: "Phát triển", years: "3–5 năm", roles: ["Giáo viên chủ nhiệm, tổ trưởng", "Chuyên viên thiết kế khóa học"], focus: "Đổi mới phương pháp, phát triển chương trình." },
      { stage: "Quản lý", years: "5 năm trở lên", roles: ["Quản lý học thuật", "Hiệu trưởng, giám đốc trung tâm"], focus: "Chất lượng đào tạo và quản lý tổ chức." },
    ],
    hardSkills: ["Thiết kế bài giảng", "Công cụ dạy học số", "Đánh giá người học"], softSkills: ["Kiên nhẫn", "Thuyết trình", "Truyền cảm hứng"], certificates: ["Chứng chỉ nghiệp vụ sư phạm", "TESOL, CELTA cho giáo viên tiếng Anh"], searchKeyword: "giáo viên",
  },
  {
    slug: "ngon-ngu-du-lich", name: "Ngôn ngữ – Du lịch – Khách sạn", majors: ["Ngôn ngữ Anh, Nhật, Hàn, Trung", "Quản trị du lịch và lữ hành", "Quản trị khách sạn"], holland: "SEA",
    intro: "Ngoại ngữ mở ra cơ hội ở doanh nghiệp FDI, du lịch và dịch vụ. Kết hợp ngoại ngữ với một chuyên môn khác giúp tăng giá trị trên thị trường lao động.",
    roles: ["Biên – phiên dịch viên", "Hướng dẫn viên du lịch", "Lễ tân, quản lý khách sạn", "Trợ lý tiếng Nhật, Hàn, Trung", "Điều hành tour"],
    employers: ["Doanh nghiệp FDI", "Công ty du lịch, lữ hành", "Khách sạn, khu nghỉ dưỡng", "Công ty dịch thuật"],
    path: [
      { stage: "Khởi đầu", years: "0–2 năm", roles: ["Nhân viên lễ tân", "Phiên dịch viên", "Hướng dẫn viên"], focus: "Thành thạo nghiệp vụ, phục vụ khách hàng chuẩn mực." },
      { stage: "Phát triển", years: "3–5 năm", roles: ["Giám sát bộ phận", "Điều hành tour"], focus: "Quản lý ca, xử lý tình huống, phát triển sản phẩm." },
      { stage: "Quản lý", years: "5 năm trở lên", roles: ["Quản lý khách sạn", "Giám đốc kinh doanh du lịch"], focus: "Doanh thu, chất lượng dịch vụ và đội ngũ." },
    ],
    hardSkills: ["Ngoại ngữ thành thạo", "Nghiệp vụ lễ tân, buồng, nhà hàng", "Phần mềm đặt phòng"], softSkills: ["Giao tiếp đa văn hóa", "Ứng biến", "Thái độ phục vụ"], certificates: ["JLPT, TOPIK, HSK, IELTS", "Thẻ hướng dẫn viên du lịch"], searchKeyword: "phiên dịch",
  },
  {
    slug: "thiet-ke-kien-truc", name: "Thiết kế – Kiến trúc – Mỹ thuật", majors: ["Thiết kế đồ họa", "Kiến trúc", "Thiết kế nội thất", "Thiết kế thời trang"], holland: "ARE",
    intro: "Hồ sơ năng lực (portfolio) quan trọng hơn bằng cấp. Người làm thiết kế có thể làm tự do, làm cho agency hoặc phòng thiết kế của doanh nghiệp.",
    roles: ["Nhà thiết kế đồ họa", "Nhà thiết kế UI/UX", "Kiến trúc sư", "Thiết kế nội thất", "Họa sĩ minh họa"],
    employers: ["Agency sáng tạo", "Công ty kiến trúc, nội thất", "Công ty công nghệ", "Thương hiệu thời trang"],
    path: [
      { stage: "Khởi đầu", years: "0–2 năm", roles: ["Thiết kế viên Junior"], focus: "Thành thạo công cụ, xây dựng portfolio." },
      { stage: "Phát triển", years: "3–5 năm", roles: ["Thiết kế viên Senior", "Trưởng nhóm thiết kế"], focus: "Tư duy giải pháp, làm việc trực tiếp với khách hàng." },
      { stage: "Quản lý", years: "5 năm trở lên", roles: ["Giám đốc sáng tạo", "Kiến trúc sư chủ trì"], focus: "Định hướng thẩm mỹ, quản lý dự án và đội ngũ." },
    ],
    hardSkills: ["Bộ công cụ thiết kế (Figma, Adobe)", "Phần mềm dựng hình 3D", "Nguyên lý thị giác"], softSkills: ["Sáng tạo", "Tiếp nhận góp ý", "Trình bày ý tưởng"], certificates: ["Chứng chỉ hành nghề kiến trúc", "Chứng chỉ UX (Google UX Design)"], searchKeyword: "thiết kế",
  },
  {
    slug: "logistics", name: "Logistics – Chuỗi cung ứng", majors: ["Logistics và quản lý chuỗi cung ứng", "Kinh tế vận tải", "Kinh doanh quốc tế"], holland: "CER",
    intro: "Ngành tăng trưởng nhanh nhờ thương mại điện tử và xuất nhập khẩu. Đòi hỏi nắm vững thủ tục hải quan, tối ưu vận hành và ngoại ngữ.",
    roles: ["Nhân viên chứng từ xuất nhập khẩu", "Chuyên viên điều phối vận tải", "Chuyên viên mua hàng", "Quản lý kho", "Chuyên viên kế hoạch chuỗi cung ứng"],
    employers: ["Công ty giao nhận, vận tải", "Doanh nghiệp xuất nhập khẩu", "Sàn thương mại điện tử", "Nhà máy sản xuất"],
    path: [
      { stage: "Khởi đầu", years: "0–2 năm", roles: ["Nhân viên chứng từ", "Nhân viên kho"], focus: "Thủ tục hải quan, quy trình kho, phần mềm quản lý." },
      { stage: "Phát triển", years: "3–5 năm", roles: ["Trưởng nhóm điều phối", "Chuyên viên kế hoạch"], focus: "Tối ưu chi phí, quản lý nhà cung cấp." },
      { stage: "Quản lý", years: "5 năm trở lên", roles: ["Quản lý chuỗi cung ứng", "Giám đốc logistics"], focus: "Thiết kế mạng lưới, chiến lược cung ứng." },
    ],
    hardSkills: ["Nghiệp vụ hải quan", "Incoterms", "Phần mềm ERP, WMS"], softSkills: ["Đàm phán", "Xử lý tình huống", "Tỉ mỉ"], certificates: ["Chứng chỉ nghiệp vụ khai hải quan", "Chứng chỉ FIATA"], searchKeyword: "xuất nhập khẩu",
  },
  {
    slug: "luat", name: "Luật", majors: ["Luật", "Luật kinh tế", "Luật quốc tế"], holland: "EIS",
    intro: "Ngành luật có thể đi theo hướng hành nghề luật sư, pháp chế doanh nghiệp hoặc làm trong cơ quan nhà nước.",
    roles: ["Chuyên viên pháp chế", "Trợ lý luật sư", "Luật sư", "Chuyên viên tuân thủ", "Công chứng viên"],
    employers: ["Công ty luật", "Phòng pháp chế doanh nghiệp, ngân hàng", "Cơ quan nhà nước", "Văn phòng công chứng"],
    path: [
      { stage: "Khởi đầu", years: "0–2 năm", roles: ["Trợ lý luật sư", "Chuyên viên pháp chế"], focus: "Nghiên cứu hồ sơ, soạn thảo văn bản, học nghề luật sư." },
      { stage: "Phát triển", years: "3–5 năm", roles: ["Luật sư", "Trưởng nhóm pháp chế"], focus: "Tư vấn độc lập, tranh tụng, đàm phán hợp đồng." },
      { stage: "Quản lý", years: "5 năm trở lên", roles: ["Luật sư thành viên", "Giám đốc pháp chế"], focus: "Quản lý khách hàng lớn, chiến lược pháp lý." },
    ],
    hardSkills: ["Soạn thảo văn bản pháp lý", "Nghiên cứu pháp luật", "Tiếng Anh pháp lý"], softSkills: ["Lập luận chặt chẽ", "Đàm phán", "Bảo mật thông tin"], certificates: ["Chứng chỉ hành nghề luật sư", "Chứng chỉ công chứng viên"], searchKeyword: "pháp chế",
  },
  {
    slug: "nong-nghiep-moi-truong", name: "Nông nghiệp – Môi trường – Thực phẩm", majors: ["Nông học", "Công nghệ thực phẩm", "Khoa học môi trường", "Công nghệ sinh học"], holland: "RIS",
    intro: "Nông nghiệp công nghệ cao, an toàn thực phẩm và phát triển bền vững đang tạo ra nhiều vị trí mới cho người trẻ.",
    roles: ["Kỹ sư nông nghiệp", "Chuyên viên kiểm soát chất lượng thực phẩm", "Chuyên viên môi trường", "Nghiên cứu viên sinh học", "Chuyên viên ESG"],
    employers: ["Doanh nghiệp nông nghiệp công nghệ cao", "Nhà máy chế biến thực phẩm", "Công ty tư vấn môi trường", "Viện nghiên cứu"],
    path: [
      { stage: "Khởi đầu", years: "0–2 năm", roles: ["Kỹ thuật viên", "Nhân viên QA/QC"], focus: "Quy trình sản xuất, tiêu chuẩn an toàn." },
      { stage: "Phát triển", years: "3–5 năm", roles: ["Kỹ sư chính", "Trưởng phòng chất lượng"], focus: "Cải tiến quy trình, đạt chứng nhận." },
      { stage: "Quản lý", years: "5 năm trở lên", roles: ["Giám đốc sản xuất", "Chuyên gia tư vấn"], focus: "Chiến lược bền vững, quản lý dự án lớn." },
    ],
    hardSkills: ["Tiêu chuẩn HACCP, ISO 22000, GlobalG.A.P", "Phân tích mẫu", "Đánh giá tác động môi trường"], softSkills: ["Tỉ mỉ", "Làm việc thực địa", "Báo cáo"], certificates: ["Chứng chỉ chuyên gia đánh giá ISO", "Chứng chỉ an toàn thực phẩm"], searchKeyword: "thực phẩm",
  },
];
