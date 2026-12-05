export const REVIEWED_AT = new Date("2026-10-01T00:00:00.000Z");
export const REVIEWED_BY = "curated-source-manifest:admission-score-sources";

export const SCHOOLS = [
  {
    code: "DKC",
    name: "Trường Đại học Công nghệ TP. Hồ Chí Minh",
  },
  {
    code: "DCT",
    name: "Trường Đại học Công Thương TP.HCM",
  },
  {
    code: "QHX",
    name: "Trường Đại học Khoa học Xã hội và Nhân văn - ĐHQG Hà Nội",
  },
] as const;

export const SOURCES = {
  HUTECH_2024: {
    url: "https://www.hutech.edu.vn/tuyensinh/tin-tuyen-sinh/14618998-hutech-cong-bo-diem-chuan-theo-diem-thi-tot-nghiep-thpt-2024-16-21-diem",
    title: "HUTECH công bố điểm chuẩn theo điểm thi tốt nghiệp THPT 2024: 16 - 21 điểm",
    date: "2024-08-17",
  },
  HUTECH_2025_CUTOFF: {
    url: "https://www.hutech.edu.vn/tuyensinh/tin-tuyen-sinh/14627816-truong-dai-hoc-cong-nghe-tp-hcm-hutech-chinh-thuc-cong-bo-diem-chuan-nam-2025-15-19-diem",
    title: "HUTECH chính thức công bố điểm chuẩn năm 2025: 15 - 21 điểm",
    date: "2025-08-22",
  },
  HUTECH_2025_FLOOR: {
    url: "https://www.hutech.edu.vn/tuyensinh/tin-tuyen-sinh/14627022-hutech-cong-bo-nguong-dam-bao-chat-luong-dau-vao-va-cong-thuc-quy-doi-diem-cac-phuong-thuc-xet-tuyen",
    title: "HUTECH công bố ngưỡng đảm bảo chất lượng đầu vào các phương thức xét tuyển đại học 2025",
    date: "2025-07-15",
  },
  HUIT_2025_CUTOFF: {
    url: "https://ts.huit.edu.vn/thong-bao/diem-chuan-truong-dai-hoc-cong-thuong-tp-hcm-nam-2025",
    title: "Điểm chuẩn Trường Đại học Công Thương TP.HCM năm 2025",
    date: "2025-08-22",
  },
  HUIT_2025_FORMULA: {
    url: "https://ts.huit.edu.vn/tin-tuyen-sinh/truong-dai-hoc-cong-thuong-tp-hcm-cong-bo-nguong-dam-bao-chat-luong-diem-san-dau-vao-tuyen-sinh-nam-2025",
    title: "Trường Đại học Công Thương TP.HCM công bố ngưỡng đảm bảo chất lượng (điểm sàn) đầu vào tuyển sinh năm 2025",
    date: "2025-07-23",
  },
  USSH_2025_CUTOFF: {
    url: "https://ussh.vnu.edu.vn/vi/news/thong-bao/tra-cuu-diem-trung-tuyen-dai-hoc-chinh-quy-nam-2025-23542.html",
    title: "Tra cứu điểm trúng tuyển Đại học chính quy năm 2025",
    date: "2025-08-26",
  },
} as const;

/**
 * This is a deliberately reviewed, source-backed development fixture, not an
 * input channel for arbitrary host registration. The apply path validates these
 * fields and writes them to admission_score_source_hosts and audit_logs in one
 * transaction. A pre-existing pending or disabled row is never activated.
 */
