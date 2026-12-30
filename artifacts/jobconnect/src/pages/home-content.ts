import {
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  Camera,
  Globe,
  GraduationCap,
  School,
  Target,
  Users,
  Zap,
  type LucideIcon,
} from "lucide-react";
import type { WebsiteDocumentHome, WebsiteTestimonial } from "@workspace/api-client-react";

export type HomeAudienceId = "student" | "employer" | "school";
export type HomeFeatureKey = "companyTourVisible" | "developmentVisible";
type HomeMetricKey = "totalInternships" | "totalJobs" | "totalCompanies" | "totalSchools";

export const DEFAULT_HOME_CONTENT: Pick<WebsiteDocumentHome, "title" | "accent" | "subtitle" | "searchSuggestions"> = {
  title: "Kết nối nhân tài.",
  accent: "Kiến tạo tương lai.",
  subtitle: "Nền tảng kết nối Sinh viên ↔ Doanh nghiệp ↔ Trường học.\nKhám phá cơ hội học tập, Company Tour và tuyển dụng.",
  searchSuggestions: ["Thực tập", "Việc làm", "Kỹ sư phần mềm", "Marketing", "Phân tích dữ liệu"],
};

export type HomeFeature = {
  icon: LucideIcon;
  title: string;
  description: string;
  href: string;
  feature?: HomeFeatureKey;
};

type HomeAudience = {
  label: string;
  heading: string;
  description: string;
  gradient: string;
  cardBackground: string;
  cardBorder: string;
  href: string;
  cta: string;
  metrics: Array<{ key: HomeMetricKey; label: string }>;
  features: HomeFeature[];
  fallbackFeatures: HomeFeature[];
};

export const HOME_AUDIENCES: Record<HomeAudienceId, HomeAudience> = {
  student: {
    label: "Sinh viên",
    heading: "Bắt đầu sự nghiệp đúng hướng",
    description: "Tìm thực tập, việc làm, tham quan doanh nghiệp và xây dựng hành trang nghề nghiệp vững chắc ngay từ năm nhất.",
    gradient: "from-blue-600 to-violet-600",
    cardBackground: "bg-blue-50",
    cardBorder: "border-blue-100",
    href: "/sign-up",
    cta: "Tạo hồ sơ miễn phí",
    metrics: [
      { key: "totalInternships", label: "Vị trí thực tập" },
      { key: "totalJobs", label: "Tin tuyển dụng" },
      { key: "totalCompanies", label: "Doanh nghiệp" },
    ],
    features: [
      { icon: GraduationCap, title: "AI Match thực tập", description: "Hệ thống AI ghép cặp bạn với doanh nghiệp phù hợp nhất với GPA, kỹ năng và ngành học.", href: "/thuc-tap" },
      { icon: Camera, title: "Company Tour", description: "Trải nghiệm thực tế tại văn phòng doanh nghiệp hàng đầu trước khi ứng tuyển.", href: "/tham-quan", feature: "companyTourVisible" },
      { icon: BookOpen, title: "Learning Hub", description: "Khoá học kỹ năng mềm, chứng chỉ nghề nghiệp được đối tác công nhận.", href: "/hoc-tap", feature: "developmentVisible" },
      { icon: Target, title: "Career Roadmap", description: "Lộ trình nghề nghiệp cá nhân hoá cho từng chuyên ngành và mục tiêu.", href: "/dinh-huong/lo-trinh" },
    ],
    fallbackFeatures: [
      { icon: BriefcaseBusiness, title: "Tìm việc phù hợp", description: "Khám phá việc làm theo lĩnh vực và địa điểm.", href: "/viec-lam" },
      { icon: Target, title: "Khám phá ngành nghề", description: "Tìm hiểu ngành học và hướng đi nghề nghiệp.", href: "/nganh-hoc" },
    ],
  },
  employer: {
    label: "Nhà tuyển dụng",
    heading: "Tuyển đúng người, đúng thời điểm",
    description: "Kết nối với người học, giới thiệu doanh nghiệp và quản lý hoạt động tuyển dụng trên CareerConnect.",
    gradient: "from-rose-600 to-orange-500",
    cardBackground: "bg-rose-50",
    cardBorder: "border-rose-100",
    href: "/sign-up",
    cta: "Tạo hồ sơ tuyển dụng",
    metrics: [
      { key: "totalSchools", label: "Trường học" },
      { key: "totalInternships", label: "Vị trí thực tập" },
      { key: "totalJobs", label: "Tin tuyển dụng" },
    ],
    features: [
      { icon: Zap, title: "Ứng viên phù hợp", description: "Khám phá hồ sơ ứng viên theo nhu cầu tuyển dụng.", href: "/employer/candidates" },
      { icon: Camera, title: "Campus Engagement", description: "Kết nối doanh nghiệp với sinh viên qua Company Tour.", href: "/tham-quan", feature: "companyTourVisible" },
      { icon: BarChart3, title: "Quản lý tuyển dụng", description: "Theo dõi tin tuyển dụng và hồ sơ ứng tuyển.", href: "/employer/applications" },
      { icon: Globe, title: "Thương hiệu tuyển dụng", description: "Cập nhật hồ sơ doanh nghiệp trên CareerConnect.", href: "/employer/settings" },
    ],
    fallbackFeatures: [
      { icon: BriefcaseBusiness, title: "Quản lý tin tuyển dụng", description: "Tạo và theo dõi các tin đang tuyển.", href: "/employer/jobs" },
    ],
  },
  school: {
    label: "Trường học",
    heading: "Nâng tỷ lệ việc làm cho sinh viên",
    description: "Quản lý hoạt động đào tạo, kết nối doanh nghiệp và theo dõi cơ hội nghề nghiệp cho người học.",
    gradient: "from-violet-600 to-purple-600",
    cardBackground: "bg-violet-50",
    cardBorder: "border-violet-100",
    href: "/sign-up",
    cta: "Đăng ký trường",
    metrics: [
      { key: "totalSchools", label: "Trường học" },
      { key: "totalCompanies", label: "Doanh nghiệp" },
      { key: "totalInternships", label: "Vị trí thực tập" },
    ],
    features: [
      { icon: Users, title: "Quản lý sinh viên", description: "Theo dõi hồ sơ và hành trình nghề nghiệp của người học.", href: "/school-admin/students" },
      { icon: Building2, title: "Kết nối doanh nghiệp", description: "Quản lý quan hệ hợp tác và cơ hội tuyển dụng.", href: "/school-admin/companies" },
      { icon: Camera, title: "Incoming Tours", description: "Phối hợp hoạt động Company Tour cùng doanh nghiệp.", href: "/school-admin/incoming-tours", feature: "companyTourVisible" },
      { icon: BarChart3, title: "Thống kê việc làm", description: "Theo dõi tuyển dụng, thực tập và việc làm sau tốt nghiệp của trường.", href: "/school-admin/analytics" },
    ],
    fallbackFeatures: [
      { icon: School, title: "Danh mục đào tạo", description: "Quản lý chương trình và thông tin đào tạo.", href: "/school-admin/education/catalog" },
    ],
  },
};

