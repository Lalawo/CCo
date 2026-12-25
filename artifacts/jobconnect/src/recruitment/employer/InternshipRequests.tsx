import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { ArrowLeft, BadgeCheck, Mail, Phone, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { Empty, ErrorNote, Field, Spinner, initials, inputClass, timeAgo } from "../shared";
import { ScheduleFields } from "../internship-ui";
import { weeksBetween } from "../internships";
import {
  PURPOSE_LABEL, isChosen, isLive, useCompanyRequest, useCompanyRequestActions, useCompanyRequests, useIntake,
  type CompanyRequestDetail, type CompanyRequestView, type Intake, type RequestOffer,
} from "../internship-requests";
import { Conversation, Facts, OfferFacts, RequestBadge, ResumeSnapshot, periodText, scheduleText } from "../internship-request-ui";
import { SampleConversation } from "../internship-samples";
import { canRecruit, useCompany } from "./company";

const VIEWS: [CompanyRequestView, string][] = [["open", "Chờ trả lời"], ["invited", "Đã mời"], ["accepted", "Đã nhận"], ["closed", "Đã đóng"]];

/** Đề nghị thực tập sinh viên tự gửi: danh sách và cài đặt nhận đề nghị (INT-15, INT-16). */
export function CompanyInternshipRequests() {
  const company = useCompany();
  const [, navigate] = useLocation();
  const [view, setView] = useState<CompanyRequestView>("open");
  const [editing, setEditing] = useState(false);
  const list = useCompanyRequests(company.companyId, view);
  const intake = useIntake(company.companyId);
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">{VIEWS.map(([k, label]) => <button key={k} type="button" aria-pressed={view === k} onClick={() => setView(k)} className={`rounded-full border px-3 py-1 text-sm font-semibold ${view === k ? "border-[#bd1e46] bg-[#bd1e46] text-white" : "border-[#e6e8ed] bg-white text-[#475467]"}`}>{label} ({list.data?.counts[k] ?? 0})</button>)}</div>
        {intake.data && canRecruit(company.role) && <Button size="sm" variant="outline" onClick={() => setEditing(true)}><Settings2 className="mr-1.5 h-4 w-4" />{intake.data.open ? "Đang nhận đề nghị" : "Đang tạm dừng nhận"}</Button>}
      </div>
      {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data?.items.length ? (
        <Empty title={view === "open" ? "Chưa có đề nghị nào chờ trả lời" : view === "invited" ? "Không có lời mời nào đang chờ sinh viên" : view === "accepted" ? "Bạn chưa nhận sinh viên nào" : "Chưa có đề nghị nào đã đóng"}
          hint={view === "open" ? (intake.data?.open === false ? "Bạn đang tạm dừng nhận đề nghị, nên sinh viên không thấy công ty trong danh sách." : "Ghi ngành và yêu cầu ở nút Đang nhận đề nghị để sinh viên phù hợp tìm thấy công ty.") : view === "invited" ? "Mở Tìm sinh viên thực tập để xem đơn kèm CV và mời các bạn phù hợp." : undefined}
          action={view === "open" || view === "invited" ? <Button size="sm" onClick={() => navigate("/employer/internship-students")}>Tìm sinh viên thực tập</Button> : undefined} />
      ) : (
        <ul className="space-y-3">{list.data.items.map((r) => (
          <li key={r.publicId}><button type="button" onClick={() => navigate(`/employer/interns?de-nghi=${r.publicId}`)} className="flex w-full gap-3 rounded-2xl border border-[#e6e8ed] bg-white p-4 text-left hover:border-[#bd1e46]">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fdecef] text-sm font-bold text-[#bd1e46]">{initials(r.fullName)}</span>
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-start justify-between gap-2"><span className="font-semibold text-[#141d2f]">{r.fullName}{!r.companyViewedAt && <span className="ml-2 rounded-full bg-[#fdecef] px-2 py-0.5 text-xs text-[#bd1e46]">Mới</span>}</span><RequestBadge request={r} /></span>
              <span className="block text-sm text-[#344054]">{r.invite?.position ?? r.position}{r.thesisTopic ? ` · Đề tài: ${r.thesisTopic}` : ""}</span>
              <span className="block text-xs text-[#667085]">{r.major}, {r.schoolName} · {periodText(r)}</span>
              {r.lastMessage && <span className={`mt-1 block truncate text-sm ${r.unread ? "font-semibold text-[#141d2f]" : "text-[#667085]"}`}>{r.lastMessage.sender === "company" ? "Bạn: " : ""}{r.lastMessage.body}</span>}
              <span className="mt-1 block text-xs text-[#667085]">{r.initiatedBy === "company" ? "Công ty mời" : "Gửi"} {timeAgo(r.createdAt).toLowerCase()}{r.unread ? ` · ${r.unread} tin nhắn mới` : ""}</span>
            </span>
          </button></li>
        ))}</ul>
      )}
      {list.data && !Object.values(list.data.counts).some(Boolean) && <SampleConversation me="company" />}
      <Sheet open={editing} onOpenChange={setEditing}><SheetContent className="w-full overflow-y-auto sm:max-w-lg">{editing && intake.data && <IntakeForm companyId={company.companyId} value={intake.data} onDone={() => setEditing(false)} />}</SheetContent></Sheet>
    </div>
  );
}

function IntakeForm({ companyId, value, onDone }: { companyId: number; value: Intake; onDone: () => void }) {
  const actions = useCompanyRequestActions(companyId);
  const { toast } = useToast();
  const [open, setOpen] = useState(value.open);
  const [majors, setMajors] = useState(value.majors.join(", "));
  const [note, setNote] = useState(value.note ?? "");
  const save = () => actions.saveIntake.mutate({ open, majors: majors.split(",").map((m) => m.trim()).filter((m) => m.length >= 2).slice(0, 20), note: note.trim() || null }, {
    onSuccess: () => { toast({ title: "Đã lưu" }); onDone(); }, onError: (e) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }),
  });
  return (
    <div>
      <SheetHeader><SheetTitle>Nhận đề nghị thực tập</SheetTitle><SheetDescription>Sinh viên thấy các thông tin này trước khi gửi.</SheetDescription></SheetHeader>
      <div className="my-5 space-y-4">
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={open} onChange={(e) => setOpen(e.target.checked)} /><span className="font-semibold">Cho sinh viên gửi đề nghị thực tập<span className="block text-xs font-normal text-[#667085]">Tắt khi đã đủ người. Các đề nghị đã nhận vẫn trả lời được.</span></span></label>
        <Field label="Ngành phù hợp" hint="Cách nhau bằng dấu phẩy. Để trống nếu nhận mọi ngành."><input className={inputClass} value={majors} onChange={(e) => setMajors(e.target.value)} placeholder="Công nghệ thông tin, Marketing" /></Field>
        <Field label="Lưu ý cho sinh viên"><textarea rows={4} maxLength={600} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="VD: Nhận sinh viên năm cuối, tối thiểu 4 buổi/tuần, có người hướng dẫn đề tài về web." /></Field>
      </div>
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onDone}>Hủy</Button><Button onClick={save} disabled={actions.saveIntake.isPending}>Lưu</Button></div>
    </div>
  );
}

