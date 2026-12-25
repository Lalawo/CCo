import { DEFAULT_WEIGHTS, type Career360State, type FieldProfile } from "../lib/career-360.ts";

// Nội dung Bản đồ 360° chọn ngành, chọn trường. Phần gợi ý do CareerConnect biên soạn;
// các mốc và quy định tuyển sinh có kèm nguồn, cập nhật ngày 25/12/2026.

export type CheckItem = { id: string; label: string; how: string; where: string; must?: boolean };
export type Angle = {
  id: string; name: string; question: string; color: string; warning: string;
  links: { label: string; href: string }[];
  items: CheckItem[];
};

export const ANGLES: Angle[] = [
  {
    id: "ban-than", name: "Bản thân em", question: "Em thích gì, giỏi gì, coi trọng điều gì?", color: "#e0264f",
    warning: "Lý do duy nhất là bạn bè chọn, ngành đang hot hoặc bố mẹ muốn.",
    links: [{ label: "Trắc nghiệm Holland", href: "/cong-cu/trac-nghiem/holland" }, { label: "Khám phá bản thân", href: "/dinh-huong/ban-than" }],
    items: [
      { id: "bt-so-thich", must: true, label: "Sở thích nghề nghiệp", how: "Em quên thời gian khi làm gì: với máy móc, con người, con số, ý tưởng hay thiên nhiên?", where: "Trắc nghiệm Holland, nhật ký hoạt động" },
      { id: "bt-nang-luc", must: true, label: "Năng lực học tập theo môn", how: "Xem điểm qua nhiều học kỳ. Môn tiến bộ đều đáng tin hơn một lần điểm cao.", where: "Học bạ, điểm thi thử" },
      { id: "bt-gia-tri", must: true, label: "Ba giá trị em coi trọng nhất", how: "Thu nhập, ổn định, tự do, sáng tạo hay giúp người khác?", where: "Tự xếp hạng, nói chuyện với phụ huynh" },
      { id: "bt-suc-khoe", must: true, label: "Sức khỏe và điều kiện riêng", how: "Một số ngành có yêu cầu về thị lực, sức khỏe hoặc năng khiếu.", where: "Thông tin tuyển sinh, khám sức khỏe" },
      { id: "bt-gia-dinh", label: "Ý kiến gia đình", how: "Tách điều gia đình lo (tiền, xa nhà, việc làm) với điều gia đình thích.", where: "Buổi nói chuyện có ghi chép" },
    ],
  },
  {
    id: "nganh-hoc", name: "Ngành học", question: "Bốn năm tới em học những gì, khó ở đâu?", color: "#f0702f",
    warning: "Chưa từng xem chương trình học, hoặc rất ngại môn nền tảng của ngành.",
    links: [{ label: "Tìm ngành học", href: "/nganh-hoc" }, { label: "So sánh chương trình", href: "/so-sanh/chuong-trinh" }],
    items: [
      { id: "nh-chuong-trinh", must: true, label: "Các môn học từng năm", how: "Hai ngành tên gần giống nhau có thể học rất khác.", where: "Chương trình đào tạo trên web khoa" },
      { id: "nh-mon-kho", must: true, label: "Môn nền tảng và môn khó nhất", how: "Nếu em sợ môn chiếm nhiều tín chỉ nhất, hãy cân nhắc lại.", where: "Sinh viên năm 2, năm 3" },
      { id: "nh-ma-nganh", must: true, label: "Mã ngành và tên ngành", how: "Danh mục ngành thay đổi từ tuyển sinh 2027, tên cũ có thể đã gộp hoặc đổi.", where: "Thông tin tuyển sinh 2027 của trường" },
      { id: "nh-bang-cap", must: true, label: "Số năm học và yêu cầu hành nghề", how: "Y, dược, luật, sư phạm có thể cần học hoặc thực hành thêm sau tốt nghiệp.", where: "Khoa, cơ quan quản lý nghề" },
      { id: "nh-dau-ra", label: "Chuẩn đầu ra ngoại ngữ, tin học", how: "Thiếu chuẩn đầu ra có thể làm chậm ngày tốt nghiệp.", where: "Quy chế đào tạo" },
    ],
  },
  {
    id: "viec-lam", name: "Nghề và việc làm", question: "Ra trường làm gì, lương bao nhiêu?", color: "#d99a08",
    warning: "Không kể được một ngày làm việc của nghề đó.",
    links: [{ label: "La bàn hướng nghiệp", href: "/cong-cu/la-ban-huong-nghiep" }, { label: "Tra cứu lương", href: "/luong" }],
    items: [
      { id: "vl-vi-tri", must: true, label: "Ít nhất ba vị trí làm được", how: "Ghi rõ tên vị trí và nơi tuyển.", where: "Tin tuyển dụng thật, cựu sinh viên" },
      { id: "vl-mot-ngay", must: true, label: "Một ngày làm việc", how: "Làm gì, với ai, ở đâu, có ca đêm hay đi công trình không?", where: "Phỏng vấn người làm nghề" },
      { id: "vl-luong", must: true, label: "Khoảng lương khởi điểm", how: "Xem khoảng lương, ghi rõ năm và khu vực, không lấy một con số trung bình.", where: "Tra cứu lương, tin tuyển dụng" },
      { id: "vl-dung-nganh", must: true, label: "Tỷ lệ có việc đúng ngành", how: "Hỏi thêm: khảo sát bao nhiêu người, sau bao lâu?", where: "Báo cáo khảo sát của trường" },
      { id: "vl-ai", label: "Tác động của AI và tự động hóa", how: "Phần việc nào máy làm được, phần nào vẫn cần người?", where: "Người trong nghề từ 3 năm" },
    ],
  },
  {
    id: "truong", name: "Trường", question: "Trường dạy ngành này có tốt thật không?", color: "#1f9d61",
    warning: "Trường không công khai số liệu, hoặc chỉ quảng cáo mà không có nguồn.",
    links: [{ label: "Danh sách trường", href: "/truong-hoc" }, { label: "So sánh trường", href: "/so-sanh/truong-hoc" }],
    items: [
      { id: "tr-duoc-phep", must: true, label: "Mã trường, mã ngành, cơ sở học", how: "Kiểm tra trường đang tuyển sinh ngành này năm nay.", where: "Thông tin tuyển sinh chính thức" },
      { id: "tr-kiem-dinh", must: true, label: "Kiểm định chất lượng", how: "Phân biệt kiểm định cả trường và kiểm định từng chương trình. Xem ngày hết hạn.", where: "Báo cáo của trường, tổ chức kiểm định" },
      { id: "tr-tot-nghiep", must: true, label: "Tốt nghiệp đúng hạn và thôi học", how: "Thôi học năm đầu cao là tín hiệu cần hỏi kỹ.", where: "Báo cáo thường niên, mục công khai" },
      { id: "tr-viec-lam", must: true, label: "Việc làm sau 12 tháng của đúng ngành", how: "Đừng lấy số của toàn trường.", where: "Khảo sát việc làm của trường" },
      { id: "tr-thuc-tap", must: true, label: "Thực tập và doanh nghiệp liên kết", how: "Năm ngoái sinh viên ngành này thực tập ở đâu?", where: "Khoa, sinh viên năm cuối" },
      { id: "tr-giang-vien", label: "Giảng viên và phòng thực hành", how: "Phòng thí nghiệm, xưởng, bệnh viện thực hành quan trọng hơn sảnh đẹp.", where: "Ngày hội tham quan trường" },
    ],
  },
  {
    id: "trung-tuyen", name: "Cơ hội trúng tuyển", question: "Với sức học này, em vào được không?", color: "#0f8fa8",
    warning: "Mọi nguyện vọng đều cao hơn sức học hiện tại.",
    links: [{ label: "Tra điểm chuẩn", href: "/diem-chuan" }, { label: "Phương thức xét tuyển", href: "/tuyen-sinh/phuong-thuc" }],
    items: [
      { id: "tt-phuong-thuc", must: true, label: "Phương thức xét tuyển em mạnh nhất", how: "Mỗi trường dùng phương thức khác nhau.", where: "Thông tin tuyển sinh 2027" },
      { id: "tt-to-hop", must: true, label: "Tổ hợp môn được nhận", how: "Môn em thi có nằm trong tổ hợp không, môn nào nhân hệ số?", where: "Thông tin tuyển sinh, mục Tổ hợp" },
      { id: "tt-diem-chuan", must: true, label: "Điểm chuẩn 3 năm", how: "So cùng phương thức, cùng thang điểm và nhìn xu hướng.", where: "Mục Điểm chuẩn, web trường" },
      { id: "tt-diem-em", must: true, label: "Điểm dự kiến của em", how: "Lấy trung bình 3 lần thi thử gần nhất, không lấy lần cao nhất.", where: "Điểm thi thử" },
      { id: "tt-dieu-kien", must: true, label: "Ngưỡng và điều kiện riêng", how: "Sư phạm, sức khỏe, luật có ngưỡng riêng. Một số ngành thi năng khiếu.", where: "Bộ GD&ĐT, trường" },
    ],
  },
  {
    id: "chi-phi", name: "Chi phí và hỗ trợ", question: "Nhà em lo được đến ngày tốt nghiệp không?", color: "#2f6fde",
    warning: "Gia đình chỉ lo được năm đầu.",
    links: [{ label: "Học bổng", href: "/hoc-bong" }, { label: "Kế hoạch tiết kiệm", href: "/cong-cu/ke-hoach-tiet-kiem" }],
    items: [
      { id: "cp-hoc-phi", must: true, label: "Học phí của đúng chương trình", how: "Hỏi theo năm và theo tín chỉ, gồm cả học kỳ hè.", where: "Thông báo học phí của trường" },
      { id: "cp-lo-trinh", must: true, label: "Lộ trình tăng học phí", how: "Tính cho cả khóa, không nhân học phí năm đầu với 4.", where: "Thông tin tuyển sinh" },
      { id: "cp-sinh-hoat", must: true, label: "Sinh hoạt phí", how: "Ở, ăn, đi lại, điện thoại, về quê.", where: "Sinh viên đang học, ký túc xá" },
      { id: "cp-ho-tro", must: true, label: "Miễn giảm và chính sách hỗ trợ", how: "Em có thuộc diện chính sách không?", where: "Trường, địa phương" },
      { id: "cp-hoc-bong", label: "Học bổng và vay vốn", how: "Điều kiện giữ học bổng, lãi vay, khi nào bắt đầu trả?", where: "Trường, Ngân hàng Chính sách xã hội" },
    ],
  },
  {
    id: "doi-song", name: "Đời sống sinh viên", question: "Em ở đâu, đi lại ra sao, ai giúp khi khó khăn?", color: "#7a4fd6",
    warning: "Chưa biết sẽ học ở cơ sở nào.",
    links: [{ label: "Bản đồ trường", href: "/ban-do" }],
    items: [
      { id: "ds-dia-diem", must: true, label: "Địa điểm học thật", how: "Trường có thể có nhiều cơ sở, năm nhất có thể học xa trung tâm.", where: "Khoa, sinh viên năm nhất" },
      { id: "ds-cho-o", must: true, label: "Chỗ ở", how: "Ký túc xá có đủ chỗ cho tân sinh viên không, giá trọ quanh trường?", where: "Trường, đi xem trực tiếp" },
      { id: "ds-khoang-cach", label: "Khoảng cách về nhà", how: "Thời gian và chi phí mỗi lần về.", where: "Tự tính" },
      { id: "ds-ho-tro", label: "Cố vấn học tập, tư vấn tâm lý", how: "Khi em đuối sức thì gặp ai?", where: "Phòng công tác sinh viên" },
    ],
  },
  {
    id: "du-phong", name: "Rủi ro và dự phòng", question: "Nếu trượt hoặc chọn sai, em còn đường nào?", color: "#c2379b",
    warning: "Không có phương án thứ hai.",
    links: [{ label: "Lịch tuyển sinh", href: "/tuyen-sinh/lich" }, { label: "Lộ trình nghề nghiệp", href: "/dinh-huong/lo-trinh" }],
    items: [
      { id: "dp-truot", must: true, label: "Phương án khi không trúng tuyển", how: "Xét tuyển bổ sung, cao đẳng, học nghề hay thi lại: chọn trước một phương án.", where: "Trường, giáo viên chủ nhiệm" },
      { id: "dp-chuyen", must: true, label: "Điều kiện chuyển ngành, chuyển trường", how: "Thường có điều kiện về điểm, năm học và chỉ tiêu.", where: "Quy chế đào tạo" },
      { id: "dp-lien-thong", label: "Liên thông và học lên", how: "Từ cao đẳng lên đại học, tín chỉ được công nhận thế nào?", where: "Trường nhận liên thông" },
      { id: "dp-lua-dao", label: "Dấu hiệu thông tin sai", how: "Cam kết việc làm 100%, thúc đóng tiền giữ chỗ, không có văn bản.", where: "Đối chiếu web chính thức của trường" },
    ],
  },
];

