import { useMemo, useState } from "react";
import BrandAvatar from "@/components/public/BrandAvatar";
import SchoolCover from "@/components/public/SchoolCover";
import { Link, useLocation } from "wouter";
import { ArrowRight, BookOpen, CalendarDays, GraduationCap, Search, SlidersHorizontal } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { admissionsDemoUniversities, getDemoUniversity, type DemoUniversity } from "@/data/admissions-demo";
import { DemoShell, DemoTag, Pager, ReturnLink, SchoolLink } from "./DemoChrome";
import UniversityDetail from "./UniversityDetail";
import { isAdmissionsDemoPath } from "./paths";

const PAGE_SIZE = 10;
const formatMoney = (value: number) => new Intl.NumberFormat("vi-VN").format(value) + " ₫";
const shortDate = (value: string) => new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(new Date(value));

function FilterBar({ search, setSearch, province, setProvince, program, setProgram, combo, setCombo }: {
  search: string; setSearch: (v: string) => void; province: string; setProvince: (v: string) => void;
  program?: string; setProgram?: (v: string) => void; combo?: string; setCombo?: (v: string) => void;
}) {
  const provinces = [...new Set(admissionsDemoUniversities.map((school) => school.province))].sort();
  return <div className="mb-5 grid gap-3 rounded-xl border border-[#e5e8ed] bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
    <label className="relative sm:col-span-2"><span className="sr-only">Tìm trường hoặc ngành</span><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#939baa]" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm trường, ngành học, mã trường…" className="h-10 w-full rounded-lg border border-[#e3e6eb] bg-[#fbfbfc] pl-9 pr-3 text-sm outline-none focus:border-[#bd1e46]" data-testid="input-admissions-search" /></label>
    <label><span className="sr-only">Lọc theo tỉnh thành</span><select value={province} onChange={(e) => setProvince(e.target.value)} className="h-10 w-full rounded-lg border border-[#e3e6eb] bg-[#fbfbfc] px-3 text-sm text-[#37435a] outline-none focus:border-[#bd1e46]" data-testid="select-admissions-province"><option value="">Tất cả tỉnh / thành</option>{provinces.map((item) => <option key={item}>{item}</option>)}</select></label>
    {setProgram && <label><span className="sr-only">Lọc ngành học</span><select value={program} onChange={(e) => setProgram(e.target.value)} className="h-10 w-full rounded-lg border border-[#e3e6eb] bg-[#fbfbfc] px-3 text-sm text-[#37435a] outline-none focus:border-[#bd1e46]" data-testid="select-admissions-program"><option value="">Tất cả ngành</option>{[...new Set(admissionsDemoUniversities.flatMap((s) => s.programs.map((p) => p.name)))].sort().map((item) => <option key={item}>{item}</option>)}</select></label>}
    {setCombo && <label><span className="sr-only">Lọc tổ hợp</span><select value={combo} onChange={(e) => setCombo(e.target.value)} className="h-10 w-full rounded-lg border border-[#e3e6eb] bg-[#fbfbfc] px-3 text-sm text-[#37435a] outline-none focus:border-[#bd1e46]" data-testid="select-admissions-combination"><option value="">Tất cả tổ hợp</option>{[...new Set(admissionsDemoUniversities.flatMap((s) => s.programs.flatMap((p) => p.combinations)))].sort().map((item) => <option key={item}>{item}</option>)}</select></label>}
  </div>;
}

