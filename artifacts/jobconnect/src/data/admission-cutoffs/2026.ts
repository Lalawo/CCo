/**
 * Điểm chuẩn đại học 2026, phương thức điểm thi tốt nghiệp THPT, thang 30. Lấy ngày 31/12/2026 từ trang ghi ở `source`.
 * Mỗi dòng: mã | tên ngành | điểm 2026 | tổ hợp trường xét (nếu nguồn có ghi) | điểm 2025 (nếu có).
 * Chỉ thêm số đọc được từ nguồn. Trường không ghi tổ hợp thì để trống, trang sẽ nhắc người dùng tự kiểm tra.
 */
export const CUTOFF_YEAR = 2026;
export type CutoffSchool = {
  code: string; name: string; province: string; source: string;
  /** Nguồn ghi rõ một mức điểm dùng chung cho mọi tổ hợp. */
  sameForAll?: boolean;
  /** Trường đào tạo kỹ thuật, kinh tế với mã riêng: chỉ tính tổ hợp có Toán. */
  needsMath?: boolean;
  /** Tổ hợp có điểm chuẩn cao hơn mức ghi trong bảng. */
  offsets?: Record<string, number>;
  /** Nguồn không ghi mã ngành: mã trong bảng là mã chung của Bộ, chỉ dùng để phân nhóm, không hiện ra trang. */
  codesInferred?: boolean;
  /** Vì sao danh sách ngành chưa đủ. */
  partial?: string;
  rows: string;
};

