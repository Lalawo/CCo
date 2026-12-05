import { useState } from "react";
import { Link, useSearch } from "wouter";
import { CalendarPlus, Mail, Phone, Star } from "lucide-react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { useEmployerActions, useEmployerApplication, useOwnerApplications, useOwnerPostings, type Stage } from "../api";
import { Empty, ErrorNote, Field, LEVEL_LABEL, PageTitle, STAGE_LABEL, Spinner, StageBadge, formatDate, formatDateTime, initials, inputClass, timeAgo } from "../shared";
import { usePostingOwner } from "./company";

const STAGES: Stage[] = ["new", "screening", "interview", "offer", "hired", "rejected", "withdrawn"];
const MOVE_TO: Stage[] = ["screening", "interview", "offer", "hired", "rejected"];
const EVENT_LABEL: Record<string, string> = { applied: "Ứng viên nộp hồ sơ", stage_changed: "Chuyển bước", note: "Ghi chú nội bộ", viewed: "Đã mở hồ sơ", rated: "Đánh giá", withdrawn: "Ứng viên rút đơn", interview_scheduled: "Đặt lịch phỏng vấn" };

export default function EmployerApplications() {
  return <EmployerAdminLayout><Content /></EmployerAdminLayout>;
}

/** Application inbox for the current owner (company or school). */
export function ApplicationInbox() {
  return <Content />;
}

function Content() {
  const owner = usePostingOwner();
  const params = new URLSearchParams(useSearch());
  const [stage, setStage] = useState<Stage | "">(STAGES.includes(params.get("stage") as Stage) ? (params.get("stage") as Stage) : "");
  const [posting, setPosting] = useState(params.get("posting") ?? "");
  const [openId, setOpenId] = useState<string | null>(params.get("application"));
  const list = useOwnerApplications(owner, { stage: stage || undefined, posting: posting || undefined, pageSize: 100 });
  const postings = useOwnerPostings(owner, {});
  const counts = list.data?.stageCounts ?? {};
  const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Đơn ứng tuyển" subtitle={`${total} hồ sơ${posting ? " cho tin đã chọn" : ""}`} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select className={`${inputClass} max-w-xs`} value={posting} onChange={(e) => setPosting(e.target.value)} aria-label="Lọc theo tin tuyển dụng">
          <option value="">Tất cả tin tuyển dụng</option>
          {postings.data?.items.map((p) => <option key={p.publicId} value={p.publicId}>{p.title}</option>)}
        </select>
      </div>
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist">
        <button role="tab" aria-selected={stage === ""} onClick={() => setStage("")} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${stage === "" ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 bg-white text-slate-700"}`}>Tất cả ({total})</button>
        {STAGES.map((s) => <button key={s} role="tab" aria-selected={stage === s} onClick={() => setStage(s)} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${stage === s ? "border-blue-600 bg-blue-600 text-white" : "border-slate-300 bg-white text-slate-700"}`}>{STAGE_LABEL[s]} ({counts[s] ?? 0})</button>)}
      </div>

      {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data?.items.length ? (
        <Empty title="Chưa có hồ sơ ở mục này" hint="Hồ sơ xuất hiện khi ứng viên nộp vào tin đang hiển thị." action={<Button asChild variant="outline" size="sm"><Link href="/employer/jobs">Quản lý tin tuyển dụng</Link></Button>} />
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {list.data.items.map((a) => (
            <li key={a.publicId}>
              <button type="button" onClick={() => setOpenId(a.publicId)} className="flex w-full items-center gap-3 p-4 text-left hover:bg-slate-50">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-700">{initials(a.candidateName)}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate ${a.employerViewedAt ? "font-medium text-slate-800" : "font-bold text-slate-900"}`}>{a.candidateName}{!a.employerViewedAt && <Badge className="ml-2 border-0 bg-red-100 text-red-700">Mới</Badge>}</span>
                  <span className="block truncate text-sm text-slate-600">{a.headline ?? "Chưa có chức danh"}{a.provinceName ? ` · ${a.provinceName}` : ""} · {a.yearsExperience} năm KN</span>
                  <span className="block truncate text-xs text-slate-500">Ứng tuyển: {a.postingTitle} · {timeAgo(a.appliedAt)}</span>
                </span>
                {a.rating && <span className="flex items-center gap-0.5 text-sm font-semibold text-amber-600"><Star className="h-4 w-4" fill="currentColor" />{a.rating}</span>}
                <StageBadge stage={a.stage} />
              </button>
            </li>
          ))}
        </ul>
      )}
      <ApplicationSheet publicId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