export function getHomeAudienceFeatures(
  audienceId: HomeAudienceId,
  enabledFeatures: Partial<Record<HomeFeatureKey, boolean>>,
): HomeFeature[] {
  const audience = HOME_AUDIENCES[audienceId];
  const activeFeatures = audience.features.filter(feature =>
    !feature.feature || enabledFeatures[feature.feature] === true,
  );
  return [...activeFeatures, ...audience.fallbackFeatures].slice(0, 4);
}

export function getApprovedHomeTestimonials(
  testimonials: WebsiteTestimonial[] | undefined,
): WebsiteTestimonial[] {
  return (testimonials ?? []).filter(
    (story) => story.status === "approved" && story.quote.trim() && story.name.trim(),
  );
}

export function getHomepageHeroContent(
  home: Partial<WebsiteDocumentHome> | null | undefined,
): Pick<WebsiteDocumentHome, "title" | "accent" | "subtitle" | "searchSuggestions"> {
  return {
    title: home?.title?.trim() || DEFAULT_HOME_CONTENT.title,
    accent: home?.accent ?? DEFAULT_HOME_CONTENT.accent,
    subtitle: home?.subtitle ?? DEFAULT_HOME_CONTENT.subtitle,
    searchSuggestions: (home?.searchSuggestions ?? DEFAULT_HOME_CONTENT.searchSuggestions)
      .filter((term) => typeof term === "string" && Boolean(term.trim()))
      .map((term) => term.trim())
      .slice(0, 5),
  };
}

/* ------------------------------------------------------------------ */
/* Homepage v3: content blocks that do not come from the database.     */
/* Every link points to a page that exists today; nothing here is a    */
/* metric, ranking or testimonial.                                     */
/* ------------------------------------------------------------------ */

