import { useState, type ReactNode } from "react";
import { useLocation } from "wouter";
import { useClerk } from "@clerk/react";
import {
  Activity, BadgeCheck, BarChart3, BookOpen, ListChecks, BriefcaseBusiness, Building2, CalendarDays, Database, FileText, GraduationCap, Handshake,
  Globe, Inbox, MessageCircleQuestion, UserCheck, LayoutDashboard, Newspaper, PlusCircle, Settings2, Share2, TrendingUp, Users, Layers,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { DemoNotice } from "@/recruitment/shared";
import { useEducationVerifications, useSession } from "@/recruitment/api";
import { useSchoolInquiries } from "@/recruitment/admissions";
import { useSchoolPlacements, useSchoolRegistrations } from "@/recruitment/internships";
import {
  isSchoolAdminFeatureVisible,
  isSchoolAdminNavItemActive,
  SCHOOL_ADMIN_FEATURE_ROUTES,
  SCHOOL_ADMIN_ROUTES as R,
} from "@/components/layout/school-admin-navigation";
import SchoolAccessRequest from "@/components/school-admin/SchoolAccessRequest";
import PortalShell, { type PortalNavGroup } from "./PortalShell";

const SCHOOL_ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Quản trị nền tảng",
  SYSTEM_ADMIN: "Quản trị hệ thống",
  SCHOOL_ADMIN: "Quản trị trường",
  ADMISSION_OFFICER: "Cán bộ tuyển sinh",
  ACADEMIC_OFFICER: "Cán bộ đào tạo",
  FINANCE_OFFICER: "Cán bộ tài chính",
  VIEWER: "Người xem",
};

/**
 * A school works on three fronts at once: bringing students in (tuyển sinh), teaching them (đào tạo),
 * and getting them into work (việc làm & doanh nghiệp). The menu mirrors those offices so each officer
 * finds their own corner. See docs/thiet-ke-portal-theo-vai-tro.md §5.
 */
export function schoolNav(opts: { pendingVerifications: number; internshipQueue?: number; newInquiries?: number; features?: Parameters<typeof isSchoolAdminFeatureVisible>[1] }): PortalNavGroup[] {
  const gated = (feature: "companyTourVisible" | "socialMarketingVisible") => !isSchoolAdminFeatureVisible(feature, opts.features);
  return [
    { label: "Tổng quan", items: [
      { href: R.dashboard, label: "Bảng điều khiển", icon: LayoutDashboard, exact: true },
      { href: R.analytics, label: "Thống kê", icon: BarChart3, keywords: "phân tích thực tập việc làm tuyển sinh tỷ lệ phễu sự kiện" },
      { href: R.reports, label: "Báo cáo & kết quả", icon: Activity, exact: true },
    ]},
    { label: "Tuyển sinh", items: [
      { href: R.admissions, label: "Đợt & hồ sơ tuyển sinh", icon: GraduationCap, exact: true },
      { href: R.admissionScores, label: "Điểm chuẩn & điểm sàn", icon: TrendingUp, exact: true },
      { href: R.admissionNews, label: "Tin tuyển sinh", icon: Newspaper, exact: true },
      { href: R.admissionInquiries, label: "Tư vấn tuyển sinh", icon: MessageCircleQuestion, exact: true, badge: opts.newInquiries || undefined, keywords: "hỏi đáp thí sinh phụ huynh câu hỏi" },
    ]},
    { label: "Đào tạo", items: [
      { href: R.educationUnits, label: "Khoa / Viện", icon: Building2, exact: true },
      { href: R.educationPrograms, label: "Ngành & chương trình", icon: BookOpen, exact: true },
      { href: R.educationCohorts, label: "Khóa", icon: CalendarDays, exact: true },
      { href: R.educationClasses, label: "Lớp", icon: Layers, exact: true },
      { href: R.educationStudents, label: "Sinh viên đào tạo", icon: Users, exact: true },
      { href: R.studentAccounts, label: "Kích hoạt tài khoản SV", icon: UserCheck, exact: true, keywords: "mời đăng ký tài khoản sinh viên email trường" },
    ]},
    { label: "Thực tập", items: [
      { href: R.internshipTerms, label: "Đợt thực tập", icon: CalendarDays, exact: true, keywords: "học kỳ thực tập tốt nghiệp mở đăng ký" },
      { href: R.internshipQueue, label: "Hàng chờ duyệt", icon: ListChecks, exact: true, badge: opts.internshipQueue || undefined, keywords: "duyệt nơi thực tập điều kiện" },
      { href: R.internshipAllocation, label: "Phân bổ theo chỉ tiêu", icon: Handshake, exact: true, keywords: "ghép sinh viên doanh nghiệp đối tác chỉ tiêu" },
      { href: R.internships, label: "Sinh viên thực tập", icon: FileText, exact: true, keywords: "đang thực tập thỏa thuận doanh nghiệp xác nhận" },
      { href: R.internshipGrades, label: "Theo dõi và chấm điểm", icon: BadgeCheck, exact: true, keywords: "nhật ký đánh giá điểm công bố báo cáo" },
    ]},
    { label: "Việc làm & doanh nghiệp", items: [
      { href: R.careerOutcomes, label: "Kết quả việc làm", icon: TrendingUp, exact: true, keywords: "tỷ lệ có việc outcome" },
      { href: R.educationVerification, label: "Xác thực học vấn", icon: BadgeCheck, exact: true, badge: opts.pendingVerifications || undefined, keywords: "xác nhận sinh viên verify" },
      { href: R.students, label: "Sinh viên của trường", icon: Users, exact: true },
      { href: R.jobs, label: "Tin tuyển dụng của trường", icon: BriefcaseBusiness, exact: true },
      { href: R.events, label: "Sự kiện của trường", icon: CalendarDays, keywords: "ngày hội việc làm hội thảo tư vấn tuyển sinh workshop" },
      { href: R.jobApplications, label: "Hồ sơ ứng tuyển", icon: Inbox, exact: true },
      { href: R.companies, label: "Doanh nghiệp đối tác", icon: Handshake, exact: true },
      { href: SCHOOL_ADMIN_FEATURE_ROUTES.incomingTours.path, label: "Đón doanh nghiệp tham quan", icon: CalendarDays, exact: true, hidden: gated("companyTourVisible") },
    ]},
    { label: "Hồ sơ trường", items: [
      { href: R.settings, label: "Thông tin & cài đặt", icon: Settings2, exact: true, keywords: "hồ sơ trường logo giới thiệu" },
      { href: R.dataConnections, label: "Kết nối dữ liệu", icon: Database, exact: true },
      { href: SCHOOL_ADMIN_FEATURE_ROUTES.socialConnections.path, label: "Kết nối mạng xã hội", icon: Share2, exact: true, hidden: gated("socialMarketingVisible") },
    ]},
  ];
}

