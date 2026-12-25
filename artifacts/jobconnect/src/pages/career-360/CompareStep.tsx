import { useId, useMemo, useState } from "react";
import { Link } from "wouter";
import { AlertTriangle, Check, ChevronDown, ExternalLink, Plus, Search, Trash2, X } from "lucide-react";
import { usePublicScores } from "@/hooks/use-admission-scores";
import { methodOf, METHODS, RATING_HINTS } from "@/data/career-360";
import { cutoffSource, REF_SCHOOLS, TUITION_SOURCE } from "@/data/admissions-2026";
import { bestCombo, resolveChoice } from "@/lib/career-360-advice";
import { averageCutoff, CRITERIA, DEFAULT_WEIGHTS, formatMillions, newChoice, type Choice, type Evaluation } from "@/lib/career-360";
import { Radar } from "./charts";
import { CHOICE_COLORS, choiceName, fieldClass, NumberField, Panel, primaryButton, quietButton, Rating, StepTitle } from "./parts";
import { fieldStyle } from "./field-style";
import { Gauge } from "./SchoolsStep";
import { FIELDS, useSchoolDirectory, type Career360 } from "./use-career-360";

/** Ba mùa tuyển sinh gần nhất, cũ trước mới sau, khớp thứ tự `Choice.cutoffs`. */
export const CUTOFF_YEARS = [2024, 2025, 2026];
const decimal = (value: number, digits = 2) => value.toLocaleString("vi-VN", { maximumFractionDigits: digits });
const fold = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

