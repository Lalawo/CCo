import { useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Award, Briefcase, Building2, Compass, Sparkles, Wrench } from "lucide-react";
import { COMPASS_FIELDS } from "@/data/tools/compass";
import { HOLLAND_PROFILES } from "@/data/tools/holland";
import { QUIZZES, quizPath, TOOL_CARDS } from "@/data/tools";
import { Card, Notice, ToolPage } from "./ToolLayout";

export function ToolsHubPage() {
  return (
    <ToolPage
      title="Công cụ hữu ích cho người đi làm"
      description="Tính lương, bảo hiểm theo quy định mới nhất, khám phá bản thân qua các bài trắc nghiệm và tìm hiểu lộ trình nghề nghiệp. Tất cả miễn phí trên CareerConnect."
      crumbs={[]}
    >
      <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3" data-testid="tool-cards">
        {TOOL_CARDS.map(tool => (
          <Link key={tool.id} href={tool.href} className="cc-card cc-card-hover group relative flex flex-col overflow-hidden p-4 sm:p-6" data-testid={`tool-card-${tool.id}`}>
            <span aria-hidden className="absolute -right-10 -top-10 h-28 w-28 rounded-full bg-gradient-to-br from-[#fbdbe3] to-transparent transition duration-500 group-hover:scale-150" /><span className="relative w-fit rounded-full bg-[#f8f0f2] px-2.5 py-1 text-[11px] font-bold text-[#bd1e46]">{tool.badge}</span>
            <h2 className="mt-2 text-[15px] sm:mt-3 font-bold text-[#172235] group-hover:text-[#bd1e46]">{tool.label}</h2>
            <p className="mt-1 flex-1 text-[13px] leading-5 text-[#5b6577] sm:mt-1.5 sm:leading-6">{tool.description}</p>
            <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[#bd1e46] sm:mt-4">Sử dụng <ArrowRight className="h-3.5 w-3.5" /></span>
          </Link>
        ))}
      </div>
      <h2 className="mt-10 font-display text-lg font-extrabold text-[#172235]">Bài trắc nghiệm</h2>
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {QUIZZES.map(q => (
          <Link key={q.slug} href={quizPath(q.slug)} className="cc-card cc-card-hover p-4 text-center">
            <p className="cc-accent text-2xl text-[#bd1e46]">{q.menuLabel}</p>
            <p className="mt-1 text-[11px] text-[#7a8495]">{q.items.length} câu · {q.minutes} phút</p>
          </Link>
        ))}
      </div>
    </ToolPage>
  );
}

export function CareerCompassPage() {
  const [slug, setSlug] = useState(() => new URLSearchParams(window.location.search).get("khoi") ?? COMPASS_FIELDS[0].slug);
  const field = COMPASS_FIELDS.find(f => f.slug === slug) ?? COMPASS_FIELDS[0];
  return (
    <ToolPage
      title="La bàn hướng nghiệp"
      description="Chọn khối ngành bạn đang học hoặc quan tâm để xem các vị trí công việc phổ biến, nơi làm việc, lộ trình thăng tiến và kỹ năng cần chuẩn bị."
      crumbs={[{ label: "La bàn hướng nghiệp" }]}
    >
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <Card className="h-fit">
          <label className="block text-xs font-semibold text-[#39445a] lg:hidden">Chọn khối ngành
            <select className="mt-1 w-full rounded-md border border-[#dfe2e9] px-3 py-2 text-sm" value={slug} onChange={e => setSlug(e.target.value)} data-testid="select-compass-field">
              {COMPASS_FIELDS.map(f => <option key={f.slug} value={f.slug}>{f.name}</option>)}
            </select>
          </label>
          <p className="hidden text-xs font-bold uppercase tracking-wide text-[#7a8495] lg:block">Khối ngành</p>
          <div className="mt-2 hidden space-y-1 lg:block">
            {COMPASS_FIELDS.map(f => (
              <button key={f.slug} type="button" onClick={() => setSlug(f.slug)} className={`w-full rounded-md px-3 py-2 text-left text-[13px] font-semibold transition ${f.slug === slug ? "bg-[#f8f0f2] text-[#bd1e46]" : "text-[#39445a] hover:bg-[#f5f6f8]"}`} data-testid={`compass-field-${f.slug}`}>{f.name}</button>
            ))}
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f8f0f2] text-[#bd1e46]"><Compass className="h-5 w-5" /></span>
              <div>
                <h2 className="font-display text-xl font-extrabold text-[#172235]" data-testid="compass-field-name">{field.name}</h2>
                <p className="mt-1 text-[13px] leading-6 text-[#4a556b]">{field.intro}</p>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-2">{field.majors.map(m => <span key={m} className="rounded-full bg-[#f5f6f8] px-3 py-1 text-xs text-[#39445a]">{m}</span>)}</div>
            <p className="mt-4 text-xs text-[#5b6577]">Nhóm sở thích Holland thường gặp: <b className="text-[#172235]">{field.holland}</b> ({field.holland.split("").map(c => HOLLAND_PROFILES[c].name).join(", ")}). <Link href={quizPath("holland")} className="font-semibold text-[#bd1e46]">Làm trắc nghiệm Holland</Link> để so sánh.</p>
          </Card>

          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#172235]"><Briefcase className="h-4 w-4 text-[#bd1e46]" />Vị trí công việc phổ biến</h3>
              <ul className="mt-3 space-y-1.5 text-[13px] text-[#4a556b]">{field.roles.map(r => <li key={r}>• {r}</li>)}</ul>
            </Card>
            <Card>
              <h3 className="flex items-center gap-2 text-sm font-bold text-[#172235]"><Building2 className="h-4 w-4 text-[#bd1e46]" />Nơi làm việc</h3>
              <ul className="mt-3 space-y-1.5 text-[13px] text-[#4a556b]">{field.employers.map(r => <li key={r}>• {r}</li>)}</ul>
            </Card>
          </div>

          <Card>
            <h3 className="text-sm font-bold text-[#172235]">Lộ trình thăng tiến tham khảo</h3>
            <ol className="mt-4 grid gap-4 md:grid-cols-3">
              {field.path.map((s, i) => (
                <li key={s.stage} className="relative rounded-lg border border-[#eef0f4] p-4">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#bd1e46] text-xs font-bold text-white">{i + 1}</span>
                  <p className="mt-2 text-sm font-bold text-[#172235]">{s.stage}</p>
                  <p className="text-[11px] font-semibold text-[#bd1e46]">{s.years}</p>
                  <p className="mt-2 text-xs font-semibold text-[#29364e]">{s.roles.join(" · ")}</p>
                  <p className="mt-1 text-xs leading-5 text-[#5b6577]">{s.focus}</p>
                </li>
              ))}
            </ol>
          </Card>

          <div className="grid gap-6 md:grid-cols-3">
            <Card><h3 className="flex items-center gap-2 text-sm font-bold text-[#172235]"><Wrench className="h-4 w-4 text-[#bd1e46]" />Kỹ năng chuyên môn</h3><ul className="mt-3 space-y-1.5 text-[13px] text-[#4a556b]">{field.hardSkills.map(r => <li key={r}>• {r}</li>)}</ul></Card>
            <Card><h3 className="flex items-center gap-2 text-sm font-bold text-[#172235]"><Sparkles className="h-4 w-4 text-[#bd1e46]" />Kỹ năng mềm</h3><ul className="mt-3 space-y-1.5 text-[13px] text-[#4a556b]">{field.softSkills.map(r => <li key={r}>• {r}</li>)}</ul></Card>
            <Card><h3 className="flex items-center gap-2 text-sm font-bold text-[#172235]"><Award className="h-4 w-4 text-[#bd1e46]" />Chứng chỉ nên có</h3><ul className="mt-3 space-y-1.5 text-[13px] text-[#4a556b]">{field.certificates.map(r => <li key={r}>• {r}</li>)}</ul></Card>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link href={`/viec-lam?q=${encodeURIComponent(field.searchKeyword)}`} className="inline-flex items-center gap-1.5 rounded-md bg-[#bd1e46] px-4 py-2.5 text-xs font-semibold text-white hover:bg-[#a91840]">Xem việc làm {field.name.toLowerCase()} <ArrowRight className="h-3.5 w-3.5" /></Link>
            <Link href={`/thuc-tap?q=${encodeURIComponent(field.searchKeyword)}`} className="inline-flex items-center gap-1.5 rounded-md border border-[#dfe2e9] bg-white px-4 py-2.5 text-xs font-semibold text-[#3c475b]">Tìm cơ hội thực tập</Link>
          </div>
          <Notice>Nội dung định hướng do CareerConnect biên soạn từ mô tả nghề nghiệp phổ biến, dùng để tham khảo. Đây không phải số liệu thống kê về cựu sinh viên hay thị trường lao động.</Notice>
        </div>
      </div>
    </ToolPage>
  );
}
