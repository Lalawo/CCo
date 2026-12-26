import { useState } from "react";
import { Link, useLocation, useParams } from "wouter";
import { Building2, CalendarDays, Check, Clock, MapPin, Users, Video } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { DetailHero, DetailLayout, DetailSection, DetailText, FactList, SideCard } from "@/components/public/Detail";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useSession, type Me } from "./api";
import { EVENT_MODE_LABEL, EVENT_TYPE_LABEL, eventPlace, eventTime, isPast, useEvent, useEventSignUp, type EventDetail } from "./events";
import { ErrorNote, Field, Logo, Spinner, formatDateTime, inputClass } from "./shared";

/** /su-kien/:slug */
export default function EventPage() {
  const { slug } = useParams<{ slug: string }>();
  const query = useEvent(slug ?? "");
  const { me } = useSession();
  const event = query.data;
  if (!event) {
    return <PublicLayout><div className="container mx-auto px-4 py-16">{query.isLoading ? <Spinner /> : <><ErrorNote error={query.error} onRetry={() => query.refetch()} /><p className="mt-4 text-center"><Link href="/su-kien" className="text-sm font-semibold text-[#c51e4b] underline">Xem các sự kiện khác</Link></p></>}</div></PublicLayout>;
  }
  const ownerHref = event.companyId ? `/doanh-nghiep/${event.companyId}` : `/truong-hoc/${event.schoolId}`;
  return (
    <PublicLayout>
      <DetailHero crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Sự kiện", href: "/su-kien" }, { label: event.title }]} logo={<Logo src={event.ownerLogo} name={event.ownerName} school={!event.companyId} />} title={event.title}
        subtitle={<Link href={ownerHref} className="hover:underline">{event.ownerName}</Link>} chips={[{ icon: CalendarDays, label: EVENT_TYPE_LABEL[event.eventType], tone: "brand" }, { icon: event.mode === "onsite" ? MapPin : Video, label: EVENT_MODE_LABEL[event.mode] }]} />
      <DetailLayout aside={<>
        <SideCard title="Đăng ký tham dự"><SignUp key={me?.user.publicId ?? "guest"} event={event} me={me} /></SideCard>
        <SideCard title="Thông tin sự kiện"><FactList items={[
          { icon: Clock, label: "Thời gian", value: eventTime(event) },
          { icon: MapPin, label: "Địa điểm", value: eventPlace(event) },
          { icon: Users, label: "Đã đăng ký", value: event.capacity ? `${event.registrations} / ${event.capacity} chỗ` : `${event.registrations} người` },
          ...(event.registrationDeadline ? [{ icon: CalendarDays, label: "Hạn đăng ký", value: formatDateTime(event.registrationDeadline) }] : []),
          { icon: Building2, label: "Đơn vị tổ chức", value: <Link href={ownerHref} className="text-[#bd1e46] hover:underline">{event.ownerName}</Link> },
        ]} /></SideCard>
      </>}>
        {event.coverImage && <img src={event.coverImage} alt={`Ảnh sự kiện ${event.title}`} className="aspect-[21/9] w-full rounded-2xl object-cover" />}
        <DetailSection title="Nội dung sự kiện"><DetailText text={event.description} /></DetailSection>
      </DetailLayout>
    </PublicLayout>
  );
}

function SignUp({ event, me }: { event: EventDetail; me: Me | undefined }) {
  const actions = useEventSignUp(event.slug);
  const { toast } = useToast();
  const [location] = useLocation();
  const [form, setForm] = useState({ fullName: me?.user.fullName ?? "", email: me?.user.email ?? "", phone: me?.user.phone ?? "", note: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value });
  const fail = (e: Error) => toast({ title: "Chưa thực hiện được", description: e.message, variant: "destructive" });
  const text = (value: string) => <p className="text-sm text-slate-600">{value}</p>;

  if (event.status === "cancelled") return text("Sự kiện này đã bị hủy.");
  if (event.registered) {
    return (
      <div className="space-y-3 text-sm">
        <p className="flex items-center gap-2 font-semibold text-emerald-700"><Check className="h-4 w-4" />Bạn đã đăng ký</p>
        {event.onlineUrl && <a href={event.onlineUrl} target="_blank" rel="noopener noreferrer" className="block break-all font-semibold text-[#bd1e46] underline">{event.onlineUrl}</a>}
        {event.mode !== "onsite" && !event.onlineUrl && text("Đơn vị tổ chức chưa thêm đường dẫn tham dự. Hãy xem lại trang này trước giờ bắt đầu.")}
        {!isPast(event) && <Button size="sm" variant="outline" disabled={actions.leave.isPending} onClick={() => actions.leave.mutate(undefined, { onSuccess: () => toast({ title: "Đã hủy đăng ký" }), onError: fail })}>Hủy đăng ký</Button>}
      </div>
    );
  }
  if (isPast(event)) return text("Sự kiện đã diễn ra.");
  if (event.registrationDeadline && new Date(event.registrationDeadline) < new Date()) return text("Sự kiện đã hết hạn đăng ký.");
  if (event.capacity != null && event.registrations >= event.capacity) return text("Sự kiện đã đủ người đăng ký.");
  if (!me) return <><p className="mb-3 text-sm text-slate-600">Đăng nhập để giữ chỗ và nhận thông báo khi sự kiện thay đổi.</p><Button asChild className="w-full"><Link href={`/sign-in?redirect_url=${encodeURIComponent(location)}`}>Đăng nhập để đăng ký</Link></Button></>;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const p: Record<string, string> = {};
    if (form.fullName.trim().length < 2) p.fullName = "Nhập họ tên.";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) p.email = "Email không hợp lệ.";
    if (form.phone.trim() && !/^[0-9+ .()-]{8,20}$/.test(form.phone.trim())) p.phone = "Số điện thoại không hợp lệ.";
    setErrors(p);
    if (Object.keys(p).length) return;
    actions.register.mutate({ fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim() || null, note: form.note.trim() || null }, { onSuccess: () => toast({ title: "Đã đăng ký tham dự" }), onError: fail });
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-3">
      <Field label="Họ tên" required error={errors.fullName}><input className={inputClass} value={form.fullName} onChange={set("fullName")} maxLength={120} autoComplete="name" /></Field>
      <Field label="Email" required error={errors.email}><input type="email" className={inputClass} value={form.email} onChange={set("email")} maxLength={200} autoComplete="email" /></Field>
      <Field label="Điện thoại" error={errors.phone}><input className={inputClass} value={form.phone} onChange={set("phone")} inputMode="tel" autoComplete="tel" /></Field>
      <Field label="Câu hỏi cho ban tổ chức"><input className={inputClass} value={form.note} onChange={set("note")} maxLength={500} /></Field>
      <Button type="submit" className="w-full" disabled={actions.register.isPending}>Đăng ký tham dự</Button>
      <p className="text-xs text-slate-500">Thông tin này được gửi cho {event.ownerName} để tổ chức sự kiện.</p>
    </form>
  );
}
