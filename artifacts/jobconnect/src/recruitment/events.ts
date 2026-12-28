/** Events of companies and schools, and the platform admin's view of everything they publish. */
import { useAuth as useClerkAuth } from "@clerk/react";
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { adminApi, api, toQuery, useAuthed, useInvalidate, type Kind, type OwnerRef, type PostingStatus } from "./api";

export type EventType = "job_fair" | "career_talk" | "workshop" | "admission" | "internship" | "open_day" | "other";
export type EventMode = "onsite" | "online" | "hybrid";
export type EventStatus = "draft" | "pending_review" | "published" | "cancelled" | "rejected";
export const EVENT_TYPE_LABEL: Record<EventType, string> = { job_fair: "Ngày hội việc làm", career_talk: "Tọa đàm nghề nghiệp", workshop: "Workshop, đào tạo", admission: "Tư vấn tuyển sinh", internship: "Giới thiệu thực tập", open_day: "Ngày mở, tham quan", other: "Sự kiện khác" };
export const EVENT_MODE_LABEL: Record<EventMode, string> = { onsite: "Trực tiếp", online: "Trực tuyến", hybrid: "Trực tiếp và trực tuyến" };
export const EVENT_STATUS_LABEL: Record<EventStatus, string> = { draft: "Bản nháp", pending_review: "Chờ duyệt", published: "Đang hiển thị", cancelled: "Đã hủy", rejected: "Bị từ chối" };
export const EVENT_STATUS_STYLE: Record<EventStatus, string> = { draft: "bg-slate-100 text-slate-600", pending_review: "bg-amber-50 text-amber-700", published: "bg-emerald-50 text-emerald-700", cancelled: "bg-slate-100 text-slate-500", rejected: "bg-red-50 text-red-700" };

export type EventSummary = {
  publicId: string; slug: string; title: string; eventType: EventType; mode: EventMode; status: EventStatus; provinceId: number | null; provinceName: string | null; address: string | null;
  startsAt: string; endsAt: string; registrationDeadline: string | null; capacity: number | null; coverImage: string | null; publishedAt: string | null; createdAt: string;
  companyId: number | null; schoolId: number | null; ownerName: string; ownerLogo: string | null; registrations: number;
};
export type ManagedEvent = EventSummary & { moderationNote: string | null };
export type EventDetail = EventSummary & { description: string; onlineUrl: string | null; registered: boolean };
export type EventInput = {
  title: string; eventType: EventType; mode: EventMode; provinceId: number | null; address: string | null; onlineUrl: string | null; startsAt: string; endsAt: string;
  registrationDeadline: string | null; capacity: number | null; description: string; coverImage: string | null;
};
export type EditableEvent = EventInput & { publicId: string; slug: string; status: EventStatus; moderationNote: string | null };
export type EventRegistration = { id: number; fullName: string; email: string; phone: string | null; note: string | null; createdAt: string; attendedAt: string | null };
type Paged<T> = { items: T[]; total: number; page: number; pageSize: number };

/** The door opens three hours before the start, as on the server. */
export const canCheckIn = (event: { startsAt: string; status: EventStatus }) => event.status === "published" && new Date(event.startsAt).getTime() - 3 * 3_600_000 <= Date.now();
export const isPast = (event: { endsAt: string }) => new Date(event.endsAt).getTime() < Date.now();
const dayText = (d: Date) => d.toLocaleDateString("vi-VN", { weekday: "long", day: "2-digit", month: "2-digit", year: "numeric" });
const hourText = (d: Date) => d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
export function eventTime(event: { startsAt: string; endsAt: string }): string {
  const [from, to] = [new Date(event.startsAt), new Date(event.endsAt)];
  return from.toDateString() === to.toDateString() ? `${hourText(from)} – ${hourText(to)}, ${dayText(from)}` : `${hourText(from)}, ${dayText(from)} đến ${hourText(to)}, ${dayText(to)}`;
}
export const eventPlace = (event: { mode: EventMode; address: string | null; provinceName: string | null }) =>
  event.mode === "online" ? "Trực tuyến" : [event.address, event.provinceName].filter(Boolean).join(", ");

// ── Public ───────────────────────────────────────────────────────────────────
export type EventFilters = { q?: string; type?: string; when?: "upcoming" | "past"; provinceId?: number; companyId?: number; schoolId?: number; page?: number };
export const useEvents = (filters: EventFilters, enabled = true) =>
  useQuery({ queryKey: ["v2", "events", filters], queryFn: () => api<Paged<EventSummary>>(`/events${toQuery(filters)}`), placeholderData: keepPreviousData, enabled });
