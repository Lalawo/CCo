import { useState } from "react";
import { Link, useSearch } from "wouter";
import { CalendarDays, MapPin, Search, Users } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { DetailSection } from "@/components/public/Detail";
import PageHero, { heroButton, heroField } from "@/components/public/PageHero";
import { Button } from "@/components/ui/button";
import { useMeta } from "./api";
import { EVENT_TYPE_LABEL, eventPlace, eventTime, useEvents, useMyEvents, type EventSummary, type EventType } from "./events";
import { Empty, ErrorNote, Spinner, inputClass } from "./shared";

const pad = (n: number) => String(n).padStart(2, "0");

export function EventCard({ event }: { event: EventSummary }) {
  const start = new Date(event.startsAt);
  const full = event.capacity != null && event.registrations >= event.capacity;
  return (
    <article className="cc-card cc-card-hover relative flex h-full flex-col overflow-hidden" data-testid="event-card">
      {event.coverImage && <img src={event.coverImage} alt="" loading="lazy" className="aspect-[21/9] w-full object-cover" />}
      <div className="flex flex-1 gap-4 p-5">
        <div className="flex h-16 w-14 shrink-0 flex-col items-center justify-center rounded-xl bg-[#fdf0f3] text-[#bd1e46]"><span className="text-xl font-extrabold leading-none">{pad(start.getDate())}</span><span className="mt-1 text-xs font-semibold">Thg {start.getMonth() + 1}</span></div>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-[#bd1e46]">{EVENT_TYPE_LABEL[event.eventType]}{event.status === "cancelled" && " · Đã hủy"}</p>
          <h3 className="mt-0.5 font-bold text-slate-900"><Link href={`/su-kien/${event.slug}`} className="after:absolute after:inset-0 hover:text-[#bd1e49]">{event.title}</Link></h3>
          <p className="text-sm text-slate-600">{event.ownerName}</p>
          <div className="mt-2 space-y-1 text-xs text-slate-600">
            <p className="flex items-start gap-1.5"><CalendarDays className="mt-px h-3.5 w-3.5 shrink-0" />{eventTime(event)}</p>
            <p className="flex items-start gap-1.5"><MapPin className="mt-px h-3.5 w-3.5 shrink-0" />{eventPlace(event)}</p>
            {(event.registrations > 0 || event.capacity) && <p className="flex items-center gap-1.5"><Users className="h-3.5 w-3.5" />{full ? "Đã đủ chỗ" : `${event.registrations}${event.capacity ? ` / ${event.capacity}` : ""} người đăng ký`}</p>}
          </div>
        </div>
      </div>
    </article>
  );
}

/** Upcoming events on a company or school profile. Shows nothing when there are none. */
export function UpcomingEvents({ companyId, schoolId }: { companyId?: number; schoolId?: number }) {
  const events = useEvents({ companyId, schoolId }, !!(companyId || schoolId));
  if (!events.data?.items.length) return null;
  return <DetailSection title="Sự kiện sắp tới" icon={CalendarDays}><div className="grid gap-3 sm:grid-cols-2">{events.data.items.slice(0, 4).map((event) => <EventCard key={event.publicId} event={event} />)}</div></DetailSection>;
}

/** /su-kien: every event companies and schools have published. */
export default function EventsPage() {
  const fromUrl = new URLSearchParams(useSearch()).get("loai") ?? "";
  const [type, setType] = useState(fromUrl in EVENT_TYPE_LABEL ? fromUrl : "");
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const [provinceId, setProvinceId] = useState("");
  const [when, setWhen] = useState<"upcoming" | "past">("upcoming");
  const [page, setPage] = useState(1);
  const { data: meta } = useMeta();
  const mine = useMyEvents();
  const events = useEvents({ q: q || undefined, type: type || undefined, provinceId: Number(provinceId) || undefined, when, page });
  const data = events.data;
  const pages = Math.ceil((data?.total ?? 0) / (data?.pageSize ?? 20));
  const filtered = !!(q || type || provinceId);
  return (
    <PublicLayout>
      <PageHero crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Sự kiện" }]} title="Sự kiện nghề nghiệp và tuyển sinh" description="Ngày hội việc làm, hội thảo, tư vấn tuyển sinh do doanh nghiệp và nhà trường tổ chức. Đăng ký giữ chỗ ngay tại đây.">
        <form role="search" className="mt-6 flex max-w-2xl gap-2" onSubmit={(e) => { e.preventDefault(); setQ(draft.trim()); setPage(1); }}>
          <label className="relative flex-1"><span className="sr-only">Tên sự kiện hoặc đơn vị tổ chức</span><Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input className={`${heroField} pl-9`} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Tên sự kiện hoặc đơn vị tổ chức" /></label>
          <button type="submit" className={heroButton}>Tìm</button>
        </form>
      </PageHero>
      <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6">
        {!!mine.data?.length && <section className="mb-8"><h2 className="mb-3 text-lg font-bold text-slate-900">Bạn đã đăng ký</h2><div className="grid gap-4 md:grid-cols-2">{mine.data.map((event) => <EventCard key={event.publicId} event={event} />)}</div></section>}
        <div className="mb-5 flex flex-wrap items-center gap-2">
          {(["upcoming", "past"] as const).map((key) => <button key={key} type="button" aria-pressed={when === key} onClick={() => { setWhen(key); setPage(1); }} className={`rounded-full border px-4 py-2 text-sm font-semibold ${when === key ? "border-[#bd1e46] bg-[#bd1e46] text-white" : "border-slate-200 bg-white text-slate-700"}`}>{key === "upcoming" ? "Sắp diễn ra" : "Đã qua"}</button>)}
          <select className={`${inputClass} !w-auto`} aria-label="Loại sự kiện" value={type} onChange={(e) => { setType(e.target.value as EventType | ""); setPage(1); }}><option value="">Mọi loại sự kiện</option>{Object.entries(EVENT_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select className={`${inputClass} !w-auto`} aria-label="Tỉnh thành" value={provinceId} onChange={(e) => { setProvinceId(e.target.value); setPage(1); }}><option value="">Mọi tỉnh thành</option>{meta?.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        </div>
        {events.isLoading ? <Spinner /> : events.isError ? <ErrorNote error={events.error} onRetry={() => events.refetch()} /> : !data?.items.length ? (
          <Empty title={filtered ? "Không có sự kiện nào khớp bộ lọc" : when === "past" ? "Chưa có sự kiện nào đã qua" : "Chưa có sự kiện sắp diễn ra"} hint={filtered ? "Thử bỏ bớt bộ lọc." : "Bạn đại diện doanh nghiệp hoặc nhà trường? Hãy đăng sự kiện đầu tiên."}
            action={filtered ? undefined : <div className="flex flex-wrap justify-center gap-2"><Button asChild size="sm"><Link href="/employer/events">Doanh nghiệp đăng sự kiện</Link></Button><Button asChild size="sm" variant="outline"><Link href="/school-admin/events">Nhà trường đăng sự kiện</Link></Button></div>} />
        ) : <div className="grid gap-4 md:grid-cols-2">{data.items.map((event) => <EventCard key={event.publicId} event={event} />)}</div>}
        {pages > 1 && <div className="mt-6 flex items-center justify-center gap-3 text-sm"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button><span>Trang {page} / {pages}</span><Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Sau</Button></div>}
      </div>
    </PublicLayout>
  );
}