function ApplicationSheet({ publicId, onClose }: { publicId: string | null; onClose: () => void }) {
  const owner = usePostingOwner();
  const detail = useEmployerApplication(publicId);
  const actions = useEmployerActions(owner.id, owner);
  const { toast } = useToast();
  const [note, setNote] = useState("");
  const [message, setMessage] = useState("");
  const [interview, setInterview] = useState<{ date: string; time: string; minutes: string; mode: string; where: string } | null>(null);
  const editable = owner.canReview;
  const d = detail.data;
  const fail = (e: Error) => toast({ title: "Thao tác không thành công", description: e.message, variant: "destructive" });
  const closed = d ? ["withdrawn", "hired"].includes(d.stage) : true;

  function move(stage: Stage) {
    if (!d) return;
    if (stage === "rejected" && !window.confirm("Chuyển hồ sơ sang “Không phù hợp”? Ứng viên sẽ nhận thông báo.")) return;
    actions.updateApplication.mutate({ publicId: d.publicId, stage, messageToCandidate: message.trim() || null }, { onSuccess: () => { setMessage(""); toast({ title: `Đã chuyển sang: ${STAGE_LABEL[stage]}`, description: "Ứng viên đã được thông báo." }); }, onError: fail });
  }
  function schedule() {
    if (!d || !interview) return;
    const start = new Date(`${interview.date}T${interview.time}`);
    if (!interview.date || !interview.time || Number.isNaN(start.getTime()) || start < new Date()) { toast({ title: "Chọn ngày giờ phỏng vấn ở tương lai", variant: "destructive" }); return; }
    actions.scheduleInterview.mutate({ publicId: d.publicId, body: { mode: interview.mode, scheduledStart: start.toISOString(), scheduledEnd: new Date(start.getTime() + Number(interview.minutes) * 60_000).toISOString(), locationOrLink: interview.where || null } },
      { onSuccess: () => { setInterview(null); toast({ title: "Đã đặt lịch phỏng vấn", description: "Ứng viên nhận thông báo và có thể xác nhận tham gia." }); }, onError: fail });
  }
  const resume = d?.resumeSnapshot as { title?: string; data?: Record<string, string>; fromProfile?: boolean } | null | undefined;

  return (
    <Sheet open={!!publicId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{d?.candidate.fullName ?? "Hồ sơ ứng viên"}</SheetTitle>
          <SheetDescription>{d ? `Ứng tuyển “${d.postingTitle}” ngày ${formatDate(d.appliedAt)}` : "Đang tải…"}</SheetDescription>
        </SheetHeader>
        {detail.isLoading ? <Spinner /> : detail.isError ? <div className="p-4"><ErrorNote error={detail.error} /></div> : d && (
          <div className="space-y-5 px-4 pb-8 text-sm">
            <section className="rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2"><StageBadge stage={d.stage} />{d.candidate.currentLevel && <Badge variant="outline">{LEVEL_LABEL[d.candidate.currentLevel]}</Badge>}<span className="text-slate-600">{d.candidate.yearsExperience} năm kinh nghiệm{d.candidate.provinceName ? ` · ${d.candidate.provinceName}` : ""}</span></div>
              {d.candidate.headline && <p className="mt-1 font-medium text-slate-800">{d.candidate.headline}</p>}
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-slate-700">
                <a href={`mailto:${d.candidate.email}`} className="inline-flex items-center gap-1 hover:underline"><Mail className="h-4 w-4" />{d.candidate.email}</a>
                {d.candidate.phone && <a href={`tel:${d.candidate.phone}`} className="inline-flex items-center gap-1 hover:underline"><Phone className="h-4 w-4" />{d.candidate.phone}</a>}
              </p>
              {editable && (
                <div className="mt-3 flex items-center gap-1" aria-label="Đánh giá ứng viên">
                  <span className="mr-1 text-xs text-slate-500">Đánh giá nội bộ:</span>
                  {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-label={`${n} sao`} onClick={() => actions.updateApplication.mutate({ publicId: d.publicId, rating: d.rating === n ? null : n }, { onError: fail })}><Star className={`h-5 w-5 ${d.rating && n <= d.rating ? "text-amber-500" : "text-slate-300"}`} fill={d.rating && n <= d.rating ? "currentColor" : "none"} /></button>)}
                </div>
              )}
            </section>

            {editable && !closed && (
              <section className="rounded-xl border border-blue-200 bg-blue-50/50 p-3">
                <h3 className="mb-2 font-bold text-slate-900">Chuyển bước</h3>
                <Field label="Lời nhắn gửi ứng viên (không bắt buộc)"><textarea rows={2} maxLength={1000} className={inputClass} value={message} onChange={(e) => setMessage(e.target.value)} /></Field>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {MOVE_TO.filter((s) => s !== d.stage).map((s) => <Button key={s} size="sm" variant={s === "rejected" ? "outline" : "default"} className={s === "rejected" ? "text-red-600" : ""} disabled={actions.updateApplication.isPending} onClick={() => move(s)}>{STAGE_LABEL[s]}</Button>)}
                  {d.stage !== "rejected" && <Button size="sm" variant="outline" onClick={() => setInterview(interview ? null : { date: "", time: "09:00", minutes: "60", mode: "video", where: "" })}><CalendarPlus className="mr-1 h-4 w-4" />Đặt lịch phỏng vấn</Button>}
                </div>
                {interview && (
                  <div className="mt-3 grid gap-2 rounded-lg border border-slate-200 bg-white p-3 sm:grid-cols-2">
                    <Field label="Ngày" required><input type="date" className={inputClass} value={interview.date} onChange={(e) => setInterview({ ...interview, date: e.target.value })} /></Field>
                    <Field label="Giờ bắt đầu" required><input type="time" className={inputClass} value={interview.time} onChange={(e) => setInterview({ ...interview, time: e.target.value })} /></Field>
                    <Field label="Thời lượng"><select className={inputClass} value={interview.minutes} onChange={(e) => setInterview({ ...interview, minutes: e.target.value })}><option value="30">30 phút</option><option value="45">45 phút</option><option value="60">60 phút</option><option value="90">90 phút</option></select></Field>
                    <Field label="Hình thức"><select className={inputClass} value={interview.mode} onChange={(e) => setInterview({ ...interview, mode: e.target.value })}><option value="video">Trực tuyến</option><option value="onsite">Trực tiếp</option><option value="phone">Điện thoại</option></select></Field>
                    <div className="sm:col-span-2"><Field label="Liên kết họp hoặc địa điểm"><input className={inputClass} maxLength={500} value={interview.where} onChange={(e) => setInterview({ ...interview, where: e.target.value })} /></Field></div>
                    <Button size="sm" className="sm:col-span-2" disabled={actions.scheduleInterview.isPending} onClick={schedule}>Xác nhận lịch</Button>
                  </div>
                )}
              </section>
            )}

            {d.interviews.length > 0 && <section><h3 className="mb-1 font-bold text-slate-900">Lịch phỏng vấn</h3><ul className="space-y-1">{d.interviews.map((i) => <li key={i.id} className="rounded-lg bg-violet-50 p-2 text-violet-900">{formatDateTime(i.scheduledStart)} · {i.mode === "video" ? "Trực tuyến" : i.mode === "phone" ? "Điện thoại" : "Trực tiếp"}{i.locationOrLink ? ` · ${i.locationOrLink}` : ""} · {i.candidateConfirmedAt ? "Ứng viên đã xác nhận" : "Chờ ứng viên xác nhận"}</li>)}</ul></section>}
            {d.coverLetter && <section><h3 className="mb-1 font-bold text-slate-900">Thư giới thiệu</h3><p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-slate-700">{d.coverLetter}</p></section>}

            <section>
              <h3 className="mb-1 font-bold text-slate-900">CV tại thời điểm nộp{resume?.title ? `: ${resume.title}` : ""}</h3>
              {resume?.data && !resume.fromProfile ? (
                <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                  {([["summary", "Mục tiêu"], ["experience", "Kinh nghiệm"], ["education", "Học vấn"], ["skills", "Kỹ năng"]] as const).map(([key, label]) => resume.data?.[key] ? <div key={key}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="whitespace-pre-line text-slate-700">{String(resume.data[key])}</p></div> : null)}
                </div>
              ) : <p className="text-slate-500">Ứng viên nộp bằng hồ sơ cá nhân (xem bên dưới).</p>}
            </section>

            {d.candidate.summary && <section><h3 className="mb-1 font-bold text-slate-900">Giới thiệu</h3><p className="whitespace-pre-line text-slate-700">{d.candidate.summary}</p></section>}
            {d.skills.length > 0 && <section><h3 className="mb-1 font-bold text-slate-900">Kỹ năng</h3><div className="flex flex-wrap gap-1.5">{d.skills.map((s) => <Badge key={s.id} variant="secondary" className="font-normal">{s.name}</Badge>)}</div></section>}
            {d.experiences.length > 0 && <section><h3 className="mb-1 font-bold text-slate-900">Kinh nghiệm</h3><ul className="space-y-2">{d.experiences.map((x, i) => <li key={i}><p className="font-medium text-slate-800">{x.title} · {x.companyName}</p><p className="text-xs text-slate-500">{x.startDate.slice(0, 7)} – {x.endDate ? x.endDate.slice(0, 7) : "nay"}</p>{x.description && <p className="whitespace-pre-line text-slate-600">{x.description}</p>}</li>)}</ul></section>}
            {d.educations.length > 0 && <section><h3 className="mb-1 font-bold text-slate-900">Học vấn</h3><ul className="space-y-1">{d.educations.map((x, i) => <li key={i} className="text-slate-700">{x.schoolName}{x.major ? ` · ${x.major}` : ""}{x.gpa ? ` · GPA ${x.gpa}/${x.gpaScale ?? 4}` : ""}{x.verifiedBySchool && <Badge className="ml-2 border-0 bg-emerald-100 text-emerald-800">Trường xác nhận</Badge>}</li>)}</ul></section>}

            <section>
              <h3 className="mb-2 font-bold text-slate-900">Lịch sử & ghi chú nội bộ</h3>
              {editable && (
                <form className="mb-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (note.trim()) actions.addNote.mutate({ publicId: d.publicId, note: note.trim() }, { onSuccess: () => setNote(""), onError: fail }); }}>
                  <input className={inputClass} value={note} maxLength={2000} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú chỉ nhóm tuyển dụng nhìn thấy" aria-label="Ghi chú nội bộ" />
                  <Button type="submit" size="sm" disabled={!note.trim() || actions.addNote.isPending}>Lưu</Button>
                </form>
              )}
              <ol className="space-y-2 border-l-2 border-slate-200 pl-4">
                {[...d.events].reverse().map((e) => (
                  <li key={e.id}>
                    <p className="text-slate-800"><span className="font-medium">{EVENT_LABEL[e.eventType] ?? e.eventType}</span>{e.eventType === "stage_changed" && e.toStage ? `: ${STAGE_LABEL[e.toStage]}` : ""}{e.isPrivate && <Badge variant="outline" className="ml-2 text-[10px]">Nội bộ</Badge>}</p>
                    {e.note && <p className="rounded bg-slate-50 p-1.5 text-slate-600">{e.note}</p>}
                    <p className="text-xs text-slate-400">{e.actorName ? `${e.actorName} · ` : ""}{formatDateTime(e.createdAt)}</p>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}
