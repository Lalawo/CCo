import { ReactNode, useEffect, useState } from "react";
import { DemoNotice } from "@/recruitment/shared";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import { Badge } from "@/components/ui/badge";
import { useSiteFeatures } from "@/hooks/use-site-features";
import {
  LayoutDashboard, Users, School, Building2, FileText, CreditCard, Shield,
  ClipboardList, LogOut, Bell, Menu, X, Briefcase, Settings, BarChart3,
  Globe, Camera, Zap, Image, Mail, ListTree, Sliders, PanelLeft, Bot,
  Database, DownloadCloud, Send, Share2, Compass, GraduationCap, Map,
} from "lucide-react";

const NAV_GROUPS = [
  { label: "Tổng quan", items: [
    { href: "/super-admin",           label: "Dashboard",    icon: LayoutDashboard, exact: true },
    { href: "/super-admin/analytics", label: "Phân tích",   icon: BarChart3 },
  ]},
  { label: "Quản lý đối tượng", items: [
    { href: "/super-admin/users",     label: "Người dùng",  icon: Users },
    { href: "/super-admin/schools",   label: "Trường học",  icon: School },
    { href: "/super-admin/companies", label: "Doanh nghiệp",icon: Building2 },
  ]},
  { label: "Campus Engagement", items: [
    { href: "/super-admin/campus-engagement",   label: "Company Tours",       icon: Camera, badge: "2" },
    { href: "/super-admin/internship-exchange", label: "Internship Exchange",  icon: Zap,    badge: "2" },
  ]},
  { label: "Tuyển dụng", items: [
    { href: "/super-admin/recruitment-moderation", label: "Duyệt tin & đánh giá", icon: ClipboardList },
    { href: "/super-admin/recruitment-categories", label: "Danh mục",           icon: ListTree },
    { href: "/super-admin/provinces",              label: "Tỉnh thành",          icon: Database },
    { href: "/super-admin/recruitment-settings",   label: "Cấu hình tuyển dụng",icon: Sliders },
    { href: "/super-admin/job-crawler",             label: "Job Crawler",         icon: DownloadCloud },
  ]},
  { label: "Tuyển sinh", items: [
    { href: "/super-admin/admissions-discovery", label: "Thông tin tuyển sinh", icon: GraduationCap },
  ]},
  { label: "Định hướng nghề nghiệp", items: [
    { href: "/super-admin/career-discovery", label: "Nội dung hướng nghiệp", icon: Compass },
  ]},
  { label: "Khám phá", items: [
    { href: "/super-admin/explore-tools", label: "Công cụ khám phá", icon: Map },
  ]},
  { label: "Social Marketing", items: [
    { href: "/super-admin/social-marketing", label: "Social Marketing Center", icon: Share2, badge: "New" },
  ]},
  { label: "Nội dung", items: [
    { href: "/super-admin/content",          label: "Kiểm duyệt",          icon: FileText, badge: "12" },
    { href: "/super-admin/content-settings", label: "Cài đặt website",     icon: PanelLeft },
    { href: "/super-admin/website-content", label: "Nội dung website", icon: FileText },
    { href: "/super-admin/email-templates",  label: "Mẫu Email",           icon: Mail },
    { href: "/super-admin/media",            label: "Thư viện Media",      icon: Image },
  ]},
  { label: "Vận hành", items: [
    { href: "/super-admin/payments",    label: "Thanh toán", icon: CreditCard },
    { href: "/super-admin/permissions", label: "Phân quyền", icon: Shield },
    { href: "/super-admin/logs",        label: "Audit Logs", icon: ClipboardList },
    { href: "/super-admin/system",      label: "Hệ thống",   icon: Settings },
  ]},
];

