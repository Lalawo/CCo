/** Pieces of the application process that more than one screen uses: the conversation, uploaded CV files, reporting a posting, e-mail settings. */
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Flag, Paperclip, Send, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { ApiError, api, base, useAuthed, useCandidateActions, useInvalidate, useNotificationPreferences, type ApplicationMessage, type Resume } from "./api";
import { ErrorNote, Field, Spinner, formatDateTime, inputClass } from "./shared";

// ── Conversation inside one application ────────────────────────────────────
/** `side` is who is looking. Opening it marks the other side's messages as read. */
export function Conversation({ publicId, side, closed, readOnly }: { publicId: string; side: "candidate" | "employer"; closed?: boolean; readOnly?: boolean }) {
  const path = `/${side === "candidate" ? "me" : "employer"}/applications/${publicId}/messages`;
  const client = useQueryClient();
  const messages = useAuthed<ApplicationMessage[]>(["messages", side, publicId], path);
  const { refetch } = messages;
  const { toast } = useToast();
  const [body, setBody] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const count = messages.data?.length ?? 0;
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest" }); }, [count]);
  // Someone waiting for an answer sees it without reloading, but only while the page is in front of them.
  useEffect(() => {
    const timer = setInterval(() => { if (document.visibilityState === "visible") void refetch(); }, 20_000);
    return () => clearInterval(timer);
  }, [refetch]);
  // The unread badge in the list behind this panel is out of date as soon as the messages have been read.
  useEffect(() => { if (messages.isSuccess) void client.invalidateQueries({ queryKey: ["v2", ...(side === "candidate" ? ["applications"] : ["employer", "applications"])], refetchType: "active" }); }, [messages.isSuccess, count, client, side]);
  const send = useMutation({ mutationFn: (text: string) => api(path, { method: "POST", body: { body: text } }), onSuccess: () => { setBody(""); void refetch(); } });
  function submit(e: FormEvent) {
    e.preventDefault();
    if (body.trim()) send.mutate(body.trim(), { onError: (err) => toast({ title: "Chưa gửi được tin nhắn", description: err.message, variant: "destructive" }) });
  }
  return (
    <section data-testid="conversation">
      <h3 className="mb-2 font-bold text-slate-900">Tin nhắn</h3>
      {messages.isLoading ? <Spinner /> : messages.isError ? <ErrorNote error={messages.error} onRetry={() => refetch()} /> : (
        <div className="max-h-80 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50 p-3" aria-live="polite">
          {count === 0 && <p className="py-3 text-center text-sm text-slate-500">{side === "candidate" ? "Chưa có tin nhắn. Bạn có thể hỏi về công việc hoặc lịch hẹn ngay tại đây." : "Chưa có tin nhắn. Trao đổi ở đây để cả nhóm tuyển dụng cùng theo dõi."}</p>}
          {messages.data!.map((m) => {
            const mine = m.side === side;
            return (
              <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-sm ${mine ? "bg-[#141d2f] text-white" : "border border-slate-200 bg-white text-slate-800"}`}>
                  <p className="whitespace-pre-line break-words">{m.body}</p>
                  <p className={`mt-1 text-[11px] ${mine ? "text-slate-300" : "text-slate-500"}`}>{!mine || side === "employer" ? `${m.senderName ?? "Tài khoản đã xóa"} · ` : ""}{formatDateTime(m.createdAt)}{mine && m.readAt ? " · Đã xem" : ""}</p>
                </div>
              </div>
            );
          })}
          <div ref={end} />
        </div>
      )}
      {closed ? <p className="mt-2 text-xs text-slate-500">Đơn đã được rút nên không nhắn tin tiếp được.</p> : !readOnly && (
        <form onSubmit={submit} className="mt-2 flex items-end gap-2">
          <textarea rows={2} maxLength={2000} className={inputClass} value={body} onChange={(e) => setBody(e.target.value)} aria-label="Nội dung tin nhắn" placeholder="Viết tin nhắn…"
            onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) submit(e); }} />
          <Button type="submit" size="sm" className="h-10 shrink-0" disabled={!body.trim() || send.isPending}><Send className="mr-1.5 h-4 w-4" />Gửi</Button>
        </form>
      )}
    </section>
  );
}

// ── Uploaded CV ────────────────────────────────────────────────────────────
const MAX_CV_MB = 5;
export const fileSize = (bytes: number) => (bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1).replace(".", ",")} MB`);
export const myCvUrl = (fileId: string) => `${base}/me/resume-files/${fileId}`;
export const applicationCvUrl = (publicId: string) => `${base}/employer/applications/${publicId}/cv`;

async function uploadCv(file: File): Promise<Resume> {
  if (!/\.(pdf|docx)$/i.test(file.name)) throw new Error("Hãy chọn tệp PDF hoặc Word (.docx).");
  if (file.size > MAX_CV_MB * 1024 * 1024) throw new Error(`Tệp lớn hơn ${MAX_CV_MB} MB. Hãy chọn tệp nhỏ hơn.`);
  const response = await fetch(`${base}/me/resume-files?name=${encodeURIComponent(file.name)}`, { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/octet-stream" }, body: file });
  const payload = await response.json().catch(() => ({}));
  if (!response.ok) throw new ApiError(response.status, payload.error || `Không tải lên được (${response.status})`);
  return payload as Resume;
}

export function UploadCvButton({ onUploaded, disabled, variant = "outline" }: { onUploaded?: (resume: Resume) => void; disabled?: boolean; variant?: "outline" | "default" }) {
  const input = useRef<HTMLInputElement>(null);
  const invalidate = useInvalidate();
  const { toast } = useToast();
  const upload = useMutation({ mutationFn: uploadCv, onSuccess: () => invalidate("resumes") });
  return (
    <>
      <input ref={input} type="file" accept=".pdf,.docx,application/pdf" className="sr-only" tabIndex={-1} aria-label="Chọn tệp CV" data-testid="cv-file-input" onChange={(e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (file) upload.mutate(file, {
          onSuccess: (resume) => { toast({ title: "Đã tải CV lên", description: resume.title }); onUploaded?.(resume); },
          onError: (err) => toast({ title: "Chưa tải được CV", description: err.message, variant: "destructive" }),
        });
      }} />
      <Button type="button" size="sm" variant={variant} disabled={disabled || upload.isPending} onClick={() => input.current?.click()}><Upload className="mr-1.5 h-4 w-4" />{upload.isPending ? "Đang tải lên…" : "Tải CV lên"}</Button>
    </>
  );
}

/** Opens in a new tab; Word files download instead. */
export const CvFileLink = ({ href, children }: { href: string; children: string }) =>
  <a href={href} target="_blank" rel="noopener" className="inline-flex max-w-full items-center gap-1.5 font-semibold text-[#bd1e46] hover:underline"><Paperclip className="h-4 w-4 shrink-0" /><span className="truncate">{children}</span></a>;

// ── Báo cáo tin ────────────────────────────────────────────────────────────
export const REPORT_REASON: Record<string, string> = {
  fee: "Yêu cầu nộp phí, đặt cọc hoặc chuyển tiền", fake: "Mạo danh hoặc công việc không có thật", wrong_info: "Thông tin sai (lương, địa chỉ, công việc)",
  closed: "Vị trí đã tuyển xong nhưng vẫn hiển thị", discrimination: "Phân biệt đối xử hoặc nội dung phản cảm", other: "Lý do khác",
};
export function ReportPosting({ publicId, title, isSignedIn, onSignIn }: { publicId: string; title: string; isSignedIn: boolean; onSignIn: () => void }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("fee");
  const [detail, setDetail] = useState("");
  const { toast } = useToast();
  const report = useMutation({ mutationFn: () => api(`/job-postings/${publicId}/report`, { method: "POST", body: { reason, detail: detail.trim() || null } }) });
  return (
    <>
      <button type="button" onClick={() => (isSignedIn ? setOpen(true) : onSignIn())} className="inline-flex items-center gap-1 font-semibold text-[#bd1e46] underline"><Flag className="h-3.5 w-3.5" />Báo cáo tin này</button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Báo cáo tin tuyển dụng</DialogTitle><DialogDescription>{title}. Người đăng tin không biết ai đã báo cáo.</DialogDescription></DialogHeader>
          <fieldset className="space-y-1.5 text-sm">
            <legend className="mb-1.5 font-medium text-slate-700">Bạn thấy điều gì không ổn?</legend>
            {Object.entries(REPORT_REASON).map(([key, label]) => <label key={key} className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 ${reason === key ? "border-[#bd1e46] bg-[#fdf0f3]" : "border-slate-200"}`}><input type="radio" name="report-reason" checked={reason === key} onChange={() => setReason(key)} />{label}</label>)}
          </fieldset>
          <Field label={`Mô tả thêm${reason === "other" ? "" : " (không bắt buộc)"}`} required={reason === "other"} hint="Ví dụ: ai liên hệ, họ yêu cầu gì, khi nào."><textarea rows={3} maxLength={1000} className={inputClass} value={detail} onChange={(e) => setDetail(e.target.value)} /></Field>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Hủy</Button>
            <Button disabled={report.isPending || (reason === "other" && detail.trim().length < 10)} onClick={() => report.mutate(undefined, {
              onSuccess: () => { setOpen(false); setDetail(""); toast({ title: "Đã gửi báo cáo", description: "Quản trị viên sẽ xem xét và báo lại cho bạn ở mục Thông báo." }); },
              onError: (e) => toast({ title: "Chưa gửi được báo cáo", description: e.message, variant: "destructive" }),
            })}>Gửi báo cáo</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

// ── Email báo việc quan trọng ──────────────────────────────────────────────
export function ImportantEmailSetting({ audience }: { audience: "candidate" | "owner" }) {
  const prefs = useNotificationPreferences();
  const actions = useCandidateActions();
  if (!prefs.data) return null;
  return (
    <section className="mx-auto mt-6 max-w-3xl rounded-2xl border border-slate-200 bg-white p-4 text-sm">
      <h2 className="font-bold text-slate-900">Email báo việc quan trọng</h2>
      <p className="mb-3 text-xs text-slate-500">{audience === "candidate" ? "Lịch phỏng vấn, tin nhắn, kết quả hồ sơ, lời mời ứng tuyển." : "Hồ sơ mới, tin nhắn, phản hồi lịch phỏng vấn, kết quả duyệt."} Chỉ gửi khi bạn chưa đọc thông báo trên web, tối đa một email mỗi giờ, không gửi từ 21 giờ đến 7 giờ sáng.</p>
      <label className="flex items-center gap-2"><input type="checkbox" checked={prefs.data.importantEmail} disabled={actions.saveNotificationPreferences.isPending} onChange={(e) => actions.saveNotificationPreferences.mutate({ ...prefs.data!, importantEmail: e.target.checked })} />Gửi email cho tôi</label>
    </section>
  );
}