export default function CompareStep({ map, onResult, onSchools }: { map: Career360; onResult: () => void; onSchools: () => void }) {
  const { state, update, evaluations } = map;
  const setChoice = (id: string, patch: Partial<Choice>) => update(current => ({ ...current, choices: current.choices.map(choice => choice.id === id ? { ...choice, ...patch } : choice) }));
  const add = () => update(current => current.choices.length >= 4 ? current : { ...current, choices: [...current.choices, newChoice({ field: current.pinned.find(slug => !current.choices.some(choice => choice.field === slug)) ?? "" })] });
  const remove = (id: string) => update(current => ({ ...current, choices: current.choices.filter(choice => choice.id !== id) }));
  if (!state.choices.length) {
    return (
      <Panel className="py-12 text-center">
        <h2 className="font-display text-[22px] font-extrabold text-[#141d2f]">Đặt các lựa chọn cạnh nhau</h2>
        <p className="mx-auto mt-2 max-w-md text-[14px] leading-6 text-[#5b6577]">Mỗi lựa chọn là một ngành tại một trường. Chọn từ danh sách gợi ý để điểm chuẩn và học phí được điền sẵn, hoặc tự nhập.</p>
        <div className="mt-5 flex flex-wrap justify-center gap-3"><button type="button" onClick={onSchools} className={primaryButton} data-testid="button-pick-schools">Chọn từ gợi ý trường</button><button type="button" onClick={add} className={quietButton} data-testid="button-add-choice"><Plus className="h-4 w-4" />Tự nhập</button></div>
      </Panel>
    );
  }
  return (
    <>
      <StepTitle title="So sánh điểm, trường và ngành" text="Điểm chuẩn, học phí và điểm dự kiến được điền sẵn khi có số liệu. Em chỉ cần chấm sao những điều em đã tìm hiểu."
        aside={state.choices.length < 4 && <button type="button" onClick={add} className={quietButton} data-testid="button-add-choice"><Plus className="h-4 w-4" />Thêm lựa chọn</button>} />
      <div className="relative -mx-4 flex snap-x snap-mandatory scroll-px-4 items-start gap-3 overflow-x-auto px-4 pb-3 sm:mx-0 sm:gap-4 sm:px-0 md:grid md:grid-cols-2 md:overflow-visible xl:grid-cols-[repeat(var(--count),minmax(0,1fr))]" style={{ ["--count" as string]: Math.max(2, state.choices.length) }}>
        {state.choices.map((choice, index) => <ChoiceCard key={choice.id} choice={choice} map={map} index={index} onChange={patch => setChoice(choice.id, patch)} onRemove={() => remove(choice.id)} />)}
      </div>
      <div className="mt-5 grid items-start gap-5 lg:grid-cols-2">
        <Panel title="Điều gì quan trọng hơn với em?" hint="Kéo để đổi trọng số. Điểm tổng tính lại ngay.">
          <div className="mt-4 space-y-2.5">
            {CRITERIA.map(({ id, label }) => {
              const sum = Object.values(state.weights).reduce((a, b) => a + b, 0);
              return (
                <label key={id} className="grid grid-cols-[132px_1fr_44px] items-center gap-3 text-[13.5px]">
                  <span className="font-semibold text-[#344054]">{label}</span>
                  <input type="range" min={0} max={50} step={5} value={state.weights[id]} onChange={event => update(current => ({ ...current, weights: { ...current.weights, [id]: Number(event.target.value) } }))} className="c360-range h-8 w-full" data-testid={`weight-${id}`} />
                  <span className="text-right font-bold tabular-nums text-[#141d2f]">{sum ? Math.round(state.weights[id] / sum * 100) : 0}%</span>
                </label>
              );
            })}
          </div>
          <button type="button" onClick={() => update(current => ({ ...current, weights: { ...DEFAULT_WEIGHTS } }))} className="mt-3 text-[13px] font-semibold text-[#667085] underline underline-offset-4">Về trọng số gợi ý</button>
          <div className="mt-5 max-w-xs border-t border-[#eef0f4] pt-4"><NumberField label="Gia đình lo được tối đa mỗi năm" suffix="triệu đồng" value={state.budget} max={5000} placeholder="Ví dụ 90" onChange={value => update(current => ({ ...current, budget: value || null }))} testId="input-budget" /></div>
        </Panel>
        <Panel title="Hình dáng từng lựa chọn" hint="Hình càng rộng thì lựa chọn càng cân bằng.">
          <Radar label="So sánh năm tiêu chí của các lựa chọn" axes={CRITERIA.map(item => item.short)} series={evaluations.map((item, index) => ({ id: item.choice.id, label: choiceName(item.choice, index), color: CHOICE_COLORS[index], values: CRITERIA.map(({ id }) => item.points[id] === null ? null : item.points[id]! / 5) }))} />
          <ul className="mt-2 flex flex-wrap justify-center gap-x-5 gap-y-1.5 text-[13px] text-[#344054]">{state.choices.map((choice, index) => <li key={choice.id} className="flex items-center gap-2"><span className="h-3 w-3 rounded-full" style={{ background: CHOICE_COLORS[index] }} />{String.fromCharCode(65 + index)}. {choiceName(choice, index)}</li>)}</ul>
        </Panel>
      </div>
      <CompareTable evaluations={evaluations} budget={state.budget} />
      <button type="button" onClick={onResult} className={`${primaryButton} mt-5`} data-testid="button-see-result">Xem kết quả</button>
    </>
  );
}

