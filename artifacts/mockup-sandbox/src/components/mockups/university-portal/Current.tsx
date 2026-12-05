import "./_group.css";
import { useState } from "react";
import {
  ArrowRight, BarChart3, Bell, Briefcase, Building2, CalendarDays, Camera,
  DatabaseZap, GraduationCap, LayoutDashboard, LogOut, Menu, Newspaper,
  Settings, Share2, TrendingUp, Users, X,
} from "lucide-react";

const EMPLOYMENT_DATA = [72, 75, 78, 80, 83, 85];
const YEARS = ["2021", "2022", "2023", "2024", "2025", "2026*"];
const NAV_GROUPS = [
  { label: "Tổng quan", items: [{ label: "Dashboard", icon: LayoutDashboard }] },
  { label: "Quản lý", items: [
    { label: "Thực tập", icon: GraduationCap, badge: "5" }, { label: "Doanh nghiệp CRM", icon: Building2 },
    { label: "Tuyển sinh", icon: CalendarDays }, { label: "Tin tuyển sinh", icon: Newspaper },
    { label: "Điểm sàn / chuẩn", icon: BarChart3 }, { label: "Tin tuyển dụng", icon: Briefcase },
  ]},
  { label: "Quản lý đào tạo", items: [
    { label: "Khoa / Viện", icon: Building2 }, { label: "Ngành / Chương trình", icon: DatabaseZap },
    { label: "Khóa tuyển sinh", icon: CalendarDays }, { label: "Lớp", icon: Users }, { label: "Sinh viên", icon: GraduationCap },
  ]},
  { label: "Campus Engagement", items: [{ label: "Incoming Tours", icon: Camera, badge: "2" }] },
  { label: "Social Marketing", items: [{ label: "Kết nối mạng xã hội", icon: Share2 }] },
  { label: "Phân tích", items: [{ label: "Báo cáo", icon: BarChart3 }] },
  { label: "Dữ liệu", items: [{ label: "Kết nối dữ liệu", icon: DatabaseZap }] },
  { label: "Cài đặt", items: [{ label: "Cài đặt trường", icon: Settings }] },
];
const kpis = [
  { label: "Tổng sinh viên", value: "—", change: "+240", icon: Users, color: "text-violet-600 bg-violet-50 border-violet-100" },
  { label: "Đang thực tập", value: "—", change: "+85", icon: GraduationCap, color: "text-emerald-600 bg-emerald-50 border-emerald-100" },
  { label: "Doanh nghiệp đối tác", value: "—", change: "+8", icon: Building2, color: "text-blue-600 bg-blue-50 border-blue-100" },
  { label: "Hội chợ sắp tới", value: "—", change: "mới", icon: TrendingUp, color: "text-orange-600 bg-orange-50 border-orange-100" },
];
const quickActions = ["Import danh sách sinh viên", "Thêm vị trí thực tập mới", "Thêm doanh nghiệp đối tác", "Xem báo cáo việc làm", "Cài đặt mùa tuyển sinh"];