export type HomeRolePath = {
  id: "pupil" | "student" | "professional" | "employer" | "school";
  label: string;
  title: string;
  description: string;
  tone: { bg: string; ring: string; icon: string; text: string };
  links: Array<{ label: string; href: string }>;
  cta: { label: string; href: string };
};

/** "Bạn là ai?" — one entry per group the platform serves, in the order of a career lifecycle. */
export const HOME_ROLE_PATHS: HomeRolePath[] = [
  {
    id: "pupil",
    label: "Học sinh & phụ huynh",
    title: "Chọn ngành, chọn trường",
    description: "Tra điểm chuẩn, so sánh trường và khám phá ngành học phù hợp trước kỳ tuyển sinh.",
    tone: { bg: "bg-amber-50", ring: "hover:border-amber-300", icon: "bg-amber-500", text: "text-amber-700" },
    links: [
      { label: "Tra cứu điểm chuẩn", href: "/diem-chuan" },
      { label: "So sánh trường", href: "/so-sanh/truong-hoc" },
      { label: "Khám phá ngành học", href: "/nganh-hoc" },
    ],
    cta: { label: "Mở Bản đồ 360°", href: "/dinh-huong/ban-do-360" },
  },
  {
    id: "student",
    label: "Sinh viên",
    title: "Thực tập & việc đầu tiên",
    description: "Tìm thực tập đúng chuyên ngành, chuẩn bị CV và định hướng lộ trình ngay từ năm nhất.",
    tone: { bg: "bg-sky-50", ring: "hover:border-sky-300", icon: "bg-sky-600", text: "text-sky-700" },
    links: [
      { label: "Việc làm thực tập", href: "/thuc-tap" },
      { label: "Trắc nghiệm nghề nghiệp", href: "/cong-cu/trac-nghiem-tinh-cach" },
      { label: "Lộ trình nghề nghiệp", href: "/dinh-huong/lo-trinh" },
    ],
    cta: { label: "Tạo hồ sơ sinh viên", href: "/sign-up" },
  },
  {
    id: "professional",
    label: "Người đi làm",
    title: "Việc tốt hơn, lương xứng đáng",
    description: "Tìm việc theo ngành và địa điểm, tra cứu lương thị trường, nhận thông báo việc phù hợp.",
    tone: { bg: "bg-rose-50", ring: "hover:border-rose-300", icon: "bg-[#c51e4b]", text: "text-[#bd1e49]" },
    links: [
      { label: "Tìm việc làm", href: "/viec-lam" },
      { label: "Tra cứu lương", href: "/luong" },
      { label: "Tính lương Gross – Net", href: "/cong-cu/tinh-luong-gross-net" },
    ],
    cta: { label: "Tạo hồ sơ ứng viên", href: "/sign-up" },
  },
  {
    id: "employer",
    label: "Nhà tuyển dụng",
    title: "Tuyển đúng người, nhanh hơn",
    description: "Đăng tin, quản lý hồ sơ theo quy trình và tiếp cận sinh viên từ các trường đối tác.",
    tone: { bg: "bg-violet-50", ring: "hover:border-violet-300", icon: "bg-violet-600", text: "text-violet-700" },
    links: [
      { label: "Giải pháp cho nhà tuyển dụng", href: "/nha-tuyen-dung" },
      { label: "Đăng tin tuyển dụng", href: "/dang-tin" },
      { label: "Danh bạ doanh nghiệp", href: "/doanh-nghiep" },
      { label: "Tra cứu mặt bằng lương", href: "/luong" },
    ],
    cta: { label: "Đăng tin miễn phí", href: "/dang-tin" },
  },
  {
    id: "school",
    label: "Nhà trường",
    title: "Kết nối đào tạo và việc làm",
    description: "Giới thiệu chương trình, đăng tin tuyển sinh và mở cơ hội thực tập cho sinh viên.",
    tone: { bg: "bg-emerald-50", ring: "hover:border-emerald-300", icon: "bg-emerald-600", text: "text-emerald-700" },
    links: [
      { label: "Giải pháp cho nhà trường", href: "/nha-truong" },
      { label: "Danh sách trường", href: "/truong-hoc" },
      { label: "Tin tuyển sinh", href: "/tin-tuyen-sinh" },
    ],
    cta: { label: "Tìm hiểu không gian nhà trường", href: "/nha-truong" },
  },
];