function SchoolCard({ school }: { school: DemoUniversity }) {
  return <article className="group rounded-xl border border-[#e5e8ed] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#e8b9c7] hover:shadow-[0_12px_28px_-20px_rgba(79,24,43,.3)]" data-testid={`card-school-${school.id}`}>
    <div className="flex items-start justify-between gap-3"><BrandAvatar name={school.name} kind="school" className="h-14 w-14" /><DemoTag /></div>
    <SchoolLink school={school}><SchoolCover name={school.name} className="mt-4 aspect-[16/9]" /></SchoolLink>
    <SchoolLink school={school}><h2 className="mt-4 text-lg font-bold leading-snug text-[#1d2940] group-hover:text-[#b61e45]">{school.name}</h2></SchoolLink>
    <p className="mt-1 text-xs text-[#778195]">{school.province} · {school.region} · {school.ownership}</p>
    <p className="mt-3 line-clamp-2 text-sm leading-6 text-[#667286]">{school.description}</p>
    <div className="mt-4 flex items-center justify-between border-t border-[#edf0f3] pt-3"><span className="text-xs text-[#788397]">{school.programs.length} ngành minh họa</span><SchoolLink school={school}><span className="inline-flex items-center gap-1 text-xs font-bold text-[#b61e45]">Xem tuyển sinh <ArrowRight className="h-3.5 w-3.5" /></span></SchoolLink></div>
  </article>;
}