/** Ba hoạt động cho mỗi nhóm sở thích; chọn nhanh thay cho bài 36 câu. */
export const ACTIVITIES: { id: string; group: string; label: string }[] = [
  { id: "r1", group: "R", label: "Lắp ráp, sửa đồ" }, { id: "i1", group: "I", label: "Giải câu đố logic" }, { id: "a1", group: "A", label: "Vẽ, thiết kế" },
  { id: "s1", group: "S", label: "Giảng bài cho bạn" }, { id: "e1", group: "E", label: "Thuyết phục người khác" }, { id: "c1", group: "C", label: "Sắp xếp mọi thứ ngăn nắp" },
  { id: "r2", group: "R", label: "Trồng cây, nuôi con vật" }, { id: "i2", group: "I", label: "Làm thí nghiệm" }, { id: "a2", group: "A", label: "Viết truyện, viết blog" },
  { id: "s2", group: "S", label: "Lắng nghe, chăm sóc" }, { id: "e2", group: "E", label: "Tổ chức sự kiện" }, { id: "c2", group: "C", label: "Làm bảng tính, số liệu" },
  { id: "r3", group: "R", label: "Vận hành máy móc" }, { id: "i3", group: "I", label: "Viết chương trình máy tính" }, { id: "a3", group: "A", label: "Quay dựng video, chơi nhạc" },
  { id: "s3", group: "S", label: "Làm tình nguyện" }, { id: "e3", group: "E", label: "Bán hàng, kinh doanh nhỏ" }, { id: "c3", group: "C", label: "Ghi chép thu chi" },
];