/** The lifecycle the platform covers end to end, which is what sets it apart from job-only boards. */
export const HOME_CAREER_JOURNEY: Array<{ step: string; title: string; description: string; href: string; cta: string }> = [
  { step: "01", title: "Hiểu bản thân", description: "Làm trắc nghiệm MBTI, Holland, DISC để biết điểm mạnh và nhóm nghề hợp với mình.", href: "/cong-cu/trac-nghiem-tinh-cach", cta: "Làm trắc nghiệm" },
  { step: "02", title: "Chọn ngành, chọn trường", description: "Tìm ngành hợp với em, so sánh trường, điểm chuẩn và chi phí trên Bản đồ 360°.", href: "/dinh-huong/ban-do-360", cta: "Mở Bản đồ 360°" },
  { step: "03", title: "Thực tập đúng chuyên ngành", description: "Ứng tuyển thực tập tại doanh nghiệp, theo dõi trạng thái hồ sơ trên một trang.", href: "/thuc-tap", cta: "Tìm thực tập" },
  { step: "04", title: "Việc làm đầu tiên", description: "Tìm việc cho người mới tốt nghiệp, chuẩn bị CV và phỏng vấn với cẩm nang.", href: "/viec-lam?cap-bac=fresher", cta: "Việc cho fresher" },
  { step: "05", title: "Phát triển sự nghiệp", description: "Tra cứu lương, theo dõi doanh nghiệp và đón cơ hội tốt hơn khi bạn sẵn sàng.", href: "/luong", cta: "Tra cứu lương" },
];

/** Free tools shown on the homepage. Paths match `src/data/tools` and the router. */
export const HOME_TOOLS: Array<{ id: string; title: string; description: string; href: string; badge: string }> = [
  { id: "gross-net", title: "Tính lương Gross – Net", description: "Quy đổi hai chiều theo biểu thuế và mức đóng bảo hiểm hiện hành.", href: "/cong-cu/tinh-luong-gross-net", badge: "Lương" },
  { id: "salary", title: "Tra cứu lương", description: "Mức lương theo vị trí, cấp bậc và khu vực.", href: "/luong", badge: "Lương" },
  { id: "bhxh", title: "Tính BHXH một lần", description: "Ước tính số tiền nhận BHXH một lần theo quy định mới.", href: "/cong-cu/tinh-bhxh-mot-lan", badge: "Bảo hiểm" },
  { id: "compass", title: "La bàn hướng nghiệp", description: "Chọn khối ngành để xem vị trí, lộ trình và kỹ năng cần có.", href: "/cong-cu/la-ban-huong-nghiep", badge: "Hướng nghiệp" },
  { id: "mbti", title: "Trắc nghiệm MBTI", description: "32 câu, khoảng 8 phút, có kết quả và gợi ý nghề ngay.", href: "/cong-cu/trac-nghiem/mbti", badge: "Trắc nghiệm" },
  { id: "holland", title: "Trắc nghiệm Holland", description: "Tìm nhóm sở thích nghề nghiệp RIASEC của bạn.", href: "/cong-cu/trac-nghiem/holland", badge: "Trắc nghiệm" },
];

/** Provinces featured as shortcuts, by name as stored in the recruitment catalogue. */
export const HOME_FEATURED_PROVINCES = ["Hà Nội", "TP.HCM", "Đà Nẵng", "Hải Phòng", "Cần Thơ", "Bình Dương", "Đồng Nai", "Bắc Ninh", "Quảng Ninh", "Khánh Hòa", "Huế", "Nghệ An"];

/* ------------------------------------------------------------------ */
/* Hero slider: the first slide carries the copy saved in Website       */
/* Management, the rest rotate through what each group can do here.    */
/* ------------------------------------------------------------------ */

export type HomeHeroSlide = {
  id: string;
  badge: string;
  title: string;
  accent: string;
  subtitle: string;
  /** Tailwind gradient stops for the accent line. */
  accentClass: string;
  primary: { label: string; href: string };
  secondary?: { label: string; href: string };
  /** Background picture. Defaults to the artwork in `public/hero/`; Website Management can replace it. */
  image: string;
};

const heroArt = (id: string) => `${import.meta.env?.BASE_URL ?? "/"}hero/${id}.webp`;

