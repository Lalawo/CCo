/**
 * Deterministic frontend-only admissions fixtures for UI demonstrations.
 *
 * All admissions details, including programs, quotas, fees, scores, methods,
 * dates, scholarships, and score conversions, are invented illustrative data.
 * They are not sourced from the named schools and must never be treated as
 * verified or publishable admissions information.
 */
type DemoRecord = {
  readonly demo: true;
  readonly verificationStatus: "unverified";
};

export type DemoProgram = DemoRecord & {
  readonly id: string;
  readonly name: string;
  readonly degree: string;
  readonly durationYears: number;
  readonly tuitionAnnualVnd: number;
  readonly quota: number;
  readonly combinations: readonly string[];
  readonly floorScore: number;
  readonly cutoffScore: number;
};

export type DemoMethod = DemoRecord & {
  readonly id: string;
  readonly name: string;
  readonly description: string;
  readonly eligibility: string;
  readonly weightPercent: number;
  readonly quota: number;
};

export type DemoCalendarItem = DemoRecord & {
  readonly id: string;
  readonly label: string;
  readonly startDate: string;
  readonly endDate: string;
  readonly description: string;
};

export type DemoScholarship = DemoRecord & {
  readonly id: string;
  readonly title: string;
  readonly amountVnd: number;
  readonly condition: string;
};

export type DemoConversion = DemoRecord & {
  readonly method: string;
  readonly sourceScale: number;
  readonly targetScale: number;
  readonly rows: readonly (DemoRecord & { readonly source: number; readonly target: number })[];
};

export type DemoNewsArticle = DemoRecord & {
  readonly id: string;
  readonly title: string;
  readonly summary: string;
  readonly paragraphs: readonly string[];
  readonly date: string;
};

export type DemoUniversity = DemoRecord & {
  readonly id: string;
  readonly name: string;
  readonly shortCode: string;
  readonly province: string;
  readonly region: string;
  readonly ownership: string;
  readonly description: string;
  readonly sourceUrl: "";
  /** Synthetic school-wide total; equals both program and method quota sums. */
  readonly quota: number;
  readonly programs: readonly DemoProgram[];
  readonly methods: readonly DemoMethod[];
  readonly calendar: readonly DemoCalendarItem[];
  readonly scholarships: readonly DemoScholarship[];
  readonly conversion: DemoConversion;
  /** Exactly one demonstration article for this university. */
  readonly news: DemoNewsArticle;
};

export const admissionsDemoYear = 2026;

type SchoolSeed = readonly [name: string, province: string, region: string, ownership: string];

