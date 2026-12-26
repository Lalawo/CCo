import { useDeferredValue, useState, type ReactNode } from "react";
import { Link, useSearch } from "wouter";
import { BadgeCheck, CalendarDays, Check, ExternalLink, Eye, FileText, MapPin, Search, Users, X } from "lucide-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  EVENT_STATUS_LABEL, EVENT_STATUS_STYLE, EVENT_TYPE_LABEL, eventPlace, eventTime, isPast, useAdminAction, useAdminContent, useAdminEvents, useAdminPostings, useOrganizationActivity,
  type AdminAction, type EventStatus, type OwnerType,
} from "../events";
import type { PostingStatus } from "../api";
import { Empty, ErrorNote, Logo, POSTING_STATUS_LABEL, POSTING_STATUS_STYLE, PageTitle, Spinner, formatDate, formatSalary, inputClass, postingHref, timeAgo } from "../shared";

const OWNER_LABEL: Record<OwnerType, string> = { company: "Doanh nghiệp", school: "Trường học" };
const REASONS = {
  postings: ["Có dấu hiệu thu phí hoặc đặt cọc ứng viên", "Thông tin không đúng sự thật", "Nội dung trùng lặp với tin khác", "Mô tả công việc chưa rõ ràng"],
  events: ["Thông tin không đúng sự thật", "Thiếu thời gian hoặc địa điểm rõ ràng", "Nội dung trùng lặp với sự kiện khác", "Nội dung không liên quan học tập, nghề nghiệp"],
};
const nf = new Intl.NumberFormat("vi-VN");
const ownerHref = (row: { companyId: number | null; schoolId: number | null }) => (row.companyId ? `/doanh-nghiep/${row.companyId}` : `/truong-hoc/${row.schoolId}`);

function Tabs<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: [T, string][]; onChange: (value: T) => void }) {
  return (
    <div className="inline-flex max-w-full overflow-x-auto rounded-xl bg-slate-100 p-1" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}
          className={`shrink-0 rounded-lg px-3.5 py-1.5 text-sm font-semibold ${value === key ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"}`}>{text}</button>
      ))}
    </div>
  );
}

function StatusFilter<T extends string>({ value, labels, counts, all, onChange }: { value: string; labels: Record<T, string>; counts: Record<string, number>; all: number; onChange: (value: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2" role="group" aria-label="Lọc theo trạng thái">
      {([["", "Tất cả", all], ...(Object.keys(labels) as T[]).map((key) => [key, labels[key], counts[key] ?? 0])] as [string, string, number][]).map(([key, text, n]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}
          className={`rounded-full border px-3 py-1.5 text-sm font-medium ${value === key ? "border-slate-900 bg-slate-900 text-white" : key === "pending_review" && n > 0 ? "border-amber-300 bg-amber-50 text-amber-800" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`}>
          {text} <span className="ml-0.5 tabular-nums opacity-70">{nf.format(n)}</span>
        </button>
      ))}
    </div>
  );
}

function SearchBox({ value, onChange, placeholder }: { value: string; onChange: (value: string) => void; placeholder: string }) {
  return (
    <label className="relative block w-full max-w-sm">
      <span className="sr-only">{placeholder}</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input type="search" className={`${inputClass} pl-9`} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </label>
  );
}

function Pager({ page, total, pageSize, onChange }: { page: number; total: number; pageSize: number; onChange: (page: number) => void }) {
  const pages = Math.ceil(total / pageSize);
  if (pages <= 1) return null;
  return (
    <div className="mt-4 flex items-center justify-center gap-3 text-sm">
      <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => onChange(page - 1)}>Trước</Button><span>Trang {page} / {nf.format(pages)}</span>
      <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => onChange(page + 1)}>Sau</Button>
    </div>
  );
}

/** Filters shared by the posting and event lists. `?owner=company&ownerId=12` opens the list of one organisation. */
function useListState() {
  const initial = new URLSearchParams(useSearch());
  const [state, setState] = useState(() => ({
    owner: (["company", "school"].includes(initial.get("owner") ?? "") ? initial.get("owner") : "") as OwnerType | "", ownerId: Number(initial.get("ownerId")) || undefined,
    status: initial.get("status") ?? "", q: "", kind: "", when: "", page: 1,
  }));
  const set = (patch: Partial<typeof state>) => setState((s) => ({ ...s, page: 1, ...patch }));
  const q = useDeferredValue(state.q.trim());
  return { state, set, filters: { owner: state.owner || undefined, ownerId: state.ownerId, status: state.status || undefined, q: q || undefined, page: state.page } };
}
type ListState = ReturnType<typeof useListState>;

