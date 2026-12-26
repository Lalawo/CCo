/** Nội dung minh họa của sàn thực tập (INT-26). Luôn nằm trong khung riêng có nhãn, không trộn với dữ liệu thật và không thao tác được. */
import { useState, type ReactNode } from "react";
import { useQuery } from "@tanstack/react-query";
import { Building2, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { api } from "./api";
import { SampleNotice, initials } from "./shared";
import { PhaseBadge } from "./internship-ui";
import { formatDay, weeksBetween, type Placement } from "./internships";
import { PURPOSE_LABEL, type RequestMessage, type RequestOffer } from "./internship-requests";
import { Conversation, OfferFacts, RequestBadge, periodText, scheduleText } from "./internship-request-ui";
import { ListingBody, MatchReasons, Skills, StudyLine, TierBadge } from "./internship-listing-ui";
import { placeText, type ListingMatch, type SampleListing } from "./internship-listings";

type Student = { fullName: string; major: string; studentCode: string };
export type InternshipSamples = {
  listings: SampleListing[];
  hosts: { name: string; industry: string; province: string; size: string; internshipMajors: string[]; internshipNote: string; openPostings: number }[];
  conversation: { companyName: string; studentName: string; position: string; status: "accepted"; createdAt: string; messages: RequestMessage[]; offer: RequestOffer } | null;
  school: {
    schoolName: string; terms: { name: string; status: string; startDate: string; endDate: string; registered: number; placed: number }[];
    unplaced: (Student & { termName: string; listingOpen: boolean; contacted: number; reminded: boolean })[];
    placements: (Student & Pick<Placement, "companyName" | "position" | "startDate" | "endDate" | "status" | "schoolDecision" | "companyDecision">)[];
  } | null;
  gaps: { major: string; students: number; companies: number }[];
};
export const useInternshipSamples = (enabled = true) =>
  useQuery({ queryKey: ["v2", "internship-listings", "samples"], queryFn: () => api<InternshipSamples>("/internship-listings/samples"), staleTime: 5 * 60_000, enabled });

export const SampleBadge = () => <span className="shrink-0 rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">Minh họa</span>;

export function SampleSection({ title, note, children }: { title: string; note: string; children: ReactNode }) {
  return (
    <section data-testid="internship-samples" className="mt-8 space-y-4 border-t border-dashed border-amber-300 pt-6">
      <div className="flex flex-wrap items-center gap-2"><h2 className="font-display text-lg font-bold text-[#141d2f]">{title}</h2><SampleBadge /></div>
      <SampleNotice>{note}</SampleNotice>
      {children}
    </section>
  );
}

/** Thẻ đơn minh họa; bấm vào mở đủ nội dung và CV. `limit` là số thẻ hiện trước khi bấm xem thêm. */
export function SampleListingCards({ items, limit = 6, footer }: { items: (SampleListing & { match?: ListingMatch })[]; limit?: number; footer?: (l: SampleListing) => ReactNode }) {
  const [open, setOpen] = useState<(typeof items)[number] | null>(null);
  const [all, setAll] = useState(false);
  return <>
    <ul className="grid gap-3 md:grid-cols-2">{(all ? items : items.slice(0, limit)).map((l) => (
      <li key={l.publicId} className="flex flex-col rounded-2xl border border-dashed border-amber-300 bg-white p-4">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50 text-sm font-bold text-amber-900">{initials(l.fullName.replace("[Mẫu] ", ""))}</span>
          <div className="min-w-0 flex-1"><p className="font-semibold text-[#141d2f]">{l.position}</p><p className="text-sm text-[#344054]">{l.fullName}</p><StudyLine listing={l} /></div>
          <SampleBadge />
        </div>
        <p className="mt-3 line-clamp-2 text-sm text-[#475467]">{l.wishes}</p>
        <div className="mt-2"><Skills items={l.skills} max={5} /></div>
        <p className="mt-2 text-xs text-[#667085]">{PURPOSE_LABEL[l.purpose]} · {periodText(l)} · {scheduleText(l)} · {placeText(l)}</p>
        {!!l.match?.reasons.length && <div className="mt-3 rounded-xl bg-[#f8f9fb] p-3"><MatchReasons match={l.match} /></div>}
        {footer?.(l)}
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">{l.match ? <TierBadge tier={l.match.tier} /> : <span />}<Button size="sm" variant="outline" onClick={() => setOpen(l)}>Xem đơn và CV mẫu</Button></div>
      </li>
    ))}</ul>
    {!all && items.length > limit && <div className="text-center"><Button variant="outline" size="sm" onClick={() => setAll(true)}>Xem cả {items.length} đơn minh họa</Button></div>}
    <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">{open && <>
        <SheetHeader><SheetTitle>{open.position}</SheetTitle><SheetDescription>{open.fullName}</SheetDescription></SheetHeader>
        <div className="my-4 space-y-4"><SampleNotice>Đơn và CV này do CareerConnect viết để minh họa. Không có sinh viên thật đứng sau, nên không gửi lời mời được.</SampleNotice><StudyLine listing={open} /></div>
        <ListingBody listing={open} resume={open.resume} />
      </>}</SheetContent>
    </Sheet>
  </>;
}

