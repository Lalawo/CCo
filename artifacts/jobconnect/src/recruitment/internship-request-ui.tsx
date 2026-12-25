import { useEffect, useRef, useState, type ReactNode } from "react";
import { FileText, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDateTime, inputClass } from "./shared";
import { SCHEDULE_LABEL, formatDay, formatVnd, weeksBetween } from "./internships";
import { REQUEST_STATUS_LABEL, isChosen, type RequestMessage, type RequestOffer, type RequestSummary } from "./internship-requests";

const TONE: Record<string, string> = {
  invited: "border-[#f3c4d1] bg-[#fdf0f3] text-[#bd1e46]",
  sent: "border-slate-200 bg-slate-50 text-slate-700", discussing: "border-amber-200 bg-amber-50 text-amber-800", accepted: "border-emerald-200 bg-emerald-50 text-emerald-700",
  declined: "border-red-200 bg-red-50 text-red-700", withdrawn: "border-slate-200 bg-slate-100 text-slate-500",
};
export function RequestBadge({ request: r }: { request: Pick<RequestSummary, "status" | "companyViewedAt" | "placementStatus"> }) {
  const label = r.status === "accepted" && isChosen(r) ? (r.placementStatus === "pending" ? "Chờ trường duyệt" : r.placementStatus === "completed" ? "Đã hoàn thành" : "Đã xác nhận thực tập")
    : r.status === "sent" && r.companyViewedAt ? "Đã xem" : REQUEST_STATUS_LABEL[r.status];
  return <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TONE[r.status]}`}>{label}</span>;
}

export const scheduleText = (v: { workSchedule: "full_time" | "part_time"; daysPerWeek: number | null }) => `${SCHEDULE_LABEL[v.workSchedule]}${v.daysPerWeek ? `, ${v.daysPerWeek} buổi/tuần` : ""}`;
export const periodText = (v: { startDate: string; endDate: string }) => `${formatDay(v.startDate)} – ${formatDay(v.endDate)} (${weeksBetween(v.startDate, v.endDate)} tuần)`;

export function Facts({ rows }: { rows: [string, ReactNode][] }) {
  return <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">{rows.map(([k, v]) => <div key={k} className="min-w-0"><dt className="text-xs text-[#667085]">{k}</dt><dd className="break-words font-medium text-[#141d2f]">{v}</dd></div>)}</dl>;
}

export function OfferFacts({ offer: o }: { offer: RequestOffer }) {
  return (
    <div className="space-y-3">
      <Facts rows={[
        ["Vị trí", [o.position, o.department].filter(Boolean).join(" · ")], ["Thời gian", periodText(o)], ["Lịch làm việc", scheduleText(o)], ["Phụ cấp", formatVnd(o.stipendVnd)],
        ["Địa điểm", o.workAddress], ["Người hướng dẫn", [o.mentorName, o.mentorTitle].filter(Boolean).join(", ")], ["Liên hệ người hướng dẫn", [o.mentorEmail, o.mentorPhone].filter(Boolean).join(" · ")],
      ]} />
      <div className="text-sm"><p className="text-xs text-[#667085]">Công việc</p><p className="whitespace-pre-line text-[#344054]">{o.jobDescription}</p></div>
    </div>
  );
}

const CV_PARTS = [["summary", "Mục tiêu"], ["experience", "Kinh nghiệm"], ["education", "Học vấn"], ["skills", "Kỹ năng"]] as const;
export function ResumeSnapshot({ resume }: { resume: { title: string; data: Record<string, unknown> } }) {
  const parts = CV_PARTS.filter(([k]) => typeof resume.data[k] === "string" && resume.data[k]);
  return (
    <details className="rounded-xl border border-[#e6e8ed] p-3 text-sm">
      <summary className="flex cursor-pointer items-center gap-2 font-semibold text-[#141d2f]"><FileText className="h-4 w-4 text-[#bd1e46]" />CV: {resume.title}</summary>
      <div className="mt-3 space-y-3">
        {parts.map(([k, label]) => <div key={k}><p className="text-xs font-semibold text-[#667085]">{label}</p><p className="whitespace-pre-line text-[#344054]">{String(resume.data[k])}</p></div>)}
        {!parts.length && <p className="text-[#667085]">CV này chưa có nội dung.</p>}
      </div>
    </details>
  );
}

/** Lời giới thiệu và các tin nhắn, đọc như một cuộc trò chuyện. `me` là phía đang xem. */
export function Conversation({ me, intro, introAt, introName, messages, canWrite, busy, quickReplies, onSend, closedNote }: {
  /** null khi doanh nghiệp là bên mở lời: cuộc trò chuyện bắt đầu bằng lời mời. */
  me: "student" | "company"; intro: string | null; introAt: string; introName: string; messages: RequestMessage[]; canWrite: boolean; busy: boolean; quickReplies: string[];
  onSend: (body: string, done: () => void) => void; closedNote?: string;
}) {
  const [draft, setDraft] = useState("");
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => { if (list.current) list.current.scrollTop = messages.length ? list.current.scrollHeight : 0; }, [messages.length]);
  const all = [...(intro ? [{ id: 0, sender: "student" as const, body: intro, createdAt: introAt, authorName: introName }] : []), ...messages];
  const send = () => { const body = draft.trim(); if (body) onSend(body, () => setDraft("")); };
  return (
    <section aria-label="Trao đổi" className="rounded-2xl border border-[#e6e8ed] bg-[#f8f9fb]">
      <ol ref={list} className="max-h-[420px] space-y-3 overflow-y-auto p-4">
        {all.map((m) => (
          <li key={m.id} className={`flex ${m.sender === me ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[88%] rounded-2xl px-4 py-2.5 text-sm ${m.sender === me ? "rounded-br-md bg-[#141d2f] text-white" : "rounded-bl-md border border-[#e6e8ed] bg-white text-[#344054]"}`}>
              <p className="whitespace-pre-line break-words">{m.body}</p>
              <p className={`mt-1 text-[11px] ${m.sender === me ? "text-slate-300" : "text-[#667085]"}`}>{m.sender === me ? "" : `${m.authorName ?? (m.sender === "company" ? "Doanh nghiệp" : "Sinh viên")} · `}{formatDateTime(m.createdAt)}</p>
            </div>
          </li>
        ))}
      </ol>
      {canWrite ? (
        <div className="border-t border-[#e6e8ed] bg-white p-3">
          <div className="mb-2 flex flex-wrap gap-1.5">{quickReplies.map((q) => <button key={q} type="button" onClick={() => setDraft(q)} className="rounded-full border border-slate-200 px-2.5 py-1 text-left text-xs text-[#475467] hover:border-[#bd1e46] hover:text-[#bd1e46]">{q.length > 48 ? `${q.slice(0, 46)}…` : q}</button>)}</div>
          <div className="flex items-end gap-2">
            <textarea aria-label="Nội dung tin nhắn" rows={2} maxLength={2000} className={inputClass} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Nhập tin nhắn" />
            <Button type="button" onClick={send} disabled={!draft.trim() || busy}><Send className="mr-1.5 h-4 w-4" />Gửi</Button>
          </div>
        </div>
      ) : closedNote ? <p className="border-t border-[#e6e8ed] px-4 py-3 text-sm text-[#667085]">{closedNote}</p> : null}
    </section>
  );
}
