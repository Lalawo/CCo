/**
 * Nội dung minh họa của sàn thực tập (INT-26): đơn sinh viên kèm CV, doanh nghiệp nhận thực tập, một cuộc trao đổi và một đợt của trường.
 *
 * Mọi người, công ty và trường ở đây đều do CareerConnect tự đặt ra và mang tiền tố "[Mẫu]". Nội dung nằm trong mã nguồn, không nằm trong
 * bảng người dùng hay bảng đơn, nên không thể lẫn vào số liệu, thông báo, email, lời mời hay tìm kiếm ứng viên thật. Ngày tháng tính theo
 * hôm nay nên không cũ đi. Cờ `internship_samples` bật khi triển khai (deploy/sample-internships.sql) và tắt khi quản trị gỡ dữ liệu mẫu.
 */
import { and, eq, gte, sql } from "drizzle-orm";
import { db, internshipListingsTable, provincesTable, siteFeatureFlagsTable, type InternshipListing } from "@workspace/db";
import { matchListing, norm, type CompanyDemand } from "./internship-listing-match";
import { GRACE_DAYS } from "./internship-listing-rules";

export const SAMPLES_FLAG = "internship_samples";
/** Once the exchange has this many real listings it speaks for itself, and the illustrations step aside. */
const ENOUGH_REAL = 20;
const TAG = "[Mẫu] ";
const DAY = 86_400_000;
const at = (days: number) => new Date(Date.now() + days * DAY);
const day = (days: number) => at(days).toISOString().slice(0, 10);

type Seed = {
  name: string; major: string; year: number; purpose: InternshipListing["purpose"]; position: string; wishes: string; strengths: string; topic?: string; skills: string[]; places: string[]; remote?: boolean;
  /** Days from today, then weeks. */
  start: number; weeks: number; perWeek?: number; goal: string; experience: string[]; stats: [views: number, invitations: number, requests: number];
};

