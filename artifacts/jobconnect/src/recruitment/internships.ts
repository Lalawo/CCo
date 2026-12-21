/**
 * Thực tập ba bên (spec INT): typed client for /api/v2/me/internships, /api/v2/school/:id/internship-*,
 * /api/v2/employer/...internship-placements and the public /api/v2/internship-confirmations/:token.
 */
import { useMutation, useQuery } from "@tanstack/react-query";
import { api, toQuery, useAuthed, useInvalidate } from "./api";

export type InternshipRoute = "apply" | "self_arranged" | "school_assigned";
export type TermKind = "course" | "graduation";
export type TermStatus = "draft" | "open" | "closed" | "grading" | "archived";
export type RegistrationStatus = "submitted" | "eligible" | "ineligible" | "placed" | "completed" | "withdrawn";
export type PlacementStatus = "pending" | "confirmed" | "grading" | "completed" | "rejected" | "cancelled" | "transferred";
export type WorkSchedule = "full_time" | "part_time";

export const ROUTE_LABEL: Record<InternshipRoute, string> = { apply: "Ứng tuyển tin trên sàn", self_arranged: "Tự liên hệ nơi thực tập", school_assigned: "Nhờ trường phân bổ" };
export const ROUTE_HINT: Record<InternshipRoute, string> = {
  apply: "Bạn ứng tuyển các tin thực tập. Khi doanh nghiệp chọn bạn, nơi đó tự chuyển về trường duyệt.",
  self_arranged: "Bạn đã có nơi nhận. Khai doanh nghiệp và người hướng dẫn; trường duyệt rồi gửi doanh nghiệp xác nhận.",
  school_assigned: "Bạn chưa tìm được nơi. Trường ghép bạn với doanh nghiệp đối tác nhận sinh viên đợt này.",
};
export const TERM_KIND_LABEL: Record<TermKind, string> = { course: "Thực tập học phần", graduation: "Thực tập tốt nghiệp" };
export const TERM_STATUS_LABEL: Record<TermStatus, string> = { draft: "Bản nháp", open: "Đang mở đăng ký", closed: "Đã đóng đăng ký", grading: "Đang chấm điểm", archived: "Đã lưu trữ" };
export const REGISTRATION_STATUS_LABEL: Record<RegistrationStatus, string> = {
  submitted: "Chờ trường kiểm tra", eligible: "Đủ điều kiện", ineligible: "Chưa đủ điều kiện", placed: "Đã có nơi thực tập", completed: "Hoàn thành", withdrawn: "Đã rút",
};
export const SCHEDULE_LABEL: Record<WorkSchedule, string> = { full_time: "Toàn thời gian", part_time: "Bán thời gian" };

export type Term = {
  publicId: string; name: string; academicYear: string; semester: string | null; kind: TermKind; registrationDeadline: string; startDate: string; endDate: string;
  minWeeks: number; minCredits: number | null; minGpa: number | null; gpaScale: number | null; prerequisiteNote: string | null; allowedRoutes: InternshipRoute[];
  creditCount: number | null; contactName: string | null; contactEmail: string | null; contactPhone: string | null; status: TermStatus;
};
export type Placement = {
  publicId: string; route: InternshipRoute; companyId: number | null; companyName: string; companyTaxCode: string | null; position: string; department: string | null;
  workAddress: string | null; jobDescription: string | null; startDate: string; endDate: string; workSchedule: WorkSchedule; daysPerWeek: number | null; stipendVnd: number | null;
  mentorName: string; mentorTitle: string | null; mentorEmail: string; mentorPhone: string | null; status: PlacementStatus;
  schoolDecision: "pending" | "approved" | "rejected"; schoolDecidedAt: string | null; schoolNote: string | null;
  companyDecision: "pending" | "confirmed" | "declined"; companyDecidedAt: string | null; companySignerName: string | null; companyNote: string | null;
  cancelReason: string | null; createdAt: string;
};
export type Eligibility = { result: "eligible" | "ineligible" | "needs_review"; reasons: string[] };
export type MyInternships = {
  student: { schoolId: number; schoolName: string; studentCode: string; fullName: string; major: string; programName: string | null; cohortName: string | null; className: string | null; gpa: string | null; creditsEarned: number | null; academicYearNo: number | null } | null;
  openTerms: (Term & { schoolName: string; registered: boolean; eligibility: Eligibility })[];
  registrations: { publicId: string; route: InternshipRoute; status: RegistrationStatus; eligibilityNote: string | null; availableFrom: string; availableTo: string; workSchedule: WorkSchedule; daysPerWeek: number | null; shareGpa: boolean; submittedAt: string; term: Term & { schoolName: string }; placements: Placement[] }[];
};
export type PlacementInput = {
  companyId?: number | null; companyName: string; companyTaxCode?: string | null; workAddress: string; position: string; department?: string | null; jobDescription: string;
  startDate: string; endDate: string; workSchedule: WorkSchedule; daysPerWeek?: number | null; stipendVnd?: number | null;
  mentorName: string; mentorTitle?: string | null; mentorEmail: string; mentorPhone?: string | null;
};
export type RegistrationInput = {
  route: InternshipRoute; availableFrom: string; availableTo: string; workSchedule: WorkSchedule; daysPerWeek?: number | null; provinceIds: number[]; remoteOk: boolean;
  resumeId?: number | null; shareGpa: boolean; emergencyContact: { name: string; relation: string; phone: string }; note?: string | null; commitment: boolean;
  placement?: PlacementInput | null;
};

