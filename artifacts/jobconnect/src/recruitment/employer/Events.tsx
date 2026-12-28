import { useEffect, useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { CalendarDays, Download, ExternalLink, MapPin, Pencil, Plus, Users } from "lucide-react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import ImageInput, { isImageAddress } from "@/components/ImageInput";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useMeta } from "../api";
import {
  canCheckIn, EVENT_MODE_LABEL, EVENT_STATUS_LABEL, EVENT_STATUS_STYLE, EVENT_TYPE_LABEL, eventPlace, eventTime, isPast, useEventActions, useEventRegistrations, useOwnerEvent, useOwnerEvents,
  type EditableEvent, type EventMode, type EventRegistration, type EventStatus, type EventType, type ManagedEvent,
} from "../events";
import { Empty, ErrorNote, Field, PageTitle, Spinner, formatDateTime, inputClass, scrollToFirstError } from "../shared";
import { usePostingOwner } from "./company";

export default function EmployerEvents() {
  return <EmployerAdminLayout><EventList /></EmployerAdminLayout>;
}
export function EmployerEventForm() {
  return <EmployerAdminLayout><EventForm /></EmployerAdminLayout>;
}

/** Events of the current company or school. */
export function EventList() {
  const owner = usePostingOwner();
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [guests, setGuests] = useState<string | null>(null);
  const events = useOwnerEvents(owner, { status: status || undefined, page });
  const actions = useEventActions(owner);
  const { toast } = useToast();
  const editable = owner.canRecruit && !owner.blocked;
  const createHref = `${owner.base}/events/create`;
  const fail = (e: Error) => toast({ title: "Chưa thực hiện được", description: e.message, variant: "destructive" });

  function change(ev: ManagedEvent, next: "published" | "draft" | "cancelled") {
    if (next === "cancelled" && !window.confirm(`Hủy sự kiện “${ev.title}”? ${ev.registrations} người đã đăng ký sẽ được báo. Sự kiện đã hủy không mở lại được.`)) return;
    actions.setStatus.mutate({ publicId: ev.publicId, status: next }, {
      onSuccess: (r) => toast(r.status === "pending_review" ? { title: "Sự kiện đã gửi duyệt", description: "Sự kiện sẽ hiển thị sau khi CareerConnect duyệt nội dung." } : { title: `Sự kiện chuyển sang: ${EVENT_STATUS_LABEL[r.status]}` }), onError: fail,
    });
  }
  function remove(ev: ManagedEvent) {
    if (window.confirm(`Xóa sự kiện “${ev.title}”?`)) actions.remove.mutate(ev.publicId, { onSuccess: () => toast({ title: "Đã xóa sự kiện" }), onError: fail });
  }
  const pages = Math.ceil((events.data?.total ?? 0) / 20);
  const create = <Button asChild size="sm"><Link href={createHref}><Plus className="mr-1 h-4 w-4" />Tạo sự kiện</Link></Button>;
  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Sự kiện" subtitle="Ngày hội việc làm, hội thảo, tư vấn tuyển sinh… Người tham dự đăng ký ngay trên trang Sự kiện." actions={editable ? create : undefined} />
      <select className={`${inputClass} mb-4 max-w-[220px]`} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Lọc theo trạng thái">
        <option value="">Tất cả trạng thái</option>{(Object.keys(EVENT_STATUS_LABEL) as EventStatus[]).map((s) => <option key={s} value={s}>{EVENT_STATUS_LABEL[s]}</option>)}
      </select>
      {events.isLoading ? <Spinner /> : events.isError ? <ErrorNote error={events.error} onRetry={() => events.refetch()} /> : !events.data?.items.length ? (
        <Empty title={status ? "Không có sự kiện nào ở trạng thái này" : "Chưa có sự kiện nào"} hint="Sự kiện được lưu nháp trước, bạn bấm Đăng khi sẵn sàng." action={editable && !status ? create : undefined} />
      ) : (
        <ul className="space-y-3">
          {events.data.items.map((ev) => (
            <li key={ev.publicId} className="rounded-2xl border border-slate-200 bg-white p-4" data-testid="owner-event">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-bold text-slate-900">{ev.title}</h2>
                <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${EVENT_STATUS_STYLE[ev.status]}`}>{EVENT_STATUS_LABEL[ev.status]}</span>
                {isPast(ev) && ev.status === "published" && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">Đã diễn ra</span>}
              </div>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-sm text-slate-600">
                <span>{EVENT_TYPE_LABEL[ev.eventType]}</span>
                <span className="inline-flex items-center gap-1"><CalendarDays className="h-4 w-4" />{eventTime(ev)}</span>
                <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" />{eventPlace(ev)}</span>
              </div>
              {ev.moderationNote && <p className="mt-1 text-sm text-red-700">Ghi chú của CareerConnect: {ev.moderationNote}</p>}
              <div className="mt-3 flex flex-wrap gap-2 border-t border-slate-100 pt-3">
                {owner.canRecruit && <Button size="sm" variant="outline" aria-expanded={guests === ev.publicId} onClick={() => setGuests(guests === ev.publicId ? null : ev.publicId)}><Users className="mr-1 h-4 w-4" />{ev.registrations}{ev.capacity ? ` / ${ev.capacity}` : ""} người đăng ký</Button>}
                <span className="flex-1" />
                {["published", "cancelled"].includes(ev.status) && <Button asChild size="sm" variant="ghost"><Link href={`/su-kien/${ev.slug}`}><ExternalLink className="mr-1 h-3.5 w-3.5" />Xem</Link></Button>}
                {editable && <>
                  {ev.status !== "cancelled" && <Button asChild size="sm" variant="outline"><Link href={`${owner.base}/events/${ev.publicId}/edit`}><Pencil className="mr-1 h-3.5 w-3.5" />Sửa</Link></Button>}
                  {["draft", "rejected"].includes(ev.status) && <Button size="sm" disabled={actions.setStatus.isPending} onClick={() => change(ev, "published")}>{ev.status === "rejected" ? "Gửi duyệt lại" : "Đăng"}</Button>}
                  {ev.status === "pending_review" && <Button size="sm" variant="outline" onClick={() => change(ev, "draft")}>Về nháp</Button>}
                  {ev.status === "published" && !isPast(ev) ? <Button size="sm" variant="ghost" className="text-red-600" onClick={() => change(ev, "cancelled")}>Hủy sự kiện</Button> : <Button size="sm" variant="ghost" className="text-red-600" onClick={() => remove(ev)}>Xóa</Button>}
                </>}
              </div>
              {guests === ev.publicId && <Guests event={ev} marking={editable} attendance={actions.attendance} />}
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && <div className="mt-4 flex items-center justify-center gap-3 text-sm"><Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trước</Button><span>Trang {page} / {pages}</span><Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage(page + 1)}>Sau</Button></div>}
    </div>
  );
}

/** Opens in Excel with Vietnamese accents. A leading quote stops a typed value from running as a formula. */
function downloadGuests(event: ManagedEvent, rows: EventRegistration[]) {
  const cell = (value: string) => `"${(/^[=+\-@\t\r]/.test(value) ? `'${value}` : value).replace(/"/g, '""')}"`;
  const csv = [["Họ tên", "Email", "Điện thoại", "Ghi chú", "Đăng ký lúc", "Đã đến lúc"], ...rows.map((r) => [r.fullName, r.email, r.phone ?? "", r.note ?? "", formatDateTime(r.createdAt), r.attendedAt ? formatDateTime(r.attendedAt) : ""])].map((line) => line.map(cell).join(",")).join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }));
  link.download = `dang-ky-${event.slug}.csv`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

function Guests({ event, marking, attendance }: { event: ManagedEvent; marking: boolean; attendance: ReturnType<typeof useEventActions>["attendance"] }) {
  const guests = useEventRegistrations(event.publicId), { toast } = useToast();
  if (guests.isLoading) return <Spinner />;
  if (guests.isError) return <div className="mt-3"><ErrorNote error={guests.error} onRetry={() => guests.refetch()} /></div>;
  if (!guests.data?.length) return <p className="mt-3 text-sm text-slate-500">Chưa có ai đăng ký.</p>;
  const open = marking && canCheckIn(event), came = guests.data.filter((g) => g.attendedAt).length;
  const mark = (g: EventRegistration) => attendance.mutate({ publicId: event.publicId, ids: [g.id], attended: !g.attendedAt }, { onError: (e) => toast({ title: "Chưa điểm danh được", description: e.message, variant: "destructive" }) });
  return (
    <div className="mt-3">
      <p className="mb-2 text-sm text-slate-600">{came > 0 ? `Đã đến ${came} trên ${guests.data.length} người đăng ký.` : open ? "Bấm vào ô trước tên khi người đăng ký đến dự. Tỷ lệ đến dự hiện trong Thống kê." : event.status === "published" ? "Điểm danh mở trước giờ bắt đầu 3 tiếng." : `${guests.data.length} người đăng ký.`}</p>
      <div className="max-h-96 overflow-auto rounded-xl border border-slate-200">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="bg-slate-50 text-left text-xs text-slate-600"><tr>{[...(open ? ["Đã đến"] : []), "Họ tên", "Email", "Điện thoại", "Ghi chú", "Đăng ký lúc"].map((h) => <th key={h} className="px-3 py-2 font-semibold">{h}</th>)}</tr></thead>
          <tbody className="divide-y divide-slate-100">{guests.data.map((g) => <tr key={g.id}>{open && <td className="px-3 py-2"><input type="checkbox" className="h-5 w-5 accent-[#bd1e46]" aria-label={`${g.fullName} đã đến`} checked={!!g.attendedAt} disabled={attendance.isPending} onChange={() => mark(g)} /></td>}<td className="px-3 py-2 font-medium text-slate-900">{g.fullName}</td><td className="px-3 py-2">{g.email}</td><td className="px-3 py-2">{g.phone ?? "—"}</td><td className="px-3 py-2">{g.note ?? "—"}</td><td className="px-3 py-2">{formatDateTime(g.createdAt)}</td></tr>)}</tbody>
        </table>
      </div>
      <Button size="sm" variant="outline" className="mt-2" onClick={() => downloadGuests(event, guests.data)}><Download className="mr-1 h-4 w-4" />Tải danh sách (CSV)</Button>
    </div>
  );
}

const localInput = (iso: string | null | undefined) => { if (!iso) return ""; const d = new Date(iso); return new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16); };
const toIso = (value: string) => new Date(value).toISOString();
const blank = { title: "", eventType: "job_fair" as EventType, mode: "onsite" as EventMode, provinceId: "", address: "", onlineUrl: "", startsAt: "", endsAt: "", registrationDeadline: "", capacity: "", description: "", coverImage: "" };
const toForm = (ev: EditableEvent): typeof blank => ({
  title: ev.title, eventType: ev.eventType, mode: ev.mode, provinceId: ev.provinceId ? String(ev.provinceId) : "", address: ev.address ?? "", onlineUrl: ev.onlineUrl ?? "", startsAt: localInput(ev.startsAt), endsAt: localInput(ev.endsAt),
  registrationDeadline: localInput(ev.registrationDeadline), capacity: ev.capacity ? String(ev.capacity) : "", description: ev.description, coverImage: ev.coverImage ?? "",
});

export function EventForm() {
  const owner = usePostingOwner();
  const { publicId } = useParams<{ publicId?: string }>();
  const saved = useOwnerEvent(publicId ?? null);
  const actions = useEventActions(owner);
  const { data: meta } = useMeta();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof blank, string>>>({});
  const [filled, setFilled] = useState(!publicId);
  // The first fresh answer fills the form; later refreshes must not overwrite what the person is typing.
  useEffect(() => { if (!filled && saved.data && !saved.isFetching) { setForm(toForm(saved.data)); setFilled(true); } }, [filled, saved.data, saved.isFetching]);
  const set = (key: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm((f) => ({ ...f, [key]: e.target.value }));

  if (publicId && saved.isError) return <ErrorNote error={saved.error} onRetry={() => saved.refetch()} />;
  if (!filled) return <Spinner />;
  if (!owner.canRecruit || owner.blocked) return <Empty title="Bạn chưa tạo được sự kiện" hint={owner.blocked ? "Hồ sơ doanh nghiệp cần được cập nhật và chấp nhận trước." : "Tài khoản của bạn chỉ có quyền xem."} />;
  const status = saved.data?.status;
  const canPublish = !status || status === "draft" || status === "rejected";

  function submit(publish: boolean) {
    const p: typeof errors = {};
    if (form.title.trim().length < 5) p.title = "Tên sự kiện tối thiểu 5 ký tự.";
    if (!form.startsAt) p.startsAt = "Chọn thời gian bắt đầu.";
    if (!form.endsAt) p.endsAt = "Chọn thời gian kết thúc.";
    else if (form.startsAt && form.endsAt <= form.startsAt) p.endsAt = "Thời gian kết thúc phải sau thời gian bắt đầu.";
    else if ((!publicId || publish) && new Date(form.endsAt) < new Date()) p.endsAt = "Thời gian sự kiện phải ở tương lai.";
    if (form.registrationDeadline && form.endsAt && form.registrationDeadline > form.endsAt) p.registrationDeadline = "Hạn đăng ký phải trước khi sự kiện kết thúc.";
    if (form.mode !== "online" && !form.address.trim()) p.address = "Nhập địa điểm tổ chức.";
    if (form.mode !== "onsite" && form.onlineUrl && !/^https?:\/\/.+\..+/.test(form.onlineUrl)) p.onlineUrl = "Đường dẫn cần bắt đầu bằng https://";
    if (form.capacity && !(Number.isInteger(+form.capacity) && +form.capacity >= 1 && +form.capacity <= 100_000)) p.capacity = "Nhập số nguyên từ 1 đến 100.000.";
    if (form.description.trim().length < 30) p.description = "Mô tả tối thiểu 30 ký tự.";
    if (form.coverImage && !isImageAddress(form.coverImage)) p.coverImage = "Chọn ảnh từ máy hoặc dán đường dẫn bắt đầu bằng https://";
    setErrors(p);
    if (Object.keys(p).length) { scrollToFirstError(); return; }
    const fail = (e: Error) => toast({ title: "Chưa lưu được sự kiện", description: e.message, variant: "destructive" });
    const done = (result: EventStatus) => {
      toast(result === "pending_review" ? { title: "Sự kiện đã gửi duyệt", description: "Sự kiện sẽ hiển thị sau khi CareerConnect duyệt nội dung." } : { title: result === "published" ? "Sự kiện đang hiển thị công khai" : "Đã lưu sự kiện" });
      navigate(`${owner.base}/events`);
    };
    actions.save.mutate({
      publicId, body: {
        title: form.title.trim(), eventType: form.eventType, mode: form.mode, provinceId: form.mode === "online" || !form.provinceId ? null : Number(form.provinceId), address: form.mode === "online" ? null : form.address.trim(),
        onlineUrl: form.mode === "onsite" ? null : form.onlineUrl.trim() || null, startsAt: toIso(form.startsAt), endsAt: toIso(form.endsAt), registrationDeadline: form.registrationDeadline ? toIso(form.registrationDeadline) : null,
        capacity: form.capacity ? Number(form.capacity) : null, description: form.description.trim(), coverImage: form.coverImage || null,
      },
    }, {
      onError: fail,
      onSuccess: (r) => {
        if (!publish) return done(r.status);
        actions.setStatus.mutate({ publicId: r.publicId, status: "published" }, {
          onSuccess: (s) => done(s.status),
          // The event itself is saved, so go to its own page: pressing the button again must not create a second one.
          onError: (e) => { toast({ title: "Đã lưu nháp nhưng chưa đăng được", description: e.message, variant: "destructive" }); navigate(`${owner.base}/events`); },
        });
      },
    });
  }
  const busy = actions.save.isPending || actions.setStatus.isPending;
  return (
    <form className="mx-auto max-w-3xl" noValidate onSubmit={(e) => { e.preventDefault(); submit(canPublish); }}>
      <PageTitle title={publicId ? "Sửa sự kiện" : "Tạo sự kiện"} subtitle={owner.name} />
      {saved.data?.moderationNote && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">Ghi chú của CareerConnect: {saved.data.moderationNote}</p>}
      {!owner.verified && <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">Đơn vị chưa được xác minh, nên sự kiện cần CareerConnect duyệt trước khi hiển thị. Sửa sự kiện đang hiển thị cũng cần duyệt lại.</p>}
      <div className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <Field label="Tên sự kiện" required error={errors.title}><input className={inputClass} value={form.title} onChange={set("title")} maxLength={160} placeholder="Ví dụ: Ngày hội việc làm công nghệ 2027" /></Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Loại sự kiện" required><select className={inputClass} value={form.eventType} onChange={set("eventType")}>{Object.entries(EVENT_TYPE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Hình thức" required><select className={inputClass} value={form.mode} onChange={set("mode")}>{Object.entries(EVENT_MODE_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Bắt đầu" required error={errors.startsAt}><input type="datetime-local" className={inputClass} value={form.startsAt} onChange={set("startsAt")} /></Field>
          <Field label="Kết thúc" required error={errors.endsAt}><input type="datetime-local" className={inputClass} value={form.endsAt} min={form.startsAt} onChange={set("endsAt")} /></Field>
          {form.mode !== "online" && <>
            <Field label="Địa điểm" required error={errors.address}><input className={inputClass} value={form.address} onChange={set("address")} maxLength={300} placeholder="Hội trường, số nhà, đường, quận" /></Field>
            <Field label="Tỉnh / thành phố"><select className={inputClass} value={form.provinceId} onChange={set("provinceId")}><option value="">Chọn tỉnh thành</option>{meta?.provinces.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
          </>}
          <Field label="Số chỗ tối đa" error={errors.capacity} hint="Để trống nếu không giới hạn."><input className={inputClass} value={form.capacity} onChange={set("capacity")} inputMode="numeric" /></Field>
          <Field label="Hạn đăng ký" error={errors.registrationDeadline} hint="Để trống thì nhận đăng ký đến khi kết thúc."><input type="datetime-local" className={inputClass} value={form.registrationDeadline} onChange={set("registrationDeadline")} /></Field>
        </div>
        {form.mode !== "onsite" && <Field label="Đường dẫn tham dự trực tuyến" error={errors.onlineUrl} hint="Chỉ người đã đăng ký mới thấy."><input className={inputClass} value={form.onlineUrl} onChange={set("onlineUrl")} inputMode="url" maxLength={500} placeholder="https://" /></Field>}
        <Field label="Mô tả" required error={errors.description} hint="Nội dung chính, diễn giả, đối tượng tham dự, quyền lợi."><textarea rows={8} className={inputClass} value={form.description} onChange={set("description")} maxLength={10000} /></Field>
        <ImageInput kind="cover" label="Ảnh sự kiện" value={form.coverImage} onChange={(coverImage) => setForm((f) => ({ ...f, coverImage }))} error={errors.coverImage} />
      </div>
      <div className="mt-4 flex flex-wrap justify-end gap-2">
        <Button asChild type="button" variant="ghost"><Link href={`${owner.base}/events`}>Hủy</Link></Button>
        {canPublish ? <><Button type="button" variant="outline" disabled={busy} onClick={() => submit(false)}>Lưu nháp</Button><Button type="submit" disabled={busy}>{owner.verified && !saved.data?.moderationNote ? "Lưu và đăng" : "Lưu và gửi duyệt"}</Button></>
          : <Button type="submit" disabled={busy}>Lưu thay đổi</Button>}
      </div>
    </form>
  );
}
