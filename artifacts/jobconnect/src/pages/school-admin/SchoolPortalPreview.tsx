import { useState } from "react";
import { Link } from "wouter";
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  GraduationCap,
  LayoutDashboard,
  LockKeyhole,
  Settings,
  Users,
} from "lucide-react";

const sections = [
  { label: "Tổng quan", icon: LayoutDashboard },
  { label: "Hồ sơ trường", icon: Building2 },
  { label: "Đào tạo", icon: BookOpen },
  { label: "Tuyển sinh", icon: CalendarDays },
  { label: "Sinh viên", icon: Users },
  { label: "Việc làm & thực tập", icon: BriefcaseBusiness },
  { label: "Báo cáo", icon: BarChart3 },
  { label: "Cài đặt", icon: Settings },
];

const demoCards = [
  { title: "Quy mô đào tạo", detail: "Nội dung và số liệu mẫu" },
  { title: "Chương trình", detail: "Thông tin minh họa" },
  { title: "Tuyển sinh", detail: "Chưa có dữ liệu thật trong bản xem thử" },
];

export default function SchoolPortalPreview({ schoolName }: { schoolName: string }) {
  const [activeSection, setActiveSection] = useState("Tổng quan");

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-800">
      <aside className="hidden w-64 shrink-0 flex-col bg-violet-950 text-white md:flex">
        <div className="border-b border-violet-800/70 px-5 py-5">
          <p className="text-sm font-bold">School Admin</p>
          <p className="mt-1 truncate text-xs text-violet-300">{schoolName}</p>
        </div>
        <nav className="flex-1 space-y-1 p-3" aria-label="Điều hướng xem thử">
          {sections.map(({ label, icon: Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => setActiveSection(label)}
              aria-current={activeSection === label ? "page" : undefined}
              className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm transition ${
                activeSection === label ? "bg-violet-500 text-white" : "text-violet-200 hover:bg-violet-900"
              }`}
            >
              <Icon className="h-4 w-4" />
              {label}
            </button>
          ))}
        </nav>
        <Link href="/portal-preview" className="flex items-center gap-2 border-t border-violet-800/70 px-5 py-4 text-sm text-violet-200 hover:text-white">
          <ArrowLeft className="h-4 w-4" /> Chọn trường khác
        </Link>
      </aside>

      <main className="min-w-0 flex-1">
        <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-white px-4 py-3 sm:px-7">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{schoolName}</p>
            <p className="text-xs text-slate-500">{activeSection}</p>
          </div>
          <div className="flex items-center gap-3">
            <Link href="/portal-preview" className="text-xs font-semibold text-violet-700 hover:underline md:hidden">Chọn trường khác</Link>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
              <LockKeyhole className="h-3.5 w-3.5" /> Bản xem thử · không cần mật khẩu
            </span>
          </div>
        </header>

        <nav className="flex gap-1 overflow-x-auto border-b border-violet-800/70 bg-violet-950 p-2 md:hidden" aria-label="Điều hướng xem thử">
          {sections.map(({ label }) => (
            <button
              key={label}
              type="button"
              onClick={() => setActiveSection(label)}
              aria-current={activeSection === label ? "page" : undefined}
              className={`shrink-0 rounded-lg px-3 py-2 text-xs font-medium ${
                activeSection === label ? "bg-violet-500 text-white" : "text-violet-200 hover:bg-violet-900"
              }`}
            >
              {label}
            </button>
          ))}
        </nav>

        <div className="mx-auto max-w-7xl space-y-6 p-4 sm:p-7">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            Đây là giao diện demo development. Không có phiên đăng nhập; dữ liệu hiển thị chỉ là nội dung minh họa.
            Muốn xem hoặc thay đổi dữ liệu thật, hãy đăng nhập bằng Clerk và có quyền tại trường tương ứng.
          </div>

          <section>
            <p className="text-xs font-bold uppercase tracking-[.16em] text-violet-600">Portal trường · demo</p>
            <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">{activeSection}</h1>
            <p className="mt-2 text-sm text-slate-500">{schoolName} · Nội dung trình bày để xem bố cục, không phải dữ liệu được xác minh.</p>
          </section>

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {demoCards.map((card, index) => (
              <article key={card.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className={`mb-4 flex h-10 w-10 items-center justify-center rounded-xl ${index === 1 ? "bg-blue-50 text-blue-700" : index === 2 ? "bg-amber-50 text-amber-700" : "bg-violet-50 text-violet-700"}`}>
                  {index === 0 ? <GraduationCap className="h-5 w-5" /> : index === 1 ? <BookOpen className="h-5 w-5" /> : <CalendarDays className="h-5 w-5" />}
                </div>
                <h2 className="font-semibold">{card.title}</h2>
                <p className="mt-2 text-sm text-slate-500">{card.detail}</p>
                <span className="mt-4 inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">Bản minh họa</span>
              </article>
            ))}
          </div>

          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-semibold">Khu vực quản lý trường</h2>
                <p className="mt-1 text-sm text-slate-500">Chọn các mục trong menu để xem bố cục từng khu vực.</p>
              </div>
              <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-700">Chế độ chỉ xem</span>
            </div>
            <div className="mt-5 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-8 text-center">
              <p className="font-medium text-slate-700">{activeSection} · {schoolName}</p>
              <p className="mt-2 text-sm text-slate-500">Dữ liệu thật chỉ tải sau khi đăng nhập và xác minh quyền truy cập.</p>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}
