/** Trường ghi kết quả sau tốt nghiệp của từng sinh viên, dán cả bảng khảo sát, hoặc xác nhận người đã được tuyển trên C-Co. */
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { BadgeCheck, Search } from "lucide-react";
import { useMutation } from "@tanstack/react-query";
import { SCHOOL_ADMIN_ROUTES } from "@/components/layout/school-admin-navigation";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { num } from "./analytics/data";
import { OUTCOME, readSurvey, type OutcomeStatus } from "./analytics/survey";
import { api, toQuery, useAuthed, useInvalidate } from "./api";
import { Empty, ErrorNote, Field, Spinner, inputClass } from "./shared";

type Graduate = { student_id: number; student_code: string; full_name: string; major: string | null; graduation_year: number; status: OutcomeStatus | null; same_field: boolean | null; source: "survey" | "school" | "platform" | null; suggested: boolean };
type List = { items: Graduate[]; total: number; page: number; page_size: number; years: number[]; suggested: number };
const SOURCE: Record<string, string> = { survey: "khảo sát", school: "trường ghi", platform: "được tuyển trên C-Co" };

export default function GraduateOutcomes({ schoolId }: { schoolId: number }) {
  const path = `/school/${schoolId}/graduate-outcomes`, { toast } = useToast(), invalidate = useInvalidate();
  const [text, setText] = useState(""), [filter, setFilter] = useState({ q: "", year: "", status: "all", page: 1 });
  useEffect(() => { const wait = window.setTimeout(() => setFilter((f) => (f.q === text.trim() ? f : { ...f, q: text.trim(), page: 1 })), 300); return () => window.clearTimeout(wait); }, [text]);
  const list = useAuthed<List>(["graduates", schoolId, filter], `${path}${toQuery({ ...filter, status: filter.status === "all" ? undefined : filter.status })}`);
  const act = useMutation({ mutationFn: (v: { to: string; method: "POST" | "PUT" | "DELETE"; body?: unknown }) => api<{ saved: number; unknown?: string[] } | undefined>(`${path}${v.to}`, { method: v.method, ...(v.body ? { body: v.body } : {}) }), onSuccess: () => invalidate("graduates") });
  const fail = (e: Error) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" });
  const save = (g: Graduate, status: string, sameField: boolean | null) => act.mutate(status ? { to: `/${g.student_id}`, method: "PUT", body: { status, same_field: sameField } } : { to: `/${g.student_id}`, method: "DELETE" }, { onError: fail });
  const d = list.data, pages = d ? Math.ceil(d.total / d.page_size) : 0;
  return (
    <section className="space-y-4">
      <p className="text-sm text-slate-600">Ghi việc làm hoặc việc học của sinh viên sau khi tốt nghiệp. Danh sách lấy từ sinh viên trường đã khai có năm tốt nghiệp đến năm nay. <Link href={`${SCHOOL_ADMIN_ROUTES.analytics}?muc=tot-nghiep`} className="font-semibold text-[#bd1e46] hover:underline">Xem báo cáo sau tốt nghiệp</Link></p>
      {!!d?.suggested && <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-slate-800">
        <p className="flex items-start gap-2"><BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden />{num(d.suggested)} sinh viên đã được doanh nghiệp xác nhận tuyển trên C-Co mà trường chưa ghi kết quả.</p>
        <Button size="sm" disabled={act.isPending} onClick={() => act.mutate({ to: "/from-platform", method: "POST" }, { onSuccess: (r) => toast({ title: `Đã ghi ${num(r?.saved ?? 0)} sinh viên có việc làm` }), onError: fail })}>Ghi tất cả là có việc làm</Button></div>}
      <PasteSurvey busy={act.isPending} send={(rows, done) => act.mutate({ to: "/import", method: "POST", body: { rows } }, { onSuccess: (r) => { done(); toast({ title: `Đã ghi ${num(r?.saved ?? 0)} sinh viên`, description: r?.unknown?.length ? `Không có trong danh sách của trường: ${r.unknown.slice(0, 10).join(", ")}${r.unknown.length > 10 ? ` và ${num(r.unknown.length - 10)} mã khác` : ""}` : undefined }); }, onError: fail })} />
      <div className="rounded-2xl border border-slate-200 bg-white p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          <div className="relative w-full sm:w-64"><Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" /><input type="search" aria-label="Tìm sinh viên" placeholder="Tên, mã sinh viên hoặc email" className={`${inputClass} !pl-9`} value={text} onChange={(e) => setText(e.target.value)} /></div>
          <select aria-label="Năm tốt nghiệp" className={`${inputClass} !w-auto`} value={filter.year} onChange={(e) => setFilter({ ...filter, year: e.target.value, page: 1 })}><option value="">Mọi năm tốt nghiệp</option>{d?.years.map((y) => <option key={y} value={y}>Tốt nghiệp {y}</option>)}</select>
          <select aria-label="Kết quả" className={`${inputClass} !w-auto`} value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value, page: 1 })}><option value="all">Mọi kết quả</option><option value="unknown">Chưa biết kết quả</option><option value="suggested">Được tuyển trên C-Co, chưa ghi</option>{Object.entries(OUTCOME).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        </div>
        {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !d?.items.length ? <Empty title={d?.years.length ? "Không có sinh viên nào khớp bộ lọc" : "Chưa có sinh viên tốt nghiệp trong danh sách"} hint={d?.years.length ? undefined : "Danh sách cần có cột năm tốt nghiệp."} /> : <>
          <ul className="divide-y divide-slate-100">{d.items.map((g) => (
            <li key={g.student_id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3 text-sm">
              <div className="min-w-0 flex-1 basis-56"><p className="font-semibold text-slate-900">{g.full_name}</p><p className="text-xs text-slate-500">{[g.student_code, g.major, `tốt nghiệp ${g.graduation_year}`, g.source && `nguồn: ${SOURCE[g.source]}`].filter(Boolean).join(" · ")}</p>{g.suggested && <p className="text-xs font-semibold text-emerald-700">Đã được tuyển trên C-Co</p>}</div>
              <select aria-label={`Kết quả của ${g.full_name}`} className={`${inputClass} !w-auto`} disabled={act.isPending} value={g.status ?? ""} onChange={(e) => save(g, e.target.value, null)}><option value="">Chưa biết</option>{Object.entries(OUTCOME).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
              {g.status === "employed" && <select aria-label={`${g.full_name} làm đúng ngành`} className={`${inputClass} !w-auto`} disabled={act.isPending} value={g.same_field == null ? "" : String(g.same_field)} onChange={(e) => save(g, "employed", e.target.value === "" ? null : e.target.value === "true")}><option value="">Đúng ngành: chưa rõ</option><option value="true">Đúng ngành</option><option value="false">Trái ngành</option></select>}
            </li>))}</ul>
          {pages > 1 && <div className="mt-3 flex items-center justify-center gap-3 text-sm"><Button variant="outline" size="sm" disabled={d.page <= 1} onClick={() => setFilter({ ...filter, page: d.page - 1 })}>Trước</Button><span>Trang {d.page} / {pages}</span><Button variant="outline" size="sm" disabled={d.page >= pages} onClick={() => setFilter({ ...filter, page: d.page + 1 })}>Sau</Button></div>}
        </>}
      </div>
    </section>
  );
}
function PasteSurvey({ send, busy }: { busy: boolean; send: (rows: ReturnType<typeof readSurvey>["rows"], done: () => void) => void }) {
  const [text, setText] = useState(""), read = readSurvey(text);
  return (
    <details className="rounded-2xl border border-slate-200 bg-white p-4 text-sm">
      <summary className="cursor-pointer font-bold text-slate-900">Nhập nhiều sinh viên từ bảng khảo sát</summary>
      <div className="mt-3 space-y-3">
        <Field label="Dán các cột: mã sinh viên, kết quả, đúng ngành (không bắt buộc)" hint="Sao chép thẳng từ Excel hoặc Google Trang tính. Kết quả có thể ghi: có việc, học tiếp, đang tìm việc, nghĩa vụ quân sự, tình nguyện, chưa có nhu cầu."><textarea rows={5} className={`${inputClass} font-mono text-xs`} value={text} onChange={(e) => setText(e.target.value)} placeholder={"SV001\tCó việc\tĐúng ngành\nSV002\tHọc tiếp"} /></Field>
        {text.trim() && <p className="text-slate-700">Đọc được {num(read.rows.length)} dòng.{read.bad.length > 0 && ` ${num(read.bad.length)} dòng chưa hiểu, sẽ không nhập: ${read.bad.slice(0, 3).map((l) => `“${l.slice(0, 40)}”`).join(", ")}${read.bad.length > 3 ? "…" : ""}`}</p>}
        <Button size="sm" disabled={!read.rows.length || busy} onClick={() => send(read.rows, () => setText(""))}>Ghi {read.rows.length ? num(read.rows.length) : ""} sinh viên</Button>
      </div>
    </details>
  );
}
