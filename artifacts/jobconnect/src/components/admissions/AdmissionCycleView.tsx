import { useMemo, useState, type ReactNode } from "react";
import { CalendarClock, Check, ChevronDown, ExternalLink, FileText, HelpCircle, Phone, Search } from "lucide-react";
import { DetailSection } from "@/components/public/Detail";
import type { PublicCycle, PublicScore } from "@/recruitment/admissions";
import type { Milestone } from "@/recruitment/admission-editor";

/**
 * Nội dung một đợt tuyển sinh cho thí sinh và phụ huynh: hạn gần nhất, phương thức, ngành và chỉ tiêu, học phí, điểm chuẩn,
 * lịch, hồ sơ, học bổng, hỏi đáp. Trang công khai và bước "Xem trước" của trường dùng chung để hai nơi luôn giống nhau.
 */
export const viDate = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "");
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);
const daysTo = (iso: string) => Math.round((Date.parse(iso) - Date.parse(today())) / 86_400_000);
const vn = (n: number) => n.toLocaleString("vi-VN", { maximumFractionDigits: 3 });
const lines = (text?: string | null) => (text ?? "").split("\n").map((l) => l.trim()).filter(Boolean);
export const tuitionText = (amount: number, period: string | null) => {
  const money = amount >= 1_000_000 ? `${(amount / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 2 })} triệu` : `${amount.toLocaleString("vi-VN")} đ`;
  return period ? `${money}/${period}` : money;
};
export const shortMethod = (name: string) => name.replace(/ theo quy định của Quy chế.*$/i, "").replace(/^Sử dụng (các )?(kết quả |phương thức )?/i, "").replace(/^./, (c) => c.toUpperCase());

/** Mốc sắp tới gần nhất: ưu tiên mốc đang mở, rồi tới mốc chưa diễn ra. */
export function nextMilestone(cycle: Pick<PublicCycle, "startDate" | "endDate" | "details">): { label: string; days: number; date: string } | null {
  const now = today();
  const all: Milestone[] = [...(cycle.details.milestones ?? []), ...(cycle.startDate ? [{ label: "Nhận hồ sơ", date: cycle.startDate, endDate: cycle.endDate }] : [])];
  const open = all.filter((m) => m.date && m.endDate && m.date <= now && m.endDate >= now).map((m) => ({ label: `Hạn: ${m.label}`, date: m.endDate! }));
  const coming = all.filter((m) => m.date && m.date >= now).map((m) => ({ label: m.label, date: m.date! }));
  const [first] = [...open, ...coming].sort((a, b) => a.date.localeCompare(b.date));
  return first ? { ...first, days: daysTo(first.date) } : null;
}

