import { useState } from "react";
import { Link, useSearch } from "wouter";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import MyApplicationStats from "../analytics/MyApplicationStats";
import SatisfactionPrompt from "../SatisfactionPrompt";
import { useCandidateActions, useMyApplication, useMyApplications, type Stage } from "../api";
import { Conversation, CvFileLink, myCvUrl } from "../workflows";
import { Empty, ErrorNote, Logo, PageTitle, STAGE_LABEL, Spinner, StageBadge, formatDate, formatDateTime, postingHref, usePortalHref } from "../shared";

const TABS: [string, string, Stage[]][] = [
  ["all", "Tất cả", []], ["active", "Đang xử lý", ["new", "screening"]], ["interview", "Phỏng vấn", ["interview"]],
  ["offer", "Đề nghị & trúng tuyển", ["offer", "hired"]], ["closed", "Đã kết thúc", ["rejected", "withdrawn"]],
];
const EVENT_LABEL: Record<string, string> = { applied: "Bạn đã nộp hồ sơ", stage_changed: "Cập nhật trạng thái", viewed: "Nhà tuyển dụng đã xem hồ sơ", withdrawn: "Bạn đã rút đơn", interview_scheduled: "Nhà tuyển dụng đặt lịch phỏng vấn", interview_changed: "Lịch phỏng vấn thay đổi", interview_answered: "Bạn trả lời lịch phỏng vấn", status_changed: "Bạn đã trả lời đề nghị" };

export default function CandidateAppliedJobs({ initialTab = "all" }: { initialTab?: string }) {
  return <CandidateLayout><Content initialTab={initialTab} /></CandidateLayout>;
}

