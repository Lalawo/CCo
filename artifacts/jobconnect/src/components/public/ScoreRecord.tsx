import { ExternalLink } from "lucide-react";
import type { AdmissionScore } from "@/hooks/use-admission-scores";

export const STATUS_LABEL: Record<string, string> = { RETRACTED: "Đã rút lại", PUBLISHED: "Đã công bố", NOT_PUBLISHED: "Trường xác nhận chưa công bố", DRAFT: "Bản nháp", UNVERIFIED: "Chưa xác minh" };
export const fmtDate = (v?: string | null) => (v ? new Date(v).toLocaleDateString("vi-VN") : "Chưa có");
export const fmtScore = (r: AdmissionScore) => (r.score === null || r.score === undefined ? "Không có điểm số" : `${Number(r.score).toLocaleString("vi-VN")} / ${Number(r.scaleMaximum)}`);

export function Provenance({ r }: { r: AdmissionScore }) {
  return (
    <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-1 text-[11px] text-[#6f7889] sm:grid-cols-3">
      <div className="col-span-2 min-w-0 break-words sm:col-span-3"><dt className="inline font-semibold">Nguồn: </dt><dd className="inline">{r.sourceUrl ? <a href={r.sourceUrl} target="_blank" rel="noopener noreferrer" className="text-[#005aff] underline">{r.sourceTitle || r.sourceUrl}<ExternalLink className="ml-1 inline h-3 w-3" /></a> : "Chưa có nguồn chính thức"}</dd></div>
      <div><dt className="inline font-semibold">Ngày nguồn: </dt><dd className="inline">{fmtDate(r.sourceDate)}</dd></div>
      <div><dt className="inline font-semibold">Xác minh: </dt><dd className="inline">{fmtDate(r.verifiedAt)}</dd></div>
      <div><dt className="inline font-semibold">Cập nhật: </dt><dd className="inline">{fmtDate(r.updatedAt)}</dd></div>
      {r.sourceExcerpt && <div className="col-span-2 mt-1 whitespace-pre-line sm:col-span-3"><dt className="font-semibold">Trích dẫn đã đối chiếu:</dt><dd className="mt-1 border-l-2 border-[#dfe2e9] pl-3">{r.sourceExcerpt}</dd></div>}
      {r.notes && <div className="col-span-2 mt-1 sm:col-span-3"><dt className="inline font-semibold">Điều kiện / lưu ý: </dt><dd className="inline">{r.notes}</dd></div>}
    </dl>
  );
}
export const StatusPill = ({ s }: { s: string }) => <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${s === "PUBLISHED" ? "bg-[#eaf3ee] text-[#1f6b47]" : "bg-[#f3f4f7] text-[#5a6579]"}`}>{STATUS_LABEL[s] ?? s}</span>;
