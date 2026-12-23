import { useMemo, useState } from "react";
import { ClipboardPaste, Download, Plus, Search, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { ErrorNote, inputClass, Spinner } from "@/recruitment/shared";
import { useEditorActions, useEditorPrograms, type EditorPayload, type EditorProgram, type QuotaDraft } from "@/recruitment/admission-editor";
import { COMBINATIONS, methodLimits, UNCOUNTED_METHODS } from "@/recruitment/admission-templates";
import { digits, primary, SaveBar, smallInput } from "./ui";
import { useDraft, type StepProps } from "./use-draft";

type Row = { programId: string; quotas: Record<string, number | null>; ids: Record<string, string>; combinations: string[]; tuition: number | null; period: string; scholarship: string };
/** Những phương thức này không xét theo tổ hợp ba môn thi. */
const NO_COMBINATION = ["300", "301", "401", "402", "403", "500"];
const PERIODS = ["năm học", "học kỳ", "tín chỉ", "khóa"];

/** Máy chủ lưu một dòng cho mỗi ngành và phương thức; trường nhìn một dòng cho mỗi ngành. */
export function toRows(quotas: EditorPayload["quotas"]): Row[] {
  const rows = new Map<string, Row>();
  for (const q of quotas) {
    const row = rows.get(q.programId) ?? { programId: q.programId, quotas: {}, ids: {}, combinations: [], tuition: null, period: "", scholarship: "" };
    row.quotas[q.methodId] = q.quota == null ? row.quotas[q.methodId] ?? null : (row.quotas[q.methodId] ?? 0) + q.quota;
    row.ids[q.methodId] ??= q.id;
    row.combinations = [...new Set([...row.combinations, ...q.combinations])];
    row.tuition ??= q.tuitionAmount;
    row.period ||= q.tuitionPeriod ?? "";
    row.scholarship ||= q.scholarshipDetails ?? "";
    rows.set(q.programId, row);
  }
  return [...rows.values()];
}
export function fromRows(rows: Row[], methods: { id: string; code: string }[]): QuotaDraft[] {
  return rows.flatMap((r) => {
    const filled = methods.filter((m) => r.quotas[m.id] != null);
    // Ngành chưa có chỉ tiêu vẫn được giữ lại ở phương thức đầu, để trường không mất dòng đang làm dở.
    return (filled.length ? filled : methods.slice(0, 1)).map((m) => ({
      ...(r.ids[m.id] ? { id: r.ids[m.id] } : {}), programId: r.programId, methodId: m.id, quota: r.quotas[m.id] ?? null, combinations: NO_COMBINATION.includes(m.code) ? [] : r.combinations,
      tuitionAmount: r.tuition, tuitionPeriod: r.tuition == null ? null : r.period || PERIODS[0]!, scholarshipDetails: r.scholarship || null,
    }));
  });
}
const comboList = (text: string) => [...new Set(text.toUpperCase().split(/[\s,;/]+/).filter((c) => /^[A-Z]\d{2}$/.test(c)))];
const emptyRow = (programId: string): Row => ({ programId, quotas: {}, ids: {}, combinations: [], tuition: null, period: PERIODS[0]!, scholarship: "" });

/** Bước 3: bảng ngành, chỉ tiêu, tổ hợp, học phí. */
export default function QuotaStep({ schoolId, data, onDirty, onNext }: StepProps) {
  const programs = useEditorPrograms(schoolId);
  const { saveQuotas } = useEditorActions(schoolId);
  const { cycle, methods } = data;
  const { draft: rows, set, dirty, commit } = useDraft<Row[]>(toRows(data.quotas), cycle.updatedAt, onDirty);
  const [panel, setPanel] = useState<"pick" | "paste" | null>(null);
  const [q, setQ] = useState("");
  const byId = useMemo(() => new Map((programs.data ?? []).map((p) => [p.id, p])), [programs.data]);
  if (programs.isLoading) return <Spinner />;
  if (programs.error) return <ErrorNote error={programs.error} onRetry={() => void programs.refetch()} />;
  if (!methods.length) return <p className="rounded-2xl border border-dashed border-[#d9dde5] bg-white p-10 text-center text-sm text-[#667085]">Lưu ít nhất một phương thức ở bước 2 trước, rồi quay lại nhập chỉ tiêu từng ngành.</p>;

  const edit = (id: string, patch: Partial<Row>) => set(rows.map((r) => (r.programId === id ? { ...r, ...patch } : r)));
  const total = (methodId: string) => rows.reduce((a, r) => a + (r.quotas[methodId] ?? 0), 0);
  const limit = methodLimits(cycle.admissionYear)?.program;
  const over = limit ? rows.filter((r) => methods.filter((m) => !UNCOUNTED_METHODS.includes(m.code) && (r.quotas[m.id] ?? 0) > 0).length > limit) : [];
  const word = q.trim().toLocaleLowerCase("vi");
  const shown = rows.filter((r) => { const p = byId.get(r.programId); return !word || `${p?.name} ${p?.code}`.toLocaleLowerCase("vi").includes(word); });
  const save = async (then?: () => void) => {
    if (dirty) await commit(() => saveQuotas.mutateAsync({ id: cycle.id, rows: fromRows(rows, methods) }));
    then?.();
  };
  return (
    <div>
      <section className="rounded-2xl border border-[#e6e8ed] bg-white">
        <div className="flex flex-wrap items-center gap-2 p-4">
          <div className="mr-auto"><h2 className="font-bold text-[#141d2f]">Ngành, chỉ tiêu, tổ hợp và học phí</h2><p className="text-sm text-[#667085]">{rows.length} ngành, tổng {methods.reduce((a, m) => a + total(m.id), 0).toLocaleString("vi-VN")} chỉ tiêu</p></div>
          {rows.length > 8 && <div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-[#98a2b3]" /><input aria-label="Tìm ngành trong bảng" placeholder="Tìm ngành" value={q} onChange={(e) => setQ(e.target.value)} className={`${smallInput} !w-44 pl-8`} /></div>}
          <Button type="button" variant="outline" size="sm" onClick={() => setPanel("paste")}><ClipboardPaste className="mr-1.5 h-4 w-4" />Dán từ Excel</Button>
          <Button type="button" size="sm" className={primary} onClick={() => setPanel("pick")}><Plus className="mr-1 h-4 w-4" />Thêm ngành</Button>
        </div>
        {over.length > 0 && <p role="note" className="mx-4 mb-3 rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900">{over.length} ngành dùng quá {limit} phương thức. Quy chế từ năm {cycle.admissionYear} cho mỗi ngành tối đa {limit} phương thức, chưa tính tuyển thẳng: {over.slice(0, 3).map((r) => byId.get(r.programId)?.name).join(", ")}{over.length > 3 ? "…" : ""}.</p>}
        {!rows.length ? <p className="border-t border-[#eef0f3] p-10 text-center text-sm text-[#667085]">Chưa có ngành nào. Bấm “Thêm ngành” để chọn, hoặc “Dán từ Excel” để đưa cả bảng vào một lần.</p> : <>
          <QuickFill rows={rows} set={set} />
          <div className="overflow-x-auto">
            <table className="w-full text-sm" style={{ minWidth: 700 + methods.length * 92 }}>
              <thead><tr className="border-y border-[#e6e8ed] bg-[#f8f9fb] text-left text-xs text-[#667085]">
                <th className="sticky left-0 z-10 min-w-[190px] bg-[#f8f9fb] px-4 py-2.5 font-semibold">Ngành</th>
                {methods.map((m) => <th key={m.id} title={m.name} className="w-[92px] px-1.5 font-semibold">Chỉ tiêu <span className="rounded bg-[#141d2f] px-1 py-0.5 text-[11px] text-white">{m.code}</span></th>)}
                <th className="min-w-[190px] px-1.5 font-semibold">Tổ hợp</th><th className="w-[260px] px-1.5 font-semibold">Học phí (đồng)</th><th className="w-10" />
              </tr></thead>
              <tbody>{shown.map((r) => {
                const p = byId.get(r.programId);
                return (
                  <tr key={r.programId} className="border-b border-[#eef0f3] align-top last:border-0">
                    <td className="sticky left-0 z-10 bg-white px-4 py-2.5"><p className="font-medium leading-snug text-[#141d2f]">{p?.name ?? "Ngành đã ẩn"}</p><p className="text-xs text-[#667085]">{p?.code}</p></td>
                    {methods.map((m) => <td key={m.id} className="px-1.5 py-2.5"><input aria-label={`Chỉ tiêu ${p?.name} phương thức ${m.code}`} inputMode="numeric" className={`${smallInput} text-right tabular-nums`} value={r.quotas[m.id] ?? ""} onChange={(e) => edit(r.programId, { quotas: { ...r.quotas, [m.id]: digits(e.target.value) } })} /></td>)}
                    <td className="px-1.5 py-2.5"><Combos label={p?.name ?? ""} value={r.combinations} onChange={(combinations) => edit(r.programId, { combinations })} /></td>
                    <td className="px-1.5 py-2.5"><div className="flex gap-1.5"><input aria-label={`Học phí ${p?.name}`} inputMode="numeric" className={`${smallInput} !w-32 shrink-0 text-right tabular-nums`} value={r.tuition?.toLocaleString("vi-VN") ?? ""} onChange={(e) => edit(r.programId, { tuition: digits(e.target.value) })} />
                      <select aria-label={`Kỳ học phí ${p?.name}`} className={`${smallInput} !w-28 shrink-0 px-1.5`} value={r.period || PERIODS[0]} onChange={(e) => edit(r.programId, { period: e.target.value })}>{[...new Set([...PERIODS, r.period].filter(Boolean))].map((x) => <option key={x}>{x}</option>)}</select></div></td>
                    <td className="py-2.5 pr-2"><Button type="button" variant="ghost" size="icon" className="h-9 w-9" aria-label={`Bỏ ngành ${p?.name} khỏi đợt`} onClick={() => set(rows.filter((x) => x.programId !== r.programId))}><Trash2 className="h-4 w-4" /></Button></td>
                  </tr>
                );
              })}</tbody>
              <tfoot><tr className="border-t border-[#e6e8ed] bg-[#f8f9fb] font-bold text-[#141d2f]"><td className="sticky left-0 z-10 bg-[#f8f9fb] px-4 py-2.5">Tổng</td>{methods.map((m) => <td key={m.id} className="px-4 text-right tabular-nums">{total(m.id).toLocaleString("vi-VN")}</td>)}<td colSpan={3} /></tr></tfoot>
            </table>
          </div>
        </>}
      </section>
      <SaveBar dirty={dirty} saving={saveQuotas.isPending} error={saveQuotas.error?.message} onSave={() => void save().catch(() => {})} onNext={() => void save(onNext).catch(() => {})} />
      <Sheet open={!!panel} onOpenChange={(v) => !v && setPanel(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-xl">
          {panel === "pick" && <PickPrograms schoolId={schoolId} programs={programs.data ?? []} taken={new Set(rows.map((r) => r.programId))} onAdd={(ids) => { set([...rows, ...ids.map(emptyRow)]); setPanel(null); }} />}
          {panel === "paste" && <PasteTable schoolId={schoolId} programs={programs.data ?? []} methods={methods} rows={rows} onApply={(next) => { set(next); setPanel(null); }} />}
        </SheetContent>
      </Sheet>
    </div>
  );
}

function QuickFill({ rows, set }: { rows: Row[]; set: (rows: Row[]) => void }) {
  const [combos, setCombos] = useState("");
  const [fee, setFee] = useState<number | null>(null);
  const list = comboList(combos);
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#eef0f3] px-4 py-3 text-sm text-[#475467]">
      <span className="font-medium">Điền nhanh cho ngành còn trống:</span>
      <span className="flex items-center gap-1.5"><input aria-label="Tổ hợp điền nhanh" placeholder="A00, A01, D01" className={`${smallInput} !w-36`} value={combos} onChange={(e) => setCombos(e.target.value)} /><Button type="button" size="sm" variant="outline" disabled={!list.length} onClick={() => set(rows.map((r) => (r.combinations.length ? r : { ...r, combinations: list })))}>Tổ hợp</Button></span>
      <span className="flex items-center gap-1.5"><input aria-label="Học phí điền nhanh" inputMode="numeric" placeholder="32.000.000" className={`${smallInput} !w-32 text-right`} value={fee?.toLocaleString("vi-VN") ?? ""} onChange={(e) => setFee(digits(e.target.value))} /><Button type="button" size="sm" variant="outline" disabled={fee == null} onClick={() => set(rows.map((r) => (r.tuition != null ? r : { ...r, tuition: fee })))}>Học phí</Button></span>
    </div>
  );
}

function Combos({ value, onChange, label }: { value: string[]; onChange: (v: string[]) => void; label: string }) {
  const [text, setText] = useState("");
  const add = (raw: string) => { const found = comboList(raw); if (found.length) onChange([...new Set([...value, ...found])]); setText(""); };
  return (
    <div className="flex min-h-9 flex-wrap items-center gap-1 rounded-lg border border-[#d9dde5] px-1.5 py-1 focus-within:border-[#bd1e46]">
      {value.map((c) => <button key={c} type="button" title={COMBINATIONS[c]} aria-label={`Bỏ tổ hợp ${c}`} onClick={() => onChange(value.filter((x) => x !== c))} className="rounded-md bg-[#fdf0f3] px-1.5 py-0.5 text-xs font-semibold text-[#bd1e46] hover:bg-[#f9dfe6]">{c} ×</button>)}
      <input list="cc-combinations" aria-label={`Thêm tổ hợp ${label}`} placeholder={value.length ? "" : "A00, D01"} value={text} className="h-6 w-16 min-w-0 flex-1 bg-transparent px-1 text-sm outline-none placeholder:text-[#98a2b3]"
        onChange={(e) => (/^[a-z]\d{2}$/i.test(e.target.value.trim()) || /[\s,;]$/.test(e.target.value) ? add(e.target.value) : setText(e.target.value))} onBlur={() => text && add(text)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(text); } if (e.key === "Backspace" && !text) onChange(value.slice(0, -1)); }} />
      <datalist id="cc-combinations">{Object.entries(COMBINATIONS).map(([c, s]) => <option key={c} value={c}>{s}</option>)}</datalist>
    </div>
  );
}

function PickPrograms({ schoolId, programs, taken, onAdd }: { schoolId: number; programs: EditorProgram[]; taken: Set<string>; onAdd: (ids: string[]) => void }) {
  const { addPrograms } = useEditorActions(schoolId);
  const { toast } = useToast();
  const [q, setQ] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [fresh, setFresh] = useState({ code: "", name: "" });
  const word = q.trim().toLocaleLowerCase("vi");
  const free = programs.filter((p) => !taken.has(p.id));
  const list = free.filter((p) => !word || `${p.name} ${p.code}`.toLocaleLowerCase("vi").includes(word));
  return (
    <>
      <SheetHeader><SheetTitle>Thêm ngành vào đợt</SheetTitle><SheetDescription>Chọn từ danh mục ngành của trường hoặc khai ngành mới.</SheetDescription></SheetHeader>
      <div className="mt-4 space-y-4">
        {free.length > 0 && <>
          <input aria-label="Tìm ngành" placeholder="Tìm tên hoặc mã ngành" className={inputClass} value={q} onChange={(e) => setQ(e.target.value)} />
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={list.length > 0 && list.every((p) => picked.includes(p.id))} onChange={(e) => setPicked(e.target.checked ? [...new Set([...picked, ...list.map((p) => p.id)])] : picked.filter((id) => !list.some((p) => p.id === id)))} />Chọn cả {list.length} ngành</label>
          <ul className="max-h-[45vh] divide-y divide-[#eef0f3] overflow-y-auto rounded-xl border border-[#e6e8ed]">{list.map((p) => (
            <li key={p.id}><label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 text-sm hover:bg-[#f8f9fb]"><input type="checkbox" checked={picked.includes(p.id)} onChange={(e) => setPicked(e.target.checked ? [...picked, p.id] : picked.filter((x) => x !== p.id))} /><span className="flex-1">{p.name}</span><span className="text-xs text-[#667085]">{p.code}</span></label></li>
          ))}</ul>
          <Button type="button" className={`w-full ${primary}`} disabled={!picked.length} onClick={() => onAdd(picked)}>Thêm {picked.length || ""} ngành đã chọn</Button>
        </>}
        <form className="rounded-xl bg-[#f8f9fb] p-4" onSubmit={(e) => { e.preventDefault(); addPrograms.mutate([fresh], {
          onSuccess: (r) => { toast({ title: r.created ? "Đã thêm vào danh mục ngành" : "Mã ngành này đã có", description: r.created ? "Chọn ngành trong danh sách để đưa vào đợt." : undefined }); if (r.created) { setFresh({ code: "", name: "" }); setQ(fresh.code); } },
          onError: (err) => toast({ title: "Chưa thêm được", description: err.message, variant: "destructive" }) }); }}>
          <p className="mb-2 text-sm font-semibold text-[#141d2f]">Khai ngành mới</p>
          <div className="grid gap-2 sm:grid-cols-[130px_1fr_auto]"><input required aria-label="Mã ngành mới" placeholder="7480201" className={inputClass} value={fresh.code} onChange={(e) => setFresh({ ...fresh, code: e.target.value })} /><input required minLength={2} aria-label="Tên ngành mới" placeholder="Tên ngành" className={inputClass} value={fresh.name} onChange={(e) => setFresh({ ...fresh, name: e.target.value })} /><Button type="submit" variant="outline" disabled={addPrograms.isPending}>Thêm</Button></div>
        </form>
      </div>
    </>
  );
}

function PasteTable({ schoolId, programs, methods, rows, onApply }: { schoolId: number; programs: EditorProgram[]; methods: { id: string; code: string }[]; rows: Row[]; onApply: (rows: Row[]) => void }) {
  const { addPrograms } = useEditorActions(schoolId);
  const [text, setText] = useState("");
  const [waiting, setWaiting] = useState(false);
  const columns = ["Mã ngành", "Tên ngành", ...methods.map((m) => `Chỉ tiêu ${m.code}`), "Tổ hợp", "Học phí một năm"];
  const known = new Map(programs.map((p) => [p.code.toLowerCase(), p]));
  const lines = text.split(/\r?\n/).filter((l) => l.trim()).map((l) => l.split("\t").map((c) => c.trim())).filter((c) => !/^mã/i.test(c[0] ?? ""));
  const parsed = lines.map((c, i) => ({
    code: c[0] ?? "", name: c[1] ?? "", quotas: methods.map((_, j) => digits(c[2 + j] ?? "")), combinations: comboList(c[2 + methods.length] ?? ""), tuition: digits(c[3 + methods.length] ?? ""),
    error: c.length < 3 ? `Dòng ${i + 1}: cần ít nhất 3 cột cách nhau bằng tab (chép thẳng từ Excel).` : !c[0] ? `Dòng ${i + 1}: thiếu mã ngành.` : !known.has(c[0].toLowerCase()) && !c[1] ? `Dòng ${i + 1}: ngành mới cần có tên.` : null,
  }));
  const errors = parsed.filter((p) => p.error);
  const missing = parsed.filter((p) => !p.error && !known.has(p.code.toLowerCase()));
  const duplicate = parsed.find((p, i) => parsed.findIndex((x) => x.code.toLowerCase() === p.code.toLowerCase()) !== i);
  const apply = () => {
    const next = new Map(rows.map((r) => [r.programId, r]));
    for (const p of parsed) {
      const program = known.get(p.code.toLowerCase());
      if (!program) continue;
      const row = next.get(program.id) ?? emptyRow(program.id);
      next.set(program.id, {
        ...row, quotas: { ...row.quotas, ...Object.fromEntries(methods.flatMap((m, j) => (p.quotas[j] == null ? [] : [[m.id, p.quotas[j]!]]))) },
        combinations: p.combinations.length ? p.combinations : row.combinations, ...(p.tuition == null ? {} : { tuition: p.tuition, period: PERIODS[0]! }),
      });
    }
    onApply([...next.values()]);
  };
  const download = () => {
    const body = [columns, ...programs.slice(0, 500).map((p) => [p.code, p.name, ...methods.map(() => ""), "", ""])].map((r) => r.map((c) => `"${String(c).replaceAll('"', '""')}"`).join(",")).join("\r\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\uFEFF", body], { type: "text/csv;charset=utf-8" })); a.download = "mau-chi-tieu-tuyen-sinh.csv"; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  return (
    <>
      <SheetHeader><SheetTitle>Dán bảng chỉ tiêu từ Excel</SheetTitle><SheetDescription>Bôi đen bảng trong Excel, chép rồi dán vào đây. Ngành chưa có trong danh mục sẽ được tạo.</SheetDescription></SheetHeader>
      <div className="mt-4 space-y-4">
        <div className="rounded-xl bg-[#f8f9fb] p-3.5 text-sm"><p className="mb-1.5 font-medium">Thứ tự cột</p><ol className="flex flex-wrap gap-1.5">{columns.map((c, i) => <li key={c} className="rounded-md border border-[#d9dde5] bg-white px-2 py-1 text-xs">{i + 1}. {c}</li>)}</ol>
          <Button type="button" variant="outline" size="sm" className="mt-3" onClick={download}><Download className="mr-1.5 h-4 w-4" />Tải file mẫu có sẵn ngành của trường</Button></div>
        <textarea aria-label="Bảng dán từ Excel" rows={9} className={`${inputClass} font-mono text-xs`} value={text} onChange={(e) => { setText(e.target.value); setWaiting(false); }} placeholder={`7480201\tCông nghệ thông tin\t${methods.map(() => "120").join("\t")}\tA00, A01, D01\t32000000`} />
        {parsed.length > 0 && <div className="text-sm" role="status"><p className="font-medium text-[#141d2f]">Đọc được {parsed.length - errors.length} ngành{missing.length ? `, trong đó ${missing.length} ngành mới` : ""}.</p>{errors.slice(0, 4).map((e) => <p key={e.error} className="text-red-700">{e.error}</p>)}{duplicate && <p className="text-red-700">Mã {duplicate.code} xuất hiện hai lần.</p>}</div>}
        {addPrograms.error && <ErrorNote error={addPrograms.error} />}
        {missing.length > 0 && !errors.length && !duplicate
          ? <Button type="button" className={`w-full ${primary}`} disabled={addPrograms.isPending || waiting} onClick={() => addPrograms.mutate(missing.map((m) => ({ code: m.code, name: m.name })), { onSuccess: () => setWaiting(true) })}>Tạo {missing.length} ngành mới</Button>
          : <Button type="button" className={`w-full ${primary}`} disabled={!parsed.length || !!errors.length || !!duplicate} onClick={apply}>Đưa {parsed.length || ""} ngành vào bảng</Button>}
      </div>
    </>
  );
}