export function CompanyRequestDetailView({ publicId }: { publicId: string }) {
  const company = useCompany();
  const [, navigate] = useLocation();
  const query = useCompanyRequest(publicId);
  const list = useCompanyRequests(company.companyId, "open");
  const actions = useCompanyRequestActions(company.companyId);
  const { toast } = useToast();
  const [answer, setAnswer] = useState<"accept" | "decline" | null>(null);
  const loaded = query.data?.messages.length;
  useEffect(() => { if (loaded !== undefined) void list.refetch(); }, [loaded]);
  if (query.isLoading) return <Spinner />;
  if (query.isError || !query.data) return <ErrorNote error={query.error} onRetry={() => query.refetch()} />;
  const r = query.data;
  const chosen = isChosen(r);
  const invited = r.initiatedBy === "company";
  const canAnswer = canRecruit(company.role) && isLive(r.status) && !chosen;
  const fail = (e: Error) => toast({ title: "Chưa gửi được", description: e.message, variant: "destructive" });
  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <button type="button" onClick={() => navigate("/employer/interns")} className="inline-flex items-center gap-1 text-sm font-semibold text-[#475467] hover:text-[#bd1e46]"><ArrowLeft className="h-4 w-4" />Thực tập sinh</button>
      <div className="flex flex-wrap items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#fdecef] font-bold text-[#bd1e46]">{initials(r.fullName)}</span>
        <div className="min-w-0 flex-1"><h1 className="font-display text-xl font-bold text-[#141d2f]">{r.fullName}</h1><p className="text-sm text-[#667085]">{r.invite?.position ?? r.position} · {PURPOSE_LABEL[r.purpose]}</p></div>
        <RequestBadge request={r} />
        {canAnswer && <div className="flex gap-2"><Button variant="outline" onClick={() => setAnswer("decline")}>Từ chối</Button><Button onClick={() => setAnswer("accept")}>{r.status === "accepted" ? "Sửa điều kiện" : "Nhận thực tập"}</Button></div>}
      </div>
      {r.status === "accepted" && r.offer && <section className="rounded-2xl border border-emerald-200 bg-white p-5"><h2 className="mb-3 font-semibold text-emerald-800">{chosen ? (r.placementStatus === "pending" ? "Sinh viên đã chọn công ty bạn, đang chờ nhà trường duyệt" : "Đã xác nhận ba bên, xem ở mục Đang và sắp thực tập") : "Đã nhận, chờ sinh viên chọn"}</h2><OfferFacts offer={r.offer} /></section>}
      {r.status === "invited" && <p className="rounded-2xl border border-[#f3c4d1] bg-[#fdf0f3] p-4 text-sm text-[#344054]">Đã gửi lời mời, đang chờ sinh viên trả lời. Email, số điện thoại và phần nhắn tin mở khi sinh viên đồng ý. Lời mời hết hạn sau 14 ngày.</p>}
      {(r.status === "declined" || r.status === "withdrawn") && r.decisionNote && <p className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">{r.status === "declined" ? "Lý do từ chối: " : ""}{r.decisionNote}</p>}
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
        <Conversation me="company" intro={invited ? null : r.introduction} introAt={r.createdAt} introName={r.fullName} messages={r.messages} canWrite={isLive(r.status) && canRecruit(company.role)} busy={actions.message.isPending} closedNote={r.status === "invited" ? "Chờ sinh viên đồng ý trao đổi." : isLive(r.status) ? "Cần quyền Chuyên viên tuyển dụng trở lên để trả lời." : "Đề nghị đã kết thúc."}
          quickReplies={["Chào em, công ty đã nhận đề nghị và sẽ trả lời em sớm.", "Em gửi thêm sản phẩm hoặc bài tập lớn đã làm giúp anh/chị nhé.", "Em có thể phỏng vấn vào khung giờ nào trong tuần này?"]}
          onSend={(body, done) => actions.message.mutate({ publicId, body }, { onSuccess: done, onError: fail })} />
        <aside className="h-fit space-y-4 rounded-2xl border border-[#e6e8ed] bg-white p-4">
          <h2 className="font-semibold text-[#141d2f]">Sinh viên</h2>
          <div className="space-y-1 text-sm">{r.email ? <a href={`mailto:${r.email}`} className="flex items-center gap-1.5 break-all hover:text-[#bd1e46]"><Mail className="h-3.5 w-3.5 shrink-0" />{r.email}</a> : <p className="text-[#667085]">Liên hệ chưa mở: sinh viên chưa đồng ý trao đổi.</p>}{r.phone && <a href={`tel:${r.phone}`} className="flex items-center gap-1.5 hover:text-[#bd1e46]"><Phone className="h-3.5 w-3.5" />{r.phone}</a>}{r.verifiedBySchool && <p className="flex items-center gap-1.5 text-emerald-700"><BadgeCheck className="h-3.5 w-3.5" />Trường đã xác nhận</p>}</div>
          <Facts rows={[["Trường", r.schoolName], ["Ngành", r.major], ...(r.academicYearNo ? [["Sinh viên năm", r.academicYearNo] as [string, number]] : []), ["Điểm trung bình", r.shareGpa && r.gpa ? r.gpa : "Không chia sẻ"], ["Thời gian", periodText(r)], ["Lịch", scheduleText(r)], ...(r.thesisTopic ? [["Đề tài đồ án", r.thesisTopic] as [string, string]] : [])]} />
          {invited && r.introduction && <details className="rounded-xl border border-[#e6e8ed] p-3 text-sm"><summary className="cursor-pointer font-semibold text-[#141d2f]">Nội dung đơn</summary><p className="mt-2 whitespace-pre-line text-[#344054]">{r.introduction}</p></details>}
          {r.resumeSnapshot ? <ResumeSnapshot resume={r.resumeSnapshot} /> : <p className="text-sm text-[#667085]">{invited ? "CV không còn được chia sẻ với công ty." : "Sinh viên không đính kèm CV."}</p>}
        </aside>
      </div>
      <Sheet open={!!answer} onOpenChange={(open) => !open && setAnswer(null)}><SheetContent className="w-full overflow-y-auto sm:max-w-2xl">{answer === "accept" ? <AcceptForm request={r} onDone={() => setAnswer(null)} /> : answer === "decline" ? <DeclineForm request={r} onDone={() => setAnswer(null)} /> : null}</SheetContent></Sheet>
    </div>
  );
}

