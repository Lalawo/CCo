import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { CheckCircle2, GraduationCap, ShieldCheck, XCircle } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { ErrorNote, Spinner } from "./shared";
import { CompanyDecisionForm } from "./internship-ui";
import { SCHEDULE_LABEL, TERM_KIND_LABEL, formatDay, formatVnd, weeksBetween, useConfirmationAnswer, useConfirmationRequest } from "./internships";

/**
 * INT-04: người hướng dẫn mở link trong email, không cần tài khoản, xem đề nghị và xác nhận hoặc từ chối.
 * Token nằm trong đường dẫn, nên trang không gửi referrer và không cho công cụ tìm kiếm lập chỉ mục.
 */
export default function InternshipConfirmationPage() {
  const { token = "" } = useParams<{ token: string }>();
  const request = useConfirmationRequest(token);
  const answer = useConfirmationAnswer(token);
  const [done, setDone] = useState<"confirmed" | "declined" | null>(null);

  useEffect(() => {
    const metas = [["robots", "noindex, nofollow"], ["referrer", "no-referrer"]].map(([name, content]) => {
      const m = document.createElement("meta"); m.name = name; m.content = content; document.head.appendChild(m); return m;
    });
    return () => metas.forEach((m) => m.remove());
  }, []);

  if (request.isLoading) return <PublicLayout><Spinner /></PublicLayout>;
  if (done) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
          {done === "confirmed" ? <CheckCircle2 className="mx-auto h-12 w-12 text-emerald-600" /> : <XCircle className="mx-auto h-12 w-12 text-red-600" />}
          <h1 className="mt-4 font-display text-2xl font-bold text-[#141d2f]">{done === "confirmed" ? "Cảm ơn anh/chị đã xác nhận" : "Đã gửi phản hồi từ chối"}</h1>
          <p className="mt-2 text-[#667085]">{done === "confirmed" ? "Nhà trường và sinh viên đã nhận thông báo. Đầu mối nhà trường sẽ liên hệ khi cần giấy tờ hoặc đánh giá cuối kỳ." : "Sinh viên và nhà trường đã nhận lý do của anh/chị."}</p>
          <p className="mt-6 text-sm text-[#667085]">Muốn quản lý thực tập sinh và đăng tin thực tập? <a className="font-semibold text-[#bd1e46] underline" href="/employer">Tạo tài khoản doanh nghiệp miễn phí</a></p>
        </div>
      </PublicLayout>
    );
  }
  if (request.isError || !request.data) {
    return <PublicLayout><div className="mx-auto max-w-xl px-4 py-16"><ErrorNote error={request.error} /><p className="mt-3 text-sm text-[#667085]">Nếu cần link mới, hãy liên hệ đầu mối thực tập của nhà trường hoặc sinh viên.</p></div></PublicLayout>;
  }
  const r = request.data;
  const facts: [string, string][] = [
    ["Sinh viên", `${r.studentName}${r.major ? `, ngành ${r.major}` : ""}${r.academicYearNo ? `, năm ${r.academicYearNo}` : ""}`],
    ["Trường", r.schoolName], ["Học phần", `${TERM_KIND_LABEL[r.termKind]} · ${r.termName} · tối thiểu ${r.termMinWeeks} tuần`],
    ["Doanh nghiệp", r.companyName], ["Vị trí", [r.position, r.department].filter(Boolean).join(" · ")], ["Địa điểm", r.workAddress ?? "—"],
    ["Thời gian", `${formatDay(r.startDate)} – ${formatDay(r.endDate)} (${weeksBetween(r.startDate, r.endDate)} tuần)`],
    ["Lịch làm", `${SCHEDULE_LABEL[r.workSchedule]}${r.daysPerWeek ? `, ${r.daysPerWeek} buổi/tuần` : ""}`], ["Phụ cấp", formatVnd(r.stipendVnd)],
    ["Người hướng dẫn", [r.mentorName, r.mentorTitle, r.mentorEmail].filter(Boolean).join(" · ")],
  ];
  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-10">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#bd1e46]"><GraduationCap className="h-4 w-4" />Đề nghị tiếp nhận sinh viên thực tập</p>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#141d2f]">{r.schoolName} đề nghị {r.companyName} xác nhận tiếp nhận {r.studentName}</h1>
        <p className="mt-2 text-sm text-[#667085]">Sinh viên đã khai anh/chị là người hướng dẫn và nhà trường đã duyệt. Xác nhận giúp nhà trường cấp giấy giới thiệu và theo dõi kỳ thực tập. Link hết hạn ngày {formatDay(r.expiresAt)}.</p>
        <dl className="mt-6 grid gap-x-6 gap-y-3 rounded-2xl border border-[#e6e8ed] bg-white p-5 text-sm sm:grid-cols-2">
          {facts.map(([k, v]) => <div key={k}><dt className="text-xs text-[#667085]">{k}</dt><dd className="font-medium text-[#141d2f]">{v}</dd></div>)}
          {r.jobDescription && <div className="sm:col-span-2"><dt className="text-xs text-[#667085]">Công việc dự kiến</dt><dd className="whitespace-pre-line">{r.jobDescription}</dd></div>}
        </dl>
        {(r.contactName || r.contactEmail || r.contactPhone) && (
          <p className="mt-3 text-sm text-[#667085]">Đầu mối nhà trường: {[r.contactName, r.contactEmail, r.contactPhone].filter(Boolean).join(" · ")}</p>
        )}
        <section className="mt-6 rounded-2xl border border-[#e6e8ed] bg-white p-5">
          <h2 className="mb-3 font-display text-lg font-bold text-[#141d2f]">Trả lời của doanh nghiệp</h2>
          {answer.isError && <div className="mb-3"><ErrorNote error={answer.error} /></div>}
          <CompanyDecisionForm withSigner busy={answer.isPending} placement={{ ...r, mentorTitle: r.mentorTitle, mentorPhone: r.mentorPhone }}
            onSubmit={(body) => answer.mutate({ ...body, signerName: body.signerName ?? "", signerTitle: body.signerTitle ?? "", authority: body.authority ?? false }, { onSuccess: () => setDone(body.decision) })} />
          <p className="mt-4 flex items-start gap-1.5 text-xs text-[#98a2b3]"><ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />Hệ thống ghi lại họ tên, chức vụ, email nhận link và thời điểm xác nhận để nhà trường đối chiếu. Link chỉ dùng được một lần.</p>
        </section>
      </div>
    </PublicLayout>
  );
}