/** Where an agreement is in its life, combining the stored status with today's date. */
export function placementPhase(p: Pick<Placement, "status" | "schoolDecision" | "companyDecision" | "startDate" | "endDate">): { key: string; label: string; tone: "wait" | "ok" | "bad" | "done" } {
  const today = new Date().toISOString().slice(0, 10);
  if (p.status === "pending") {
    if (p.schoolDecision === "pending" && p.companyDecision === "pending") return { key: "school", label: "Chờ trường duyệt", tone: "wait" };
    if (p.schoolDecision === "pending") return { key: "school", label: "Doanh nghiệp đã nhận, chờ trường duyệt", tone: "wait" };
    return { key: "company", label: "Trường đã duyệt, chờ doanh nghiệp xác nhận", tone: "wait" };
  }
  if (p.status === "confirmed") {
    if (today < p.startDate) return { key: "upcoming", label: "Đã xác nhận, sắp bắt đầu", tone: "ok" };
    if (today <= p.endDate) return { key: "active", label: "Đang thực tập", tone: "ok" };
    return { key: "evaluation", label: "Đã kết thúc, chờ đánh giá", tone: "wait" };
  }
  if (p.status === "grading") return { key: "grading", label: "Đang chấm điểm", tone: "wait" };
  if (p.status === "completed") return { key: "completed", label: "Hoàn thành", tone: "done" };
  if (p.status === "rejected") return { key: "rejected", label: p.schoolDecision === "rejected" ? "Trường không duyệt" : "Doanh nghiệp từ chối", tone: "bad" };
  if (p.status === "cancelled") return { key: "cancelled", label: "Đã hủy", tone: "bad" };
  return { key: p.status, label: "Đã chuyển nơi khác", tone: "bad" };
}

// ── Sinh viên ─────────────────────────────────────────────────────────────────
export const useMyInternships = () => useAuthed<MyInternships>(["internships", "me"], "/me/internships");
export function useStudentInternshipActions() {
  const invalidate = useInvalidate();
  const m = <V, R = unknown>(fn: (v: V) => Promise<R>) => useMutation({ mutationFn: fn, onSuccess: () => invalidate("internships", "notifications") });
  return {
    link: m((body: { schoolId: number; studentCode: string; dateOfBirth: string }) => api("/me/student-link", { method: "POST", body })),
    register: m((v: { termPublicId: string; body: RegistrationInput }) => api<{ publicId: string; status: RegistrationStatus }>(`/me/internships/terms/${v.termPublicId}/register`, { method: "POST", body: v.body })),
    declarePlacement: m((v: { registrationPublicId: string; body: PlacementInput }) => api(`/me/internships/registrations/${v.registrationPublicId}/placement`, { method: "POST", body: v.body })),
    withdraw: m((registrationPublicId: string) => api(`/me/internships/registrations/${registrationPublicId}/withdraw`, { method: "POST" })),
  };
}

