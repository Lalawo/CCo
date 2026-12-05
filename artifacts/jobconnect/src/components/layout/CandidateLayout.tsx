import { ReactNode, useEffect, useState } from "react";
import { Link, useLocation } from "wouter";
import { useClerk } from "@clerk/react";
import { Badge } from "@/components/ui/badge";
import {
  LayoutDashboard, User, FileText, Eye, Bookmark, Briefcase, Calendar, Bell, BellRing, LogOut, Menu, ChevronRight, Sparkles, Search,
  Trophy, Wallet, GraduationCap, Camera, CalendarDays, BookOpen, Bot, Flame,
} from "lucide-react";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { REFERRAL_STORAGE_KEY, api, useSession } from "@/recruitment/api";
import { DemoNotice, RequireSignIn, initials } from "@/recruitment/shared";

type NavItem = { href: string; label: string; icon: React.ElementType; exact?: boolean; demo?: boolean };
type NavGroup = { label: string; items: NavItem[] };

/** One layout, two separate portals: /candidate/* for job seekers and /student/* for students. */
function navGroups(student: boolean, features: { companyTour: boolean; careerFair: boolean; development: boolean }): NavGroup[] {
  const base = student ? "/student" : "/candidate";
  const groups: NavGroup[] = [
    { label: student ? "HỒ SƠ SINH VIÊN" : "MY CAREERCONNECT", items: [
      { href: base, label: "Tổng quan", icon: LayoutDashboard, exact: true },
      { href: `${base}/profile`, label: student ? "Hồ sơ sinh viên" : "Hồ sơ cá nhân", icon: User },
      { href: `${base}/cv`, label: "CV của tôi", icon: FileText },
      { href: `${base}/achievements`, label: "Thành tích & mời bạn", icon: Trophy },
    ]},
    { label: student ? "THỰC TẬP & VIỆC LÀM" : "TÌM VIỆC", items: [
      ...(student ? [
        { href: "/thuc-tap", label: "Tìm thực tập", icon: GraduationCap },
        { href: "/thuc-tap/tot-nghiep", label: "Thực tập tốt nghiệp", icon: GraduationCap },
      ] : []),
      { href: student ? "/viec-lam?cap-bac=intern,fresher" : "/viec-lam", label: student ? "Việc làm cho sinh viên" : "Tìm việc làm", icon: Search },
      { href: `${base}/saved-jobs`, label: "Việc làm đã lưu", icon: Bookmark },
      { href: `${base}/job-alerts`, label: "Thông báo việc làm", icon: BellRing },
      { href: "/luong", label: "Tra cứu lương", icon: Wallet },
    ]},
    { label: "ỨNG TUYỂN", items: [
      { href: `${base}/applied-jobs`, label: "Đơn đã ứng tuyển", icon: Briefcase },
      { href: `${base}/interviews`, label: "Lịch phỏng vấn", icon: Calendar },
      { href: `${base}/profile-views`, label: "NTD xem hồ sơ", icon: Eye },
    ]},
  ];
  if (student) {
    const campus: NavItem[] = [
      ...(features.companyTour ? [{ href: "/student/company-tour", label: "Company Tour", icon: Camera, demo: true }] : []),
      ...(features.careerFair ? [{ href: "/student/career-fair", label: "Career Fair", icon: CalendarDays, demo: true }] : []),
      ...(features.development ? [{ href: "/student/learning", label: "Learning Hub", icon: BookOpen, demo: true }, { href: "/student/ai-coach", label: "AI Career Coach", icon: Bot, demo: true }] : []),
    ];
    if (campus.length) groups.push({ label: "HOẠT ĐỘNG", items: campus });
  }
  groups.push({ label: "TÀI KHOẢN", items: [{ href: `${base}/notifications`, label: "Thông báo", icon: Bell }] });
  return groups;
}