export default function Current() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const notify = (text: string) => setNotice(text);
  return (
    <div className="school-admin-current flex min-h-screen bg-violet-950 text-slate-800">
      <aside className={`${mobileOpen ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-50 flex w-60 flex-col border-r border-violet-800/50 bg-violet-950 transition-transform duration-300 md:static md:translate-x-0`}>
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-violet-800/50 px-4">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-violet-500"><GraduationCap className="h-3.5 w-3.5 text-white" /></div>
          <div><p className="text-sm font-bold leading-none text-white">School Admin</p><p className="mt-1 max-w-[120px] truncate text-xs text-violet-400">HUTECH · xem thử</p></div>
        </div>
        <div className="border-b border-violet-800/50 px-3 py-2.5">
          <div className="flex items-center gap-2.5 rounded-xl bg-violet-800/30 px-3 py-2">
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-purple-600 text-xs font-bold text-white">S</div>
            <div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold text-white">School Admin</p><p className="text-xs text-violet-300">school admin</p></div>
          </div>
        </div>
        <nav className="portal-scroll flex-1 overflow-y-auto p-2" aria-label="School Admin navigation">
          {NAV_GROUPS.map(group => <div key={group.label} className="mb-4">
            <p className="mb-1 px-2 text-xs font-semibold uppercase tracking-wider text-violet-600">{group.label}</p>
            {group.items.map(item => {
              const Icon = item.icon;
              return <button key={item.label} onClick={() => { notify(`${item.label} · bản xem trước`); setMobileOpen(false); }}
                className={`mb-0.5 flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-all ${item.label === "Dashboard" ? "bg-violet-500 text-white" : "text-violet-300 hover:bg-violet-800/50 hover:text-white"}`}>
                <Icon className="h-4 w-4 shrink-0" /><span className="flex-1">{item.label}</span>
                {"badge" in item && <span className="rounded-md bg-violet-700 px-1.5 text-xs text-violet-200">{item.badge}</span>}
              </button>;
            })}
          </div>)}
        </nav>
        <div className="space-y-1 border-t border-violet-800/50 p-2">
          <button onClick={() => notify("Đang xem trang chủ · bản xem trước")} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-violet-300 hover:bg-violet-800/50 hover:text-white"><Briefcase className="h-4 w-4" />Xem trang chủ</button>
          <button onClick={() => notify("Đăng xuất không khả dụng trong bản xem trước")} className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-violet-300 hover:bg-red-900/40 hover:text-red-300"><LogOut className="h-4 w-4" />Đăng xuất</button>
        </div>
      </aside>
      {mobileOpen && <button aria-label="Đóng menu" className="fixed inset-0 z-40 bg-black/60 md:hidden" onClick={() => setMobileOpen(false)} />}
      <div className="flex min-w-0 flex-1 flex-col bg-slate-50">
        <header className="sticky top-0 z-30 flex h-14 items-center border-b bg-white px-4">
          <button aria-label={mobileOpen ? "Đóng menu" : "Mở menu"} className="mr-3 rounded-lg p-1.5 hover:bg-slate-100 md:hidden" onClick={() => setMobileOpen(!mobileOpen)}>{mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}</button>
          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-xs font-medium text-violet-700">School Admin</span>
          <span className="ml-2 hidden text-sm text-slate-500 sm:block">— HUTECH · xem thử</span>
          <div className="ml-auto flex items-center gap-3"><button aria-label="Thông báo" onClick={() => notify("Không có thông báo mới")} className="relative rounded-lg p-1.5 hover:bg-slate-100"><Bell className="h-5 w-5 text-slate-500" /><span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-violet-600" /></button><div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-400 to-purple-600 text-sm font-bold text-white">S</div></div>
        </header>
        <main className="flex-1 overflow-auto p-4 md:p-6">
          <div className="mx-auto max-w-7xl">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-950">
              <div><strong className="font-semibold">Bản xem trước · Dữ liệu minh họa.</strong> Mọi số liệu, tên và bản ghi trong khung này là fixture tĩnh, không phải dữ liệu trường đã xác minh.</div>
              <span className="shrink-0 rounded-full border border-amber-300 bg-white/70 px-2.5 py-1 font-semibold">DEMO DATA</span>
            </div>
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div><h1 className="text-2xl font-bold text-slate-800">Dashboard</h1><p className="mt-0.5 text-sm text-slate-500">HUTECH · Năm học 2025–2026 · Dữ liệu minh họa</p></div>
              <div className="flex gap-2"><button onClick={() => notify("Xuất báo cáo · thao tác mô phỏng")} className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">Xuất báo cáo</button><button onClick={() => notify("Thêm sinh viên · thao tác mô phỏng")} className="rounded-lg bg-violet-600 px-3 py-2 text-xs font-semibold text-white hover:bg-violet-500">+ Thêm sinh viên</button></div>
            </div>
            {notice && <div role="status" className="mb-4 flex items-center justify-between rounded-lg border border-violet-200 bg-violet-50 px-4 py-2 text-sm text-violet-800">{notice}<button aria-label="Đóng thông báo" onClick={() => setNotice("")}><X className="h-4 w-4" /></button></div>}
            <div className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-4">
              {kpis.map(k => { const Icon = k.icon; return <div key={k.label} className={`rounded-2xl border bg-white p-4 ${k.color.split(" ").slice(2).join(" ")}`}>
                <div className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${k.color.split(" ").slice(0, 2).join(" ")}`}><Icon className="h-[18px] w-[18px]" /></div>
                <div className="text-xl font-bold text-slate-800">{k.value}</div><div className="mt-0.5 text-xs text-slate-500">{k.label}</div><div className="mt-1 text-xs font-medium text-green-600">{k.change} so với kỳ trước <span className="text-slate-400">· minh họa</span></div>
              </div>; })}
            </div>
            <div className="mb-5 grid grid-cols-1 gap-5 lg:grid-cols-3">
              <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                <h3 className="mb-1 font-bold text-slate-800">Tỷ lệ có việc làm sau 6 tháng</h3><p className="mb-4 text-xs text-slate-400">Dữ liệu minh họa · * Ước tính năm 2026</p>
                <div className="flex h-28 items-end gap-2">{EMPLOYMENT_DATA.map((v, i) => <div key={YEARS[i]} className="flex flex-1 flex-col items-center gap-1"><span className="text-xs font-semibold text-violet-600">{v}%</span><div className="w-full rounded-t-md bg-violet-500" style={{ height: `${v}%` }} /><span className="text-xs text-slate-400">{YEARS[i]}</span></div>)}</div>
              </section>
              <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                <div className="mb-4 flex items-center justify-between"><div><h3 className="font-bold text-slate-800">Thực tập đang mở</h3><p className="mt-0.5 text-[11px] text-slate-400">Dữ liệu minh họa</p></div><button onClick={() => notify("Danh sách thực tập · bản xem trước")} className="text-xs text-violet-600">Xem tất cả →</button></div>
                <p className="py-4 text-center text-sm text-slate-400">Chưa có vị trí thực tập nào</p>
              </section>
              <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm">
                <h3 className="mb-1 font-bold text-slate-800">Thao tác nhanh</h3><p className="mb-2 text-[11px] text-slate-400">Các thao tác gốc · mô phỏng trong phiên này</p>
                <div className="space-y-1">{quickActions.map((label, i) => <button key={label} onClick={() => notify(`${label} · thao tác mô phỏng`)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm text-slate-700 transition-colors hover:bg-slate-50"><ArrowRight className={`h-4 w-4 ${["text-violet-600", "text-emerald-600", "text-blue-600", "text-orange-600", "text-rose-600"][i]}`} />{label}</button>)}</div>
              </section>
            </div>
            <section className="overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 p-5"><div><h3 className="font-bold text-slate-800">Sinh viên gần đây</h3><p className="mt-0.5 text-xs text-slate-400">Dữ liệu minh họa · không có hồ sơ được tải trong bản trích xuất</p></div><button onClick={() => notify("Danh sách sinh viên · bản xem trước")} className="text-xs text-violet-600">Xem tất cả →</button></div>
              <div className="px-5 py-12 text-center"><div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-violet-50 text-violet-400"><Users className="h-5 w-5" /></div><p className="mt-3 text-sm text-slate-500">Chưa có sinh viên nào được liên kết với trường này</p><p className="mt-1 text-xs text-slate-400">Nguồn dashboard thật: dữ liệu API; bản mockup không tải dữ liệu.</p></div>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