// ── Nhà trường ────────────────────────────────────────────────────────────────
export type TermTarget = { programId?: string | null; cohortId?: string | null; classId?: string | null; label?: string };
export type GradingWeights = { company: number; advisor: number; report: number; defense: number };
export type SchoolTerm = Term & {
  gradingWeights: GradingWeights; evaluationCriteria: { key: string; label: string; max: number }[]; createdAt: string;
  registrations: number; awaitingCheck: number; placed: number; pendingPlacements: number; targets: TermTarget[];
};
export type TermInput = Omit<Term, "publicId" | "status"> & { gradingWeights: GradingWeights; targets: TermTarget[] };
export type TermOptions = { programs: { id: string; name: string; code: string }[]; cohorts: { id: string; name: string; code: string }[]; classes: { id: string; name: string; code: string }[]; defaultCriteria: { key: string; label: string; max: number }[] };
export type SchoolRegistration = {
  publicId: string; route: InternshipRoute; status: RegistrationStatus; eligibilityNote: string | null; availableFrom: string; availableTo: string; workSchedule: WorkSchedule;
  daysPerWeek: number | null; remoteOk: boolean; shareGpa: boolean; note: string | null; emergencyContact: { name: string; relation: string; phone: string } | null; submittedAt: string;
  provinces: string[]; termPublicId: string; termName: string; fullName: string; email: string; phone: string | null; studentCode: string | null; major: string | null;
  gpa: string | null; creditsEarned: number | null;
  placement: { publicId: string; companyName: string; status: PlacementStatus; schoolDecision: string; companyDecision: string } | null;
};
export type SchoolPlacement = Placement & {
  termPublicId: string; termName: string; termMinWeeks: number; fullName: string; email: string; studentCode: string | null; major: string | null;
  companyVerified: boolean | null; companyIndustry: string | null; lastLinkSentAt: string | null; warnings: string[];
};
export type PlacementView = "queue" | "waiting_company" | "current" | "closed" | "all";

export const useTermOptions = (schoolId: number) => useAuthed<TermOptions>(["internships", "school", schoolId, "options"], `/school/${schoolId}/internship-options`, schoolId > 0);
export const useSchoolTerms = (schoolId: number) => useAuthed<SchoolTerm[]>(["internships", "school", schoolId, "terms"], `/school/${schoolId}/internship-terms`, schoolId > 0);
export const useSchoolRegistrations = (schoolId: number, params: { term?: string; status?: RegistrationStatus; q?: string; page?: number }) =>
  useAuthed<{ items: SchoolRegistration[]; counts: Partial<Record<RegistrationStatus, number>> }>(["internships", "school", schoolId, "registrations", params], `/school/${schoolId}/internship-registrations${toQuery(params)}`, schoolId > 0);
export const useSchoolPlacements = (schoolId: number, params: { term?: string; view: PlacementView; page?: number }) =>
  useAuthed<{ items: SchoolPlacement[]; counts: Partial<Record<PlacementView, number>> }>(["internships", "school", schoolId, "placements", params], `/school/${schoolId}/internship-placements${toQuery(params)}`, schoolId > 0);