export const SUBJECTS: { id: string; label: string }[] = [
  { id: "toan", label: "Toán" }, { id: "van", label: "Ngữ văn" }, { id: "anh", label: "Ngoại ngữ" },
  { id: "ly", label: "Vật lý" }, { id: "hoa", label: "Hóa học" }, { id: "sinh", label: "Sinh học" },
  { id: "tin", label: "Tin học" }, { id: "su", label: "Lịch sử" }, { id: "dia", label: "Địa lý" },
];

export const VALUES: { id: string; label: string }[] = [
  { id: "thu-nhap", label: "Thu nhập tốt" }, { id: "on-dinh", label: "Ổn định" }, { id: "giup-nguoi", label: "Giúp người khác" },
  { id: "sang-tao", label: "Sáng tạo" }, { id: "linh-hoat", label: "Tự do, linh hoạt" }, { id: "dan-dat", label: "Dẫn dắt" },
  { id: "kien-thuc", label: "Khám phá kiến thức" }, { id: "san-pham", label: "Làm ra sản phẩm thật" },
];

export const EXPERIENCE_LEVELS = ["Chưa tìm hiểu", "Đã đọc, đã xem", "Đã thử ở lớp", "Đã hỏi người trong nghề", "Đã tự làm và thích"];

/** Môn nền tảng và giá trị nghề của từng khối ngành trong La bàn hướng nghiệp. Mã Holland lấy từ La bàn. */
export const FIELD_TRAITS: Record<string, Pick<FieldProfile, "subjects" | "values">> = {
  "cong-nghe-thong-tin": { subjects: ["toan", "ly", "tin"], values: ["thu-nhap", "sang-tao", "linh-hoat", "kien-thuc"] },
  "kinh-te-quan-tri": { subjects: ["toan", "van", "anh"], values: ["thu-nhap", "dan-dat", "linh-hoat"] },
  "marketing-truyen-thong": { subjects: ["van", "anh"], values: ["sang-tao", "linh-hoat", "dan-dat"] },
  "tai-chinh-ke-toan": { subjects: ["toan", "anh", "tin"], values: ["on-dinh", "thu-nhap", "kien-thuc"] },
  "ky-thuat-cong-nghiep": { subjects: ["toan", "ly", "tin"], values: ["san-pham", "on-dinh", "thu-nhap", "sang-tao"] },
  "y-duoc": { subjects: ["hoa", "sinh", "toan"], values: ["giup-nguoi", "on-dinh", "kien-thuc"] },
  "giao-duc": { subjects: ["van", "anh"], values: ["giup-nguoi", "on-dinh", "kien-thuc"] },
  "ngon-ngu-du-lich": { subjects: ["anh", "van", "dia"], values: ["linh-hoat", "giup-nguoi", "sang-tao"] },
  "thiet-ke-kien-truc": { subjects: ["toan", "van"], values: ["sang-tao", "san-pham", "linh-hoat"] },
  logistics: { subjects: ["toan", "anh", "dia"], values: ["on-dinh", "thu-nhap", "dan-dat"] },
  luat: { subjects: ["van", "su", "anh"], values: ["giup-nguoi", "dan-dat", "kien-thuc"] },
  "nong-nghiep-moi-truong": { subjects: ["sinh", "hoa", "toan"], values: ["san-pham", "kien-thuc", "giup-nguoi"] },
};