export default function SuperAdminLayout({ children, designPreview = false }: { children: ReactNode; designPreview?: boolean }) {
  const { data: siteFeatures } = useSiteFeatures();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, logout } = useAuth();
  const [, navigate] = useLocation();
  const handleLogout = () => { logout(); navigate("/login"); };
  useEffect(() => {
    if (!mobileOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [mobileOpen]);
  const isActive = (href: string, exact?: boolean) =>
    exact ? location === href : location === href || location.startsWith(href + "/");

  return (
    <div className="min-h-screen bg-slate-950 flex">
      <aside className={`${mobileOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 fixed md:static inset-y-0 left-0 z-50 w-60 bg-slate-950 border-r border-slate-800 flex flex-col transition-transform duration-300`}>
        <div className="h-14 flex items-center gap-2.5 px-4 border-b border-slate-800 shrink-0">
          <div className="w-7 h-7 bg-red-600 rounded-lg flex items-center justify-center"><Globe className="w-3.5 h-3.5 text-white" /></div>
          <div><p className="text-white font-bold text-sm leading-none">Super Admin</p><p className="text-slate-500 text-xs">CareerConnect.vn</p></div>
           <button type="button" data-testid="button-close-super-admin-menu" aria-label="Đóng menu quản trị" onClick={() => setMobileOpen(false)} className="ml-auto rounded-lg p-1.5 text-slate-300 hover:bg-slate-800 md:hidden"><X className="h-4 w-4" /></button>
        </div>
        <div className="px-3 py-2.5 border-b border-slate-800">
          <div className="flex items-center gap-2.5 bg-slate-800/50 rounded-xl px-3 py-2">
            <div className="w-7 h-7 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-white font-bold text-xs shrink-0">{designPreview ? "TK" : user?.fullName?.[0] ?? "A"}</div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-semibold truncate">{designPreview ? "Thiết kế giao diện" : user?.fullName ?? "Admin"}</p>
              <p className="text-slate-400 text-xs">{designPreview ? "Xem và thử tự do" : user?.role?.replace(/_/g," ")}</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-2 overflow-y-auto">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-4">
              <p className="text-slate-600 text-xs font-semibold uppercase tracking-wider px-2 mb-1">{group.label}</p>
              {group.items
                .filter(item => item.href !== "/super-admin/campus-engagement" || siteFeatures?.companyTourVisible === true)
                .filter(item => item.href !== "/super-admin/social-marketing" || siteFeatures?.socialMarketingVisible === true)
                .map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href, (item as any).exact);
                return (
                  <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium transition-all mb-0.5 ${active ? "bg-red-600 text-white" : "text-slate-400 hover:bg-slate-800 hover:text-white"}`}>
                    <Icon className="w-4 h-4 shrink-0" /><span className="flex-1 truncate">{item.label}</span>
                    {"badge" in item && item.badge && <Badge className={`text-xs px-1.5 h-4 ${active ? "bg-red-400/50 text-white border-0" : "bg-slate-700 text-slate-300 border-0"}`}>{item.badge}</Badge>}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>
        <div className="p-2 border-t border-slate-800 space-y-1">
          <Link href="/" className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-400 hover:bg-slate-800 hover:text-white transition-all"><Briefcase className="w-4 h-4" />Xem trang chủ</Link>
          {!designPreview && <button onClick={handleLogout} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm text-slate-400 hover:bg-red-900/40 hover:text-red-400 transition-all"><LogOut className="w-4 h-4" />Đăng xuất</button>}
        </div>
      </aside>
      {mobileOpen && <div className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={() => setMobileOpen(false)} />}
      <div className="flex-1 flex flex-col min-w-0 bg-slate-50">
        <header className="h-14 bg-white border-b flex items-center px-4 sticky top-0 z-30">
           <button data-testid="button-super-admin-menu" aria-label={mobileOpen ? "Đóng menu quản trị" : "Mở menu quản trị"} aria-expanded={mobileOpen} className="md:hidden p-1.5 rounded-lg hover:bg-slate-100 mr-3" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}</button>
          <span className="text-xs font-medium px-2 py-0.5 bg-red-100 text-red-700 rounded-full">Super Admin</span>
          <div className="ml-auto flex items-center gap-3">
            {designPreview ? <span className="text-xs font-medium text-slate-500">Phiên thiết kế</span> : <button className="relative p-1.5 rounded-lg hover:bg-slate-100"><Bell className="w-5 h-5 text-slate-500" /><span className="absolute top-1 right-1 w-2 h-2 bg-red-600 rounded-full" /></button>}
            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-red-500 to-orange-500 flex items-center justify-center text-white font-bold text-sm">{designPreview ? "TK" : user?.fullName?.[0] ?? "A"}</div>
          </div>
        </header>
        <main className="flex-1 p-4 md:p-6 overflow-auto"><DemoNotice />{children}</main>
      </div>
    </div>
  );
}