export function SampleHosts({ hosts }: { hosts: InternshipSamples["hosts"] }) {
  if (!hosts.length) return null;
  return (
    <SampleSection title="Doanh nghiệp nhận thực tập trông như thế này" note="Các doanh nghiệp dưới đây do CareerConnect đặt ra để minh họa, không nhận đề nghị. Doanh nghiệp thật luôn nằm ở danh sách phía trên và có nút Xin thực tập.">
      <ul className="grid gap-3 md:grid-cols-2">{hosts.map((c) => (
        <li key={c.name} className="rounded-2xl border border-dashed border-amber-300 bg-white p-4">
          <div className="flex items-start justify-between gap-2"><p className="font-semibold text-[#141d2f]">{c.name}</p><SampleBadge /></div>
          <p className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-[#667085]"><span className="flex items-center gap-1"><Building2 className="h-3 w-3" />{c.industry}</span><span className="flex items-center gap-1"><MapPin className="h-3 w-3" />{c.province}</span><span>{c.size} nhân viên</span></p>
          <p className="mt-3 text-sm text-[#475467]">{c.internshipNote}</p>
          <p className="mt-2 text-xs text-[#475467]"><span className="font-semibold">Nhận ngành:</span> {c.internshipMajors.join(", ")} · {c.openPostings} chỗ</p>
        </li>
      ))}</ul>
    </SampleSection>
  );
}

export function SampleConversation({ me }: { me: "student" | "company" }) {
  const c = useInternshipSamples().data?.conversation;
  if (!c) return null;
  return (
    <SampleSection title="Một lời mời diễn ra như thế nào" note="Cuộc trao đổi dưới đây là ví dụ do CareerConnect viết. Lời mời và tin nhắn thật của bạn sẽ hiện ở phần phía trên.">
      <div className="rounded-2xl border border-dashed border-amber-300 bg-white p-4">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-2"><div><p className="font-semibold text-[#141d2f]">{me === "student" ? c.companyName : c.studentName}</p><p className="text-sm text-[#475467]">{c.position}</p></div><RequestBadge request={{ status: c.status, companyViewedAt: null, placementStatus: null }} /></div>
        <Conversation me={me} intro={null} introAt={c.createdAt} introName="" messages={c.messages} canWrite={false} busy={false} quickReplies={[]} onSend={() => undefined} />
        <h3 className="mb-3 mt-5 font-semibold text-[#141d2f]">Điều kiện doanh nghiệp nêu khi nhận</h3>
        <OfferFacts offer={c.offer} />
      </div>
    </SampleSection>
  );
}

const Table = ({ head, children }: { head: string[]; children: ReactNode }) => <div className="overflow-x-auto rounded-2xl border border-dashed border-amber-300 bg-white"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-amber-50/60 text-xs text-[#667085]"><tr>{head.map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-[#eef0f3]">{children}</tbody></table></div>;

export const SampleTerms = ({ school }: { school: NonNullable<InternshipSamples["school"]> }) => (
  <Table head={["Trường và đợt", "Thời gian", "Đã đăng ký", "Đã có nơi", "Còn thiếu"]}>{school.terms.map((t) => (
    <tr key={t.name}><td className="p-3"><p className="font-semibold text-[#141d2f]">{t.name}</p><p className="text-xs text-[#667085]">{school.schoolName}</p></td><td className="p-3">{formatDay(t.startDate)} – {formatDay(t.endDate)}</td><td className="p-3">{t.registered}</td><td className="p-3">{t.placed}</td><td className="p-3 font-semibold">{t.registered - t.placed}</td></tr>
  ))}</Table>
);

export const SampleGaps = ({ rows }: { rows: InternshipSamples["gaps"] }) => (
  <Table head={["Ngành", "Sinh viên đang tìm nơi", "Doanh nghiệp khai nhận"]}>{rows.map((m) => <tr key={m.major}><td className="p-3 font-semibold text-[#141d2f]">{m.major}</td><td className="p-3">{m.students}</td><td className="p-3">{m.companies || <span className="font-semibold text-red-700">Chưa có</span>}</td></tr>)}</Table>
);

/** Cổng trường chưa mở đợt nào: cho thấy trang theo dõi sẽ có gì khi đợt chạy. */
export function SampleSchool() {
  const s = useInternshipSamples().data?.school;
  if (!s) return null;
  const heading = "mb-2 font-semibold text-[#141d2f]";
  return (
    <SampleSection title="Trang này khi đợt thực tập đang chạy" note="Số liệu và sinh viên dưới đây là ví dụ của một trường giả định, không phải sinh viên của trường bạn. Phần này tự ẩn khi trường tạo đợt thực tập đầu tiên.">
      <div><h3 className={heading}>Đợt thực tập</h3><SampleTerms school={s} /></div>
      <div><h3 className={heading}>Sinh viên chưa có nơi</h3>
        <Table head={["Sinh viên", "Đợt", "Đơn xin thực tập", "Doanh nghiệp đã liên hệ"]}>{s.unplaced.map((r) => (
          <tr key={r.studentCode}><td className="p-3"><p className="font-semibold text-[#141d2f]">{r.fullName}</p><p className="text-xs text-[#667085]">{r.studentCode} · {r.major}</p></td><td className="p-3">{r.termName}</td><td className="p-3">{r.listingOpen ? <span className="text-emerald-700">Đang hiển thị</span> : r.reminded ? "Đã nhắc trong 7 ngày" : "Chưa đăng"}</td><td className="p-3">{r.contacted || "Chưa"}</td></tr>
        ))}</Table>
      </div>
      <div><h3 className={heading}>Thỏa thuận ba bên</h3>
        <ul className="space-y-3">{s.placements.map((p) => (
          <li key={p.studentCode} className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-dashed border-amber-300 bg-white p-4">
            <div className="min-w-0"><p className="font-semibold text-[#141d2f]">{p.fullName} <span className="font-normal text-[#667085]">· {p.studentCode} · {p.major}</span></p><p className="text-sm text-[#344054]">{p.position} tại <strong>{p.companyName}</strong></p><p className="text-xs text-[#667085]">{formatDay(p.startDate)} – {formatDay(p.endDate)} ({weeksBetween(p.startDate, p.endDate)} tuần)</p></div>
            <PhaseBadge placement={p} />
          </li>
        ))}</ul>
      </div>
    </SampleSection>
  );
}