// Names and locations identify distinct real institutions; no admissions details
// below are attributed to them as claims. Ownership is included as demo context.
const schoolSeeds: readonly SchoolSeed[] = [
  ["Đại học Bách khoa Hà Nội", "Hà Nội", "Miền Bắc", "Công lập"],
  ["Đại học Kinh tế Quốc dân", "Hà Nội", "Miền Bắc", "Công lập"],
  ["Trường Đại học Ngoại thương", "Hà Nội", "Miền Bắc", "Công lập"],
  ["Trường Đại học Xây dựng Hà Nội", "Hà Nội", "Miền Bắc", "Công lập"],
  ["Trường Đại học Giao thông vận tải", "Hà Nội", "Miền Bắc", "Công lập"],
  ["Trường Đại học Thủy lợi", "Hà Nội", "Miền Bắc", "Công lập"],
  ["Trường Đại học Công nghiệp Hà Nội", "Hà Nội", "Miền Bắc", "Công lập"],
  ["Trường Đại học Thương mại", "Hà Nội", "Miền Bắc", "Công lập"],
  ["Trường Đại học Sư phạm Hà Nội", "Hà Nội", "Miền Bắc", "Công lập"],
  ["Học viện Công nghệ Bưu chính Viễn thông", "Hà Nội", "Miền Bắc", "Công lập"],
  ["Đại học Quốc gia Hà Nội", "Hà Nội", "Miền Bắc", "Công lập"],
  ["Trường Đại học Phenikaa", "Hà Nội", "Miền Bắc", "Tư thục"],
  ["Trường Đại học FPT", "Hà Nội", "Miền Bắc", "Tư thục"],
  ["Trường Đại học Đại Nam", "Hà Nội", "Miền Bắc", "Tư thục"],
  ["Trường Đại học Hải Phòng", "Hải Phòng", "Miền Bắc", "Công lập"],
  ["Trường Đại học Hạ Long", "Quảng Ninh", "Miền Bắc", "Công lập"],
  ["Đại học Thái Nguyên", "Thái Nguyên", "Miền Bắc", "Công lập"],
  ["Trường Đại học Sư phạm Kỹ thuật Hưng Yên", "Hưng Yên", "Miền Bắc", "Công lập"],
  ["Trường Đại học Vinh", "Nghệ An", "Bắc Trung Bộ", "Công lập"],
  ["Trường Đại học Hà Tĩnh", "Hà Tĩnh", "Bắc Trung Bộ", "Công lập"],
  ["Trường Đại học Kinh tế, Đại học Huế", "Huế", "Bắc Trung Bộ", "Công lập"],
  ["Trường Đại học Y - Dược, Đại học Huế", "Huế", "Bắc Trung Bộ", "Công lập"],
  ["Trường Đại học Bách khoa, Đại học Đà Nẵng", "Đà Nẵng", "Nam Trung Bộ", "Công lập"],
  ["Trường Đại học Kinh tế, Đại học Đà Nẵng", "Đà Nẵng", "Nam Trung Bộ", "Công lập"],
  ["Trường Đại học Nha Trang", "Khánh Hòa", "Nam Trung Bộ", "Công lập"],
  ["Trường Đại học Quy Nhơn", "Bình Định", "Nam Trung Bộ", "Công lập"],
  ["Trường Đại học Đà Lạt", "Lâm Đồng", "Tây Nguyên", "Công lập"],
  ["Trường Đại học Tây Nguyên", "Đắk Lắk", "Tây Nguyên", "Công lập"],
  ["Trường Đại học Tôn Đức Thắng", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Công lập"],
  ["Trường Đại học Bách khoa, Đại học Quốc gia TP. Hồ Chí Minh", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Công lập"],
  ["Đại học Kinh tế TP. Hồ Chí Minh", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Công lập"],
  ["Trường Đại học Sư phạm TP. Hồ Chí Minh", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Công lập"],
  ["Trường Đại học Công nghệ TP. Hồ Chí Minh", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Tư thục"],
  ["Trường Đại học Văn Lang", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Tư thục"],
  ["Trường Đại học Nguyễn Tất Thành", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Tư thục"],
  ["Trường Đại học Công nghiệp TP. Hồ Chí Minh", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Công lập"],
  ["Trường Đại học Mở TP. Hồ Chí Minh", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Công lập"],
  ["Trường Đại học Giao thông vận tải TP. Hồ Chí Minh", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Công lập"],
  ["Trường Đại học Ngân hàng TP. Hồ Chí Minh", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Công lập"],
  ["Trường Đại học Quốc tế, Đại học Quốc gia TP. Hồ Chí Minh", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Công lập"],
  ["Trường Đại học Công nghệ Thông tin, Đại học Quốc gia TP. Hồ Chí Minh", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Công lập"],
  ["Trường Đại học Khoa học Tự nhiên, Đại học Quốc gia TP. Hồ Chí Minh", "TP. Hồ Chí Minh", "Đông Nam Bộ", "Công lập"],
  ["Trường Đại học Cần Thơ", "Cần Thơ", "Tây Nam Bộ", "Công lập"],
  ["Trường Đại học An Giang", "An Giang", "Tây Nam Bộ", "Công lập"],
  ["Trường Đại học Trà Vinh", "Trà Vinh", "Tây Nam Bộ", "Công lập"],
  ["Trường Đại học Đồng Tháp", "Đồng Tháp", "Tây Nam Bộ", "Công lập"],
  ["Trường Đại học Nam Cần Thơ", "Cần Thơ", "Tây Nam Bộ", "Tư thục"],
  ["Trường Đại học Kiên Giang", "Kiên Giang", "Tây Nam Bộ", "Công lập"],
  ["Trường Đại học Bạc Liêu", "Bạc Liêu", "Tây Nam Bộ", "Công lập"],
  ["Trường Đại học Lạc Hồng", "Đồng Nai", "Đông Nam Bộ", "Tư thục"],
];

const programBlueprints = [
  { name: "Quản trị kinh doanh", degree: "Cử nhân", durationYears: 4, combinations: ["A00", "A01", "D01", "D07"] },
  { name: "Công nghệ thông tin", degree: "Kỹ sư", durationYears: 4, combinations: ["A00", "A01", "D01", "X06"] },
  { name: "Ngôn ngữ Anh", degree: "Cử nhân", durationYears: 4, combinations: ["D01", "D14", "D15"] },
  { name: "Kỹ thuật điện - điện tử", degree: "Kỹ sư", durationYears: 4, combinations: ["A00", "A01", "B00", "D07"] },
] as const;

const methodBlueprints = [
  {
    name: "Minh họa xét kết quả thi tốt nghiệp THPT",
    description: "Phương thức giả định dùng điểm các môn thuộc tổ hợp của chương trình.",
    eligibility: "Điều kiện minh họa: hoàn thành chương trình THPT và khai báo tổ hợp dự tuyển.",
    weightPercent: 50,
  },
  {
    name: "Minh họa xét kết quả học tập THPT",
    description: "Phương thức giả định tổng hợp kết quả học tập để minh họa quy trình đăng ký.",
    eligibility: "Điều kiện minh họa: cung cấp thông tin học tập THPT theo hướng dẫn giả định.",
    weightPercent: 30,
  },
  {
    name: "Minh họa xét bài đánh giá năng lực",
    description: "Phương thức giả định dùng điểm bài đánh giá năng lực trên thang minh họa.",
    eligibility: "Điều kiện minh họa: có kết quả bài đánh giá tương ứng và đủ hồ sơ dự tuyển.",
    weightPercent: 20,
  },
] as const;

const calendarBlueprints = [
  {
    label: "Giai đoạn tìm hiểu và chuẩn bị hồ sơ",
    startDate: "2026-02-02",
    endDate: "2026-03-15",
    description: "Mốc giả định để thí sinh đọc thông tin, chuẩn bị danh sách chương trình và giấy tờ.",
  },
  {
    label: "Giai đoạn đăng ký minh họa",
    startDate: "2026-03-16",
    endDate: "2026-07-15",
    description: "Khoảng thời gian giả định để nhập nguyện vọng và tự kiểm tra hồ sơ.",
  },
  {
    label: "Giai đoạn rà soát và xác nhận minh họa",
    startDate: "2026-08-01",
    endDate: "2026-08-20",
    description: "Mốc giả định để rà soát thông tin cá nhân và theo dõi các bước tiếp theo.",
  },
] as const;

const demoFlag = { demo: true as const, verificationStatus: "unverified" as const };

function pad2(value: number): string {
  return String(value).padStart(2, "0");
}

function buildUniversity(seed: SchoolSeed, index: number): DemoUniversity {
  const [name, province, region, ownership] = seed;
  const number = index + 1;
  const id = `demo-${String(number).padStart(3, "0")}`;
  const totalQuota = 600 + (index % 10) * 100;
  const programQuotas = [
    Math.floor(totalQuota * 0.34),
    Math.floor(totalQuota * 0.28),
    Math.floor(totalQuota * 0.22),
  ];
  programQuotas.push(totalQuota - programQuotas.reduce((sum, value) => sum + value, 0));

  const programs: DemoProgram[] = programBlueprints.map((blueprint, programIndex) => {
    const floorScore = 15 + ((index * 7 + programIndex * 3) % 13) * 0.5;
    const cutoffScore = floorScore + 1.5 + ((index + programIndex) % 4) * 0.5;
    return {
      ...demoFlag,
      id: `${id}-program-${pad2(programIndex + 1)}`,
      name: blueprint.name,
      degree: blueprint.degree,
      durationYears: blueprint.durationYears,
      tuitionAnnualVnd: 14_000_000 + ((index * 5 + programIndex * 3) % 12) * 1_250_000,
      quota: programQuotas[programIndex],
      combinations: [...blueprint.combinations],
      floorScore,
      cutoffScore,
    };
  });

  const methodQuotas = [
    Math.floor(totalQuota * 0.5),
    Math.floor(totalQuota * 0.3),
    totalQuota - Math.floor(totalQuota * 0.5) - Math.floor(totalQuota * 0.3),
  ];
  const methods: DemoMethod[] = methodBlueprints.map((blueprint, methodIndex) => ({
    ...demoFlag,
    id: `${id}-method-${pad2(methodIndex + 1)}`,
    ...blueprint,
    quota: methodQuotas[methodIndex],
  }));
  const calendar: DemoCalendarItem[] = calendarBlueprints.map((event, eventIndex) => ({
    ...demoFlag,
    id: `${id}-calendar-${pad2(eventIndex + 1)}`,
    ...event,
  }));
  const scholarships: DemoScholarship[] = [
    {
      ...demoFlag,
      id: `${id}-scholarship-01`,
      title: "Học bổng khuyến khích học tập (minh họa)",
      amountVnd: 3_000_000 + (index % 5) * 1_000_000,
      condition: "Điều kiện giả định: đạt ngưỡng điểm minh họa và duy trì kết quả học tập theo kỳ.",
    },
    {
      ...demoFlag,
      id: `${id}-scholarship-02`,
      title: "Học bổng tiếp sức tân sinh viên (minh họa)",
      amountVnd: 5_000_000 + (index % 4) * 1_500_000,
      condition: "Điều kiện giả định: hoàn tất hồ sơ minh họa và đáp ứng tiêu chí hỗ trợ giả định.",
    },
  ];
  const conversion: DemoConversion = {
    ...demoFlag,
    method: "Quy đổi tuyến tính giả định target = source × 0,3; chỉ để minh họa giao diện, không phải quy tắc tuyển sinh.",
    sourceScale: 100,
    targetScale: 30,
    rows: [0, 25, 50, 75, 100].map((source) => ({
      ...demoFlag,
      source,
      target: source * 0.3,
    })),
  };

  const paragraphs = [
    `Bản minh họa tuyển sinh ${admissionsDemoYear} này dùng tên ${name} để trình diễn cách đọc thông tin, không phải phương án tuyển sinh của trường. Bốn chương trình giả định trong bộ dữ liệu là ${programs.map((program) => program.name).join(", ")}; việc xuất hiện ở đây không khẳng định trường có mở các chương trình đó.`,
    `Tổng chỉ tiêu giả định của bản ghi là ${totalQuota} chỗ. Ba phương thức minh họa gồm ${methods.map((method) => `${method.name} (${method.weightPercent}% trọng số, ${method.quota} chỗ)`).join("; ")}. Các tỷ lệ, điều kiện, tên phương thức và chỉ tiêu đều được tạo bằng công thức demo, không lấy từ thông báo của trường.`,
    `Các tổ hợp minh họa lần lượt là ${programs.map((program) => `${program.name}: ${program.combinations.join(", ")}`).join("; ")}. Chỉ tiêu, học phí năm và điểm của từng chương trình cũng là số liệu tổng hợp giả định: ${programs.map((program) => `${program.name} có ${program.quota} chỗ, học phí ${program.tuitionAnnualVnd.toLocaleString("vi-VN")} đồng/năm, điểm sàn ${program.floorScore} và điểm chuẩn minh họa ${program.cutoffScore}`).join("; ")}. Điểm được biểu diễn trên thang 30 chỉ nhằm minh họa cách trình bày.`,
    `Hai khoản hỗ trợ hoàn toàn giả định trong ví dụ là ${scholarships.map((scholarship) => `${scholarship.title} ${scholarship.amountVnd.toLocaleString("vi-VN")} đồng (${scholarship.condition})`).join("; ")}. Lịch minh họa gồm ${calendar.map((event) => `${event.label} từ ${event.startDate} đến ${event.endDate}`).join("; ")}; các mốc này không phải lịch chính thức.`,
    `Khi sử dụng giao diện thật, thí sinh cần đối chiếu đề án và thông báo hiện hành của trường, đọc điều kiện theo từng chương trình và phương thức, chuẩn bị giấy tờ theo hướng dẫn chính thức, kiểm tra kỹ nguyện vọng trước khi xác nhận, rồi theo dõi kênh thông tin do trường công bố. Không dùng số liệu trong bản demo để chọn nguyện vọng, nộp hồ sơ hay ra quyết định tài chính.`,
    `Toàn bộ số liệu tuyển sinh trong bài là dữ liệu giả định do mã nguồn tạo ra, được gắn demo:true và verificationStatus:"unverified". Bản ghi không có nguồn URL và chưa được xác minh; không phải nội dung được trường phát hành hoặc xác nhận.`,
  ];

  return {
    ...demoFlag,
    id,
    name,
    shortCode: `DEMO-${pad2(number)}`,
    province,
    region,
    ownership,
    description: `Bản ghi giao diện tuyển sinh ${admissionsDemoYear} giả định cho ${name}; mọi thông tin admissions là demo và chưa xác minh.`,
    sourceUrl: "",
    quota: totalQuota,
    programs,
    methods,
    calendar,
    scholarships,
    conversion,
    news: {
      ...demoFlag,
      id: `news-${id}`,
      title: `Bản minh họa tuyển sinh ${admissionsDemoYear} tại ${name}`,
      summary: `Bài viết demo về chương trình, phương thức, chỉ tiêu, chi phí và các mốc tuyển sinh giả định; không phải thông báo của trường.`,
      paragraphs,
      date: "2026-01-15",
    },
  };
}

function deepFreeze<T>(value: T): T {
  if (value !== null && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const child of Object.values(value as Record<string, unknown>)) deepFreeze(child);
  }
  return value;
}

export const admissionsDemoUniversities: readonly DemoUniversity[] = deepFreeze(
  schoolSeeds.map(buildUniversity),
);

export function getDemoUniversity(id: string): DemoUniversity | undefined {
  return admissionsDemoUniversities.find((university) => university.id === id);
}