function OwnerPicker({ state, set, name }: Pick<ListState, "state" | "set"> & { name?: string }) {
  if (state.ownerId) {
    return (
      <span className="inline-flex max-w-full items-center gap-2 rounded-xl bg-slate-100 px-3 py-2 text-sm font-semibold text-slate-800">
        <span className="truncate">Chỉ xem: {name ?? OWNER_LABEL[state.owner as OwnerType]}</span>
        <button type="button" aria-label="Xem tất cả đơn vị" onClick={() => set({ owner: "", ownerId: undefined })}><X className="h-4 w-4" /></button>
      </span>
    );
  }
  return <Tabs label="Đơn vị đăng" value={state.owner} onChange={(owner) => set({ owner })} options={[["", "Tất cả"], ["company", OWNER_LABEL.company], ["school", OWNER_LABEL.school]]} />;
}

/** One posting or event: summary, content on demand, and the decisions an admin can take in its current state. */
function Item({ what, id, title, href, tags, status, owner, meta, stats, note, ended }: {
  what: "postings" | "events"; id: string; title: string; href?: string; tags: string[]; status: string; meta: ReactNode; stats: ReactNode; note: string | null; ended?: boolean;
  owner: { name: string; logo: string | null; companyId: number | null; schoolId: number | null; verified?: boolean };
}) {
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState<Exclude<AdminAction, "approve"> | null>(null);
  const [reason, setReason] = useState("");
  const action = useAdminAction(what);
  const { toast } = useToast();
  const noun = what === "postings" ? "tin" : "sự kiện";
  const live = status === "published" || status === "paused";
  const run = (act: AdminAction) => action.mutate({ publicId: id, action: act, note: act === "approve" ? undefined : reason.trim() }, {
    onSuccess: () => { setAsking(null); setReason(""); toast({ title: act === "approve" ? `Đã duyệt, ${noun} đang hiển thị` : act === "delete" ? `Đã xóa ${noun} và báo cho người đăng` : `Đã ${live ? "gỡ" : "từ chối"} ${noun} và báo cho người đăng` }); },
    onError: (e) => toast({ title: "Chưa thực hiện được", description: e.message, variant: "destructive" }),
  });
  const labels: Record<string, string> = what === "postings" ? POSTING_STATUS_LABEL : EVENT_STATUS_LABEL;
  const styles: Record<string, string> = what === "postings" ? POSTING_STATUS_STYLE : EVENT_STATUS_STYLE;
  return (
    <li className="rounded-2xl border border-slate-200 bg-white p-4" data-testid={`admin-${what}-item`}>
      <div className="flex gap-3">
        <Logo src={owner.logo} name={owner.name} school={!owner.companyId} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-bold text-slate-900">{title}</h2>
            <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${styles[status]}`}>{labels[status]}</span>
            {ended && status === "published" && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Đã diễn ra</span>}
            {tags.map((tag) => <span key={tag} className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-medium text-slate-600">{tag}</span>)}
          </div>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-sm text-slate-600">
            {owner.companyId ? "Doanh nghiệp" : "Trường"}: <Link href={ownerHref(owner)} className="font-semibold text-slate-800 hover:underline">{owner.name}</Link>
            {owner.verified && <BadgeCheck className="h-4 w-4 text-emerald-600" aria-label="Đã xác minh" />}
          </p>
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">{meta}</div>
          {note && <p className="mt-1 text-xs text-red-700">Lý do lần gỡ hoặc từ chối gần nhất: {note}</p>}
        </div>
        <div className="hidden shrink-0 flex-col items-end gap-1 text-sm text-slate-600 sm:flex">{stats}</div>
      </div>
      <div className="mt-2 flex gap-4 text-sm text-slate-600 sm:hidden">{stats}</div>
      <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-3">
        <Button size="sm" variant="ghost" aria-expanded={open} onClick={() => setOpen(!open)}>{open ? "Thu gọn" : "Xem nội dung"}</Button>
        {href && <Button asChild size="sm" variant="ghost"><a href={href} target="_blank" rel="noopener noreferrer"><ExternalLink className="mr-1 h-3.5 w-3.5" />Trang công khai</a></Button>}
        {(status === "pending_review" || status === "rejected") && <Button size="sm" disabled={action.isPending} onClick={() => run("approve")}><Check className="mr-1 h-4 w-4" />{status === "rejected" ? "Cho hiển thị lại" : "Duyệt"}</Button>}
        {(live || status === "pending_review") && <Button size="sm" variant="outline" className="text-red-600" onClick={() => setAsking("reject")}>{live ? "Gỡ xuống" : "Từ chối"}</Button>}
        <Button size="sm" variant="ghost" className="text-red-600" onClick={() => setAsking("delete")}>Xóa</Button>
      </div>
      {open && <Content what={what} id={id} />}
      {asking && (
        <div className="mt-3 rounded-xl bg-slate-50 p-3">
          <p className="mb-1.5 text-sm font-semibold text-slate-900">{asking === "delete" ? `Lý do xóa ${noun}` : live ? `Lý do gỡ ${noun}` : "Lý do từ chối"} (người đăng sẽ đọc được)</p>
          <p className="mb-2 text-xs text-slate-600">{asking === "delete" ? `Xóa rồi thì không khôi phục được từ trang này.` : `Người đăng có thể sửa rồi gửi lại, và ${noun} phải được duyệt lại mới hiển thị.`}</p>
          <div className="mb-2 flex flex-wrap gap-1.5">{REASONS[what].map((text) => <button key={text} type="button" onClick={() => setReason(text)} className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-100">{text}</button>)}</div>
          <textarea rows={2} maxLength={1000} className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} aria-label="Lý do" />
          <div className="mt-2 flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setAsking(null)}>Hủy</Button>
            <Button size="sm" variant="destructive" disabled={reason.trim().length < 5 || action.isPending} onClick={() => run(asking)}>{asking === "delete" ? "Xác nhận xóa" : live ? "Xác nhận gỡ" : "Xác nhận từ chối"}</Button>
          </div>
        </div>
      )}
    </li>
  );
}

const CONTENT_LABEL: Record<string, string> = { description: "Mô tả", requirements: "Yêu cầu", benefits: "Quyền lợi", address: "Địa chỉ", onlineUrl: "Đường dẫn tham dự", sourceUrl: "Nguồn thu thập" };
function Content({ what, id }: { what: "postings" | "events"; id: string }) {
  const content = useAdminContent(what, id);
  if (content.isLoading) return <Spinner />;
  if (content.isError) return <div className="mt-3"><ErrorNote error={content.error} onRetry={() => content.refetch()} /></div>;
  return (
    <div className="mt-3 max-h-96 space-y-2 overflow-y-auto border-t border-slate-100 pt-3 text-sm text-slate-700">
      {Object.entries(CONTENT_LABEL).map(([key, label]) => content.data?.[key] ? <div key={key}><p className="font-semibold text-slate-900">{label}</p><p className="whitespace-pre-line break-words">{content.data[key]}</p></div> : null)}
    </div>
  );
}

/** Every posting of every company and school, in every state. */
export function AdminPostings() {
  const list = useListState();
  const { state, set } = list;
  const postings = useAdminPostings({ ...list.filters, kind: state.kind || undefined });
  const data = postings.data;
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-6xl">
        <PageTitle title="Quản lý tin đăng" subtitle="Mọi tin tuyển dụng và thực tập của doanh nghiệp, trường học, ở mọi trạng thái." actions={<Button asChild variant="outline" size="sm"><Link href="/super-admin/activity">Xem theo đơn vị</Link></Button>} />
        <div className="mb-4 space-y-3">
          <div className="flex flex-wrap gap-3">
            <OwnerPicker state={state} set={set} name={data?.items[0]?.ownerName} />
            <Tabs label="Loại tin" value={state.kind} onChange={(kind) => set({ kind })} options={[["", "Mọi loại tin"], ["job", "Việc làm"], ["internship", "Thực tập"]]} />
            <SearchBox value={state.q} onChange={(q) => set({ q })} placeholder="Tìm tiêu đề, tên đơn vị" />
          </div>
          <StatusFilter<PostingStatus> value={state.status} labels={POSTING_STATUS_LABEL} counts={data?.statusCounts ?? {}} all={data?.all ?? 0} onChange={(status) => set({ status })} />
        </div>
        {postings.isLoading ? <Spinner /> : postings.isError ? <ErrorNote error={postings.error} onRetry={() => postings.refetch()} /> : !data?.items.length ? <Empty title="Không có tin nào khớp bộ lọc" /> : (
          <ul className="space-y-3">
            {data.items.map((p) => (
              <Item key={p.publicId} what="postings" id={p.publicId} title={p.title} status={p.status} note={p.moderationNote} href={p.status === "published" ? postingHref(p) : undefined}
                tags={[p.kind === "internship" ? "Thực tập" : "Việc làm", ...(p.isSample ? ["Tin mẫu"] : []), ...(p.source === "crawler" ? ["Thu thập tự động"] : [])]}
                owner={{ name: p.ownerName, logo: p.ownerLogo, companyId: p.companyId, schoolId: p.schoolId, verified: p.ownerVerified }}
                meta={<><span>{formatSalary(p)}</span>{p.provinceName && <span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{p.provinceName}</span>}<span>Tạo {formatDate(p.createdAt)}</span>{p.publishedAt && <span>Đăng {formatDate(p.publishedAt)}</span>}{p.expiresAt && <span>Hạn nộp {formatDate(p.expiresAt)}</span>}</>}
                stats={<><span className="inline-flex items-center gap-1"><FileText className="h-4 w-4" />{nf.format(p.applyCount)} hồ sơ</span><span className="inline-flex items-center gap-1"><Eye className="h-4 w-4" />{nf.format(p.viewCount)} lượt xem</span></>} />
            ))}
          </ul>
        )}
        {data && <Pager page={state.page} total={data.total} pageSize={data.pageSize} onChange={(page) => set({ page })} />}
      </div>
    </SuperAdminLayout>
  );
}

/** Every event of every company and school. */
export function AdminEvents() {
  const list = useListState();
  const { state, set } = list;
  const events = useAdminEvents({ ...list.filters, type: state.kind || undefined, when: state.when || undefined });
  const data = events.data;
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-6xl">
        <PageTitle title="Quản lý sự kiện" subtitle="Sự kiện do doanh nghiệp và trường học tổ chức trên hệ thống." actions={<Button asChild variant="outline" size="sm"><a href="/su-kien" target="_blank" rel="noopener noreferrer">Trang Sự kiện công khai</a></Button>} />
        <div className="mb-4 space-y-3">
          <div className="flex flex-wrap gap-3">
            <OwnerPicker state={state} set={set} name={data?.items[0]?.ownerName} />
            <Tabs label="Thời gian" value={state.when} onChange={(when) => set({ when })} options={[["", "Mọi thời gian"], ["upcoming", "Sắp và đang diễn ra"], ["past", "Đã qua"]]} />
            <select className={`${inputClass} !w-auto`} value={state.kind} onChange={(e) => set({ kind: e.target.value })} aria-label="Loại sự kiện"><option value="">Mọi loại sự kiện</option>{Object.entries(EVENT_TYPE_LABEL).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select>
            <SearchBox value={state.q} onChange={(q) => set({ q })} placeholder="Tìm tên sự kiện, tên đơn vị" />
          </div>
          <StatusFilter<EventStatus> value={state.status} labels={EVENT_STATUS_LABEL} counts={data?.statusCounts ?? {}} all={data?.all ?? 0} onChange={(status) => set({ status })} />
        </div>
        {events.isLoading ? <Spinner /> : events.isError ? <ErrorNote error={events.error} onRetry={() => events.refetch()} /> : !data?.items.length
          ? <Empty title="Chưa có sự kiện nào khớp bộ lọc" hint="Doanh nghiệp và trường tạo sự kiện ở mục Sự kiện trong không gian của họ. Sự kiện của đơn vị chưa xác minh sẽ vào hàng chờ duyệt tại đây." /> : (
          <ul className="space-y-3">
            {data.items.map((ev) => (
              <Item key={ev.publicId} what="events" id={ev.publicId} title={ev.title} status={ev.status} note={ev.moderationNote} ended={isPast(ev)} href={["published", "cancelled"].includes(ev.status) ? `/su-kien/${ev.slug}` : undefined}
                tags={[EVENT_TYPE_LABEL[ev.eventType]]} owner={{ name: ev.ownerName, logo: ev.ownerLogo, companyId: ev.companyId, schoolId: ev.schoolId }}
                meta={<><span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{eventTime(ev)}</span><span className="inline-flex items-center gap-1"><MapPin className="h-3.5 w-3.5" />{eventPlace(ev)}</span></>}
                stats={<span className="inline-flex items-center gap-1"><Users className="h-4 w-4" />{nf.format(ev.registrations)}{ev.capacity ? ` / ${nf.format(ev.capacity)}` : ""} đăng ký</span>} />
            ))}
          </ul>
        )}
        {data && <Pager page={state.page} total={data.total} pageSize={data.pageSize} onChange={(page) => set({ page })} />}
      </div>
    </SuperAdminLayout>
  );
}

/** Who is active on the platform: postings and events for each company or school. */
export function AdminOrganizationActivity() {
  const [type, setType] = useState<OwnerType>("company");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const list = useOrganizationActivity({ type, q: useDeferredValue(q.trim()) || undefined, page });
  const data = list.data;
  const count = (id: number, n: number, pending: number, to: "content" | "events") => n === 0 ? <span className="text-slate-400">0</span> : (
    <Link href={`/super-admin/${to}?owner=${type}&ownerId=${id}`} className="font-semibold text-blue-700 hover:underline">{nf.format(n)}{pending > 0 && <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 text-xs text-amber-800">{pending} chờ duyệt</span>}</Link>
  );
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-6xl">
        <PageTitle title="Hoạt động theo đơn vị" subtitle="Mỗi doanh nghiệp, trường học đã đăng bao nhiêu tin và sự kiện. Đơn vị hoạt động gần nhất đứng trước." />
        <div className="mb-4 flex flex-wrap gap-3">
          <Tabs label="Loại đơn vị" value={type} onChange={(v) => { setType(v); setPage(1); }} options={[["company", OWNER_LABEL.company], ["school", OWNER_LABEL.school]]} />
          <SearchBox value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder={type === "company" ? "Tìm tên doanh nghiệp" : "Tìm tên trường"} />
        </div>
        {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !data?.items.length
          ? <Empty title={type === "company" ? "Chưa có doanh nghiệp nào đăng tin hoặc sự kiện" : "Chưa có trường nào đăng tin hoặc sự kiện"} hint={q ? "Thử tên khác." : undefined} /> : (
          <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
            <table className="w-full min-w-[820px] text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-left text-xs text-slate-600"><tr>{[OWNER_LABEL[type], "Tổng số tin", "Đang hiển thị", "Hồ sơ nhận được", "Tổng sự kiện", "Sự kiện sắp tới", "Hoạt động gần nhất"].map((h) => <th key={h} className="px-4 py-2.5 font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-100">
                {data.items.map((o) => (
                  <tr key={o.id}>
                    <td className="px-4 py-3"><div className="flex items-center gap-3"><Logo src={o.logo} name={o.name} school={type === "school"} /><div className="min-w-0"><Link href={ownerHref({ companyId: type === "company" ? o.id : null, schoolId: o.id })} className="font-semibold text-slate-900 hover:underline">{o.name}</Link><p className="text-xs text-slate-500">{[o.province, o.verified ? "Đã xác minh" : "Chưa xác minh", o.isSample ? "Đơn vị mẫu" : ""].filter(Boolean).join(" · ")}</p></div></div></td>
                    <td className="px-4 py-3">{count(o.id, o.postings, o.pendingPostings, "content")}</td>
                    <td className="px-4 py-3 tabular-nums">{nf.format(o.live)}</td>
                    <td className="px-4 py-3 tabular-nums">{nf.format(o.applications)}</td>
                    <td className="px-4 py-3">{count(o.id, o.events, o.pendingEvents, "events")}</td>
                    <td className="px-4 py-3 tabular-nums">{nf.format(o.upcoming)}</td>
                    <td className="px-4 py-3 text-slate-600">{timeAgo(o.lastActivityAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && <Pager page={page} total={data.total} pageSize={data.pageSize} onChange={setPage} />}
      </div>
    </SuperAdminLayout>
  );
}
