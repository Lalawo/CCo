/** Đơn xin thực tập cho nhiều doanh nghiệp cùng xem (spec INT-19 đến INT-25): client cho /api/v2/.../internship-listing(s). */
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { adminApi, api, toQuery, useAuthed, useInvalidate } from "./api";
import type { WorkSchedule } from "./internships";
import type { RequestPurpose, RequestStatus } from "./internship-requests";

export type ListingStatus = "open" | "paused" | "placed" | "hidden";
export type ListingInput = {
  purpose: RequestPurpose; position: string; wishes: string; strengths: string; thesisTopic: string | null; skills: string[]; portfolioUrl: string | null; schoolName: string | null; major: string | null;
  studyYear: number | null; startDate: string; endDate: string; workSchedule: WorkSchedule; daysPerWeek: number | null; provinceIds: number[]; remoteOk: boolean; resumeId: number | null;
  shareGpa: boolean; publicPreview: boolean; consent: boolean;
};
export type MyListing = {
  listing: (Omit<ListingInput, "consent"> & { publicId: string; status: ListingStatus; moderationNote: string | null; publishedAt: string; live: boolean }) | null;
  activity: { viewers: { companyId: number; companyName: string; companyLogo: string | null; viewedAt: string; saved: boolean }[]; invitations: number; matchingCompanies: number } | null;
  defaults: { schoolName: string | null; major: string | null; studyYear: number | null; verifiedBySchool: boolean; hasGpa: boolean; skills: string[]; provinceId: number | null };
};
export type ListingMatch = { tier: "strong" | "good" | "other"; reasons: string[]; postingTitle: string | null };
type CardFacts = {
  publicId: string; purpose: RequestPurpose; position: string; wishes: string; thesisTopic: string | null; skills: string[]; schoolName: string; major: string; studyYear: number | null;
  startDate: string; endDate: string; workSchedule: WorkSchedule; daysPerWeek: number | null; provinces: string[]; remoteOk: boolean; publishedAt: string; fullName: string; avatarUrl: string | null;
  verifiedBySchool: boolean; hasPortfolio: boolean;
};
export type ListingCard = CardFacts & { match: ListingMatch; viewed: boolean; saved: boolean; introduced: boolean; request: { publicId: string; status: RequestStatus } | null };
export type ListingDetail = ListingCard & { strengths: string; portfolioUrl: string | null; resume: { title: string; data: Record<string, unknown> }; gpa: string | null };
/** Đơn minh họa (INT-26): đủ nội dung ngay trong danh sách, không có thao tác nào phía máy chủ. */
export type SampleListing = CardFacts & { strengths: string; portfolioUrl: null; resume: { title: string; data: Record<string, unknown> }; views: number; invitations: number; requests: number };
export type ListingView = "match" | "all" | "saved";
export type ListingSearch = { items: ListingCard[]; samples: (SampleListing & { match: ListingMatch })[]; total: number; page: number; pageSize: number; counts: { match: number; all: number }; needs: { majors: string[]; postings: number } };
export type InviteInput = { position: string; stipendVnd: number | null; workAddress: string | null; message: string };
export type ListingPreview = {
  total: number; companies: number; majors: { major: string; n: number }[];
  items: { purpose: RequestPurpose; position: string; major: string; studyYear: number | null; skills: string[]; provinces: string[]; remoteOk: boolean; startMonth: string; weeks: number; workSchedule: WorkSchedule; verifiedBySchool: boolean }[];
};
export type UnplacedStudent = {
  publicId: string; fullName: string; studentCode: string | null; major: string | null; termName: string; termStart: string; route: "apply" | "self_arranged" | "school_assigned"; status: string;
  listingOpen: boolean; contacted: number; reminded: boolean;
};

export const placeText = (v: { provinces: string[]; remoteOk: boolean }) => [...v.provinces, ...(v.remoteOk ? ["Từ xa"] : [])].join(", ") || "Chưa chọn";

export const useMyListing = (enabled = true) => useAuthed<MyListing>(["internship-listings", "me"], "/me/internship-listing", enabled);
export function useMyListingActions() {
  const invalidate = useInvalidate();
  const done = () => invalidate("internship-listings");
  return {
    publish: useMutation({ mutationFn: (body: ListingInput) => api<{ publicId: string }>("/me/internship-listing", { method: "PUT", body }), onSuccess: done }),
    pause: useMutation({ mutationFn: () => api("/me/internship-listing/pause", { method: "POST", body: {} }), onSuccess: done }),
    remove: useMutation({ mutationFn: () => api("/me/internship-listing", { method: "DELETE" }), onSuccess: () => invalidate("internship-listings", "internship-requests") }),
  };
}

