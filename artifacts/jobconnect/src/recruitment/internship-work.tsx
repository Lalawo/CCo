import { useState } from "react";
import { Link } from "wouter";
import { CheckCircle2, FileText, MessageSquare, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "./shared";
import {
  HIRE_LABEL, documentHref, formatDay, isFullEvaluation,
  type Criterion, type EvaluationInput, type GradeView, type HireRecommendation, type InternshipLog, type LogInput, type PlacementWork, type Weeks,
} from "./internships";

/** Một ô mỗi tuần: đã nộp, người hướng dẫn đã xem, trễ, hoặc chưa tới. */
export function WeeksStrip({ weeks, logs, selected, onSelect }: { weeks: Weeks; logs: InternshipLog[]; selected?: number | null; onSelect?: (w: number) => void }) {
  const byWeek = new Map(logs.map((l) => [l.weekNo, l]));
  return (
    <div>
      <div className="flex flex-wrap gap-1.5" role="list" aria-label="Nhật ký theo tuần">
        {Array.from({ length: weeks.total }, (_, i) => i + 1).map((w) => {
          const log = byWeek.get(w);
          const late = weeks.late.includes(w);
          const future = w > weeks.current;
          const tone = log ? (log.mentorStatus === "pending" ? "bg-sky-100 text-sky-800 border-sky-200" : "bg-emerald-100 text-emerald-800 border-emerald-200")
            : late ? "bg-red-100 text-red-700 border-red-200" : future ? "bg-white text-slate-300 border-slate-200" : "bg-amber-50 text-amber-800 border-amber-200";
          const label = log ? (log.mentorStatus === "pending" ? "đã nộp, chờ người hướng dẫn" : "người hướng dẫn đã xem") : late ? "trễ" : future ? "chưa tới" : "chưa nộp";
          return (
            <button key={w} type="button" role="listitem" disabled={!onSelect || future} onClick={() => onSelect?.(w)} title={`Tuần ${w}: ${label}`} aria-label={`Tuần ${w}: ${label}`}
              className={`h-8 w-8 rounded-lg border text-xs font-semibold ${tone} ${selected === w ? "ring-2 ring-[#bd1e46] ring-offset-1" : ""} disabled:cursor-default`}>{w}</button>
          );
        })}
      </div>
      <p className="mt-1.5 text-xs text-[#667085]">Tuần {weeks.current}/{weeks.total}. {weeks.late.length ? <span className="text-red-700">Trễ tuần {weeks.late.join(", ")}.</span> : weeks.missing.length ? `Chưa nộp tuần ${weeks.missing.join(", ")}.` : "Đã nộp đủ các tuần đã qua."}</p>
    </div>
  );
}

export function LogEntry({ log, action }: { log: InternshipLog; action?: React.ReactNode }) {
  return (
    <li className="rounded-xl border border-[#eef0f3] p-3 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-[#141d2f]">Tuần {log.weekNo}{log.hours != null && <span className="font-normal text-[#667085]"> · {log.hours} giờ</span>}</p>
        <span className="text-xs text-[#667085]">Nộp {formatDay(log.submittedAt)}{log.mentorStatus !== "pending" && <span className="ml-2 inline-flex items-center gap-1 text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" />Người hướng dẫn đã xem</span>}</span>
      </div>
      <p className="mt-1 whitespace-pre-line text-[#344054]">{log.tasks}</p>
      {log.outcomes && <p className="mt-1 whitespace-pre-line text-[#475467]"><span className="text-xs text-[#667085]">Kết quả: </span>{log.outcomes}</p>}
      {log.issues && <p className="mt-1 whitespace-pre-line text-[#475467]"><span className="text-xs text-[#667085]">Khó khăn: </span>{log.issues}</p>}
      {log.mentorComment && <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-emerald-900"><MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0" />{log.mentorComment}</p>}
      {action && <div className="mt-2 flex justify-end">{action}</div>}
    </li>
  );
}

export function LogForm({ weekNo, initial, busy, onSave }: { weekNo: number; initial?: InternshipLog; busy?: boolean; onSave: (body: LogInput) => void }) {
  const [f, setF] = useState({ tasks: initial?.tasks ?? "", outcomes: initial?.outcomes ?? "", issues: initial?.issues ?? "", hours: initial?.hours != null ? String(initial.hours) : "" });
  const locked = initial && initial.mentorStatus !== "pending";
  if (locked) return <p className="text-sm text-[#667085]">Người hướng dẫn đã xác nhận nhật ký tuần {weekNo}, không sửa được nữa.</p>;
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="sm:col-span-2"><Field label={`Công việc tuần ${weekNo}`} required hint="Tối thiểu 20 ký tự."><textarea className={inputClass} rows={3} maxLength={3000} value={f.tasks} onChange={(e) => setF({ ...f, tasks: e.target.value })} /></Field></div>
      <Field label="Kết quả đạt được"><textarea className={inputClass} rows={2} maxLength={3000} value={f.outcomes} onChange={(e) => setF({ ...f, outcomes: e.target.value })} /></Field>
      <Field label="Khó khăn, cần hỗ trợ"><textarea className={inputClass} rows={2} maxLength={3000} value={f.issues} onChange={(e) => setF({ ...f, issues: e.target.value })} /></Field>
      <Field label="Số giờ"><input type="number" min={0} max={80} className={inputClass} value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} /></Field>
      <div className="flex items-end justify-end">
        <Button disabled={busy || f.tasks.trim().length < 20} onClick={() => onSave({ tasks: f.tasks.trim(), outcomes: f.outcomes.trim() || null, issues: f.issues.trim() || null, hours: f.hours ? Number(f.hours) : null })}>{initial ? "Lưu thay đổi" : "Nộp nhật ký"}</Button>
      </div>
    </div>
  );
}