function ChoiceCard({ choice, map, index, onChange, onRemove }: { choice: Choice; map: Career360; index: number; onChange: (patch: Partial<Choice>) => void; onRemove: () => void }) {
  const listId = useId();
  const field = FIELDS.find(item => item.slug === choice.field);
  const method = methodOf(choice.method);
  const letter = String.fromCharCode(65 + index);
  const reference = REF_SCHOOLS.find(school => school.code === choice.refCode);
  const filled = !!reference && !!choice.major;
  const [editing, setEditing] = useState(!filled && !map.inExample);
  const resolved = resolveChoice(choice, map.state);
  const combo = choice.method === "thpt" ? bestCombo(choice.combos, map.state.profile.grades) : null;
  return (
    <section className="cc-card w-[88%] shrink-0 snap-start overflow-hidden sm:w-[70%] md:w-auto" aria-label={`Lựa chọn ${letter}`} data-testid={`choice-${index}`}>
      <header className="flex items-center gap-3 border-b border-[#eef0f4] px-4 py-3" style={{ background: `color-mix(in srgb, ${CHOICE_COLORS[index]} 7%, white)` }}>
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-[15px] font-extrabold text-white" style={{ background: CHOICE_COLORS[index] }}>{letter}</span>
        <p className="min-w-0 flex-1 truncate font-display text-[15px] font-bold text-[#141d2f]">{choice.major || field?.name || "Lựa chọn mới"}</p>
        <button type="button" onClick={onRemove} aria-label={`Xóa lựa chọn ${letter}`} className="p-2 text-[#8a94a6] hover:text-[#bd1e46]"><Trash2 className="h-4 w-4" /></button>
      </header>
      <div className="space-y-4 p-4">
        {!editing && (
          <div className="space-y-3" data-testid={`choice-${index}-summary`}>
            <p className="text-[13.5px] font-semibold leading-5 text-[#344054]">{choice.schoolId !== null ? <Link href={`/truong-hoc/${choice.schoolId}`} className="hover:text-[#bd1e46] hover:underline">{choice.schoolName}</Link> : choice.schoolName || "Chưa chọn trường"}</p>
            {resolved.myScore !== null && averageCutoff(choice.cutoffs) !== null && method.scale === 30
              ? <Gauge mine={resolved.myScore} cutoff={Math.round(averageCutoff(choice.cutoffs)! * 100) / 100} combo={choice.myScore === null && combo ? combo.id : "em nhập"} color={fieldStyle(choice.field).color} />
              : <p className="rounded-xl bg-[#f7f9fd] px-3 py-2.5 text-[13px] leading-5 text-[#4a556b]">{averageCutoff(choice.cutoffs) === null ? "Chưa có điểm chuẩn." : <>Điểm chuẩn <b className="text-[#141d2f]">{decimal(averageCutoff(choice.cutoffs)!)}</b> trên thang {method.scale}. Nhập điểm của em theo cách tính của trường để so.</>}</p>}
            <p className="text-[13px] leading-5 text-[#4a556b]">Học phí {choice.tuition === null ? "chưa có" : <><b className="text-[#141d2f]">{formatMillions(choice.tuition)}</b> mỗi năm{reference?.tuition && choice.tuition === reference.tuition[0] ? " (mức thấp nhất của trường)" : ""}</>}, sinh hoạt {resolved.living === null ? "chưa nhập" : formatMillions(resolved.living)}</p>
          </div>
        )}
        <button type="button" aria-expanded={editing} onClick={() => setEditing(!editing)} className="inline-flex items-center gap-1 text-[13px] font-bold text-[#bd1e46]" data-testid={`choice-${index}-edit`}>{editing ? "Thu gọn" : "Sửa số liệu"}<ChevronDown className={`h-4 w-4 transition ${editing ? "rotate-180" : ""}`} /></button>
        {editing && <>
        <div className="space-y-3">
          <label className="block text-[12px] font-semibold text-[#475467]">Khối ngành
            <select className={fieldClass} value={choice.field} onChange={event => onChange({ field: event.target.value })} data-testid={`choice-${index}-field`}><option value="">Chọn khối ngành</option>{FIELDS.map(item => <option key={item.slug} value={item.slug}>{item.name}</option>)}</select>
          </label>
          <label className="block text-[12px] font-semibold text-[#475467]">Ngành
            <input className={fieldClass} list={listId} value={choice.major} maxLength={120} placeholder="Ví dụ: Khoa học máy tính" onChange={event => onChange({ major: event.target.value })} data-testid={`choice-${index}-major`} />
            <datalist id={listId}>{field?.majors.map(major => <option key={major} value={major} />)}</datalist>
          </label>
          <SchoolPicker choice={choice} onChange={onChange} testId={`choice-${index}-school`} />
          <ReadyPrograms choice={choice} onChange={onChange} />
        </div>
        <fieldset className="space-y-3 border-t border-[#eef0f4] pt-4">
          <legend className="sr-only">Điểm xét tuyển</legend>
          <label className="block text-[12px] font-semibold text-[#475467]">Phương thức xét tuyển
            <select className={fieldClass} value={choice.method} onChange={event => onChange({ method: event.target.value, myScore: null, cutoffs: [null, null, null] })}>{METHODS.map(item => <option key={item.id} value={item.id}>{item.label} (thang {item.scale.toLocaleString("vi-VN")})</option>)}</select>
          </label>
          <NumberField label="Điểm dự kiến của em" value={choice.myScore} placeholder={combo ? `${decimal(combo.total)} (${combo.id})` : undefined} max={method.scale} onChange={myScore => onChange({ myScore })} testId={`choice-${index}-score`} />
          <div className="grid grid-cols-3 gap-2">{CUTOFF_YEARS.map((year, slot) => <NumberField key={year} label={`Chuẩn ${year}`} value={choice.cutoffs[slot]} max={method.scale} onChange={value => onChange({ cutoffs: choice.cutoffs.map((item, position) => position === slot ? value : item) })} testId={`choice-${index}-cutoff-${year}`} />)}</div>
          {choice.schoolId !== null ? <OfficialCutoffs choice={choice} onChange={onChange} /> : <p className="text-[12px] leading-4 text-[#7a8495]">Chưa có điểm chuẩn? <Link href="/diem-chuan" className="font-semibold text-[#bd1e46]">Tra tại đây</Link>.</p>}
          <label className="block text-[12px] font-semibold text-[#475467]">Tổ hợp môn và điều kiện riêng
            <select className={fieldClass} value={choice.condition} onChange={event => onChange({ condition: event.target.value as Choice["condition"] })}><option value="unknown">Chưa kiểm tra</option><option value="ok">Em đạt</option><option value="no">Em chưa đạt</option></select>
          </label>
        </fieldset>
        <fieldset className="grid grid-cols-2 gap-3 border-t border-[#eef0f4] pt-4">
          <legend className="sr-only">Chi phí</legend>
          <NumberField label="Học phí mỗi năm" suffix="triệu" value={choice.tuition} max={5000} onChange={tuition => onChange({ tuition })} testId={`choice-${index}-tuition`} />
          <NumberField label="Sinh hoạt mỗi năm" suffix="triệu" value={choice.living} placeholder={map.state.living === null ? undefined : String(map.state.living)} max={5000} onChange={living => onChange({ living })} testId={`choice-${index}-living`} />
          <label className="block text-[12px] font-semibold text-[#475467]">Số năm học<select className={fieldClass} value={choice.years} onChange={event => onChange({ years: Number(event.target.value) })}>{[2, 3, 4, 5, 6, 7].map(year => <option key={year} value={year}>{year} năm</option>)}</select></label>
          <NumberField label="Học phí tăng/năm" suffix="%" value={choice.growth} max={30} onChange={growth => onChange({ growth: growth ?? 0 })} />
        </fieldset>
        </>}
        {reference && <p className="text-[12.5px] leading-5 text-[#7a8495]">Nguồn: <a href={cutoffSource(reference.code)} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#bd1e46]">điểm chuẩn 2026<ExternalLink className="ml-0.5 inline h-3 w-3" /></a>, <a href={TUITION_SOURCE} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#bd1e46]">học phí<ExternalLink className="ml-0.5 inline h-3 w-3" /></a></p>}
        <div className="space-y-3 border-t border-[#eef0f4] pt-4">
          <Rating label="Nghề và việc làm" value={choice.jobs} onChange={jobs => onChange({ jobs })} hints={RATING_HINTS.jobs} testId={`choice-${index}-jobs`} />
          <Rating label="Chất lượng trường" value={choice.school} onChange={school => onChange({ school })} hints={RATING_HINTS.school} testId={`choice-${index}-quality`} />
          <Rating label="Đời sống" value={choice.life} onChange={life => onChange({ life })} hints={RATING_HINTS.life} testId={`choice-${index}-life`} />
        </div>
      </div>
    </section>
  );
}

function SchoolPicker({ choice, onChange, testId }: { choice: Choice; onChange: (patch: Partial<Choice>) => void; testId: string }) {
  const [open, setOpen] = useState(false);
  const schools = useSchoolDirectory();
  const results = useMemo(() => {
    const term = fold(choice.schoolName.trim());
    const { list } = schools;
    return (term ? list.filter(school => fold(`${school.name} ${school.code ?? ""}`).includes(term)) : list).slice(0, 6);
  }, [choice.schoolName, schools]);
  return (
    <div className="relative" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false); }}>
      <label className="block text-[12px] font-semibold text-[#475467]">Trường
        <span className="relative block">
          <Search className="pointer-events-none absolute left-3 top-[15px] h-4 w-4 text-[#98a2b3]" />
          <input className={`${fieldClass} pl-9`} value={choice.schoolName} maxLength={160} placeholder="Gõ tên hoặc mã trường" onFocus={() => setOpen(true)} onKeyDown={event => { if (event.key === "Escape") setOpen(false); }} onChange={event => { onChange({ schoolName: event.target.value, schoolId: null, refCode: "" }); setOpen(true); }} data-testid={testId} />
        </span>
      </label>
      {open && choice.schoolId === null && results.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-20 mt-1 max-h-64 overflow-y-auto rounded-xl border border-[#dfe3ea] bg-white p-1 shadow-xl">
          {results.map(school => (
            <li key={school.id}><button type="button" onClick={() => { onChange({ schoolId: school.id, schoolName: school.name, refCode: REF_SCHOOLS.some(item => item.code === school.code) ? school.code! : "" }); setOpen(false); }} className="w-full rounded-lg px-3 py-2 text-left text-[13px] font-semibold text-[#141d2f] hover:bg-[#fdf0f3]">{school.name}<span className="block text-[12px] font-normal text-[#7a8495]">{[school.code, school.province].filter(Boolean).join(", ")}</span></button></li>
          ))}
        </ul>
      )}
      {choice.schoolId !== null && <Link href={`/truong-hoc/${choice.schoolId}`} className="mt-1 inline-block text-[12px] font-semibold text-[#bd1e46]">Xem hồ sơ trường</Link>}
    </div>
  );
}

