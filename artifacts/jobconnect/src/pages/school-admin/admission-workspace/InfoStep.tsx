import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/recruitment/shared";
import { useEditorActions, type CycleDetails } from "@/recruitment/admission-editor";
import { SaveBar, Section } from "./ui";
import { useDraft, type StepProps } from "./use-draft";

/** Bước 1: thông tin thí sinh đọc đầu tiên. Bước 5 (lịch, hồ sơ, hỏi đáp) dùng cùng cách lưu. */
export function InfoStep({ schoolId, data, onDirty, onNext }: StepProps) {
  const { saveCycle } = useEditorActions(schoolId);
  const { cycle } = data;
  const { draft, set, dirty, commit } = useDraft({ cycleName: cycle.cycleName, admissionYear: cycle.admissionYear, startDate: cycle.startDate, endDate: cycle.endDate, applyUrl: cycle.applyUrl, sourceUrl: cycle.sourceUrl, details: cycle.details }, cycle.updatedAt, onDirty);
  const d = draft.details;
  const setD = (patch: Partial<CycleDetails>) => set({ ...draft, details: { ...d, ...patch } });
  const dateError = draft.startDate && draft.endDate && draft.endDate < draft.startDate ? "Ngày kết thúc phải sau ngày bắt đầu" : undefined;
  const save = async (then?: () => void) => {
    if (dirty) {
      const { intro, highlights, audience, sourcingArea, priorityPolicy, conversionRule, tieBreak, scholarships, hotline, email, address } = d;
      await commit(() => saveCycle.mutateAsync({ id: cycle.id, ...draft, applyUrl: draft.applyUrl || null, sourceUrl: draft.sourceUrl || null,
        details: { intro, highlights: highlights?.map((h) => h.trim()).filter(Boolean), audience, sourcingArea, priorityPolicy, conversionRule, tieBreak, scholarships, hotline, email, address } }));
    }
    then?.();
  };
  const area = (label: string, key: "intro" | "audience" | "sourcingArea" | "priorityPolicy" | "conversionRule" | "tieBreak" | "scholarships", rows: number, hint?: string, required?: boolean) => (
    <Field label={label} hint={hint} required={required}><textarea className={inputClass} rows={rows} value={d[key] ?? ""} onChange={(e) => setD({ [key]: e.target.value })} /></Field>
  );
  return (
    <div>
      <div className="space-y-4">
        <Section title="Đợt tuyển sinh">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="sm:col-span-2 lg:col-span-3"><Field label="Tên đợt" required><input className={inputClass} value={draft.cycleName} onChange={(e) => set({ ...draft, cycleName: e.target.value })} /></Field></div>
            <Field label="Năm tuyển sinh" required><input className={inputClass} type="number" value={draft.admissionYear} onChange={(e) => set({ ...draft, admissionYear: Number(e.target.value) })} /></Field>
            <Field label="Bắt đầu nhận hồ sơ" required><input className={inputClass} type="date" value={draft.startDate ?? ""} onChange={(e) => set({ ...draft, startDate: e.target.value || null })} /></Field>
            <Field label="Hạn nhận hồ sơ" required error={dateError}><input className={inputClass} type="date" value={draft.endDate ?? ""} onChange={(e) => set({ ...draft, endDate: e.target.value || null })} /></Field>
            <div className="sm:col-span-2"><Field label="Trang đăng ký xét tuyển" hint="Nút “Đăng ký xét tuyển” sẽ mở trang này"><input className={inputClass} type="url" placeholder="https://" value={draft.applyUrl ?? ""} onChange={(e) => set({ ...draft, applyUrl: e.target.value })} /></Field></div>
          </div>
        </Section>
        <Section title="Giới thiệu và điểm nổi bật" hint="Phần thí sinh đọc đầu tiên. Viết ngắn, nêu điều trường làm tốt và có số liệu kiểm chứng được.">
          <div className="space-y-4">
            {area("Giới thiệu", "intro", 4)}
            <div><p className="mb-1 text-sm font-medium text-slate-700">Điểm nổi bật</p>
              <div className="space-y-2">{(d.highlights ?? []).map((h, i) => (
                <div key={i} className="flex gap-2"><input aria-label={`Điểm nổi bật ${i + 1}`} className={inputClass} maxLength={160} value={h} onChange={(e) => setD({ highlights: d.highlights!.map((x, j) => (j === i ? e.target.value : x)) })} />
                  <Button type="button" variant="ghost" size="icon" aria-label={`Xóa điểm nổi bật ${i + 1}`} onClick={() => setD({ highlights: d.highlights!.filter((_, j) => j !== i) })}><Trash2 className="h-4 w-4" /></Button></div>
              ))}</div>
              {(d.highlights?.length ?? 0) < 8 && <Button type="button" variant="outline" size="sm" className="mt-2" onClick={() => setD({ highlights: [...(d.highlights ?? []), ""] })}><Plus className="mr-1 h-4 w-4" />Thêm điểm nổi bật</Button>}
            </div>
          </div>
        </Section>
        <Section title="Điều kiện và chính sách">
          <div className="grid gap-4 lg:grid-cols-2">
            {area("Đối tượng và điều kiện dự tuyển", "audience", 4, undefined, true)}{area("Phạm vi tuyển sinh", "sourcingArea", 4)}
            {area("Chính sách ưu tiên", "priorityPolicy", 3)}{area("Quy đổi điểm giữa các phương thức", "conversionRule", 3)}
            {area("Tiêu chí phụ khi bằng điểm", "tieBreak", 3)}{area("Học bổng", "scholarships", 3, "Mỗi dòng một loại học bổng")}
          </div>
        </Section>
        <Section title="Liên hệ tư vấn" hint="Cần ít nhất điện thoại hoặc email.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Điện thoại tư vấn"><input className={inputClass} value={d.hotline ?? ""} onChange={(e) => setD({ hotline: e.target.value })} /></Field>
            <Field label="Email tuyển sinh"><input className={inputClass} type="email" value={d.email ?? ""} onChange={(e) => setD({ email: e.target.value })} /></Field>
            <Field label="Địa chỉ nộp hồ sơ"><input className={inputClass} value={d.address ?? ""} onChange={(e) => setD({ address: e.target.value })} /></Field>
            <Field label="Đường dẫn đề án tuyển sinh" hint="Để thí sinh đối chiếu bản gốc"><input className={inputClass} type="url" placeholder="https://" value={draft.sourceUrl ?? ""} onChange={(e) => set({ ...draft, sourceUrl: e.target.value })} /></Field>
          </div>
        </Section>
      </div>
      <SaveBar dirty={dirty} saving={saveCycle.isPending} error={saveCycle.error?.message} onSave={() => void save().catch(() => {})} onNext={() => void save(onNext).catch(() => {})} />
    </div>
  );
}

