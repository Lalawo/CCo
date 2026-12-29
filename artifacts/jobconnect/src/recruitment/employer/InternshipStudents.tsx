import { useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { Bookmark, Search, Send } from "lucide-react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { useMeta } from "../api";
import { Empty, ErrorNote, Field, PageTitle, Spinner, initials, inputClass, timeAgo } from "../shared";
import { PURPOSE_LABEL, REQUEST_STATUS_LABEL, isLive } from "../internship-requests";
import { periodText, scheduleText } from "../internship-request-ui";
import { ListingBody, MatchReasons, Skills, StudyLine, TierBadge } from "../internship-listing-ui";
import { placeText, useListing, useListingActions, useListings, type ListingCard, type ListingDetail, type ListingView } from "../internship-listings";
import { SampleListingCards, SampleSection } from "../internship-samples";
import { canRecruit, useCompany } from "./company";

const BASE = "/employer/internship-students";

/** Tìm sinh viên thực tập (INT-20, INT-21): đơn kèm CV do sinh viên đăng, xếp theo nhu cầu của công ty. */
export default function EmployerInternshipStudents() {
  return <EmployerAdminLayout><Content /></EmployerAdminLayout>;
}

function Content() {
  const company = useCompany();
  const [, navigate] = useLocation();
  const openId = new URLSearchParams(useSearch()).get("don");
  const [view, setView] = useState<ListingView | null>(null);
  const [draft, setDraft] = useState("");
  const [filter, setFilter] = useState({ q: "", provinceId: 0, purpose: "", page: 1 });
  const meta = useMeta();
  const verified = company.status === "active";
  const params = { q: filter.q || undefined, provinceId: filter.provinceId || undefined, purpose: filter.purpose || undefined, page: filter.page };
  const list = useListings(company.companyId, { ...params, view: view ?? "match" }, verified);
  if (!verified) return <div className="mx-auto max-w-5xl"><PageTitle title="Tìm sinh viên thực tập" /><Empty title="Công ty cần được xác minh trước" hint="Đơn và CV của sinh viên chỉ mở cho doanh nghiệp đã xác minh. Bổ sung mã số thuế và hồ sơ công ty để được duyệt." action={<Button asChild size="sm"><Link href="/employer/settings">Bổ sung hồ sơ</Link></Button>} /></div>;
  const current = view ?? "match";
  const noNeeds = list.data && !list.data.needs.majors.length && !list.data.needs.postings;
  const views: [ListingView, string][] = [["match", `Phù hợp nhu cầu${list.data ? ` (${list.data.counts.match})` : ""}`], ["all", `Tất cả đơn${list.data ? ` (${list.data.counts.all})` : ""}`], ["saved", "Đã lưu"]];
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Tìm sinh viên thực tập" subtitle="Đơn kèm CV do sinh viên tự đăng. Đọc, lưu lại và mời các bạn phù hợp; bạn nhắn tin được ngay khi sinh viên đồng ý."
        actions={<Button asChild size="sm" variant="outline"><Link href="/employer/interns">Lời mời đã gửi</Link></Button>} />
      {noNeeds && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Công ty chưa khai nhu cầu nên chưa xếp được đơn phù hợp. <Link href="/employer/interns" className="font-semibold underline">Ghi ngành công ty nhận</Link> hoặc <Link href="/employer/jobs/create" className="font-semibold underline">đăng tin thực tập</Link>.</p>}
      <form className="mb-4 grid gap-3 rounded-2xl border border-[#e6e8ed] bg-white p-4 sm:grid-cols-2 lg:grid-cols-[1fr_170px_200px_auto]" onSubmit={(e) => { e.preventDefault(); setFilter({ ...filter, q: draft.trim(), page: 1 }); }}>
        <input aria-label="Ngành, kỹ năng hoặc trường" className={inputClass} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ngành, kỹ năng, mảng việc hoặc trường" />
        <select aria-label="Tỉnh thành" className={inputClass} value={filter.provinceId} onChange={(e) => setFilter({ ...filter, provinceId: Number(e.target.value), page: 1 })}><option value={0}>Mọi tỉnh thành</option>{(meta.data?.provinces ?? []).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select aria-label="Mục đích" className={inputClass} value={filter.purpose} onChange={(e) => setFilter({ ...filter, purpose: e.target.value, page: 1 })}><option value="">Mọi loại thực tập</option>{Object.entries(PURPOSE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
        <Button type="submit"><Search className="mr-1.5 h-4 w-4" />Tìm</Button>
      </form>
      <div className="mb-4 flex flex-wrap gap-2">{views.map(([k, label]) => <button key={k} type="button" aria-pressed={current === k} onClick={() => { setView(k); setFilter({ ...filter, page: 1 }); }} className={`rounded-full border px-3 py-1 text-sm font-semibold ${current === k ? "border-[#bd1e46] bg-[#bd1e46] text-white" : "border-[#e6e8ed] bg-white text-[#475467]"}`}>{label}</button>)}</div>
      {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data?.items.length ? (
        <Empty title={current === "saved" ? "Bạn chưa lưu đơn nào" : current === "match" ? "Chưa có đơn khớp nhu cầu của công ty" : "Chưa có đơn nào khớp bộ lọc"}
          hint={current === "match" ? "Công ty nhận thông báo khi có sinh viên phù hợp đăng đơn, tối đa một lần mỗi ngày." : undefined}
          action={current === "match" && list.data && list.data.counts.all > 0 ? <Button size="sm" variant="outline" onClick={() => setView("all")}>Xem tất cả {list.data.counts.all} đơn</Button> : undefined} />
      ) : <>
        <ul className="grid gap-3 lg:grid-cols-2">{list.data.items.map((l) => <Card key={l.publicId} listing={l} companyId={company.companyId} onOpen={() => navigate(`${BASE}?don=${l.publicId}`)} />)}</ul>
        {list.data.total > list.data.pageSize && <div className="mt-4 flex items-center justify-center gap-3 text-sm"><Button size="sm" variant="outline" disabled={filter.page === 1} onClick={() => setFilter({ ...filter, page: filter.page - 1 })}>Trang trước</Button><span>Trang {filter.page} / {Math.ceil(list.data.total / list.data.pageSize)}</span><Button size="sm" variant="outline" disabled={filter.page * list.data.pageSize >= list.data.total} onClick={() => setFilter({ ...filter, page: filter.page + 1 })}>Trang sau</Button></div>}
      </>}
      {!!list.data?.samples.length && <SampleSection title="Đơn minh họa" note="Các đơn này do CareerConnect viết để minh họa, đơn gần nhu cầu công ty bạn đã khai lên trước. Không phải sinh viên thật, không mời được và không tính vào số đơn phía trên."><SampleListingCards key={current} items={list.data.samples} /></SampleSection>}
      <Sheet open={!!openId} onOpenChange={(open) => !open && navigate(BASE, { replace: true })}>
        <SheetContent className="w-full overflow-y-auto sm:max-w-2xl">{openId && <Detail key={openId} publicId={openId} />}</SheetContent>
      </Sheet>
    </div>
  );
}

function SaveButton({ listing: l, companyId }: { listing: ListingCard; companyId: number }) {
  const { save } = useListingActions(companyId);
  const { toast } = useToast();
  return <button type="button" aria-pressed={l.saved} aria-label={l.saved ? "Bỏ lưu đơn" : "Lưu đơn"} disabled={save.isPending} onClick={() => save.mutate({ publicId: l.publicId, saved: !l.saved }, { onError: (e) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }) })} className={`rounded-lg p-1.5 ${l.saved ? "text-[#bd1e46]" : "text-slate-400 hover:text-slate-700"}`}><Bookmark className="h-4 w-4" fill={l.saved ? "currentColor" : "none"} /></button>;
}

function Card({ listing: l, companyId, onOpen }: { listing: ListingCard; companyId: number; onOpen: () => void }) {
  return (
    <li className="flex flex-col rounded-2xl border border-[#e6e8ed] bg-white p-4 hover:border-[#bd1e46]">
      <div className="flex items-start gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#fdecef] text-sm font-bold text-[#bd1e46]">{initials(l.fullName)}</span>
        <div className="min-w-0 flex-1">
          <button type="button" onClick={onOpen} className="text-left font-semibold text-[#141d2f] hover:text-[#bd1e46]">{l.position}</button>
          <p className="text-sm text-[#344054]">{l.fullName}</p>
          <StudyLine listing={l} />
        </div>
        <SaveButton listing={l} companyId={companyId} />
      </div>
      <p className="mt-3 line-clamp-2 text-sm text-[#475467]">{l.wishes}</p>
      <div className="mt-2"><Skills items={l.skills} max={5} /></div>
      <p className="mt-2 text-xs text-[#667085]">{PURPOSE_LABEL[l.purpose]} · {periodText(l)} · {scheduleText(l)} · {placeText(l)}</p>
      {l.match.reasons.length > 0 && <div className="mt-3 rounded-xl bg-[#f8f9fb] p-3"><MatchReasons match={l.match} /></div>}
      <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-4">
        <span className="flex flex-wrap items-center gap-2 text-xs text-[#667085]"><TierBadge tier={l.match.tier} />{l.introduced ? "CareerConnect giới thiệu" : l.viewed ? "Đã xem" : timeAgo(l.publishedAt)}</span>
        {l.request && isLive(l.request.status) || l.request?.status === "invited" ? <Button asChild size="sm" variant="outline"><Link href={`/employer/interns?de-nghi=${l.request!.publicId}`}>{l.request!.status === "invited" ? "Đã mời" : REQUEST_STATUS_LABEL[l.request!.status]}</Link></Button> : <Button size="sm" onClick={onOpen}>Xem đơn và CV</Button>}
      </div>
    </li>
  );
}

function Detail({ publicId }: { publicId: string }) {
  const company = useCompany();
  const query = useListing(company.companyId, publicId);
  const [inviting, setInviting] = useState(false);
  if (query.isLoading) return <Spinner />;
  if (query.isError || !query.data) return <><SheetHeader><SheetTitle>Đơn xin thực tập</SheetTitle><SheetDescription>Không mở được đơn này.</SheetDescription></SheetHeader><div className="mt-4"><ErrorNote error={query.error} /></div></>;
  const l = query.data;
  const active = l.request && (l.request.status === "invited" || isLive(l.request.status)) ? l.request : null;
  return (
    <div>
      <SheetHeader><SheetTitle>{l.position}</SheetTitle><SheetDescription>{l.fullName}</SheetDescription></SheetHeader>
      <div className="mt-2 flex flex-wrap items-center gap-3"><StudyLine listing={l} /><TierBadge tier={l.match.tier} /></div>
      {l.match.reasons.length > 0 && <div className="mt-4 rounded-xl bg-[#f8f9fb] p-3"><MatchReasons match={l.match} /></div>}
      <div className="my-5"><ListingBody listing={l} resume={l.resume} gpa={l.gpa} /></div>
      <div className="border-t border-slate-100 pt-4">
        {active ? <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-sm text-[#475467]">{active.status === "invited" ? "Đã mời, đang chờ sinh viên trả lời." : "Công ty và sinh viên đang trao đổi."}</p><Button asChild size="sm"><Link href={`/employer/interns?de-nghi=${active.publicId}`}>Mở trao đổi</Link></Button></div>
          : !canRecruit(company.role) ? <p className="text-sm text-[#667085]">Cần quyền Chuyên viên tuyển dụng trở lên để gửi lời mời.</p>
          : inviting ? <InviteForm listing={l} onCancel={() => setInviting(false)} />
          : <div className="flex flex-wrap items-center justify-between gap-3"><p className="max-w-sm text-xs text-[#667085]">Email và số điện thoại mở khi sinh viên đồng ý trao đổi. Chỉ dùng thông tin trong đơn để xét nhận thực tập.</p><div className="flex gap-2"><SaveButton listing={l} companyId={company.companyId} /><Button onClick={() => setInviting(true)}><Send className="mr-1.5 h-4 w-4" />Mời thực tập</Button></div></div>}
      </div>
    </div>
  );
}

function InviteForm({ listing: l, onCancel }: { listing: ListingDetail; onCancel: () => void }) {
  const company = useCompany();
  const { invite } = useListingActions(company.companyId);
  const { toast } = useToast();
  const [f, setF] = useState({ position: l.match.postingTitle ?? `Thực tập sinh ${l.position}`.slice(0, 160), stipendVnd: null as number | null, workAddress: "", message: "" });
  const ready = f.position.trim().length >= 2 && f.message.trim().length >= 30;
  const given = l.fullName.trim().split(/\s+/).at(-1);
  const template = `Chào ${given}, ${company.name} đã đọc đơn của em. Công ty đang cần thực tập sinh cho việc: [việc cụ thể em sẽ làm]. Người hướng dẫn em là [tên, chức vụ]. Nếu em quan tâm, mình hẹn trao đổi 20 phút trong tuần này nhé.`;
  const blank = /\[[^\]]+\]/.test(f.message);
  return (
    <form className="space-y-4" onSubmit={(e) => {
      e.preventDefault();
      invite.mutate({ publicId: l.publicId, body: { position: f.position.trim(), stipendVnd: f.stipendVnd, workAddress: f.workAddress.trim() || null, message: f.message.trim() } }, {
        onSuccess: () => { toast({ title: `Đã mời ${l.fullName}`, description: "Bạn nhận thông báo khi sinh viên trả lời." }); onCancel(); },
        onError: (x) => toast({ title: "Chưa gửi được", description: x.message, variant: "destructive" }),
      });
    }}>
      <h3 className="font-semibold text-[#141d2f]">Mời {l.fullName} thực tập</h3>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Vị trí" required><input className={inputClass} maxLength={160} value={f.position} onChange={(e) => setF({ ...f, position: e.target.value })} /></Field>
        <Field label="Phụ cấp mỗi tháng (VNĐ)" hint="Để trống thì sinh viên thấy là chưa nêu."><input inputMode="numeric" className={inputClass} value={f.stipendVnd ?? ""} onChange={(e) => setF({ ...f, stipendVnd: Number(e.target.value.replace(/\D/g, "")) || null })} /></Field>
        <div className="sm:col-span-2"><Field label="Địa điểm"><input className={inputClass} maxLength={300} value={f.workAddress} onChange={(e) => setF({ ...f, workAddress: e.target.value })} /></Field></div>
        <div className="sm:col-span-2">
          <Field label="Lời mời" required hint={blank ? "Còn chỗ trong ngoặc vuông chưa điền." : "Nêu việc sẽ giao và ai hướng dẫn. Tối thiểu 30 ký tự."}><textarea rows={5} maxLength={2000} className={inputClass} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} /></Field>
          {!f.message && <button type="button" onClick={() => setF({ ...f, message: template })} className="mt-1 text-sm font-semibold text-[#bd1e46] hover:underline">Dùng lời mời mẫu</button>}
        </div>
      </div>
      <div className="flex justify-end gap-2"><Button type="button" variant="ghost" onClick={onCancel}>Hủy</Button><Button type="submit" disabled={!ready || blank || invite.isPending}><Send className="mr-1.5 h-4 w-4" />Gửi lời mời</Button></div>
    </form>
  );
}