export const REVIEWED_SOURCE_HOSTS = [
  {
    schoolCode: "DKC",
    hostname: "www.hutech.edu.vn",
    evidenceUrl: SOURCES.HUTECH_2025_CUTOFF.url,
    evidenceTitle: SOURCES.HUTECH_2025_CUTOFF.title,
    evidenceDate: SOURCES.HUTECH_2025_CUTOFF.date,
    evidenceExcerpt: "Ngày 22/8, Hội đồng tuyển sinh Trường Đại học Công nghệ TP.HCM (HUTECH) chính thức công bố điểm chuẩn cho tất cả các ngành đào tạo trình độ đại học chính quy theo 04 phương thức:",
    legacyHostCompatibility: true,
  },
  {
    schoolCode: "DCT",
    hostname: "ts.huit.edu.vn",
    evidenceUrl: SOURCES.HUIT_2025_CUTOFF.url,
    evidenceTitle: SOURCES.HUIT_2025_CUTOFF.title,
    evidenceDate: SOURCES.HUIT_2025_CUTOFF.date,
    evidenceExcerpt: "Trường Đại học Công Thương TP.HCM công bố điểm chuẩn tuyển sinh đại học năm 2025 theo các phương thức: xét tuyển bằng kết quả thi tốt nghiệp THPT, xét học bạ THPT, điểm thi Đánh giá năng lực ĐHQG TP.HCM, điểm thi Đánh giá năng lực chuyên biệt của Trường Đại học Sư phạm TP.HCM.",
    legacyHostCompatibility: false,
  },
  {
    schoolCode: "QHX",
    hostname: "ussh.vnu.edu.vn",
    evidenceUrl: SOURCES.USSH_2025_CUTOFF.url,
    evidenceTitle: SOURCES.USSH_2025_CUTOFF.title,
    evidenceDate: SOURCES.USSH_2025_CUTOFF.date,
    evidenceExcerpt: "Hội đồng tuyển sinh đại học chính quy năm 2025 Trường Đại học Khoa học Xã hội và Nhân văn, Đại học Quốc gia Hà Nội thông báo mức điểm trúng tuyển đại học chính quy phương thức xét tuyển kết quả thi tốt nghiệp THPT (PT 100) và phương thức sử dụng kết quả thi Đánh giá Năng lực HSA (PT 401), cụ thể như sau:",
    legacyHostCompatibility: false,
  },
] as const;

export const HUTECH_2025_LEGACY_NOTES =
  "Mức chung cho các tổ hợp theo thông báo; không phải điểm riêng từng tổ hợp. Điểm được tính theo 3 môn THPT và điểm ưu tiên quy đổi chính thức. Thí sinh đăng ký ngành thuộc nhóm sức khỏe cần đáp ứng điều kiện phụ được nêu trong thông báo. Điểm chuẩn đã công bố không bảo đảm trúng tuyển; cần đối chiếu đầy đủ điều kiện tuyển sinh, hồ sơ và quy định ưu tiên.";

const HUTECH_PROGRAMS = {
  BUSINESS: {
    programCode: "CT7340101",
    legacyProgramCodes: ["7340101"],
    programName: "Quản trị kinh doanh",
  },
  INFORMATION_TECHNOLOGY: {
    programCode: "CT7480201",
    legacyProgramCodes: ["7480201"],
    programName: "Công nghệ thông tin",
  },
  PHARMACY: {
    programCode: "CT7720201",
    legacyProgramCodes: ["7720201"],
    programName: "Dược học",
  },
  NURSING: {
    programCode: "CT7720301",
    legacyProgramCodes: ["7720301"],
    programName: "Điều dưỡng",
  },
} as const;

const HUTECH_2024_THPT_HEADER =
  "| **STT** | **Ngành đào tạo** | **Mã ngành** | **Điểm chuẩn**<br>**(điểm thi THPT)** |\n| --- | --- | --- | --- |";
const HUTECH_2025_CUTOFF_HEADER =
  "| **TT** | **Ngành đào tạo** | **Mã ngành** | **Điểm chuẩn** |\n| **Điểm thi THPT** | **Điểm học bạ tổ hợp 03 môn** | **Điểm học bạ năm lớp 12** | **Điểm thi ĐGNL** | **Điểm thi VSAT** |";