/** Same rule as the API: empty, a site path, an https URL, or an uploaded JPG/PNG/WebP. */
export function isHeroImageSource(value: string): boolean {
  if (/^\/(?!\/)[^\s"'<>]*$/.test(value)) return true;
  if (/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(value)) return true;
  return /^https:\/\/[^\s"'<>]+$/.test(value);
}

/** Slides after the first. Every link points to a page that exists today. */
export const HOME_HERO_SLIDES: HomeHeroSlide[] = [
  {
    id: "internship",
    image: heroArt("internship"),
    badge: "Dành cho sinh viên",
    title: "Thực tập đúng ngành.",
    accent: "Việc đầu tiên vững vàng.",
    subtitle: "Ứng tuyển thực tập tại doanh nghiệp, theo dõi hồ sơ trên một trang, chuẩn bị CV và phỏng vấn với cẩm nang miễn phí.",
    accentClass: "from-sky-400 via-cyan-300 to-emerald-300",
    primary: { label: "Tìm việc thực tập", href: "/thuc-tap" },
    secondary: { label: "Việc cho người mới", href: "/viec-lam?cap-bac=fresher" },
  },
  {
    id: "admissions",
    image: heroArt("admissions"),
    badge: "Tuyển sinh đại học",
    title: "Chọn ngành, chọn trường.",
    accent: "Thấy trước cơ hội việc làm.",
    subtitle: "Tra điểm chuẩn nhiều năm, so sánh trường và xem ngành bạn chọn đang được doanh nghiệp tuyển dụng ra sao.",
    accentClass: "from-amber-300 via-orange-300 to-rose-300",
    primary: { label: "Tra cứu điểm chuẩn", href: "/diem-chuan" },
    secondary: { label: "So sánh trường", href: "/so-sanh/truong-hoc" },
  },
  {
    id: "tools",
    image: heroArt("tools"),
    badge: "Công cụ miễn phí",
    title: "Hiểu mình hơn.",
    accent: "Biết giá trị của mình.",
    subtitle: "Trắc nghiệm MBTI, Holland để tìm nhóm nghề hợp với bạn. Tính lương Gross\u00a0–\u00a0Net và BHXH một lần theo quy định mới.",
    accentClass: "from-violet-300 via-fuchsia-300 to-pink-300",
    primary: { label: "Làm trắc nghiệm", href: "/cong-cu/trac-nghiem-tinh-cach" },
    secondary: { label: "Tính lương Gross – Net", href: "/cong-cu/tinh-luong-gross-net" },
  },
  {
    id: "employer",
    image: heroArt("employer"),
    badge: "Dành cho nhà tuyển dụng",
    title: "Đăng tin miễn phí.",
    accent: "Gặp đúng người sớm hơn.",
    subtitle: "Đăng tin, quản lý hồ sơ theo từng vòng tuyển và tiếp cận sinh viên từ các trường đối tác.",
    accentClass: "from-[#ff8aa2] via-[#ff6a5e] to-[#ffa93e]",
    primary: { label: "Đăng tin tuyển dụng", href: "/dang-tin" },
    secondary: { label: "Giải pháp cho nhà tuyển dụng", href: "/nha-tuyen-dung" },
  },
];

/** The full slide list: the saved hero copy first, then the rotating slides. */
export function getHomeHeroSlides(
  hero: Pick<WebsiteDocumentHome, "title" | "accent" | "subtitle">,
  images: readonly string[] = [],
): HomeHeroSlide[] {
  const slides: HomeHeroSlide[] = [
    {
      id: "main",
      image: heroArt("main"),
      badge: "Nền tảng hướng nghiệp toàn diện tại Việt Nam",
      title: hero.title,
      accent: hero.accent,
      subtitle: hero.subtitle,
      accentClass: "from-[#e0264f] via-[#ff6a5e] to-[#ffa93e]",
        primary: { label: "Xem việc làm mới", href: "/viec-lam" },
      secondary: { label: "Tạo hồ sơ miễn phí", href: "/sign-up" },
    },
    ...HOME_HERO_SLIDES,
  ];
  return slides.map((slide, index) => {
    const custom = images[index]?.trim();
    return custom && isHeroImageSource(custom) ? { ...slide, image: custom } : slide;
  });
}

/** Names shown next to each image field in Website Management, in slide order. */
export const HOME_HERO_SLIDE_NAMES = ["Slide 1: tiêu đề chính", "Slide 2: sinh viên, thực tập", "Slide 3: tuyển sinh", "Slide 4: công cụ miễn phí", "Slide 5: nhà tuyển dụng"];

/** Seconds each slide stays before the next one; long enough to read two lines. */
export const HOME_HERO_SLIDE_MS = 6500;
