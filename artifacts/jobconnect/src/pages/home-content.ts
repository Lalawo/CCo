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
      { icon: BarChart3, title: "Báo cáo việc làm", description: "Xem các cơ hội việc làm và thực tập trên hệ thống.", href: "/school-admin/reports" },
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
