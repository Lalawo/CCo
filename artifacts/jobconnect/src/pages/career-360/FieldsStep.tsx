import { useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, Briefcase, ChevronDown, Pin, School, Wallet } from "lucide-react";
import { HOLLAND_PROFILES } from "@/data/tools/holland";
import { EXPERIENCE_LEVELS, SUBJECTS, VALUES } from "@/data/career-360";
import { fieldStyle } from "./field-style";
import { fieldClass, Panel, primaryButton, StepTitle } from "./parts";
import { useFieldJobs, type Career360 } from "./use-career-360";

const names = (ids: string[], list: { id: string; label: string }[]) => ids.map(id => list.find(item => item.id === id)?.label).join(", ");
const vn = (value: number, digits = 1) => value.toLocaleString("vi-VN", { maximumFractionDigits: digits });
type FitItem = Career360["fits"][number];

export default function FieldsStep({ map, onProfile, onSchools }: { map: Career360; onProfile: () => void; onSchools: () => void }) {
  const { state, fits, hasProfile } = map;
  const [open, setOpen] = useState<string | null>(null);
  if (!hasProfile) {
    return <Panel className="py-12 text-center"><h2 className="font-display text-[22px] font-extrabold text-[#141d2f]">Cho bản đồ biết về em trước</h2><p className="mx-auto mt-2 max-w-md text-[14px] leading-6 text-[#5b6577]">Chọn vài hoạt động em thích, nhập điểm các môn, rồi quay lại đây để xem khối ngành nào hợp.</p><button type="button" onClick={onProfile} className={`${primaryButton} mt-5`}>Bắt đầu hiểu mình</button></Panel>;
  }
  const row = (item: FitItem) => <FieldRow key={item.field.slug} item={item} map={map} expanded={open === item.field.slug} onToggle={() => setOpen(open === item.field.slug ? null : item.field.slug)} />;
  return (
    <>
      <StepTitle title="Khối ngành nào hợp với em?" text="Điểm hợp tính từ sở thích 40%, môn nền tảng 30%, giá trị nghề 20% và trải nghiệm 10%. Phần em chưa trả lời không bị trừ điểm. Ghim tối đa bốn khối ngành để tìm trường." />
      <div className="grid gap-4 lg:grid-cols-3">{fits.slice(0, 3).map((item, index) => <TopField key={item.field.slug} item={item} place={index + 1} map={map} onMore={() => setOpen(open === item.field.slug ? null : item.field.slug)} expanded={open === item.field.slug} />)}</div>
      {fits.slice(0, 3).filter(item => item.field.slug === open).map(item => <div key={item.field.slug} className="cc-card c360-in mt-4 p-5"><h3 className="font-display text-[17px] font-bold text-[#141d2f]">Vì sao {item.field.name} được {vn(item.fit.score ?? 0)}/5</h3><Detail item={item} map={map} /></div>)}
      <h3 className="mb-3 mt-8 font-display text-[18px] font-bold text-[#141d2f]">Chín khối ngành còn lại</h3>
      <div className="grid items-start gap-3 md:grid-cols-2">{fits.slice(3).map(row)}</div>
      <p className="mt-4 text-[13px] leading-5 text-[#667085]">Điểm hợp thấp không có nghĩa là cấm chọn. Đó là lời nhắc em cần tìm hiểu kỹ hơn trước khi đăng ký.</p>
      <button type="button" onClick={onSchools} className={`${primaryButton} mt-5`} data-testid="button-find-schools">{state.pinned.length ? `Tìm trường cho ${state.pinned.length} khối ngành đã ghim` : "Tìm trường cho ba khối ngành đầu"}<ArrowRight className="h-4 w-4" /></button>
    </>
  );
}