const SEEDS: Seed[] = [
  { name: "Nguyễn Gia Bảo", major: "Công nghệ thông tin", year: 4, purpose: "graduation", position: "Lập trình web (React, Node.js)", topic: "Hệ thống đặt lịch và nhắc hẹn cho phòng khám nhỏ", start: 45, weeks: 14, places: ["TP.HCM"], remote: true, stats: [9, 3, 2],
    wishes: "Em muốn tham gia làm một tính năng thật từ lúc nhận yêu cầu đến lúc phát hành, được góp ý code hằng tuần. Em cần một anh/chị hướng dẫn đồng ý nhận xét đồ án về phần thiết kế dữ liệu.",
    strengths: "Em làm phần đặt lịch trong đồ án nhóm 4 người: 12 màn hình React, API Node.js và PostgreSQL. Bản thử có 60 người dùng trong khoa, em sửa 25 lỗi từ góp ý của họ.", skills: ["React", "Node.js", "PostgreSQL", "Git", "JavaScript"],
    goal: "Trở thành lập trình viên web, ưu tiên phần giao diện và trải nghiệm người dùng.", experience: ["Đồ án nhóm: ứng dụng đặt lịch cho câu lạc bộ, phụ trách giao diện và API đặt chỗ (4 tháng)", "Cộng tác viên kỹ thuật của khoa, bảo trì trang tin sự kiện (8 tháng)"] },
  { name: "Trần Khánh Linh", major: "Hệ thống thông tin", year: 4, purpose: "graduation", position: "Phân tích dữ liệu", topic: "Dự báo nhu cầu nhập hàng cho chuỗi cửa hàng tiện lợi", start: 40, weeks: 16, places: ["Hà Nội"], remote: true, stats: [8, 2, 3],
    wishes: "Em muốn làm việc với dữ liệu bán hàng hoặc sản xuất thật, dựng báo cáo mà người quản lý dùng hằng tuần, và học cách kiểm tra số liệu trước khi trình bày.",
    strengths: "Em làm sạch 200.000 dòng giao dịch công khai bằng SQL và Python, dựng 6 trang báo cáo Power BI. Bài được điểm cao nhất lớp môn Kho dữ liệu.", skills: ["SQL", "Power BI", "Excel", "Python"],
    goal: "Làm phân tích dữ liệu kinh doanh.", experience: ["Bài tập lớn: kho dữ liệu bán lẻ và bộ báo cáo Power BI (3 tháng)", "Trợ giảng môn Cơ sở dữ liệu, hỗ trợ 45 sinh viên (1 học kỳ)"] },
  { name: "Lê Quốc Huy", major: "Kỹ thuật phần mềm", year: 3, purpose: "course", position: "Kiểm thử phần mềm", start: 35, weeks: 12, perWeek: 4, places: ["Đà Nẵng"], stats: [5, 1, 1],
    wishes: "Em muốn học cách viết ca kiểm thử từ tài liệu yêu cầu và dần chuyển các ca lặp lại sang tự động. Em mong được dự buổi rà soát lỗi cùng nhóm.",
    strengths: "Em viết 80 ca kiểm thử cho đồ án môn học và tìm ra 14 lỗi trước buổi bảo vệ. Em đã tự làm 10 ca tự động bằng Playwright.", skills: ["Kiểm thử phần mềm", "Playwright", "Tiếng Anh", "SQL"],
    goal: "Trở thành kỹ sư kiểm thử tự động.", experience: ["Đồ án môn Kiểm thử: kế hoạch và báo cáo lỗi cho ứng dụng thư viện (2 tháng)"] },
  { name: "Phạm Thu Hà", major: "Kế toán", year: 4, purpose: "graduation", position: "Kế toán tổng hợp", topic: "Kế toán doanh thu và công nợ tại doanh nghiệp thương mại", start: 30, weeks: 12, places: ["Hà Nội", "Bắc Ninh"], stats: [11, 4, 2],
    wishes: "Em muốn theo trọn một kỳ khóa sổ tháng: nhận chứng từ, nhập liệu, đối chiếu công nợ và lên báo cáo. Em cần số liệu đã ẩn tên để viết khóa luận.",
    strengths: "Em làm thêm 6 tháng ở một cửa hàng, mỗi tháng nhập và đối chiếu khoảng 300 hóa đơn, không lệch quỹ. Em dùng thành thạo Excel và MISA.", skills: ["Kế toán", "Excel", "MISA", "Thuế"],
    goal: "Trở thành kế toán tổng hợp vững nghiệp vụ thuế.", experience: ["Nhân viên bán thời gian, nhập hóa đơn và đối chiếu quỹ tại cửa hàng bán lẻ (6 tháng)", "Bài tập lớn: lập bộ báo cáo tài chính trên MISA (1 học kỳ)"] },
  { name: "Vũ Minh Quân", major: "Kiểm toán", year: 4, purpose: "graduation", position: "Trợ lý kiểm toán", topic: "Thủ tục kiểm toán khoản mục hàng tồn kho", start: 32, weeks: 16, places: ["Hà Nội"], stats: [7, 2, 1],
    wishes: "Em muốn đi cùng đoàn kiểm toán, tham gia kiểm kê và làm giấy tờ làm việc cho phần hàng tồn kho. Em đi công tác được trong mùa cao điểm.",
    strengths: "Em trong nhóm đạt giải ba cuộc thi kiểm toán cấp trường, phụ trách phần phân tích tỷ số. Điểm Kiểm toán căn bản của em là 8,8.", skills: ["Kiểm toán", "Kế toán", "Excel", "Tiếng Anh"],
    goal: "Theo nghề kiểm toán độc lập.", experience: ["Thành viên câu lạc bộ Kế toán - Kiểm toán, tổ chức 3 buổi hướng dẫn Excel (1 năm)"] },
  { name: "Đỗ Ngọc Anh", major: "Marketing", year: 3, purpose: "course", position: "Nội dung mạng xã hội", start: 28, weeks: 12, perWeek: 4, places: ["TP.HCM"], remote: true, stats: [10, 3, 2],
    wishes: "Em muốn được giao phụ trách một chuyên mục, tự lên lịch bài và đọc số liệu hằng tuần để chỉnh nội dung. Em mong có người góp ý câu chữ.",
    strengths: "Em viết và dựng 45 video ngắn cho câu lạc bộ, trang tăng từ 800 lên 5.200 người theo dõi trong 5 tháng.", skills: ["Content Marketing", "Canva", "CapCut", "Viết nội dung"],
    goal: "Làm nội dung và quản lý thương hiệu.", experience: ["Trưởng ban truyền thông câu lạc bộ sách (1 năm)", "Cộng tác viên viết bài cho cửa hàng trực tuyến (4 tháng)"] },
  { name: "Hoàng Đức Long", major: "Tài chính - Ngân hàng", year: 4, purpose: "graduation", position: "Phân tích tài chính", topic: "Đánh giá hiệu quả cho vay tiêu dùng", start: 38, weeks: 16, places: ["TP.HCM"], stats: [6, 1, 3],
    wishes: "Em muốn tham gia làm báo cáo tháng, cập nhật mô hình Excel và hiểu cách một khoản vay được xét duyệt.",
    strengths: "Em dựng mô hình dự phóng 5 năm cho một công ty niêm yết từ báo cáo công khai, trình bày trước lớp 60 người.", skills: ["Phân tích tài chính", "Excel", "Tiếng Anh", "PowerPoint"],
    goal: "Trở thành chuyên viên phân tích tín dụng.", experience: ["Bài tập lớn: định giá doanh nghiệp ngành bán lẻ (2 tháng)", "Cộng tác viên gọi khảo sát khách hàng (3 tháng)"] },
  { name: "Bùi Thảo Vy", major: "Logistics và quản lý chuỗi cung ứng", year: 4, purpose: "graduation", position: "Chứng từ xuất nhập khẩu", topic: "Rút ngắn thời gian xử lý chứng từ hàng lẻ", start: 42, weeks: 12, places: ["TP.HCM", "Hải Phòng"], stats: [8, 2, 2],
    wishes: "Em muốn học soạn vận đơn, tờ khai và theo một lô hàng từ lúc đặt chỗ đến khi giao. Em sẵn sàng đi cảng nộp chứng từ.",
    strengths: "Em tham gia mô phỏng nghiệp vụ giao nhận của khoa, tự làm 12 bộ chứng từ hàng xuất. TOEIC 720.", skills: ["Chứng từ XNK", "Tiếng Anh", "Excel", "Incoterms"],
    goal: "Làm nhân viên chứng từ, sau đó là điều phối vận tải.", experience: ["Mô phỏng nghiệp vụ giao nhận: 12 bộ chứng từ hàng xuất đường biển (1 học kỳ)"] },
  { name: "Ngô Tuấn Kiệt", major: "Kỹ thuật cơ khí", year: 4, purpose: "graduation", position: "Thiết kế và gia công cơ khí", topic: "Thiết kế đồ gá phay cho chi tiết dạng hộp", start: 36, weeks: 18, places: ["TP.HCM", "Đồng Nai"], stats: [7, 3, 1],
    wishes: "Em muốn được vào xưởng cùng tổ CNC, đo kiểm chi tiết và thử cải tiến một đồ gá đang dùng. Em theo ca được.",
    strengths: "Em vẽ hơn 40 bản vẽ chi tiết trên SolidWorks, đã tự gia công một đồ gá mẫu ở xưởng trường với sai lệch 0,05 mm.", skills: ["SolidWorks", "AutoCAD", "Đo kiểm", "CNC"],
    goal: "Trở thành kỹ sư thiết kế khuôn và đồ gá.", experience: ["Thực hành xưởng: tiện, phay CNC cơ bản (240 giờ)", "Đồ án chi tiết máy: hộp giảm tốc hai cấp (1 học kỳ)"] },
  { name: "Đặng Hải Nam", major: "Điện tử - Viễn thông", year: 4, purpose: "graduation", position: "Kỹ sư sản xuất điện tử", topic: "Giảm lỗi hàn trên dây chuyền dán linh kiện", start: 44, weeks: 14, places: ["Bắc Ninh", "Hà Nội"], stats: [4, 1, 2],
    wishes: "Em muốn hiểu quy trình lắp ráp bảng mạch, cách ghi nhận và phân loại lỗi, và thử một thay đổi nhỏ để giảm lỗi.",
    strengths: "Em thiết kế và hàn mạch đo nhiệt độ dùng ESP32, chạy liên tục 30 ngày trong phòng thí nghiệm.", skills: ["Altium", "Vi điều khiển", "Đo kiểm", "Excel"],
    goal: "Làm kỹ sư quy trình trong nhà máy điện tử.", experience: ["Đồ án: trạm đo nhiệt độ, độ ẩm gửi dữ liệu qua Wi-Fi (3 tháng)"] },
  { name: "Lý Mỹ Duyên", major: "Công nghệ thực phẩm", year: 4, purpose: "graduation", position: "Kiểm soát chất lượng thực phẩm", topic: "Theo dõi hạn dùng của gia vị đóng gói", start: 40, weeks: 14, places: ["Đồng Nai", "TP.HCM"], stats: [5, 1, 1],
    wishes: "Em muốn làm ở phòng QC, lấy mẫu, đo chỉ tiêu và học cách xử lý khi một lô không đạt.",
    strengths: "Em có 180 giờ thực hành phòng thí nghiệm, tự làm được các phép đo pH, độ ẩm, tro và ghi hồ sơ mẫu.", skills: ["HACCP", "Phân tích mẫu", "Excel"],
    goal: "Trở thành nhân viên QA trong nhà máy thực phẩm.", experience: ["Thực hành phân tích thực phẩm (180 giờ)", "Đồ án: công thức mứt ít đường, thử cảm quan với 40 người (2 tháng)"] },
  { name: "Phan Bảo Trâm", major: "Kiến trúc", year: 5, purpose: "graduation", position: "Kiến trúc nội thất", topic: "Không gian đọc sách trong khu dân cư", start: 50, weeks: 16, places: ["Đà Nẵng"], remote: true, stats: [6, 2, 1],
    wishes: "Em muốn theo một công trình nhỏ từ phương án đến thi công, dựng mô hình và làm bảng vật liệu, thỉnh thoảng ra công trường.",
    strengths: "Đồ án quán cà phê của em được khoa chọn trưng bày. Em dựng được mô hình và ảnh phối cảnh trong hai ngày cho một căn 60 m².", skills: ["SketchUp", "AutoCAD", "Enscape", "Photoshop"],
    goal: "Làm kiến trúc sư nội thất nhà ở và quán nhỏ.", experience: ["Đồ án nội thất quán cà phê 80 m² (1 học kỳ)", "Đo vẽ hiện trạng 3 căn hộ cùng nhóm (2 tháng)"] },
  { name: "Trịnh Hoàng Hải", major: "Kỹ thuật xây dựng", year: 4, purpose: "graduation", position: "Kỹ thuật hiện trường", topic: "Lập tiến độ thi công nhà xưởng", start: 34, weeks: 14, places: ["Hà Nội", "Hưng Yên"], stats: [3, 0, 2],
    wishes: "Em muốn ở công trường, học bóc khối lượng, nghiệm thu và cách lập nhật ký thi công hằng ngày.",
    strengths: "Em bóc khối lượng phần thô một nhà 3 tầng cho đồ án, lệch dưới 3% so với đáp án của giảng viên.", skills: ["AutoCAD", "Bóc khối lượng", "MS Project", "Excel"],
    goal: "Trở thành kỹ sư hiện trường.", experience: ["Đồ án kết cấu bê tông cốt thép (1 học kỳ)", "Kiến tập tại công trường trường học (3 tuần)"] },
  { name: "Mai Phương Thảo", major: "Luật", year: 4, purpose: "graduation", position: "Trợ lý pháp lý doanh nghiệp", topic: "Điều khoản phạt vi phạm trong hợp đồng thương mại", start: 33, weeks: 12, places: ["TP.HCM"], stats: [5, 1, 1],
    wishes: "Em muốn được rà soát hợp đồng mẫu, tra cứu văn bản và dự buổi trao đổi với khách hàng. Em cam kết giữ bí mật hồ sơ.",
    strengths: "Em vào vòng bán kết phiên tòa giả định cấp trường, viết bản tranh luận 15 trang về hợp đồng mua bán.", skills: ["Soạn hợp đồng", "Tra cứu pháp luật", "Tiếng Anh"],
    goal: "Theo mảng pháp chế doanh nghiệp.", experience: ["Thành viên trung tâm tư vấn pháp luật của trường, ghi nhận 20 vụ việc (1 năm)"] },
  { name: "Huỳnh Nhật Minh", major: "Quản trị nhân lực", year: 3, purpose: "course", position: "Tuyển dụng", start: 26, weeks: 12, perWeek: 4, places: ["TP.HCM"], stats: [4, 1, 1],
    wishes: "Em muốn tham gia đăng tin, lọc hồ sơ, gọi hẹn phỏng vấn và ngồi nghe phỏng vấn để học cách đặt câu hỏi.",
    strengths: "Em phụ trách tuyển 35 thành viên mới cho câu lạc bộ từ 140 đơn, tự làm phiếu chấm và lịch phỏng vấn.", skills: ["Tuyển dụng", "Giao tiếp", "Excel"],
    goal: "Trở thành chuyên viên tuyển dụng.", experience: ["Trưởng ban nhân sự câu lạc bộ tình nguyện (1 năm)"] },
  { name: "Cao Thùy Dương", major: "Dược học", year: 5, purpose: "graduation", position: "Dược lâm sàng", topic: "Tương tác thuốc thường gặp ở người cao tuổi", start: 48, weeks: 12, places: ["Hà Nội"], stats: [4, 1, 0],
    wishes: "Em muốn được dự bình đơn thuốc, học quy trình cấp phát nội trú và soạn tờ hướng dẫn dùng thuốc dễ hiểu.",
    strengths: "Em soạn bộ 20 tờ hướng dẫn dùng thuốc cho môn Dược lâm sàng, được giảng viên dùng lại làm tài liệu lớp.", skills: ["Dược lâm sàng", "Quản lý kho thuốc", "Tiếng Anh"],
    goal: "Làm dược sĩ lâm sàng tại bệnh viện.", experience: ["Thực hành nhà thuốc trường (160 giờ)"] },
  { name: "Tạ Quỳnh Như", major: "Quản trị khách sạn", year: 3, purpose: "course", position: "Lễ tân khách sạn", start: 30, weeks: 20, places: ["Đà Nẵng", "Khánh Hòa"], stats: [6, 2, 1],
    wishes: "Em muốn luân chuyển qua lễ tân và nhà hàng, học cách xử lý yêu cầu khó của khách. Em làm ca tối và cuối tuần được.",
    strengths: "Em làm phục vụ tiệc 8 tháng, giao tiếp tiếng Anh tốt và biết tiếng Hàn cơ bản.", skills: ["Dịch vụ khách hàng", "Tiếng Anh", "Lễ tân", "Tiếng Hàn"],
    goal: "Trở thành trưởng ca lễ tân.", experience: ["Phục vụ tiệc và sự kiện, bán thời gian (8 tháng)"] },
  { name: "Đinh Hoàng Phúc", major: "Thiết kế đồ họa", year: 4, purpose: "graduation", position: "Thiết kế đồ họa", topic: "Bộ nhận diện cho thương hiệu nông sản địa phương", start: 41, weeks: 12, places: ["TP.HCM"], remote: true, stats: [9, 2, 2],
    wishes: "Em muốn làm ấn phẩm được dùng thật, nhận góp ý từ khách hàng và học cách chuẩn bị tệp in.",
    strengths: "Em thiết kế bộ nhận diện cho hội chợ của khoa: logo, 6 mẫu áp phích và vé, in 500 bản.", skills: ["Illustrator", "Photoshop", "Figma", "Canva"],
    goal: "Làm thiết kế thương hiệu.", experience: ["Thiết kế ấn phẩm cho hội chợ khoa (2 tháng)", "Nhận vẽ minh họa tự do (1 năm)"] },
  { name: "Lương Hồng Nhung", major: "Ngôn ngữ Anh", year: 4, purpose: "graduation", position: "Biên dịch và hỗ trợ đối ngoại", topic: "Thuật ngữ hợp đồng trong dịch Anh - Việt", start: 37, weeks: 10, places: ["Hà Nội", "TP.HCM"], remote: true, stats: [3, 0, 2],
    wishes: "Em muốn dịch tài liệu thật có người hiệu đính, viết email với đối tác và làm bảng thuật ngữ cho nhóm.",
    strengths: "Em dịch và làm phụ đề 30 video giáo dục cho dự án cộng đồng, được giao hiệu đính cho 5 bạn mới.", skills: ["Tiếng Anh", "Biên dịch", "Excel", "Viết email"],
    goal: "Làm biên dịch viên chuyên ngành kinh tế.", experience: ["Tình nguyện viên dịch phụ đề (1 năm)", "Gia sư tiếng Anh cấp 2 (2 năm)"] },
  { name: "Nông Đức Thiện", major: "Nông học", year: 4, purpose: "graduation", position: "Kỹ thuật canh tác", topic: "Theo dõi ẩm độ đất cho vườn cà phê", start: 46, weeks: 16, places: ["Đắk Lắk", "Lâm Đồng"], stats: [2, 0, 1],
    wishes: "Em muốn theo một vụ ở trang trại, ghi số liệu sinh trưởng và học quy trình chứng nhận.",
    strengths: "Em chăm lô thí nghiệm 200 m² ở trại trường, ghi nhật ký tưới và sâu bệnh suốt 4 tháng.", skills: ["VietGAP", "Thu thập số liệu", "Excel"],
    goal: "Trở thành cán bộ kỹ thuật vùng trồng.", experience: ["Lô thí nghiệm rau ăn lá tại trại trường (4 tháng)"] },
  { name: "Võ Anh Thư", major: "Thương mại điện tử", year: 3, purpose: "other", position: "Vận hành gian hàng trực tuyến", start: 24, weeks: 10, perWeek: 3, places: ["Cần Thơ", "TP.HCM"], remote: true, stats: [6, 1, 3],
    wishes: "Em muốn phụ đăng sản phẩm, chạy chương trình giảm giá và đọc số liệu gian hàng để biết sản phẩm nào nên đẩy.",
    strengths: "Em tự bán đồ thủ công trên sàn, 320 đơn trong 6 tháng, điểm đánh giá 4,9.", skills: ["Vận hành gian hàng", "Excel", "Canva", "Chăm sóc khách hàng"],
    goal: "Quản lý kênh bán hàng trực tuyến.", experience: ["Tự vận hành gian hàng đồ thủ công (6 tháng)"] },
  { name: "Dương Tiến Đạt", major: "An toàn thông tin", year: 4, purpose: "graduation", position: "Giám sát an toàn hệ thống", topic: "Phát hiện đăng nhập bất thường từ nhật ký máy chủ", start: 43, weeks: 14, places: ["Hà Nội"], stats: [5, 1, 2],
    wishes: "Em muốn học cách đọc cảnh báo, phân loại sự cố và viết báo cáo sau sự cố. Em hiểu cần giữ kín thông tin hệ thống.",
    strengths: "Em dựng phòng thí nghiệm 5 máy ảo, viết luật phát hiện dò mật khẩu và thử trên 2 triệu dòng nhật ký.", skills: ["Linux", "Python", "SQL", "Mạng máy tính"],
    goal: "Làm chuyên viên giám sát an toàn thông tin.", experience: ["Đồ án: phân tích nhật ký máy chủ (3 tháng)", "Thành viên đội thi an toàn thông tin của khoa (1 năm)"] },
];