const listingsPath = (companyId: number) => `/employer/companies/${companyId}/internship-listings`;
export const useListings = (companyId: number, params: { q?: string; provinceId?: number; purpose?: string; view?: ListingView; page?: number }, enabled = true) =>
  useAuthed<ListingSearch>(["internship-listings", "company", companyId, params], `${listingsPath(companyId)}${toQuery(params)}`, companyId > 0 && enabled);
export const useListing = (companyId: number, publicId: string | null) => useAuthed<ListingDetail>(["internship-listings", "detail", companyId, publicId], `${listingsPath(companyId)}/${publicId}`, companyId > 0 && !!publicId);
export function useListingActions(companyId: number) {
  const invalidate = useInvalidate();
  return {
    save: useMutation({ mutationFn: (v: { publicId: string; saved: boolean }) => api(`${listingsPath(companyId)}/${v.publicId}/saved`, { method: "PUT", body: { saved: v.saved } }), onSuccess: () => invalidate("internship-listings") }),
    invite: useMutation({ mutationFn: (v: { publicId: string; body: InviteInput }) => api<{ publicId: string }>(`${listingsPath(companyId)}/${v.publicId}/invite`, { method: "POST", body: v.body }), onSuccess: () => invalidate("internship-listings", "internship-requests") }),
  };
}

export const useListingPreview = (q?: string) => useQuery({ queryKey: ["v2", "internship-listings", "preview", q], queryFn: () => api<ListingPreview>(`/internship-listings/preview${toQuery({ q })}`), placeholderData: keepPreviousData, staleTime: 60_000 });

export const useUnplaced = (schoolId: number, enabled = true) => useAuthed<UnplacedStudent[]>(["internship-unplaced", schoolId], `/school/${schoolId}/internship-unplaced`, schoolId > 0 && enabled);
export function useRemindUnplaced(schoolId: number) {
  const invalidate = useInvalidate();
  return useMutation({ mutationFn: (publicIds: string[]) => api<{ reminded: number }>(`/school/${schoolId}/internship-unplaced/remind`, { method: "POST", body: { publicIds } }), onSuccess: () => invalidate("internship-unplaced") });
}

// ── Quản trị nền tảng ────────────────────────────────────────────────────────
export type ExchangeSummary = {
  totals: Record<"listings" | "unseen" | "invitations" | "invitations_accepted" | "requests" | "requests_waiting" | "placed" | "postings" | "companies", number>;
  terms: { publicId: string; name: string; schoolName: string; status: string; startDate: string; endDate: string; registered: number; placed: number }[];
  majors: { major: string; students: number; companies: number }[];
};
export type AdminListingView = "open" | "unseen" | "paused" | "placed" | "hidden";
export type AdminListing = CardFacts & { status: ListingStatus; moderationNote: string | null; views: number; introduced: number; invitations: number; requests: number };
export type AdminListingDetail = {
  listing: { position: string; wishes: string; strengths: string; thesisTopic: string | null; portfolioUrl: string | null; resume: { title: string; data: Record<string, unknown> } };
  companies: { companyId: number; companyName: string; postings: number; match: ListingMatch; introduced: boolean; viewed: boolean; requestStatus: RequestStatus | null }[];
};
const EXCHANGE = "/internship-exchange";
export const useExchangeSummary = () => useQuery({ queryKey: ["v2", "exchange", "summary"], queryFn: () => adminApi<ExchangeSummary>(`${EXCHANGE}/summary`), retry: false });
export const useExchangeListings = (params: { q?: string; status: AdminListingView; page: number }) =>
  useQuery({ queryKey: ["v2", "exchange", "listings", params], queryFn: () => adminApi<{ items: AdminListing[]; total: number; page: number; pageSize: number }>(`${EXCHANGE}/listings${toQuery(params)}`), placeholderData: keepPreviousData, retry: false });
export const useExchangeDetail = (publicId: string | null) => useQuery({ queryKey: ["v2", "exchange", "detail", publicId], queryFn: () => adminApi<AdminListingDetail>(`${EXCHANGE}/listings/${publicId}/companies`), enabled: !!publicId, retry: false });
export function useExchangeActions() {
  const invalidate = useInvalidate();
  return {
    introduce: useMutation({ mutationFn: (v: { publicId: string; companyIds: number[] }) => adminApi<{ introduced: number }>(`${EXCHANGE}/listings/${v.publicId}/introduce`, { companyIds: v.companyIds }), onSuccess: () => invalidate("exchange") }),
    setHidden: useMutation({ mutationFn: (v: { publicId: string; hidden: boolean; note?: string }) => adminApi(`${EXCHANGE}/listings/${v.publicId}/visibility`, v.hidden ? { hidden: true, note: v.note } : { hidden: false }), onSuccess: () => invalidate("exchange") }),
  };
}
