import { ReactNode, useState } from "react";
import { Link, useLocation } from "wouter";
import {
  Briefcase, LayoutDashboard, FileText, Users, PlusCircle,
  LogOut, Bell, ChevronDown, Menu, X, TrendingUp, Building2,
  GraduationCap, BookOpen, Sparkles, Target,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSiteFeatures } from "@/hooks/use-site-features";

const NAV_GROUPS = [
  {
    label: "Tuyển dụng",
    items: [
      { href: "/dashboard", label: "Tổng quan", icon: LayoutDashboard },
      { href: "/ung-tuyen", label: "Quản lý ứng tuyển", icon: FileText, badge: "8" },
      { href: "/ung-vien", label: "Tìm kiếm ứng viên", icon: Users },
      { href: "/dang-tin", label: "Đăng tin tuyển dụng", icon: PlusCircle },
    ],
  },
  {
    label: "Thực tập",
    items: [
      { href: "/quan-ly-thuc-tap", label: "Quản lý thực tập", icon: GraduationCap, badge: "3" },
    ],
  },
  {
    label: "Công cụ",
    items: [
      { href: "/hoc-tap", label: "Learning Hub", icon: BookOpen },
      { href: "/ai", label: "AI Engine", icon: Sparkles },
      { href: "/tham-quan", label: "Company Tour", icon: Target },
    ],
  },
  {
    label: "Phân tích",
    items: [
      { href: "/dashboard", label: "Báo cáo & Thống kê", icon: TrendingUp },
    ],
  },
];

interface DashboardLayoutProps { children: ReactNode; }

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const { data: siteFeatures } = useSiteFeatures();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex">
      {/* Sidebar */}
      <aside className={`${mobileOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 fixed md:static inset-y-0 left-0 z-50 w-64 bg-sidebar text-sidebar-foreground flex flex-col transition-transform duration-300`}>
        <div className="h-16 flex items-center gap-2.5 px-5 border-b border-sidebar-border shrink-0">
          <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
            <Briefcase className="w-4 h-4 text-white" />
          </div>
          <span className="font-display font-bold text-lg text-white tracking-tight">
            CareerConnect<span className="text-primary">.vn</span>
          </span>
        </div>

        {/* Company info */}
        <div className="px-4 py-3 border-b border-sidebar-border">
          <div className="flex items-center gap-3 bg-sidebar-accent/40 rounded-xl p-3">
            <div className="w-9 h-9 rounded-lg bg-sidebar-accent flex items-center justify-center shrink-0">
              <Building2 className="w-4 h-4 text-slate-300" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-white text-xs font-semibold truncate">FPT Software</p>
              <p className="text-slate-400 text-xs">Nhà tuyển dụng</p>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          </div>
        </div>

        <nav className="flex-1 p-3 overflow-y-auto space-y-4">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-wider px-3 mb-1.5">{group.label}</p>
              <div className="space-y-0.5">
                {group.items
                  .filter(item => item.href !== "/tham-quan" || siteFeatures?.companyTourVisible === true)
                  .filter(item => !["/hoc-tap", "/ai"].includes(item.href) || siteFeatures?.developmentVisible === true)
                  .map((item) => {
                  const isActive = location === item.href;
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href + item.label}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all ${
                        isActive
                          ? "bg-primary text-white shadow-sm"
                          : "text-slate-400 hover:bg-sidebar-accent/60 hover:text-white"
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span className="flex-1">{item.label}</span>
                      {"badge" in item && item.badge && (
                        <Badge className="ml-auto bg-primary/30 text-primary-foreground border-0 text-xs px-1.5 py-0.5 h-auto">
                          {item.badge}
                        </Badge>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-sidebar-border">
          <Link href="/" onClick={() => setMobileOpen(false)} className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-slate-400 hover:text-white hover:bg-sidebar-accent/60 transition-all w-full">
            <LogOut className="w-4 h-4 shrink-0" />
            Về trang chủ
          </Link>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {mobileOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setMobileOpen(false)} />
      )}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b flex items-center px-4 md:px-6 sticky top-0 z-30">
          <button className="md:hidden p-2 rounded-lg hover:bg-slate-100 mr-3" onClick={() => setMobileOpen(!mobileOpen)}>
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <div className="flex-1">
            <h1 className="font-bold text-base text-slate-800 hidden sm:block">Hệ thống Quản lý Tuyển dụng</h1>
          </div>
          <div className="flex items-center gap-3 ml-auto">
            <button className="relative p-2 rounded-lg hover:bg-slate-100 transition-colors">
              <Bell className="w-5 h-5 text-slate-500" />
              <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-primary rounded-full" />
            </button>
            <div className="flex items-center gap-2 cursor-pointer">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-brand-600 rounded-full flex items-center justify-center text-white font-bold text-sm">
                A
              </div>
              <div className="hidden sm:block">
                <p className="text-sm font-semibold text-slate-800">Admin User</p>
                <p className="text-xs text-slate-500">HR Manager</p>
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 md:p-6 overflow-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