/** Trường đã có số liệu tham khảo: chọn ngành là điền luôn điểm chuẩn, tổ hợp và học phí. */
function ReadyPrograms({ choice, onChange }: { choice: Choice; onChange: (patch: Partial<Choice>) => void }) {
  const school = REF_SCHOOLS.find(item => item.code === choice.refCode);
  if (!school) return null;
  return (
    <div className="rounded-xl bg-[#f7f9fd] p-3" data-testid="ready-programs">
      <p className="text-[12.5px] font-semibold text-[#475467]">Chọn ngành để điền sẵn số liệu 2026</p>
      <div className="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto">
        {school.programs.map(program => <button key={program.name} type="button" aria-pressed={choice.major === program.name} onClick={() => onChange({ field: program.field, major: program.name, combos: program.combos, method: school.scale === 30 ? "thpt" : school.scale === 40 ? "rieng-40" : "rieng-100", myScore: null, cutoffs: [null, null, program.score], tuition: choice.tuition ?? school.tuition?.[0] ?? null })} className={`rounded-lg border px-2.5 py-1.5 text-left text-[12.5px] ${choice.major === program.name ? "border-[#bd1e46] bg-[#bd1e46] text-white" : "border-[#dfe3ea] bg-white text-[#344054] hover:border-[#bd1e46]"}`}>{program.name} <b>{decimal(program.score)}</b></button>)}
      </div>
    </div>
  );
}

