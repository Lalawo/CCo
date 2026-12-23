import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/recruitment/shared";
import { useEditorActions, type MethodDetails, type MethodDraft } from "@/recruitment/admission-editor";
import { methodFromTemplate, methodLimits, METHOD_TEMPLATES, REGULATION_URL, UNCOUNTED_METHODS } from "@/recruitment/admission-templates";
import { decimal, SaveBar, Section } from "./ui";
import { useDraft, type StepProps } from "./use-draft";

const fmt = (n?: number) => (n == null ? "" : String(Math.round(n * 1000) / 1000).replace(".", ","));

/** Bước 2: chọn phương thức từ mẫu có sẵn mã và tên theo quy định, rồi chỉnh theo trường. */
export default function MethodsStep({ schoolId, data, onDirty, onNext }: StepProps) {
  const { saveMethods } = useEditorActions(schoolId);
  const { cycle } = data;
  const { draft, set, dirty, commit } = useDraft<MethodDraft[]>(data.methods, cycle.updatedAt, onDirty);
  const [open, setOpen] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const used = new Set(draft.map((m) => m.code));
  const limits = methodLimits(cycle.admissionYear);
  const counted = draft.filter((m) => !UNCOUNTED_METHODS.includes(m.code)).length;
  const edit = (i: number, patch: Partial<MethodDraft>) => set(draft.map((m, j) => (j === i ? { ...m, ...patch } : m)));
  const add = (m: MethodDraft) => { set([...draft, m]); setOpen(draft.length); };
  const move = (i: number, by: number) => { const next = [...draft]; [next[i], next[i + by]] = [next[i + by]!, next[i]!]; set(next); setOpen(null); };
  const quotaOf = (id?: string) => data.quotas.filter((q) => q.methodId === id).reduce((a, q) => a + (q.quota ?? 0), 0);
  const save = async (then?: () => void) => {
    const at = draft.findIndex((m) => !m.code.trim() || m.name.trim().length < 3 || !weightsOk(m.details));
    if (at >= 0) { setOpen(at); setError(weightsOk(draft[at]!.details) ? "Nhập mã và tên phương thức." : `Tổng trọng số của phương thức ${draft[at]!.code} phải bằng 100%.`); return; }
    setError(null);
    if (dirty) await commit(() => saveMethods.mutateAsync({ id: cycle.id, methods: draft }));
    then?.();
  };
  return (
    <div>
      <div className="grid gap-4 lg:grid-cols-[1fr_300px]">
        <div className="space-y-3">
          {limits && counted > limits.school && <p role="note" className="rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm text-amber-900">Đợt có {counted} phương thức. Quy chế từ năm {cycle.admissionYear} cho mỗi trường tối đa {limits.school} phương thức, chưa tính tuyển thẳng. <a className="font-semibold underline" href={REGULATION_URL} target="_blank" rel="noreferrer">Xem Thông tư 95/2026</a></p>}
          {!draft.length && <p className="rounded-2xl border border-dashed border-[#d9dde5] bg-white p-10 text-center text-sm text-[#667085]">Chưa có phương thức. Chọn mẫu ở bên cạnh để bắt đầu.</p>}
          {draft.map((m, i) => (
            <article key={m.id ?? `new-${i}`} className="rounded-2xl border border-[#e6e8ed] bg-white" data-testid={`method-${m.code}`}>
              <div className="flex items-center gap-1 p-3 sm:p-4">
                <button type="button" aria-expanded={open === i} onClick={() => setOpen(open === i ? null : i)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                  <span className="shrink-0 rounded-lg bg-[#141d2f] px-2 py-1 text-xs font-bold text-white">{m.code || "Mã"}</span>
                  <span className="min-w-0 flex-1"><span className="block font-semibold leading-snug text-[#141d2f]">{m.name || "Phương thức mới"}</span>
                    <span className="block text-xs text-[#667085]">{[m.details.scaleMaximum ? `Thang ${fmt(m.details.scaleMaximum)}` : null, m.id && quotaOf(m.id) ? `${quotaOf(m.id).toLocaleString("vi-VN")} chỉ tiêu` : "Chưa có chỉ tiêu"].filter(Boolean).join(" · ")}</span></span>
                  <ChevronDown className={`h-4 w-4 shrink-0 text-[#98a2b3] transition ${open === i ? "rotate-180" : ""}`} />
                </button>
                <div className="hidden sm:flex"><Button type="button" variant="ghost" size="icon" disabled={!i} aria-label={`Đưa ${m.code} lên`} onClick={() => move(i, -1)}><ArrowUp className="h-4 w-4" /></Button><Button type="button" variant="ghost" size="icon" disabled={i === draft.length - 1} aria-label={`Đưa ${m.code} xuống`} onClick={() => move(i, 1)}><ArrowDown className="h-4 w-4" /></Button></div>
                <Button type="button" variant="ghost" size="icon" aria-label={`Xóa phương thức ${m.code}`} onClick={() => { set(draft.filter((_, j) => j !== i)); setOpen(null); }}><Trash2 className="h-4 w-4" /></Button>
              </div>
              {open === i && <MethodForm m={m} onChange={(patch) => edit(i, patch)} />}
            </article>
          ))}
        </div>
        <aside className="lg:sticky lg:top-4 lg:self-start">
          <Section title="Thêm từ mẫu" hint="Mã và tên theo Thông tư 95/2026.">
            <ul className="space-y-2">
              {METHOD_TEMPLATES.map((t) => (
                <li key={t.code}><button type="button" disabled={used.has(t.code)} onClick={() => add(methodFromTemplate(t.code))} className="flex w-full items-start gap-2.5 rounded-xl border border-[#e6e8ed] p-2.5 text-left transition enabled:hover:border-[#bd1e46] disabled:opacity-45">
                  <span className="rounded-md bg-[#fdf0f3] px-1.5 py-0.5 text-xs font-bold text-[#bd1e46]">{t.code}</span><span className="min-w-0 text-sm"><span className="block font-medium leading-snug text-[#1d2939]">{t.name}</span><span className="text-xs text-[#667085]">{used.has(t.code) ? "Đã có trong đợt" : t.hint}</span></span>
                </button></li>
              ))}
            </ul>
            <Button type="button" variant="outline" size="sm" className="mt-3 w-full" onClick={() => add({ code: "", name: "", description: "", startDate: null, endDate: null, details: {} })}><Plus className="mr-1 h-4 w-4" />Phương thức khác</Button>
          </Section>
        </aside>
      </div>
      <SaveBar dirty={dirty} saving={saveMethods.isPending} error={error ?? saveMethods.error?.message} onSave={() => void save().catch(() => {})} onNext={() => void save(onNext).catch(() => {})} />
    </div>
  );
}
const weightsOk = (d: MethodDetails) => !d.components?.length || Math.abs(d.components.reduce((a, c) => a + c.weight, 0) - 1) < 0.0005;

function MethodForm({ m, onChange }: { m: MethodDraft; onChange: (patch: Partial<MethodDraft>) => void }) {
  const d = m.details;
  const setD = (patch: Partial<MethodDetails>) => onChange({ details: { ...d, ...patch } });
  const total = (d.components ?? []).reduce((a, c) => a + c.weight, 0);
  const area = (label: string, key: "conditions" | "threshold" | "documents" | "bonusPolicy", hint?: string) => <Field label={label} hint={hint}><textarea className={inputClass} rows={3} value={d[key] ?? ""} onChange={(e) => setD({ [key]: e.target.value })} /></Field>;
  return (
    <div className="space-y-4 border-t border-[#eef0f3] p-4">
      <div className="grid gap-4 sm:grid-cols-[110px_1fr]">
        <Field label="Mã" required><input className={inputClass} value={m.code} onChange={(e) => onChange({ code: e.target.value.toUpperCase().trim() })} /></Field>
        <Field label="Tên phương thức" required><input className={inputClass} value={m.name} onChange={(e) => onChange({ name: e.target.value })} /></Field>
      </div>
      <Field label="Mô tả ngắn cho thí sinh"><input className={inputClass} value={m.description ?? ""} onChange={(e) => onChange({ description: e.target.value })} /></Field>
      <div className="grid gap-4 sm:grid-cols-[110px_1fr]">
        <Field label="Thang điểm"><NumberInput value={d.scaleMaximum} onChange={(v) => setD({ scaleMaximum: v })} label="Thang điểm" /></Field>
        <Field label="Cách tính điểm"><input className={inputClass} maxLength={200} value={d.scoringBasis ?? ""} onChange={(e) => setD({ scoringBasis: e.target.value })} /></Field>
      </div>
      {(m.code === "600" || !!d.components?.length) && <fieldset className="rounded-xl bg-[#f8f9fb] p-3.5">
        <legend className="float-left mb-2 text-sm font-medium text-slate-700">Thành phần điểm của phương thức kết hợp</legend>
        <div className="clear-both space-y-2">{(d.components ?? []).map((c, i) => (
          <div key={i} className="flex items-center gap-2">
            <input aria-label={`Thành phần ${i + 1}`} className={inputClass} value={c.label} onChange={(e) => setD({ components: d.components!.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)) })} />
            <div className="w-20 shrink-0"><NumberInput label={`Trọng số ${i + 1} (%)`} value={c.weight * 100} onChange={(v) => setD({ components: d.components!.map((x, j) => (j === i ? { ...x, weight: Math.min(1, (v ?? 0) / 100) } : x)) })} /></div><span className="text-sm text-[#667085]">%</span>
            <Button type="button" variant="ghost" size="icon" aria-label={`Xóa thành phần ${i + 1}`} onClick={() => setD({ components: d.components!.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></Button>
          </div>
        ))}</div>
        <div className="mt-2 flex items-center justify-between"><Button type="button" variant="outline" size="sm" onClick={() => setD({ components: [...(d.components ?? []), { label: "", weight: d.components?.length ? 0 : 1 }] })}><Plus className="mr-1 h-4 w-4" />Thêm thành phần</Button>
          {!!d.components?.length && <p className={`text-sm font-semibold ${weightsOk(d) ? "text-emerald-700" : "text-red-700"}`} role="status">Tổng {fmt(total * 100)}%{weightsOk(d) ? "" : ", cần đúng 100%"}</p>}</div>
      </fieldset>}
      <div className="grid gap-4 lg:grid-cols-2">{area("Điều kiện", "conditions", "Mỗi dòng một điều kiện")}{area("Ngưỡng đầu vào", "threshold")}{area("Hồ sơ riêng của phương thức", "documents", "Mỗi dòng một giấy tờ")}{area("Điểm cộng, điểm thưởng", "bonusPolicy")}</div>
      <div className="grid gap-4 sm:grid-cols-2"><Field label="Nhận hồ sơ từ" hint="Để trống nếu theo lịch chung của đợt"><input type="date" className={inputClass} value={m.startDate ?? ""} onChange={(e) => onChange({ startDate: e.target.value || null })} /></Field><Field label="Đến"><input type="date" className={inputClass} value={m.endDate ?? ""} onChange={(e) => onChange({ endDate: e.target.value || null })} /></Field></div>
    </div>
  );
}

/** Ô số nhận cả dấu phẩy; giữ nguyên chữ đang gõ ("12,") cho tới khi rời ô. */
function NumberInput({ value, onChange, label }: { value?: number; onChange: (v: number | undefined) => void; label: string }) {
  const [text, setText] = useState<string | null>(null);
  const bad = text != null && Number.isNaN(decimal(text.replace(/[.,]$/, "")));
  return <input aria-label={label} aria-invalid={bad} inputMode="decimal" className={`${inputClass} ${bad ? "border-red-400" : ""}`} value={text ?? fmt(value)} onBlur={() => setText(null)}
    onChange={(e) => { setText(e.target.value); const v = decimal(e.target.value.replace(/[.,]$/, "")); if (!Number.isNaN(v)) onChange(v ?? undefined); }} />;
}
