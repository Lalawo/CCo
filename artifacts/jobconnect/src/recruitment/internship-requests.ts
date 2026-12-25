/** Sinh viên xin thực tập trực tiếp với doanh nghiệp (spec INT-15 đến INT-18): client cho /api/v2/.../internship-requests. */
import { keepPreviousData, useMutation, useQuery } from "@tanstack/react-query";
import { api, toQuery, useAuthed, useInvalidate } from "./api";
import { formatDay, type PlacementStatus, type WorkSchedule } from "./internships";

export type RequestStatus = "invited" | "sent" | "discussing" | "accepted" | "declined" | "withdrawn";
export type RequestPurpose = "graduation" | "course" | "other";
export type RequestOffer = {
  position: string; department: string | null; workAddress: string; jobDescription: string; startDate: string; endDate: string; workSchedule: WorkSchedule;
  daysPerWeek: number | null; stipendVnd: number | null; mentorName: string; mentorTitle: string | null; mentorEmail: string; mentorPhone: string | null;
};
/** Điều kiện doanh nghiệp nêu khi mời từ đơn xin thực tập (INT-21). */
export type RequestInvite = { position: string; stipendVnd: number | null; workAddress: string | null };
export type RequestSummary = {
  publicId: string; purpose: RequestPurpose; position: string; thesisTopic: string | null; startDate: string; endDate: string; workSchedule: WorkSchedule; daysPerWeek: number | null;
  status: RequestStatus; schoolName: string; major: string; companyViewedAt: string | null; decidedAt: string | null; decisionNote: string | null; offer: RequestOffer | null;
  createdAt: string; updatedAt: string; initiatedBy: "student" | "company"; invite: RequestInvite | null; companyId: number; companyName: string; companyLogo: string | null; companyProvince: string;
  placementStatus: PlacementStatus | null; placementSchoolDecision: "pending" | "approved" | "rejected" | null;
};
type LastMessage = { body: string; sender: "student" | "company"; createdAt: string } | null;
export type RequestListItem = RequestSummary & { lastMessage: LastMessage; unread: number };
export type RequestMessage = { id: number; sender: "student" | "company"; body: string; createdAt: string; authorName: string | null };
export type RequestDetail = RequestSummary & { introduction: string; resumeSnapshot: { title: string; data: Record<string, unknown> } | null; shareGpa: boolean; messages: RequestMessage[] };
export type CompanyRequestItem = RequestListItem & { fullName: string; avatarUrl: string | null };
export type CompanyRequestDetail = RequestDetail & {
  /** null khi sinh viên chưa đồng ý trao đổi. */
  fullName: string; email: string | null; phone: string | null; avatarUrl: string | null; academicYearNo: number | null; verifiedBySchool: boolean; gpa: string | null; companyAddress: string | null;
};
export type MyRequests = {
  items: RequestListItem[]; live: number; maxLive: number;
  defaults: { fullName: string; phone: string | null; schoolName: string | null; major: string | null; academicYearNo: number | null; verifiedBySchool: boolean; hasGpa: boolean };
};
export type HostCompany = {
  id: number; name: string; logo: string | null; industry: string; province: string; address: string | null; size: string; website: string | null; description: string;
  internshipMajors: string[]; internshipNote: string | null; openPostings: number; repliedPercent: number | null;
};
export type HostCompanies = { items: HostCompany[]; total: number; page: number; pageSize: number; provinces: string[]; industries: string[] };
export type RequestInput = {
  companyId: number; purpose: RequestPurpose; position: string; thesisTopic: string | null; introduction: string; schoolName: string | null; major: string | null;
  startDate: string; endDate: string; workSchedule: WorkSchedule; daysPerWeek: number | null; resumeId: number | null; shareGpa: boolean; consent: boolean;
};
export type Intake = { open: boolean; majors: string[]; note: string | null };

export const PURPOSE_LABEL: Record<RequestPurpose, string> = { graduation: "Thực tập tốt nghiệp, làm đồ án", course: "Thực tập học phần", other: "Thực tập trải nghiệm" };
export const REQUEST_STATUS_LABEL: Record<RequestStatus, string> = { invited: "Lời mời chờ trả lời", sent: "Đã gửi", discussing: "Đang trao đổi", accepted: "Doanh nghiệp nhận", declined: "Chưa nhận", withdrawn: "Đã rút" };
export const isLive = (status: RequestStatus) => status === "sent" || status === "discussing" || status === "accepted";
/** Đã chọn nơi này và thỏa thuận với trường còn hiệu lực. */
export const isChosen = (r: Pick<RequestSummary, "placementStatus">) => !!r.placementStatus && !["rejected", "cancelled", "transferred"].includes(r.placementStatus);

export const useHostCompanies = (params: { q?: string; province?: string; industry?: string; id?: number; page?: number }, enabled = true) =>
  useQuery({ queryKey: ["v2", "internship-companies", params], queryFn: () => api<HostCompanies>(`/internship-companies${toQuery(params)}`), placeholderData: keepPreviousData, enabled });