/** Điểm chuẩn đã công bố có trong hệ thống; em tự chọn đúng ngành và phương thức để điền. */
function OfficialCutoffs({ choice, onChange }: { choice: Choice; onChange: (patch: Partial<Choice>) => void }) {
  const query = usePublicScores({ schoolId: choice.schoolId!, type: "CUTOFF", limit: 100 });
  const { scale } = methodOf(choice.method);
  const rows = (query.data?.data ?? []).filter(row => row.score !== null && row.status === "PUBLISHED" && row.scaleMaximum === scale && CUTOFF_YEARS.includes(row.admissionYear));
  if (query.isLoading) return <p className="text-[12px] text-[#7a8495]">Đang tìm điểm chuẩn của trường…</p>;
  if (!rows.length) return <p className="text-[12px] leading-4 text-[#7a8495]">CareerConnect chưa có điểm chuẩn phù hợp của trường này. Em xem trên web trường rồi nhập tay.</p>;
  return (
    <details className="rounded-xl bg-[#f7f9fd] px-3 py-2 text-[12.5px]">
      <summary className="cursor-pointer font-semibold text-[#bd1e46]">Điền từ {rows.length} điểm chuẩn đã công bố</summary>
      <ul className="mt-2 max-h-44 space-y-1 overflow-y-auto">
        {rows.map(row => (
          <li key={row.id}><button type="button" className="w-full rounded-lg px-2 py-1.5 text-left hover:bg-white" onClick={() => onChange({ cutoffs: choice.cutoffs.map((value, slot) => CUTOFF_YEARS[slot] === row.admissionYear ? row.score : value), ...(choice.major ? {} : { major: row.programName }) })}>
            <b>{row.programName}</b>, {row.admissionYear}: {decimal(row.score!)} <span className="text-[#7a8495]">({row.methodLabel || row.methodCode}{row.combinationCode ? `, ${row.combinationCode}` : ""})</span>
          </button></li>
        ))}
      </ul>
    </details>
  );
}

