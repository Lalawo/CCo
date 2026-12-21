import type { ReactNode } from "react";
import { Link } from "wouter";
import { ArrowRight, CalendarDays, GraduationCap, Wallet } from "lucide-react";
import { admissionsDemoYear, type DemoUniversity } from "@/data/admissions-demo";
import { DemoTag } from "./DemoChrome";

const money = (amount: number) => new Intl.NumberFormat("vi-VN").format(amount) + " ₫";
const date = (value: string) => new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "long", year: "numeric" }).format(new Date(value));

export default function UniversityDetail({ school }: { school: DemoUniversity }) {
  const news = school.news;
  return <div className="space-y-5">
    <section className="rounded-xl border border-[#e5e8ed] bg-white p-5 sm:p-7" data-testid={`school-detail-overview-${school.id}`}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div><p className="text-xs font-bold uppercase tracking-wider text-[#bd1e46]">Hồ sơ tuyển sinh · {admissionsDemoYear}</p><h2 className="mt-2 text-xl font-bold text-[#202d43]">{school.name}</h2><p className="mt-2 max-w-3xl text-sm leading-6 text-[#697488]">{school.description}</p></div><DemoTag />
      </div>
      <div className="mt-5 grid gap-3 border-t border-[#edf0f3] pt-4 text-sm sm:grid-cols-3">
        <Fact label="Mã trường minh họa" value={school.shortCode} /><Fact label="Địa điểm" value={`${school.province} · ${school.region}`} /><Fact label="Loại hình" value={school.ownership} />
      </div>
    </section>

    <section className="overflow-hidden rounded-xl border border-[#e5e8ed] bg-white" data-testid={`school-detail-programs-${school.id}`}>
      <SectionHeader icon={<GraduationCap className="h-4 w-4" />} title="Chương trình & chỉ tiêu" count={`${school.programs.length} ngành`} />
      <div className="overflow-x-auto"><table className="w-full min-w-[800px] text-left text-sm"><thead className="bg-[#fafafb] text-[11px] uppercase tracking-wide text-[#7a8494]"><tr><th className="px-4 py-3">Ngành / chương trình</th><th className="px-4 py-3">Bậc, thời gian</th><th className="px-4 py-3">Tổ hợp</th><th className="px-4 py-3">Chỉ tiêu</th><th className="px-4 py-3">Điểm sàn</th><th className="px-4 py-3">Điểm chuẩn</th><th className="px-4 py-3">Học phí/năm</th></tr></thead><tbody className="divide-y divide-[#edf0f3]">{school.programs.map((program) => <tr key={program.id}><td className="px-4 py-3 font-semibold text-[#2c394f]">{program.name}<span className="mt-1 block text-[10px] font-normal uppercase tracking-wide text-[#9a8290]">Minh họa · chưa xác minh</span></td><td className="px-4 py-3 text-xs text-[#5f6c81]">{program.degree}<br />{program.durationYears} năm</td><td className="px-4 py-3 text-xs text-[#5f6c81]">{program.combinations.join(", ")}</td><td className="px-4 py-3 tabular-nums">{program.quota}</td><td className="px-4 py-3 tabular-nums">{program.floorScore.toFixed(2)}</td><td className="px-4 py-3 font-semibold tabular-nums text-[#b61e45]">{program.cutoffScore.toFixed(2)}</td><td className="px-4 py-3 text-xs">{money(program.tuitionAnnualVnd)}</td></tr>)}</tbody></table></div>
    </section>

    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-xl border border-[#e5e8ed] bg-white p-5" data-testid={`school-detail-methods-${school.id}`}>
        <SectionHeader icon={<GraduationCap className="h-4 w-4" />} title="Phương thức xét tuyển" count={`${school.methods.length} phương thức`} />
        <div className="mt-3 divide-y divide-[#edf0f3]">{school.methods.map((method) => <article key={method.id} className="py-4"><div className="flex justify-between gap-2"><h3 className="text-sm font-bold text-[#2e3b51]">{method.name}</h3><span className="whitespace-nowrap text-xs font-semibold text-[#b61e45]">{method.weightPercent}% · {method.quota} chỉ tiêu</span></div><p className="mt-2 text-xs leading-5 text-[#697488]">{method.description}</p><p className="mt-2 text-xs text-[#697488]"><b className="text-[#46536a]">Điều kiện:</b> {method.eligibility}</p></article>)}</div>
      </section>
      <section className="rounded-xl border border-[#e5e8ed] bg-white p-5" data-testid={`school-detail-calendar-${school.id}`}>
        <SectionHeader icon={<CalendarDays className="h-4 w-4" />} title="Lịch tuyển sinh" count={`${school.calendar.length} mốc`} />
        <div className="mt-4 space-y-4">{school.calendar.map((event, index) => <div key={event.id} className="relative pl-5"><span className="absolute left-0 top-1.5 h-2.5 w-2.5 rounded-full bg-[#bd1e46]" />{index < school.calendar.length - 1 && <span className="absolute bottom-[-18px] left-[4px] top-4 w-px bg-[#ecd5dc]" />}<h3 className="text-sm font-bold text-[#2e3b51]">{event.label}</h3><p className="mt-1 text-xs font-semibold text-[#b61e45]">{date(event.startDate)} – {date(event.endDate)}</p><p className="mt-1 text-xs leading-5 text-[#697488]">{event.description}</p></div>)}</div>
      </section>
    </div>

    <div className="grid gap-5 lg:grid-cols-2">
      <section className="rounded-xl border border-[#e5e8ed] bg-white p-5" data-testid={`school-detail-scholarships-${school.id}`}>
        <SectionHeader icon={<Wallet className="h-4 w-4" />} title="Học bổng đầu vào" count={`${school.scholarships.length} chính sách`} />
        <div className="mt-3 divide-y divide-[#edf0f3]">{school.scholarships.map((item) => <article key={item.id} className="py-4"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-bold text-[#2e3b51]">{item.title}</h3><span className="font-display text-lg font-extrabold text-[#b61e45]">{money(item.amountVnd)}</span></div><p className="mt-2 text-xs leading-5 text-[#697488]"><b className="text-[#46536a]">Điều kiện minh họa:</b> {item.condition}</p></article>)}</div>
      </section>
      <section className="rounded-xl border border-[#e5e8ed] bg-white p-5" data-testid={`school-detail-conversion-${school.id}`}>
        <SectionHeader icon={<span className="text-xs font-extrabold">⇄</span>} title="Bảng quy đổi điểm" count={school.conversion.method} />
        <p className="mt-2 text-xs text-[#697488]">Thang nguồn {school.conversion.sourceScale} → thang đích {school.conversion.targetScale}. Chỉ dùng các dòng khớp chính xác; không nội suy.</p>
        <div className="mt-3 overflow-hidden rounded-lg border border-[#edf0f3]"><table className="w-full text-left text-sm"><thead className="bg-[#fafafb] text-xs text-[#778195]"><tr><th className="px-3 py-2">Điểm nguồn</th><th className="px-3 py-2">Điểm đích</th><th className="px-3 py-2">Nhãn dữ liệu</th></tr></thead><tbody className="divide-y divide-[#edf0f3]">{school.conversion.rows.map((row, index) => <tr key={index}><td className="px-3 py-2 tabular-nums">{row.source}</td><td className="px-3 py-2 font-semibold tabular-nums text-[#b61e45]">{row.target}</td><td className="px-3 py-2 text-[10px] font-semibold text-[#8b641e]">MINH HỌA</td></tr>)}</tbody></table></div>
      </section>
    </div>

    <Link href={`/tin-tuyen-sinh/${school.id}`} className="group block rounded-xl border border-[#e5e8ed] bg-white p-5 transition hover:border-[#e8b9c7]" data-testid={`link-school-news-${school.id}`}>
      <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-[#b61e45]">Bài viết tuyển sinh minh họa · {date(news.date)}</p><h2 className="mt-2 text-lg font-bold text-[#28354b] group-hover:text-[#b61e45]">{news.title}</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-[#697488]">{news.summary}</p></div><span className="inline-flex items-center gap-1 text-sm font-bold text-[#b61e45]">Đọc bài viết <ArrowRight className="h-4 w-4" /></span></div>
    </Link>
  </div>;
}

function Fact({ label, value }: { label: string; value: string }) {
  return <p className="text-xs text-[#7a8494]">{label}<span className="mt-1 block font-semibold text-[#39465c]">{value}</span></p>;
}

function SectionHeader({ icon, title, count }: { icon: ReactNode; title: string; count: string }) {
  return <div className="flex items-center justify-between gap-3 border-b border-[#edf0f3] pb-3"><h2 className="flex items-center gap-2 font-bold text-[#29364c]">{icon}{title}</h2><span className="shrink-0 rounded-full bg-[#f8edf0] px-2 py-1 text-[10px] font-bold text-[#a52245]">{count} · DEMO</span></div>;
}