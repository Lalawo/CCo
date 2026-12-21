import { useState, type ReactNode } from "react";
import { useSearch, useLocation } from "wouter";
import { AlertTriangle, Copy, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { PhaseBadge, PlacementFacts, PlacementTracker } from "@/recruitment/internship-ui";
import { ROUTE_LABEL, formatDay, weeksBetween, useSchoolTerms, type SchoolPlacement } from "@/recruitment/internships";
import { inputClass } from "@/recruitment/shared";
import { DocumentLinks } from "@/recruitment/internship-work";

/** Read and write one query-string key without dropping the others. */
export function useQueryParam(key: string, fallback: string): [string, (v: string) => void] {
  const search = useSearch();
  const [location, navigate] = useLocation();
  const params = new URLSearchParams(search);
  const value = params.get(key) ?? fallback;
  return [value, (v) => {
    const next = new URLSearchParams(search);
    if (v === fallback) next.delete(key); else next.set(key, v);
    const qs = next.toString();
    navigate(`${location}${qs ? `?${qs}` : ""}`, { replace: true });
  }];
}

export function TermFilter({ schoolId, value, onChange }: { schoolId: number; value: string; onChange: (v: string) => void }) {
  const terms = useSchoolTerms(schoolId);
  return (
    <select aria-label="Lọc theo đợt" className={`${inputClass} w-auto min-w-56`} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">Tất cả đợt</option>
      {terms.data?.map((t) => <option key={t.publicId} value={t.publicId}>{t.name}</option>)}
    </select>
  );
}

export function TabBar<T extends string>({ tabs, value, onChange }: { tabs: { key: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="tablist" className="mb-4 flex flex-wrap gap-1 border-b border-[#e6e8ed]">
      {tabs.map((t) => (
        <button key={t.key} role="tab" aria-selected={value === t.key} onClick={() => onChange(t.key)}
          className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${value === t.key ? "border-[#bd1e46] text-[#bd1e46]" : "border-transparent text-[#667085] hover:text-[#141d2f]"}`}>
          {t.label}{t.count != null && <span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{t.count}</span>}
        </button>
      ))}
    </div>
  );
}

const DELIVERY_TEXT = { sent: "Đã gửi email cho người hướng dẫn.", not_configured: "Máy chủ chưa cấu hình gửi email. Hãy gửi link này cho người hướng dẫn.", failed: "Gửi email không thành công. Hãy gửi link này cho người hướng dẫn." } as const;

/** Link xác nhận vừa tạo: hiện một lần, có nút sao chép, kèm trạng thái gửi email. */
export function ConfirmationLinkNote({ url, delivery, onClose }: { url: string; delivery: keyof typeof DELIVERY_TEXT | null; onClose: () => void }) {
  const { toast } = useToast();
  return (
    <div role="status" className="mb-4 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm">
      <p className="flex items-center gap-1.5 font-semibold text-emerald-800"><Mail className="h-4 w-4" />Link xác nhận cho doanh nghiệp (hiệu lực 14 ngày, dùng một lần)</p>
      {delivery && <p className="mt-1 text-emerald-900">{DELIVERY_TEXT[delivery]}</p>}
      <div className="mt-2 flex gap-2">
        <input readOnly className={`${inputClass} font-mono text-xs`} value={url} onFocus={(e) => e.target.select()} />
        <Button size="sm" variant="outline" onClick={() => navigator.clipboard?.writeText(url).then(() => toast({ title: "Đã sao chép link" }))}><Copy className="mr-1 h-3.5 w-3.5" />Sao chép</Button>
        <Button size="sm" variant="ghost" onClick={onClose}>Đóng</Button>
      </div>
      <p className="mt-1.5 text-xs text-emerald-900/80">Link chỉ hiện ở đây lúc này. Nếu mất, bấm "Gửi lại link" để tạo link mới; link cũ hết hiệu lực.</p>
    </div>
  );
}

/** Một thỏa thuận thực tập trong cổng trường: tóm tắt một dòng, mở ra xem đầy đủ và thao tác. */
export function SchoolPlacementCard({ placement: p, actions }: { placement: SchoolPlacement; actions?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const weeks = weeksBetween(p.startDate, p.endDate);
  return (
    <li className="rounded-2xl border border-[#e6e8ed] bg-white">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full flex-wrap items-start justify-between gap-3 p-4 text-left">
        <div className="min-w-0">
          <p className="font-semibold text-[#141d2f]">{p.fullName} <span className="font-normal text-[#667085]">· {p.studentCode ?? "chưa có MSSV"}{p.major ? ` · ${p.major}` : ""}</span></p>
          <p className="text-sm text-[#344054]">{p.position} tại <strong>{p.companyName}</strong>{p.companyVerified ? <span className="ml-1 text-xs text-emerald-700">(đã xác minh)</span> : null}</p>
          <p className="text-xs text-[#667085]">{p.termName} · {ROUTE_LABEL[p.route]} · {formatDay(p.startDate)} – {formatDay(p.endDate)} ({weeks} tuần)</p>
          {p.warnings.length > 0 && (
            <ul className="mt-1.5 space-y-0.5">
              {p.warnings.map((w) => <li key={w} className="flex items-start gap-1 text-xs text-amber-800"><AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />{w}</li>)}
            </ul>
          )}
        </div>
        <PhaseBadge placement={p} />
      </button>
      {open && (
        <div className="space-y-4 border-t border-[#eef0f3] p-4">
          <PlacementTracker placement={p} />
          <PlacementFacts placement={p}>
            {p.jobDescription && <div className="sm:col-span-2"><dt className="text-xs text-[#667085]">Mô tả công việc</dt><dd className="whitespace-pre-line text-[#141d2f]">{p.jobDescription}</dd></div>}
            {p.companyTaxCode && <div><dt className="text-xs text-[#667085]">Mã số thuế</dt><dd className="font-medium">{p.companyTaxCode}</dd></div>}
            {p.schoolNote && <div><dt className="text-xs text-[#667085]">Ghi chú của trường</dt><dd>{p.schoolNote}</dd></div>}
            {p.companyNote && <div><dt className="text-xs text-[#667085]">Ghi chú của doanh nghiệp</dt><dd>{p.companyNote}</dd></div>}
            {p.companySignerName && <div><dt className="text-xs text-[#667085]">Người xác nhận</dt><dd>{p.companySignerName}</dd></div>}
            {p.cancelReason && <div><dt className="text-xs text-[#667085]">Lý do hủy</dt><dd>{p.cancelReason}</dd></div>}
            {p.lastLinkSentAt && <div><dt className="text-xs text-[#667085]">Link xác nhận gửi lần cuối</dt><dd>{formatDay(p.lastLinkSentAt)}</dd></div>}
          </PlacementFacts>
          {p.schoolDecision === "approved" && !["cancelled", "rejected"].includes(p.status) && <DocumentLinks publicId={p.publicId} />}
          {actions && <div className="flex flex-wrap justify-end gap-2 border-t border-[#eef0f3] pt-3">{actions}</div>}
        </div>
      )}
    </li>
  );
}

/** Ô nhập lý do ngắn, hiện tại chỗ khi cán bộ bấm Từ chối hoặc Hủy. */
export function ReasonPrompt({ label, confirmLabel, required = true, busy, onConfirm, onCancel }: { label: string; confirmLabel: string; required?: boolean; busy?: boolean; onConfirm: (reason: string) => void; onCancel: () => void }) {
  const [reason, setReason] = useState("");
  return (
    <div className="w-full rounded-lg border border-red-200 bg-red-50/50 p-3">
      <label className="text-xs font-semibold text-[#141d2f]">{label}</label>
      <textarea className={`${inputClass} mt-1`} rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} autoFocus />
      <div className="mt-2 flex justify-end gap-2">
        <Button size="sm" variant="ghost" onClick={onCancel}>Thôi</Button>
        <Button size="sm" variant="destructive" disabled={busy || (required && reason.trim().length < 5)} onClick={() => onConfirm(reason.trim())}>{confirmLabel}</Button>
      </div>
    </div>
  );
}
