import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { DemoNotice } from "@/recruitment/shared";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { useClerk } from "@clerk/react";
import {
  Activity,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  Database,
  FileText,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Menu,
  Newspaper,
  Settings2,
  Share2,
  Users,
  X,
} from "lucide-react";
import {
  isSchoolAdminFeatureVisible,
  isSchoolAdminNavItemActive,
  nextSchoolAdminMenuOpen,
  SCHOOL_ADMIN_FEATURE_ROUTES,
  SCHOOL_ADMIN_ROUTES,
} from "@/components/layout/school-admin-navigation";

const NAV_GROUPS = [
  {
    label: "Không gian làm việc",
    items: [
      { label: "Hồ sơ trường", icon: Building2, status: "Chưa triển khai", disabled: true },
      { href: SCHOOL_ADMIN_ROUTES.dashboard, label: "Tổng quan", icon: LayoutDashboard, exact: true, status: "Đã triển khai" },
      { href: SCHOOL_ADMIN_ROUTES.educationUnits, label: "Đào tạo", icon: BookOpen, exact: true, status: "Một phần" },
      { href: SCHOOL_ADMIN_ROUTES.admissions, label: "Tuyển sinh", icon: GraduationCap, exact: true, status: "Một phần" },
      { href: SCHOOL_ADMIN_ROUTES.companies, label: "Nghề nghiệp & Hợp tác", icon: BriefcaseBusiness, exact: true, status: "Một phần" },
      { href: SCHOOL_ADMIN_ROUTES.admissionNews, label: "Nội dung tuyển sinh", icon: FileText, exact: true, status: "Một phần" },
      { href: SCHOOL_ADMIN_ROUTES.reports, label: "Báo cáo & Kết quả", icon: Activity, exact: true, status: "Một phần" },
      { href: SCHOOL_ADMIN_ROUTES.settings, label: "Cài đặt", icon: Settings2, exact: true, status: "Một phần" },
    ],
  },
  {
    label: "Danh mục quản lý",
    items: [
      { href: SCHOOL_ADMIN_ROUTES.students, label: "Sinh viên", icon: Users, exact: true },
      { href: SCHOOL_ADMIN_ROUTES.internships, label: "Thực tập", icon: GraduationCap, exact: true },
      { href: SCHOOL_ADMIN_ROUTES.admissionNews, label: "Tin tuyển sinh", icon: Newspaper, exact: true },
      { href: SCHOOL_ADMIN_ROUTES.admissionScores, label: "Điểm tuyển sinh", icon: Activity, exact: true },
      { href: SCHOOL_ADMIN_ROUTES.jobs, label: "Tin tuyển dụng", icon: BriefcaseBusiness, exact: true },
      { href: SCHOOL_ADMIN_ROUTES.educationUnits, label: "Khoa / Viện", icon: Building2, exact: true },
      { href: SCHOOL_ADMIN_ROUTES.educationPrograms, label: "Chương trình & đợt tuyển sinh", icon: BookOpen, exact: true },
      { href: SCHOOL_ADMIN_ROUTES.educationCohorts, label: "Khóa tuyển sinh", icon: CalendarDays, exact: true },
      { href: SCHOOL_ADMIN_ROUTES.educationClasses, label: "Lớp", icon: Users, exact: true },
      { href: SCHOOL_ADMIN_ROUTES.educationStudents, label: "Sinh viên đào tạo", icon: GraduationCap, exact: true },
      { href: SCHOOL_ADMIN_ROUTES.dataConnections, label: "Kết nối dữ liệu", icon: Database, exact: true },
      { href: SCHOOL_ADMIN_FEATURE_ROUTES.socialConnections.path, label: "Kết nối mạng xã hội", icon: Share2, exact: true, feature: SCHOOL_ADMIN_FEATURE_ROUTES.socialConnections.feature },
      { href: SCHOOL_ADMIN_FEATURE_ROUTES.incomingTours.path, label: "Tham quan doanh nghiệp", icon: CalendarDays, exact: true, feature: SCHOOL_ADMIN_FEATURE_ROUTES.incomingTours.feature },
    ],
  },
];

const SCHOOL_ROLE_LABELS: Record<string, string> = {
  SUPER_ADMIN: "Quản trị nền tảng",
  SYSTEM_ADMIN: "Quản trị hệ thống",
  SCHOOL_ADMIN: "Quản trị trường",
  ADMISSION_OFFICER: "Cán bộ tuyển sinh",
  ACADEMIC_OFFICER: "Cán bộ đào tạo",
  FINANCE_OFFICER: "Cán bộ tài chính",
  VIEWER: "Người xem",
};