function SchoolDirectory({ title = "Khám phá 50 trường đại học", eyebrow = "Danh bạ trường", description = "Tìm hiểu hồ sơ và thông tin tuyển sinh minh họa của các trường trên toàn quốc." }: { title?: string; eyebrow?: string; description?: string }) {
  const [search, setSearch] = useState(""); const [province, setProvince] = useState(""); const [page, setPage] = useState(1);
  const filtered = useMemo(() => admissionsDemoUniversities.filter((school) => (!province || school.province === province) && `${school.name} ${school.shortCode} ${school.description}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi"))), [search, province]);
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)); const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return <DemoShell title={title} eyebrow={eyebrow} description={description}>
    <FilterBar search={search} setSearch={(value) => { setSearch(value); setPage(1); }} province={province} setProvince={(value) => { setProvince(value); setPage(1); }} />
    <p className="mb-3 text-xs text-[#778195]" data-testid="text-school-result-count">Hiển thị {visible.length} / {filtered.length} trường phù hợp · 50 trường trong bộ dữ liệu minh họa</p>
    {visible.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visible.map((school) => <SchoolCard key={school.id} school={school} />)}</div> : <EmptyResult />}
    <Pager page={page} pages={pages} onPage={setPage} />
  </DemoShell>;
}

function EmptyResult() { return <div className="rounded-xl border border-dashed border-[#d9dee6] bg-white px-6 py-14 text-center"><Search className="mx-auto h-7 w-7 text-[#9ba4b3]" /><p className="mt-3 font-semibold text-[#38465b]">Chưa có kết quả phù hợp</p><p className="mt-1 text-sm text-[#778195]">Thử từ khóa hoặc bộ lọc khác.</p></div>; }

function SchoolDetail({ school }: { school: DemoUniversity }) {
  return <DemoShell title={school.name} eyebrow={`${school.shortCode} · ${school.province}`} description={school.description}>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><ReturnLink /><DemoTag /></div>
    <UniversityDetail school={school} />
  </DemoShell>;
}

function ProgramListing({ mode }: { mode: "major" | "program" | "combo" | "quota" | "floor" | "cutoff" }) {
  const [search, setSearch] = useState(""); const [province, setProvince] = useState(""); const [program, setProgram] = useState(""); const [combo, setCombo] = useState(""); const [page, setPage] = useState(1);
  const config = {
    major: ["Ngành học đang tuyển sinh", "Ngành học", "Khám phá ngành đào tạo tại 50 trường và lọc theo tỉnh thành."],
    program: ["Chương trình đào tạo", "Chương trình", "So sánh bậc học, thời gian đào tạo và tổ hợp xét tuyển trong bộ dữ liệu minh họa."],
    combo: ["Tổ hợp xét tuyển", "Tổ hợp môn", "Tra cứu tổ hợp môn được gắn với từng chương trình minh họa."],
    quota: ["Chỉ tiêu tuyển sinh", "Chỉ tiêu", "Tham khảo chỉ tiêu giả lập theo ngành và trường."],
    floor: ["Điểm sàn tham khảo", "Điểm sàn", "Các mức điểm sàn trong dữ liệu demo — không phải ngưỡng do trường công bố."],
    cutoff: ["Điểm chuẩn tham khảo", "Điểm chuẩn", "Điểm chuẩn giả lập theo ngành và tổ hợp, chỉ nhằm minh họa bộ lọc."],
  }[mode];
  const rows = admissionsDemoUniversities.flatMap((school) => school.programs.map((item) => ({ school, item }))).filter(({ school, item }) => (!province || school.province === province) && (!program || item.name === program) && (!combo || item.combinations.includes(combo)) && `${school.name} ${school.shortCode} ${item.name} ${item.combinations.join(" ")}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")));
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE)); const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return <DemoShell title={config[0]} eyebrow={config[1]} description={config[2]}>
    <FilterBar search={search} setSearch={(v) => { setSearch(v); setPage(1); }} province={province} setProvince={(v) => { setProvince(v); setPage(1); }} setProgram={(v) => { setProgram(v); setPage(1); }} program={program} setCombo={(v) => { setCombo(v); setPage(1); }} combo={combo} />
    <div className="overflow-hidden rounded-xl border border-[#e5e8ed] bg-white">
      <div className="flex items-center justify-between border-b border-[#edf0f3] px-4 py-3"><p className="text-xs font-semibold text-[#536076]"><SlidersHorizontal className="mr-1.5 inline h-3.5 w-3.5" />{rows.length} chương trình phù hợp trên 50 trường</p><DemoTag /></div>
      <ul className="divide-y divide-[#edf0f3] md:hidden">{visible.map(({ school, item }) => <li key={`${school.id}-${item.id}`} className="p-4">
        <SchoolLink school={school}><span className="text-xs">{school.name}</span></SchoolLink>
        <p className="mt-0.5 text-[15px] font-bold text-[#26334a]">{item.name}</p>
        <p className="mt-1 text-xs leading-5 text-[#5f6c81]">{item.degree} · {item.durationYears} năm · Tổ hợp {item.combinations.join(", ")}</p>
        <dl className="mt-3 grid grid-cols-3 gap-2 text-center">{([["Chỉ tiêu", item.quota, false], ["Điểm sàn", item.floorScore.toFixed(2), false], ["Điểm chuẩn", item.cutoffScore.toFixed(2), true]] as const).map(([label, value, strong]) => <div key={label} className={`rounded-lg py-2 ${strong ? "bg-[#fdf0f3]" : "bg-[#f6f7f9]"}`}><dt className="text-[11px] text-[#667085]">{label}</dt><dd className={`text-sm font-bold tabular-nums ${strong ? "text-[#bd1e46]" : "text-[#26334a]"}`}>{value}</dd></div>)}</dl>
        <p className="mt-2 text-xs text-[#5f6c81]">Học phí/năm: <span className="font-semibold text-[#26334a]">{formatMoney(item.tuitionAnnualVnd)}</span></p>
      </li>)}</ul>
      <div className="hidden overflow-x-auto md:block"><table className="w-full min-w-[760px] text-left text-sm"><thead className="bg-[#fafafb] text-[11px] uppercase tracking-wide text-[#7a8494]"><tr><th className="px-4 py-3">Trường / ngành</th><th className="px-4 py-3">Bậc · thời gian</th><th className="px-4 py-3">Tổ hợp</th><th className="px-4 py-3">Chỉ tiêu</th><th className="px-4 py-3">Điểm sàn</th><th className="px-4 py-3">Điểm chuẩn</th><th className="px-4 py-3">Học phí/năm</th></tr></thead><tbody className="divide-y divide-[#edf0f3]">{visible.map(({ school, item }) => <tr key={`${school.id}-${item.id}`} className="hover:bg-[#fdfafb]" data-testid={`row-program-${school.id}-${item.id}`}><td className="px-4 py-3"><SchoolLink school={school}><span className="block text-xs">{school.name}</span></SchoolLink><span className="mt-1 block font-semibold text-[#26334a]">{item.name}</span></td><td className="px-4 py-3 text-xs text-[#5f6c81]">{item.degree}<br />{item.durationYears} năm</td><td className="px-4 py-3 text-xs text-[#5f6c81]">{item.combinations.join(", ")}</td><td className="px-4 py-3 tabular-nums text-[#39465c]">{item.quota}</td><td className="px-4 py-3 tabular-nums text-[#39465c]">{item.floorScore.toFixed(2)}</td><td className="px-4 py-3 font-semibold tabular-nums text-[#b61e45]">{item.cutoffScore.toFixed(2)}</td><td className="px-4 py-3 text-xs text-[#5f6c81]">{formatMoney(item.tuitionAnnualVnd)}</td></tr>)}</tbody></table></div>
    </div>
    <Pager page={page} pages={pages} onPage={setPage} />
  </DemoShell>;
}

