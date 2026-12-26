import { useState } from "react";
import { Link } from "wouter";
import { EyeOff, Search, Send } from "lucide-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { Empty, ErrorNote, Field, PageTitle, Spinner, inputClass, timeAgo } from "@/recruitment/shared";
import { formatDay } from "@/recruitment/internships";
import { PURPOSE_LABEL, REQUEST_STATUS_LABEL } from "@/recruitment/internship-requests";
import { periodText } from "@/recruitment/internship-request-ui";
import { ListingBody, MatchReasons, StudyLine, TierBadge } from "@/recruitment/internship-listing-ui";
import { SampleGaps, SampleListingCards, SampleSection, SampleTerms, useInternshipSamples } from "@/recruitment/internship-samples";
import { placeText, useExchangeActions, useExchangeDetail, useExchangeListings, useExchangeSummary, type AdminListing, type AdminListingView, type ExchangeSummary } from "@/recruitment/internship-listings";

const SAMPLE_NOTE = "Nội dung dưới đây do CareerConnect viết để minh họa, không tính vào các con số phía trên và không giới thiệu cho doanh nghiệp được. Gỡ ở trang Duyệt nội dung tuyển dụng.";
type Tab = "listings" | "gaps" | "terms";
const TERM_STATUS: Record<string, string> = { open: "Đang nhận đăng ký", closed: "Đã khóa đăng ký", grading: "Đang chấm điểm" };