const HOSTS = [
  { name: "Công ty CP Phần mềm Novilam", industry: "Công nghệ thông tin", province: "TP.HCM", size: "50-199", majors: ["Công nghệ thông tin", "Kỹ thuật phần mềm"], openings: 5, note: "Nhận sinh viên năm 3, năm 4, tối thiểu 4 ngày mỗi tuần. Có người hướng dẫn riêng và nhận xét code hằng tuần." },
  { name: "Công ty CP Giải pháp Số Kivora", industry: "Công nghệ thông tin", province: "Hà Nội", size: "50-199", majors: ["Hệ thống thông tin", "An toàn thông tin", "Khoa học dữ liệu"], openings: 2, note: "Hỗ trợ đề tài về dữ liệu sản xuất. Dữ liệu cung cấp cho khóa luận đã được ẩn danh." },
  { name: "Công ty TNHH Kiểm toán và Tư vấn Thuế Fidova", industry: "Kế toán - Kiểm toán", province: "Hà Nội", size: "50-199", majors: ["Kế toán", "Kiểm toán"], openings: 10, note: "Mùa cao điểm từ tháng 1 đến tháng 4, đi cùng đoàn. Công tác phí theo quy định của công ty." },
  { name: "Công ty TNHH Truyền thông Mekora", industry: "Marketing - Truyền thông", province: "TP.HCM", size: "10-49", majors: ["Marketing", "Thiết kế đồ họa", "Truyền thông"], openings: 3, note: "Gửi kèm 2 đến 3 sản phẩm đã làm. Làm 4 buổi mỗi tuần, có thể xen kẽ từ xa." },
  { name: "Công ty Tài chính Tiêu dùng Vanora", industry: "Tài chính - Ngân hàng", province: "TP.HCM", size: "500-999", majors: ["Tài chính - Ngân hàng"], openings: 2, note: "Ký cam kết bảo mật trước khi bắt đầu. Hỗ trợ số liệu tổng hợp cho khóa luận." },
  { name: "Công ty TNHH Giao nhận Quốc tế Seakavi", industry: "Logistics - Chuỗi cung ứng", province: "TP.HCM", size: "50-199", majors: ["Logistics và quản lý chuỗi cung ứng", "Thương mại điện tử"], openings: 4, note: "Đi cảng cùng nhân viên hiện trường trong hai tuần đầu, sau đó làm chứng từ tại văn phòng." },
  { name: "Công ty TNHH Cơ khí Chính xác Takovina", industry: "Sản xuất - Kỹ thuật", province: "Bình Dương", size: "200-499", majors: ["Kỹ thuật cơ khí", "Cơ điện tử"], openings: 4, note: "Có cơm trưa và xe đưa đón. Học an toàn xưởng ba ngày trước khi vào tổ." },
  { name: "Công ty TNHH Kiến trúc Nội thất Moclavi", industry: "Xây dựng - Kiến trúc", province: "Đà Nẵng", size: "10-49", majors: ["Kiến trúc", "Thiết kế nội thất"], openings: 2, note: "Gửi kèm đồ án đã làm. Mỗi tuần một buổi theo kiến trúc sư ra công trình." },
  { name: "Công ty CP Khách sạn Lamoria", industry: "Du lịch - Nhà hàng - Khách sạn", province: "Đà Nẵng", size: "200-499", majors: ["Quản trị khách sạn", "Quản trị dịch vụ du lịch"], openings: 12, note: "Luân chuyển ba bộ phận, nhận xét cuối mỗi bộ phận. Có chỗ ở nội trú và ăn ca." },
  { name: "Công ty Luật TNHH Lexavi", industry: "Luật - Pháp lý", province: "TP.HCM", size: "10-49", majors: ["Luật"], openings: 1, note: "Nhận sinh viên năm cuối. Cần giữ bí mật hồ sơ khách hàng, không dùng tên khách hàng trong khóa luận." },
];
const SCHOOL = `${TAG}Trường Đại học Minh Họa`;