/** F-DN2: phiếu đánh giá theo tiêu chí của đợt. */
export function EvaluationForm({ criteria, withName, busy, onSubmit, submitLabel = "Gửi đánh giá" }: { criteria: Criterion[]; withName?: boolean; busy?: boolean; submitLabel?: string; onSubmit: (body: EvaluationInput & { evaluatorName?: string }) => void }) {
  const [scores, setScores] = useState<Record<string, string>>({});
  const [absent, setAbsent] = useState("0");
  const [comment, setComment] = useState("");
  const [hire, setHire] = useState<HireRecommendation | "">("");
  const [name, setName] = useState("");
  const parsed = Object.fromEntries(criteria.map((c) => [c.key, scores[c.key] === undefined || scores[c.key] === "" ? NaN : Number(scores[c.key]!.replace(",", "."))]));
  const valid = criteria.every((c) => Number.isFinite(parsed[c.key]) && parsed[c.key]! >= 0 && parsed[c.key]! <= c.max) && !!hire && (!withName || name.trim().length >= 2);
  const total = criteria.reduce((a, c) => a + (Number.isFinite(parsed[c.key]) ? parsed[c.key]! : 0), 0);
  const max = criteria.reduce((a, c) => a + c.max, 0);
  return (
    <div className="space-y-4">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-xs text-[#667085]"><th className="pb-2 font-medium">Tiêu chí</th><th className="w-28 pb-2 font-medium">Điểm</th></tr></thead>
        <tbody>
          {criteria.map((c) => (
            <tr key={c.key} className="border-t border-[#eef0f3]">
              <td className="py-2 pr-3">{c.label}</td>
              <td className="py-2"><label className="flex items-center gap-1"><input aria-label={c.label} inputMode="decimal" className={`${inputClass} w-16`} value={scores[c.key] ?? ""} onChange={(e) => setScores({ ...scores, [c.key]: e.target.value })} /><span className="text-xs text-[#667085]">/{c.max}</span></label></td>
            </tr>
          ))}
          <tr className="border-t border-[#eef0f3] font-semibold"><td className="py-2">Tổng (quy về thang 10)</td><td className="py-2">{max ? Math.round((total / max) * 100) / 10 : 0}</td></tr>
        </tbody>
      </table>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Số buổi nghỉ"><input type="number" min={0} max={200} className={inputClass} value={absent} onChange={(e) => setAbsent(e.target.value)} /></Field>
        <Field label="Đề xuất tuyển dụng" required>
          <select className={inputClass} value={hire} onChange={(e) => setHire(e.target.value as HireRecommendation)}><option value="">Chọn</option>{(Object.keys(HIRE_LABEL) as HireRecommendation[]).map((k) => <option key={k} value={k}>{HIRE_LABEL[k]}</option>)}</select>
        </Field>
        <div className="sm:col-span-2"><Field label="Nhận xét chung"><textarea className={inputClass} rows={3} maxLength={2000} value={comment} onChange={(e) => setComment(e.target.value)} /></Field></div>
        {withName && <Field label="Họ tên người đánh giá" required><input className={inputClass} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} /></Field>}
      </div>
      <p className="text-xs text-[#667085]">Đề xuất tuyển dụng chỉ nhà trường thấy, sinh viên không thấy. Sinh viên thấy điểm khi trường công bố.</p>
      <div className="flex justify-end">
        <Button disabled={!valid || busy} onClick={() => onSubmit({ criteriaScores: parsed as Record<string, number>, absentDays: Number(absent) || 0, comment: comment.trim() || null, hireRecommendation: hire as HireRecommendation, ...(withName ? { evaluatorName: name.trim() } : {}) })}>{submitLabel}</Button>
      </div>
    </div>
  );
}

