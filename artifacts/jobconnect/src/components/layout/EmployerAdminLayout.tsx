import { ReactNode, useState } from "react";
import { useClerk } from "@clerk/react";
import {
  LayoutDashboard, Briefcase, Users, FileText, GraduationCap, Settings, Bell, CreditCard, UserCheck, Camera, Share2,
  PlusCircle, Building2, KanbanSquare, UserSearch, CalendarDays, BarChart3, LifeBuoy,
} from "lucide-react";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { useOwnerApplications, useSession } from "@/recruitment/api";
import { useCompanyRequests } from "@/recruitment/internship-requests";
import { DemoNotice, RequireSignIn, Spinner } from "@/recruitment/shared";
import { CompanyOnboarding, CompanyProvider, PendingBanner, ROLE_LABEL } from "@/recruitment/employer/company";
import PortalShell, { type PortalNavGroup } from "./PortalShell";

/**
 * Employer menu follows the hiring cycle: publish openings → screen applicants → build the employer brand → run the team.
 * See docs/thiet-ke-portal-theo-vai-tro.md §4.
 */
export function employerNav(opts: { newApplications: number; newInternshipRequests?: number; companyId?: number; companyTour: boolean; social: boolean }): PortalNavGroup[] {
  return [
    { label: "Tổng quan", items: [
      { href: "/employer", label: "Hiệu quả tuyển dụng", icon: LayoutDashboard, exact: true, keywords: "dashboard" },
      { href: "/employer/analytics", label: "Thống kê tuyển dụng", icon: BarChart3, keywords: "phân tích phễu tỷ lệ chuyển đổi chi phí nguồn ứng viên báo cáo" },
    ]},
    { label: "Tin đăng & sự kiện", items: [
      { href: "/employer/jobs", label: "Tin tuyển dụng", icon: Briefcase, keywords: "việc làm đăng tin" },
      { href: "/employer/internships", label: "Tin thực tập", icon: GraduationCap },
      { href: "/employer/events", label: "Sự kiện", icon: CalendarDays, keywords: "ngày hội việc làm hội thảo workshop tọa đàm" },
      { href: "/employer/interns", label: "Thực tập sinh", icon: UserCheck, badge: opts.newInternshipRequests || undefined, keywords: "đề nghị xin thực tập xác nhận tiếp nhận sinh viên thực tập nhà trường" },
    ]},
    { label: "Ứng viên", items: [
      { href: "/employer/applications", label: "Hồ sơ ứng tuyển", icon: KanbanSquare, badge: opts.newApplications || undefined, keywords: "pipeline ats kanban đơn" },
      { href: "/employer/internship-students", label: "Tìm sinh viên thực tập", icon: UserSearch, keywords: "đơn xin thực tập cv sinh viên thực tập tốt nghiệp mời" },
      { href: "/employer/candidates", label: "Tìm ứng viên", icon: Users, keywords: "talent pool kho hồ sơ" },
    ]},
    { label: "Thương hiệu tuyển dụng", items: [
      { href: "/employer/settings", label: "Hồ sơ doanh nghiệp", icon: Settings, keywords: "logo mô tả xác minh mst" },
      ...(opts.companyId ? [{ href: `/doanh-nghiep/${opts.companyId}`, label: "Trang công ty công khai", icon: Building2, external: true }] : []),
      { href: "/employer/social-connections", label: "Kết nối mạng xã hội", icon: Share2, hidden: !opts.social },
      { href: "/employer/campus-tours", label: "Company Tour", icon: Camera, hidden: !opts.companyTour },
    ]},
    { label: "Quản trị", items: [
      { href: "/employer/team", label: "Nhóm tuyển dụng", icon: UserCheck, keywords: "thành viên phân quyền" },
      { href: "/employer/billing", label: "Gói dịch vụ", icon: CreditCard },
      { href: "/employer/support", label: "Hỗ trợ", icon: LifeBuoy, keywords: "yêu cầu trợ giúp liên hệ C-Co báo lỗi" },
    ]},
  ];
}

export default function EmployerAdminLayout({ children }: { children: ReactNode }) {
  const { data: siteFeatures } = useSiteFeatures();
  const { me, isSignedIn } = useSession();
  const { signOut } = useClerk();
  const [selected, setSelected] = useState<number>(() => Number(localStorage.getItem("cc_company")) || 0);
  const company = me?.companies.find((c) => c.companyId === selected) ?? me?.companies[0] ?? null;
  const fresh = useOwnerApplications({ type: "company", id: company?.companyId ?? 0 }, { stage: "new", pageSize: 1 });
  const requests = useCompanyRequests(company?.companyId ?? 0, "open");
  const newApplications = fresh.data?.stageCounts.new ?? 0;
  const unread = me?.unreadNotifications ?? 0;
  const role = company ? ROLE_LABEL[company.role] ?? company.role : undefined;
  const companyInitials = company?.name.split(/\s+/).filter(Boolean).slice(-2).map((w) => w[0]).join("").toUpperCase() ?? "NT";

  return (
    <PortalShell
      portal="employer"
      groups={employerNav({ newApplications, newInternshipRequests: requests.data?.counts.unseen, companyId: company?.companyId, companyTour: siteFeatures?.companyTourVisible === true, social: siteFeatures?.socialMarketingVisible === true })}
      identity={{
        title: company?.name ?? "Chưa có doanh nghiệp",
        subtitle: company ? `${role} · ${company.status === "active" ? "Đã xác minh" : "Chờ xác minh"}` : "Tạo hồ sơ doanh nghiệp để bắt đầu",
        initials: companyInitials,
        logo: company?.logo,
        href: company ? "/employer/settings" : undefined,
        extra: (me?.companies.length ?? 0) > 1 ? (
          <label className="block">
            <span className="sr-only">Chuyển doanh nghiệp</span>
            <select className="w-full rounded-lg border border-white/10 bg-white/[.06] px-2 py-1.5 text-xs text-slate-200" value={company?.companyId ?? ""}
              onChange={(e) => { localStorage.setItem("cc_company", e.target.value); setSelected(Number(e.target.value)); }}>
              {me!.companies.map((c) => <option key={c.companyId} value={c.companyId} className="text-slate-900">{c.name}</option>)}
            </select>
          </label>
        ) : undefined,
      }}
      primaryAction={company ? { label: "Đăng tin tuyển dụng", href: "/employer/jobs/create", icon: PlusCircle } : undefined}
      mobileTabs={company ? [
        { href: "/employer", label: "Tổng quan", icon: LayoutDashboard, exact: true },
        { href: "/employer/jobs", label: "Tin đăng", icon: Briefcase },
        { href: "/employer/jobs/create", label: "Đăng tin", icon: PlusCircle },
        { href: "/employer/applications", label: "Hồ sơ", icon: FileText, badge: newApplications },
        { href: "/employer/notifications", label: "Thông báo", icon: Bell, badge: unread },
      ] : undefined}
      notifications={{ href: "/employer/notifications", unread }}
      footerLinks={[{ href: "/employer/notifications", label: "Thông báo", icon: Bell, badge: unread || undefined }]}
      user={me ? { name: me.user.fullName, detail: role ?? me.user.email } : undefined}
      onSignOut={me ? () => void signOut({ redirectUrl: "/" }) : undefined}
    >
      <RequireSignIn>
        {!me ? (isSignedIn ? <Spinner /> : null) : !company ? <CompanyOnboarding /> : (
          <CompanyProvider value={company}>
            {company.status !== "active" && <PendingBanner />}
            <DemoNotice />
            {children}
          </CompanyProvider>
        )}
      </RequireSignIn>
    </PortalShell>
  );
}
