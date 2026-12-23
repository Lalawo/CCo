/**
 * Tuyển sinh hợp nhất (ADS-11..14): types and hooks for the public school admissions view, the inquiry form,
 * the school's inquiry queue and the student account activation list.
 */
import { useAuth as useClerkAuth } from "@clerk/react";
import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, toQuery } from "./api";
import type { CycleDetails, MethodDetails } from "./admission-editor";

export const INQUIRY_STAGES = ["new", "contacted", "appointment", "applied", "admitted", "enrolled", "dropped"] as const;
export type InquiryStage = (typeof INQUIRY_STAGES)[number];
export const INQUIRY_STAGE_LABEL: Record<InquiryStage, string> = {
  new: "Mới", contacted: "Đã liên hệ", appointment: "Hẹn tư vấn", applied: "Đã nộp hồ sơ", admitted: "Trúng tuyển", enrolled: "Nhập học", dropped: "Không tiếp tục",
};
export const INQUIRY_STAGE_STYLE: Record<InquiryStage, string> = {
  new: "bg-blue-50 text-blue-700", contacted: "bg-amber-50 text-amber-700", appointment: "bg-violet-50 text-violet-700", applied: "bg-sky-50 text-sky-700",
  admitted: "bg-emerald-50 text-emerald-700", enrolled: "bg-emerald-600 text-white", dropped: "bg-slate-100 text-slate-500",
};
export const ASKER_ROLE_LABEL = { student: "Thí sinh", parent: "Phụ huynh", other: "Khác" } as const;
export type AskerRole = keyof typeof ASKER_ROLE_LABEL;

export type PublicCycle = {
  id: string; admissionYear: number; cycleName: string; status: string; sourceUrl: string | null; sourceDate: string | null; verificationStatus: string; publishedAt: string | null;
  startDate: string | null; endDate: string | null; applyUrl: string | null; details: CycleDetails; updatedAt: string;
  methods: { id: string; code: string; name: string; description: string | null; startDate: string | null; endDate: string | null; details: MethodDetails }[];
  quotas: { methodId: string; programId: string; programCode: string; programName: string; combinationCode: string | null; combinations: string[]; quota: number | null; tuitionAmount: number | null; tuitionPeriod: string | null; scholarshipDetails: string | null }[];
  totalQuota: number;
};
export type PublicScore = {
  admissionYear: number; scoreType: "FLOOR" | "CUTOFF"; methodCode: string; methodLabel: string; combinationCode: string | null; score: number | null; scaleMaximum: number;
  programId: string; programName: string; sourceUrl: string | null; sourceTitle: string | null;
};
export type SchoolAdmissions = {
  school: { id: number; name: string; logo: string | null; province: string; website: string | null; contactName: string | null; contactPhone: string | null };
  cycles: PublicCycle[]; scores: PublicScore[]; programs: { id: string; code: string; name: string }[];
};
export type InquiryInput = {
  name: string; phone: string; email?: string | null; askerRole: AskerRole; graduationYear?: number | null; programIds: string[];
  methodCode?: string | null; question: string; consent: boolean; source?: "school_page" | "program_page" | "compare" | "scores" | "other";
};
export type MyInquiry = { publicId: string; schoolId: number; schoolName: string; question: string | null; interest: string | null; stage: InquiryStage; reply: string | null; repliedAt: string | null; createdAt: string };
export type SchoolInquiry = {
  publicId: string; name: string; phone: string; email: string | null; askerRole: AskerRole | null; graduationYear: number | null; interest: string | null; methodCode: string | null;
  question: string | null; source: string | null; stage: InquiryStage; assignedTo: string | null; nextActionAt: string | null; reply: string | null; repliedAt: string | null;
  createdAt: string; hasAccount: boolean; cycleName: string | null;
};
export type StudentAccount = { id: number; studentCode: string; fullName: string; email: string; major: string; inviteSentAt: string | null; activated: boolean };
export type StudentAccountStatus = "all" | "not_invited" | "invited" | "activated";
export type SchoolCycle = {
  id: string; admissionYear: number; cycleName: string; status: string; publishedAt: string | null; verificationStatus: string; sourceUrl: string | null;
  methods: number; quotaRows: number; quota: number; applied: number; admitted: number; enrolled: number; inquiries: number; publishedScores: number;
};
export type LegacySeason = { id: number; name: string; status: string; startDate: string | null; endDate: string | null; quota: number | null; admissionCycleId: string | null };
export type MailDelivery = "sent" | "not_configured" | "failed";

function useSignedIn() {
  const { isLoaded, userId } = useClerkAuth();
  return { ready: isLoaded && !!userId, userId };
}

