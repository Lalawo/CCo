import "./_group.css";
import { useState } from "react";
import {
  Activity, ArrowDownToLine, ArrowRight, BadgeCheck, Bell, BookOpen,
  Building2, Check, ChevronDown, CircleAlert, ClipboardCheck, FileText,
  GraduationCap, History, LayoutDashboard, Menu, MoreHorizontal, Plus,
  Search, Settings2, ShieldCheck, Upload, Users, X,
} from "lucide-react";

const groups = [
  { label: "Không gian làm việc", items: [
    { id: "overview", label: "Tổng quan", icon: LayoutDashboard, status: "available" },
    { id: "profile", label: "Hồ sơ trường", icon: Building2, status: "partial" },
    { id: "programs", label: "Đào tạo", icon: BookOpen, status: "partial" },
    { id: "admissions", label: "Tuyển sinh", icon: GraduationCap, status: "partial" },
    { id: "career", label: "Nghề nghiệp & Hợp tác", icon: Users, status: "partial" },
    { id: "content", label: "Nội dung & Tài liệu", icon: FileText, status: "partial" },
    { id: "reports", label: "Báo cáo & Kết quả", icon: Activity, status: "partial" },
    { id: "settings", label: "Quyền hạn & Cài đặt", icon: Settings2, status: "planned" },
  ]},
];
const governance = [
  { title: "Nhập dữ liệu", detail: "Tạo mới hoặc nhập tệp", icon: Upload, current: true },
  { title: "Kiểm tra", detail: "Đủ trường, mã & dữ liệu trùng", icon: ClipboardCheck },
  { title: "Duyệt nội bộ", detail: "Người có quyền xác nhận", icon: ShieldCheck },
  { title: "Công bố", detail: "Hiển thị theo phạm vi", icon: BadgeCheck },
  { title: "Theo dõi cập nhật", detail: "Lưu phiên bản & nguồn", icon: History },
];