function MethodsPage() {
  const rows = admissionsDemoUniversities.flatMap((school) => school.methods.map((method) => ({ school, method })));
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return <DemoShell title="Phương thức xét tuyển" eyebrow="Phương thức" description="Khám phá các cách thức tuyển sinh minh họa và điều kiện áp dụng theo từng trường.">
    <p className="mb-3 text-xs text-[#778195]">{rows.length} phương thức trên toàn bộ 50 trường</p>
    <div className="grid gap-4 md:grid-cols-2">{visible.map(({ school, method }) => <article key={`${school.id}-${method.id}`} className="rounded-xl border border-[#e5e8ed] bg-white p-5" data-testid={`card-method-${school.id}-${method.id}`}><div className="flex items-start justify-between gap-3"><div><SchoolLink school={school}><span className="text-xs">{school.name}</span></SchoolLink><h2 className="mt-2 font-bold text-[#26334a]">{method.name}</h2></div><DemoTag /></div><p className="mt-2 text-sm leading-6 text-[#697488]">{method.description}</p><div className="mt-4 grid grid-cols-2 gap-3 border-t border-[#edf0f3] pt-3 text-xs"><p className="text-[#758095]">Điều kiện<span className="mt-1 block font-medium text-[#39465c]">{method.eligibility}</span></p><p className="text-[#758095]">Tỷ trọng / chỉ tiêu<span className="mt-1 block font-medium text-[#39465c]">{method.weightPercent}% · {method.quota}</span></p></div></article>)}</div>
    <Pager page={page} pages={pages} onPage={setPage} />
  </DemoShell>;
}

function CalendarPage() {
  const rows = admissionsDemoUniversities.flatMap((school) => school.calendar.map((event) => ({ school, event }))).sort((a, b) => a.event.startDate.localeCompare(b.event.startDate));
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return <DemoShell title="Lịch tuyển sinh 2026" eyebrow="Mốc thời gian" description="Các mốc lịch tuyển sinh mô phỏng theo từng trường. Hãy kiểm tra thông báo chính thức trước khi lên kế hoạch.">
    <p className="mb-3 text-xs text-[#778195]">{rows.length} mốc thời gian trên 50 trường</p>
    <div className="space-y-3">{visible.map(({ school, event }) => <article key={`${school.id}-${event.id}`} className="grid gap-3 rounded-xl border border-[#e5e8ed] bg-white p-4 sm:grid-cols-[160px_1fr_auto] sm:items-center" data-testid={`card-calendar-${school.id}-${event.id}`}><div className="flex items-center gap-2 text-sm font-bold text-[#b61e45]"><CalendarDays className="h-4 w-4" />{shortDate(event.startDate)} – {shortDate(event.endDate)}</div><div><h2 className="font-semibold text-[#29364c]">{event.label}</h2><p className="mt-1 text-xs leading-5 text-[#758095]">{event.description}</p></div><SchoolLink school={school}><span className="text-xs">{school.shortCode} · {school.province}</span></SchoolLink></article>)}</div>
    <Pager page={page} pages={pages} onPage={setPage} />
  </DemoShell>;
}