export function useSchoolInternshipActions(schoolId: number) {
  const invalidate = useInvalidate();
  const m = <V, R = unknown>(fn: (v: V) => Promise<R>) => useMutation({ mutationFn: fn, onSuccess: () => invalidate("internships") });
  const base = `/school/${schoolId}`;
  return {
    createTerm: m((body: TermInput) => api<{ publicId: string }>(`${base}/internship-terms`, { method: "POST", body })),
    updateTerm: m((v: { publicId: string; body: TermInput }) => api(`${base}/internship-terms/${v.publicId}`, { method: "PUT", body: v.body })),
    setTermStatus: m((v: { publicId: string; status: TermStatus }) => api(`${base}/internship-terms/${v.publicId}/status`, { method: "POST", body: { status: v.status } })),
    decideEligibility: m((v: { publicId: string; decision: "eligible" | "ineligible"; note?: string | null }) => api(`${base}/internship-registrations/${v.publicId}/eligibility`, { method: "POST", body: { decision: v.decision, note: v.note } })),
    decidePlacement: m((v: { publicId: string; decision: "approved" | "rejected"; note?: string | null }) =>
      api<{ status: PlacementStatus; confirmationUrl: string | null; emailDelivery: "sent" | "not_configured" | "failed" | null }>(`${base}/internship-placements/${v.publicId}/decision`, { method: "POST", body: { decision: v.decision, note: v.note } })),
    newLink: m((publicId: string) => api<{ confirmationUrl: string; emailDelivery: "sent" | "not_configured" | "failed" }>(`${base}/internship-placements/${publicId}/confirmation-link`, { method: "POST" })),
    cancelPlacement: m((v: { publicId: string; reason: string }) => api(`${base}/internship-placements/${v.publicId}/cancel`, { method: "POST", body: { reason: v.reason } })),
  };
}

// ── Doanh nghiệp ──────────────────────────────────────────────────────────────
export type CompanyPlacement = Placement & {
  termName: string; termKind: TermKind; termMinWeeks: number; schoolName: string; schoolContactName: string | null; schoolContactEmail: string | null; schoolContactPhone: string | null;
  fullName: string; email: string; phone: string | null; major: string | null; academicYearNo: number | null; shareGpa: boolean; gpa: string | null;
};
export type CompanyDecisionInput = {
  decision: "confirmed" | "declined"; note?: string | null; startDate?: string; endDate?: string; workSchedule?: WorkSchedule; daysPerWeek?: number | null;
  stipendVnd?: number | null; workAddress?: string; mentorName?: string; mentorTitle?: string | null; mentorPhone?: string | null;
};
export const useCompanyPlacements = (companyId: number, view: "requests" | "current" | "closed") =>
  useAuthed<{ items: CompanyPlacement[]; counts: Partial<Record<"requests" | "current" | "closed", number>> }>(["internships", "company", companyId, view], `/employer/companies/${companyId}/internship-placements${toQuery({ view })}`, companyId > 0);
export function useCompanyInternshipActions() {
  const invalidate = useInvalidate();
  return useMutation({
    mutationFn: (v: { publicId: string; body: CompanyDecisionInput }) => api(`/employer/internship-placements/${v.publicId}/decision`, { method: "POST", body: v.body }),
    onSuccess: () => invalidate("internships"),
  });
}

// ── Người hướng dẫn (không cần tài khoản) ─────────────────────────────────────
export type ConfirmationRequest = {
  studentName: string; schoolName: string; termName: string; termKind: TermKind; termMinWeeks: number; contactName: string | null; contactEmail: string | null; contactPhone: string | null;
  major: string | null; academicYearNo: number | null; expiresAt: string; companyName: string; position: string; department: string | null; workAddress: string | null;
  jobDescription: string | null; startDate: string; endDate: string; workSchedule: WorkSchedule; daysPerWeek: number | null; stipendVnd: number | null;
  mentorName: string; mentorTitle: string | null; mentorEmail: string; mentorPhone: string | null;
};
export const useConfirmationRequest = (token: string) =>
  useQuery({ queryKey: ["v2", "internship-confirmation", token], queryFn: () => api<ConfirmationRequest>(`/internship-confirmations/${encodeURIComponent(token)}`), retry: false, enabled: !!token });
export const useConfirmationAnswer = (token: string) =>
  useMutation({ mutationFn: (body: CompanyDecisionInput & { signerName: string; signerTitle: string; authority: boolean }) => api<{ status: PlacementStatus }>(`/internship-confirmations/${encodeURIComponent(token)}`, { method: "POST", body }) });

export const formatVnd = (n: number | null | undefined) => (n == null ? "Không có" : n === 0 ? "Không có" : `${new Intl.NumberFormat("vi-VN").format(n)} ₫/tháng`);
export const formatDay = (iso: string | null | undefined) => (iso ? iso.slice(0, 10).split("-").reverse().join("/") : "—");
export const weeksBetween = (from: string, to: string) => Math.max(0, Math.floor((Date.parse(to) - Date.parse(from)) / 86_400_000 / 7));