export default function SchoolAdminLayout({ children }: { children: ReactNode }) {
  const { data: siteFeatures } = useSiteFeatures();
  const [location] = useLocation();
  const { user, logout } = useAuth();
  const { signOut } = useClerk();
  const schoolAccess = useSchoolAdminSchool();
  const schoolName = schoolAccess.school?.name ?? user?.tenantName ?? "Trường học";
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isMobileViewport, setIsMobileViewport] = useState(() =>
    typeof window !== "undefined"
    && typeof window.matchMedia === "function"
    && window.matchMedia("(max-width: 767px)").matches,
  );
  const menuToggleRef = useRef<HTMLButtonElement>(null);
  const menuCloseRef = useRef<HTMLButtonElement>(null);
  const wasMobileMenuOpen = useRef(false);
  const [logoutError, setLogoutError] = useState("");
  const [, navigate] = useLocation();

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
  const closeMobileMenu = () => setMobileOpen(open => nextSchoolAdminMenuOpen(open, "close"));
  const handleShellKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape" && mobileOpen) {
      event.preventDefault();
      setMobileOpen(open => nextSchoolAdminMenuOpen(open, "escape"));
    }
  };
  const isActive = (href: string, exact?: boolean) => isSchoolAdminNavItemActive(location, href, exact);
  const initials = user?.fullName?.trim()?.charAt(0)?.toLocaleUpperCase("vi-VN") || "Q";
  const roleSummary = !schoolAccess.isSignedIn
    ? "Bản xem thử"
    : schoolAccess.isPending
      ? "Đang xác minh quyền..."
      : schoolAccess.isError
        ? "Không xác minh được quyền"
        : schoolAccess.roles.length > 0
          ? schoolAccess.roles.map(role => SCHOOL_ROLE_LABELS[role] ?? role).join(" · ")
          : "Chưa có vai trò";

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") return;
    const mediaQuery = window.matchMedia("(max-width: 767px)");
    const syncViewport = () => {
      setIsMobileViewport(mediaQuery.matches);
      if (!mediaQuery.matches) {
        setMobileOpen(open => nextSchoolAdminMenuOpen(open, "close"));
      }
    };
    syncViewport();
    mediaQuery.addEventListener("change", syncViewport);
    return () => mediaQuery.removeEventListener("change", syncViewport);
  }, []);

  useEffect(() => {
    if (!isMobileViewport) return;
    if (mobileOpen) {
      wasMobileMenuOpen.current = true;
      menuCloseRef.current?.focus();
    } else if (wasMobileMenuOpen.current) {
      wasMobileMenuOpen.current = false;
      menuToggleRef.current?.focus();
    }
  }, [isMobileViewport, mobileOpen]);

  return (
    <div className="flex min-h-[100dvh] bg-[#f4f3f7] text-[#30283b]" onKeyDown={handleShellKeyDown}>
      <aside
        id="school-admin-navigation"
        aria-label="Điều hướng quản trị trường"
        aria-hidden={isMobileViewport && !mobileOpen}
        inert={isMobileViewport && !mobileOpen}
        className={`${mobileOpen ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-50 flex w-[276px] flex-col border-r border-[#514260] bg-[#302440] text-white transition-transform duration-300 md:static md:translate-x-0`}
      >
        <div className="flex h-[68px] shrink-0 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d9f47d] text-[#302440]">
            <GraduationCap className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-semibold tracking-tight">CareerConnect<span className="text-[#d9f47d]">.vn</span></p>
            <p className="mt-0.5 text-[10px] uppercase tracking-[.17em] text-[#c3b9cf]">University Portal</p>
          </div>
          <button
            type="button"
            aria-label="Đóng menu"
            data-testid="button-close-school-navigation"
            ref={menuCloseRef}
            onClick={closeMobileMenu}
            className="rounded-lg p-2 text-[#d7d0df] hover:bg-white/10 md:hidden"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mx-3 mt-4 rounded-xl border border-white/10 bg-white/[.06] p-3" data-testid="text-school-context">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e9d7c7] text-sm font-semibold text-[#513c4b]">
              {schoolName.slice(0, 1).toLocaleUpperCase("vi-VN")}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold">{schoolName}</p>
              <p className="mt-1 text-[10px] text-[#c3b9cf]">Không gian quản trị trường</p>
            </div>
          </div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-5" aria-label="University Portal">
          {NAV_GROUPS.map((group) => {
            const visibleItems = group.items.filter((item) => {
              return isSchoolAdminFeatureVisible(
                "feature" in item ? item.feature : undefined,
                siteFeatures,
              );
            });
            return (
              <div key={group.label} className="mb-6">
                <p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.17em] text-[#aa9dbb]">{group.label}</p>
                {visibleItems.map((item) => {
                  const Icon = item.icon;
                  const statusLabel = "status" in item && item.status ? item.status : "Chưa triển khai";
                  if (typeof item.href !== "string") {
                    return (
                      <div
                        key={item.label}
                        aria-disabled="true"
                        title="Chưa có trang quản lý hồ sơ trường"
                        data-testid="status-school-profile-not-implemented"
                        className="mb-1 flex min-h-10 cursor-not-allowed items-center gap-3 rounded-xl px-3 py-2 text-[12px] text-[#a99db7]"
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="min-w-0 flex-1">{item.label}</span>
                        <span className="rounded-full bg-white/10 px-1.5 py-0.5 text-[8px] font-semibold">{statusLabel}</span>
                      </div>
                    );
                  }
                  const active = isActive(item.href, item.exact);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={closeMobileMenu}
                      aria-current={active ? "page" : undefined}
                      data-testid={`link-school-nav-${item.href.split("/").filter(Boolean).join("-")}`}
                      className={`mb-1 flex min-h-10 items-center gap-3 rounded-xl px-3 py-2 text-left text-[12px] transition-colors ${
                        active ? "bg-[#d9f47d] font-semibold text-[#302440]" : "text-[#e2dbea] hover:bg-white/[.08]"
                      }`}
                    >
                      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="min-w-0 flex-1">{item.label}</span>
                      {"status" in item && (
                        <span className={`rounded-full px-1.5 py-0.5 text-[8px] font-semibold ${
                          active ? "bg-[#f1e8cb] text-[#735a2d]" : "bg-white/10 text-[#c9c1d2]"
                        }`}>
                          {item.status}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="mb-3 flex items-center gap-2.5 rounded-xl bg-white/[.06] px-3 py-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#ead8c7] text-[11px] font-semibold text-[#513c4b]">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-medium">{user?.fullName ?? "Quản trị viên"}</p>
              <p className="mt-0.5 truncate text-[10px] text-[#beb3cc]" data-testid="text-school-current-role">{roleSummary}</p>
            </div>
          </div>
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            data-testid="link-school-admin-home"
            className="mb-1 flex items-center gap-2.5 rounded-xl px-3 py-2 text-xs text-[#d1c8dc] transition-colors hover:bg-white/[.08] hover:text-white"
          >
            <Building2 className="h-4 w-4" aria-hidden="true" /> Xem trang chủ
          </Link>
          <button
            type="button"
            onClick={handleLogout}
            data-testid="button-school-admin-sign-out"
            className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs text-[#d1c8dc] transition-colors hover:bg-[#6a3441]/40 hover:text-[#dce8ff]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" /> Đăng xuất
          </button>
          {logoutError && <p className="px-3 pt-2 text-xs text-rose-200" role="alert" data-testid="status-logout-error">{logoutError}</p>}
        </div>
      </aside>

      {mobileOpen && (
        <button
          type="button"
          aria-label="Đóng menu điều hướng"
          data-testid="button-school-navigation-backdrop"
          onClick={closeMobileMenu}
          className="fixed inset-0 z-40 bg-[#21182c]/65 md:hidden"
        />
      )}

      <div className="flex min-h-[100dvh] min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-[60px] shrink-0 items-center border-b border-[#e7e2eb] bg-[#fbfafc]/95 px-4 backdrop-blur md:px-7">
          <button
            type="button"
            aria-label={mobileOpen ? "Đóng menu" : "Mở menu"}
            aria-expanded={mobileOpen}
            aria-controls="school-admin-navigation"
            ref={menuToggleRef}
            data-testid="button-toggle-school-navigation"
            className="mr-3 rounded-lg p-2 text-[#51475c] hover:bg-[#f0edf3] md:hidden"
            onClick={() => setMobileOpen(open => nextSchoolAdminMenuOpen(open, "toggle"))}
          >
            {mobileOpen ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
          </button>
          <div className="hidden items-center gap-2 text-[11px] text-[#81798b] sm:flex">
            <span>CareerConnect.vn</span><span aria-hidden="true">/</span>
            <span className="max-w-[320px] truncate font-medium text-[#443b52]" data-testid="text-current-school">{schoolName}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <span className="rounded-full border border-[#e6dfeb] bg-[#f5f1f8] px-2.5 py-1 text-[10px] font-semibold text-[#695779] sm:hidden">Quản trị trường</span>
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#ead8c7] text-xs font-semibold text-[#513c4b]" aria-label={user?.fullName ?? "Quản trị viên"}>
              {initials}
            </div>
          </div>
        </header>
        <main className="min-w-0 flex-1 p-4 md:p-7" data-testid="school-admin-main"><DemoNotice />{children}</main>
      </div>
    </div>
  );
}
