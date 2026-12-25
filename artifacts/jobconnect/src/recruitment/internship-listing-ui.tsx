import { BadgeCheck, Check, ExternalLink } from "lucide-react";
import { Facts, ResumeSnapshot, periodText, scheduleText } from "./internship-request-ui";
import { PURPOSE_LABEL } from "./internship-requests";
import { placeText, type ListingCard, type ListingMatch } from "./internship-listings";

const TIER: Record<ListingMatch["tier"], [string, string]> = {
  strong: ["Rất phù hợp", "border-emerald-200 bg-emerald-50 text-emerald-700"], good: ["Phù hợp", "border-sky-200 bg-sky-50 text-sky-700"], other: ["Chưa rõ mức phù hợp", "border-slate-200 bg-slate-50 text-slate-600"],
};
export const TierBadge = ({ tier }: { tier: ListingMatch["tier"] }) => <span className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${TIER[tier][1]}`}>{TIER[tier][0]}</span>;

/** Vì sao đơn này được gợi ý: luôn là lý do đọc được, không phải điểm phần trăm. */
export function MatchReasons({ match }: { match: ListingMatch }) {
  if (!match.reasons.length) return null;
  return (
    <ul className="space-y-1 text-sm text-[#344054]">
      {match.reasons.map((r) => <li key={r} className="flex gap-1.5"><Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />{r}</li>)}
      {match.postingTitle && <li className="text-xs text-[#667085]">So với tin: {match.postingTitle}</li>}
    </ul>
  );
}

export const Skills = ({ items, max = 99 }: { items: string[]; max?: number }) => (
  <span className="flex flex-wrap gap-1.5">{items.slice(0, max).map((s) => <span key={s} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-[#344054]">{s}</span>)}{items.length > max && <span className="py-0.5 text-xs text-[#667085]">+{items.length - max}</span>}</span>
);

export const StudyLine = ({ listing: l }: { listing: Pick<ListingCard, "schoolName" | "major" | "studyYear" | "verifiedBySchool"> }) => (
  <span className="flex flex-wrap items-center gap-x-1.5 text-sm text-[#475467]">{l.major}, {l.schoolName}{l.studyYear ? ` · năm ${l.studyYear}` : ""}{l.verifiedBySchool && <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><BadgeCheck className="h-3.5 w-3.5" />Trường xác nhận</span>}</span>
);

/** Nội dung đơn như doanh nghiệp đọc; dùng chung cho doanh nghiệp, quản trị và phần xem trước của sinh viên. */
export function ListingBody({ listing: l, resume, gpa }: {
  listing: Pick<ListingCard, "purpose" | "startDate" | "endDate" | "workSchedule" | "daysPerWeek" | "provinces" | "remoteOk" | "wishes" | "thesisTopic" | "skills"> & { strengths: string; portfolioUrl: string | null };
  resume?: { title: string; data: Record<string, unknown> }; gpa?: string | null;
}) {
  return (
    <div className="space-y-4">
      <Facts rows={[["Mục đích", PURPOSE_LABEL[l.purpose]], ["Thời gian", periodText(l)], ["Lịch", scheduleText(l)], ["Nơi thực tập", placeText(l)], ...(gpa ? [["Điểm trung bình", gpa] as [string, string]] : []), ...(l.thesisTopic ? [["Hướng đề tài", l.thesisTopic] as [string, string]] : [])]} />
      <div className="text-sm"><h3 className="font-semibold text-[#141d2f]">Muốn được làm và học</h3><p className="mt-1 whitespace-pre-line text-[#344054]">{l.wishes}</p></div>
      <div className="text-sm"><h3 className="font-semibold text-[#141d2f]">Đã làm được</h3><p className="mt-1 whitespace-pre-line text-[#344054]">{l.strengths}</p></div>
      <div className="text-sm"><h3 className="mb-1.5 font-semibold text-[#141d2f]">Kỹ năng</h3><Skills items={l.skills} /></div>
      {l.portfolioUrl && <a href={l.portfolioUrl} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1.5 break-all text-sm font-semibold text-[#bd1e46] hover:underline"><ExternalLink className="h-4 w-4 shrink-0" />Sản phẩm: {l.portfolioUrl}</a>}
      {resume && <ResumeSnapshot resume={resume} />}
    </div>
  );
}
