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

export const ROUTE_LABEL: Record<InternshipRoute, string> = { apply: "Ứng tuyển hoặc xin thực tập trên CareerConnect", self_arranged: "Đã tự liên hệ được nơi thực tập", school_assigned: "Nhờ trường phân bổ" };
export const ROUTE_HINT: Record<InternshipRoute, string> = {
  apply: "Bạn chưa có nơi nhận. Ứng tuyển tin thực tập hoặc gửi đề nghị cho doanh nghiệp; nơi nhận bạn được chuyển về trường duyệt.",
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

// ═════════════════════════════════════════════════════════════════════════════
// Đợt 2: nhật ký, đánh giá, điểm, chỉ tiêu và phân bổ, giấy tờ
// ═════════════════════════════════════════════════════════════════════════════
export type HireRecommendation = "yes" | "maybe" | "no";
export const HIRE_LABEL: Record<HireRecommendation, string> = { yes: "Có, muốn tuyển", maybe: "Có thể", no: "Không" };
export type Criterion = { key: string; label: string; max: number };
export type Weeks = { total: number; completed: number; current: number; missing: number[]; late: number[] };
export type InternshipLog = { weekNo: number; tasks: string; outcomes: string | null; issues: string | null; hours: number | null; submittedAt: string; mentorStatus: "pending" | "acknowledged" | "commented"; mentorComment: string | null; mentorAt: string | null };
export type GradeView = { companyScore: number | null; advisorScore: number | null; reportScore: number | null; defenseScore: number | null; finalScore: number; letterGrade: string; gradedAt?: string; publishedAt: string | null };
export type EvaluationView = { criteriaScores: Record<string, number>; score: number; absentDays: number; comment: string | null; hireRecommendation: HireRecommendation | null; evaluatorName: string; submittedAt: string };
export type PlacementWork = {
  publicId: string; status: PlacementStatus; companyName: string; position: string; startDate: string; endDate: string; schoolName: string; termName: string; termKind: TermKind;
  termStatus: TermStatus; gradingWeights: GradingWeights; criteria: Criterion[]; mentorName: string; mentorTitle: string | null; advisorName: string | null; advisorEmail: string | null;
  weeks: Weeks; logs: InternshipLog[]; report: { url: string | null; summary: string | null; submittedAt: string } | null;
  evaluation: EvaluationView | { submitted: true } | null; grade: GradeView | null;
};
export const isFullEvaluation = (e: PlacementWork["evaluation"]): e is EvaluationView => !!e && "score" in e;
export type LogInput = { tasks: string; outcomes?: string | null; issues?: string | null; hours?: number | null };
export type EvaluationInput = { criteriaScores: Record<string, number>; absentDays: number; comment?: string | null; hireRecommendation: HireRecommendation };

// Sinh viên
export const useMyPlacementWork = (publicId: string | null) => useAuthed<PlacementWork>(["internships", "work", publicId], `/me/internship-placements/${publicId}`, !!publicId);
export function useStudentWorkActions(publicId: string) {
  const invalidate = useInvalidate();
  const done = { onSuccess: () => invalidate("internships") };
  return {
    saveLog: useMutation({ mutationFn: (v: { weekNo: number; body: LogInput }) => api(`/me/internship-placements/${publicId}/logs/${v.weekNo}`, { method: "PUT", body: v.body }), ...done }),
    submitReport: useMutation({ mutationFn: (body: { reportUrl: string; summary: string }) => api(`/me/internship-placements/${publicId}/report`, { method: "POST", body }), ...done }),
  };
}

// Nhà trường
export type GradebookRow = SchoolPlacement & {
  advisorName: string | null; advisorEmail: string | null; reportUrl: string | null; reportSubmittedAt: string | null; evaluationScore: number | null; hireRecommendation: HireRecommendation | null;
  weeks: Weeks; evaluationLinkSentAt: string | null; grade: GradeView | null;
};
export type Gradebook = { term: { publicId: string; name: string; status: TermStatus; gradingWeights: GradingWeights }; items: GradebookRow[] };
export const useSchoolPlacementWork = (schoolId: number, publicId: string | null) =>
  useAuthed<PlacementWork>(["internships", "school", schoolId, "work", publicId], `/school/${schoolId}/internship-placements/${publicId}/detail`, schoolId > 0 && !!publicId);
export const useGradebook = (schoolId: number, term: string) =>
  useAuthed<Gradebook>(["internships", "school", schoolId, "grades", term], `/school/${schoolId}/internship-grades${toQuery({ term })}`, schoolId > 0 && !!term);
export type Offer = {
  publicId: string; companyId?: number; companyName?: string; companyVerified?: boolean; position: string; description: string | null; majors: string[]; slots: number; filled: number;
  workAddress: string | null; startDate: string; endDate: string; workSchedule: WorkSchedule; daysPerWeek: number | null; stipendVnd: number | null;
  mentorName: string; mentorTitle: string | null; mentorEmail?: string; mentorPhone?: string | null; status: "open" | "closed" | "withdrawn";
  termPublicId?: string; termName?: string; termKind?: TermKind; schoolName?: string; createdAt?: string;
};
export type AllocationCandidate = { publicId: string; fullName: string; studentCode: string | null; major: string | null; gpa: string | null; availableFrom: string; availableTo: string; workSchedule: WorkSchedule; daysPerWeek: number | null; remoteOk: boolean; note: string | null };
export type Allocation = {
  term: { publicId: string; name: string; status: TermStatus }; offers: Offer[]; candidates: AllocationCandidate[];
  suggestions: { offerPublicId: string; matches: { registrationPublicId?: string; tier: "strong" | "good" | "possible"; rank: number; reasons: string[]; gaps: string[] }[] }[];
};
export const useAllocation = (schoolId: number, term: string) =>
  useAuthed<Allocation>(["internships", "school", schoolId, "allocation", term], `/school/${schoolId}/internship-allocation${toQuery({ term })}`, schoolId > 0 && !!term);
export function useSchoolWorkActions(schoolId: number) {
  const invalidate = useInvalidate();
  const m = <V, R = unknown>(fn: (v: V) => Promise<R>) => useMutation({ mutationFn: fn, onSuccess: () => invalidate("internships") });
  const base = `/school/${schoolId}`;
  return {
    setAdvisor: m((v: { publicId: string; advisorName: string; advisorEmail: string | null }) => api(`${base}/internship-placements/${v.publicId}/advisor`, { method: "POST", body: { advisorName: v.advisorName, advisorEmail: v.advisorEmail } })),
    evaluationLink: m((publicId: string) => api<{ evaluationUrl: string; emailDelivery: "sent" | "not_configured" | "failed" }>(`${base}/internship-placements/${publicId}/evaluation-link`, { method: "POST" })),
    grade: m((v: { publicId: string; advisorScore: number | null; reportScore: number | null; defenseScore: number | null }) =>
      api<{ finalScore: number; letterGrade: string }>(`${base}/internship-placements/${v.publicId}/grade`, { method: "PUT", body: { advisorScore: v.advisorScore, reportScore: v.reportScore, defenseScore: v.defenseScore } })),
    publish: m((termPublicId: string) => api<{ published: number; stillOpen: number }>(`${base}/internship-terms/${termPublicId}/publish-grades`, { method: "POST" })),
    remind: m((termPublicId: string) => api<{ lateLogs: number; evaluationLinks: number }>(`${base}/internship-terms/${termPublicId}/remind`, { method: "POST" })),
    allocate: m((v: { registrationPublicId: string; offerPublicId: string }) => api<{ placementPublicId: string; confirmationUrl: string; emailDelivery: "sent" | "not_configured" | "failed" }>(`${base}/internship-allocation`, { method: "POST", body: v })),
  };
}

// Doanh nghiệp
export type PartnerTerm = { publicId: string; name: string; kind: TermKind; academicYear: string; startDate: string; endDate: string; minWeeks: number; registrationDeadline: string; status: TermStatus; schoolName: string; contactName: string | null; contactEmail: string | null };
export type OfferInput = {
  termPublicId: string; position: string; description?: string | null; majors: string[]; slots: number; workAddress: string; startDate: string; endDate: string;
  workSchedule: WorkSchedule; daysPerWeek?: number | null; stipendVnd?: number | null; mentorName: string; mentorTitle?: string | null; mentorEmail: string; mentorPhone?: string | null;
};
export const usePartnerTerms = (q: string) => useAuthed<PartnerTerm[]>(["internships", "partner-terms", q], `/employer/internship-terms${toQuery({ q: q || undefined })}`);
export const useCompanyOffers = (companyId: number) => useAuthed<Offer[]>(["internships", "company", companyId, "offers"], `/employer/companies/${companyId}/internship-offers`, companyId > 0);
export const useCompanyPlacementWork = (publicId: string | null) => useAuthed<PlacementWork>(["internships", "company-work", publicId], `/employer/internship-placements/${publicId}/detail`, !!publicId);
export function useCompanyWorkActions(companyId: number) {
  const invalidate = useInvalidate();
  const m = <V, R = unknown>(fn: (v: V) => Promise<R>) => useMutation({ mutationFn: fn, onSuccess: () => invalidate("internships") });
  return {
    createOffer: m((body: OfferInput) => api<{ publicId: string }>(`/employer/companies/${companyId}/internship-offers`, { method: "POST", body })),
    setOfferStatus: m((v: { publicId: string; status: "open" | "closed" | "withdrawn" }) => api(`/employer/internship-offers/${v.publicId}/status`, { method: "POST", body: { status: v.status } })),
    reviewLog: m((v: { publicId: string; weekNo: number; comment: string | null }) => api(`/employer/internship-placements/${v.publicId}/logs/${v.weekNo}/review`, { method: "POST", body: { comment: v.comment } })),
    evaluate: m((v: { publicId: string; body: EvaluationInput }) => api<{ score: number }>(`/employer/internship-placements/${v.publicId}/evaluation`, { method: "POST", body: v.body })),
  };
}

// Người hướng dẫn qua link
export type EvaluationRequest = PlacementWork & { studentName: string; expiresAt: string };
export const useEvaluationRequest = (token: string) =>
  useQuery({ queryKey: ["v2", "internship-evaluation", token], queryFn: () => api<EvaluationRequest>(`/internship-evaluations/${encodeURIComponent(token)}`), retry: false, enabled: !!token });
export const useEvaluationAnswer = (token: string) =>
  useMutation({ mutationFn: (body: EvaluationInput & { evaluatorName: string }) => api<{ score: number }>(`/internship-evaluations/${encodeURIComponent(token)}`, { method: "POST", body }) });

// Giấy tờ
export type InternshipDocumentData = {
  studentName: string; studentCode: string | null; major: string | null; className: string | null; dateOfBirth: string | null; schoolName: string; schoolAddress: string | null; schoolLogo: string | null;
  termName: string; termKind: TermKind; academicYear: string; contactName: string | null; contactEmail: string | null; contactPhone: string | null; criteria: Criterion[];
  companyName: string; companyTaxCode: string | null; position: string; department: string | null; workAddress: string | null; startDate: string; endDate: string;
  workSchedule: WorkSchedule; daysPerWeek: number | null; mentorName: string; mentorTitle: string | null; advisorName: string | null; status: PlacementStatus;
  companyDecision: string; companySignerName: string | null; companySignerTitle: string | null; companyDecidedAt: string | null; schoolDecidedAt: string | null;
  evaluation: { criteriaScores: Record<string, number>; score: number; absentDays: number; comment: string | null; evaluatorName: string; submittedAt: string } | null;
};
export const useInternshipDocument = (publicId: string) => useAuthed<InternshipDocumentData>(["internships", "document", publicId], `/internship-documents/${publicId}`, !!publicId);
export const documentHref = (publicId: string, kind: "gioi-thieu" | "tiep-nhan" | "danh-gia") => `/thuc-tap/giay-to/${publicId}?loai=${kind}`;
