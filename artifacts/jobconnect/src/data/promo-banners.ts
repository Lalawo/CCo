/**
 * Animated promotional banners. Today they promote CareerConnect's own features; each entry is one
 * self-contained ad, so a paid placement later only needs another entry here. Every href is a real route.
 */
export type PromoBanner = {
  id: string;
  /** Small label in the corner so readers can tell an ad from page content. */
  tag: string;
  /** Text before the rotating words. */
  lead: string;
  /** Words that take turns in the headline, one every 2.2 s. */
  rotating: string[];
  description: string;
  cta: { label: string; href: string };
  /** Three gradient stops for the slowly moving background (crimson, violet and green on a dark base). */
  colors: [string, string, string];
  /** Colour of the rotating words. */
  accent: string;
  /** Short chips that float on the decorative side. */
  chips: string[];
  icon: "megaphone" | "sparkles" | "calculator";
};

export const PROMO_BANNERS: Record<"employer" | "quiz" | "salary", PromoBanner> = {
  employer: {
    id: "employer",
    tag: "Dành cho doanh nghiệp",
    lead: "Đăng tin miễn phí, tìm",
    rotating: ["thực tập sinh", "nhân viên mới", "kỹ sư", "người phù hợp"],
    description: "Tin được duyệt nhanh, quản lý hồ sơ theo từng vòng và tiếp cận sinh viên từ các trường đối tác.",
    cta: { label: "Đăng tin ngay", href: "/dang-tin" },
    colors: ["#bd1e46", "#1a0b1e", "#e4405f"],
    accent: "#ffb3c1",
    chips: ["Miễn phí", "Duyệt nhanh", "Sinh viên trường đối tác"],
    icon: "megaphone",
  },
  quiz: {
    id: "quiz",
    tag: "Miễn phí · 8 phút",
    lead: "Bạn hợp làm",
    rotating: ["Marketing?", "Kỹ sư?", "Giáo viên?", "Nhân sự?", "Thiết kế?"],
    description: "Làm trắc nghiệm MBTI 32 câu, nhận ngay nhóm tính cách và gợi ý nghề phù hợp với bạn.",
    cta: { label: "Làm trắc nghiệm", href: "/cong-cu/trac-nghiem/mbti" },
    colors: ["#7c3aed", "#1a0b2e", "#bd1e46"],
    accent: "#e9d5ff",
    chips: ["MBTI", "Holland", "DISC"],
    icon: "sparkles",
  },
  salary: {
    id: "salary",
    tag: "Công cụ",
    lead: "Lương thực nhận",
    rotating: ["là bao nhiêu?", "sau bảo hiểm?", "sau thuế?"],
    description: "Quy đổi Gross – Net theo biểu thuế và mức đóng bảo hiểm hiện hành trước khi nhận việc.",
    cta: { label: "Tính lương ngay", href: "/cong-cu/tinh-luong-gross-net" },
    colors: ["#059669", "#061a3a", "#10b981"],
    accent: "#a7f3d0",
    chips: ["Gross → Net", "BHXH", "Thuế TNCN"],
    icon: "calculator",
  },
};