function PinButton({ slug, name, map, light }: { slug: string; name: string; map: Career360; light?: boolean }) {
  const { state, update } = map;
  const pinned = state.pinned.includes(slug);
  const tone = light ? pinned ? "border-white bg-white text-[#141d2f]" : "border-white/50 text-white hover:bg-white/15" : pinned ? "border-[#bd1e46] bg-[#bd1e46] text-white" : "border-[#dfe3ea] text-[#667085] hover:border-[#bd1e46] hover:text-[#bd1e46]";
  return <button type="button" aria-pressed={pinned} aria-label={pinned ? `Bỏ ghim ${name}` : `Ghim ${name}`} disabled={!pinned && state.pinned.length >= 4} data-testid={`pin-${slug}`} onClick={() => update(current => ({ ...current, pinned: pinned ? current.pinned.filter(item => item !== slug) : [...current.pinned, slug] }))} className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition disabled:opacity-30 ${tone}`}><Pin className="h-[18px] w-[18px]" /></button>;
}

/** Số liệu có sẵn của khối ngành: số trường, khoảng điểm chuẩn và học phí thấp nhất trong bộ lọc khu vực. */
function useFieldFacts(slug: string, map: Career360) {
  const { programs, state } = map;
  return useMemo(() => {
    const own = programs.filter(({ field, school }) => field === slug && (!state.region || school.province === state.region));
    const scores = own.filter(item => item.scale === 30).map(item => item.score);
    const tuition = own.flatMap(item => item.school.tuition ? [item.school.tuition[0]] : []);
    return { schools: new Set(own.map(item => item.school.code)).size, scores: scores.length ? [Math.min(...scores), Math.max(...scores)] : null, tuition: tuition.length ? Math.min(...tuition) : null };
  }, [programs, slug, state.region]);
}

function TopField({ item: { field, fit }, place, map, onMore, expanded }: { item: FitItem; place: number; map: Career360; onMore: () => void; expanded: boolean }) {
  const { color, icon: Icon } = fieldStyle(field.slug);
  const facts = useFieldFacts(field.slug, map);
  const jobs = useFieldJobs(field.slug);
  return (
    <article className="cc-card c360-in flex flex-col overflow-hidden" style={{ animationDelay: `${place * 70}ms` }} data-testid={`field-${field.slug}`}>
      <header className="relative overflow-hidden p-5 text-white" style={{ background: `linear-gradient(135deg, ${color}, color-mix(in srgb, ${color} 45%, #0b1220))` }}>
        <Icon aria-hidden className="absolute -bottom-5 -right-3 h-28 w-28 opacity-15" />
        <div className="flex items-start justify-between gap-3"><p className="font-display text-[40px] font-extrabold leading-none tracking-[-.04em]">{vn(fit.score ?? 0)}<span className="text-[17px] font-bold opacity-80">/5</span></p><PinButton slug={field.slug} name={field.name} map={map} light /></div>
        <h3 className="mt-3 font-display text-[20px] font-extrabold leading-tight tracking-[-.02em]">{field.name}</h3>
        <p className="mt-1.5 text-[13px] leading-5 text-white/90">{field.majors.slice(0, 4).join(", ")}</p>
      </header>
      <dl className="flex-1 space-y-3 p-5 text-[13.5px] leading-5">
        <Fact icon={School} label="Trường"><b>{facts.schools} trường</b>{facts.scores && <>, điểm chuẩn 2026 từ {vn(facts.scores[0], 2)} đến {vn(facts.scores[1], 2)}</>}</Fact>
        <Fact icon={Wallet} label="Học phí">{facts.tuition === null ? "Chưa có số liệu" : <>Thấp nhất khoảng <b>{vn(facts.tuition, 0)} triệu</b> mỗi năm</>}</Fact>
        <Fact icon={Briefcase} label="Việc làm">{field.roles.slice(0, 2).join(", ")}. {jobs.total > 0 && <Link href={jobs.href} className="font-bold text-[#bd1e46] hover:underline">{jobs.hasSample ? "Xem tin mẫu" : `${vn(jobs.total)} tin đang tuyển`}</Link>}</Fact>
      </dl>
      <button type="button" aria-expanded={expanded} onClick={onMore} data-testid={`why-${field.slug}`} className="flex min-h-12 items-center justify-center gap-1.5 border-t border-[#eef0f4] text-[13.5px] font-bold text-[#344054] hover:text-[#bd1e46]">Vì sao hợp với em<ChevronDown className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`} /></button>
    </article>
  );
}

function Fact({ icon: Icon, label, children }: { icon: typeof School; label: string; children: React.ReactNode }) {
  return <div className="flex gap-3"><Icon aria-hidden className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#7a8495]" /><div><dt className="sr-only">{label}</dt><dd className="text-[#344054]">{children}</dd></div></div>;
}

function FieldRow({ item, map, expanded, onToggle }: { item: FitItem; map: Career360; expanded: boolean; onToggle: () => void }) {
  const { field, fit } = item;
  const { color, icon: Icon } = fieldStyle(field.slug);
  const facts = useFieldFacts(field.slug, map);
  return (
    <article className={`cc-card p-4 ${map.state.pinned.includes(field.slug) ? "!border-[#bd1e46]" : ""}`} data-testid={`field-${field.slug}`}>
      <div className="flex items-center gap-3.5">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl" style={{ background: `color-mix(in srgb, ${color} 12%, white)`, color }}><Icon className="h-6 w-6" /></span>
        <div className="min-w-0 flex-1"><h4 className="font-display text-[15.5px] font-bold leading-snug text-[#141d2f]">{field.name}</h4><p className="mt-0.5 text-[12.5px] leading-5 text-[#667085]">{facts.schools} trường{facts.scores && `, điểm chuẩn ${vn(facts.scores[0], 2)} đến ${vn(facts.scores[1], 2)}`}</p></div>
        <b className="font-display text-[20px] font-extrabold text-[#141d2f]">{fit.score === null ? "–" : vn(fit.score)}</b>
        <PinButton slug={field.slug} name={field.name} map={map} />
      </div>
      <button type="button" aria-expanded={expanded} onClick={onToggle} className="mt-2 inline-flex items-center gap-1 py-1 text-[13px] font-semibold text-[#475467] hover:text-[#bd1e46]" data-testid={`why-${field.slug}`}>Vì sao có điểm này <ChevronDown className={`h-4 w-4 transition ${expanded ? "rotate-180" : ""}`} /></button>
      {expanded && <Detail item={item} map={map} />}
    </article>
  );
}

function Detail({ item: { field, fit }, map }: { item: FitItem; map: Career360 }) {
  const { state, update, code } = map;
  const { color } = fieldStyle(field.slug);
  return (
    <div className="c360-in mt-3 grid gap-x-10 gap-y-4 border-t border-[#eef0f4] pt-4 [grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr))]">
      <div className="space-y-3">
        {fit.parts.map(part => <div key={part.id} className="grid grid-cols-[96px_1fr_64px] items-center gap-3 text-[13px]"><span className="font-semibold text-[#344054]">{part.label}</span><span className="h-2.5 rounded-full bg-[#eef0f4]"><span className="block h-2.5 rounded-full" style={{ width: `${(part.points ?? 0) * 20}%`, background: color }} /></span><span className="text-right text-[#667085]">{part.points === null ? "chưa có" : `${part.points}/5`}</span></div>)}
        <label className="block text-[13px] font-semibold text-[#344054]">Em đã trải nghiệm ngành này tới đâu?
          <select className={fieldClass} value={state.profile.experience[field.slug] ?? ""} data-testid={`experience-${field.slug}`}
            onChange={event => update(current => { const experience = { ...current.profile.experience }; if (event.target.value) experience[field.slug] = Number(event.target.value); else delete experience[field.slug]; return { ...current, profile: { ...current.profile, experience } }; })}>
            <option value="">Chọn mức độ</option>
            {EXPERIENCE_LEVELS.map((level, position) => <option key={level} value={position + 1}>{level}</option>)}
          </select>
        </label>
      </div>
      <dl className="space-y-1.5 text-[13px] leading-5 text-[#4a556b]">
        <div><dt className="inline font-semibold text-[#141d2f]">Nhóm sở thích: </dt><dd className="inline">{[...field.holland].map(letter => HOLLAND_PROFILES[letter].name).join(", ")}{code.length === 3 ? `. Của em: ${[...code].map(letter => HOLLAND_PROFILES[letter].name).join(", ")}` : ""}</dd></div>
        <div><dt className="inline font-semibold text-[#141d2f]">Môn nền tảng: </dt><dd className="inline">{names(field.subjects, SUBJECTS)}</dd></div>
        <div><dt className="inline font-semibold text-[#141d2f]">Giá trị thường gặp: </dt><dd className="inline">{names(field.values, VALUES)}</dd></div>
        <div><dt className="inline font-semibold text-[#141d2f]">Nơi làm việc: </dt><dd className="inline">{field.employers.slice(0, 3).join(", ")}</dd></div>
        <div className="flex flex-wrap gap-x-4 pt-1"><Link href={`/cong-cu/la-ban-huong-nghiep?khoi=${field.slug}`} className="py-1 font-bold text-[#bd1e46]">Lộ trình nghề</Link><Link href="/nganh-hoc" className="py-1 font-bold text-[#bd1e46]">Tìm ngành học</Link></div>
      </dl>
    </div>
  );
}