export type PublicAdmissionSchool = {
  schoolId: number; schoolName: string; schoolLogo: string | null; province: string; cycleName: string; admissionYear: number; startDate: string | null; endDate: string | null; highlights: string[] | null;
  quota: number; programs: number; programNames: string[] | null; tuitionMin: number | null; tuitionMax: number | null; tuitionPeriod: string | null; methods: { code: string; name: string }[];
};
export const usePublicAdmissionSchools = () => useQuery({ queryKey: ["v2", "admissions", "schools"], queryFn: () => api<PublicAdmissionSchool[]>("/admissions/schools"), staleTime: 60_000 });

// ── Public ───────────────────────────────────────────────────────────────────
export const useSchoolAdmissions = (schoolId: number | null) =>
  useQuery({ queryKey: ["v2", "admissions", "school", schoolId], queryFn: () => api<SchoolAdmissions>(`/admissions/schools/${schoolId}`), enabled: !!schoolId, staleTime: 300_000 });

export const useSendInquiry = (schoolId: number) => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: InquiryInput) => api<{ publicId: string; stage: InquiryStage; signedIn: boolean }>(`/admissions/schools/${schoolId}/inquiries`, { method: "POST", body }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["v2", "my-inquiries"] }),
  });
};

export function useMyInquiries() {
  const { ready, userId } = useSignedIn();
  return useQuery({ queryKey: ["v2", "my-inquiries", userId], queryFn: () => api<MyInquiry[]>("/me/admission-inquiries"), enabled: ready, retry: false });
}

// ── School ───────────────────────────────────────────────────────────────────
export function useSchoolInquiries(schoolId: number | null, params: { stage?: InquiryStage; q?: string; page?: number }) {
  const { ready, userId } = useSignedIn();
  return useQuery({
    queryKey: ["v2", "school-inquiries", schoolId, params, userId],
    queryFn: () => api<{ items: SchoolInquiry[]; counts: Partial<Record<InquiryStage, number>>; page: number; pageSize: number }>(`/school/${schoolId}/admission-inquiries${toQuery(params)}`),
    enabled: ready && !!schoolId, retry: false, placeholderData: keepPreviousData,
  });
}

export function useStudentAccounts(schoolId: number | null, params: { status?: StudentAccountStatus; q?: string; page?: number }) {
  const { ready, userId } = useSignedIn();
  return useQuery({
    queryKey: ["v2", "student-accounts", schoolId, params, userId],
    queryFn: () => api<{ items: StudentAccount[]; counts: { total: number; activated: number; invited: number; notInvited: number }; page: number; pageSize: number }>(`/school/${schoolId}/student-accounts${toQuery(params)}`),
    enabled: ready && !!schoolId, retry: false, placeholderData: keepPreviousData,
  });
}

export function useSchoolCycles(schoolId: number | null) {
  const { ready, userId } = useSignedIn();
  return useQuery({
    queryKey: ["v2", "school-cycles", schoolId, userId],
    queryFn: () => api<{ cycles: SchoolCycle[]; legacySeasons: LegacySeason[] }>(`/school/${schoolId}/admission-cycles`),
    enabled: ready && !!schoolId, retry: false,
  });
}

export function useSchoolAdmissionActions(schoolId: number | null) {
  const client = useQueryClient();
  const invalidate = (...keys: string[]) => Promise.all(keys.map((key) => client.invalidateQueries({ queryKey: ["v2", key] })));
  return {
    updateInquiry: useMutation({
      mutationFn: (v: { publicId: string; stage?: InquiryStage; assignedTo?: string | null; nextActionAt?: string | null; reply?: string }) => {
        const { publicId, ...body } = v;
        return api<{ publicId: string; stage: InquiryStage; emailDelivery: MailDelivery | null }>(`/school/${schoolId}/admission-inquiries/${publicId}`, { method: "PATCH", body });
      },
      onSuccess: () => invalidate("school-inquiries", "school-cycles"),
    }),
    invite: useMutation({
      mutationFn: (body: { studentIds?: number[]; allNotInvited?: boolean }) =>
        api<{ invited: number; skippedRecent: number; delivery: Record<MailDelivery, number> }>(`/school/${schoolId}/student-accounts/invite`, { method: "POST", body }),
      onSuccess: () => invalidate("student-accounts"),
    }),
    linkSeason: useMutation({
      mutationFn: (v: { seasonId: number; cycleId: string }) => api<{ linked: boolean; inquiriesMoved: number }>(`/school/${schoolId}/admission-seasons/${v.seasonId}/link`, { method: "POST", body: { cycleId: v.cycleId } }),
      onSuccess: () => invalidate("school-cycles", "school-inquiries"),
    }),
  };
}

export const deliveryNote = (delivery: MailDelivery | null | undefined) =>
  delivery === "sent" ? "Đã gửi email." : delivery === "not_configured" ? "Máy chủ chưa cấu hình gửi email, chỉ gửi thông báo trong ứng dụng." : delivery === "failed" ? "Gửi email không thành công." : "";
