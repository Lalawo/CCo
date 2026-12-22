import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { CheckCircle2, ClipboardCheck } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { ErrorNote, Spinner } from "./shared";
import { TERM_KIND_LABEL, formatDay, useEvaluationAnswer, useEvaluationRequest } from "./internships";
import { EvaluationForm, LogEntry, WeeksStrip } from "./internship-work";

/** F-DN2 qua link: người hướng dẫn đánh giá sinh viên không cần tài khoản. */
export default function InternshipEvaluationPage() {
  const { token = "" } = useParams<{ token: string }>();
  const request = useEvaluationRequest(token);
  const answer = useEvaluationAnswer(token);
  const [score, setScore] = useState<number | null>(null);
  useEffect(() => {
    const metas = [["robots", "noindex, nofollow"], ["referrer", "no-referrer"]].map(([name, content]) => { const m = document.createElement("meta"); m.name = name; m.content = content; document.head.appendChild(m); return m; });
    return () => metas.forEach((m) => m.remove());
  }, []);
  if (request.isLoading) return <PublicLayout><Spinner /></PublicLayout>;
  if (score != null) {
    return (
      <PublicLayout><div className="mx-auto max-w-xl px-4 py-16 text-center">
        <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" />
        <h1 className="mt-4 font-display text-2xl font-bold text-[#141d2f]">Cảm ơn anh/chị đã đánh giá</h1>
        <p className="mt-2 text-[#667085]">Điểm quy đổi {score}/10 đã gửi tới nhà trường. Sinh viên thấy kết quả khi trường công bố điểm.</p>
      </div></PublicLayout>
    );
  }
  if (request.isError || !request.data) return <PublicLayout><div className="mx-auto max-w-xl px-4 py-16"><ErrorNote error={request.error} /><p className="mt-3 text-sm text-[#667085]">Cần link mới, hãy liên hệ đầu mối thực tập của nhà trường.</p></div></PublicLayout>;
  const r = request.data;
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-10">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-brand-600"><ClipboardCheck className="h-4 w-4" />Phiếu đánh giá thực tập</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#141d2f]">Đánh giá {r.studentName}</h1>
        <p className="mt-2 text-sm text-[#667085]">{r.schoolName} · {TERM_KIND_LABEL[r.termKind]} · {r.termName}. {r.position} tại {r.companyName}, {formatDay(r.startDate)} – {formatDay(r.endDate)}. Link hết hạn {formatDay(r.expiresAt)}.</p>
        <section className="mt-6 rounded-2xl border border-[#e6e8ed] bg-white p-5">
          <h2 className="mb-2 text-sm font-semibold text-[#141d2f]">Nhật ký sinh viên đã nộp</h2>
          <WeeksStrip weeks={r.weeks} logs={r.logs} />
          {r.logs.length > 0 && <details className="mt-2"><summary className="cursor-pointer text-sm text-[#667085]">Xem {r.logs.length} tuần</summary><ul className="mt-2 space-y-2">{r.logs.map((l) => <LogEntry key={l.weekNo} log={l} />)}</ul></details>}
        </section>
        <section className="mt-6 rounded-2xl border border-[#e6e8ed] bg-white p-5">
          <h2 className="mb-3 font-display text-lg font-bold text-[#141d2f]">Phiếu đánh giá</h2>
          {answer.isError && <div className="mb-3"><ErrorNote error={answer.error} /></div>}
          <EvaluationForm criteria={r.criteria} withName busy={answer.isPending}
            onSubmit={(body) => answer.mutate({ ...body, evaluatorName: body.evaluatorName ?? "" }, { onSuccess: (res) => setScore(res.score) })} />
        </section>
      </div>
    </PublicLayout>
  );
}