const HUTECH_2025_FLOOR_HEADER =
  "| **T** | **Ngành, chuyên ngành** | **Mã ngành** | **Điểm nhận hồ sơ xét tuyển** | **Thời gian học** | **Tổ hợp xét tuyển** |\n| **Điểm thi THPT** | **Điểm học bạ** | **Điểm thi ĐGNL** | **Điểm thi VSAT** |";
const HUIT_2025_CUTOFF_HEADER =
  "| **STT** | **Mã ngành** | **Tên ngành** | **Điểm thi TN THPT** | **Điểm học bạ** | **Điểm ĐGNL ĐHQG-HCM** | **Điểm ĐGNL chuyên biệt ĐHSP-HCM** |\n| --- | --- | --- | --- | --- | --- | --- |";
const QHX_2025_CUTOFF_HEADER =
  "| **STT** | **Mã xét tuyển** | **Ngành** | **PHƯƠNG THỨC 100 (Theo thang 30)** | **PHƯƠNG THỨC 401 (Theo thang 30)** | **Tiêu chí phụ (Theo thứ tự nguyện vọng)** |\n| **C00** | **D14** | **D15** | **D66** | **D01** | **C03** | **C04** | **D04** | **D06** | **DD2** |";

function tableExcerpt(header: string, row: string): string {
  return `${header}\n${row}`;
}

function score(
  schoolCode: string,
  program: { programCode: string; legacyProgramCodes?: readonly string[]; programName: string },
  admissionYear: number,
  scoreType: "CUTOFF" | "FLOOR",
  methodCode: string,
  methodLabel: string,
  scoreValue: number,
  scaleMaximum: number,
  scoringBasis: string,
  source: (typeof SOURCES)[keyof typeof SOURCES],
  sourceExcerpt: string,
  notes: string,
  combinationCode: string | null = null,
) {
  return {
    schoolCode,
    ...program,
    admissionYear,
    scoreType,
    methodCode,
    methodLabel,
    combinationCode,
    score: scoreValue,
    scaleMaximum,
    scoringBasis,
    source,
    sourceExcerpt,
    notes,
  };
}

const HUTECH_2024_ROWS = [
  score(
    "DKC", HUTECH_PROGRAMS.BUSINESS, 2024, "CUTOFF", "THPT",
    "Điểm thi tốt nghiệp THPT", 20, 30, "HUTECH_2024_THPT_TABLE_SCORE_SCALE_30",
    SOURCES.HUTECH_2024,
    tableExcerpt(HUTECH_2024_THPT_HEADER, "| 22 | Quản trị kinh doanh | 7340101 | **20** |"),
    "Công thức được nêu ngay trong nguồn: “Điểm xét tuyển = Tổng điểm thi tốt nghiệp THPT của 03 môn trong tổ hợp xét tuyển + Tổng điểm ưu tiên quy đổi.” Không suy đoán tổ hợp riêng và không coi đây là chuẩn quy đổi liên trường.",
  ),
  score(
    "DKC", HUTECH_PROGRAMS.INFORMATION_TECHNOLOGY, 2024, "CUTOFF", "THPT",
    "Điểm thi tốt nghiệp THPT", 21, 30, "HUTECH_2024_THPT_TABLE_SCORE_SCALE_30",
    SOURCES.HUTECH_2024,
    tableExcerpt(HUTECH_2024_THPT_HEADER, "| 1 | Công nghệ thông tin | 7480201 | **21** |"),
    "Công thức được nêu ngay trong nguồn: “Điểm xét tuyển = Tổng điểm thi tốt nghiệp THPT của 03 môn trong tổ hợp xét tuyển + Tổng điểm ưu tiên quy đổi.” Không suy đoán tổ hợp riêng và không coi đây là chuẩn quy đổi liên trường.",
  ),
  score(
    "DKC", HUTECH_PROGRAMS.PHARMACY, 2024, "CUTOFF", "THPT",
    "Điểm thi tốt nghiệp THPT", 21, 30, "HUTECH_2024_THPT_TABLE_SCORE_SCALE_30",
    SOURCES.HUTECH_2024,
    tableExcerpt(HUTECH_2024_THPT_HEADER, "| 56 | Dược học | 7720201 | **21** |"),
    "Công thức được nêu ngay trong nguồn: “Điểm xét tuyển = Tổng điểm thi tốt nghiệp THPT của 03 môn trong tổ hợp xét tuyển + Tổng điểm ưu tiên quy đổi.” Không suy đoán tổ hợp riêng và không coi đây là chuẩn quy đổi liên trường.",
  ),
  score(
    "DKC", HUTECH_PROGRAMS.NURSING, 2024, "CUTOFF", "THPT",
    "Điểm thi tốt nghiệp THPT", 19, 30, "HUTECH_2024_THPT_TABLE_SCORE_SCALE_30",
    SOURCES.HUTECH_2024,
    tableExcerpt(HUTECH_2024_THPT_HEADER, "| 57 | Điều dưỡng | 7720301 | **19** |"),
    "Công thức được nêu ngay trong nguồn: “Điểm xét tuyển = Tổng điểm thi tốt nghiệp THPT của 03 môn trong tổ hợp xét tuyển + Tổng điểm ưu tiên quy đổi.” Không suy đoán tổ hợp riêng và không coi đây là chuẩn quy đổi liên trường.",
  ),
] as const;

