import { useEffect, useMemo, useState } from "react";
import { ClipboardPaste, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Empty, ErrorNote, Field, inputClass, Spinner } from "@/recruitment/shared";
import { useEditorActions, useEditorPrograms, useEditorScores, type EditorScore } from "@/recruitment/admission-editor";
import { COMBINATIONS, METHOD_TEMPLATES } from "@/recruitment/admission-templates";
import { viDate } from "@/components/admissions/AdmissionCycleView";
import { decimal, primary, SaveBar, Section, smallInput } from "./ui";

const TYPES = [
  { key: "CUTOFF" as const, label: "Điểm chuẩn", hint: "Điểm trúng tuyển, có sau khi xét tuyển xong" },
  { key: "FLOOR" as const, label: "Điểm sàn", hint: "Ngưỡng đầu vào, có trước khi thí sinh đăng ký" },
];
/** Trạng thái nói bằng việc trường cần làm tiếp, không bằng tên trong cơ sở dữ liệu. */
export function scoreState(s: Pick<EditorScore, "status" | "sourceUrl" | "sourceTitle" | "sourceDate" | "sourceExcerpt">): { label: string; tone: string } {
  if (s.status === "PUBLISHED" || s.status === "NOT_PUBLISHED") return { label: "Đang công khai", tone: "bg-emerald-50 text-emerald-700" };
  if (s.status === "RETRACTED") return { label: "Cần sửa lại", tone: "bg-red-50 text-red-700" };
  if (!s.sourceUrl || !s.sourceTitle || !s.sourceDate || !s.sourceExcerpt) return { label: "Thiếu thông báo gốc", tone: "bg-red-50 text-red-700" };
  return { label: "Chờ CareerConnect duyệt", tone: "bg-amber-50 text-amber-800" };
}
const show = (n: number | null | undefined) => (n == null ? "" : n.toLocaleString("vi-VN", { maximumFractionDigits: 3, useGrouping: false }));