export type SampleListing = ReturnType<typeof listings>[number];
const uuid = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
function listings(provinceIds: Map<string, number>) {
  return SEEDS.map((s, i) => ({
    publicId: uuid(i + 1), purpose: s.purpose, position: s.position, wishes: s.wishes, strengths: s.strengths, thesisTopic: s.topic ?? null, skills: s.skills, schoolName: SCHOOL, major: s.major, studyYear: s.year,
    startDate: day(s.start), endDate: day(s.start + s.weeks * 7), workSchedule: s.perWeek ? "part_time" as const : "full_time" as const, daysPerWeek: s.perWeek ?? null,
    provinces: s.places, provinceIds: s.places.flatMap((p) => provinceIds.get(p) ?? []), remoteOk: !!s.remote, portfolioUrl: null, publishedAt: at(-1 - (i * 5) % 12), fullName: TAG + s.name, avatarUrl: null,
    verifiedBySchool: false, hasPortfolio: false, views: s.stats[0], invitations: s.stats[1], requests: s.stats[2],
    resume: { title: `CV ${s.position}`, data: { summary: s.goal, experience: s.experience.map((e) => `- ${e}`).join("\n"), education: `${SCHOOL}\nNgành ${s.major}, năm ${s.year}`, skills: s.skills.join(", ") } },
  }));
}