export const METHODS: { id: string; label: string; scale: number }[] = [
  { id: "thpt", label: "Thi tốt nghiệp THPT", scale: 30 },
  { id: "hoc-ba", label: "Học bạ", scale: 30 },
  { id: "dgnl-hcm", label: "Đánh giá năng lực ĐHQG-HCM", scale: 1200 },
  { id: "dgnl-hn", label: "Đánh giá năng lực ĐHQGHN", scale: 150 },
  { id: "dgtd", label: "Đánh giá tư duy Bách khoa", scale: 100 },
  { id: "rieng-40", label: "Điểm nhân hệ số của trường", scale: 40 },
  { id: "rieng-100", label: "Xét tuyển kết hợp của trường", scale: 100 },
];
export const methodOf = (id: string) => METHODS.find(method => method.id === id) ?? METHODS[0];

export const RATING_HINTS: Record<"jobs" | "school" | "life", [string, string]> = {
  jobs: ["Khó kể tên nơi tuyển", "Nhiều nơi tuyển, lương hợp mong đợi"],
  school: ["Chưa thấy số liệu công khai", "Kiểm định còn hạn, thực tập rõ ràng"],
  life: ["Xa, khó tìm chỗ ở", "Chỗ ở, đi lại, hỗ trợ đều ổn"],
};

