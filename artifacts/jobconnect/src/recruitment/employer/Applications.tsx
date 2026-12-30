import { useEffect, useState } from "react";
import { Link, useSearch } from "wouter";
import { CalendarPlus, GraduationCap, KanbanSquare, List, Mail, MessageSquare, Paperclip, Phone, Star } from "lucide-react";
import { formatDay } from "../internships";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { useEmployerActions, useEmployerApplication, useOwnerApplications, useOwnerPostings, type ApplicationStatus, type EmployerApplication, type EmployerApplicationDetail, type Interview, type Stage } from "../api";
import { Empty, ErrorNote, Field, LEVEL_LABEL, PageTitle, STAGE_LABEL, STATUS_LABEL, Spinner, StageBadge, formatDate, formatDateTime, initials, inputClass, timeAgo } from "../shared";
import { Conversation, CvFileLink, applicationCvUrl } from "../workflows";
import SatisfactionPrompt from "../SatisfactionPrompt";
import { usePostingOwner } from "./company";

const PAGE_SIZE = 100;
const STAGES: Stage[] = ["new", "screening", "interview", "offer", "hired", "rejected", "withdrawn"];
const MOVE_TO: Stage[] = ["screening", "interview", "offer", "hired", "rejected"];
const EVENT_LABEL: Record<string, string> = { applied: "Ứng viên nộp hồ sơ", stage_changed: "Chuyển bước", note: "Ghi chú nội bộ", viewed: "Đã mở hồ sơ", rated: "Đánh giá", withdrawn: "Ứng viên rút đơn", interview_scheduled: "Đặt lịch phỏng vấn", interview_changed: "Lịch phỏng vấn", interview_answered: "Ứng viên trả lời lịch", status_changed: "Cập nhật trạng thái", contacted: "Đã liên hệ ứng viên" };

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
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => setQ(typed.trim()), 350); return () => clearTimeout(t); }, [typed]);
  useEffect(() => setPage(1), [q, stage, posting, owner.id]);
  const list = useOwnerApplications(owner, { stage: stage || undefined, posting: posting || undefined, q: q || undefined, page, pageSize: PAGE_SIZE });
  const postings = useOwnerPostings(owner, { pageSize: 100 });
  const counts = list.data?.stageCounts ?? {};
  const total = Object.values(counts).reduce((sum, n) => sum + (n ?? 0), 0);
  const pages = Math.max(1, Math.ceil((stage ? counts[stage] ?? 0 : total) / PAGE_SIZE));
  const [view, setView] = useState<"list" | "board">(() => (localStorage.getItem("cc_ats_view") === "board" ? "board" : "list"));
  const switchView = (v: "list" | "board") => { setView(v); localStorage.setItem("cc_ats_view", v); if (v === "board") setStage(""); };

  return (
    <div className={`mx-auto ${view === "board" ? "max-w-[1400px]" : "max-w-6xl"}`}>
      <PageTitle title="Hồ sơ ứng tuyển" subtitle={`${total} hồ sơ${posting ? " cho tin đã chọn" : ""}`} actions={
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5" role="group" aria-label="Cách hiển thị">
          <button type="button" aria-pressed={view === "list"} onClick={() => switchView("list")} className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${view === "list" ? "bg-[#141d2f] text-white" : "text-slate-600"}`}><List className="h-4 w-4" />Danh sách</button>
          <button type="button" aria-pressed={view === "board"} onClick={() => switchView("board")} className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium ${view === "board" ? "bg-[#141d2f] text-white" : "text-slate-600"}`}><KanbanSquare className="h-4 w-4" />Bảng quy trình</button>
        </div>} />
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <select className={`${inputClass} max-w-xs`} value={posting} onChange={(e) => setPosting(e.target.value)} aria-label="Lọc theo tin tuyển dụng">
          <option value="">Tất cả tin tuyển dụng</option>
          {postings.data?.items.map((p) => <option key={p.publicId} value={p.publicId}>{p.title}</option>)}
        </select>
        <input type="search" className={`${inputClass} max-w-xs`} value={typed} maxLength={100} onChange={(e) => setTyped(e.target.value)} placeholder="Tìm theo tên, email, chức danh" aria-label="Tìm ứng viên trong hồ sơ" />
      </div>
      {view === "board" ? (list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : <Board items={list.data?.items ?? []} counts={counts} onOpen={setOpenId} />) : <>
      <div className="mb-4 flex flex-wrap gap-1.5" role="tablist">
        <button role="tab" aria-selected={stage === ""} onClick={() => setStage("")} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${stage === "" ? "border-[#141d2f] bg-[#141d2f] text-white" : "border-slate-300 bg-white text-slate-700"}`}>Tất cả ({total})</button>
        {STAGES.map((s) => <button key={s} role="tab" aria-selected={stage === s} onClick={() => setStage(s)} className={`rounded-full border px-3 py-1.5 text-xs font-medium ${stage === s ? "border-[#141d2f] bg-[#141d2f] text-white" : "border-slate-300 bg-white text-slate-700"}`}>{STAGE_LABEL[s]} ({counts[s] ?? 0})</button>)}
      </div>

      {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data?.items.length ? (
        <Empty title="Chưa có hồ sơ ở mục này" hint={q ? `Không có hồ sơ nào khớp “${q}”.` : "Hồ sơ xuất hiện khi ứng viên nộp vào tin đang hiển thị."} action={<Button asChild variant="outline" size="sm"><Link href={`${owner.base}/jobs`}>Quản lý tin tuyển dụng</Link></Button>} />
      ) : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {list.data.items.map((a) => (
            <li key={a.publicId}>
              <button type="button" onClick={() => setOpenId(a.publicId)} className="flex w-full items-center gap-3 p-4 text-left hover:bg-slate-50">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#fdf0f3] text-sm font-bold text-[#bd1e46]">{initials(a.candidateName)}</span>
                <span className="min-w-0 flex-1">
                  <span className={`block truncate ${a.employerViewedAt ? "font-medium text-slate-800" : "font-bold text-slate-900"}`}>{a.candidateName}{!a.employerViewedAt && <Badge className="ml-2 border-0 bg-red-100 text-red-700">Mới</Badge>}</span>
                  <span className="block truncate text-sm text-slate-600">{a.headline ?? "Chưa có chức danh"}{a.provinceName ? ` · ${a.provinceName}` : ""} · {a.yearsExperience} năm KN</span>
                  <span className="block truncate text-xs text-slate-500">Ứng tuyển: {a.postingTitle} · {timeAgo(a.appliedAt)}</span>
                </span>
                {a.rating && <span className="flex items-center gap-0.5 text-sm font-semibold text-amber-600"><Star className="h-4 w-4" fill="currentColor" />{a.rating}</span>}
                {a.hasCvFile && <Paperclip className="hidden h-4 w-4 shrink-0 text-slate-400 sm:block" aria-label="Có tệp CV" />}
                {a.unreadMessages > 0 && <span className="flex shrink-0 items-center gap-1 rounded-full bg-[#bd1e46] px-2 py-0.5 text-xs font-bold text-white"><MessageSquare className="h-3 w-3" aria-hidden />{a.unreadMessages}<span className="sr-only"> tin nhắn chưa đọc</span></span>}
                <StageBadge stage={a.stage} />
              </button>
            </li>
          ))}
        </ul>
      )}
      </>}
      {pages > 1 && <nav className="mt-4 flex items-center justify-center gap-3 text-sm" aria-label="Trang hồ sơ">
        <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trang trước</Button><span>Trang {page} / {pages}</span><Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Trang sau</Button>
      </nav>}
      <ApplicationSheet publicId={openId} onClose={() => setOpenId(null)} />
    </div>
  );
}

const BOARD: Stage[] = ["new", "screening", "interview", "offer", "hired", "rejected"];
const BOARD_HINT: Partial<Record<Stage, string>> = { new: "Chưa ai xem", screening: "Đọc CV, gọi sơ loại", interview: "Đã hẹn lịch", offer: "Chờ ứng viên đồng ý", hired: "Đã nhận việc", rejected: "Kèm lời nhắn lịch sự" };

/**
 * Pipeline board: one column per hiring step. Dragging a card (or using its menu on touch screens) moves the
 * application and notifies the candidate, exactly like the buttons in the detail panel.
 */
function Board({ items, counts, onOpen }: { items: EmployerApplication[]; counts: Partial<Record<Stage, number>>; onOpen: (id: string) => void }) {
  const owner = usePostingOwner();
  const actions = useEmployerActions(owner.id, owner);
  const { toast } = useToast();
  const [over, setOver] = useState<Stage | null>(null);
  const move = (a: EmployerApplication, stage: Stage) => {
    if (a.stage === stage || ["withdrawn", "hired"].includes(a.stage) || !owner.canReview) return;
    if (stage === "rejected" && !window.confirm(`Chuyển ${a.candidateName} sang “Không phù hợp”? Ứng viên sẽ nhận thông báo.`)) return;
    actions.updateApplication.mutate({ publicId: a.publicId, stage, messageToCandidate: null }, {
      onSuccess: () => toast({ title: `${a.candidateName}: ${STAGE_LABEL[stage]}`, description: "Ứng viên đã được thông báo." }),
      onError: (e: Error) => toast({ title: "Không chuyển được", description: e.message, variant: "destructive" }),
    });
  };
  return (
    <div className="relative -mx-1 overflow-x-auto pb-3">
      <div className="grid min-w-[1080px] grid-cols-6 gap-3 px-1">
        {BOARD.map((stage) => {
          const cards = items.filter((a) => a.stage === stage);
          return (
            <section key={stage} aria-label={STAGE_LABEL[stage]}
              onDragOver={(e) => { e.preventDefault(); setOver(stage); }} onDragLeave={() => setOver(null)}
              onDrop={(e) => { e.preventDefault(); setOver(null); const a = items.find((x) => x.publicId === e.dataTransfer.getData("text/plain")); if (a) move(a, stage); }}
              className={`flex min-h-[420px] flex-col rounded-2xl border p-2 transition-colors ${over === stage ? "border-[#bd1e46] bg-[#fdf0f3]" : stage === "rejected" ? "border-slate-200 bg-slate-50" : "border-slate-200 bg-[#f5f6f8]"}`}>
              <header className="mb-2 px-1.5 pt-1">
                <p className="flex items-center justify-between text-sm font-bold text-slate-900">{STAGE_LABEL[stage]}<span className="rounded-full bg-white px-2 text-xs font-semibold text-slate-600">{counts[stage] ?? 0}</span></p>
                <p className="text-[11px] text-slate-500">{BOARD_HINT[stage]}</p>
              </header>
              <ul className="flex-1 space-y-2">
                {cards.map((a) => (
                  <li key={a.publicId} draggable={owner.canReview} onDragStart={(e) => e.dataTransfer.setData("text/plain", a.publicId)}
                    className="cursor-grab rounded-xl border border-slate-200 bg-white p-2.5 shadow-sm active:cursor-grabbing">
                    <button type="button" onClick={() => onOpen(a.publicId)} className="block w-full text-left">
                      <span className="flex items-center gap-2">
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#141d2f] text-[11px] font-bold text-white">{initials(a.candidateName)}</span>
                        <span className={`min-w-0 flex-1 truncate text-sm ${a.employerViewedAt ? "font-medium" : "font-bold"}`}>{a.candidateName}</span>
                        {!a.employerViewedAt && <span className="h-2 w-2 rounded-full bg-[#bd1e46]" title="Chưa xem" />}
                      </span>
                      <span className="mt-1 block truncate text-xs text-slate-600">{a.headline ?? "Chưa có chức danh"}</span>
                      <span className="mt-0.5 block truncate text-[11px] text-slate-400">{a.postingTitle} · {timeAgo(a.appliedAt)}</span>
                      {a.unreadMessages > 0 && <span className="mt-1 mr-2 inline-flex items-center gap-1 text-xs font-semibold text-[#bd1e46]"><MessageSquare className="h-3 w-3" aria-hidden />{a.unreadMessages} tin mới</span>}
                      {a.rating ? <span className="mt-1 flex items-center gap-0.5 text-xs font-semibold text-amber-600"><Star className="h-3 w-3" fill="currentColor" />{a.rating}</span> : null}
                    </button>
                    {owner.canReview && stage !== "hired" && (
                      <label className="mt-1.5 block md:sr-only">
                        <span className="sr-only">Chuyển bước cho {a.candidateName}</span>
                        <select className="w-full rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs" value="" onChange={(e) => e.target.value && move(a, e.target.value as Stage)}>
                          <option value="">Chuyển bước…</option>
                          {BOARD.filter((s) => s !== stage).map((s) => <option key={s} value={s}>{STAGE_LABEL[s]}</option>)}
                        </select>
                      </label>
                    )}
                  </li>
                ))}
                {cards.length === 0 && <li className="rounded-xl border border-dashed border-slate-300 px-2 py-6 text-center text-xs text-slate-400">Kéo hồ sơ vào đây</li>}
              </ul>
            </section>
          );
        })}
      </div>
      {(counts.withdrawn ?? 0) > 0 && <p className="mt-2 px-1 text-xs text-slate-500">{counts.withdrawn} ứng viên đã tự rút đơn (xem ở chế độ Danh sách).</p>}
    </div>
  );
}

const STATUS_GROUPS: [string, ApplicationStatus[]][] = [
  ["Sàng lọc", ["under_review", "qualified", "shortlisted"]], ["Phỏng vấn", ["interview_invited", "interview_scheduled", "interviewed", "interview_passed", "interview_failed"]],
  ["Offer", ["offer_sent", "offer_accepted", "offer_declined"]], ["Nhận việc", ["hired", "started", "probation_passed", "probation_failed"]], ["Kết thúc", ["rejected"]],
];
const todayInVietnam = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);

/** The exact point an application has reached. The reports count from here, including after the person is hired. */
function StatusPanel({ detail: d }: { detail: EmployerApplicationDetail }) {
  const owner = usePostingOwner();
  const { updateApplication } = useEmployerActions(owner.id, owner);
  const { toast } = useToast();
  const [status, setStatus] = useState<ApplicationStatus>(d.status);
  const [on, setOn] = useState(todayInVietnam());
  const fail = (e: Error) => toast({ title: "Không cập nhật được", description: e.message, variant: "destructive" });
  const save = () => {
    if (["rejected", "interview_failed"].includes(status) && !window.confirm("Ứng viên sẽ nhận thông báo là chưa phù hợp. Tiếp tục?")) return;
    updateApplication.mutate({ publicId: d.publicId, status, occurredOn: on }, { onSuccess: () => toast({ title: `Đã cập nhật: ${STATUS_LABEL[status]}` }), onError: fail });
  };
  return (
    <section className="rounded-xl border border-slate-200 p-3">
      <h3 className="font-bold text-slate-900">Trạng thái chi tiết: {STATUS_LABEL[d.status]}</h3>
      <p className="mb-2 text-xs text-slate-500">Dùng để tính phễu và tỷ lệ tuyển dụng. Chọn lại bước trước đó nếu ghi nhầm. Ứng viên được báo khi hồ sơ sang bước lớn mới.</p>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="Trạng thái"><select className={inputClass} value={status} onChange={(e) => setStatus(e.target.value as ApplicationStatus)}>
          {d.status === "applied" && <option value="applied">{STATUS_LABEL.applied}</option>}
          {STATUS_GROUPS.map(([label, items]) => <optgroup key={label} label={label}>{items.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}</optgroup>)}
        </select></Field>
        <Field label="Ngày thực tế"><input type="date" className={inputClass} min={new Date(new Date(d.appliedAt).getTime() + 7 * 3_600_000).toISOString().slice(0, 10)} max={todayInVietnam()} value={on} onChange={(e) => setOn(e.target.value)} /></Field>
        <Button size="sm" disabled={status === d.status || !on || updateApplication.isPending} onClick={save}>Cập nhật</Button>
        {d.contactedAt ? <span className="pb-2 text-xs text-slate-600">Đã liên hệ ngày {formatDate(d.contactedAt)}</span>
          : <Button size="sm" variant="outline" disabled={updateApplication.isPending} onClick={() => updateApplication.mutate({ publicId: d.publicId, contacted: true }, { onError: fail })}><Phone className="mr-1 h-4 w-4" />Đánh dấu đã liên hệ</Button>}
      </div>
    </section>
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
  const resume = d?.resumeSnapshot as { title?: string; data?: Record<string, string>; fromProfile?: boolean; file?: { name: string; contentType: string } } | null | undefined;

  return (
    <Sheet open={!!publicId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">
        <SheetHeader>
          <SheetTitle>{d?.candidate.fullName ?? "Hồ sơ ứng viên"}</SheetTitle>
          <SheetDescription>{d ? `Ứng tuyển “${d.postingTitle}” ngày ${formatDate(d.appliedAt)}` : "Đang tải…"}</SheetDescription>
        </SheetHeader>
        {detail.isLoading ? <Spinner /> : detail.isError ? <div className="p-4"><ErrorNote error={detail.error} /></div> : d && (
          <div className="space-y-5 pb-8 pt-4 text-sm sm:px-4">
            <section className="rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2"><StageBadge stage={d.stage} />{d.candidate.currentLevel && <Badge variant="outline">{LEVEL_LABEL[d.candidate.currentLevel]}</Badge>}<span className="text-slate-600">{d.candidate.yearsExperience} năm kinh nghiệm{d.candidate.provinceName ? ` · ${d.candidate.provinceName}` : ""}</span></div>
              {d.candidate.headline && <p className="mt-1 font-medium text-slate-800">{d.candidate.headline}</p>}
              <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-slate-700">
                <a href={`mailto:${d.candidate.email}`} className="inline-flex min-w-0 items-center gap-1 hover:underline"><Mail className="h-4 w-4 shrink-0" /><span className="min-w-0 break-all">{d.candidate.email}</span></a>
                {d.candidate.phone && <a href={`tel:${d.candidate.phone}`} className="inline-flex items-center gap-1 hover:underline"><Phone className="h-4 w-4" />{d.candidate.phone}</a>}
              </p>
              {editable && (
                <div className="mt-3 flex items-center gap-1" aria-label="Đánh giá ứng viên">
                  <span className="mr-1 text-xs text-slate-500">Đánh giá nội bộ:</span>
                  {[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" aria-label={`${n} sao`} onClick={() => actions.updateApplication.mutate({ publicId: d.publicId, rating: d.rating === n ? null : n }, { onError: fail })}><Star className={`h-5 w-5 ${d.rating && n <= d.rating ? "text-amber-500" : "text-slate-300"}`} fill={d.rating && n <= d.rating ? "currentColor" : "none"} /></button>)}
                </div>
              )}
            </section>

            {editable && d.stage === "hired" && <SatisfactionPrompt key={d.publicId} question="Bạn hài lòng thế nào với lượt tuyển này trên C-Co?" privacy="Chỉ C-Co xem câu trả lời, ứng viên không thấy."
              given={d.satisfaction} busy={actions.rateHire.isPending} send={(v, done) => actions.rateHire.mutate({ publicId: d.publicId, ...v }, done)} />}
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

            {editable && d.status !== "withdrawn" && <StatusPanel key={`${d.publicId}:${d.status}`} detail={d} />}

            {d.interviews.length > 0 && <InterviewList key={`iv:${d.publicId}`} detail={d} />}
            <Conversation key={`chat:${d.publicId}`} publicId={d.publicId} side="employer" closed={d.stage === "withdrawn"} readOnly={!editable} />
            {d.coverLetter && <section><h3 className="mb-1 font-bold text-slate-900">Thư giới thiệu</h3><p className="whitespace-pre-line rounded-lg bg-slate-50 p-3 text-slate-700">{d.coverLetter}</p></section>}

            <section>
              <h3 className="mb-1 font-bold text-slate-900">CV tại thời điểm nộp{resume?.title ? `: ${resume.title}` : ""}</h3>
              {d.hasCvFile ? (
                <p className="rounded-lg border border-slate-200 p-3"><CvFileLink href={applicationCvUrl(d.publicId)}>{resume?.file?.name ?? "Mở tệp CV"}</CvFileLink><span className="mt-1 block text-xs text-slate-500">{resume?.file?.contentType === "application/pdf" ? "Mở trong thẻ mới." : "Tệp Word sẽ được tải về máy."} Chỉ nhóm tuyển dụng của bạn mở được tệp này.</span></p>
              ) : resume?.file ? <p className="text-slate-500">Tệp CV không còn trên hệ thống. Hãy nhắn ứng viên gửi lại.</p>
              : resume?.data && !resume.fromProfile ? (
                <div className="space-y-2 rounded-lg border border-slate-200 p-3">
                  {([["summary", "Mục tiêu"], ["experience", "Kinh nghiệm"], ["education", "Học vấn"], ["skills", "Kỹ năng"]] as const).map(([key, label]) => resume.data?.[key] ? <div key={key}><p className="text-xs font-bold uppercase text-slate-500">{label}</p><p className="whitespace-pre-line text-slate-700">{String(resume.data[key])}</p></div> : null)}
                </div>
              ) : <p className="text-slate-500">Ứng viên nộp bằng hồ sơ cá nhân (xem bên dưới).</p>}
            </section>

            {d.internship && (
              <section className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-3">
                <h3 className="mb-1 flex items-center gap-1.5 font-bold text-slate-900"><GraduationCap className="h-4 w-4 text-emerald-700" />Đăng ký thực tập của trường</h3>
                <p className="text-slate-700">{d.internship.schoolName} · {d.internship.termName} ({d.internship.termKind === "graduation" ? "tốt nghiệp" : "học phần"}, tối thiểu {d.internship.minWeeks} tuần)</p>
                <p className="text-slate-700">Có thể thực tập {formatDay(d.internship.availableFrom)} – {formatDay(d.internship.availableTo)} · {d.internship.workSchedule === "part_time" ? `bán thời gian${d.internship.daysPerWeek ? `, ${d.internship.daysPerWeek} buổi/tuần` : ""}` : "toàn thời gian"}{d.internship.remoteOk ? " · nhận làm từ xa" : ""}</p>
                <p className="text-slate-700">{[d.internship.studentMajor && `Ngành ${d.internship.studentMajor}`, d.internship.academicYearNo && `năm ${d.internship.academicYearNo}`, d.internship.shareGpa && d.internship.gpa ? `điểm TB ${d.internship.gpa}` : "không chia sẻ điểm TB"].filter(Boolean).join(" · ")}</p>
                {(d.internship.contactName || d.internship.contactEmail) && <p className="mt-1 text-xs text-slate-500">Đầu mối trường: {[d.internship.contactName, d.internship.contactEmail, d.internship.contactPhone].filter(Boolean).join(" · ")}</p>}
                <p className="mt-1 text-xs text-slate-500">Khi chuyển hồ sơ sang Trúng tuyển, thỏa thuận thực tập được gửi về trường duyệt và hiện ở mục Thực tập sinh.</p>
              </section>
            )}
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
                    {e.note && <p className="rounded bg-slate-50 p-1.5 text-slate-600">{STATUS_LABEL[e.note as ApplicationStatus] ?? e.note}</p>}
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

const RESPONSE: Record<NonNullable<Interview["candidateResponse"]>, [string, string]> = {
  confirmed: ["Ứng viên đã xác nhận", "text-emerald-700"], reschedule: ["Ứng viên xin đổi giờ", "text-amber-700"], declined: ["Ứng viên không tham gia", "text-red-700"],
};
const localDate = (iso: string) => { const d = new Date(iso); return { date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`, time: `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}` }; };