/** Sàn thực tập (INT-25): đơn sinh viên, chỗ thiếu doanh nghiệp theo ngành và tiến độ từng đợt, từ dữ liệu thật. */
export default function InternshipExchange() {
  const [tab, setTab] = useState<Tab>("listings");
  const summary = useExchangeSummary();
  const samples = useInternshipSamples().data;
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-6xl">
        <PageTitle title="Sàn thực tập" subtitle="Theo dõi sinh viên đang tìm nơi, giới thiệu đơn tới doanh nghiệp phù hợp và phát hiện ngành thiếu chỗ." />
        {summary.isLoading ? <Spinner /> : summary.isError || !summary.data ? <ErrorNote error={summary.error} onRetry={() => summary.refetch()} /> : <Totals t={summary.data.totals} />}
        <div role="tablist" className="mb-4 mt-6 flex flex-wrap gap-1 border-b border-[#e6e8ed]">
          {([["listings", "Đơn sinh viên"], ["gaps", "Ngành thiếu chỗ"], ["terms", "Đợt của các trường"]] as [Tab, string][]).map(([k, label]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${tab === k ? "border-[#bd1e46] text-[#bd1e46]" : "border-transparent text-[#667085]"}`}>{label}</button>)}
        </div>
        {tab === "listings" ? <Listings /> : summary.data && (tab === "gaps" ? <Gaps rows={summary.data.majors} /> : <Terms rows={summary.data.terms} />)}
        {tab === "gaps" && !!samples?.gaps.length && !summary.data?.majors.length && <SampleSection title="Bảng này khi có đơn" note={SAMPLE_NOTE}><SampleGaps rows={samples.gaps} /></SampleSection>}
        {tab === "terms" && samples?.school && !summary.data?.terms.length && <SampleSection title="Bảng này khi có đợt" note={SAMPLE_NOTE}><SampleTerms school={samples.school} /></SampleSection>}
      </div>
    </SuperAdminLayout>
  );
}

function Totals({ t }: { t: ExchangeSummary["totals"] }) {
  const cells: [string, number, string][] = [
    ["Đơn đang mở", t.listings, `${t.unseen} đơn chưa doanh nghiệp nào xem`],
    ["Doanh nghiệp nhận thực tập", t.companies, `${t.postings} tin thực tập đang hiển thị`],
    ["Lời mời từ doanh nghiệp", t.invitations, `${t.invitations_accepted} được sinh viên đồng ý`],
    ["Đề nghị sinh viên gửi", t.requests, `${t.requests_waiting} chờ trả lời quá 3 ngày`],
    ["Đã có nơi được xác nhận", t.placed, "Trường và doanh nghiệp đều xác nhận"],
  ];
  return <dl className="grid grid-cols-2 gap-3 lg:grid-cols-5">{cells.map(([label, n, note]) => <div key={label} className="rounded-2xl border border-[#e6e8ed] bg-white p-4"><dt className="text-xs text-[#667085]">{label}</dt><dd className="mt-1 text-2xl font-extrabold text-[#141d2f]">{n.toLocaleString("vi-VN")}</dd><dd className="mt-1 text-xs text-[#667085]">{note}</dd></div>)}</dl>;
}

const VIEWS: [AdminListingView, string][] = [["open", "Đang mở"], ["unseen", "Chưa ai xem"], ["paused", "Tạm ẩn"], ["placed", "Đã có nơi"], ["hidden", "Bị ẩn do vi phạm"]];
function Listings() {
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState<{ q: string; status: AdminListingView; page: number }>({ q: "", status: "open", page: 1 });
  const [open, setOpen] = useState<AdminListing | null>(null);
  const list = useExchangeListings({ ...filter, q: filter.q || undefined });
  const samples = useInternshipSamples().data?.listings ?? [];
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">{VIEWS.map(([k, label]) => <button key={k} type="button" aria-pressed={filter.status === k} onClick={() => setFilter({ ...filter, status: k, page: 1 })} className={`rounded-full border px-3 py-1 text-sm font-semibold ${filter.status === k ? "border-[#bd1e46] bg-[#bd1e46] text-white" : "border-[#e6e8ed] bg-white text-[#475467]"}`}>{label}</button>)}</div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setFilter({ ...filter, q: draft.trim(), page: 1 }); }}><input aria-label="Tìm đơn" className={inputClass} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Tên, ngành, trường, kỹ năng" /><Button type="submit" variant="outline" aria-label="Tìm"><Search className="h-4 w-4" /></Button></form>
      </div>
      {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data?.items.length ? <Empty title="Không có đơn nào ở mục này" hint={filter.status === "open" ? "Đơn xuất hiện khi sinh viên đăng ở mục Đơn xin thực tập." : undefined} /> : <>
        <ul className="space-y-3">{list.data.items.map((l) => (
          <li key={l.publicId} className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#e6e8ed] bg-white p-4">
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-[#141d2f]">{l.fullName} <span className="font-normal text-[#667085]">muốn làm {l.position}</span></p>
              <StudyLine listing={l} />
              <p className="mt-1 text-xs text-[#667085]">{PURPOSE_LABEL[l.purpose]} · {periodText(l)} · {placeText(l)} · đăng {timeAgo(l.publishedAt).toLowerCase()}</p>
              <p className="mt-2 text-sm text-[#344054]">{l.views} doanh nghiệp xem · {l.invitations} lời mời · tự gửi {l.requests} đề nghị{l.introduced ? ` · đã giới thiệu ${l.introduced} nơi` : ""}</p>
              {l.moderationNote && <p className="mt-1 text-sm text-red-700">Lý do ẩn: {l.moderationNote}</p>}
            </div>
            <Button size="sm" variant={l.views ? "outline" : "default"} onClick={() => setOpen(l)}>{l.status === "open" ? "Xem và giới thiệu" : "Xem đơn"}</Button>
          </li>
        ))}</ul>
        {list.data.total > list.data.pageSize && <div className="mt-4 flex items-center justify-center gap-3 text-sm"><Button size="sm" variant="outline" disabled={filter.page === 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>Trang trước</Button><span>Trang {filter.page} / {Math.ceil(list.data.total / list.data.pageSize)}</span><Button size="sm" variant="outline" disabled={filter.page * list.data.pageSize >= list.data.total} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Trang sau</Button></div>}
      </>}
      {samples.length > 0 && filter.status === "open" && !filter.q && filter.page === 1 && <SampleSection title="Đơn minh họa" note={SAMPLE_NOTE}><SampleListingCards items={samples} footer={(l) => <p className="mt-2 text-sm text-[#344054]">{l.views} doanh nghiệp xem · {l.invitations} lời mời · tự gửi {l.requests} đề nghị</p>} /></SampleSection>}
      <Sheet open={!!open} onOpenChange={(v) => !v && setOpen(null)}><SheetContent className="w-full overflow-y-auto sm:max-w-2xl">{open && <Detail listing={open} onClose={() => setOpen(null)} />}</SheetContent></Sheet>
    </div>
  );
}

function Detail({ listing: l, onClose }: { listing: AdminListing; onClose: () => void }) {
  const query = useExchangeDetail(l.publicId);
  const actions = useExchangeActions();
  const { toast } = useToast();
  const [picked, setPicked] = useState<number[]>([]);
  const [hiding, setHiding] = useState(false);
  const [note, setNote] = useState("");
  const fail = (e: Error) => toast({ title: "Không thực hiện được", description: e.message, variant: "destructive" });
  return (
    <div>
      <SheetHeader><SheetTitle>{l.fullName}: {l.position}</SheetTitle><SheetDescription>{l.major}, {l.schoolName}</SheetDescription></SheetHeader>
      {query.isLoading ? <Spinner /> : query.isError || !query.data ? <div className="mt-4"><ErrorNote error={query.error} onRetry={() => query.refetch()} /></div> : <div className="mt-5 space-y-6">
        {l.status === "open" && <section>
          <h3 className="font-semibold text-[#141d2f]">Doanh nghiệp phù hợp</h3>
          <p className="mb-3 text-sm text-[#667085]">Chọn tối đa 5 nơi. Doanh nghiệp nhận thông báo kèm đường dẫn tới đơn; mỗi nơi chỉ được giới thiệu một lần cho một đơn.</p>
          {!query.data.companies.length ? <Empty title="Chưa có doanh nghiệp nào khai nhu cầu khớp" hint="Mời doanh nghiệp ngành này khai ngành nhận hoặc đăng tin thực tập, rồi quay lại." action={<Button asChild size="sm" variant="outline"><Link href="/super-admin/companies">Mở danh sách doanh nghiệp</Link></Button>} /> : <>
            <ul className="space-y-2">{query.data.companies.map((c) => {
              const state = c.requestStatus ? REQUEST_STATUS_LABEL[c.requestStatus] : c.introduced ? "Đã giới thiệu" : c.viewed ? "Đã xem đơn" : null;
              const locked = c.introduced || !!c.requestStatus || (picked.length >= 5 && !picked.includes(c.companyId));
              return <li key={c.companyId}><label className="flex items-start gap-3 rounded-xl border border-[#e6e8ed] p-3">
                <input type="checkbox" className="mt-1" disabled={locked} checked={picked.includes(c.companyId)} onChange={() => setPicked((x) => (x.includes(c.companyId) ? x.filter((y) => y !== c.companyId) : [...x, c.companyId]))} />
                <span className="min-w-0 flex-1"><span className="flex flex-wrap items-center gap-2"><span className="font-semibold text-[#141d2f]">{c.companyName}</span><TierBadge tier={c.match.tier} />{state && <span className="text-xs text-[#667085]">{state}</span>}</span><MatchReasons match={c.match} /></span>
              </label></li>;
            })}</ul>
            <Button className="mt-3" disabled={!picked.length || actions.introduce.isPending} onClick={() => actions.introduce.mutate({ publicId: l.publicId, companyIds: picked }, { onSuccess: (r) => { setPicked([]); toast({ title: `Đã giới thiệu tới ${r.introduced} doanh nghiệp` }); }, onError: fail })}><Send className="mr-1.5 h-4 w-4" />Giới thiệu {picked.length || ""} doanh nghiệp</Button>
          </>}
        </section>}
        <section className="border-t border-slate-100 pt-5"><h3 className="mb-3 font-semibold text-[#141d2f]">Nội dung đơn</h3><ListingBody listing={{ ...l, ...query.data.listing }} resume={query.data.listing.resume} /></section>
        <section className="border-t border-slate-100 pt-5">
          {l.status === "hidden" ? <Button variant="outline" disabled={actions.setHidden.isPending} onClick={() => actions.setHidden.mutate({ publicId: l.publicId, hidden: false }, { onSuccess: () => { toast({ title: "Đã trả đơn cho sinh viên", description: "Sinh viên kiểm tra rồi tự đăng lại." }); onClose(); }, onError: fail })}>Bỏ ẩn, trả về cho sinh viên</Button>
            : hiding ? <div className="space-y-3"><Field label="Lý do ẩn (sinh viên sẽ đọc được)" required><textarea rows={3} maxLength={500} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} placeholder="VD: Đơn chứa nội dung quảng cáo." /></Field><div className="flex gap-2"><Button variant="destructive" disabled={note.trim().length < 5 || actions.setHidden.isPending} onClick={() => actions.setHidden.mutate({ publicId: l.publicId, hidden: true, note: note.trim() }, { onSuccess: () => { toast({ title: "Đã ẩn đơn" }); onClose(); }, onError: fail })}>Ẩn đơn</Button><Button variant="ghost" onClick={() => setHiding(false)}>Hủy</Button></div></div>
            : <Button variant="ghost" className="text-red-700" onClick={() => setHiding(true)}><EyeOff className="mr-1.5 h-4 w-4" />Ẩn đơn vi phạm</Button>}
        </section>
      </div>}
    </div>
  );
}

const Table = ({ head, children }: { head: string[]; children: React.ReactNode }) => <div className="overflow-x-auto rounded-2xl border border-[#e6e8ed] bg-white"><table className="w-full min-w-[640px] text-left text-sm"><thead className="bg-[#f8f9fb] text-xs text-[#667085]"><tr>{head.map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead><tbody className="divide-y divide-[#eef0f3]">{children}</tbody></table></div>;

function Gaps({ rows }: { rows: ExchangeSummary["majors"] }) {
  if (!rows.length) return <Empty title="Chưa có đơn nào đang mở" />;
  return <>
    <p className="mb-3 text-sm text-[#667085]">Doanh nghiệp được tính khi khai nhận ngành đó, trong cài đặt nhận thực tập hoặc trong tin đang hiển thị.</p>
    <Table head={["Ngành", "Sinh viên đang tìm nơi", "Doanh nghiệp khai nhận", "Việc nên làm"]}>{rows.map((m) => <tr key={m.major}><td className="p-3 font-semibold text-[#141d2f]">{m.major}</td><td className="p-3">{m.students}</td><td className="p-3">{m.companies}</td><td className="p-3">{!m.companies ? <span className="font-semibold text-red-700">Cần mời doanh nghiệp nhận ngành này</span> : m.companies < m.students ? <span className="text-amber-700">Doanh nghiệp ít hơn sinh viên</span> : "Giới thiệu đơn chưa ai xem"}</td></tr>)}</Table>
  </>;
}

function Terms({ rows }: { rows: ExchangeSummary["terms"] }) {
  if (!rows.length) return <Empty title="Chưa có đợt thực tập nào đang diễn ra" hint="Nhà trường mở đợt trong cổng của trường." />;
  return <Table head={["Trường và đợt", "Thời gian", "Trạng thái", "Đã đăng ký", "Đã có nơi", "Còn thiếu"]}>{rows.map((t) => <tr key={t.publicId}><td className="p-3"><p className="font-semibold text-[#141d2f]">{t.schoolName}</p><p className="text-xs text-[#667085]">{t.name}</p></td><td className="p-3">{formatDay(t.startDate)} – {formatDay(t.endDate)}</td><td className="p-3">{TERM_STATUS[t.status] ?? t.status}</td><td className="p-3">{t.registered}</td><td className="p-3">{t.placed}</td><td className="p-3 font-semibold">{Math.max(0, t.registered - t.placed)}</td></tr>)}</Table>;
}
