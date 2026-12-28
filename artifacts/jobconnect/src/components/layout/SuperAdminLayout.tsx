import { ReactNode } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { DemoNotice } from "@/recruitment/shared";
import { useAdminOverview } from "@/recruitment/api";
import {
  BadgeCheck, LayoutDashboard, Users, School, Building2, FileText, CreditCard, Shield, ClipboardList, Settings, BarChart3,
  Camera, Zap, Image, Mail, ListTree, Sliders, PanelLeft, Database, DownloadCloud, Share2, Compass, GraduationCap, Map,
  ShieldCheck, Globe, Megaphone, Briefcase, CalendarDays, Activity,
} from "lucide-react";
import PortalShell, { type PortalNavGroup, type PortalShellProps } from "./PortalShell";

/**
 * Platform admin menu, grouped by the operator's daily loop:
 * watch health → clear queues → manage partners → maintain catalogues and content → run the system.
 * See docs/thiet-ke-portal-theo-vai-tro.md §6.
 */
export function adminNav(opts: { queue: number; scores?: number; events?: number; companyTour: boolean; social: boolean }): PortalNavGroup[] {
  return [
    { label: "Điều hành", items: [
      { href: "/super-admin", label: "Trung tâm điều hành", icon: LayoutDashboard, exact: true, keywords: "dashboard tổng quan" },
      { href: "/super-admin/analytics", label: "Thống kê hệ thống", icon: BarChart3, keywords: "phân tích phễu tỷ lệ doanh thu báo cáo" },
      { href: "/super-admin/matching", label: "Hiệu quả gợi ý", icon: BarChart3, keywords: "ghép đẩy tin matching" },
    ]},
    { label: "Kiểm duyệt", items: [
      { href: "/super-admin/recruitment-moderation", label: "Duyệt tin, đánh giá, lương", icon: ShieldCheck, badge: opts.queue || undefined, keywords: "hàng chờ moderation" },
      { href: "/super-admin/admission-scores", label: "Duyệt điểm tuyển sinh", icon: BadgeCheck, badge: opts.scores || undefined, keywords: "điểm chuẩn điểm sàn trường" },
    ]},
    { label: "Tin đăng & sự kiện", items: [
      { href: "/super-admin/content", label: "Tin đăng", icon: Briefcase, keywords: "quản lý tin tuyển dụng thực tập doanh nghiệp trường kiểm duyệt nội dung gỡ tin" },
      { href: "/super-admin/events", label: "Sự kiện", icon: CalendarDays, badge: opts.events || undefined, keywords: "ngày hội việc làm hội thảo doanh nghiệp trường" },
      { href: "/super-admin/activity", label: "Hoạt động theo đơn vị", icon: Activity, keywords: "doanh nghiệp trường học đã đăng tin" },
    ]},
    { label: "Đối tác & người dùng", items: [
      { href: "/super-admin/companies", label: "Doanh nghiệp", icon: Building2, keywords: "xác minh mst" },
      { href: "/super-admin/schools", label: "Trường học", icon: School },
      { href: "/super-admin/users", label: "Người dùng", icon: Users },
    ]},
    { label: "Dữ liệu tuyển dụng", items: [
      { href: "/super-admin/recruitment-categories", label: "Ngành nghề & kỹ năng", icon: ListTree },
      { href: "/super-admin/provinces", label: "Tỉnh thành", icon: Database },
      { href: "/super-admin/recruitment-settings", label: "Cấu hình tuyển dụng", icon: Sliders },
      { href: "/super-admin/job-crawler", label: "Thu thập tin", icon: DownloadCloud, keywords: "crawler" },
    ]},
    { label: "Tuyển sinh & hướng nghiệp", items: [
      { href: "/super-admin/admissions-discovery", label: "Dữ liệu tuyển sinh", icon: GraduationCap },
      { href: "/super-admin/career-discovery", label: "Nội dung hướng nghiệp", icon: Compass },
      { href: "/super-admin/explore-tools", label: "Công cụ khám phá", icon: Map },
      { href: "/super-admin/campus-engagement", label: "Company Tour", icon: Camera, hidden: !opts.companyTour },
      { href: "/super-admin/internship-exchange", label: "Sàn thực tập", icon: Zap, keywords: "đơn sinh viên doanh nghiệp giới thiệu đợt thực tập" },
    ]},
    { label: "Website & truyền thông", items: [
      { href: "/super-admin/facebook", label: "Đăng tin Facebook", icon: Megaphone, keywords: "fanpage group nhóm chia sẻ tỉnh" },
      { href: "/super-admin/website-content", label: "Trang & nội dung", icon: FileText },
      { href: "/super-admin/content-settings", label: "Cài đặt website", icon: PanelLeft, keywords: "menu hero tính năng" },
      { href: "/super-admin/email-templates", label: "Mẫu email", icon: Mail },
      { href: "/super-admin/media", label: "Thư viện ảnh", icon: Image },
      { href: "/super-admin/social-marketing", label: "Social Marketing", icon: Share2, hidden: !opts.social },
    ]},
    { label: "Hệ thống", items: [
      { href: "/super-admin/permissions", label: "Phân quyền", icon: Shield },
      { href: "/super-admin/logs", label: "Nhật ký thao tác", icon: ClipboardList, keywords: "audit log" },
      { href: "/super-admin/payments", label: "Thanh toán", icon: CreditCard },
      { href: "/super-admin/system", label: "Hệ thống", icon: Settings },
    ]},
  ];
}

/** `menu` replaces the platform menu for an area with many screens of its own, such as the reports. */
export default function SuperAdminLayout({ children, designPreview = false, menu }: { children: ReactNode; designPreview?: boolean; menu?: Pick<PortalShellProps, "groups" | "isActive"> }) {
  const { data: siteFeatures } = useSiteFeatures();
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const overview = useAdminOverview(!designPreview);
  const t = overview.data?.totals;
  const queue = t ? t.pending_postings + t.pending_reviews + t.pending_salaries + t.pending_school_access : 0;
  const name = designPreview ? "Thiết kế giao diện" : user?.fullName ?? "Quản trị viên";

  return (
    <PortalShell
      portal="admin"
      isActive={menu?.isActive}
      groups={menu?.groups ?? adminNav({ queue, events: t?.pending_events, scores: t?.pending_scores, companyTour: siteFeatures?.companyTourVisible === true, social: siteFeatures?.socialMarketingVisible === true })}
      identity={{
        title: name,
        subtitle: designPreview ? "Xem và thử tự do" : user?.role?.replace(/_/g, " ") ?? "Quản trị nền tảng",
        initials: designPreview ? "TK" : name.trim().split(/\s+/).slice(-1)[0]?.[0]?.toUpperCase() ?? "A",
      }}
      primaryAction={menu ? undefined : { label: "Xử lý hàng chờ kiểm duyệt", href: "/super-admin/recruitment-moderation", icon: ShieldCheck }}
      footerLinks={[{ href: "/", label: "Xem website", icon: Globe, external: true }]}
      user={designPreview ? undefined : { name, detail: "Quản trị nền tảng" }}
      onSignOut={designPreview ? undefined : () => { logout(); navigate("/login"); }}
    >
      <DemoNotice />{children}
    </PortalShell>
  );
}