const CHANCE_TONE = { far: "bg-[#fdecec] text-[#a32020]", reach: "bg-[#fff3dc] text-[#8a5300]", match: "bg-[#e8f1ff] text-[#1f4fa8]", safe: "bg-[#e6f6ee] text-[#17693f]" };
export function ChanceBadge({ item }: { item: Evaluation }) {
  if (!item.chance) return <span className="text-[#98a2b3]">Chưa đủ điểm</span>;
  const { chance, diff } = item.chance;
  return <span className={`inline-block rounded-full px-2.5 py-1 text-[12.5px] font-bold ${CHANCE_TONE[chance.id]}`}>{chance.label} ({diff > 0 ? "+" : diff < 0 ? "−" : ""}{decimal(Math.abs(diff))})</span>;
}

function CompareTable({ evaluations, budget }: { evaluations: Evaluation[]; budget: number | null }) {
  const blank = <span className="text-[#98a2b3]">Chưa có</span>;
  const top = (id: (typeof CRITERIA)[number]["id"]) => Math.max(...evaluations.map(item => item.points[id] ?? 0));
  // Lựa chọn thiếu tiêu chí không được coi là dẫn đầu khi có lựa chọn đủ hơn.
  const fewest = Math.min(...evaluations.filter(item => !item.blocks.length).map(item => item.missing.length));
  const leads = (item: Evaluation) => !item.blocks.length && item.missing.length === fewest;
  const best = Math.max(...evaluations.filter(leads).map(item => item.total ?? 0));
  const rows: { label: string; cell: (item: Evaluation) => React.ReactNode }[] = [
    { label: "Trường", cell: ({ choice }) => choice.schoolName || blank },
    { label: "Phương thức", cell: ({ choice }) => methodOf(choice.method).label },
    { label: "Điểm của em", cell: ({ choice }) => choice.myScore === null ? blank : decimal(choice.myScore) },
    { label: "Điểm chuẩn trung bình", cell: ({ choice }) => { const average = averageCutoff(choice.cutoffs); return average === null ? blank : decimal(average, 1); } },
    { label: "Cơ hội", cell: item => <ChanceBadge item={item} /> },
    { label: "Chi phí mỗi năm", cell: ({ cost }) => cost ? formatMillions(cost.perYear) : blank },
    { label: "Tổng cả khóa", cell: ({ cost }) => cost ? formatMillions(cost.total) : blank },
    ...CRITERIA.map(({ id, label }) => ({ label, cell: (item: Evaluation) => { const value = item.points[id]; return value === null ? blank : <Dots value={value} best={evaluations.length > 1 && value === top(id)} />; } })),
    { label: "Điều kiện bắt buộc", cell: item => item.blocks.length
      ? <span className="flex gap-1.5 text-[#a32020]"><X className="mt-0.5 h-4 w-4 shrink-0" />{item.blocks.join(". ")}</span>
      : item.warnings.length ? <span className="flex gap-1.5 text-[#8a5300]"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />{item.warnings.join(". ")}</span>
      : <span className="flex gap-1.5 text-[#17693f]"><Check className="mt-0.5 h-4 w-4 shrink-0" />Qua</span> },
  ];
  return (
    <section className="cc-card mt-5 overflow-hidden" data-testid="compare-table">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[calc(128px+var(--count)*170px)] border-collapse text-left text-[13.5px]" style={{ ["--count" as string]: evaluations.length }}>
          <caption className="sr-only">Bảng so sánh các lựa chọn</caption>
          <thead><tr className="bg-[#0b1220] text-white"><th scope="col" className="sticky left-0 z-10 w-32 bg-[#0b1220] px-4 py-3.5 font-semibold">Tiêu chí</th>{evaluations.map((item, index) => <th key={item.choice.id} scope="col" className="px-4 py-3.5 align-top font-bold"><span className="mb-1 block h-1 w-8 rounded-full" style={{ background: CHOICE_COLORS[index] }} />{String.fromCharCode(65 + index)}. {choiceName(item.choice, index)}</th>)}</tr></thead>
          <tbody>
            {rows.map(row => <tr key={row.label} className="border-b border-[#eef0f4] align-top"><th scope="row" className="sticky left-0 z-10 w-32 bg-white px-4 py-3 text-[13px] font-semibold text-[#5b6577]">{row.label}</th>{evaluations.map(item => <td key={item.choice.id} className="px-4 py-3 leading-5 text-[#1d2939]">{row.cell(item)}</td>)}</tr>)}
            <tr className="bg-[#fdf5f7]"><th scope="row" className="sticky left-0 z-10 bg-[#fdf5f7] px-4 py-4 font-bold text-[#141d2f]">Điểm tổng</th>{evaluations.map((item, index) => <td key={item.choice.id} className="px-4 py-4" data-testid={`total-${index}`}><span className={`font-display text-[26px] font-extrabold ${leads(item) && item.total === best ? "text-[#bd1e46]" : "text-[#475467]"}`}>{item.total === null ? "–" : item.total.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>{item.missing.length > 0 && <span className="block text-[12px] text-[#7a8495]">thiếu {item.missing.map(id => CRITERIA.find(entry => entry.id === id)!.label.toLocaleLowerCase("vi")).join(", ")}</span>}</td>)}</tr>
          </tbody>
        </table>
      </div>
      {!budget && <p className="border-t border-[#eef0f4] px-4 py-3 text-[13px] text-[#667085]">Nhập ngân sách gia đình để chấm được tiêu chí chi phí.</p>}
    </section>
  );
}

function Dots({ value, best }: { value: number; best: boolean }) {
  return <span className="inline-flex items-center gap-2"><span className="flex gap-1" aria-hidden>{[1, 2, 3, 4, 5].map(point => <span key={point} className={`h-2.5 w-2.5 rounded-full ${point <= value ? best ? "bg-[#1f9d61]" : "bg-[#98a2b3]" : "bg-[#e6e8ed]"}`} />)}</span><b className={best ? "text-[#17693f]" : ""}>{value}/5</b></span>;
}