export function GradeSummary({ grade, weights }: { grade: GradeView; weights?: PlacementWork["gradingWeights"] }) {
  const parts: [string, number | null, number | undefined][] = [
    ["Doanh nghiệp", grade.companyScore, weights?.company], ["Giảng viên", grade.advisorScore, weights?.advisor], ["Báo cáo", grade.reportScore, weights?.report], ["Bảo vệ", grade.defenseScore, weights?.defense],
  ];
  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/60 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold text-[#141d2f]">Điểm thực tập {grade.publishedAt ? `· công bố ${formatDay(grade.publishedAt)}` : "· chưa công bố"}</p>
        <p className="font-display text-2xl font-bold text-violet-800">{grade.finalScore} <span className="text-base">({grade.letterGrade})</span></p>
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-xs text-[#475467]">
        {parts.filter(([, s, w]) => s != null || (w ?? 0) > 0).map(([label, s, w]) => <span key={label}>{label}{w != null ? ` (${w}%)` : ""}: <strong>{s ?? "—"}</strong></span>)}
      </div>
    </div>
  );
}

export function EvaluationSummary({ evaluation, criteria }: { evaluation: PlacementWork["evaluation"]; criteria: Criterion[] }) {
  if (!evaluation) return <p className="text-sm text-[#667085]">Doanh nghiệp chưa gửi đánh giá.</p>;
  if (!isFullEvaluation(evaluation)) return <p className="text-sm text-[#667085]">Doanh nghiệp đã gửi đánh giá. Bạn xem được điểm khi nhà trường công bố.</p>;
  return (
    <div className="text-sm">
      <p className="font-semibold text-[#141d2f]">Đánh giá của doanh nghiệp: {evaluation.score}/10 <span className="font-normal text-[#667085]">· {evaluation.evaluatorName}, {formatDay(evaluation.submittedAt)}</span></p>
      <ul className="mt-1 grid gap-x-6 gap-y-0.5 text-[#475467] sm:grid-cols-2">{criteria.map((c) => <li key={c.key}>{c.label}: <strong>{evaluation.criteriaScores[c.key] ?? "—"}</strong>/{c.max}</li>)}</ul>
      <p className="mt-1 text-[#475467]">Nghỉ {evaluation.absentDays} buổi{evaluation.hireRecommendation ? ` · Đề xuất tuyển: ${HIRE_LABEL[evaluation.hireRecommendation]}` : ""}</p>
      {evaluation.comment && <p className="mt-1 whitespace-pre-line text-[#344054]">“{evaluation.comment}”</p>}
    </div>
  );
}

export function DocumentLinks({ publicId, evaluation }: { publicId: string; evaluation?: boolean }) {
  return (
    <div className="flex flex-wrap gap-2">
      <Button asChild size="sm" variant="outline"><Link href={documentHref(publicId, "gioi-thieu")}><Printer className="mr-1 h-3.5 w-3.5" />Giấy giới thiệu</Link></Button>
      <Button asChild size="sm" variant="outline"><Link href={documentHref(publicId, "tiep-nhan")}><FileText className="mr-1 h-3.5 w-3.5" />Phiếu tiếp nhận</Link></Button>
      {evaluation && <Button asChild size="sm" variant="outline"><Link href={documentHref(publicId, "danh-gia")}><FileText className="mr-1 h-3.5 w-3.5" />Phiếu đánh giá</Link></Button>}
    </div>
  );
}