function ScholarshipPage() {
  const rows = admissionsDemoUniversities.flatMap((school) => school.scholarships.map((scholarship) => ({ school, scholarship })));
  const [page, setPage] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return <DemoShell title="Học bổng đầu vào" eyebrow="Học bổng" description="Xem các ví dụ về hỗ trợ tài chính dành cho tân sinh viên trong bộ dữ liệu minh họa.">
    <p className="mb-3 text-xs text-[#778195]">{rows.length} cơ hội học bổng minh họa</p>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{visible.map(({ school, scholarship }) => <article key={`${school.id}-${scholarship.id}`} className="rounded-xl border border-[#e5e8ed] bg-white p-5" data-testid={`card-scholarship-${school.id}-${scholarship.id}`}><div className="flex items-start justify-between gap-2"><span className="rounded-lg bg-[#f8edf0] p-2 text-[#b61e45]"><GraduationCap className="h-5 w-5" /></span><DemoTag /></div><h2 className="mt-4 font-bold text-[#29364c]">{scholarship.title}</h2><p className="mt-1 text-xs text-[#768195]"><SchoolLink school={school}>{school.name}</SchoolLink></p><p className="mt-4 font-display text-xl font-extrabold tracking-tight text-[#b61e45]">{formatMoney(scholarship.amountVnd)}</p><p className="mt-2 text-xs leading-5 text-[#697488]">Điều kiện minh họa: {scholarship.condition}</p></article>)}</div>
    <Pager page={page} pages={pages} onPage={setPage} />
  </DemoShell>;
}

