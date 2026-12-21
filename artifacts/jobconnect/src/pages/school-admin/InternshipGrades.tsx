import { useEffect, useState } from "react";
import { BellRing, ClipboardCheck, Megaphone, Send } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { Empty, ErrorNote, Field, PageTitle, Spinner, inputClass } from "@/recruitment/shared";
import { HIRE_LABEL, TERM_STATUS_LABEL, formatDay, useGradebook, useSchoolPlacementWork, useSchoolTerms, useSchoolWorkActions, type GradebookRow } from "@/recruitment/internships";
import { DocumentLinks, EvaluationSummary, GradeSummary, LogEntry, WeeksStrip } from "@/recruitment/internship-work";
import { ConfirmationLinkNote, useQueryParam } from "./internship-shared";

/** Theo dõi và chấm điểm (F-TR4, F-TR5): nhật ký, báo cáo, đánh giá doanh nghiệp, điểm theo trọng số, công bố. */
export default function InternshipGradesPage() {
  return <SchoolAdminLayout><Content /></SchoolAdminLayout>;
}

function Content() {
  const { schoolId, isSignedIn, isPending } = useSchoolAdminSchool();
  const terms = useSchoolTerms(schoolId);
  const [term, setTerm] = useQueryParam("term", "");
  const fallback = terms.data?.find((t) => ["grading", "closed", "open"].includes(t.status))?.publicId ?? terms.data?.[0]?.publicId ?? "";
  const current = term || fallback;
  const book = useGradebook(schoolId, current);
  const actions = useSchoolWorkActions(schoolId);
  const { toast } = useToast();
  const [open, setOpen] = useState<GradebookRow | null>(null);
  const [link, setLink] = useState<{ url: string; delivery: "sent" | "not_configured" | "failed" } | null>(null);

  if (!isSignedIn) return <Empty title="Đăng nhập bằng tài khoản quản trị trường" />;
  if (isPending || terms.isLoading) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" />;
  if (!terms.data?.length) return <Empty title="Chưa có đợt thực tập nào" hint="Tạo đợt ở mục Đợt thực tập." />;

  const items = book.data?.items ?? [];
  const ready = items.filter((i) => i.grade && !i.grade.publishedAt).length;
  const t = book.data?.term;
  const publish = () => {
    if (!t || !window.confirm(`Công bố ${ready} điểm của "${t.name}"? Sau khi công bố, điểm, nhật ký và đánh giá bị khóa.`)) return;
    actions.publish.mutate(t.publicId, {
      onSuccess: (r) => toast({ title: `Đã công bố ${r.published} điểm`, description: r.stillOpen ? `${r.stillOpen} sinh viên chưa có điểm.` : undefined }),
      onError: (e) => toast({ title: "Chưa công bố được", description: e.message, variant: "destructive" }),
    });
  };
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Theo dõi và chấm điểm thực tập" subtitle="Nhật ký tuần, báo cáo, đánh giá của doanh nghiệp và điểm theo trọng số của đợt."
        actions={<select aria-label="Đợt" className={`${inputClass} w-auto min-w-56`} value={current} onChange={(e) => setTerm(e.target.value)}>{terms.data.map((x) => <option key={x.publicId} value={x.publicId}>{x.name}</option>)}</select>} />
      {t && (
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e6e8ed] bg-white p-4 text-sm">
          <p className="text-[#475467]">{TERM_STATUS_LABEL[t.status]} · Trọng số: doanh nghiệp {t.gradingWeights.company}%, giảng viên {t.gradingWeights.advisor}%, báo cáo {t.gradingWeights.report}%, bảo vệ {t.gradingWeights.defense}%</p>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="outline" disabled={actions.remind.isPending} onClick={() => actions.remind.mutate(t.publicId, { onSuccess: (r) => toast({ title: "Đã gửi nhắc", description: `${r.lateLogs} sinh viên trễ nhật ký, ${r.evaluationLinks} phiếu đánh giá mới gửi doanh nghiệp.` }) })}><BellRing className="mr-1 h-3.5 w-3.5" />Nhắc nhật ký và đánh giá</Button>
            <Button size="sm" disabled={!ready || t.status !== "grading" || actions.publish.isPending} onClick={publish} title={t.status !== "grading" ? "Chuyển đợt sang Đang chấm điểm ở mục Đợt thực tập" : undefined}><Megaphone className="mr-1 h-3.5 w-3.5" />Công bố {ready} điểm</Button>
          </div>
        </div>
      )}
      {link && <ConfirmationLinkNote url={link.url} delivery={link.delivery} onClose={() => setLink(null)} />}
      {book.isLoading ? <Spinner /> : book.isError ? <ErrorNote error={book.error} onRetry={() => book.refetch()} /> : !items.length ? (
        <Empty title="Chưa có sinh viên nào đang thực tập trong đợt này" hint="Sinh viên xuất hiện ở đây khi thỏa thuận được cả trường và doanh nghiệp xác nhận." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-[#e6e8ed] bg-white">
          <table className="w-full text-sm">
            <thead className="bg-[#f8f9fb] text-left text-xs text-[#667085]">
              <tr><th className="p-3">Sinh viên</th><th className="p-3">Doanh nghiệp</th><th className="p-3">Nhật ký</th><th className="p-3">Báo cáo</th><th className="p-3">Doanh nghiệp đánh giá</th><th className="p-3">Điểm</th><th className="p-3" /></tr>
            </thead>
            <tbody>
              {items.map((r) => (
                <tr key={r.publicId} className="border-t border-[#eef0f3] align-top">
                  <td className="p-3"><p className="font-semibold text-[#141d2f]">{r.fullName}</p><p className="text-xs text-[#667085]">{r.studentCode ?? "—"}{r.advisorName ? ` · GV: ${r.advisorName}` : " · chưa có GVHD"}</p></td>
                  <td className="p-3"><p>{r.companyName}</p><p className="text-xs text-[#667085]">{formatDay(r.startDate)} – {formatDay(r.endDate)}</p></td>
                  <td className="p-3"><p>{r.weeks.completed - r.weeks.missing.length}/{r.weeks.completed} tuần đã qua</p>{r.weeks.late.length > 0 && <p className="text-xs text-red-700">Trễ tuần {r.weeks.late.join(", ")}</p>}</td>
                  <td className="p-3">{r.reportUrl ? <a className="text-[#bd1e46] underline" href={r.reportUrl} target="_blank" rel="noopener noreferrer">Đã nộp</a> : <span className="text-[#98a2b3]">Chưa nộp</span>}</td>
                  <td className="p-3">{r.evaluationScore != null ? <><p className="font-semibold">{r.evaluationScore}/10</p>{r.hireRecommendation && <p className="text-xs text-[#667085]">Tuyển: {HIRE_LABEL[r.hireRecommendation]}</p>}</> : <span className="text-[#98a2b3]">{r.evaluationLinkSentAt ? `Đã gửi phiếu ${formatDay(r.evaluationLinkSentAt)}` : "Chưa có"}</span>}</td>
                  <td className="p-3">{r.grade ? <><p className="font-semibold">{r.grade.finalScore} ({r.grade.letterGrade})</p><p className="text-xs text-[#667085]">{r.grade.publishedAt ? "Đã công bố" : "Chưa công bố"}</p></> : <span className="text-[#98a2b3]">—</span>}</td>
                  <td className="p-3 text-right"><Button size="sm" variant="outline" onClick={() => setOpen(r)}><ClipboardCheck className="mr-1 h-3.5 w-3.5" />Chi tiết, chấm điểm</Button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Sheet open={!!open} onOpenChange={(o) => !o && setOpen(null)}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">{open && <GradeSheet schoolId={schoolId} row={open} onLink={setLink} />}</SheetContent>
      </Sheet>
    </div>
  );
}

function GradeSheet({ schoolId, row, onLink }: { schoolId: number; row: GradebookRow; onLink: (l: { url: string; delivery: "sent" | "not_configured" | "failed" }) => void }) {
  const work = useSchoolPlacementWork(schoolId, row.publicId);
  const actions = useSchoolWorkActions(schoolId);
  const { toast } = useToast();
  const [advisor, setAdvisor] = useState({ name: row.advisorName ?? "", email: row.advisorEmail ?? "" });
  const [scores, setScores] = useState({ advisor: "", report: "", defense: "" });
  useEffect(() => {
    const g = work.data?.grade;
    if (g) setScores({ advisor: g.advisorScore != null ? String(g.advisorScore) : "", report: g.reportScore != null ? String(g.reportScore) : "", defense: g.defenseScore != null ? String(g.defenseScore) : "" });
  }, [work.data?.grade]);
  const w = work.data;
  const locked = !!w?.grade?.publishedAt;
  const num = (v: string) => (v.trim() === "" ? null : Number(v.replace(",", ".")));
  const err = (e: Error) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" });
  return (
    <div>
      <SheetHeader><SheetTitle>{row.fullName}</SheetTitle><SheetDescription>{row.position} tại {row.companyName} · {formatDay(row.startDate)} – {formatDay(row.endDate)}</SheetDescription></SheetHeader>
      {work.isLoading || !w ? <Spinner /> : (
        <div className="my-5 space-y-6">
          {w.grade && <GradeSummary grade={w.grade} weights={w.gradingWeights} />}
          <DocumentLinks publicId={w.publicId} evaluation={!!w.evaluation} />
          <section className="space-y-2">
            <h3 className="text-sm font-semibold text-[#141d2f]">Giảng viên hướng dẫn</h3>
            <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
              <input aria-label="Tên giảng viên" className={inputClass} placeholder="Họ tên" value={advisor.name} onChange={(e) => setAdvisor({ ...advisor, name: e.target.value })} />
              <input aria-label="Email giảng viên" className={inputClass} placeholder="Email (nhận nhắc nhật ký trễ)" value={advisor.email} onChange={(e) => setAdvisor({ ...advisor, email: e.target.value })} />
              <Button variant="outline" disabled={advisor.name.trim().length < 2 || actions.setAdvisor.isPending} onClick={() => actions.setAdvisor.mutate({ publicId: row.publicId, advisorName: advisor.name.trim(), advisorEmail: advisor.email.trim() || null }, { onSuccess: () => toast({ title: "Đã lưu giảng viên hướng dẫn" }), onError: err })}>Lưu</Button>
            </div>
          </section>
          <section>
            <h3 className="mb-2 text-sm font-semibold text-[#141d2f]">Nhật ký tuần</h3>
            <WeeksStrip weeks={w.weeks} logs={w.logs} />
            {w.logs.length > 0 && <details className="mt-2"><summary className="cursor-pointer text-sm text-[#667085]">Xem {w.logs.length} tuần</summary><ul className="mt-2 space-y-2">{[...w.logs].reverse().map((l) => <LogEntry key={l.weekNo} log={l} />)}</ul></details>}
          </section>
          <section>
            <h3 className="mb-1 text-sm font-semibold text-[#141d2f]">Báo cáo</h3>
            {w.report ? <p className="text-sm"><a className="font-semibold text-[#bd1e46] underline" href={w.report.url ?? "#"} target="_blank" rel="noopener noreferrer">Mở báo cáo</a> · nộp {formatDay(w.report.submittedAt)}<br /><span className="text-[#475467]">{w.report.summary}</span></p> : <p className="text-sm text-[#667085]">Sinh viên chưa nộp.</p>}
          </section>
          <section>
            <div className="mb-1 flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#141d2f]">Đánh giá của doanh nghiệp</h3>
              {!locked && <Button size="sm" variant="outline" disabled={actions.evaluationLink.isPending} onClick={() => actions.evaluationLink.mutate(row.publicId, { onSuccess: (r) => { onLink({ url: r.evaluationUrl, delivery: r.emailDelivery }); toast({ title: "Đã tạo phiếu đánh giá mới" }); }, onError: err })}><Send className="mr-1 h-3.5 w-3.5" />{w.evaluation ? "Gửi lại phiếu" : "Gửi phiếu cho người hướng dẫn"}</Button>}
            </div>
            <EvaluationSummary evaluation={w.evaluation} criteria={w.criteria} />
          </section>
          {!locked && (
            <section className="rounded-xl border border-[#e6e8ed] p-4">
              <h3 className="mb-3 text-sm font-semibold text-[#141d2f]">Chấm điểm (thang 10)</h3>
              <div className="grid gap-3 sm:grid-cols-3">
                {([["advisor", "Giảng viên hướng dẫn"], ["report", "Báo cáo"], ["defense", "Bảo vệ"]] as const).map(([k, label]) => w.gradingWeights[k] > 0 && (
                  <Field key={k} label={`${label} (${w.gradingWeights[k]}%)`}><input inputMode="decimal" className={inputClass} value={scores[k]} onChange={(e) => setScores({ ...scores, [k]: e.target.value })} /></Field>
                ))}
              </div>
              <p className="mt-2 text-xs text-[#667085]">Điểm doanh nghiệp ({w.gradingWeights.company}%) lấy từ phiếu đánh giá. Điểm tổng tính tự động theo trọng số của đợt.</p>
              <div className="mt-3 flex justify-end">
                <Button disabled={actions.grade.isPending} onClick={() => actions.grade.mutate({ publicId: row.publicId, advisorScore: num(scores.advisor), reportScore: num(scores.report), defenseScore: num(scores.defense) }, { onSuccess: (r) => toast({ title: `Điểm tổng ${r.finalScore} (${r.letterGrade})`, description: "Chưa công bố cho sinh viên." }), onError: err })}>Lưu điểm</Button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