const HUTECH_2025_CUTOFF_ROWS = [
  score(
    "DKC", HUTECH_PROGRAMS.BUSINESS, 2025, "CUTOFF", "THPT",
    "Điểm thi tốt nghiệp THPT", 15, 30, "COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY",
    SOURCES.HUTECH_2025_CUTOFF,
    tableExcerpt(HUTECH_2025_CUTOFF_HEADER, "| 1 | Quản trị kinh doanh | 7340101 | 15 | 18 | 18 | 600 | 225 |"),
    HUTECH_2025_LEGACY_NOTES,
  ),
  score(
    "DKC", HUTECH_PROGRAMS.INFORMATION_TECHNOLOGY, 2025, "CUTOFF", "THPT",
    "Điểm thi tốt nghiệp THPT", 15, 30, "COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY",
    SOURCES.HUTECH_2025_CUTOFF,
    "Đối với phương thức xét tuyển theo kết quả kỳ thi tốt nghiệp THPT 2025, điểm chuẩn dao động 15 - 19 điểm tùy ngành. Trong đó, điểm chuẩn ngành Dược học là 19 điểm, các ngành Điều dưỡng, Kỹ thuật xét nghiệm y học là 17 điểm, tất cả các ngành còn lại có điểm chuẩn 15 điểm.",
    HUTECH_2025_LEGACY_NOTES,
  ),
  score(
    "DKC", HUTECH_PROGRAMS.PHARMACY, 2025, "CUTOFF", "THPT",
    "Điểm thi tốt nghiệp THPT", 19, 30, "COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY",
    SOURCES.HUTECH_2025_CUTOFF,
    tableExcerpt(HUTECH_2025_CUTOFF_HEADER, "| 59 | Dược học | 7720201 | 19 | 21 | 21 | 700 | 275 |"),
    HUTECH_2025_LEGACY_NOTES,
  ),
  score(
    "DKC", HUTECH_PROGRAMS.NURSING, 2025, "CUTOFF", "THPT",
    "Điểm thi tốt nghiệp THPT", 17, 30, "COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY",
    SOURCES.HUTECH_2025_CUTOFF,
    tableExcerpt(HUTECH_2025_CUTOFF_HEADER, "| 60 | Điều dưỡng | 7720301 | 17 | 19 | 19 | 650 | 250 |"),
    HUTECH_2025_LEGACY_NOTES,
  ),
  score(
    "DKC", HUTECH_PROGRAMS.BUSINESS, 2025, "CUTOFF", "HOC_BA_3_MON",
    "Điểm học bạ tổ hợp 03 môn", 18, 30, "HUTECH_2025_HOCBA_3_SUBJECTS_PRIORITY",
    SOURCES.HUTECH_2025_CUTOFF,
    tableExcerpt(HUTECH_2025_CUTOFF_HEADER, "| 1 | Quản trị kinh doanh | 7340101 | 15 | 18 | 18 | 600 | 225 |"),
    "Điểm chuẩn theo cột học bạ 03 môn. Công thức trong cùng nguồn: “Điểm xét tuyển = (Điểm TB lớp 12 môn 1 + Điểm TB lớp 12 môn 2 + Điểm TB lớp 12 môn 3) + Tổng điểm ưu tiên quy đổi.” Đối chiếu yêu cầu phụ trong thông báo đầy đủ.",
  ),
  score(
    "DKC", HUTECH_PROGRAMS.BUSINESS, 2025, "CUTOFF", "HOC_BA_LOP_12",
    "Điểm học bạ năm lớp 12", 18, 30, "HUTECH_2025_HOCBA_GRADE12_AVERAGE_TIMES_3_PRIORITY",
    SOURCES.HUTECH_2025_CUTOFF,
    tableExcerpt(HUTECH_2025_CUTOFF_HEADER, "| 1 | Quản trị kinh doanh | 7340101 | 15 | 18 | 18 | 600 | 225 |"),
    "Điểm chuẩn theo cột học bạ cả năm lớp 12; không gộp với cột tổ hợp 03 môn. Công thức trong cùng nguồn: “Điểm xét tuyển = Điểm TB cả năm lớp 12 x 3 + Tổng điểm ưu tiên quy đổi.” Đối chiếu yêu cầu phụ trong thông báo đầy đủ.",
  ),
  score(
    "DKC", HUTECH_PROGRAMS.PHARMACY, 2025, "CUTOFF", "HOC_BA_3_MON",
    "Điểm học bạ tổ hợp 03 môn", 21, 30, "HUTECH_2025_HOCBA_3_SUBJECTS_PRIORITY",
    SOURCES.HUTECH_2025_CUTOFF,
    tableExcerpt(HUTECH_2025_CUTOFF_HEADER, "| 59 | Dược học | 7720201 | 19 | 21 | 21 | 700 | 275 |"),
    "Điểm chuẩn theo cột học bạ 03 môn. Công thức trong cùng nguồn: “Điểm xét tuyển = (Điểm TB lớp 12 môn 1 + Điểm TB lớp 12 môn 2 + Điểm TB lớp 12 môn 3) + Tổng điểm ưu tiên quy đổi.” Thí sinh ngành sức khỏe phải đáp ứng điều kiện phụ.",
  ),
  score(
    "DKC", HUTECH_PROGRAMS.PHARMACY, 2025, "CUTOFF", "HOC_BA_LOP_12",
    "Điểm học bạ năm lớp 12", 21, 30, "HUTECH_2025_HOCBA_GRADE12_AVERAGE_TIMES_3_PRIORITY",
    SOURCES.HUTECH_2025_CUTOFF,
    tableExcerpt(HUTECH_2025_CUTOFF_HEADER, "| 59 | Dược học | 7720201 | 19 | 21 | 21 | 700 | 275 |"),
    "Điểm chuẩn theo cột học bạ cả năm lớp 12; không gộp với cột tổ hợp 03 môn. Công thức trong cùng nguồn: “Điểm xét tuyển = Điểm TB cả năm lớp 12 x 3 + Tổng điểm ưu tiên quy đổi.” Thí sinh ngành sức khỏe phải đáp ứng điều kiện phụ.",
  ),
  score(
    "DKC", HUTECH_PROGRAMS.NURSING, 2025, "CUTOFF", "HOC_BA_3_MON",
    "Điểm học bạ tổ hợp 03 môn", 19, 30, "HUTECH_2025_HOCBA_3_SUBJECTS_PRIORITY",
    SOURCES.HUTECH_2025_CUTOFF,
    tableExcerpt(HUTECH_2025_CUTOFF_HEADER, "| 60 | Điều dưỡng | 7720301 | 17 | 19 | 19 | 650 | 250 |"),
    "Điểm chuẩn theo cột học bạ 03 môn. Công thức trong cùng nguồn: “Điểm xét tuyển = (Điểm TB lớp 12 môn 1 + Điểm TB lớp 12 môn 2 + Điểm TB lớp 12 môn 3) + Tổng điểm ưu tiên quy đổi.” Thí sinh ngành sức khỏe phải đáp ứng điều kiện phụ.",
  ),
  score(
    "DKC", HUTECH_PROGRAMS.NURSING, 2025, "CUTOFF", "HOC_BA_LOP_12",
    "Điểm học bạ năm lớp 12", 19, 30, "HUTECH_2025_HOCBA_GRADE12_AVERAGE_TIMES_3_PRIORITY",
    SOURCES.HUTECH_2025_CUTOFF,
    tableExcerpt(HUTECH_2025_CUTOFF_HEADER, "| 60 | Điều dưỡng | 7720301 | 17 | 19 | 19 | 650 | 250 |"),
    "Điểm chuẩn theo cột học bạ cả năm lớp 12; không gộp với cột tổ hợp 03 môn. Công thức trong cùng nguồn: “Điểm xét tuyển = Điểm TB cả năm lớp 12 x 3 + Tổng điểm ưu tiên quy đổi.” Thí sinh ngành sức khỏe phải đáp ứng điều kiện phụ.",
  ),
] as const;