export default function AdmissionCycleView({ cycle, scores }: { cycle: PublicCycle; scores: PublicScore[] }) {
  const d = cycle.details ?? {};
  const milestones = d.milestones?.filter((m) => m.label) ?? [];
  const policies = [
    ["Đối tượng và điều kiện dự tuyển", d.audience], ["Phạm vi tuyển sinh", d.sourcingArea], ["Chính sách ưu tiên", d.priorityPolicy], ["Quy đổi điểm giữa các phương thức", d.conversionRule], ["Tiêu chí phụ khi bằng điểm", d.tieBreak],
  ].filter((p): p is [string, string] => !!p[1]?.trim());
  return (
    <div className="space-y-4" data-testid={`cycle-${cycle.id}`}>
      {(d.intro || !!d.highlights?.length) && (
        <DetailSection id="gioi-thieu" title="Tổng quan">
          {d.intro && <p className="whitespace-pre-line text-[15px] leading-7 text-[#475467]">{d.intro}</p>}
          {!!d.highlights?.length && <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">{d.highlights.map((h) => (
            <li key={h} className="flex items-start gap-2.5 rounded-xl bg-[#fdf3f5] px-3.5 py-3 text-sm font-medium text-[#1d2939]"><Check className="mt-0.5 h-4 w-4 shrink-0 text-[#bd1e46]" />{h}</li>
          ))}</ul>}
        </DetailSection>
      )}
      {cycle.methods.length > 0 && <DetailSection id="phuong-thuc" title={`${cycle.methods.length} phương thức xét tuyển`}><Methods cycle={cycle} /></DetailSection>}
      <DetailSection id="nganh" title="Ngành, chỉ tiêu và học phí">
        {cycle.quotas.length ? <Programs cycle={cycle} scores={scores} /> : <p className="text-sm text-[#667085]">Trường chưa công bố chỉ tiêu theo ngành cho đợt này.</p>}
      </DetailSection>
      {milestones.length > 0 && <DetailSection id="lich" title="Lịch tuyển sinh"><Timeline milestones={milestones} /></DetailSection>}
      {policies.length > 0 && (
        <DetailSection id="dieu-kien" title="Điều kiện và chính sách">
          <dl className="divide-y divide-[#eef0f3]">{policies.map(([label, text]) => (
            <div key={label} className="grid gap-1 py-3.5 first:pt-0 last:pb-0 sm:grid-cols-[200px_1fr] sm:gap-5">
              <dt className="text-sm font-semibold text-[#1d2939]">{label}</dt><dd className="whitespace-pre-line text-sm leading-6 text-[#475467]">{text}</dd>
            </div>
          ))}</dl>
        </DetailSection>
      )}
      {!!d.documents?.length && (
        <DetailSection id="ho-so" title="Hồ sơ cần chuẩn bị">
          <ul className="grid gap-2.5 sm:grid-cols-2">{d.documents.map((doc) => (
            <li key={doc.name} className="flex gap-3 rounded-xl border border-[#e6e8ed] p-3.5">
              <FileText className={`mt-0.5 h-4 w-4 shrink-0 ${doc.required === false ? "text-[#98a2b3]" : "text-[#bd1e46]"}`} />
              <div className="text-sm"><p className="font-medium text-[#1d2939]">{doc.name}</p><p className="mt-0.5 text-xs text-[#667085]">{doc.note || (doc.required === false ? "Nếu có" : "Bắt buộc")}</p></div>
            </li>
          ))}</ul>
        </DetailSection>
      )}
      {d.scholarships && <DetailSection id="hoc-bong" title="Học bổng"><ul className="space-y-2.5">{lines(d.scholarships).map((l) => <li key={l} className="flex gap-2.5 text-sm leading-6 text-[#475467]"><Check className="mt-1 h-4 w-4 shrink-0 text-[#bd1e46]" />{l}</li>)}</ul></DetailSection>}
      {!!d.faqs?.length && (
        <DetailSection id="hoi-dap" title="Câu hỏi thường gặp">
          <div className="divide-y divide-[#eef0f3]">{d.faqs.map((f) => (
            <details key={f.q} className="group py-3 first:pt-0 last:pb-0">
              <summary className="flex cursor-pointer list-none items-start gap-2.5 text-sm font-semibold text-[#1d2939] [&::-webkit-details-marker]:hidden"><HelpCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#bd1e46]" /><span className="flex-1">{f.q}</span><ChevronDown className="h-4 w-4 shrink-0 text-[#98a2b3] transition group-open:rotate-180" /></summary>
              <p className="mt-2 whitespace-pre-line pl-[26px] text-sm leading-6 text-[#475467]">{f.a}</p>
            </details>
          ))}</div>
        </DetailSection>
      )}
      {cycle.sourceUrl && <p className="px-1 text-xs text-[#667085]">Thông tin do trường công bố. <a href={cycle.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 font-semibold text-[#bd1e46] hover:underline">Xem đề án gốc<ExternalLink className="h-3 w-3" /></a></p>}
    </div>
  );
}

function Methods({ cycle }: { cycle: PublicCycle }) {
  return (
    <div className="grid gap-3 md:grid-cols-2">
      {cycle.methods.map((m) => {
        const quota = cycle.quotas.filter((q) => q.methodId === m.id).reduce((a, q) => a + (q.quota ?? 0), 0);
        const d = m.details ?? {};
        return (
          <article key={m.id} className="flex flex-col rounded-2xl border border-[#e6e8ed] p-4 transition hover:border-[#e3a3b4]">
            <div className="flex items-start justify-between gap-3">
              <span className="rounded-lg bg-[#141d2f] px-2 py-1 text-xs font-bold tabular-nums text-white">{m.code}</span>
              {quota > 0 && <p className="text-right text-xs text-[#667085]"><strong className="block text-lg leading-5 text-[#bd1e46]">{vn(quota)}</strong>chỉ tiêu</p>}
            </div>
            <h3 className="mt-2.5 text-[15px] font-bold leading-snug text-[#141d2f]">{m.name}</h3>
            {m.description && <p className="mt-1 text-sm leading-6 text-[#667085]">{m.description}</p>}
            {!!d.components?.length && (
              <div className="mt-3" aria-label="Thành phần điểm">
                <div className="flex h-2.5 gap-0.5 overflow-hidden rounded-full">{d.components.map((c, i) => <span key={c.label} style={{ width: `${c.weight * 100}%` }} className={["bg-[#bd1e46]", "bg-[#e58aa0]", "bg-[#141d2f]", "bg-[#98a2b3]", "bg-[#f3c6d0]", "bg-[#475467]"][i]} />)}</div>
                <ul className="mt-2 space-y-1 text-xs text-[#475467]">{d.components.map((c) => <li key={c.label} className="flex justify-between gap-3"><span>{c.label}</span><strong className="tabular-nums">{vn(c.weight * 100)}%</strong></li>)}</ul>
              </div>
            )}
            <dl className="mt-3 space-y-2 text-sm">
              {d.scoringBasis && <Fact label="Cách tính điểm">{d.scoringBasis}{d.scaleMaximum ? ` (thang ${vn(d.scaleMaximum)})` : ""}</Fact>}
              {d.threshold && <Fact label="Ngưỡng đầu vào">{d.threshold}</Fact>}
              {(m.startDate || m.endDate) && <Fact label="Nhận hồ sơ">{[viDate(m.startDate), viDate(m.endDate)].filter(Boolean).join(" đến ")}</Fact>}
            </dl>
            {(d.conditions || d.documents || d.bonusPolicy) && (
              <details className="group mt-3 border-t border-[#eef0f3] pt-3 text-sm">
                <summary className="flex cursor-pointer list-none items-center gap-1 font-semibold text-[#bd1e46] [&::-webkit-details-marker]:hidden">Điều kiện và hồ sơ<ChevronDown className="h-4 w-4 transition group-open:rotate-180" /></summary>
                <div className="mt-2 space-y-3 text-[#475467]">
                  <Bullets title="Điều kiện" text={d.conditions} /><Bullets title="Hồ sơ" text={d.documents} /><Bullets title="Điểm cộng" text={d.bonusPolicy} />
                </div>
              </details>
            )}
          </article>
        );
      })}
    </div>
  );
}
const Fact = ({ label, children }: { label: string; children: ReactNode }) => <div><dt className="text-xs text-[#667085]">{label}</dt><dd className="font-medium leading-6 text-[#1d2939]">{children}</dd></div>;
const Bullets = ({ title, text }: { title: string; text?: string }) => (!lines(text).length ? null : <div><p className="text-xs font-semibold text-[#1d2939]">{title}</p><ul className="mt-1 list-disc space-y-1 pl-4 leading-6">{lines(text).map((l) => <li key={l}>{l}</li>)}</ul></div>);

const PAGE = 12;
function Programs({ cycle, scores }: { cycle: PublicCycle; scores: PublicScore[] }) {
  const [q, setQ] = useState("");
  const [method, setMethod] = useState("");
  const [combo, setCombo] = useState("");
  const [limit, setLimit] = useState(PAGE);
  const programs = useMemo(() => {
    const map = new Map<string, { id: string; code: string; name: string; rows: PublicCycle["quotas"]; cutoffs: PublicScore[] }>();
    for (const row of cycle.quotas) {
      const item = map.get(row.programId) ?? { id: row.programId, code: row.programCode, name: row.programName, rows: [], cutoffs: [] };
      item.rows.push(row);
      map.set(row.programId, item);
    }
    for (const s of scores) if (s.scoreType === "CUTOFF" && s.score != null) map.get(s.programId)?.cutoffs.push(s);
    return [...map.values()];
  }, [cycle.quotas, scores]);
  const combosOf = (row: PublicCycle["quotas"][number]) => (row.combinations?.length ? row.combinations : row.combinationCode ? [row.combinationCode] : []);
  const combos = [...new Set(cycle.quotas.flatMap(combosOf))].sort();
  const word = q.trim().toLocaleLowerCase("vi");
  const shown = programs.filter((p) => (!word || `${p.name} ${p.code}`.toLocaleLowerCase("vi").includes(word)) && p.rows.some((r) => (!method || r.methodId === method) && (!combo || combosOf(r).includes(combo))));
  const reset = () => setLimit(PAGE);
  const select = "h-10 rounded-xl border border-[#d9dde5] bg-white px-3 text-sm text-[#1d2939] outline-none focus:border-[#bd1e46]";
  return (
    <>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#98a2b3]" /><input value={q} onChange={(e) => { setQ(e.target.value); reset(); }} aria-label="Tìm ngành" placeholder="Tìm tên ngành hoặc mã ngành" className={`${select} w-full pl-9`} /></div>
        {cycle.methods.length > 1 && <select aria-label="Lọc theo phương thức" value={method} onChange={(e) => { setMethod(e.target.value); reset(); }} className={`${select} sm:max-w-[220px]`}><option value="">Mọi phương thức</option>{cycle.methods.map((m) => <option key={m.id} value={m.id}>{m.code} · {shortMethod(m.name)}</option>)}</select>}
        {combos.length > 1 && <select aria-label="Lọc theo tổ hợp" value={combo} onChange={(e) => { setCombo(e.target.value); reset(); }} className={select}><option value="">Mọi tổ hợp</option>{combos.map((c) => <option key={c}>{c}</option>)}</select>}
      </div>
      <p className="mb-2 text-xs text-[#667085]" role="status">{shown.length} ngành{shown.length !== programs.length ? ` trong tổng số ${programs.length}` : ""}</p>
      <ul className="divide-y divide-[#eef0f3] rounded-2xl border border-[#e6e8ed]">
        {shown.slice(0, limit).map((p) => {
          const quota = p.rows.reduce((a, r) => a + (r.quota ?? 0), 0);
          const tuition = p.rows.find((r) => r.tuitionAmount != null);
          const allCombos = [...new Set(p.rows.flatMap(combosOf))];
          return (
            <li key={p.id} className="p-4">
              <div className="grid gap-3 sm:grid-cols-[1fr_84px_130px] sm:items-start">
                <div className="min-w-0"><h3 className="font-bold text-[#141d2f]">{p.name}</h3><p className="text-xs text-[#667085]">Mã ngành {p.code}</p></div>
                <div className="flex gap-6 sm:contents">
                  <div className="sm:text-right"><p className="text-xs text-[#667085]">Chỉ tiêu</p><p className="font-bold tabular-nums text-[#bd1e46]">{quota ? vn(quota) : "Chưa có"}</p></div>
                  <div className="sm:text-right"><p className="text-xs text-[#667085]">Học phí</p><p className="text-sm font-semibold text-[#1d2939]">{tuition ? tuitionText(tuition.tuitionAmount!, tuition.tuitionPeriod) : "Chưa công bố"}</p></div>
                </div>
              </div>
              {allCombos.length > 0 && <div className="mt-2.5 flex flex-wrap gap-1.5" aria-label="Tổ hợp xét tuyển">{allCombos.map((c) => <span key={c} className={`rounded-md px-1.5 py-0.5 text-xs font-semibold ${combo === c ? "bg-[#bd1e46] text-white" : "bg-[#f2f4f7] text-[#475467]"}`}>{c}</span>)}</div>}
              <Cutoffs scores={p.cutoffs} />
              {(p.rows.length > 1 || p.rows.some((r) => r.scholarshipDetails)) && (
                <details className="group mt-2.5 text-sm">
                  <summary className="inline-flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-[#bd1e46] [&::-webkit-details-marker]:hidden">Chỉ tiêu từng phương thức<ChevronDown className="h-3.5 w-3.5 transition group-open:rotate-180" /></summary>
                  <ul className="mt-2 space-y-1.5 rounded-xl bg-[#f8f9fb] p-3 text-xs text-[#475467]">{p.rows.map((r, i) => {
                    const m = cycle.methods.find((x) => x.id === r.methodId);
                    return <li key={i} className="flex justify-between gap-3"><span>{m ? `${m.code} · ${shortMethod(m.name)}` : "Phương thức khác"}{combosOf(r).length ? ` (${combosOf(r).join(", ")})` : ""}{r.scholarshipDetails && <span className="mt-0.5 block text-[#667085]">{r.scholarshipDetails}</span>}</span><strong className="tabular-nums">{r.quota == null ? "Chưa có" : vn(r.quota)}</strong></li>;
                  })}</ul>
                </details>
              )}
            </li>
          );
        })}
        {!shown.length && <li className="p-8 text-center text-sm text-[#667085]">Không có ngành khớp bộ lọc. <button type="button" className="font-semibold text-[#bd1e46] hover:underline" onClick={() => { setQ(""); setMethod(""); setCombo(""); }}>Xóa bộ lọc</button></li>}
      </ul>
      {shown.length > limit && <button type="button" onClick={() => setLimit(limit + 24)} className="mt-3 w-full rounded-xl border border-[#d9dde5] py-2.5 text-sm font-semibold text-[#1d2939] hover:border-[#bd1e46] hover:text-[#bd1e46]">Xem thêm {Math.min(24, shown.length - limit)} ngành</button>}
    </>
  );
}

/** Điểm chuẩn đã duyệt của các năm gần nhất, cùng một phương thức để so sánh được. */
function Cutoffs({ scores }: { scores: PublicScore[] }) {
  if (!scores.length) return null;
  const main = scores.some((s) => s.methodCode === "100") ? "100" : scores[0]!.methodCode;
  const same = scores.filter((s) => s.methodCode === main);
  const years = [...new Set(same.map((s) => s.admissionYear))].sort((a, b) => b - a).slice(0, 3);
  return (
    <p className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#667085]">
      <span>Điểm chuẩn{main === "100" ? " thi THPT" : ` (${shortMethod(same[0]!.methodLabel)})`}:</span>
      {years.map((y) => {
        const of = same.filter((s) => s.admissionYear === y);
        const values = of.map((s) => s.score!);
        const low = Math.min(...values), high = Math.max(...values);
        return <span key={y}>{y} <strong className="tabular-nums text-[#141d2f]">{low === high ? vn(low) : `${vn(low)} đến ${vn(high)}`}</strong>{of[0]!.scaleMaximum !== 30 ? `/${vn(of[0]!.scaleMaximum)}` : ""}</span>;
      })}
    </p>
  );
}

function Timeline({ milestones }: { milestones: Milestone[] }) {
  const now = today();
  return (
    <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-[#e6e8ed]">
      {milestones.map((m, i) => {
        const end = m.endDate ?? m.date;
        const state = !m.date ? "later" : end! < now ? "done" : m.date <= now ? "open" : "coming";
        return (
          <li key={`${m.label}-${i}`} className="relative pl-7">
            <span aria-hidden className={`absolute left-0 top-1 h-[15px] w-[15px] rounded-full border-[3px] ${state === "open" ? "border-[#bd1e46] bg-[#bd1e46]" : state === "done" ? "border-[#cfd4dc] bg-[#cfd4dc]" : "border-[#bd1e46] bg-white"}`} />
            <div className="flex flex-wrap items-baseline gap-x-3"><p className={`text-sm font-semibold ${state === "done" ? "text-[#667085]" : "text-[#1d2939]"}`}>{m.label}</p>{state === "open" && <span className="rounded-full bg-[#fdf0f3] px-2 py-0.5 text-xs font-semibold text-[#bd1e46]">Đang diễn ra</span>}{state === "done" && <span className="text-xs text-[#667085]">Đã qua</span>}</div>
            <p className="text-sm text-[#667085]">{m.date ? [viDate(m.date), viDate(m.endDate)].filter(Boolean).join(" đến ") : "Trường sẽ thông báo"}</p>
            {m.note && <p className="mt-0.5 text-xs leading-5 text-[#667085]">{m.note}</p>}
          </li>
        );
      })}
    </ol>
  );
}

/** Thẻ bên phải: hạn gần nhất, nút nộp hồ sơ và liên hệ. */
export function ApplyCard({ cycle, phone }: { cycle: PublicCycle; phone?: string | null }) {
  const next = nextMilestone(cycle);
  const hotline = cycle.details.hotline || phone;
  return (
    <section className="overflow-hidden rounded-2xl border border-[#e6e8ed] bg-white" data-testid="apply-card">
      {next && (
        <div className="bg-[#141d2f] p-5 text-white">
          <p className="flex items-center gap-1.5 text-xs text-white/70"><CalendarClock className="h-3.5 w-3.5" />{next.label}</p>
          <p className="mt-1 font-display text-3xl font-extrabold">{next.days <= 0 ? "Hôm nay" : `Còn ${next.days} ngày`}</p>
          <p className="text-xs text-white/70">{viDate(next.date)}</p>
        </div>
      )}
      <div className="space-y-2.5 p-5">
        {(cycle.startDate || cycle.endDate) && <p className="text-sm text-[#475467]">Nhận hồ sơ: <strong className="text-[#141d2f]">{[viDate(cycle.startDate), viDate(cycle.endDate)].filter(Boolean).join(" đến ")}</strong></p>}
        {cycle.applyUrl && <a href={cycle.applyUrl} target="_blank" rel="noreferrer" className="flex h-11 items-center justify-center gap-2 rounded-xl bg-[#bd1e46] text-sm font-bold text-white hover:bg-[#a3193c]">Đăng ký xét tuyển<ExternalLink className="h-4 w-4" /></a>}
        <a href="#hoi-tu-van" className={`flex h-11 items-center justify-center rounded-xl text-sm font-bold ${cycle.applyUrl ? "border border-[#d9dde5] text-[#1d2939] hover:border-[#bd1e46]" : "bg-[#bd1e46] text-white hover:bg-[#a3193c]"}`}>Hỏi phòng tuyển sinh</a>
        {hotline && <p className="flex items-center gap-2 pt-1 text-sm text-[#475467]"><Phone className="h-4 w-4 text-[#bd1e46]" />{hotline}</p>}
        {cycle.details.email && <p className="break-all text-sm text-[#475467]">{cycle.details.email}</p>}
        {cycle.details.address && <p className="text-sm text-[#475467]">{cycle.details.address}</p>}
      </div>
    </section>
  );
}