export function ScheduleStep({ schoolId, data, onDirty, onNext }: StepProps) {
  const { saveCycle } = useEditorActions(schoolId);
  const { cycle } = data;
  const { draft, set, dirty, commit } = useDraft({ milestones: cycle.details.milestones ?? [], documents: cycle.details.documents ?? [], faqs: cycle.details.faqs ?? [] }, cycle.updatedAt, onDirty);
  const { milestones, documents, faqs } = draft;
  const [localError, setLocalError] = useState<string | null>(null);
  const save = async (then?: () => void) => {
    const bad = milestones.find((m) => m.date && m.endDate && m.endDate < m.date);
    if (bad) { setLocalError(`Mốc “${bad.label}” có ngày kết thúc trước ngày bắt đầu.`); return; }
    setLocalError(null);
    if (dirty) await commit(() => saveCycle.mutateAsync({ id: cycle.id, details: {
      milestones: milestones.filter((m) => m.label.trim()), documents: documents.filter((x) => x.name.trim()), faqs: faqs.filter((f) => f.q.trim() && f.a.trim()),
    } }));
    then?.();
  };
  const del = (label: string, onClick: () => void) => <Button type="button" variant="ghost" size="icon" className="shrink-0" aria-label={label} onClick={onClick}><Trash2 className="h-4 w-4" /></Button>;
  const add = (label: string, onClick: () => void) => <Button type="button" variant="outline" size="sm" className="mt-3" onClick={onClick}><Plus className="mr-1 h-4 w-4" />{label}</Button>;
  return (
    <div>
      <div className="space-y-4">
        <Section title="Lịch tuyển sinh" hint="Mốc chưa có ngày vẫn hiện với dòng “Trường sẽ thông báo”. Trang công khai tự đếm ngược tới mốc gần nhất. Ngày có sẵn trong mẫu lấy theo kế hoạch chung của Bộ, hãy đối chiếu trước khi công bố.">
          <ol className="space-y-3">{milestones.map((m, i) => {
            const edit = (patch: Partial<typeof m>) => set({ ...draft, milestones: milestones.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
            return (
              <li key={i} className="flex gap-2 rounded-xl border border-[#eef0f3] p-3">
                <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1fr_150px_150px]">
                  <input aria-label={`Tên mốc ${i + 1}`} className={inputClass} placeholder="Tên mốc" value={m.label} onChange={(e) => edit({ label: e.target.value })} />
                  <input aria-label={`Ngày bắt đầu mốc ${i + 1}`} type="date" className={inputClass} value={m.date ?? ""} onChange={(e) => edit({ date: e.target.value || null })} />
                  <input aria-label={`Ngày kết thúc mốc ${i + 1}`} type="date" className={inputClass} value={m.endDate ?? ""} onChange={(e) => edit({ endDate: e.target.value || null })} />
                  <input aria-label={`Ghi chú mốc ${i + 1}`} className={`${inputClass} sm:col-span-3`} placeholder="Ghi chú (không bắt buộc)" value={m.note ?? ""} onChange={(e) => edit({ note: e.target.value })} />
                </div>{del(`Xóa mốc ${i + 1}`, () => set({ ...draft, milestones: milestones.filter((_, j) => j !== i) }))}
              </li>
            );
          })}</ol>
          {add("Thêm mốc", () => set({ ...draft, milestones: [...milestones, { label: "" }] }))}
        </Section>
        <Section title="Hồ sơ thí sinh cần chuẩn bị">
          <ul className="space-y-2">{documents.map((doc, i) => {
            const edit = (patch: Partial<typeof doc>) => set({ ...draft, documents: documents.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
            return (
              <li key={i} className="flex items-center gap-2">
                <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-[1.4fr_1fr_auto] sm:items-center">
                  <input aria-label={`Giấy tờ ${i + 1}`} className={inputClass} placeholder="Tên giấy tờ" value={doc.name} onChange={(e) => edit({ name: e.target.value })} />
                  <input aria-label={`Ghi chú giấy tờ ${i + 1}`} className={inputClass} placeholder="Ghi chú" value={doc.note ?? ""} onChange={(e) => edit({ note: e.target.value })} />
                  <label className="flex items-center gap-1.5 text-sm text-[#475467]"><input type="checkbox" checked={doc.required !== false} onChange={(e) => edit({ required: e.target.checked })} />Bắt buộc</label>
                </div>{del(`Xóa giấy tờ ${i + 1}`, () => set({ ...draft, documents: documents.filter((_, j) => j !== i) }))}
              </li>
            );
          })}</ul>
          {add("Thêm giấy tờ", () => set({ ...draft, documents: [...documents, { name: "", required: true }] }))}
        </Section>
        <Section title="Câu hỏi thường gặp" hint="Trả lời sẵn những câu phụ huynh và thí sinh hay hỏi, phòng tuyển sinh đỡ phải trả lời lại.">
          <ul className="space-y-3">{faqs.map((f, i) => {
            const edit = (patch: Partial<typeof f>) => set({ ...draft, faqs: faqs.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
            return (
              <li key={i} className="flex gap-2 rounded-xl border border-[#eef0f3] p-3"><div className="min-w-0 flex-1 space-y-2">
                <input aria-label={`Câu hỏi ${i + 1}`} className={inputClass} placeholder="Câu hỏi" value={f.q} onChange={(e) => edit({ q: e.target.value })} />
                <textarea aria-label={`Trả lời ${i + 1}`} className={inputClass} rows={2} placeholder="Câu trả lời" value={f.a} onChange={(e) => edit({ a: e.target.value })} />
              </div>{del(`Xóa câu hỏi ${i + 1}`, () => set({ ...draft, faqs: faqs.filter((_, j) => j !== i) }))}</li>
            );
          })}</ul>
          {add("Thêm câu hỏi", () => set({ ...draft, faqs: [...faqs, { q: "", a: "" }] }))}
        </Section>
      </div>
      <SaveBar dirty={dirty} saving={saveCycle.isPending} error={localError ?? saveCycle.error?.message} onSave={() => void save().catch(() => {})} onNext={() => void save(onNext).catch(() => {})} />
    </div>
  );
}