export default function UniversityPortal() {
  const [active, setActive] = useState("overview");
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const scrollTo = (id: string) => {
    setActive(id);
    setMobileOpen(false);
    if (id === "overview") window.scrollTo({ top: 0, behavior: "smooth" });
    else document.getElementById(`section-${id}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const action = (message: string) => setNotice(message);
  return (
    <div className="university-portal-proposal min-h-screen bg-[#f4f5f8] text-[#29253a]">
      <aside className={`${mobileOpen ? "translate-x-0" : "-translate-x-full"} fixed inset-y-0 left-0 z-50 flex w-[258px] flex-col bg-[#302249] text-white transition-transform duration-300 md:translate-x-0`}>
        <div className="flex h-[68px] shrink-0 items-center gap-3 border-b border-white/10 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#d8ff7f] text-[#322547]"><GraduationCap className="h-5 w-5" /></div>
          <div><p className="font-['Outfit'] text-[15px] font-semibold tracking-tight">CareerConnect<span className="text-[#d8ff7f]">.vn</span></p><p className="mt-0.5 text-[10px] uppercase tracking-[.18em] text-[#c1b7d1]">University Portal</p></div>
        </div>
        <div className="mx-3 mt-4 rounded-xl border border-white/10 bg-white/[.06] p-3">
          <div className="flex items-center gap-2.5"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#e9d7c7] text-xs font-bold text-[#513c4b]">H</div><div className="min-w-0 flex-1"><p className="truncate text-xs font-semibold">Đại học Công nghệ TP.HCM</p><p className="mt-1 text-[10px] text-[#c1b7d1]">HUTECH · Hồ sơ trường</p></div><ChevronDown className="h-3.5 w-3.5 text-[#b7adc7]" /></div>
        </div>
        <nav className="portal-scroll flex-1 overflow-y-auto px-3 py-5" aria-label="University Portal">
          {groups.map(group => <div key={group.label}><p className="mb-2 px-3 text-[10px] font-semibold uppercase tracking-[.19em] text-[#a99bbd]">{group.label}</p>
            {group.items.map(item => { const Icon = item.icon; const selected = active === item.id; return <button key={item.id} onClick={() => scrollTo(item.id)} className={`mb-1 flex w-full items-center gap-3 rounded-xl px-3 py-[10px] text-left text-[12px] transition-colors ${selected ? "bg-[#d8ff7f] font-semibold text-[#342747]" : "text-[#e2dbea] hover:bg-white/[.08]"}`}>
              <Icon className="h-[16px] w-[16px] shrink-0" /><span className="min-w-0 flex-1">{item.label}</span>
              {item.status !== "available" && <span className={`rounded-full px-1.5 py-0.5 text-[8px] font-semibold tracking-wide ${selected ? "bg-[#f4e8cb] text-[#795a27]" : "bg-white/10 text-[#c9c1d2]"}`}>{item.status === "planned" ? "Chưa triển khai" : "Một phần"}</span>}
            </button>; })}
          </div>)}
        </nav>
        <div className="border-t border-white/10 p-3">
          <div className="mb-3 flex items-center gap-2 rounded-xl bg-white/[.06] px-3 py-2.5"><div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#eed8c7] text-[11px] font-bold text-[#513c4b]">NL</div><div className="min-w-0 flex-1"><p className="text-xs font-medium">Nguyễn Lan</p><p className="mt-0.5 text-[10px] text-[#beb3cc]">Quản trị trường</p></div><MoreHorizontal className="h-4 w-4 text-[#beb3cc]" /></div>
          <p className="px-1 text-[9px] leading-4 text-[#b8adc8]">Bản prototype tĩnh · Không lưu thay đổi</p>
        </div>
      </aside>
      {mobileOpen && <button aria-label="Đóng menu" onClick={() => setMobileOpen(false)} className="fixed inset-0 z-40 bg-[#20172d]/60 md:hidden" />}
      <div className="min-h-screen min-w-0 md:pl-[258px]">
        <header className="sticky top-0 z-30 flex h-[60px] items-center border-b border-[#e9e6ed] bg-[#fbfafc]/95 px-4 backdrop-blur md:px-8">
          <button aria-label="Mở menu" onClick={() => setMobileOpen(true)} className="mr-3 rounded-lg p-2 hover:bg-[#f0edf3] md:hidden"><Menu className="h-5 w-5" /></button>
          <div className="hidden items-center gap-2 text-[11px] text-[#81798d] sm:flex"><span>CareerConnect</span><span>/</span><span className="font-medium text-[#443b52]">Đại học Công nghệ TP.HCM</span></div>
          <div className="ml-auto flex items-center gap-2 sm:gap-4">
            <div className="hidden items-center gap-2 rounded-lg border border-[#e9e5ed] bg-white px-2.5 py-1.5 text-[11px] text-[#847b91] lg:flex"><Search className="h-3.5 w-3.5" /><span>Tìm trong portal</span><span className="ml-5 rounded border border-[#eeeaf1] px-1 text-[9px]">⌘ K</span></div>
            <button aria-label="Thông báo" onClick={() => action("Không có thông báo mới trong bản xem trước.")} className="relative rounded-lg p-2 text-[#675e75] hover:bg-[#f0edf3]"><Bell className="h-[17px] w-[17px]" /><span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-[#d7795b]" /></button>
            <div className="hidden h-7 w-px bg-[#e7e2eb] sm:block" />
            <button onClick={() => action("Tài khoản Nguyễn Lan · bản xem trước")} className="flex items-center gap-2 rounded-lg p-1 hover:bg-[#f0edf3]"><span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#e9d7c7] text-[10px] font-bold text-[#513c4b]">NL</span><span className="hidden text-[11px] font-medium text-[#51495e] sm:inline">Nguyễn Lan</span></button>
          </div>
        </header>
        <main className="mx-auto max-w-[1440px] px-4 pb-12 pt-6 md:px-8 md:pt-8">
          <div className="portal-enter">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-[10px] font-bold uppercase tracking-[.19em] text-[#7c688e]">Không gian quản trị trường</p><h1 className="mt-1 font-['Outfit'] text-[27px] font-semibold tracking-[-.035em] text-[#302740] md:text-[32px]">Tổng quan</h1><p className="mt-1 text-[12px] text-[#797284]">Một hồ sơ trường. Dữ liệu được quản trị xuyên suốt.</p></div>
              <div className="flex items-center gap-2"><button onClick={() => action("Xuất báo cáo chưa triển khai trong prototype.")} className="hidden items-center gap-2 rounded-lg border border-[#e5e0e9] bg-white px-3 py-2 text-[11px] font-medium text-[#5f566b] hover:bg-[#faf9fb] sm:flex"><ArrowDownToLine className="h-3.5 w-3.5" />Xuất tổng quan</button><button onClick={() => action("Tạo bản nháp mô phỏng — chưa được lưu.")} className="flex items-center gap-2 rounded-lg bg-[#403052] px-3.5 py-2.5 text-[11px] font-semibold text-white shadow-sm hover:bg-[#514064]"><Plus className="h-3.5 w-3.5" />Tạo bản nháp</button></div>
            </div>
            <div className="mb-5 flex flex-wrap items-start gap-3 rounded-xl border border-[#e4dccb] bg-[#fffaf0] px-4 py-3">
              <div className="mt-0.5 flex h-6 w-6 items-center justify-center rounded-full bg-[#f1e6cf] text-[#805f2b]"><CircleAlert className="h-3.5 w-3.5" /></div>
              <div className="min-w-0 flex-1"><p className="text-[11px] font-semibold text-[#5f4a2a]">Bản đề xuất · Chưa kết nối dữ liệu sản xuất</p><p className="mt-0.5 text-[10px] leading-5 text-[#7b6a4e]">Các con số và trường thông tin có nhãn “Dữ liệu minh họa”. Nội dung chưa được lưu, xác minh hoặc công bố.</p></div><span className="rounded-full border border-[#e3d5b9] bg-white/70 px-2.5 py-1 text-[9px] font-semibold text-[#876b3e]">PROTOTYPE</span>
            </div>
            {notice && <div role="status" className="mb-4 flex items-center justify-between rounded-lg border border-[#d6cce1] bg-[#f6f2f9] px-3 py-2 text-xs text-[#4b3c5b]">{notice}<button aria-label="Đóng" onClick={() => setNotice("")}><X className="h-4 w-4" /></button></div>}
            <div className="grid gap-4 xl:grid-cols-[minmax(0,1.55fr)_minmax(280px,.8fr)]">
              <section id="section-profile" className="scroll-mt-24 overflow-hidden rounded-2xl border border-[#e7e2eb] bg-white">
                <div className="relative overflow-hidden bg-[#413453] px-5 py-5 text-white sm:px-7 sm:py-6">
                  <div className="absolute -right-8 -top-24 h-56 w-56 rounded-full border-[1px] border-white/10" /><div className="absolute -right-1 -top-16 h-40 w-40 rounded-full border-[1px] border-white/10" />
                <div className="relative flex flex-wrap items-start justify-between gap-4">
                    <div className="flex items-start gap-3.5"><div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#f0e2d4] font-['Outfit'] text-xl font-bold text-[#604a58]">H</div><div><div className="flex flex-wrap items-center gap-2"><h2 className="font-['Outfit'] text-[17px] font-semibold tracking-tight">Đại học Công nghệ TP.HCM</h2><span className="inline-flex items-center gap-1 rounded-full bg-[#d8ff7f]/15 px-2 py-1 text-[9px] font-medium text-[#e2ffad]"><Check className="h-3 w-3" />Hồ sơ mẫu</span></div><p className="mt-1 text-[10px] text-[#d1c8db]">HUTECH <span className="mx-1.5 text-white/30">·</span> Hồ sơ tổ chức <span className="mx-1.5 text-white/30">·</span> Cập nhật lần cuối: —</p></div></div>
                    <button onClick={() => { setActive("profile"); action("Chỉnh sửa hồ sơ trường · Đề xuất, chưa triển khai."); }} className="rounded-lg border border-white/20 px-3 py-2 text-[10px] font-medium text-white hover:bg-white/10">Xem hồ sơ <ArrowRight className="ml-1 inline h-3 w-3" /></button>
                  </div>
                  <div className="relative mt-5 grid grid-cols-2 gap-x-5 gap-y-3 border-t border-white/15 pt-4 sm:grid-cols-4">
                    {[["Mã tuyển sinh", "Chưa công bố"], ["Loại hình", "Chưa công bố"], ["Cơ sở", "Chưa công bố"], ["Hồ sơ pháp lý", "Chưa xác minh"]].map(([l, v]) => <div key={l}><p className="text-[9px] text-[#c4bacf]">{l}</p><p className="mt-1 text-[11px] font-medium text-[#f5f1f7]">{v}</p></div>)}
                  </div>
                </div>
                <div className="grid divide-y divide-[#eeeaf1] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
                  {[["Hồ sơ tổ chức", "Tên pháp lý · liên hệ · giấy phép"], ["Hồ sơ đào tạo", "Ngành · chương trình · chuẩn đầu ra"], ["Tuyển sinh theo năm", "Chỉ tiêu · phương thức · kết quả"]].map(([title, desc], i) => <div key={title} className="flex items-start gap-2.5 px-4 py-3.5"><span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${i === 0 ? "bg-[#f2e8df] text-[#815e52]" : i === 1 ? "bg-[#eef2dd] text-[#627340]" : "bg-[#f4ecdc] text-[#886934]"}`}>{i === 0 ? <Building2 className="h-3.5 w-3.5" /> : i === 1 ? <BookOpen className="h-3.5 w-3.5" /> : <GraduationCap className="h-3.5 w-3.5" />}</span><div><p className="text-[10px] font-semibold text-[#443b4f]">{title}</p><p className="mt-1 text-[9px] leading-4 text-[#8a8393]">{desc}</p></div></div>)}
                </div>
              </section>
              <section id="section-admissions" className="scroll-mt-24 rounded-2xl border border-[#e7e2eb] bg-white p-4 sm:p-5">
                <div className="flex items-start justify-between"><div><p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#85758f]">Tuyển sinh · theo năm</p><h2 className="mt-1 font-['Outfit'] text-[15px] font-semibold text-[#393046]">Kế hoạch tuyển sinh</h2></div><span className="rounded-full bg-[#f2eef5] px-2 py-1 text-[8px] font-semibold text-[#796a87]">Có một phần</span></div>
                <div className="mt-4 rounded-xl border border-dashed border-[#e3dce8] bg-[#fbfafc] px-3 py-4 text-center"><div className="mx-auto flex h-8 w-8 items-center justify-center rounded-full bg-white text-[#93889c]"><GraduationCap className="h-4 w-4" /></div><p className="mt-2 text-[11px] font-semibold text-[#554b5f]">Chưa công bố</p><p className="mt-1 text-[9px] leading-4 text-[#8d8593]">Chỉ tiêu, phương thức, điểm chuẩn, học phí và học bổng được để trống đến khi có nguồn chính thức.</p></div>
                <button onClick={() => action("Admissions Management — Chưa triển khai.")} className="mt-3 flex w-full items-center justify-between rounded-lg border border-[#e9e4ed] px-3 py-2.5 text-[10px] font-medium text-[#645a6c] hover:bg-[#faf9fb]"><span>Xem cấu trúc dữ liệu tuyển sinh</span><ArrowRight className="h-3.5 w-3.5" /></button>
              </section>
              <section className="rounded-2xl border border-[#e7e2eb] bg-white p-4 sm:p-5">
                <div className="mb-4 flex items-start justify-between gap-2"><div><p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#85758f]">Mức độ hoàn thiện</p><h2 className="mt-1 font-['Outfit'] text-[15px] font-semibold text-[#393046]">Hồ sơ trường</h2></div><span className="rounded-full bg-[#f2eef5] px-2 py-1 text-[8px] font-medium text-[#796a87]">Chưa có số liệu</span></div>
                <div className="flex items-end gap-2"><span className="font-['Outfit'] text-[29px] font-semibold leading-none text-[#382c47]">—</span><span className="pb-0.5 text-[9px] text-[#8c8492]">chưa tính · chưa đồng bộ</span></div>
                <div className="mt-3 rounded-lg bg-[#f8f6f9] px-3 py-2 text-[9px] leading-4 text-[#7d7485]">Chưa tính phần trăm hoàn thiện. Cần kết nối hồ sơ và quy tắc bắt buộc trước khi hiển thị tiến độ.</div>
                <div className="mt-4 space-y-2.5">{[["Thông tin cơ bản", "Có một phần"], ["Ngành / chương trình", "Có một phần"], ["Tuyển sinh theo năm", "Có một phần"], ["Nội dung & tài liệu", "Có một phần"]].map(([name, state]) => <div key={name} className="flex items-center justify-between gap-2"><span className="flex items-center gap-2 text-[10px] text-[#61596a]"><span className="h-1.5 w-1.5 rounded-full bg-[#b4a4bf]" />{name}</span><span className="text-[9px] text-[#897f90]">{state}</span></div>)}</div>
              </section>
              <section id="section-programs" className="scroll-mt-24 rounded-2xl border border-[#e7e2eb] bg-white p-4 sm:p-5">
                <div className="mb-4 flex items-start justify-between gap-2"><div><p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#85758f]">Đào tạo</p><h2 className="mt-1 font-['Outfit'] text-[15px] font-semibold text-[#393046]">Danh mục đào tạo</h2></div><button onClick={() => { setActive("programs"); action("Đào tạo · một số luồng đã có, phần chương trình chi tiết còn cần triển khai."); }} className="text-[9px] font-medium text-[#715e7f] hover:underline">Quản lý <ArrowRight className="ml-1 inline h-3 w-3" /></button></div>
                <p className="mb-3 text-[9px] leading-4 text-[#837b8a]">Hồ sơ chương trình độc lập với hồ sơ trường và dữ liệu tuyển sinh theo từng năm.</p>
                <div className="space-y-2">
                  {[["Khoa / Viện", "Đơn vị tổ chức"], ["Ngành / Chương trình", "Chương trình, chuyên ngành"], ["Khóa tuyển sinh", "Theo năm và đợt tuyển"]].map(([name, desc], i) => <button key={name} onClick={() => action(`${name} · xem trước cấu trúc dữ liệu`)} className="flex w-full items-center gap-3 rounded-xl border border-[#efecf1] bg-[#fcfbfd] px-3 py-2.5 text-left hover:border-[#d8cde1]"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#f0edf3] text-[#726180]">{i === 0 ? <Building2 className="h-3.5 w-3.5" /> : i === 1 ? <BookOpen className="h-3.5 w-3.5" /> : <GraduationCap className="h-3.5 w-3.5" />}</span><span className="min-w-0 flex-1"><span className="block text-[10px] font-semibold text-[#51475b]">{name}</span><span className="mt-0.5 block text-[9px] text-[#928a98]">{desc}</span></span><span className={`rounded-full px-2 py-1 text-[8px] font-medium ${i < 2 ? "bg-[#eef2e7] text-[#65774d]" : "bg-[#f1edf4] text-[#80728d]"}`}>{i < 2 ? "Có năng lực" : "Chưa triển khai"}</span></button>)}
                </div>
                <div className="mt-3 rounded-xl border border-[#efecf1] bg-[#fcfbfd] p-3">
                  <p className="text-[9px] font-semibold text-[#51475b]">Cấu trúc linh hoạt 5 cấp</p>
                  <p className="mt-1 text-[9px] leading-4 text-[#827a89]">Lĩnh vực → Ngành → Chuyên ngành → Chương trình → Tuyển sinh theo năm</p>
                  <p className="mt-1 text-[8px] leading-4 text-[#968e9b]">Lưu tên trường công bố và mã chuẩn riêng; không ép mọi trường vào cùng một cây cứng.</p>
                </div>
              </section>
              <section id="section-career" className="scroll-mt-24 rounded-2xl border border-[#e7e2eb] bg-white p-4 sm:p-5">
                <div className="flex items-start justify-between"><div><p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#85758f]">Nghề nghiệp & Hợp tác</p><h2 className="mt-1 font-['Outfit'] text-[15px] font-semibold text-[#393046]">Kết nối doanh nghiệp</h2></div><span className="rounded-full bg-[#eef2e7] px-2 py-1 text-[8px] font-medium text-[#65774d]">Có một phần</span></div>
                <div className="mt-4 grid grid-cols-2 gap-2">{[["Đối tác", "CRM doanh nghiệp"], ["Thực tập", "Vị trí & ứng tuyển"], ["Sự kiện nghề nghiệp", "Ngày hội, tham quan"], ["Cựu sinh viên", "Đề xuất"]].map(([title, sub], i) => <button key={title} onClick={() => action(`${title} · ${i < 3 ? "năng lực đang có" : "Đề xuất"}.`)} className="rounded-xl bg-[#f8f6f9] p-3 text-left hover:bg-[#f1edf4]"><p className="text-[10px] font-semibold text-[#51475b]">{title}</p><p className="mt-1 text-[9px] text-[#898191]">{sub}</p></button>)}</div>
                <p className="mt-3 text-[9px] leading-4 text-[#887f8d]">Chỉ số việc làm chưa xác minh không được hiển thị hoặc ước tính.</p>
              </section>
              <section id="section-content" className="scroll-mt-24 rounded-2xl border border-[#e7e2eb] bg-white p-4 sm:p-5">
                <div className="flex items-start justify-between"><div><p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#85758f]">Nội dung & Tài liệu</p><h2 className="mt-1 font-['Outfit'] text-[15px] font-semibold text-[#393046]">Nội dung & tài liệu</h2></div><span className="rounded-full bg-[#f2eef5] px-2 py-1 text-[8px] font-semibold text-[#796a87]">Có một phần</span></div>
                <div className="mt-4 flex items-start gap-3 rounded-xl border border-dashed border-[#e4dce8] bg-[#fbfafc] p-3"><FileText className="mt-0.5 h-4 w-4 text-[#84758f]" /><div><p className="text-[10px] font-medium text-[#5b5264]">Tin tức · FAQ · tài liệu · media</p><p className="mt-1 text-[9px] leading-4 text-[#8a8291]">Quản lý nội dung, đính kèm nguồn công bố và trạng thái duyệt.</p></div></div>
                <button onClick={() => action("Mở rộng quản lý nội dung · đề xuất, chưa triển khai đầy đủ.")} className="mt-3 w-full rounded-lg border border-[#e9e4ed] px-3 py-2 text-[10px] font-medium text-[#645a6c] hover:bg-[#faf9fb]">Xem cấu trúc đề xuất</button>
              </section>
              <section id="section-reports" className="scroll-mt-24 rounded-2xl border border-[#e7e2eb] bg-white p-4 sm:p-5">
                <div className="flex items-start justify-between"><div><p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#85758f]">Báo cáo & Kết quả</p><h2 className="mt-1 font-['Outfit'] text-[15px] font-semibold text-[#393046]">Báo cáo & kết quả</h2></div><span className="rounded-full bg-[#f2eef5] px-2 py-1 text-[8px] font-semibold text-[#796a87]">Có một phần</span></div>
                <div className="mt-4 grid grid-cols-2 gap-2">{[["Tuyển sinh", "Theo năm / phương thức"], ["Thực tập", "Đối tác / chương trình"], ["Việc làm", "Khảo sát có mẫu số"], ["Hợp tác", "Hoạt động & hiệu quả"]].map(([t, d]) => <div key={t} className="rounded-xl bg-[#f8f6f9] p-3"><p className="text-[10px] font-semibold text-[#51475b]">{t}</p><p className="mt-1 text-[9px] text-[#898191]">{d}</p></div>)}</div>
                <p className="mt-3 text-[9px] text-[#887f8d]">Tỷ lệ việc làm: Chưa công bố · chờ khảo sát, mẫu số và phương pháp.</p>
              </section>
              <section id="section-settings" className="scroll-mt-24 rounded-2xl border border-[#e7e2eb] bg-white p-4 sm:p-5">
                <div className="flex items-start justify-between"><div><p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#85758f]">Quyền hạn & Cài đặt</p><h2 className="mt-1 font-['Outfit'] text-[15px] font-semibold text-[#393046]">Quản trị & quyền hạn</h2></div><span className="rounded-full bg-[#f5efe2] px-2 py-1 text-[8px] font-semibold text-[#82673b]">Đề xuất</span></div>
                <div className="mt-4 space-y-2">{[["Người dùng & vai trò", "Quản trị · tuyển sinh · khoa · hướng nghiệp"], ["Quy trình duyệt", "Người nhập không tự duyệt dữ liệu"], ["Lịch sử & nhập dữ liệu", "Nguồn · phiên bản · kiểm tra từng dòng"]].map(([t,d]) => <div key={t} className="flex items-center justify-between gap-2 rounded-xl bg-[#f8f6f9] px-3 py-2.5"><div><p className="text-[10px] font-semibold text-[#51475b]">{t}</p><p className="mt-1 text-[9px] text-[#898191]">{d}</p></div><span className="text-[8px] font-medium text-[#8c8194]">Đề xuất</span></div>)}</div>
              </section>
            </div>
            <section className="mt-4 rounded-2xl border border-[#e7e2eb] bg-white p-4 sm:p-5">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-2"><div><p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#85758f]">Data governance</p><h2 className="mt-1 font-['Outfit'] text-[16px] font-semibold text-[#393046]">Một luồng dữ liệu có trách nhiệm</h2></div><p className="text-[9px] text-[#898191]">Đề xuất · quy trình chưa triển khai</p></div>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-5">{governance.map((step, i) => { const Icon = step.icon; return <div key={step.title} className={`relative rounded-xl border p-3 ${step.current ? "border-[#d8cce2] bg-[#f7f3fa]" : "border-[#efecf1] bg-[#fcfbfd]"}`}><div className="flex items-center justify-between"><span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-[#746381]"><Icon className="h-3.5 w-3.5" /></span><span className="text-[9px] font-semibold text-[#a29aa8]">0{i + 1}</span></div><p className="mt-3 text-[10px] font-semibold text-[#4c4256]">{step.title}</p><p className="mt-1 text-[9px] leading-4 text-[#898191]">{step.detail}</p>{i < governance.length - 1 && <ArrowRight className="absolute -right-2.5 top-1/2 z-10 hidden h-4 w-4 -translate-y-1/2 text-[#a398ad] lg:block" />}</div>; })}</div>
            </section>
            <section className="mt-4 overflow-hidden rounded-2xl border border-[#e7e2eb] bg-white">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#eeeaf1] px-4 py-4 sm:px-5"><div><p className="text-[9px] font-bold uppercase tracking-[.15em] text-[#85758f]">Phân tách dữ liệu</p><h2 className="mt-1 font-['Outfit'] text-[15px] font-semibold text-[#393046]">Ba bản ghi, ba phạm vi quản lý</h2></div><span className="rounded-full bg-[#f1edf4] px-2.5 py-1 text-[8px] font-medium text-[#786a85]">Nguyên tắc dữ liệu</span></div>
              <div className="grid divide-y divide-[#eeeaf1] sm:grid-cols-3 sm:divide-x sm:divide-y-0">{[
                ["01", "Hồ sơ tổ chức", "Tên pháp lý · thương hiệu · campus · cơ cấu", "Tương đối ổn định", "bg-[#f3e9e0] text-[#79574d]"],
                ["02", "Chương trình đào tạo", "Ngành · chương trình · học phần · chuẩn đầu ra", "Có phiên bản & thời hạn", "bg-[#edf1e4] text-[#63744a]"],
                ["03", "Tuyển sinh theo năm", "Chỉ tiêu · phương thức · điểm · học phí", "Một bản ghi mỗi năm / đợt", "bg-[#f4eddc] text-[#85693b]"],
              ].map(([n, title, desc, meta, color]) => <div key={title} className="flex gap-3 p-4 sm:p-5"><span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold ${color}`}>{n}</span><div><p className="text-[11px] font-semibold text-[#4c4256]">{title}</p><p className="mt-1 text-[9px] leading-4 text-[#857d8b]">{desc}</p><p className="mt-2 text-[9px] font-medium text-[#74667f]">{meta}</p></div></div>)}</div>
            </section>
            <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 text-[9px] text-[#958d9a]"><span>CareerConnect.vn · University Portal concept</span><span>Prototype UI · Dữ liệu minh họa · Không lưu thay đổi</span></footer>
          </div>
        </main>
      </div>
    </div>
  );
}