const hosts = () => HOSTS.map((h) => ({ name: TAG + h.name, industry: h.industry, province: h.province, size: h.size, internshipMajors: h.majors, internshipNote: h.note, openPostings: h.openings }));

/** One exchange from invitation to acceptance, so both sides see what the inbox is for before they have one of their own. */
function conversation() {
  const message = (id: number, sender: "student" | "company", days: number, body: string) => ({ id, sender, body, createdAt: at(days), authorName: sender === "company" ? `${TAG}Chị Thu Trang` : `${TAG}Nguyễn Gia Bảo` });
  return {
    companyName: TAG + HOSTS[0]!.name, studentName: `${TAG}Nguyễn Gia Bảo`, position: "Thực tập sinh lập trình web", status: "accepted" as const, createdAt: at(-6),
    messages: [
      message(1, "company", -6, "Chào Bảo, Novilam đã đọc đơn của em. Nhóm đang cần thực tập sinh làm phần lịch giao hàng trên React. Anh Hưng, trưởng nhóm, sẽ hướng dẫn em. Nếu em quan tâm, mình hẹn trao đổi 20 phút tuần này nhé."),
      message(2, "student", -5.8, "Em cảm ơn chị. Em rất muốn thử việc này. Em rảnh chiều thứ Tư và sáng thứ Sáu. Em cũng cần đề tài về thiết kế dữ liệu, không biết phần lịch giao hàng có phù hợp không ạ?"),
      message(3, "company", -5.6, "Phù hợp em nhé. Mình hẹn 14:00 thứ Tư, họp trực tuyến. Em chuẩn bị giúp chị phần em đã làm trong đồ án đặt lịch."),
      message(4, "company", -3, "Nhóm đánh giá tốt buổi trao đổi. Công ty nhận em, điều kiện ở phần bên dưới. Em chọn nơi này thì trường sẽ duyệt trên cùng hồ sơ."),
      message(5, "student", -2.9, "Em cảm ơn chị và anh Hưng. Em đồng ý và đã gửi trường duyệt ạ."),
    ],
    offer: {
      position: "Thực tập sinh lập trình web", department: "Nhóm sản phẩm", workAddress: "TP.HCM", jobDescription: "Làm màn hình lịch giao hàng và API liên quan, viết tài liệu cho phần mình làm, trình bày sản phẩm cuối kỳ.",
      startDate: day(45), endDate: day(45 + 98), workSchedule: "full_time" as const, daysPerWeek: null, stipendVnd: 4_000_000, mentorName: "Anh Hưng (minh họa)", mentorTitle: "Trưởng nhóm", mentorEmail: "huongdan@example.com", mentorPhone: null,
    },
  };
}