export const useMyRequests = (enabled = true) => useAuthed<MyRequests>(["internship-requests", "me"], "/me/internship-requests", enabled);
export const useMyRequest = (publicId: string | null) => useAuthed<RequestDetail>(["internship-requests", "me", publicId], `/me/internship-requests/${publicId}`, !!publicId);
export function useMyRequestActions() {
  const invalidate = useInvalidate();
  const m = <V, R = unknown>(fn: (v: V) => Promise<R>) => useMutation({ mutationFn: fn, onSuccess: () => invalidate("internship-requests", "internships") });
  const post = (path: string, body?: unknown) => api<{ publicId: string }>(`/me/internship-requests${path}`, { method: "POST", body: body ?? {} });
  return {
    send: m((body: RequestInput) => post("", body)),
    message: m((v: { publicId: string; body: string }) => post(`/${v.publicId}/messages`, { body: v.body })),
    respond: m((v: { publicId: string; accept: boolean; note: string | null }) => api<{ status: RequestStatus }>(`/me/internship-requests/${v.publicId}/respond`, { method: "POST", body: { accept: v.accept, note: v.note } })),
    withdraw: m((publicId: string) => post(`/${publicId}/withdraw`)),
    choose: m((publicId: string) => post(`/${publicId}/choose`) as Promise<{ publicId: string; termName: string }>),
  };
}

export type CompanyRequestView = "open" | "invited" | "accepted" | "closed";
export const useCompanyRequests = (companyId: number, view: CompanyRequestView) =>
  useAuthed<{ items: CompanyRequestItem[]; counts: Record<CompanyRequestView | "unseen", number> }>(["internship-requests", "company", companyId, view], `/employer/companies/${companyId}/internship-requests${toQuery({ view })}`, companyId > 0);
export const useCompanyRequest = (publicId: string | null) => useAuthed<CompanyRequestDetail>(["internship-requests", "company-item", publicId], `/employer/internship-requests/${publicId}`, !!publicId);
export const useIntake = (companyId: number) => useAuthed<Intake>(["internship-requests", "intake", companyId], `/employer/companies/${companyId}/internship-intake`, companyId > 0);
export function useCompanyRequestActions(companyId: number) {
  const invalidate = useInvalidate();
  const m = <V, R = unknown>(fn: (v: V) => Promise<R>) => useMutation({ mutationFn: fn, onSuccess: () => invalidate("internship-requests") });
  return {
    message: m((v: { publicId: string; body: string }) => api(`/employer/internship-requests/${v.publicId}/messages`, { method: "POST", body: { body: v.body } })),
    decide: m((v: { publicId: string; body: { decision: "accepted"; note: string | null; offer: RequestOffer } | { decision: "declined"; note: string } }) => api(`/employer/internship-requests/${v.publicId}/decision`, { method: "POST", body: v.body })),
    saveIntake: m((body: Intake) => api(`/employer/companies/${companyId}/internship-intake`, { method: "PUT", body })),
  };
}

// ── Thư mẫu ──────────────────────────────────────────────────────────────────
/** Phần trong ngoặc vuông là chỗ sinh viên phải tự viết; form không cho gửi khi còn sót. */
export const LETTER_BLANK = /\[[^\]]+\]/;
export function letterTemplate(v: {
  fullName: string; schoolName: string | null; major: string | null; academicYearNo: number | null; companyName: string; purpose: RequestPurpose; position: string; thesisTopic: string | null;
  startDate: string; endDate: string;
}): string {
  const who = `Em là ${v.fullName}, sinh viên${v.academicYearNo ? ` năm ${v.academicYearNo}` : ""} ngành ${v.major || "[ngành học]"}, ${v.schoolName || "[tên trường]"}.`;
  const what = v.purpose === "graduation"
    ? `Em cần thực tập để làm đồ án tốt nghiệp${v.thesisTopic ? ` với hướng đề tài "${v.thesisTopic}"` : ""} và mong được thực tập ở mảng ${v.position || "[mảng công việc]"} từ ${formatDay(v.startDate)} đến ${formatDay(v.endDate)}.`
    : `Em mong được ${v.purpose === "course" ? "thực tập học phần" : "thực tập"} ở mảng ${v.position || "[mảng công việc]"} từ ${formatDay(v.startDate)} đến ${formatDay(v.endDate)}.`;
  return [
    `Kính gửi bộ phận tuyển dụng ${v.companyName},`, "", who, what, "",
    "Em đã học và làm: [môn học, kỹ năng hoặc dự án liên quan nhất, kèm link nếu có].",
    "Em chọn công ty vì: [một lý do cụ thể về sản phẩm, lĩnh vực hoặc đội ngũ].",
    ...(v.purpose === "graduation" ? ["Em mong được một anh/chị hướng dẫn về công việc và góp ý cho đề tài. Dữ liệu và thông tin nội bộ em sẽ tuân thủ quy định của công ty."] : []),
    "", "Em sẵn sàng trao đổi thêm hoặc phỏng vấn theo lịch của công ty. Em cảm ơn anh/chị.",
  ].join("\n");
}