/** Bảng nhập điểm: chọn năm, loại, phương thức một lần rồi gõ hoặc dán điểm cho mọi ngành. */
export default function ScoreGrid({ schoolId, year: initialYear, methods = [], cycle, onDirty }: {
  schoolId: number; year?: number; methods?: { code: string; name: string; details: { scaleMaximum?: number; scoringBasis?: string } }[]; cycle?: { id: string; admissionYear: number }; onDirty?: (dirty: boolean) => void;
}) {
  const programs = useEditorPrograms(schoolId);
  const scores = useEditorScores(schoolId);
  const { saveScores, removeScore } = useEditorActions(schoolId);
  const { toast } = useToast();
  const options = useMemo(() => {
    const all = [...methods, ...METHOD_TEMPLATES.filter((t) => !["300"].includes(t.code)), ...(scores.data?.rows ?? []).map((s) => ({ code: s.methodCode, name: s.methodLabel, details: { scaleMaximum: s.scaleMaximum, scoringBasis: s.scoringBasis } }))];
    return [...new Map([...all].reverse().map((m) => [m.code, m])).values()].sort((a, b) => a.code.localeCompare(b.code));
  }, [methods, scores.data]);
  const [year, setYear] = useState(initialYear ?? new Date().getFullYear());
  const [type, setType] = useState<"CUTOFF" | "FLOOR">("CUTOFF");
  const [code, setCode] = useState("100");
  const [combo, setCombo] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [head, setHead] = useState({ scale: "30", basis: "", url: "", title: "", date: "", excerpt: "" });
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [paste, setPaste] = useState<string | null>(null);
  const method = options.find((m) => m.code === code) ?? options[0];
  const all = scores.data?.rows ?? [];
  const current = all.filter((s) => s.admissionYear === year && s.scoreType === type && s.methodCode === code && (s.combinationCode ?? "") === combo);
  const stamp = current.map((s) => `${s.id}${s.score}${s.status}`).join();

  useEffect(() => {
    if (!scores.data) return;
    const sample = current.find((s) => s.sourceUrl) ?? current[0];
    setValues(Object.fromEntries(current.map((s) => [s.programId, show(s.score)])));
    setHead({
      scale: show(sample?.scaleMaximum ?? method?.details.scaleMaximum ?? 30), basis: sample?.scoringBasis ?? METHOD_TEMPLATES.find((t) => t.code === code)?.details.scoringBasis ?? method?.details.scoringBasis ?? "",
      url: sample?.sourceUrl ?? "", title: sample?.sourceTitle ?? "", date: sample?.sourceDate ?? "", excerpt: sample?.sourceExcerpt ?? "",
    });
    setDirty(false); setError(null);
    // Chỉ nạp lại khi đổi bộ chọn hoặc khi máy chủ có điểm mới, không ghi đè lên ô đang gõ.
  }, [year, type, code, combo, stamp, !!scores.data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { onDirty?.(dirty); }, [dirty]); // eslint-disable-line react-hooks/exhaustive-deps

  if (programs.isLoading || scores.isLoading) return <Spinner />;
  const failed = programs.error ?? scores.error;
  if (failed) return <ErrorNote error={failed} onRetry={() => { void programs.refetch(); void scores.refetch(); }} />;
  if (!programs.data?.length) return <Empty title="Chưa có ngành để nhập điểm" hint="Thêm ngành ở bước “Ngành và chỉ tiêu” của đợt tuyển sinh, rồi quay lại đây." />;

  const scale = decimal(head.scale);
  const change = <T extends unknown[]>(fn: (...a: T) => void) => (...a: T) => { fn(...a); setDirty(true); };
  const setValue = change((id: string, v: string) => setValues((s) => ({ ...s, [id]: v })));
  const setH = change((patch: Partial<typeof head>) => setHead((h) => ({ ...h, ...patch })));
  const bad = (v: string) => { const n = decimal(v); return n != null && (Number.isNaN(n) || (scale != null && n > scale)); };
  const lastYear = new Map(all.filter((s) => s.admissionYear === year - 1 && s.scoreType === type && s.methodCode === code && (s.combinationCode ?? "") === combo).map((s) => [s.programId, s.score]));
  const switchTo = (fn: () => void) => { if (dirty) { setError("Lưu điểm đang nhập trước khi chuyển sang bảng khác."); return; } fn(); };
  const sourceFields = [head.url, head.title, head.date, head.excerpt].map((v) => v.trim());
  const save = async () => {
    const rows = programs.data!.flatMap((p) => { const n = decimal(values[p.id] ?? ""); return n == null ? [] : [{ programId: p.id, combinationCode: combo || null, score: n }]; });
    if (!scale || Number.isNaN(scale)) return setError("Nhập thang điểm.");
    if (Object.values(values).some(bad)) return setError(`Có điểm sai định dạng hoặc vượt thang ${head.scale}. Ô sai được tô đỏ.`);
    if (!rows.length) return setError("Nhập điểm cho ít nhất một ngành.");
    if (!head.basis.trim()) return setError("Nhập cách tính điểm.");
    if (sourceFields.some(Boolean) && !sourceFields.every(Boolean)) return setError("Điền đủ bốn mục của thông báo gốc, hoặc để trống cả bốn nếu chưa có.");
    setError(null);
    try {
      const r = await saveScores.mutateAsync({
        admissionYear: year, scoreType: type, methodCode: code, methodLabel: method?.name ?? code, scaleMaximum: scale, scoringBasis: head.basis.trim(), cycleId: cycle?.admissionYear === year ? cycle.id : null,
        source: sourceFields.every(Boolean) ? { url: sourceFields[0]!, title: sourceFields[1]!, date: sourceFields[2]!, excerpt: sourceFields[3]! } : null, rows,
      });
      setDirty(false);
      toast({ title: `Đã lưu ${r.created + r.updated} điểm`, description: r.created + r.updated === 0 ? "Không có điểm nào thay đổi." : sourceFields.every(Boolean) ? "Điểm hiện công khai sau khi CareerConnect đối chiếu với thông báo của trường." : "Thêm thông báo gốc để CareerConnect duyệt công khai." });
    } catch (e) { setError((e as Error).message); }
  };
  const applyPaste = () => {
    const byCode = new Map(programs.data!.map((p) => [p.code.toLowerCase(), p.id]));
    const unknown: string[] = [];
    const next: Record<string, string> = {};
    for (const line of (paste ?? "").split(/\r?\n/).filter((l) => l.trim())) {
      const cells = line.split(/\t|;/).map((c) => c.trim());
      const id = byCode.get((cells[0] ?? "").toLowerCase()), value = cells.at(-1) ?? "";
      if (!id) { if (!/^mã/i.test(cells[0] ?? "")) unknown.push(cells[0] ?? ""); continue; }
      next[id] = value;
    }
    setValues((s) => ({ ...s, ...next })); setDirty(true); setPaste(null);
    toast({ title: `Đã điền ${Object.keys(next).length} ngành`, description: unknown.length ? `Không tìm thấy mã: ${unknown.slice(0, 5).join(", ")}` : undefined, variant: unknown.length ? "destructive" : undefined });
  };
  const listed = all.filter((s) => s.admissionYear === year);
  return (
    <div>
      <div className="space-y-4">
        <Section title="Nhập điểm">
          <div className="mb-4 grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Loại điểm">{TYPES.map((t) => (
            <button key={t.key} type="button" role="radio" aria-checked={type === t.key} onClick={() => switchTo(() => setType(t.key))} className={`rounded-xl border p-3.5 text-left ${type === t.key ? "border-[#bd1e46] bg-[#fdf3f5]" : "border-[#e6e8ed] hover:border-[#e3a3b4]"}`}><span className="block font-bold text-[#141d2f]">{t.label}</span><span className="text-sm text-[#667085]">{t.hint}</span></button>
          ))}</div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[110px_1.6fr_1fr_100px]">
            <Field label="Năm"><select className={inputClass} value={year} onChange={(e) => switchTo(() => setYear(Number(e.target.value)))}>{[...new Set([year, new Date().getFullYear() + 1, ...Array.from({ length: 6 }, (_, i) => new Date().getFullYear() - i), ...(scores.data?.years ?? [])])].sort((a, b) => b - a).map((y) => <option key={y}>{y}</option>)}</select></Field>
            <Field label="Phương thức"><select className={inputClass} value={code} onChange={(e) => switchTo(() => setCode(e.target.value))}>{options.map((m) => <option key={m.code} value={m.code}>{m.code} · {m.name}</option>)}</select></Field>
            <Field label="Tổ hợp"><select className={inputClass} value={combo} onChange={(e) => switchTo(() => setCombo(e.target.value))}><option value="">Chung mọi tổ hợp</option>{Object.entries(COMBINATIONS).map(([c, s]) => <option key={c} value={c}>{c} · {s}</option>)}</select></Field>
            <Field label="Thang điểm"><input className={inputClass} inputMode="decimal" value={head.scale} onChange={(e) => setH({ scale: e.target.value })} /></Field>
            <div className="sm:col-span-2 lg:col-span-4"><Field label="Cách tính điểm"><input className={inputClass} maxLength={200} value={head.basis} onChange={(e) => setH({ basis: e.target.value })} /></Field></div>
          </div>
        </Section>
        <Section title={`${TYPES.find((t) => t.key === type)!.label} ${year} theo ngành`} hint="Gõ dấu phẩy hoặc dấu chấm đều được. Ngành để trống sẽ được bỏ qua."
          action={<Button type="button" size="sm" variant="outline" onClick={() => setPaste(paste == null ? "" : null)}><ClipboardPaste className="mr-1.5 h-4 w-4" />Dán từ Excel</Button>}>
          {paste != null && <div className="mb-4 rounded-xl bg-[#f8f9fb] p-3.5"><p className="mb-2 text-sm text-[#475467]">Chép hai cột trong Excel: mã ngành và điểm.</p><textarea aria-label="Điểm dán từ Excel" rows={5} className={`${inputClass} font-mono text-xs`} value={paste} onChange={(e) => setPaste(e.target.value)} placeholder={"7480201\t25,5\n7340101\t23,75"} /><Button type="button" size="sm" className={`mt-2 ${primary}`} disabled={!paste.trim()} onClick={applyPaste}>Điền vào bảng</Button></div>}
          <div className="grid gap-x-8 lg:grid-cols-2">{programs.data.map((p) => (
            <label key={p.id} className="flex items-center gap-3 border-b border-[#eef0f3] py-2 text-sm">
              <span className="min-w-0 flex-1"><span className="block truncate font-medium text-[#1d2939]" title={p.name}>{p.name}</span><span className="text-xs text-[#667085]">{p.code}{lastYear.get(p.id) != null ? ` · ${year - 1}: ${show(lastYear.get(p.id))}` : ""}</span></span>
              <input aria-label={`Điểm ${p.name}`} aria-invalid={bad(values[p.id] ?? "")} inputMode="decimal" className={`${smallInput} !w-24 text-right tabular-nums ${bad(values[p.id] ?? "") ? "!border-red-500 bg-red-50" : ""}`} value={values[p.id] ?? ""} onChange={(e) => setValue(p.id, e.target.value)} />
            </label>
          ))}</div>
        </Section>
        <Section title="Thông báo gốc của trường" hint="CareerConnect đối chiếu điểm với thông báo này rồi mới cho hiện công khai. Một thông báo dùng chung cho cả bảng.">
          <div className="grid gap-4 sm:grid-cols-[1fr_170px]">
            <Field label="Tên thông báo"><input className={inputClass} maxLength={250} placeholder={`Thông báo ${type === "CUTOFF" ? "điểm trúng tuyển" : "ngưỡng đầu vào"} năm ${year}`} value={head.title} onChange={(e) => setH({ title: e.target.value })} /></Field>
            <Field label="Ngày thông báo"><input type="date" className={inputClass} value={head.date} onChange={(e) => setH({ date: e.target.value })} /></Field>
            <div className="sm:col-span-2"><Field label="Đường dẫn trên website trường" hint="Trang bắt đầu bằng https://"><input type="url" className={inputClass} placeholder="https://" value={head.url} onChange={(e) => setH({ url: e.target.value })} /></Field></div>
            <div className="sm:col-span-2"><Field label="Trích đoạn có nêu điểm" hint="Chép một đoạn ngắn trong thông báo để đối chiếu nhanh"><textarea rows={2} className={inputClass} value={head.excerpt} onChange={(e) => setH({ excerpt: e.target.value })} /></Field></div>
          </div>
        </Section>
        {listed.length > 0 && (
          <Section title={`Điểm đã nhập năm ${year}`} hint={`${listed.length} điểm`}>
            <ul className="divide-y divide-[#eef0f3]">{listed.map((s) => {
              const state = scoreState(s);
              return (
                <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2.5 text-sm sm:flex-nowrap">
                  <div className="min-w-0 basis-full sm:flex-1 sm:basis-auto"><p className="font-medium text-[#1d2939]">{s.programName}</p><p className="text-xs text-[#667085]">{s.scoreType === "FLOOR" ? "Điểm sàn" : "Điểm chuẩn"} · {s.methodCode}{s.combinationCode ? ` · ${s.combinationCode}` : ""}{s.sourceDate ? ` · thông báo ngày ${viDate(s.sourceDate)}` : ""}</p>{s.status === "RETRACTED" && s.notes && <p className="text-xs text-red-700">CareerConnect trả lại: {s.notes}</p>}</div>
                  <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${state.tone}`}>{state.label}</span>
                  <strong className="ml-auto w-14 shrink-0 text-right tabular-nums">{show(s.score) || "—"}</strong>
                  {s.status === "UNVERIFIED" || s.status === "RETRACTED" ? <Button type="button" variant="ghost" size="icon" className="h-8 w-8 shrink-0" aria-label={`Xóa điểm ${s.programName}`} disabled={removeScore.isPending} onClick={() => removeScore.mutate(s.id, { onError: (e) => toast({ title: "Chưa xóa được", description: e.message, variant: "destructive" }) })}><Trash2 className="h-4 w-4" /></Button> : <span className="w-8 shrink-0" />}
                </li>
              );
            })}</ul>
          </Section>
        )}
      </div>
      <SaveBar dirty={dirty} saving={saveScores.isPending} error={error} onSave={() => void save()} note="Chưa có thay đổi." />
    </div>
  );
}