const HUTECH_2025_FLOOR_ROWS = [
  score(
    "DKC", HUTECH_PROGRAMS.BUSINESS, 2025, "FLOOR", "THPT",
    "Điểm thi tốt nghiệp THPT", 15, 30, "COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY",
    SOURCES.HUTECH_2025_FLOOR,
    tableExcerpt(HUTECH_2025_FLOOR_HEADER, "7340101 | 15 | 18 | 600 | 225 |"),
    HUTECH_2025_LEGACY_NOTES,
  ),
  score(
    "DKC", HUTECH_PROGRAMS.INFORMATION_TECHNOLOGY, 2025, "FLOOR", "THPT",
    "Điểm thi tốt nghiệp THPT", 15, 30, "COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY",
    SOURCES.HUTECH_2025_FLOOR,
    tableExcerpt(HUTECH_2025_FLOOR_HEADER, "7480201 | 15 | 18 | 600 | 225 |"),
    HUTECH_2025_LEGACY_NOTES,
  ),
  score(
    "DKC", HUTECH_PROGRAMS.PHARMACY, 2025, "FLOOR", "THPT",
    "Điểm thi tốt nghiệp THPT", 19, 30, "COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY",
    SOURCES.HUTECH_2025_FLOOR,
    tableExcerpt(HUTECH_2025_FLOOR_HEADER, "7720201 | 19 | 21 | 700 | 275 |"),
    HUTECH_2025_LEGACY_NOTES,
  ),
  score(
    "DKC", HUTECH_PROGRAMS.NURSING, 2025, "FLOOR", "THPT",
    "Điểm thi tốt nghiệp THPT", 17, 30, "COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY",
    SOURCES.HUTECH_2025_FLOOR,
    tableExcerpt(HUTECH_2025_FLOOR_HEADER, "7720301 | 17 | 19 | 650 | 250 |"),
    HUTECH_2025_LEGACY_NOTES,
  ),
  score(
    "DKC", HUTECH_PROGRAMS.BUSINESS, 2025, "FLOOR", "HOC_BA",
    "Điểm học bạ (ngưỡng chung theo phương thức 2 và 3)", 18, 30, "HUTECH_2025_HOCBA_FLOOR_SOURCE_SCALE_30",
    SOURCES.HUTECH_2025_FLOOR,
    tableExcerpt(HUTECH_2025_FLOOR_HEADER, "7340101 | 15 | 18 | 600 | 225 |"),
    "Thông báo ghi chung ngưỡng học bạ 18 điểm cho phương thức 2 và 3; đây là mức sàn được công bố, không tách hoặc quy đổi thành các ngưỡng khác nhau. Công thức xét tuyển được nêu tại thông báo điểm chuẩn chính thức 2025, không dùng để tách ngưỡng chung này.",
  ),
  score(
    "DKC", HUTECH_PROGRAMS.INFORMATION_TECHNOLOGY, 2025, "FLOOR", "HOC_BA",
    "Điểm học bạ (ngưỡng chung theo phương thức 2 và 3)", 18, 30, "HUTECH_2025_HOCBA_FLOOR_SOURCE_SCALE_30",
    SOURCES.HUTECH_2025_FLOOR,
    tableExcerpt(HUTECH_2025_FLOOR_HEADER, "7480201 | 15 | 18 | 600 | 225 |"),
    "Thông báo ghi chung ngưỡng học bạ 18 điểm cho phương thức 2 và 3; đây là mức sàn được công bố, không tách hoặc quy đổi thành các ngưỡng khác nhau. Công thức xét tuyển được nêu tại thông báo điểm chuẩn chính thức 2025, không dùng để tách ngưỡng chung này.",
  ),
  score(
    "DKC", HUTECH_PROGRAMS.PHARMACY, 2025, "FLOOR", "HOC_BA",
    "Điểm học bạ (ngưỡng chung theo phương thức 2 và 3)", 21, 30, "HUTECH_2025_HOCBA_FLOOR_SOURCE_SCALE_30",
    SOURCES.HUTECH_2025_FLOOR,
    tableExcerpt(HUTECH_2025_FLOOR_HEADER, "7720201 | 19 | 21 | 700 | 275 |"),
    "Thông báo ghi ngưỡng học bạ 21 điểm; thí sinh ngành sức khỏe phải đáp ứng điều kiện phụ. Nguồn công bố ngưỡng chung cho phương thức 2 và 3.",
  ),
  score(
    "DKC", HUTECH_PROGRAMS.NURSING, 2025, "FLOOR", "HOC_BA",
    "Điểm học bạ (ngưỡng chung theo phương thức 2 và 3)", 19, 30, "HUTECH_2025_HOCBA_FLOOR_SOURCE_SCALE_30",
    SOURCES.HUTECH_2025_FLOOR,
    tableExcerpt(HUTECH_2025_FLOOR_HEADER, "7720301 | 17 | 19 | 650 | 250 |"),
    "Thông báo ghi ngưỡng học bạ 19 điểm; thí sinh ngành sức khỏe phải đáp ứng điều kiện phụ. Nguồn công bố ngưỡng chung cho phương thức 2 và 3.",
  ),
] as const;