/** What a school sees once a term is running: who has a place, who does not, and what each agreement waits for. */
function school() {
  const terms = [
    { name: `${TAG}Thực tập tốt nghiệp học kỳ 2`, status: "open", startDate: day(40), endDate: day(40 + 98), registered: 128, placed: 71 },
    { name: `${TAG}Thực tập học phần đợt 1`, status: "closed", startDate: day(-21), endDate: day(-21 + 84), registered: 64, placed: 60 },
  ];
  const student = (i: number) => ({ fullName: TAG + SEEDS[i]!.name, major: SEEDS[i]!.major, studentCode: `MAU${String(i + 1).padStart(3, "0")}` });
  const agreement = (i: number, host: number, start: number, weeks: number, state: { status: "pending" | "confirmed"; schoolDecision: "pending" | "approved"; companyDecision: "pending" | "confirmed" }) =>
    ({ ...student(i), companyName: TAG + HOSTS[host]!.name, position: SEEDS[i]!.position, startDate: day(start), endDate: day(start + weeks * 7), ...state });
  return {
    schoolName: SCHOOL, terms,
    unplaced: [[1, true, 2, false], [6, true, 3, false], [12, true, 0, false], [13, false, 0, false], [18, false, 0, true]].map(([i, listingOpen, contacted, reminded]) =>
      ({ ...student(i as number), termName: terms[0]!.name, listingOpen: listingOpen as boolean, contacted: contacted as number, reminded: reminded as boolean })),
    placements: [
      agreement(0, 0, 45, 14, { status: "pending", schoolDecision: "pending", companyDecision: "confirmed" }),
      agreement(3, 2, 40, 12, { status: "pending", schoolDecision: "approved", companyDecision: "pending" }),
      agreement(8, 6, 40, 18, { status: "confirmed", schoolDecision: "approved", companyDecision: "confirmed" }),
      agreement(5, 3, -21, 12, { status: "confirmed", schoolDecision: "approved", companyDecision: "confirmed" }),
      agreement(16, 8, -21, 12, { status: "confirmed", schoolDecision: "approved", companyDecision: "confirmed" }),
    ],
  };
}