export const CUTOFF_SCHOOLS: CutoffSchool[] = [
  {
    code: "DKC", name: "Trường Đại học Công nghệ TP.HCM (HUTECH)", province: "TP.HCM",
    source: "https://www.hutech.edu.vn/tuyensinh/tin-tuyen-sinh/14634620-hutech-chinh-thuc-cong-bo-diem-chuan-nam-2026-diem-thi-thpt-tu-15-22-diem",
    rows: `
7480201|Công nghệ thông tin|15
7480202|An toàn thông tin|15
7480208|An ninh mạng|15
7480101|Khoa học máy tính|15
7460108|Khoa học dữ liệu|15
7480106|Kỹ thuật máy tính|15
7480107|Trí tuệ nhân tạo|15
7510209|Robot và trí tuệ nhân tạo|15
7510205|Công nghệ kỹ thuật ô tô|15
7520141|Công nghệ ô tô điện|15
7520141I1|Công nghệ ô tô thông minh|15
7520103|Kỹ thuật cơ khí|15
7520114|Kỹ thuật cơ điện tử|15
7520216|Kỹ thuật điều khiển và tự động hóa|15
7520201|Kỹ thuật điện|15
7520207|Kỹ thuật điện tử - viễn thông|15
7580201|Kỹ thuật xây dựng|15
7580302|Quản lý xây dựng|15
7340101|Quản trị kinh doanh|15
7340101I1|Quản trị và pháp chế doanh nghiệp|15
7340404|Quản trị nhân lực|15
7510605|Logistics và quản lý chuỗi cung ứng|15
7340116|Bất động sản|15
7310109|Kinh tế số|15
7340120|Kinh doanh quốc tế|15
7340115|Marketing|15
7340115I1|Marketing và truyền thông sáng tạo|15
7340114|Digital Marketing|15
7340201|Tài chính - Ngân hàng|15
7340301|Kế toán|15
7340122|Thương mại điện tử|15
7340121|Kinh doanh thương mại|15
7340205|Công nghệ tài chính|15
7810201|Quản trị khách sạn|15
7810202|Quản trị nhà hàng và dịch vụ ăn uống|15
7810103|Quản trị dịch vụ du lịch và lữ hành|15
7340412|Quản trị sự kiện|15
7340405|Hệ thống thông tin quản lý|15
7810301|Quản lý thể dục thể thao|15
7380107|Luật kinh tế|20
7380101|Luật|20
7310401|Tâm lý học|15
7320108|Quan hệ công chúng|15
7320104|Truyền thông đa phương tiện|15
7210302|Công nghệ điện ảnh, truyền hình|15
7580101|Kiến trúc|15
7580108|Thiết kế nội thất|15
7210403|Thiết kế đồ họa|15
7210404|Thiết kế thời trang|15
7210408|Digital Art (Nghệ thuật số)|15
7210205|Thanh nhạc|15
7220201|Ngôn ngữ Anh|15
7220209|Ngôn ngữ Nhật|15
7220204|Ngôn ngữ Trung Quốc|15
7220210|Ngôn ngữ Hàn Quốc|15
7720101|Y khoa|22
7720201|Dược học|20
7720301|Điều dưỡng|18
7720601|Kỹ thuật xét nghiệm y học|18
7420207|Công nghệ thẩm mỹ|15
7420201|Công nghệ sinh học|15
7540101|Công nghệ thực phẩm|15
7640101|Thú y|15
7640101I1|Thú y công nghệ số|15
7220201E|Ngôn ngữ Anh (tiếng Anh)|15
7320104E|Truyền thông đa phương tiện (tiếng Anh)|15
7320108E|Quan hệ công chúng (tiếng Anh)|15
7340101E|Quản trị kinh doanh (tiếng Anh)|15
7340114E|Digital Marketing (tiếng Anh)|15
7340115E|Marketing (tiếng Anh)|15
7340120E|Kinh doanh quốc tế (tiếng Anh)|15
7480201E|Công nghệ thông tin (tiếng Anh)|15
7510205E|Công nghệ kỹ thuật ô tô (tiếng Anh)|15
7510605E|Logistics và quản lý chuỗi cung ứng (tiếng Anh)|15
7520114E|Kỹ thuật cơ điện tử (tiếng Anh)|15
LU7340101|Quản trị kinh doanh - ĐH Lincoln (Hoa Kỳ)|15
WE7340101|Quản trị kinh doanh - UWE Bristol (Anh)|15
WE7340115|Marketing - UWE Bristol (Anh)|15
`,
  },
  {
    code: "DCT", name: "Trường Đại học Công Thương TP.HCM (HUIT)", province: "TP.HCM",
    source: "https://ts.huit.edu.vn/tin-tuyen-sinh/diem-chuan-truong-dai-hoc-cong-thuong-tp-hcm-nam-2026",
    rows: `
7220201|Ngôn ngữ Anh|22.5
7220204|Ngôn ngữ Trung Quốc|22.5
7340101|Quản trị kinh doanh|20.5
7340115|Marketing|21.75
7340120|Kinh doanh quốc tế|21.5
7340122|Thương mại điện tử|21.75
7340123|Kinh doanh thời trang và dệt may|18
7340129|Quản trị kinh doanh thực phẩm|19
7340201|Tài chính ngân hàng|21
7340205|Công nghệ tài chính|19.5
7340301|Kế toán|21
7380101|Luật|21.25
7380107|Luật kinh tế|21.75
7420201|Công nghệ sinh học|19.5
7460108|Khoa học dữ liệu|19
7480107|Trí tuệ nhân tạo|20.5
7480201|Công nghệ thông tin|20
7480202|An toàn thông tin|19.5
7510202|Công nghệ chế tạo máy|20.5
7510203|Công nghệ kỹ thuật cơ - điện tử|22
7510301|Công nghệ kỹ thuật điện, điện tử|22
7510303|Công nghệ kỹ thuật điều khiển và tự động hóa|23
7510401|Công nghệ kỹ thuật hóa học|20.25
7510402|Công nghệ vật liệu|19
7510406|Công nghệ kỹ thuật môi trường|18.5
7510601|Quản lý công nghiệp|20.5
7510605|Logistics và quản lý chuỗi cung ứng|22.5
7520115|Kỹ thuật nhiệt|21.25
7540101|Công nghệ thực phẩm|22
7540105|Công nghệ chế biến thủy sản|16
7540106|Đảm bảo chất lượng và an toàn thực phẩm|18
7540204|Công nghệ dệt, may|18
7810101|Du lịch|21.75
7810103|Quản trị dịch vụ du lịch và lữ hành|21.75
7810201|Quản trị khách sạn|21.5
7810202|Quản trị nhà hàng và dịch vụ ăn uống|21
7819009|Khoa học dinh dưỡng và ẩm thực|19.5
7819010|Khoa học chế biến món ăn|19.5
7850101|Quản lý tài nguyên và môi trường|18
BL7220204|Ngôn ngữ Trung Quốc (liên kết ĐH Ngôn ngữ và Văn hóa Bắc Kinh)|20
CU7220204|Ngôn ngữ Trung Quốc (liên kết ĐH Văn hóa Trung Quốc, Đài Loan)|19.5
CU7340120|Kinh doanh quốc tế (liên kết ĐH Văn hóa Trung Quốc, Đài Loan)|16
LK7220204|Ngôn ngữ Trung Quốc (liên kết ĐH Lỗ Đông)|16
LK7340101|Quản trị kinh doanh (liên kết ĐH Shinawatra)|16
`,
  },
  {
    code: "MBS", name: "Trường Đại học Mở TP.HCM", province: "TP.HCM",
    source: "https://xaydungchinhsach.chinhphu.vn/diem-chuan-truong-dai-hoc-mo-tphcm-2026-119260810153644322.htm",
    sameForAll: true,
    rows: `
7140103|Công nghệ giáo dục|20.5
7220201|Ngôn ngữ Anh|25.5
7220204|Ngôn ngữ Trung Quốc|24.3
7220209|Ngôn ngữ Nhật|20.9
7220210|Ngôn ngữ Hàn Quốc|21.65
7310101|Kinh tế|21.3
7310104|Kinh tế đầu tư|20.1
7310301|Xã hội học|22.25
7310401|Tâm lý học|23.9
7310620|Đông Nam Á học|20.5
7320104|Truyền thông đa phương tiện|26.2
7340101|Quản trị kinh doanh|23
7340115|Marketing|25
7340120|Kinh doanh quốc tế|24.55
7340201|Tài chính - Ngân hàng|23.75
7340204|Bảo hiểm|20.5
7340205|Công nghệ tài chính|22.5
7340301|Kế toán|24.15
7340302|Kiểm toán|23.8
7340403|Quản lý công|19.6
7340404|Quản trị nhân lực|23.9
7340405|Hệ thống thông tin quản lý|21.4
7380101|Luật|23.85
7380107|Luật kinh tế|23.6
7420201|Công nghệ sinh học|20.35
7420203|Sinh học ứng dụng|15.5
7460108|Khoa học dữ liệu|21.25
7460112|Toán ứng dụng|22.5
7480101|Khoa học máy tính|20.5
7480103|Kỹ thuật phần mềm|21.7
7480107|Trí tuệ nhân tạo|22.5
7480201|Công nghệ thông tin|21.5
7480202|An toàn thông tin|21.25
7510102|Công nghệ kỹ thuật công trình xây dựng|17
7510605|Logistics và quản lý chuỗi cung ứng|24.9
7540101|Công nghệ thực phẩm|21
7580201|Kỹ thuật xây dựng|18.5
7580302|Quản lý xây dựng|17.25
7760101|Công tác xã hội|22.5
7810101|Du lịch|24
7220201C|Ngôn ngữ Anh (tiên tiến)|22.15
7220204C|Ngôn ngữ Trung Quốc (tiên tiến)|21.5
7220209C|Ngôn ngữ Nhật (tiên tiến)|20
7310101C|Kinh tế (tiên tiến)|17
7340101C|Quản trị kinh doanh (tiên tiến)|18.5
7340115C|Marketing (tiên tiến)|21.5
7340120C|Kinh doanh quốc tế (tiên tiến)|21.25
7340201C|Tài chính - Ngân hàng (tiên tiến)|17.75
7340301C|Kế toán (tiên tiến)|16.75
7340302C|Kiểm toán (tiên tiến)|17.7
7340404C|Quản trị nhân lực (tiên tiến)|19.7
7340405C|Hệ thống thông tin quản lý (tiên tiến)|17
7380107C|Luật kinh tế (tiên tiến)|20
7420201C|Công nghệ sinh học (tiên tiến)|16.5
7480101C|Khoa học máy tính (tiên tiến)|17
7480201C|Công nghệ thông tin (tiên tiến)|17.75
7510102C|Công nghệ kỹ thuật công trình xây dựng (tiên tiến)|15
7220201D|Ngôn ngữ Anh (Phân hiệu Đồng Nai)|21.5
7340101D|Quản trị kinh doanh (Phân hiệu Đồng Nai)|19.05
7340201D|Tài chính - Ngân hàng (Phân hiệu Đồng Nai)|18.5
7340301D|Kế toán (Phân hiệu Đồng Nai)|19.5
7220201FL|Ngôn ngữ Anh (liên kết ĐH Flinders)|20.3
7340101FL|Quản trị kinh doanh (liên kết ĐH Flinders)|15.75
7340101SQ|Quản trị kinh doanh (liên kết ĐH Southern Queensland)|15.75
7340101SW|Quản trị kinh doanh (liên kết ĐH South Wales)|15.75
7340120RO|Kinh doanh quốc tế (liên kết ĐH Rouen)|17.75
7340201FL|Tài chính ngân hàng (liên kết ĐH Flinders)|15.75
`,
  },
  {
    code: "NHS", name: "Trường Đại học Ngân hàng TP.HCM", province: "TP.HCM",
    source: "https://xaydungchinhsach.chinhphu.vn/diem-chuan-truong-dai-hoc-ngan-hang-tphcm-2026-119260810162912021.htm",
    sameForAll: true,
    rows: `
7220201|Ngôn ngữ Anh|21.83
7220201DB|Ngôn ngữ Anh (đào tạo đặc biệt)|18.55
7220204|Ngôn ngữ Trung Quốc|19
7340120|Kinh doanh quốc tế|24.53
7340120TA|Kinh doanh quốc tế (tiếng Anh bán phần)|23.23
7310106|Kinh tế quốc tế|22.99
7310106TA|Kinh tế quốc tế (tiếng Anh bán phần)|21
7510605|Logistics và quản lý chuỗi cung ứng|23.56
7340101|Quản trị kinh doanh|22.77
7340101QT|Quản trị kinh doanh (đại học chính quy quốc tế)|16
7340101SB|Quản trị kinh doanh (quốc tế song bằng)|19.6
7340101TA|Quản trị kinh doanh (tiếng Anh bán phần)|18.35
7340115|Marketing|23.47
7340122|Thương mại điện tử|23.96
7340122TA|Thương mại điện tử (tiếng Anh bán phần)|21.5
7340201|Tài chính - Ngân hàng|23.48
7340201TA|Tài chính - Ngân hàng (tiếng Anh bán phần)|19.03
7340201SB|Tài chính - Ngân hàng (quốc tế song bằng)|19.78
7340201QT|Tài chính - Ngân hàng (đại học chính quy quốc tế)|16
7340201EL|Tài chính - Ngân hàng (Elite Class)|16
7340205|Công nghệ tài chính|22.82
7340301|Kế toán|23.48
7340301TA|Kế toán (tiếng Anh bán phần)|19.76
7340302|Kiểm toán|24.48
7340204|Bảo hiểm|16.1
7340405|Hệ thống thông tin quản lý|23.2
7340405TA|Hệ thống thông tin quản lý (tiếng Anh bán phần)|20.5
7380101|Luật|20
7380107|Luật kinh tế|21.9
7380107TA|Luật kinh tế (tiếng Anh bán phần)|20
7460108|Khoa học dữ liệu|21.8
7480107|Trí tuệ nhân tạo|20.1
7480201|Công nghệ thông tin|19.3
7810201|Quản trị khách sạn|19.25
`,
  },
  {
    code: "NTT", name: "Trường Đại học Nguyễn Tất Thành", province: "TP.HCM",
    source: "https://xaydungchinhsach.chinhphu.vn/diem-chuan-truong-dai-hoc-nguyen-tat-thanh-2026-119260811134152125.htm",
    codesInferred: true,
    partial: "Nguồn chỉ nêu điểm theo nhóm ngành, không liệt kê hết từng ngành.",
    rows: `
7720101|Y khoa|22
7720501|Răng - Hàm - Mặt|22
7720201|Dược học|20
7720115|Y học cổ truyền|20
7380101|Luật|20
7380107|Luật kinh tế|20
7720110|Y học dự phòng|18
7720301|Điều dưỡng|18
7720601|Kỹ thuật xét nghiệm y học|18
7720603|Kỹ thuật phục hồi chức năng|18
|Các ngành còn lại của trường|15
`,
  },
  {
    code: "DVL", name: "Trường Đại học Văn Lang", province: "TP.HCM",
    source: "https://xaydungchinhsach.chinhphu.vn/diem-chuan-truong-dai-hoc-van-lang-2026-11926081110331042.htm",
    codesInferred: true,
    partial: "Nguồn chỉ nêu điểm theo nhóm ngành. Nhóm nghệ thuật có môn năng khiếu nên không đưa vào đây.",
    rows: `
7720101|Y khoa|22
7720501|Răng - Hàm - Mặt|22
7720201|Dược học|20
7380101|Luật|20
7380107|Luật kinh tế|20
7720301|Điều dưỡng|18
7720601|Kỹ thuật xét nghiệm y học|18
|Chương trình Global Elite|20
|Các ngành còn lại (trừ nhóm nghệ thuật)|15
`,
  },
  {
    code: "TMU", name: "Trường Đại học Thương mại", province: "Hà Nội",
    source: "https://xaydungchinhsach.chinhphu.vn/diem-chuan-truong-dai-hoc-thuong-mai-2026-1192608091526265.htm",
    needsMath: true,
    offsets: { A00: 0.5 },
    rows: `
TM01|Quản trị kinh doanh|23.25
TM02|Quản trị kinh doanh (IPOP)|21.5
TM03|Quản trị kinh doanh (Khởi nghiệp và phát triển kinh doanh)|22.5
TM04|Quản trị khách sạn|22.5
TM05|Quản trị khách sạn (IPOP)|21.5
TM06|Quản trị dịch vụ du lịch và lữ hành|22.5
TM07|Marketing (Marketing thương mại)|23.75
TM08|Marketing (Marketing thương mại, IPOP)|23.25
TM09|Marketing (Marketing số)|24.5
TM10|Marketing (Quản trị thương hiệu)|23.5
TM11|Marketing (Quản trị thương hiệu, IPOP)|21.75
TM12|Kế toán (Kế toán doanh nghiệp)|24.5
TM13|Kế toán (tích hợp ICAEW CFAB, IPOP)|21.5
TM14|Kế toán (Kế toán công)|23.5
TM15|Kiểm toán|24.5
TM16|Kiểm toán (tích hợp ICAEW CFAB, IPOP)|21.5
TM17|Logistics và quản lý chuỗi cung ứng|26.5
TM18|Logistics và xuất nhập khẩu (IPOP)|25.8
TM19|Kinh doanh quốc tế (Thương mại quốc tế)|25.25
TM20|Kinh doanh quốc tế (Thương mại quốc tế, IPOP)|24.75
TM21|Kinh tế quốc tế|24.25
TM22|Kinh tế (Quản lý kinh tế)|22.25
TM23|Kinh tế (Kinh tế và quản lý đầu tư, IPOP)|21.5
TM24|Tài chính - Ngân hàng thương mại|23.75
TM25|Tài chính - Ngân hàng thương mại (IPOP)|21.5
TM26|Tài chính - Ngân hàng (Tài chính công)|22.5
TM27|Công nghệ tài chính ngân hàng|23.7
TM28|Thương mại điện tử (Quản trị thương mại điện tử)|24.75
TM29|Thương mại điện tử (IPOP)|24.25
TM30|Thương mại điện tử (Kinh doanh số)|25
TM31|Hệ thống thông tin quản lý|23.5
TM32|Hệ thống thông tin quản lý (IPOP)|21.5
TM33|Ngôn ngữ Anh (Tiếng Anh thương mại)|23
TM34|Luật kinh tế|22.5
TM35|Luật kinh tế (Luật kinh doanh, IPOP)|21.5
TM36|Luật kinh tế (Luật thương mại quốc tế)|21.5
TM37|Quản trị nhân lực|23.75
TM38|Quản trị nhân lực (IPOP)|21.5
TM39|Kinh tế số (Phân tích kinh doanh trong môi trường số)|23.7
TM40|Ngôn ngữ Trung Quốc (Tiếng Trung thương mại)|25.75
TM41|Ngôn ngữ Trung Quốc (Tiếng Trung thương mại, IPOP)|25.3
TM42|Quản trị kinh doanh (Tiếng Pháp thương mại)|21.5
TM43|Quản trị kinh doanh - Khởi nghiệp (song bằng quốc tế)|22.5
TM44|Marketing thương mại - Bán hàng (song bằng quốc tế)|22
TM45|Quản trị kinh doanh (tiên tiến)|22
TM46|Logistics - Thương mại và phân phối (song bằng quốc tế)|23
TM47|Kế toán - Quan hệ khách hàng ngân hàng (song bằng quốc tế)|23
TM48|Logistics và quản lý vận tải đa phương thức (IPOP)|24
TM49|Kinh tế số (Phân tích dữ liệu, IPOP)|21.5
TM50|Quản trị sự kiện và dịch vụ giải trí (IPOP)|21.5
TM51|Khoa học máy tính (Ứng dụng AI trong kinh doanh)|21.5
`,
  },
  {
    code: "GHA", name: "Trường Đại học Giao thông vận tải", province: "Hà Nội",
    source: "https://trangedu.com/diem-chuan/diem-chuan-dai-hoc-giao-thong-van-tai/",
    needsMath: true,
    rows: `
GHA01|Ngôn ngữ Anh|22.7
GHA02|Toán ứng dụng|24.17
GHA03|Kinh tế|24.09
GHA04|Quản trị kinh doanh|24.01
GHA04QT|Quản trị kinh doanh (chất lượng cao Việt - Anh)|20.85
GHA05|Tài chính - Ngân hàng|24.34
GHA06|Kế toán|24.65
GHA06QT|Kế toán (chất lượng cao)|21.5
GHA07|Quản trị dịch vụ du lịch và lữ hành|22.84
GHA08|Khai thác vận tải|24.83
GHA08DS|Khai thác vận tải (đường sắt tốc độ cao, đô thị)|23.7
GHA09|Kinh tế vận tải|24.74
GHA10|Logistics và quản lý chuỗi cung ứng|26.44
GHA10QT|Logistics và quản lý chuỗi cung ứng (chất lượng cao)|25.62
GHA11|Kinh tế xây dựng|24.2
GHA11QT|Kinh tế xây dựng (chất lượng cao)|21.98
GHA12|Quản lý xây dựng|23.66
GHA12QT|Quản lý xây dựng (chất lượng cao)|20.43
GHA13|Khoa học máy tính|24.93
GHA14|Công nghệ thông tin|24.2
GHA14QT|Công nghệ thông tin (chất lượng cao Việt - Anh)|22.4
GHA15|Trí tuệ nhân tạo|24.41
GHA16|Kỹ thuật cơ khí|26.01
GHA16QT|Kỹ thuật cơ khí (chất lượng cao)|24.38
GHA17|Kỹ thuật cơ điện tử|26.23
GHA18|Kỹ thuật nhiệt|25.45
GHA19|Kỹ thuật cơ khí động lực|24.56
GHA19DS|Kỹ thuật cơ khí động lực (đường sắt tốc độ cao)|24.23
GHA20|Kỹ thuật ô tô|24.76
GHA20QT|Kỹ thuật ô tô (chất lượng cao)|22.79
GHA21|Kỹ thuật điện|25.63
GHA21DS|Kỹ thuật điện (đường sắt tốc độ cao, đô thị)|24.9
GHA22|Kỹ thuật điện tử - viễn thông|24.87
GHA22BD|Kỹ thuật điện tử - viễn thông (điện tử và tin học công nghiệp)|25
GHA22QT|Kỹ thuật điện tử - viễn thông (chất lượng cao)|23.26
GHA23|Kỹ thuật điều khiển và tự động hóa|26.5
GHA23DS|Kỹ thuật điều khiển và tự động hóa (tín hiệu đường sắt)|25.52
GHA23TM|Kỹ thuật điều khiển và tự động hóa (giao thông thông minh)|25.78
GHA24|Kỹ thuật robot|25.18
GHA25|Kỹ thuật môi trường|22.21
GHA26|Kỹ thuật an toàn giao thông|21.5
GHA27|Kiến trúc|22.23
GHA28|Kỹ thuật xây dựng|23.53
GHA28QT1|Kỹ thuật xây dựng (tiên tiến)|21.56
GHA28QT2|Kỹ thuật xây dựng (chất lượng cao)|20.26
GHA29|Kỹ thuật cơ sở hạ tầng|22.82
GHA30|Quản lý đô thị và công trình|22.76
GHA31|Kỹ thuật xây dựng công trình thủy|21.88
GHA32|Kỹ thuật xây dựng công trình giao thông|21.31
GHA32DS|Kỹ thuật xây dựng công trình giao thông (đường sắt tốc độ cao)|23.96
GHA32QT1|Kỹ thuật xây dựng công trình giao thông (cầu đường Việt - Pháp)|20.16
GHA32QT2|Kỹ thuật xây dựng công trình giao thông (cầu đường Việt - Anh)|20.55
GHA32QT3|Kỹ thuật xây dựng công trình giao thông (đô thị Việt - Nhật)|20
GHA33|Kỹ thuật máy tính (vi mạch - bán dẫn)|24.83
`,
  },
  {
    code: "DCN", name: "Đại học Công nghiệp Hà Nội (HaUI)", province: "Hà Nội",
    source: "https://haui.edu.vn/tuyen-sinh/diem-chuan",
    sameForAll: true,
    rows: `
7210404|Thiết kế thời trang|21.6|C01,C03,C04,D01|20.75
7220201|Ngôn ngữ Anh|20.5|D01|21.35
7220204|Ngôn ngữ Trung Quốc|23.72|D01,D04|23
7220204LK|Ngôn ngữ Trung Quốc (liên kết 2+2)|24.49|D01,D04|22.5
7220209|Ngôn ngữ Nhật|18.25|D01,D06|20
7220210|Ngôn ngữ Hàn Quốc|21|D01,DD2|21.5
7229020|Ngôn ngữ học|18.25|D01,D14|20
7310104|Kinh tế đầu tư|20.5|A01,D01,X25|21.25
7310612|Trung Quốc học|19.75|D01,D04|21.55
7340101|Quản trị kinh doanh|19|A01,D01,X25|20.25
7340101TA|Quản trị kinh doanh (tiếng Anh)|17|A01,D01,X25
73401012|Phân tích dữ liệu kinh doanh|17.25|A01,D01,X25|20
7340115|Marketing|21|A01,D01,X25|22.5
7340115TA|Marketing (tiếng Anh)|17|A01,D01,X25
7340201|Tài chính - Ngân hàng|19|A01,D01,X25|20.75
7340301|Kế toán|19|A01,D01,X25|20
7340302|Kiểm toán|17.75|A01,D01,X25|20
7340404|Quản trị nhân lực|20.75|A01,D01,X25|21.25
7340406|Quản trị văn phòng|17|A01,D01,X25|20
7420201|Công nghệ sinh học|17.35|A02,B00,B03,D08
7480101|Khoa học máy tính|22||23.72
74801012|Trí tuệ nhân tạo|22.5|A00,A01,X06,X07
7480102|Mạng máy tính và truyền thông dữ liệu|20.5|A00,A01,X06,X07|21.7
7480103|Kỹ thuật phần mềm|20.85|A00,A01,X06,X07|21.75
7480104|Hệ thống thông tin|21|A00,A01,X06,X07|21.1
7480108|Công nghệ kỹ thuật máy tính|22.75|A00,A01,X06,X07|21.85
74801081|Vi mạch bán dẫn|24.68|A00,A01,X06,X07
7480201|Công nghệ thông tin|22|A00,A01,X06,X07|23.09
74802012|Công nghệ đa phương tiện|19.5|A00,A01,X06,X07|22.25
7480202|An toàn thông tin|23.7|A00,A01,X06,X07|23.43
7510201|Công nghệ kỹ thuật cơ khí|24.68|A00,A01,X06,X07|23.72
7510201TA|Công nghệ kỹ thuật cơ khí (tiếng Anh)|21.25|A00,A01,X06,X07|20.45
75102012|Công nghệ kỹ thuật khuôn mẫu|23|A00,A01,X06,X07|22.5
75102013|Thiết kế cơ khí và kiểu dáng công nghiệp|22.25|A00,A01,X06,X07|21.35
7510203|Công nghệ kỹ thuật cơ điện tử|26.5|A00,A01,X06,X07|25.17
7510203TA|Công nghệ kỹ thuật cơ điện tử (tiếng Anh)|23|A00,A01,X06,X07
75102032|Robot và trí tuệ nhân tạo|25.65|A00,A01,X06,X07|24.3
75102033|Công nghệ kỹ thuật cơ điện tử ô tô|25.05|A00,A01,X06,X07|23.93
7510205|Công nghệ kỹ thuật ô tô|22.75|A00,A01,X06,X07|22.5
7510205TA|Công nghệ kỹ thuật ô tô (tiếng Anh)|19.5|A00,A01,X06,X07|20
7510206|Công nghệ kỹ thuật nhiệt|23.47|A00,A01,X06,X07|21.85
7510301|Công nghệ kỹ thuật điện, điện tử|25.14|A00,A01,X06,X07|23.93
75190071|Năng lượng tái tạo|21.25|A00,A01,X06,X07|20.75
7510302|Công nghệ kỹ thuật điện tử - viễn thông|23.47|A00,A01,X06,X07|22.75
75103021|Công nghệ kỹ thuật điện tử y sinh|20.85|A00,A01,X06,X07|20.6
7510303|Công nghệ kỹ thuật điều khiển và tự động hóa|27.39|A00,A01,X06,X07|26.27
75103031|Kỹ thuật sản xuất thông minh|23.23|A00,A01,X06,X07|22.5
7510401|Công nghệ kỹ thuật hóa học|22.25|A00,B00,C02,D07|20.25
7510402|Công nghệ vật liệu|20.85|A00,B00,C02,D07
7510406|Công nghệ kỹ thuật môi trường|19.5|A00,B00,C02,D07|18.75
7510605|Logistics và quản lý chuỗi cung ứng|23.48|A01,D01,X25|22.76
7520116|Kỹ thuật cơ khí động lực|23.75|A00,A01,X06,X07|22.5
75201162|Kỹ thuật ô tô và năng lượng mới|23.1|A00,A01,X06,X07
7520118|Kỹ thuật hệ thống công nghiệp|22.75|A00,A01,X06,X07|21.75
7540101|Công nghệ thực phẩm|21.5|A00,B00,C02,D07|20.6
7540203|Công nghệ vật liệu dệt, may|17|A00,A01,A02,X05|18.25
7540204|Công nghệ dệt, may|17|A00,A01,A02,X05|18
7720203|Hóa dược|22.25|A00,B00,C02,D07|21.35
7810101|Du lịch|17|D01,D14,D15|21.85
7810103|Quản trị dịch vụ du lịch và lữ hành|17.85|D01,D14,D15|22.25
7810201|Quản trị khách sạn|17|D01,D14,D15|21.75
7810202|Quản trị nhà hàng và dịch vụ ăn uống|17|D01,D14,D15|20.85
`,
  },
  {
    code: "TCT", name: "Đại học Cần Thơ", province: "Cần Thơ",
    source: "https://trangedu.com/diem-chuan/diem-chuan-dai-hoc-can-tho/",
    sameForAll: true,
    rows: `
7420201T|Công nghệ sinh học (tiên tiến)|15
7620301T|Nuôi trồng thủy sản (tiên tiến)|15
7220201C|Ngôn ngữ Anh (chất lượng cao)|23.4
7340101C|Quản trị kinh doanh (chất lượng cao)|20.01
7340120C|Kinh doanh quốc tế (chất lượng cao)|21.5
7340201C|Tài chính - Ngân hàng (chất lượng cao)|20.85
7480102C|Mạng máy tính và truyền thông dữ liệu (chất lượng cao)|18.85
7480103C|Kỹ thuật phần mềm (chất lượng cao)|20.1
7480104C|Hệ thống thông tin (chất lượng cao)|19.28
7480201C|Công nghệ thông tin (chất lượng cao)|21.4
7510401C|Công nghệ kỹ thuật hóa học (chất lượng cao)|17
7520103C|Kỹ thuật cơ khí (chất lượng cao)|19.5
7520201C|Kỹ thuật điện (chất lượng cao)|20.86
7520216C|Kỹ thuật điều khiển và tự động hóa (chất lượng cao)|22
7540101C|Công nghệ thực phẩm (chất lượng cao)|15
7580201C|Kỹ thuật xây dựng (chất lượng cao)|15
7620112C|Bảo vệ thực vật (chất lượng cao)|15
7640101C|Thú y (chất lượng cao)|17.12
7810103C|Quản trị dịch vụ du lịch và lữ hành (chất lượng cao)|19.2
7140201|Giáo dục Mầm non|25.82
7140202|Giáo dục Tiểu học|26.85
7140204|Giáo dục Công dân|26.68
7140206|Giáo dục Thể chất|25.36
7140209|Sư phạm Toán học|28.12
7140210|Sư phạm Tin học|26.16
7140211|Sư phạm Vật lý|27.62
7140212|Sư phạm Hóa học|27.93
7140213|Sư phạm Sinh học|26.6
7140217|Sư phạm Ngữ văn|27.16
7140218|Sư phạm Lịch sử|27.82
7140219|Sư phạm Địa lý|27.25
7140231|Sư phạm Tiếng Anh|27.06
7140233|Sư phạm Tiếng Pháp|23.54
7140247|Sư phạm Khoa học tự nhiên|27.09
7140249|Sư phạm Lịch sử - Địa lý|26.77
7220201|Ngôn ngữ Anh|24.37
7220201H|Ngôn ngữ Anh (học tại Hậu Giang)|21.6
7220203|Ngôn ngữ Pháp|20.15
7229001|Triết học|23.55
7229030|Văn học|25.47
7310101|Kinh tế|22.51
7310201|Chính trị học|25.08
7310301|Xã hội học|24.01
7310403|Tâm lý học giáo dục|24.15
7320101|Báo chí|24.9
7320104|Truyền thông đa phương tiện|23.9
7320201|Thông tin - Thư viện|19.65
7340101|Quản trị kinh doanh|22.24
7340101H|Quản trị kinh doanh (học tại Hậu Giang)|17.1
7340115|Marketing|23.4
7340120|Kinh doanh quốc tế|23.54
7340121|Kinh doanh thương mại|22.4
7340122|Thương mại điện tử|22.41
7340201|Tài chính - Ngân hàng|23.97
7340205|Công nghệ tài chính|21.68
7340301|Kế toán|23.78
7340301S|Kế toán (học tại Sóc Trăng)|19.3
7340302|Kiểm toán|23.09
7380101|Luật|23.88
7380101H|Luật (học tại Hậu Giang)|20
7380101S|Luật (học tại Sóc Trăng)|20
7380103|Luật dân sự và tố tụng dân sự|20.55
7380107|Luật kinh tế|24.5
7420101|Sinh học|21.36
7420201|Công nghệ sinh học|21.53
7420203|Sinh học ứng dụng|19.55
7440112|Hóa học|24.63
7440301|Khoa học môi trường|15
7460108|Khoa học dữ liệu|19.2
7460112|Toán ứng dụng|23.8
7460201|Thống kê|19.24
7480101|Khoa học máy tính|23.22
7480102|Mạng máy tính và truyền thông dữ liệu|20.7
7480103|Kỹ thuật phần mềm|22.2
7480104|Hệ thống thông tin|20.85
7480106|Kỹ thuật máy tính (thiết kế vi mạch bán dẫn)|24.03
7480107|Trí tuệ nhân tạo|20.55
7480201|Công nghệ thông tin|23.73
7480201H|Công nghệ thông tin (học tại Hậu Giang)|17.6
7480202|An toàn thông tin|22.85
7510401|Công nghệ kỹ thuật hóa học|24.61
7510601|Quản lý công nghiệp|21.83
7510605|Logistics và quản lý chuỗi cung ứng|24.32
7510605S|Logistics và quản lý chuỗi cung ứng (học tại Sóc Trăng)|17.75
7520103|Kỹ thuật cơ khí|23.84
7520114|Kỹ thuật cơ điện tử|24.22
7520130|Kỹ thuật ô tô|23.2
7520201|Kỹ thuật điện|23.6
7520207|Kỹ thuật điện tử - viễn thông|22.69
7520212|Kỹ thuật y sinh|22
7520216|Kỹ thuật điều khiển và tự động hóa|25.33
7520309|Kỹ thuật vật liệu|21.51
7520320|Kỹ thuật môi trường|15.95
7520401|Vật lý kỹ thuật|22.46
7540101|Công nghệ thực phẩm|21.55
7540104|Công nghệ sau thu hoạch|15
7540105|Công nghệ chế biến thủy sản|16.3
7540106|Đảm bảo chất lượng và an toàn thực phẩm|19
7580101|Kiến trúc|15.5
7580105|Quy hoạch vùng và đô thị|15
7580201|Kỹ thuật xây dựng|18.5
7580202|Kỹ thuật xây dựng công trình thủy|15
7580205|Kỹ thuật xây dựng công trình giao thông|15
7580213|Kỹ thuật cấp thoát nước|15
7580302|Quản lý xây dựng|15
7620103|Khoa học đất|15
7620105|Chăn nuôi|15
7620109|Nông học|15
7620110|Khoa học cây trồng|15
7620112|Bảo vệ thực vật|15
7620113|Công nghệ rau hoa quả và cảnh quan|15
7620114|Kinh doanh nông nghiệp|17
7620114H|Kinh doanh nông nghiệp (học tại Hậu Giang)|15
7620115|Kinh tế nông nghiệp|20.1
7620115H|Kinh tế nông nghiệp (học tại Hậu Giang)|15
7620301|Nuôi trồng thủy sản|15
7620302|Bệnh học thủy sản|15
7620305|Quản lý thủy sản|15
7640101|Thú y|22.45
7720203|Hóa dược|23.9
7810101|Du lịch|24.88
7810101H|Du lịch (học tại Hậu Giang)|21.85
7810101S|Du lịch (học tại Sóc Trăng)|20.15
7810103|Quản trị dịch vụ du lịch và lữ hành|21.85
7850101|Quản lý tài nguyên và môi trường|15.11
7850102|Kinh tế tài nguyên thiên nhiên|19.4
7850103|Quản lý đất đai|16.5
`,
  },
  {
    code: "DDK", name: "Trường Đại học Bách khoa - Đại học Đà Nẵng", province: "Đà Nẵng",
    source: "https://xaydungchinhsach.chinhphu.vn/diem-chuan-dai-hoc-da-nang-nam-2026-119260809205911815.htm",
    needsMath: true,
    rows: `
7420201|Công nghệ sinh học|21.25
7420201A|Công nghệ sinh học (y dược)|22
7480106|Kỹ thuật máy tính|24.87
7480201|Công nghệ thông tin|23
7480201A|Công nghệ thông tin (ngoại ngữ Nhật)|22
7480201B|Công nghệ thông tin (khoa học dữ liệu và trí tuệ nhân tạo)|26.38
7480201C|Công nghệ thông tin (an toàn thông tin)|24.63
7480201TN|Công nghệ thông tin (kỹ sư tài năng)|27
7510105|Công nghệ kỹ thuật vật liệu xây dựng|20
7510202|Công nghệ chế tạo máy|23.1
7510601|Quản lý công nghiệp|21.5
7510701|Công nghệ dầu khí và khai thác dầu|22
7520103A|Kỹ thuật cơ khí (cơ khí động lực)|23.96
7520103B|Kỹ thuật cơ khí (cơ khí hàng không)|23.5
7520103C|Kỹ thuật cơ khí (đường sắt tốc độ cao)|21.25
7520103E|Kỹ thuật cơ khí (cơ khí hàng không, tiếng Anh)|20.25
7520114|Kỹ thuật cơ điện tử|25.57
7520114TN|Kỹ thuật cơ điện tử (kỹ sư tài năng)|25.8
7520115|Kỹ thuật nhiệt|23.23
7520115A|Kỹ thuật nhiệt (quản lý năng lượng)|22.35
7520118|Kỹ thuật hệ thống công nghiệp|21.75
7520122|Kỹ thuật tàu thủy|19.75
7520130|Kỹ thuật ô tô|23.96
7520130TN|Kỹ thuật ô tô (kỹ sư tài năng)|24.44
PFIEV|Kỹ sư chất lượng cao Việt - Pháp (PFIEV)|20.5
7520201|Kỹ thuật điện|24.24
7520201TN|Kỹ thuật điện (kỹ sư tài năng)|25.17
7520207|Kỹ thuật điện tử - viễn thông|24.68
7520207A|Kỹ thuật điện tử - viễn thông (vi điện tử, thiết kế vi mạch)|26.62
7520207TN|Kỹ thuật điện tử - viễn thông (kỹ sư tài năng)|26.03
7520207VM|Điện tử viễn thông (tiên tiến Việt - Mỹ)|23
7520215|Hệ thống nhúng và IoT (tiên tiến Việt - Mỹ)|23.5
7520216|Kỹ thuật điều khiển và tự động hóa|26.4
7520216TN|Kỹ thuật điều khiển và tự động hóa (kỹ sư tài năng)|27.1
7520301|Kỹ thuật hóa học|24.4
7520320|Kỹ thuật môi trường|18.25
7540101|Công nghệ thực phẩm|20.85
7580101|Kiến trúc|19.85
7580201|Kỹ thuật xây dựng (dân dụng và công nghiệp)|20.35
7580201A|Kỹ thuật xây dựng (tin học xây dựng)|20
7580201B|Kỹ thuật xây dựng (đô thị thông minh)|21.1
7580201C|Kỹ thuật xây dựng (mô hình thông tin và AI)|22.25
7580201TN|Kỹ thuật xây dựng (kỹ sư tài năng)|23.72
7580202|Kỹ thuật xây dựng công trình thủy|18.35
7580205|Kỹ thuật xây dựng công trình giao thông|18.85
7580205A|Kỹ thuật xây dựng công trình giao thông (đường sắt)|19.5
7580210|Kỹ thuật cơ sở hạ tầng|19.5
7580301|Kinh tế xây dựng|20.6
7850101|Quản lý tài nguyên và môi trường|18.5
`,
  },
  {
    code: "DDQ", name: "Trường Đại học Kinh tế - Đại học Đà Nẵng", province: "Đà Nẵng",
    source: "https://xaydungchinhsach.chinhphu.vn/diem-chuan-dai-hoc-da-nang-nam-2026-119260809205911815.htm",
    partial: "Mới có các chương trình tiêu chuẩn xét điểm thi tốt nghiệp THPT.",
    rows: `
7310101ST|Kinh tế|20
7310107ST|Thống kê kinh tế|19.25
7310205ST|Quản lý nhà nước|19
7340101ST|Quản trị kinh doanh|22
7340115ST|Marketing|22.25
7340120ST|Kinh doanh quốc tế|25
7340121ST|Kinh doanh thương mại|22
7340122ST|Thương mại điện tử|23
7340201ST|Tài chính - Ngân hàng|20.5
7340205ST|Công nghệ tài chính|21.5
7340301ST|Kế toán|20.75
7340302ST|Kiểm toán|21.5
7340404ST|Quản trị nhân lực|21
7340405ST|Hệ thống thông tin quản lý|19.5
7380101ST|Luật|20
7380107ST|Luật kinh tế|20
7460108ST|Khoa học dữ liệu|21
7810103ST|Quản trị dịch vụ du lịch và lữ hành|20.5
7810201ST|Quản trị khách sạn|19.75
`,
  },
  {
    code: "DDY", name: "Trường Y Dược - Đại học Đà Nẵng", province: "Đà Nẵng",
    source: "https://xaydungchinhsach.chinhphu.vn/diem-chuan-dai-hoc-da-nang-nam-2026-119260809205911815.htm",
    rows: `
7310401|Tâm lý học (định hướng lâm sàng)|22
7720101|Y khoa|24.24
7720201|Dược học|21
7720203|Hóa dược|18.75
7720301|Điều dưỡng|23.79
7720501|Răng - Hàm - Mặt|24.44
7720601|Kỹ thuật xét nghiệm y học|23.96
`,
  },
  {
    code: "DVT", name: "Đại học Trà Vinh", province: "Vĩnh Long",
    source: "https://xaydungchinhsach.chinhphu.vn/diem-chuan-dai-hoc-tra-vinh-2026-119260812091106659.htm",
    codesInferred: true,
    partial: "Nguồn chỉ nêu khoảng 30 trong 49 ngành, và không ghi mã ngành.",
    rows: `
7720101|Y khoa|23
7720501|Răng - Hàm - Mặt|22.75
7310401|Tâm lý học|22.5
7310201|Chính trị học|20.25
7220204|Ngôn ngữ Trung Quốc|20
7380101|Luật|20
7720201|Dược học|20
7720601|Kỹ thuật xét nghiệm y học|20
7760101|Công tác xã hội|20
7720603|Kỹ thuật phục hồi chức năng|19
7310205|Quản lý nhà nước|19
7720301|Điều dưỡng|18.25
7720110|Y học dự phòng|18
7720602|Kỹ thuật hình ảnh y học|18
7510605|Logistics và quản lý chuỗi cung ứng|17
7810103|Quản trị dịch vụ du lịch và lữ hành|15.25
7220201|Ngôn ngữ Anh|15
7310101|Kinh tế|15
7340101|Quản trị kinh doanh|15
7340122|Thương mại điện tử|15
7340201|Tài chính - Ngân hàng|15
7340301|Kế toán|15
7480201|Công nghệ thông tin|15
7480107|Trí tuệ nhân tạo|15
7510205|Công nghệ kỹ thuật ô tô|15
|Công nghệ nông nghiệp|15
7620101|Nông nghiệp|15
7620112|Bảo vệ thực vật|15
7620301|Nuôi trồng thủy sản|15
7640101|Thú y|15
`,
  },
];
