import { ReactNode, useState } from "react";
import { DemoNotice } from "@/recruitment/shared";
import { Link, useLocation } from "wouter";
import { useClerk } from "@clerk/react";
import { useSession } from "@/recruitment/api";
import { RequireSignIn, Spinner } from "@/recruitment/shared";
import { CompanyOnboarding, CompanyProvider, PendingBanner, ROLE_LABEL } from "@/recruitment/employer/company";
import { Badge } from "@/components/ui/badge";
import { useSiteFeatures } from "@/hooks/use-site-features";
import {
  LayoutDashboard, Briefcase, Users, FileText, GraduationCap,
  Settings, LogOut, Bell, Menu, X,
  CreditCard, UserCheck, Target, Camera, Share2,
} from "lucide-react";

const NAV_GROUPS = [
  { label: "Tổng quan", items: [
    { href: "/employer", label: "Tổng quan & hiệu quả", icon: LayoutDashboard, exact: true },
  ]},
  { label: "Tuyển dụng", items: [
    { href: "/employer/jobs", label: "Tin tuyển dụng", icon: Briefcase },
    { href: "/employer/applications", label: "Đơn ứng tuyển", icon: FileText },
    { href: "/employer/internships", label: "Tin thực tập", icon: GraduationCap },
    { href: "/employer/candidates", label: "Tìm ứng viên", icon: Users },
  ]},
  { label: "Social Marketing", items: [
    { href: "/employer/social-connections", label: "Kết nối mạng xã hội", icon: Share2 },
  ]},
  { label: "Campus Engagement", items: [
    { href: "/employer/campus-tours", label: "Company Tours", icon: Camera, badge: "Demo" },
  ]},
  { label: "Quản trị", items: [
    { href: "/employer/team", label: "Nhóm tuyển dụng", icon: UserCheck },
    { href: "/employer/billing", label: "Gói dịch vụ & Billing", icon: CreditCard, badge: "Demo" },
    { href: "/employer/settings", label: "Hồ sơ doanh nghiệp", icon: Settings },
  ]},
];

export default function EmployerAdminLayout({ children }: { children: ReactNode }) {
  const { data: siteFeatures } = useSiteFeatures();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { me, isSignedIn } = useSession();
  const { signOut } = useClerk();
  const handleLogout = () => { void signOut({ redirectUrl: "/" }); };
  const [selected, setSelected] = useState<number>(() => Number(localStorage.getItem("cc_company")) || 0);
  const company = me?.companies.find((c) => c.companyId === selected) ?? me?.companies[0] ?? null;
  const user = { tenantName: company?.name, role: company ? ROLE_LABEL[company.role] ?? company.role : undefined, fullName: me?.user.fullName, email: me?.user.email };
  const unread = me?.unreadNotifications ?? 0;

  const isActive = (href: string, exact?: boolean) =>
    exact ? location === href : location === href || location.startsWith(href + "/");

  const initials = user.tenantName?.split(" ").slice(-2).map((w) => w[0]).join("") ?? "E";

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className={`${mobileOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 fixed md:static inset-y-0 left-0 z-50 w-60 bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-300`}>
        {/* Logo */}
        <div className="h-14 flex items-center gap-2.5 px-4 border-b border-slate-800 shrink-0">
          <div className="w-7 h-7 bg-blue-600 rounded-lg flex items-center justify-center">
            <Briefcase className="w-3.5 h-3.5 text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-none">Employer</p>
            <p className="text-slate-500 text-xs">CareerConnect.vn</p>
          </div>
        </div>

        {/* Company switcher */}
        <div className="px-3 py-2.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5 bg-slate-800/60 rounded-xl px-3 py-2.5 cursor-pointer hover:bg-slate-800 transition-colors">
            <div className="w-8 h-8 rounded-xl bg-blue-600 flex items-center justify-center text-white font-bold text-xs shrink-0">{initials}</div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-bold truncate">{user.tenantName ?? "Chưa có doanh nghiệp"}</p>
              <p className="text-slate-400 text-xs">{user.role}</p>
            </div>
          </div>
          {(me?.companies.length ?? 0) > 1 && (
            <label className="mt-2 block">
              <span className="sr-only">Chuyển doanh nghiệp</span>
              <select className="w-full rounded-lg border border-slate-700 bg-slate-800 px-2 py-1.5 text-xs text-slate-200" value={company?.companyId ?? ""}
                onChange={(e) => { localStorage.setItem("cc_company", e.target.value); setSelected(Number(e.target.value)); }}>
                {me!.companies.map((c) => <option key={c.companyId} value={c.companyId}>{c.name}</option>)}
              </select>
            </label>
          )}
        </div>

        {/* Nav */}
        <nav className="flex-1 p-2 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-4">
              <p className="text-slate-600 text-xs font-semibold uppercase tracking-wider px-2 mb-1">
                {group.label}
              </p>
              {group.items
                .filter(item => item.href !== "/employer/campus-tours" || siteFeatures?.companyTourVisible === true)
                .filter(item => item.href !== "/employer/social-connections" || siteFeatures?.socialMarketingVisible === true)
                .map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href, "exact" in item ? item.exact : undefined);
                return (
                  <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all mb-0.5 ${
                      active ? "bg-blue-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"
                    }`}>
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1">{item.label}</span>
                    {"badge" in item && item.badge && (
                      <Badge className={`text-xs px-1.5 h-4 ${active ? "bg-blue-400/50 text-white border-0" : "bg-slate-700 text-slate-300 border-0"}`}>
                        {item.badge}
                      </Badge>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-2 border-t border-slate-800 space-y-0.5">
          {company && <Link href={`/doanh-nghiep/${company.companyId}`} className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-400 hover:bg-slate-800 hover:text-white transition-all">
            <Target className="w-4 h-4" />Xem trang công ty
          </Link>}
          <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-400 hover:bg-red-900/40 hover:text-red-400 transition-all">
            <LogOut className="w-4 h-4" />Đăng xuất
          </button>
        </div>
      </aside>

      {mobileOpen && <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={() => setMobileOpen(false)} />}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b flex items-center px-4 sticky top-0 z-30">
          <button className="md:hidden p-1.5 rounded-lg hover:bg-slate-100 mr-3" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="text-xs font-medium px-2.5 py-1 bg-blue-100 text-blue-700 rounded-full">
            {user.tenantName ?? "Nhà tuyển dụng"}
          </span>
          <span className="mx-2 text-slate-300">—</span>
          <span className="text-xs text-slate-500">{user.role}</span>
          <div className="ml-auto flex items-center gap-3">
            <Link href="/employer/notifications" aria-label={`Thông báo${unread ? ` (${unread} chưa đọc)` : ""}`} className="relative p-1.5 rounded-lg hover:bg-slate-100">
              <Bell className="w-5 h-5 text-slate-500" />
              {unread > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-blue-600 rounded-full" />}
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-sm">
                {user.fullName?.[0] ?? "A"}
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-slate-800 leading-none">{user.fullName}</p>
                <p className="text-xs text-slate-400 mt-0.5">{user.email}</p>
              </div>
            </div>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 overflow-auto">
          <RequireSignIn>
            {!me ? (isSignedIn ? <Spinner /> : null) : !company ? <CompanyOnboarding /> : (
              <CompanyProvider value={company}>
                {company.status !== "active" && <PendingBanner />}
                <DemoNotice />
                {children}
              </CompanyProvider>
            )}
          </RequireSignIn>
        </main>
      </div>
    </div>
  );
}
