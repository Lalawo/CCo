import { useState } from "react";
import { CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { ErrorNote, Spinner, inputClass } from "../shared";
import { useCompanyPlacementWork, useCompanyWorkActions } from "../internships";
import { DocumentLinks, EvaluationForm, EvaluationSummary, GradeSummary, LogEntry, WeeksStrip } from "../internship-work";

/** Người hướng dẫn trong cổng doanh nghiệp: xem và xác nhận nhật ký tuần, đánh giá cuối kỳ (F-DN2). */
export function InternWork({ publicId, companyId, canReview }: { publicId: string; companyId: number; canReview: boolean }) {
  const work = useCompanyPlacementWork(publicId);
  const actions = useCompanyWorkActions(companyId);
  const { toast } = useToast();
  const [commenting, setCommenting] = useState<number | null>(null);
  const [comment, setComment] = useState("");
  const [evaluating, setEvaluating] = useState(false);
  if (work.isLoading) return <Spinner />;
  if (work.isError || !work.data) return <ErrorNote error={work.error} onRetry={() => work.refetch()} />;
  const w = work.data;
  const locked = !!w.grade?.publishedAt;
  const review = (weekNo: number, text: string | null) => actions.reviewLog.mutate({ publicId, weekNo, comment: text }, {
    onSuccess: () => { toast({ title: text ? "Đã gửi nhận xét" : `Đã xác nhận nhật ký tuần ${weekNo}` }); setCommenting(null); setComment(""); },
    onError: (e) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }),
  });
  const ending = Date.parse(w.endDate) - Date.now() < 7 * 86_400_000;
  return (
    <div className="space-y-5 border-t border-[#eef0f3] pt-4">
      {w.grade && <GradeSummary grade={w.grade} />}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[#475467]">Giảng viên hướng dẫn của trường: <strong>{w.advisorName ?? "chưa phân công"}</strong>{w.advisorEmail && ` · ${w.advisorEmail}`}</p>
        <DocumentLinks publicId={w.publicId} evaluation={!!w.evaluation} />
      </div>
      <section>
        <h3 className="mb-2 text-sm font-semibold text-[#141d2f]">Nhật ký tuần của sinh viên</h3>
        <WeeksStrip weeks={w.weeks} logs={w.logs} />
        {w.logs.length ? (
          <ul className="mt-3 space-y-2">
            {[...w.logs].reverse().map((l) => (
              <LogEntry key={l.weekNo} log={l} action={canReview && !locked && l.mentorStatus === "pending" ? (commenting === l.weekNo ? (
                <div className="flex w-full gap-2">
                  <input className={inputClass} value={comment} maxLength={1000} placeholder="Nhận xét ngắn cho sinh viên" onChange={(e) => setComment(e.target.value)} autoFocus />
                  <Button size="sm" variant="ghost" onClick={() => setCommenting(null)}>Thôi</Button>
                  <Button size="sm" disabled={!comment.trim() || actions.reviewLog.isPending} onClick={() => review(l.weekNo, comment.trim())}>Gửi</Button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" onClick={() => { setCommenting(l.weekNo); setComment(""); }}>Nhận xét</Button>
                  <Button size="sm" variant="outline" disabled={actions.reviewLog.isPending} onClick={() => review(l.weekNo, null)}><CheckCircle2 className="mr-1 h-3.5 w-3.5" />Xác nhận</Button>
                </div>
              )) : undefined} />
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-[#667085]">Sinh viên chưa nộp nhật ký nào.</p>}
      </section>
      <section>
        <h3 className="mb-2 text-sm font-semibold text-[#141d2f]">Đánh giá cuối kỳ</h3>
        {w.evaluation && <EvaluationSummary evaluation={w.evaluation} criteria={w.criteria} />}
        {!locked && canReview && (evaluating ? (
          <div className="mt-3 rounded-xl bg-[#f8f9fb] p-4">
            <EvaluationForm criteria={w.criteria} busy={actions.evaluate.isPending} submitLabel={w.evaluation ? "Cập nhật đánh giá" : "Gửi đánh giá"}
              onSubmit={(body) => actions.evaluate.mutate({ publicId, body }, {
                onSuccess: (r) => { toast({ title: "Đã gửi đánh giá", description: `${r.score}/10` }); setEvaluating(false); },
                onError: (e) => toast({ title: "Chưa gửi được", description: e.message, variant: "destructive" }),
              })} />
          </div>
        ) : (
          <div className="mt-2 flex items-center justify-between gap-3">
            {!w.evaluation && <p className="text-sm text-[#667085]">{ending ? "Kỳ thực tập sắp kết thúc. Nhà trường cần phiếu đánh giá để chấm điểm." : "Đánh giá khi kỳ thực tập gần kết thúc."}</p>}
            <Button size="sm" variant={ending ? "default" : "outline"} onClick={() => setEvaluating(true)}>{w.evaluation ? "Sửa đánh giá" : "Đánh giá sinh viên"}</Button>
          </div>
        ))}
      </section>
    </div>
  );
}