export type Milestone = { date: string; label: string; note: string; source: { label: string; href: string } };
const VTV = { label: "VTV", href: "https://vtv.vn/tuyen-sinh-dai-hoc-2027-giam-phuong-thuc-xet-tuyen-toi-da-15-nguyen-vong-100261216172620364.htm" };
const LICH_THI = { label: "Thư viện Pháp luật", href: "https://thuvienphapluat.vn/phap-luat/ho-tro-phap-luat/lich-thi-tot-nghiep-thpt-2027-du-kien-khi-nao-thi-tot-nghiep-thpt-2027-gom-nhung-mon-nao-564599-284974.html" };
export const MILESTONES_2027: Milestone[] = [
  { date: "2026-12-31", label: "Trường công bố thông tin tuyển sinh", note: "Điều chỉnh, nếu có, xong trước 31/5/2027.", source: VTV },
  { date: "2027-06-11", label: "Thi tốt nghiệp THPT", note: "Dự kiến 11 và 12/6/2027.", source: LICH_THI },
  { date: "2027-07-13", label: "Hết hạn đăng ký nguyện vọng", note: "Đăng ký và điều chỉnh trước 16h30.", source: VTV },
  { date: "2027-08-12", label: "Công bố trúng tuyển", note: "Trước 17h.", source: VTV },
];
export const RULES_2027: { text: string; source: { label: string; href: string } }[] = [
  { text: "Tối đa 15 nguyện vọng. Khi bằng điểm ở cuối danh sách, nguyện vọng xếp trên được ưu tiên.", source: VTV },
  { text: "Mỗi chương trình dùng tối đa 3 phương thức xét tuyển, mỗi trường tối đa 5.", source: { label: "Thông tư 95/2026", href: "https://datafiles.chinhphu.vn/cpp/files/vbpq/2026/11/95-bgddt.signed.pdf" } },
  { text: "Tổng điểm cộng tối đa 0,5 trên thang 30. Điểm ưu tiên khu vực, đối tượng vẫn giữ.", source: { label: "Guida", href: "https://guida.vn/quy-che-2027" } },
  { text: "Sinh viên khó khăn được vay tối đa 8 triệu đồng mỗi tháng từ 1/1/2027.", source: { label: "Cổng TTĐT Hà Tĩnh", href: "https://hatinh.gov.vn/vi/bai-viet/sinh-vien-kho-khan-duoc-vay-toi-da-8-trieu-dong-moi-thang-tu-2027" } },
];

