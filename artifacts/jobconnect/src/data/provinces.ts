export type Province = {
  id: number;
  code: string;
  name: string;
  region: "north" | "north-central" | "south-central" | "central-highlands" | "southeast" | "mekong";
  status: "active" | "inactive";
  stats: {
    companies: number;
    schools: number;
    students?: number;
    candidates?: number;
    jobs: number;
    internships: number;
    companyTours: number;
    careerFairs: number;
  };
};

export type Region = {
  id: Province["region"];
  label: string;
  shortLabel: string;
  color: string;
  bg: string;
};

export const REGIONS: Region[] = [
  { id: "north",             label: "Miền Bắc",        shortLabel: "Bắc",    color: "text-blue-700",    bg: "bg-blue-50 border-blue-200" },
  { id: "north-central",     label: "Bắc Trung Bộ",    shortLabel: "BTB",    color: "text-indigo-700",  bg: "bg-indigo-50 border-indigo-200" },
  { id: "south-central",     label: "Nam Trung Bộ",    shortLabel: "NTB",    color: "text-violet-700",  bg: "bg-violet-50 border-violet-200" },
  { id: "central-highlands", label: "Tây Nguyên",      shortLabel: "TN",     color: "text-amber-700",   bg: "bg-amber-50 border-amber-200" },
  { id: "southeast",         label: "Đông Nam Bộ",     shortLabel: "ĐNB",    color: "text-red-700",     bg: "bg-red-50 border-red-200" },
  { id: "mekong",            label: "Tây Nam Bộ",      shortLabel: "TNB",    color: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200" },
];

export const PROVINCES: Province[] = [
  // Miền Bắc
  { id: 1,  code: "HN",  name: "Hà Nội",       region: "north",             status: "active",   stats: { companies: 8420, schools: 124, jobs: 18600, internships: 2840, companyTours: 68, careerFairs: 12 } },
  { id: 2,  code: "HP",  name: "Hải Phòng",    region: "north",             status: "active",   stats: { companies: 1240, schools: 28, jobs: 2800, internships: 380, companyTours: 12, careerFairs: 4 } },
  { id: 3,  code: "QN",  name: "Quảng Ninh",   region: "north",             status: "active",   stats: { companies: 680, schools: 18, jobs: 1420, internships: 180, companyTours: 6, careerFairs: 2 } },
  { id: 4,  code: "LS",  name: "Lạng Sơn",     region: "north",             status: "active",   stats: { companies: 180, schools: 8, jobs: 320, internships: 40, companyTours: 2, careerFairs: 0 } },
  { id: 5,  code: "BN",  name: "Bắc Ninh",     region: "north",             status: "active",   stats: { companies: 920, schools: 14, jobs: 2100, internships: 280, companyTours: 8, careerFairs: 2 } },
  { id: 6,  code: "TN",  name: "Thái Nguyên",  region: "north",             status: "active",   stats: { companies: 480, schools: 22, jobs: 980, internships: 160, companyTours: 4, careerFairs: 2 } },
  { id: 7,  code: "PT",  name: "Phú Thọ",      region: "north",             status: "active",   stats: { companies: 280, schools: 12, jobs: 540, internships: 80, companyTours: 2, careerFairs: 1 } },
  { id: 8,  code: "TQ",  name: "Tuyên Quang",  region: "north",             status: "active",   stats: { companies: 120, schools: 6, jobs: 220, internships: 30, companyTours: 1, careerFairs: 0 } },
  { id: 9,  code: "LC",  name: "Lào Cai",      region: "north",             status: "active",   stats: { companies: 240, schools: 10, jobs: 420, internships: 60, companyTours: 2, careerFairs: 1 } },
  { id: 10, code: "SL",  name: "Sơn La",       region: "north",             status: "active",   stats: { companies: 160, schools: 8, jobs: 280, internships: 40, companyTours: 1, careerFairs: 0 } },
  { id: 11, code: "DB",  name: "Điện Biên",    region: "north",             status: "active",   stats: { companies: 80, schools: 6, jobs: 140, internships: 20, companyTours: 0, careerFairs: 0 } },
  { id: 12, code: "LC2", name: "Lai Châu",     region: "north",             status: "active",   stats: { companies: 60, schools: 4, jobs: 100, internships: 14, companyTours: 0, careerFairs: 0 } },
  { id: 13, code: "HY",  name: "Hưng Yên",     region: "north",             status: "active",   stats: { companies: 360, schools: 10, jobs: 720, internships: 100, companyTours: 4, careerFairs: 1 } },

  // Bắc Trung Bộ
  { id: 14, code: "NB",  name: "Ninh Bình",    region: "north-central",     status: "active",   stats: { companies: 220, schools: 8, jobs: 420, internships: 60, companyTours: 3, careerFairs: 1 } },
  { id: 15, code: "TH",  name: "Thanh Hóa",    region: "north-central",     status: "active",   stats: { companies: 580, schools: 28, jobs: 1200, internships: 160, companyTours: 6, careerFairs: 2 } },
  { id: 16, code: "NA",  name: "Nghệ An",      region: "north-central",     status: "active",   stats: { companies: 420, schools: 24, jobs: 880, internships: 120, companyTours: 4, careerFairs: 2 } },
  { id: 17, code: "HT",  name: "Hà Tĩnh",      region: "north-central",     status: "active",   stats: { companies: 240, schools: 14, jobs: 460, internships: 60, companyTours: 2, careerFairs: 1 } },
  { id: 18, code: "QT",  name: "Quảng Trị",    region: "north-central",     status: "active",   stats: { companies: 160, schools: 8, jobs: 280, internships: 36, companyTours: 1, careerFairs: 0 } },
  { id: 19, code: "HUE", name: "Huế",          region: "north-central",     status: "active",   stats: { companies: 380, schools: 18, jobs: 760, internships: 100, companyTours: 5, careerFairs: 2 } },

  // Nam Trung Bộ
  { id: 20, code: "DN",  name: "Đà Nẵng",      region: "south-central",     status: "active",   stats: { companies: 1840, schools: 38, jobs: 4200, internships: 560, companyTours: 22, careerFairs: 6 } },
  { id: 21, code: "QNG", name: "Quảng Ngãi",   region: "south-central",     status: "active",   stats: { companies: 280, schools: 12, jobs: 520, internships: 70, companyTours: 2, careerFairs: 1 } },
  { id: 22, code: "KH",  name: "Khánh Hòa",    region: "south-central",     status: "active",   stats: { companies: 460, schools: 18, jobs: 900, internships: 120, companyTours: 5, careerFairs: 2 } },

  // Tây Nguyên
  { id: 23, code: "GL",  name: "Gia Lai",       region: "central-highlands", status: "active",   stats: { companies: 280, schools: 14, jobs: 540, internships: 70, companyTours: 2, careerFairs: 1 } },
  { id: 24, code: "DL",  name: "Đắk Lắk",      region: "central-highlands", status: "active",   stats: { companies: 320, schools: 16, jobs: 620, internships: 80, companyTours: 3, careerFairs: 1 } },
  { id: 25, code: "LD",  name: "Lâm Đồng",     region: "central-highlands", status: "active",   stats: { companies: 380, schools: 16, jobs: 740, internships: 100, companyTours: 4, careerFairs: 2 } },

  // Đông Nam Bộ
  { id: 26, code: "HCM", name: "TP.HCM",       region: "southeast",         status: "active",   stats: { companies: 12550, schools: 185, jobs: 28700, internships: 3420, companyTours: 95, careerFairs: 18 } },
  { id: 27, code: "DNI", name: "Đồng Nai",     region: "southeast",         status: "active",   stats: { companies: 2840, schools: 42, jobs: 6200, internships: 780, companyTours: 18, careerFairs: 4 } },
  { id: 28, code: "TNI", name: "Tây Ninh",     region: "southeast",         status: "active",   stats: { companies: 480, schools: 14, jobs: 960, internships: 120, companyTours: 3, careerFairs: 1 } },

  // Tây Nam Bộ
  { id: 29, code: "CT",  name: "Cần Thơ",      region: "mekong",            status: "active",   stats: { companies: 820, schools: 28, jobs: 1680, internships: 220, companyTours: 8, careerFairs: 3 } },
  { id: 30, code: "VL",  name: "Vĩnh Long",    region: "mekong",            status: "active",   stats: { companies: 280, schools: 12, jobs: 520, internships: 68, companyTours: 2, careerFairs: 1 } },
  { id: 31, code: "DT",  name: "Đồng Tháp",   region: "mekong",            status: "active",   stats: { companies: 300, schools: 14, jobs: 560, internships: 72, companyTours: 2, careerFairs: 1 } },
  { id: 32, code: "AG",  name: "An Giang",     region: "mekong",            status: "active",   stats: { companies: 360, schools: 16, jobs: 680, internships: 90, companyTours: 3, careerFairs: 1 } },
  { id: 33, code: "CM",  name: "Cà Mau",       region: "mekong",            status: "inactive", stats: { companies: 140, schools: 8, jobs: 240, internships: 30, companyTours: 1, careerFairs: 0 } },
  { id: 34, code: "BD",  name: "Bình Dương",   region: "southeast",         status: "active",   stats: { companies: 3200, schools: 46, jobs: 7100, internships: 860, companyTours: 20, careerFairs: 5 } },
];

export const getProvincesByRegion = (region: Province["region"]) =>
  PROVINCES.filter(p => p.region === region);

export const getProvinceNames = () => PROVINCES.map(p => p.name);
export const getActiveProvinceNames = () => PROVINCES.filter(p => p.status === "active").map(p => p.name);