const HUIT_PROGRAM_BUSINESS = {
  programCode: "7340101",
  programName: "Quản trị kinh doanh",
} as const;

const HUIT_2025_ROWS = [
  score(
    "DCT", HUIT_PROGRAM_BUSINESS, 2025, "CUTOFF", "THPT",
    "Điểm thi TN THPT", 23, 30, "DCT_2025_THPT_3_SUBJECTS_PLUS_PRIORITY_SCALE_30",
    SOURCES.HUIT_2025_CUTOFF,
    tableExcerpt(HUIT_2025_CUTOFF_HEADER, "| 3 | 7340101 | Quản trị kinh doanh | 23 | 24.8 | 732 | 24.5 |"),
    "Điểm trúng tuyển theo cột Điểm thi TN THPT. Công thức PT1 được nêu tại thông báo chính thức “Trường Đại học Công Thương TP.HCM công bố ngưỡng đảm bảo chất lượng (điểm sàn) đầu vào tuyển sinh năm 2025” (2025-07-23): https://ts.huit.edu.vn/tin-tuyen-sinh/truong-dai-hoc-cong-thuong-tp-hcm-cong-bo-nguong-dam-bao-chat-luong-diem-san-dau-vao-tuyen-sinh-nam-2025 — “ĐG = ĐM1 + ĐM2 + ĐM3 + Điểm ƯT (nếu có)”. Không suy đoán tổ hợp từ bảng này.",
  ),
  score(
    "DCT", HUIT_PROGRAM_BUSINESS, 2025, "CUTOFF", "HOC_BA_10_11_12",
    "Kết quả học tập THPT lớp 10, lớp 11 và lớp 12", 24.8, 30, "DCT_2025_TRANSCRIPT_3_SUBJECTS_AVERAGE_SCALE_30",
    SOURCES.HUIT_2025_CUTOFF,
    tableExcerpt(HUIT_2025_CUTOFF_HEADER, "| 3 | 7340101 | Quản trị kinh doanh | 23 | 24.8 | 732 | 24.5 |"),
    "Điểm trúng tuyển theo cột Điểm học bạ. Công thức PT2 được nêu tại thông báo chính thức “Trường Đại học Công Thương TP.HCM công bố ngưỡng đảm bảo chất lượng (điểm sàn) đầu vào tuyển sinh năm 2025” (2025-07-23): https://ts.huit.edu.vn/tin-tuyen-sinh/truong-dai-hoc-cong-thuong-tp-hcm-cong-bo-nguong-dam-bao-chat-luong-diem-san-dau-vao-tuyen-sinh-nam-2025 — “ĐHB = ĐHBM1 + ĐHBM2 + ĐHBM3 + Điểm ƯT (nếu có)”; thông báo mô tả ba năm lớp 10, 11, 12 và ba môn theo tổ hợp. Tổ hợp cụ thể không được gán.",
  ),
] as const;