export function useEvent(slug: string) {
  const { userId } = useClerkAuth();
  return useQuery({ queryKey: ["v2", "event", slug, userId ?? null], queryFn: () => api<EventDetail>(`/events/${encodeURIComponent(slug)}`), retry: false });
}
export const useMyEvents = () => useAuthed<EventSummary[]>(["my-events"], "/me/events");
export function useEventSignUp(slug: string) {
  const invalidate = useInvalidate();
  const onSuccess = () => invalidate("event", "events", "my-events");
  return {
    register: useMutation({ mutationFn: (body: { fullName: string; email: string; phone: string | null; note: string | null }) => api(`/events/${slug}/registration`, { method: "POST", body }), onSuccess }),
    leave: useMutation({ mutationFn: () => api(`/events/${slug}/registration`, { method: "DELETE" }), onSuccess }),
  };
}

// ── Owner ────────────────────────────────────────────────────────────────────
export const useOwnerEvents = (owner: OwnerRef, params: { status?: string; page?: number }) =>
  useAuthed<Paged<ManagedEvent> & { verified: boolean }>(["owner-events", owner.type, owner.id, params], `/event-management/${owner.type}/${owner.id}${toQuery(params)}`, owner.id > 0);
export const useOwnerEvent = (publicId: string | null) => useAuthed<EditableEvent>(["owner-events", "one", publicId], `/event-management/events/${publicId}`, !!publicId);
export const useEventRegistrations = (publicId: string | null) => useAuthed<EventRegistration[]>(["owner-events", "registrations", publicId], `/event-management/events/${publicId}/registrations`, !!publicId);
export function useEventActions(owner: OwnerRef) {
  const invalidate = useInvalidate();
  const onSuccess = () => invalidate("owner-events", "events", "event");
  return {
    save: useMutation({
      mutationFn: (v: { publicId?: string; body: EventInput }) => v.publicId
        ? api<{ publicId: string; status: EventStatus }>(`/event-management/events/${v.publicId}`, { method: "PUT", body: v.body })
        : api<{ publicId: string; status: EventStatus }>(`/event-management/${owner.type}/${owner.id}`, { method: "POST", body: v.body }), onSuccess,
    }),
    setStatus: useMutation({ mutationFn: (v: { publicId: string; status: "published" | "draft" | "cancelled" }) => api<{ status: EventStatus }>(`/event-management/events/${v.publicId}/status`, { method: "POST", body: { status: v.status } }), onSuccess }),
    attendance: useMutation({ mutationFn: (v: { publicId: string; ids: number[]; attended: boolean }) => api(`/event-management/events/${v.publicId}/attendance`, { method: "POST", body: { ids: v.ids, attended: v.attended } }), onSuccess }),
    remove: useMutation({ mutationFn: (publicId: string) => api(`/event-management/events/${publicId}`, { method: "DELETE" }), onSuccess }),
  };
}

// ── Platform admin ───────────────────────────────────────────────────────────
export type OwnerType = "company" | "school";
export type AdminFilters = { owner?: OwnerType; ownerId?: number; q?: string; status?: string; page?: number };
export type AdminPosting = {
  publicId: string; slug: string; kind: Kind; title: string; status: PostingStatus; moderationNote: string | null; source: string; companyId: number | null; schoolId: number | null;
  ownerName: string; ownerLogo: string | null; ownerVerified: boolean; isSample: boolean; provinceName: string | null; salaryMin: number | null; salaryMax: number | null;
  viewCount: number; applyCount: number; createdAt: string; publishedAt: string | null; expiresAt: string | null;
};
type AdminList<T> = Paged<T> & { all: number; statusCounts: Record<string, number> };
export type OrganizationActivity = {
  id: number; name: string; logo: string | null; province: string | null; verified: boolean; isSample: boolean; postings: number; live: number; pendingPostings: number; applications: number;
  events: number; upcoming: number; pendingEvents: number; lastActivityAt: string;
};
const useAdmin = <T,>(key: string, path: string, params: Parameters<typeof toQuery>[0]) =>
  useQuery({ queryKey: ["v2", "moderation", key, params], queryFn: () => adminApi<T>(`/activity/${path}${toQuery(params)}`), placeholderData: keepPreviousData, retry: false });
export const useAdminPostings = (params: AdminFilters & { kind?: string }) => useAdmin<AdminList<AdminPosting>>("postings", "postings", params);
export const useAdminEvents = (params: AdminFilters & { type?: string; when?: string }) => useAdmin<AdminList<ManagedEvent>>("events", "events", params);
export const useOrganizationActivity = (params: { type: OwnerType; q?: string; page?: number }) => useAdmin<Paged<OrganizationActivity>>("organizations", "organizations", params);
export const useAdminContent = (what: "postings" | "events", publicId: string) =>
  useQuery({ queryKey: ["v2", "moderation", what, "content", publicId], queryFn: () => adminApi<Record<string, string | null>>(`/activity/${what}/${publicId}`), retry: false });
export type AdminAction = "approve" | "reject" | "delete";
export function useAdminAction(what: "postings" | "events") {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { publicId: string; action: AdminAction; note?: string }) => adminApi(`/activity/${what}/${v.publicId}`, { action: v.action, note: v.note }),
    onSuccess: () => invalidate("moderation", "events", "postings"),
  });
}