/** Which majors have fewer hosts than students, computed among the illustrations only. */
function gaps(all: SampleListing[]) {
  const majors = [...new Set(all.map((l) => l.major))];
  return majors.map((major) => ({ major, students: all.filter((l) => l.major === major).length, companies: HOSTS.filter((h) => h.majors.some((m) => norm(m) === norm(major))).length })).sort((a, b) => a.companies - b.companies).slice(0, 8);
}

/** On after deployment, off once an admin removes the sample data, and off by itself when the exchange has enough real listings. */
export async function samplesOn(): Promise<boolean> {
  const [flag] = await db.select({ enabled: siteFeatureFlagsTable.enabled }).from(siteFeatureFlagsTable).where(eq(siteFeatureFlagsTable.key, SAMPLES_FLAG));
  if (!flag?.enabled) return false;
  const [real] = await db.select({ n: sql<number>`count(*)::int` }).from(internshipListingsTable)
    .where(and(eq(internshipListingsTable.status, "open"), gte(internshipListingsTable.startDate, day(-GRACE_DAYS))));
  return real!.n < ENOUGH_REAL;
}

export async function sampleListings(): Promise<SampleListing[]> {
  if (!(await samplesOn())) return [];
  const provinces = await db.select({ id: provincesTable.id, name: provincesTable.name }).from(provincesTable);
  return listings(new Map(provinces.map((p) => [p.name, p.id])));
}

export async function allSamples() {
  const items = await sampleListings();
  if (!items.length) return { listings: [], hosts: [], conversation: null, school: null, gaps: [] };
  return { listings: items, hosts: hosts(), conversation: conversation(), school: school(), gaps: gaps(items) };
}

/** Illustrations for one company, ranked by the same rule as real listings so the reasons shown are the real ones. */
export async function samplesFor(demand: CompanyDemand, filter: { q?: string; provinceId?: number; purpose?: string }) {
  const needle = filter.q ? norm(filter.q) : "";
  return (await sampleListings())
    .filter((l) => (!filter.purpose || l.purpose === filter.purpose) && (!filter.provinceId || l.remoteOk || l.provinceIds.includes(filter.provinceId)) && (!needle || norm(`${l.major} ${l.position} ${l.skills.join(" ")}`).includes(needle)))
    .map((l) => ({ ...l, match: matchListing(l, demand) }))
    .sort((a, b) => b.match.points - a.match.points);
}