function AcceptForm({ request: r, onDone }: { request: CompanyRequestDetail; onDone: () => void }) {
  const actions = useCompanyRequestActions(r.companyId);
  const { toast } = useToast();
  const [f, setF] = useState<RequestOffer>(r.offer ?? {
    position: (r.invite?.position ?? `Thực tập sinh ${r.position}`).slice(0, 160), department: "", workAddress: r.invite?.workAddress ?? r.companyAddress ?? "", jobDescription: "", startDate: r.startDate, endDate: r.endDate, workSchedule: r.workSchedule, daysPerWeek: r.daysPerWeek,
    stipendVnd: r.invite?.stipendVnd ?? null, mentorName: "", mentorTitle: "", mentorEmail: "", mentorPhone: "",
  });
  const [note, setNote] = useState(r.decisionNote ?? "");
  const set = <K extends keyof RequestOffer>(k: K, v: RequestOffer[K]) => setF((x) => ({ ...x, [k]: v }));
  const missing = [
    f.position.trim().length < 2 && "vị trí", f.workAddress.trim().length < 5 && "địa chỉ", f.jobDescription.trim().length < 50 && "mô tả công việc từ 50 ký tự", f.endDate <= f.startDate && "thời gian hợp lệ",
    f.mentorName.trim().length < 2 && "tên người hướng dẫn", !/^\S+@\S+\.\S+$/.test(f.mentorEmail) && "email người hướng dẫn",
  ].filter(Boolean);
  const submit = () => actions.decide.mutate({ publicId: r.publicId, body: { decision: "accepted", note: note.trim() || null, offer: { ...f, department: f.department?.trim() || null, mentorTitle: f.mentorTitle?.trim() || null, mentorPhone: f.mentorPhone?.trim() || null } } }, {
    onSuccess: () => { toast({ title: `Đã nhận ${r.fullName}`, description: "Sinh viên chọn công ty bạn thì đề nghị được gửi trường duyệt." }); onDone(); },
    onError: (e) => toast({ title: "Chưa gửi được", description: e.message, variant: "destructive" }),
  });
  return (
    <div>
      <SheetHeader><SheetTitle>Nhận {r.fullName} thực tập</SheetTitle><SheetDescription>Nhà trường dùng thông tin này để duyệt, công ty không phải khai lại.</SheetDescription></SheetHeader>
      <div className="my-5 grid gap-4 sm:grid-cols-2">
        <Field label="Vị trí" required><input className={inputClass} maxLength={160} value={f.position} onChange={(e) => set("position", e.target.value)} /></Field>
        <Field label="Bộ phận"><input className={inputClass} maxLength={160} value={f.department ?? ""} onChange={(e) => set("department", e.target.value)} /></Field>
        <div className="sm:col-span-2"><Field label="Công việc sẽ giao" required hint="Tối thiểu 50 ký tự. Trường xem để biết việc có đúng ngành không."><textarea rows={4} maxLength={2000} className={inputClass} value={f.jobDescription} onChange={(e) => set("jobDescription", e.target.value)} /></Field></div>
        <div className="sm:col-span-2"><Field label="Địa chỉ nơi thực tập" required><input className={inputClass} maxLength={300} value={f.workAddress} onChange={(e) => set("workAddress", e.target.value)} /></Field></div>
        <Field label="Bắt đầu" required><input type="date" className={inputClass} value={f.startDate} onChange={(e) => set("startDate", e.target.value)} /></Field>
        <Field label="Kết thúc" required hint={`${weeksBetween(f.startDate, f.endDate)} tuần. Sinh viên đề nghị ${weeksBetween(r.startDate, r.endDate)} tuần.`}><input type="date" className={inputClass} value={f.endDate} onChange={(e) => set("endDate", e.target.value)} /></Field>
        <ScheduleFields schedule={f.workSchedule} days={f.daysPerWeek} onChange={(s, d) => setF((x) => ({ ...x, workSchedule: s, daysPerWeek: d }))} />
        <Field label="Phụ cấp mỗi tháng (VNĐ)" hint="Để trống nếu không có."><input inputMode="numeric" className={inputClass} value={f.stipendVnd ?? ""} onChange={(e) => set("stipendVnd", Number(e.target.value.replace(/\D/g, "")) || null)} /></Field>
        <Field label="Người hướng dẫn" required><input className={inputClass} maxLength={120} value={f.mentorName} onChange={(e) => set("mentorName", e.target.value)} /></Field>
        <Field label="Chức vụ"><input className={inputClass} maxLength={120} value={f.mentorTitle ?? ""} onChange={(e) => set("mentorTitle", e.target.value)} /></Field>
        <Field label="Email người hướng dẫn" required><input type="email" className={inputClass} maxLength={200} value={f.mentorEmail} onChange={(e) => set("mentorEmail", e.target.value)} /></Field>
        <Field label="Điện thoại người hướng dẫn"><input inputMode="tel" className={inputClass} maxLength={20} value={f.mentorPhone ?? ""} onChange={(e) => set("mentorPhone", e.target.value)} /></Field>
        <div className="sm:col-span-2"><Field label="Lời nhắn cho sinh viên"><textarea rows={2} maxLength={1000} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="VD: Ngày đầu em mang theo giấy giới thiệu của trường." /></Field></div>
      </div>
      {missing.length > 0 && <p className="mb-3 text-sm text-[#667085]">Còn thiếu: {missing.join(", ")}.</p>}
      <div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button variant="ghost" onClick={onDone}>Hủy</Button><Button disabled={missing.length > 0 || actions.decide.isPending} onClick={submit}>{r.status === "accepted" ? "Lưu điều kiện" : "Nhận thực tập"}</Button></div>
    </div>
  );
}