export default function CandidateLayout({ children }: { children: ReactNode }) {
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { me } = useSession();
  const { signOut } = useClerk();
  const name = me?.user.fullName ?? "Tài khoản";
  const completeness = me?.profile?.completeness ?? 0;
  const unread = me?.unreadNotifications ?? 0;
  const student = location.startsWith("/student");
  const base = student ? "/student" : "/candidate";
  const { data: siteFeatures } = useSiteFeatures();
  const groups = navGroups(student, { companyTour: siteFeatures?.companyTourVisible === true, careerFair: siteFeatures?.careerFairVisible === true, development: siteFeatures?.developmentVisible === true });
  // Attach a remembered invite code once the person has an account. The API accepts it once, in the first week.
  const signedInId = me?.user.publicId;
  useEffect(() => {
    if (!signedInId) return;
    let code: string | null = null;
    try { code = window.localStorage.getItem(REFERRAL_STORAGE_KEY); window.localStorage.removeItem(REFERRAL_STORAGE_KEY); } catch { return; }
    if (code) void api("/me/referral/claim", { method: "POST", body: { code } }).catch(() => undefined);
  }, [signedInId]);
  const accent = student ? "from-emerald-500 to-teal-600" : "from-violet-500 to-blue-600";

  const isActive = (href: string, exact?: boolean) =>
    exact ? location === href : location === href.split("?")[0] || location.startsWith(href.split("?")[0] + "/");

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <aside className={`${mobileOpen ? "translate-x-0" : "-translate-x-full"} md:translate-x-0 fixed md:static inset-y-0 left-0 z-50 w-60 bg-slate-900 border-r border-slate-800 flex flex-col transition-transform duration-300`}>
        <Link href="/" className="h-14 flex items-center gap-2.5 px-4 border-b border-slate-800 shrink-0">
          <div className={`w-7 h-7 bg-gradient-to-br ${accent} rounded-lg flex items-center justify-center`}>
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <div>
            <p className="text-white font-bold text-sm leading-none">{student ? "Sinh viên" : "Ứng viên"}</p>
            <p className="text-slate-500 text-xs">CareerConnect.vn</p>
          </div>
        </Link>

        {me && (
          <div className="px-3 py-2.5 border-b border-slate-800">
            <Link href={`${base}/profile`} className="flex items-center gap-2.5 bg-slate-800/60 rounded-xl px-3 py-2.5 hover:bg-slate-800 transition-colors">
              <div className={`w-8 h-8 rounded-xl bg-gradient-to-br ${accent} flex items-center justify-center text-white font-bold text-xs shrink-0`}>{initials(name)}</div>
              <div className="flex-1 min-w-0">
                <p className="text-white text-xs font-bold truncate">{name}</p>
                <p className="text-slate-400 text-xs truncate">{me.profile?.headline ?? me.user.email}</p>
              </div>
            </Link>
            <div className="mt-2 px-1">
              <div className="flex justify-between items-center mb-1">
                <span className="text-xs text-slate-500">Mức hoàn thiện hồ sơ</span>
                <span className={`text-xs font-bold ${student ? "text-emerald-400" : "text-violet-400"}`}>{completeness}%</span>
              </div>
              <div className="h-1 bg-slate-700 rounded-full">
                <div className="h-full bg-gradient-to-r from-violet-500 to-emerald-500 rounded-full" style={{ width: `${completeness}%` }} />
              </div>
            </div>
          </div>
        )}

        <nav className="flex-1 p-2 overflow-y-auto" aria-label={student ? "Điều hướng sinh viên" : "Điều hướng ứng viên"}>
          {groups.map((group) => (
            <div key={group.label} className="mb-4">
              <p className="text-slate-600 text-xs font-semibold uppercase tracking-wider px-2 mb-1">{group.label}</p>
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = isActive(item.href, item.exact);
                return (
                  <Link key={item.href} href={item.href} onClick={() => setMobileOpen(false)} className={`flex items-center gap-2.5 px-3 py-2 rounded-xl mb-0.5 transition-all ${active ? `${student ? "bg-emerald-600" : "bg-violet-600"} text-white shadow-sm` : "text-slate-400 hover:bg-slate-800 hover:text-white"}`}>
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-sm font-medium flex-1 truncate">{item.label}</span>
                    {item.demo && <Badge className="text-xs h-4 px-1.5 leading-none bg-slate-700 text-slate-300 border-0">Demo</Badge>}
                    {item.href === `${base}/notifications` && unread > 0 && (
                      <Badge className="text-xs h-4 px-1.5 leading-none bg-red-500 text-white border-0">{unread}</Badge>
                    )}
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="p-3 border-t border-slate-800">
          <button type="button" onClick={() => signOut({ redirectUrl: "/" })} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-slate-400 hover:bg-red-900/30 hover:text-red-400 transition-all">
            <LogOut className="w-4 h-4" />
            <span className="text-sm font-medium">Đăng xuất</span>
          </button>
        </div>
      </aside>

      {mobileOpen && <div className="fixed inset-0 bg-black/50 z-40 md:hidden" onClick={() => setMobileOpen(false)} />}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-14 bg-white border-b border-slate-200 flex items-center justify-between px-6 shrink-0 sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button className="md:hidden" onClick={() => setMobileOpen(true)} aria-label="Mở menu"><Menu className="w-5 h-5 text-slate-600" /></button>
            <div className="hidden md:flex items-center gap-1 text-sm text-slate-400">
              <Link href={base} className="hover:text-slate-700 font-medium text-slate-600">{student ? "Cổng sinh viên" : "Cổng ứng viên"}</Link>
              <ChevronRight className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="flex items-center gap-2.5">
            {(me?.streakDays ?? 0) >= 2 && <Link href={`${base}/achievements`} title="Số ngày hoạt động liên tiếp" className="hidden sm:inline-flex items-center gap-1 rounded-xl bg-orange-50 px-2.5 py-1.5 text-xs font-bold text-orange-700"><Flame className="h-3.5 w-3.5" />{me!.streakDays} ngày</Link>}
            <Link href={`${base}/notifications`} aria-label={`Thông báo${unread ? ` (${unread} chưa đọc)` : ""}`} className="relative w-8 h-8 rounded-xl bg-slate-100 flex items-center justify-center hover:bg-slate-200 transition-colors">
              <Bell className="w-4 h-4 text-slate-600" />
              {unread > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full" />}
            </Link>
            <Link href={`${base}/profile`} className={`w-8 h-8 rounded-xl bg-gradient-to-br ${accent} flex items-center justify-center text-white text-xs font-bold hover:opacity-90 transition-opacity`}>{initials(name)}</Link>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-6"><RequireSignIn><DemoNotice />{children}</RequireSignIn></main>
      </div>
    </div>
  );
}
