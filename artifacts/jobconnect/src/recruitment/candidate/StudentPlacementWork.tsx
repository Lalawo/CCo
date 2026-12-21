import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ErrorNote, Field, Spinner, inputClass } from "../shared";
import { formatDay, useMyPlacementWork, useStudentWorkActions } from "../internships";
import { DocumentLinks, EvaluationSummary, GradeSummary, LogEntry, LogForm, WeeksStrip } from "../internship-work";

/** Sinh viên trong kỳ thực tập: nhật ký tuần (F-SV2), báo cáo cuối kỳ (F-SV3), điểm khi trường công bố. */
export function StudentPlacementWork({ publicId }: { publicId: string }) {
  const work = useMyPlacementWork(publicId);
  const actions = useStudentWorkActions(publicId);
  const { toast } = useToast();
  const [week, setWeek] = useState<number | null>(null);
  const [report, setReport] = useState<{ url: string; summary: string } | null>(null);
  if (work.isLoading) return <Spinner />;
  if (work.isError || !work.data) return <ErrorNote error={work.error} onRetry={() => work.refetch()} />;
  const w = work.data;
  const locked = !!w.grade?.publishedAt;
  const selected = week ?? (w.weeks.missing[0] ?? w.weeks.current);
  const existing = w.logs.find((l) => l.weekNo === selected);
  const r = report ?? { url: w.report?.url ?? "", summary: w.report?.summary ?? "" };
  return (
    <div className="space-y-5 border-t border-[#eef0f3] pt-4">
      {w.grade && <GradeSummary grade={w.grade} weights={w.gradingWeights} />}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[#475467]">Giảng viên hướng dẫn: <strong>{w.advisorName ?? "trường chưa phân công"}</strong>{w.advisorEmail && ` · ${w.advisorEmail}`}</p>
        <DocumentLinks publicId={w.publicId} />
      </div>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-[#141d2f]">Nhật ký tuần</h3>
        <WeeksStrip weeks={w.weeks} logs={w.logs} selected={locked ? null : selected} onSelect={locked ? undefined : setWeek} />
        {!locked && w.status !== "completed" && (
          <div className="mt-3 rounded-xl bg-[#f8f9fb] p-4">
            <LogForm key={selected} weekNo={selected} initial={existing} busy={actions.saveLog.isPending}
              onSave={(body) => actions.saveLog.mutate({ weekNo: selected, body }, {
                onSuccess: () => { toast({ title: `Đã lưu nhật ký tuần ${selected}` }); setWeek(null); },
                onError: (e) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }),
              })} />
          </div>
        )}
        {w.logs.length > 0 && (
          <details className="mt-3"><summary className="cursor-pointer text-sm text-[#667085]">Xem nhật ký đã nộp ({w.logs.length})</summary>
            <ul className="mt-2 space-y-2">{[...w.logs].reverse().map((l) => <LogEntry key={l.weekNo} log={l} />)}</ul>
          </details>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-[#141d2f]">Báo cáo cuối kỳ {w.report && <span className="font-normal text-emerald-700">· đã nộp {formatDay(w.report.submittedAt)}</span>}</h3>
        {locked ? (w.report?.url ? <a className="text-sm font-semibold text-[#bd1e46] underline" href={w.report.url} target="_blank" rel="noopener noreferrer">Mở báo cáo</a> : <p className="text-sm text-[#667085]">Không có báo cáo.</p>) : (
          <div className="grid gap-3">
            <Field label="Link báo cáo (PDF trên Google Drive, OneDrive...)" required hint="Mở quyền xem cho người có link."><input className={inputClass} type="url" value={r.url} placeholder="https://" onChange={(e) => setReport({ ...r, url: e.target.value })} /></Field>
            <Field label="Tóm tắt và tự đánh giá" required hint="Tối thiểu 50 ký tự."><textarea className={inputClass} rows={3} maxLength={3000} value={r.summary} onChange={(e) => setReport({ ...r, summary: e.target.value })} /></Field>
            <div className="flex justify-end"><Button variant="outline" disabled={actions.submitReport.isPending || !/^https:\/\//.test(r.url) || r.summary.trim().length < 50}
              onClick={() => actions.submitReport.mutate({ reportUrl: r.url.trim(), summary: r.summary.trim() }, {
                onSuccess: () => { toast({ title: "Đã nộp báo cáo" }); setReport(null); },
                onError: (e) => toast({ title: "Chưa nộp được", description: e.message, variant: "destructive" }),
              })}>{w.report ? "Nộp lại" : "Nộp báo cáo"}</Button></div>
          </div>
        )}
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-[#141d2f]">Đánh giá của doanh nghiệp</h3>
        <EvaluationSummary evaluation={w.evaluation} criteria={w.criteria} />
      </section>
    </div>
  );
}