function Content({ initialTab }: { initialTab: string }) {
  const ph = usePortalHref();
  const applications = useMyApplications();
  const [tab, setTab] = useState(initialTab);
  const [openId, setOpenId] = useState<string | null>(new URLSearchParams(useSearch()).get("application"));
  const detail = useMyApplication(openId);
  const actions = useCandidateActions();
  const { toast } = useToast();
  const stages = TABS.find(([key]) => key === tab)?.[2] ?? [];
  const rows = (applications.data ?? []).filter((a) => stages.length === 0 || stages.includes(a.stage));

  function withdraw(publicId: string) {
    if (!window.confirm("Rút đơn ứng tuyển này? Nhà tuyển dụng sẽ không tiếp tục xử lý hồ sơ của bạn.")) return;
    actions.withdraw.mutate(publicId, {
      onSuccess: () => toast({ title: "Đã rút đơn ứng tuyển" }),
      onError: (e) => toast({ title: "Không rút được đơn", description: e.message, variant: "destructive" }),
    });
  }

  function answer(publicId: string, accept: boolean) {
    if (!window.confirm(accept ? "Chấp nhận đề nghị làm việc này? Nhà tuyển dụng sẽ được báo ngay." : "Từ chối đề nghị làm việc này? Bạn không đổi lại được trên C-Co sau khi gửi.")) return;
    actions.answerOffer.mutate({ publicId, accept }, {
      onSuccess: () => toast({ title: accept ? "Bạn đã chấp nhận đề nghị" : "Bạn đã từ chối đề nghị" }),
      onError: (e) => toast({ title: "Không gửi được câu trả lời", description: e.message, variant: "destructive" }),
    });
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title="Việc đã ứng tuyển" subtitle="Trạng thái được nhà tuyển dụng cập nhật trực tiếp." actions={<Button asChild size="sm"><Link href="/viec-lam">Tìm thêm việc làm</Link></Button>} />
      {(applications.data?.length ?? 0) >= 3 && <MyApplicationStats applications={applications.data!} />}
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist">
        {TABS.map(([key, label, st]) => {
          const count = (applications.data ?? []).filter((a) => st.length === 0 || st.includes(a.stage)).length;
          return <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${tab === key ? "border-[#141d2f] bg-[#141d2f] text-white" : "border-slate-300 bg-white text-slate-700"}`}>{label} ({count})</button>;
        })}
      </div>
      {applications.isLoading ? <Spinner /> : applications.isError ? <ErrorNote error={applications.error} onRetry={() => applications.refetch()} /> : rows.length === 0 ? (
        <Empty title="Không có đơn ứng tuyển ở mục này" action={<Button asChild variant="outline" size="sm"><Link href="/viec-lam">Khám phá việc làm</Link></Button>} />
      ) : (
        <ul className="space-y-3">
          {rows.map((a) => (
            <li key={a.publicId} className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <Logo src={a.companyLogo} name={a.companyName ?? ""} />
              <div className="min-w-0 flex-1 basis-52">
                <Link href={postingHref({ kind: a.postingKind, slug: a.postingSlug })} className="font-bold text-slate-900 hover:underline">{a.postingTitle}</Link>
                <p className="text-sm text-slate-600">{a.companyName ?? a.schoolName}{a.provinceName ? ` · ${a.provinceName}` : ""}</p>
                <p className="mt-1 text-xs text-slate-500">Nộp ngày {formatDate(a.appliedAt)} · {a.employerViewedAt ? `NTD đã xem ${formatDate(a.employerViewedAt)}` : "NTD chưa xem hồ sơ"}{a.postingStatus === "expired" ? " · Tin đã hết hạn" : a.postingStatus !== "published" ? " · Tin đã đóng" : ""}</p>
              </div>
              <StageBadge stage={a.stage} />
              <div className="flex gap-2">
                {a.status === "offer_sent" ? <Button size="sm" onClick={() => setOpenId(a.publicId)}>Trả lời đề nghị</Button> : <Button variant="outline" size="sm" onClick={() => setOpenId(a.publicId)}>Chi tiết{a.unreadMessages > 0 && <span className="ml-1.5 rounded-full bg-[#bd1e46] px-1.5 text-[11px] font-bold text-white" aria-label={`${a.unreadMessages} tin nhắn chưa đọc`}>{a.unreadMessages}</span>}</Button>}
                {!["hired", "rejected", "withdrawn"].includes(a.stage) && <Button variant="ghost" size="sm" className="text-red-600" onClick={() => withdraw(a.publicId)}>Rút đơn</Button>}
              </div>
            </li>
          ))}
        </ul>
      )}

      <Sheet open={!!openId} onOpenChange={(open) => !open && setOpenId(null)}>
        <SheetContent className="overflow-y-auto">
          <SheetHeader>
            <SheetTitle>{detail.data?.postingTitle ?? "Đơn ứng tuyển"}</SheetTitle>
            <SheetDescription>{detail.data ? `Nộp ngày ${formatDate(detail.data.appliedAt)} · ${STAGE_LABEL[detail.data.stage]}` : "Đang tải…"}</SheetDescription>
          </SheetHeader>
          {detail.isLoading ? <Spinner /> : detail.isError ? <ErrorNote error={detail.error} /> : detail.data && (
            <div className="mt-4 space-y-5 px-4 pb-6 text-sm">
              {detail.data.status === "offer_sent" && (
                <section className="rounded-xl border border-emerald-200 bg-emerald-50 p-3">
                  <h3 className="font-bold text-slate-900">Bạn nhận được đề nghị làm việc</h3>
                  <p className="mb-2 text-slate-700">Hãy trả lời sau khi đã thống nhất điều kiện với nhà tuyển dụng.</p>
                  <div className="flex gap-2"><Button size="sm" disabled={actions.answerOffer.isPending} onClick={() => answer(detail.data!.publicId, true)}>Chấp nhận</Button><Button size="sm" variant="outline" disabled={actions.answerOffer.isPending} onClick={() => answer(detail.data!.publicId, false)}>Từ chối</Button></div>
                </section>
              )}
              {["hired", "rejected"].includes(detail.data.stage) && <SatisfactionPrompt key={detail.data.publicId} question="Bạn hài lòng thế nào với quá trình ứng tuyển này?" privacy="Nhà tuyển dụng chỉ xem được điểm chung của nhiều người."
                given={detail.data.satisfaction} busy={actions.rateApplication.isPending} send={(v, done) => actions.rateApplication.mutate({ publicId: detail.data!.publicId, ...v }, done)} />}
              {detail.data.interviews.length > 0 && (
                <section>
                  <h3 className="mb-2 font-bold text-slate-900">Lịch phỏng vấn</h3>
                  {detail.data.interviews.map((i) => (
                    <div key={i.id} className="rounded-xl border border-violet-200 bg-violet-50 p-3">
                      <p className="font-semibold text-violet-800">{formatDateTime(i.scheduledStart)}</p>
                      <p className="text-xs text-slate-600">{i.mode === "video" ? "Trực tuyến" : i.mode === "phone" ? "Điện thoại" : "Trực tiếp"}{i.locationOrLink ? ` · ${i.locationOrLink}` : ""}</p>
                      {i.status === "cancelled" ? <p className="mt-1 text-xs text-slate-600">Đã hủy{i.cancelReason ? `: ${i.cancelReason}` : ""}</p>
                        : i.status === "scheduled" && new Date(i.scheduledEnd) > new Date() && <Link href={ph("/candidate/interviews")} className="mt-1 inline-block text-xs font-semibold text-violet-700 underline">{i.candidateResponse === "confirmed" ? "Bạn đã xác nhận · đổi câu trả lời" : i.candidateResponse === "reschedule" ? "Bạn đã xin đổi giờ" : "Trả lời tại Lịch phỏng vấn"}</Link>}
                    </div>
                  ))}
                </section>
              )}
              <Conversation key={`chat:${detail.data.publicId}`} publicId={detail.data.publicId} side="candidate" closed={detail.data.stage === "withdrawn"} />
              {detail.data.cvFileId && <p><CvFileLink href={myCvUrl(detail.data.cvFileId)}>{`CV đã gửi: ${detail.data.resumeTitle ?? "tệp đính kèm"}`}</CvFileLink></p>}
              <section>
                <h3 className="mb-2 font-bold text-slate-900">Tiến trình</h3>
                <ol className="space-y-3 border-l-2 border-slate-200 pl-4">
                  {detail.data.events.map((e, index) => (
                    <li key={index}>
                      <p className="font-medium text-slate-800">{EVENT_LABEL[e.eventType] ?? e.eventType}{e.eventType === "stage_changed" && e.toStage ? `: ${STAGE_LABEL[e.toStage]}` : ""}</p>
                      {e.note && <p className="mt-0.5 rounded-lg bg-slate-50 p-2 text-slate-600">“{e.note}”</p>}
                      <p className="text-xs text-slate-400">{formatDateTime(e.createdAt)}</p>
                    </li>
                  ))}
                </ol>
              </section>
              {detail.data.coverLetter && <section><h3 className="mb-1 font-bold text-slate-900">Thư giới thiệu đã gửi</h3><p className="whitespace-pre-line text-slate-600">{detail.data.coverLetter}</p></section>}
            </div>
          )}
        </SheetContent>
      </Sheet>
    </div>
  );
}