function ConversionPage() {
  const [value, setValue] = useState(""); const raw = Number(value); const found = admissionsDemoUniversities.flatMap((school) => school.conversion.rows.map((row) => ({ school, method: school.conversion.method, ...row }))).find((row) => Number(value) === row.source);
  const valid = value.trim() !== "" && Number.isFinite(raw);
  return <DemoShell title="Quy đổi điểm minh họa" eyebrow="Công cụ tham khảo" description="Tìm dòng quy đổi trùng khớp chính xác trong bảng giả lập. Không nội suy hoặc tự suy diễn giá trị chưa có trong dữ liệu.">
    <div className="grid gap-5 lg:grid-cols-[.8fr_1.2fr]"><section className="rounded-xl border border-[#e5e8ed] bg-white p-5 sm:p-7"><label htmlFor="conversion-score" className="text-sm font-bold text-[#29364c]">Điểm nguồn cần tra</label><input id="conversion-score" type="number" step="any" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Ví dụ: 24.5" className="mt-2 h-12 w-full rounded-lg border border-[#dfe3e9] px-3 text-lg outline-none focus:border-[#bd1e46]" data-testid="input-conversion-score" /><p className="mt-2 text-xs leading-5 text-[#778195]">Chỉ khớp số điểm có trong bảng; không có dòng phù hợp sẽ hiện rõ “chưa ước tính”.</p>
      {valid && (found ? <div className="mt-5 rounded-xl bg-[#f8edf0] p-4" data-testid="conversion-exact-result"><p className="text-xs font-semibold text-[#8c2845]">Dòng khớp chính xác · minh họa</p><p className="mt-2 font-display text-2xl font-extrabold text-[#a71c41]">{found.source} → {found.target}</p><p className="mt-2 text-xs text-[#6d5360]">{found.method} · <SchoolLink school={found.school}>{found.school.name}</SchoolLink></p></div> : <div className="mt-5 rounded-xl border border-[#ead9d3] bg-[#fff8f4] p-4 text-sm text-[#7d4d3d]" data-testid="conversion-not-estimated">Chưa ước tính: không tìm thấy dòng quy đổi trùng khớp chính xác trong dữ liệu minh họa.</div>)}</section>
      <section className="overflow-hidden rounded-xl border border-[#e5e8ed] bg-white"><div className="flex items-center justify-between border-b border-[#edf0f3] px-4 py-3"><h2 className="font-bold text-[#29364c]">Các dòng quy đổi có sẵn</h2><DemoTag /></div><div className="max-h-[440px] overflow-auto"><table className="w-full text-left text-sm"><thead className="sticky top-0 bg-[#fafafb] text-xs text-[#778195]"><tr><th className="px-4 py-3">Trường</th><th className="px-4 py-3">Điểm nguồn</th><th className="px-4 py-3">Điểm đích</th><th className="px-4 py-3">Thang điểm</th></tr></thead><tbody className="divide-y divide-[#edf0f3]">{admissionsDemoUniversities.flatMap((school) => school.conversion.rows.map((row, i) => <tr key={`${school.id}-${i}`}><td className="px-4 py-3 text-xs"><SchoolLink school={school}>{school.shortCode}</SchoolLink></td><td className="px-4 py-3 tabular-nums">{row.source}</td><td className="px-4 py-3 font-semibold tabular-nums text-[#b61e45]">{row.target}</td><td className="px-4 py-3 text-xs text-[#778195]">{school.conversion.sourceScale} → {school.conversion.targetScale}</td></tr>))}</tbody></table></div></section></div>
  </DemoShell>;
}

function NewsListing() {
  const rows = admissionsDemoUniversities.map((school) => ({ school, article: school.news })).sort((a, b) => b.article.date.localeCompare(a.article.date));
  const [search, setSearch] = useState(""); const [province, setProvince] = useState(""); const [page, setPage] = useState(1);
  const filtered = rows.filter(({ school, article }) => (!province || school.province === province) && `${school.name} ${article.title} ${article.summary}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")));
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE)); const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return <DemoShell title="Tin tuyển sinh từ 50 trường" eyebrow="Tin tuyển sinh" description="Mỗi trường có một bài viết minh họa trong bộ dữ liệu giả lập. Đây không phải tin đã xác nhận từ nhà trường.">
    <FilterBar search={search} setSearch={(v) => { setSearch(v); setPage(1); }} province={province} setProvince={(v) => { setProvince(v); setPage(1); }} />
    <p className="mb-3 text-xs text-[#778195]" data-testid="text-news-count">50 bài minh họa trong bộ dữ liệu · {filtered.length} phù hợp với bộ lọc · {visible.length} bài trên trang này</p>
    <div className="grid gap-4 lg:grid-cols-2">{visible.map(({ school, article }) => <Link key={school.id} href={`/tin-tuyen-sinh/${school.id}`} className="group rounded-xl border border-[#e5e8ed] bg-white p-5 hover:border-[#e8b9c7] hover:shadow-sm" data-testid={`card-news-${school.id}`}><div className="flex items-center justify-between gap-3"><span className="text-xs font-semibold text-[#bd1e46]">{school.shortCode} · {school.province}</span><DemoTag /></div><h2 className="mt-3 text-lg font-bold leading-snug text-[#29364c] group-hover:text-[#b61e45]">{article.title}</h2><p className="mt-2 text-sm leading-6 text-[#697488]">{article.summary}</p><div className="mt-4 flex items-center justify-between border-t border-[#edf0f3] pt-3 text-xs text-[#7a8494]"><span>{shortDate(article.date)} · {school.name}</span><span className="font-bold text-[#b61e45]">Đọc bài <ArrowRight className="inline h-3.5 w-3.5" /></span></div></Link>)}</div>
    {!visible.length && <EmptyResult />}<Pager page={page} pages={pages} onPage={setPage} />
  </DemoShell>;
}

function NewsDetail({ school }: { school: DemoUniversity }) {
  const article = school.news;
  return <DemoShell title={article.title} eyebrow={`Tin tuyển sinh · ${school.shortCode}`} description={article.summary}>
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><ReturnLink href="/tin-tuyen-sinh" label="Quay lại tin tuyển sinh" /><DemoTag /></div>
    <article className="mx-auto max-w-3xl rounded-xl border border-[#e5e8ed] bg-white px-5 py-7 sm:px-10 sm:py-10"><div className="flex items-center gap-2 text-xs text-[#778195]"><BookOpen className="h-4 w-4 text-[#bd1e46]" />{school.name} · {shortDate(article.date)}</div><p className="mt-5 text-base font-medium leading-7 text-[#46536a]">{article.summary}</p><div className="prose prose-slate mt-6 max-w-none"><div className="mb-6 rounded-lg border border-[#f0d9ad] bg-[#fff8e9] p-3 text-xs leading-5 text-[#765f35]">Nội dung giả lập để minh họa, không phải thông báo chính thức. Vui lòng kiểm tra thông tin trực tiếp với trường.</div>{article.paragraphs.map((paragraph, index) => <p key={index} className="mt-4 text-sm leading-7 text-[#566378]">{paragraph}</p>)}</div><div className="mt-8 border-t border-[#edf0f3] pt-5"><SchoolLink school={school}><span className="inline-flex items-center gap-2 text-sm">Xem hồ sơ trường <ArrowRight className="h-4 w-4" /></span></SchoolLink></div></article>
  </DemoShell>;
}

function MethodsPageRoute({ location }: { location: string }) {
  if (location === "/tuyen-sinh/phuong-thuc") return <MethodsPage />;
  if (location === "/tuyen-sinh/to-hop") return <ProgramListing mode="combo" />;
  if (location === "/tuyen-sinh/chi-tieu") return <ProgramListing mode="quota" />;
  if (location === "/diem-san") return <ProgramListing mode="floor" />;
  if (location === "/diem-chuan" || location === "/so-sanh/diem-chuan") return <ProgramListing mode="cutoff" />;
  if (location === "/tuyen-sinh/lich") return <CalendarPage />;
  if (location === "/hoc-bong") return <ScholarshipPage />;
  if (location === "/quy-doi-diem") return <ConversionPage />;
  return <NewsListing />;
}

export default function AdmissionsDemoPage() {
  const [location] = useLocation();
  const clean = location.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
  const segments = clean.split("/").filter(Boolean);
  const id = segments.length === 2 && /^demo-\d{3}$/.test(segments[1]) ? segments[1] : "";
  const school = id ? getDemoUniversity(id) : undefined;

  let content;
  if (school && (segments[0] === "truong-hoc" || segments[0] === "tuyen-sinh")) content = <SchoolDetail school={school} />;
  else if (school && segments[0] === "tin-tuyen-sinh") content = <NewsDetail school={school} />;
  else if (clean === "/truong-hoc") content = <SchoolDirectory />;
  else if (clean === "/nganh-hoc") content = <ProgramListing mode="major" />;
  else if (clean === "/chuong-trinh") content = <ProgramListing mode="program" />;
  else if (clean === "/tuyen-sinh") content = <SchoolDirectory title="Thông tin tuyển sinh 2026" eyebrow="Tuyển sinh" description="Tra cứu chương trình tuyển sinh minh họa từ 50 trường đại học." />;
  else if (clean === "/so-sanh/diem-chuan") content = <ProgramListing mode="cutoff" />;
  else content = <MethodsPageRoute location={clean} />;

  if (id && !school) content = <DemoShell title="Không tìm thấy hồ sơ minh họa" eyebrow="Không có dữ liệu" description="Mã trường này không thuộc bộ dữ liệu demo."><ReturnLink /><p className="mt-6 text-sm text-[#687488]">Vui lòng quay lại danh sách 50 trường.</p></DemoShell>;
  return <PublicLayout>{content}</PublicLayout>;
}

export { isAdmissionsDemoPath };