/** Every interview of the application with the candidate's answer, and what can still be done about it. */
function InterviewList({ detail: d }: { detail: EmployerApplicationDetail }) {
  const owner = usePostingOwner();
  const { moveInterview, closeInterview } = useEmployerActions(owner.id, owner);
  const { toast } = useToast();
  const [form, setForm] = useState<{ id: number; kind: "move" | "cancel"; date: string; time: string; mode: string; where: string; reason: string } | null>(null);
  const fail = (e: Error) => toast({ title: "Thao tác không thành công", description: e.message, variant: "destructive" });
  const open = (i: Interview, kind: "move" | "cancel") => setForm({ id: i.id, kind, ...localDate(i.scheduledStart), mode: i.mode, where: i.locationOrLink ?? "", reason: "" });
  function save(i: Interview) {
    if (!form) return;
    if (form.kind === "cancel") { closeInterview.mutate({ publicId: d.publicId, id: i.id, status: "cancelled", reason: form.reason.trim() }, { onSuccess: () => { setForm(null); toast({ title: "Đã hủy lịch phỏng vấn", description: "Ứng viên nhận được lý do hủy." }); }, onError: fail }); return; }
    const start = new Date(`${form.date}T${form.time}`);
    if (Number.isNaN(start.getTime()) || start < new Date()) { toast({ title: "Chọn ngày giờ phỏng vấn ở tương lai", variant: "destructive" }); return; }
    const length = new Date(i.scheduledEnd).getTime() - new Date(i.scheduledStart).getTime();
    moveInterview.mutate({ publicId: d.publicId, id: i.id, body: { mode: form.mode, scheduledStart: start.toISOString(), scheduledEnd: new Date(start.getTime() + length).toISOString(), locationOrLink: form.where.trim() || null, note: i.note } },
      { onSuccess: () => { setForm(null); toast({ title: "Đã đổi lịch phỏng vấn", description: "Ứng viên được báo và cần xác nhận lại." }); }, onError: fail });
  }
  const busy = moveInterview.isPending || closeInterview.isPending;
  return (
    <section>
      <h3 className="mb-1 font-bold text-slate-900">Lịch phỏng vấn</h3>
      <ul className="space-y-2">
        {d.interviews.map((i) => {
          const started = new Date(i.scheduledStart) <= new Date(), live = i.status === "scheduled";
          return (
            <li key={i.id} className={`rounded-lg p-3 ${live ? "bg-violet-50 text-violet-900" : "bg-slate-50 text-slate-700"}`}>
              <p className="font-medium">{formatDateTime(i.scheduledStart)} · {i.mode === "video" ? "Trực tuyến" : i.mode === "phone" ? "Điện thoại" : "Trực tiếp"}{i.locationOrLink && <span className="break-all font-normal"> · {i.locationOrLink}</span>}</p>
              <p className="text-xs">
                {i.status === "cancelled" ? `Đã hủy${i.cancelReason ? `: ${i.cancelReason}` : ""}` : i.status === "completed" ? "Đã phỏng vấn" : i.status === "no_show" ? "Ứng viên vắng mặt"
                  : i.candidateResponse ? <span className={`font-semibold ${RESPONSE[i.candidateResponse][1]}`}>{RESPONSE[i.candidateResponse][0]}</span> : "Chờ ứng viên trả lời"}
                {i.candidateNote && <span className="text-slate-700">: “{i.candidateNote}”</span>}
              </p>
              {live && owner.canReview && (
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {started ? <>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => closeInterview.mutate({ publicId: d.publicId, id: i.id, status: "completed" }, { onError: fail })}>Đã phỏng vấn</Button>
                    <Button size="sm" variant="outline" disabled={busy} onClick={() => closeInterview.mutate({ publicId: d.publicId, id: i.id, status: "no_show" }, { onError: fail })}>Ứng viên vắng mặt</Button>
                  </> : <Button size="sm" variant="outline" onClick={() => open(i, "cancel")}>Hủy lịch</Button>}
                  <Button size="sm" variant="outline" onClick={() => open(i, "move")}>Đổi lịch</Button>
                </div>
              )}
              {form?.id === i.id && (
                <form className="mt-2 grid gap-2 rounded-lg border border-slate-200 bg-white p-3 text-slate-900 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save(i); }}>
                  {form.kind === "move" ? <>
                    <Field label="Ngày" required><input type="date" required className={inputClass} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
                    <Field label="Giờ bắt đầu" required><input type="time" required className={inputClass} value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })} /></Field>
                    <Field label="Hình thức"><select className={inputClass} value={form.mode} onChange={(e) => setForm({ ...form, mode: e.target.value })}><option value="video">Trực tuyến</option><option value="onsite">Trực tiếp</option><option value="phone">Điện thoại</option></select></Field>
                    <Field label="Liên kết họp hoặc địa điểm"><input className={inputClass} maxLength={500} value={form.where} onChange={(e) => setForm({ ...form, where: e.target.value })} /></Field>
                  </> : <div className="sm:col-span-2"><Field label="Lý do hủy" required hint="Ứng viên sẽ đọc được."><textarea rows={2} required maxLength={500} className={inputClass} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} /></Field></div>}
                  <div className="flex gap-2 sm:col-span-2"><Button type="submit" size="sm" variant={form.kind === "cancel" ? "destructive" : "default"} disabled={busy}>{form.kind === "cancel" ? "Xác nhận hủy" : "Lưu lịch mới"}</Button><Button type="button" size="sm" variant="ghost" onClick={() => setForm(null)}>Bỏ qua</Button></div>
                </form>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