const DECLINE_REASONS = ["Công ty đã đủ thực tập sinh trong thời gian này.", "Hiện chưa có người hướng dẫn phù hợp với đề tài của em.", "Thời gian hoặc lịch thực tập chưa khớp với công ty."];
function DeclineForm({ request: r, onDone }: { request: CompanyRequestDetail; onDone: () => void }) {
  const actions = useCompanyRequestActions(r.companyId);
  const { toast } = useToast();
  const [note, setNote] = useState("");
  return (
    <div>
      <SheetHeader><SheetTitle>Từ chối đề nghị của {r.fullName}</SheetTitle><SheetDescription>Sinh viên nhận được lý do để tìm nơi khác kịp thời.</SheetDescription></SheetHeader>
      <div className="my-5 space-y-3">
        <div className="flex flex-wrap gap-2">{DECLINE_REASONS.map((x) => <button key={x} type="button" onClick={() => setNote(x)} className="rounded-full border border-slate-200 px-3 py-1 text-left text-xs text-[#475467] hover:border-[#bd1e46]">{x}</button>)}</div>
        <Field label="Lý do" required><textarea rows={4} maxLength={1000} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
      </div>
      <div className="flex justify-end gap-2"><Button variant="ghost" onClick={onDone}>Hủy</Button><Button variant="destructive" disabled={note.trim().length < 5 || actions.decide.isPending} onClick={() => actions.decide.mutate({ publicId: r.publicId, body: { decision: "declined", note: note.trim() } }, { onSuccess: () => { toast({ title: "Đã gửi trả lời" }); onDone(); }, onError: (e) => toast({ title: "Chưa gửi được", description: e.message, variant: "destructive" }) })}>Gửi từ chối</Button></div>
    </div>
  );
}
