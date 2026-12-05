export type PublicFeature = "companyTourVisible" | "careerFairVisible" | "developmentVisible";

export type PublicMenuItem = {
  id: string;
  label: string;
  href?: string;
  feature?: PublicFeature;
  children?: PublicMenuItem[];
};

export type PublicMenuGroup = {
  id: string;
  label: string;
  items: PublicMenuItem[];
};

// An absent destination means the module is not implemented yet, not a dead link.
export const PUBLIC_MENU_GROUPS: PublicMenuGroup[] = [
  {
    id: "internships", label: "Thực tập", items: [
      { id: "internships-all", label: "Tất cả thực tập", href: "/thuc-tap" },
      { id: "internships-academic", label: "Thực tập đề án tốt nghiệp", href: "/thuc-tap/tot-nghiep" },
      { id: "internships-recruitment", label: "Thực tập việc làm", href: "/thuc-tap" },
    ],
  },
  {
    id: "admissions", label: "Tuyển sinh", items: [
      { id: "admissions-schools", label: "Tìm trường", href: "/truong-hoc" },
      { id: "admissions-majors", label: "Tìm ngành", href: "/nganh-hoc" },
      { id: "admissions-programs", label: "Chương trình", href: "/chuong-trinh" },
      { id: "admissions-methods", label: "Phương thức tuyển sinh", href: "/tuyen-sinh/phuong-thuc" },
      { id: "admissions-combinations", label: "Tổ hợp", href: "/tuyen-sinh/to-hop" },
      { id: "admissions-targets", label: "Chỉ tiêu", href: "/tuyen-sinh/chi-tieu" },
      { id: "admissions-floor", label: "Điểm sàn", href: "/diem-san" },
      { id: "admissions-benchmark", label: "Điểm chuẩn", href: "/diem-chuan" },
      { id: "admissions-calendar", label: "Lịch tuyển sinh", href: "/tuyen-sinh/lich" },
      { id: "admissions-scholarships", label: "Học bổng", href: "/hoc-bong" },
      { id: "admissions-conversion", label: "Quy đổi điểm", href: "/quy-doi-diem" },
      { id: "admissions-news", label: "Tin tuyển sinh", href: "/tin-tuyen-sinh" },
    ],
  },
  {
    id: "schools", label: "Trường", items: [
      { id: "schools-directory", label: "Danh sách trường", href: "/truong-hoc" },
      { id: "schools-faculties", label: "Khoa / Viện" },
      { id: "schools-majors", label: "Ngành đào tạo", href: "/nganh-hoc" },
      { id: "schools-programs", label: "Chương trình", href: "/chuong-trinh" },
      { id: "schools-partners", label: "Doanh nghiệp đối tác" },
      { id: "schools-opportunities", label: "Cơ hội nghề nghiệp", href: "/viec-lam" },
    ],
  },
  {
    id: "companies", label: "Doanh nghiệp", items: [
      { id: "companies-directory", label: "Danh sách doanh nghiệp", href: "/doanh-nghiep" },
      { id: "companies-industries", label: "Ngành nghề", href: "/doanh-nghiep" },
      { id: "companies-recruitment", label: "Tuyển dụng", href: "/viec-lam" },
      { id: "companies-internships", label: "Thực tập", href: "/thuc-tap" },
      { id: "companies-tour", label: "Company Tour", href: "/tham-quan", feature: "companyTourVisible" },
      { id: "companies-schools", label: "Đối tác trường" },
    ],
  },
  {
    id: "career", label: "Định hướng nghề nghiệp", items: [
      { id: "career-discover", label: "Khám phá bản thân", href: "/dinh-huong/ban-than" },
      { id: "career-industries", label: "Khám phá ngành nghề", href: "/dinh-huong/nganh-nghe" },
      { id: "career-majors", label: "Chọn ngành học", href: "/dinh-huong/chon-nganh" },
      { id: "career-path", label: "Lộ trình nghề nghiệp", href: "/dinh-huong/lo-trinh" },
      { id: "career-opportunities", label: "Cơ hội nghề nghiệp", href: "/dinh-huong/co-hoi" },
      { id: "career-library", label: "Thư viện hướng nghiệp", href: "/dinh-huong/thu-vien" },
    ],
  },
  {
    id: "events", label: "Sự kiện", items: [
      { id: "events-jobfair", label: "Job Fair", href: "/career-fair", feature: "careerFairVisible" },
      { id: "events-career", label: "Career" },
      { id: "events-admission", label: "Tuyển sinh" },
      { id: "events-internship", label: "Internship" },
      { id: "events-tour", label: "Company Tour", href: "/tham-quan", feature: "companyTourVisible" },
      { id: "events-workshop", label: "Workshop" },
    ],
  },
  {
    id: "explore", label: "Khám phá", items: [
      { id: "explore-search", label: "Tìm kiếm", href: "/search" },
      { id: "explore-compare", label: "So sánh", children: [
        { id: "compare-schools", label: "So sánh trường", href: "/so-sanh/truong-hoc" },
        { id: "compare-majors", label: "So sánh ngành", href: "/so-sanh/nganh" },
        { id: "compare-programs", label: "So sánh chương trình", href: "/so-sanh/chuong-trinh" },
        { id: "compare-benchmarks", label: "So sánh điểm chuẩn", href: "/so-sanh/diem-chuan" },
      ] },
      { id: "explore-map", label: "Bản đồ", href: "/ban-do" },
    ],
  },
];