export default function SchoolAdminLayout({ children }: { children: ReactNode }) {
  const { data: siteFeatures } = useSiteFeatures();
  const [, navigate] = useLocation();
  const { user, logout } = useAuth();
  const { signOut } = useClerk();
  const schoolAccess = useSchoolAdminSchool();
  const schoolName = schoolAccess.school?.name ?? user?.tenantName ?? "Trường học";
  const pending = useEducationVerifications(schoolAccess.schoolId, { status: "unverified" });
  const placements = useSchoolPlacements(schoolAccess.schoolId, { view: "queue" });
  const registrations = useSchoolRegistrations(schoolAccess.schoolId, { status: "submitted" });
  const inquiries = useSchoolInquiries(schoolAccess.schoolId || null, {});
  const { me } = useSession();
  const unread = me?.unreadNotifications ?? 0;
  const [logoutError, setLogoutError] = useState("");

  const handleLogout = async () => {
    setLogoutError("");
    try {
      if (schoolAccess.isSignedIn) await signOut();
      logout();
      navigate("/login");
    } catch {
      setLogoutError("Không thể đăng xuất tài khoản trường. Vui lòng thử lại.");
    }
  };
  const roleSummary = !schoolAccess.isSignedIn
    ? "Bản xem thử"
    : schoolAccess.isPending
      ? "Đang xác minh quyền..."
      : schoolAccess.isError
        ? "Không xác minh được quyền"
        : schoolAccess.roles.length > 0
          ? schoolAccess.roles.map(role => SCHOOL_ROLE_LABELS[role] ?? role).join(" · ")
          : "Chưa có vai trò";

  return (
    <PortalShell
      portal="school"
      groups={schoolNav({ pendingVerifications: pending.data?.counts.unverified ?? 0, internshipQueue: (placements.data?.counts.queue ?? 0) + (registrations.data?.counts.submitted ?? 0), newInquiries: inquiries.data?.counts.new, features: siteFeatures })}
      isActive={isSchoolAdminNavItemActive}
      identity={{
        title: schoolName,
        subtitle: roleSummary,
        initials: schoolName.replace(/^\[[^\]]*\]\s*/, "").replace(/^(Trường|Đại học|Cao đẳng)\s+/i, "").trim().slice(0, 1).toLocaleUpperCase("vi-VN") || "T",
        logo: schoolAccess.school?.logo,
        href: R.settings,
      }}
      primaryAction={{ label: "Đăng tin cho sinh viên", href: "/school-admin/jobs/create", icon: PlusCircle }}
      notifications={schoolAccess.isSignedIn ? { href: R.notifications, unread } : undefined}
      footerLinks={schoolAccess.schoolId ? [{ href: `/truong-hoc/${schoolAccess.schoolId}`, label: "Trang trường công khai", icon: Globe, external: true }] : []}
      user={{ name: user?.fullName ?? "Quản trị viên", detail: roleSummary }}
      onSignOut={() => { void handleLogout(); }}
      signOutError={logoutError}
    >
      <div data-testid="school-admin-main">
        {/* Without a school every screen below could only report "no access". */}
        {schoolAccess.isSignedIn && schoolAccess.isError ? <SchoolAccessRequest fallback={children} onRefresh={() => { void schoolAccess.refetch(); }} /> : <><DemoNotice />{children}</>}
      </div>
    </PortalShell>
  );
}