/** Ví dụ giả định để học sinh xem thử. Trường và số liệu không có thật, giao diện luôn ghi rõ điều này. */
export function exampleState(): Career360State {
  const base = { refCode: "", combos: [], schoolId: null, method: "thpt", myScore: 22.5, condition: "ok" as const, years: 4, growth: 0 };
  return {
    profile: {
      likes: ["i1", "i2", "i3", "r1", "r3", "c2"], quiz: null,
      grades: { toan: 8, ly: 7.6, hoa: 6.9, tin: 8.5, anh: 7.4, van: 6.8 },
      values: ["thu-nhap", "sang-tao", "giup-nguoi"], experience: { "cong-nghe-thong-tin": 5, "ky-thuat-cong-nghiep": 3 },
    },
    pinned: ["cong-nghe-thong-tin", "ky-thuat-cong-nghiep"],
    choices: [
      { ...base, id: "vd-a", field: "cong-nghe-thong-tin", major: "Công nghệ thông tin", schoolName: "Trường công A (TP.HCM)", cutoffs: [24, 23.5, 24.2], tuition: 42, living: 45, jobs: 4, school: 4, life: 4 },
      { ...base, id: "vd-b", field: "ky-thuat-cong-nghiep", major: "Tự động hóa", schoolName: "Trường công B (gần nhà)", cutoffs: [19, 20, 20.5], tuition: 21, living: 25, jobs: 4, school: 3, life: 4 },
      { ...base, id: "vd-c", field: "cong-nghe-thong-tin", major: "Công nghệ thông tin", schoolName: "Trường tư C (TP.HCM)", cutoffs: [17, 17, 18], tuition: 70, living: 45, jobs: 3, school: 3, life: 4 },
    ],
    budget: 90, living: 45, region: "", ownership: "", weights: { ...DEFAULT_WEIGHTS },
    checks: ["bt-so-thich", "bt-nang-luc", "bt-gia-tri", "bt-suc-khoe", "nh-chuong-trinh", "nh-mon-kho", "vl-vi-tri", "vl-luong", "tr-duoc-phep", "tr-kiem-dinh", "tt-phuong-thuc", "tt-to-hop", "tt-diem-chuan", "tt-diem-em", "tt-dieu-kien", "cp-hoc-phi", "cp-sinh-hoat", "ds-dia-diem"],
    order: null,
  };
}