const QHX_PRESS = {
  programCode: "QHX01",
  programName: "Báo chí",
} as const;

const QHX_2025_ROWS = [
  score(
    "QHX", QHX_PRESS, 2025, "CUTOFF", "PT100",
    "Xét tuyển kết quả thi tốt nghiệp THPT (PT 100)", 28.2, 30, "QHX_2025_PT100_C00_SOURCE_SCALE_30",
    SOURCES.USSH_2025_CUTOFF,
    tableExcerpt(QHX_2025_CUTOFF_HEADER, "| 1 | QHX01 | **Báo chí** | **28.20** | 25.2 | 25.2 | 25.20 | 24.7 | 25.7 | 25.7 |  |  |  | **28.20** | <= 4 |"),
    "Điểm trúng tuyển phương thức 100, tổ hợp C00, theo thang 30: cột C00 là giá trị đầu tiên trong 10 cột tổ hợp PT100. Thông báo cũng liệt kê tiêu chí phụ cho trường hợp bằng điểm; không gán các tổ hợp khác hoặc tiêu chí phụ thành điểm chuẩn riêng.",
    "C00",
  ),
  score(
    "QHX", QHX_PRESS, 2025, "CUTOFF", "PT401",
    "Sử dụng kết quả thi Đánh giá Năng lực HSA (PT 401)", 28.2, 30, "QHX_2025_PT401_SOURCE_SCALE_30",
    SOURCES.USSH_2025_CUTOFF,
    tableExcerpt(QHX_2025_CUTOFF_HEADER, "| 1 | QHX01 | **Báo chí** | **28.20** | 25.2 | 25.2 | 25.20 | 24.7 | 25.7 | 25.7 |  |  |  | **28.20** | <= 4 |"),
    "Điểm trúng tuyển phương thức 401 sử dụng kết quả thi Đánh giá Năng lực HSA theo thang 30; đọc giá trị cuối cùng 28.20 ở cột PT401, không nhầm với các cột tổ hợp PT100.",
  ),
] as const;

export const ADMISSION_SCORE_SEEDS = [
  ...HUTECH_2024_ROWS,
  ...HUTECH_2025_CUTOFF_ROWS,
  ...HUTECH_2025_FLOOR_ROWS,
  ...HUIT_2025_ROWS,
  ...QHX_2025_ROWS,
] as const;

export type AdmissionScoreSeed = (typeof ADMISSION_SCORE_SEEDS)[number];