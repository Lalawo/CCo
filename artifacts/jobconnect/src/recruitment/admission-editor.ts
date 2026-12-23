/** Bàn làm việc tuyển sinh của trường (ADS-15..19): kiểu dữ liệu và lệnh gọi máy chủ. */
import { useAuth as useClerkAuth } from "@clerk/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, toQuery } from "./api";
import type { PublicCycle, PublicScore } from "./admissions";

export type Milestone = { label: string; date?: string | null; endDate?: string | null; note?: string };
export type CycleDetails = {
  intro?: string; highlights?: string[]; audience?: string; sourcingArea?: string; tieBreak?: string; conversionRule?: string; priorityPolicy?: string; scholarships?: string;
  hotline?: string; email?: string; address?: string; milestones?: Milestone[]; documents?: { name: string; note?: string; required?: boolean }[]; faqs?: { q: string; a: string }[];
};
export type MethodDetails = {
  conditions?: string; threshold?: string; documents?: string; scaleMaximum?: number; scoringBasis?: string; bonusPolicy?: string; components?: { label: string; weight: number }[];
};
export type MethodDraft = { id?: string; code: string; name: string; description: string | null; startDate: string | null; endDate: string | null; details: MethodDetails };
export type QuotaDraft = {
  id?: string; programId: string; methodId: string; quota: number | null; combinations: string[]; tuitionAmount: number | null; tuitionPeriod: string | null; scholarshipDetails: string | null;
};
export type EditorProgram = { id: string; code: string; name: string; degreeLevel: string };
export type EditorCycle = {
  id: string; cycleName: string; admissionYear: number; startDate: string | null; endDate: string | null; applyUrl: string | null; sourceUrl: string | null;
  details: CycleDetails; isPublic: boolean; publishedAt: string | null; updatedAt: string;
};
export type EditorPayload = { cycle: EditorCycle; methods: (MethodDraft & { id: string })[]; quotas: (QuotaDraft & { id: string })[]; issues: string[] };
export type EditorScore = {
  id: string; programId: string; programCode: string; programName: string; admissionYear: number; scoreType: "FLOOR" | "CUTOFF"; methodCode: string; methodLabel: string; combinationCode: string | null;
  scaleMaximum: number; scoringBasis: string; score: number | null; status: "UNVERIFIED" | "NOT_PUBLISHED" | "PUBLISHED" | "RETRACTED";
  sourceUrl: string | null; sourceTitle: string | null; sourceDate: string | null; sourceExcerpt: string | null; notes: string | null; hostStatus: "pending" | "active" | "disabled" | null;
};
export type ScoreBatch = {
  admissionYear: number; scoreType: "FLOOR" | "CUTOFF"; methodCode: string; methodLabel: string; scaleMaximum: number; scoringBasis: string; cycleId?: string | null;
  source?: { url: string; title: string; date: string; excerpt: string } | null; rows: { programId: string; combinationCode?: string | null; score: number }[];
};

const useReady = () => {
  const { isLoaded, userId } = useClerkAuth();
  return { ready: isLoaded && !!userId, userId };
};

export function useEditorPrograms(schoolId: number) {
  const { ready, userId } = useReady();
  return useQuery({ queryKey: ["v2", "adm-programs", schoolId, userId], queryFn: () => api<EditorProgram[]>(`/school/${schoolId}/admission-editor/programs`), enabled: ready && schoolId > 0, retry: false });
}
export function useEditorCycle(schoolId: number, cycleId: string) {
  const { ready, userId } = useReady();
  return useQuery({
    queryKey: ["v2", "adm-cycle", schoolId, cycleId, userId], queryFn: () => api<EditorPayload>(`/school/${schoolId}/admission-editor/cycles/${cycleId}`),
    enabled: ready && schoolId > 0, retry: false, refetchOnWindowFocus: false,
  });
}
export function useEditorScores(schoolId: number, year?: number) {
  const { ready, userId } = useReady();
  return useQuery({
    queryKey: ["v2", "adm-scores", schoolId, year ?? "all", userId], queryFn: () => api<{ rows: EditorScore[]; years: number[] }>(`/school/${schoolId}/admission-editor/scores${toQuery({ year })}`),
    enabled: ready && schoolId > 0, retry: false,
  });
}

export function useEditorActions(schoolId: number) {
  const client = useQueryClient();
  const { userId } = useReady();
  const root = `/school/${schoolId}/admission-editor`;
  const refresh = (...keys: string[]) => Promise.all(keys.map((k) => client.invalidateQueries({ queryKey: ["v2", k] })));
  const keep = (data: EditorPayload) => {
    client.setQueryData(["v2", "adm-cycle", schoolId, data.cycle.id, userId], data);
    void refresh("school-cycles", "admissions");
  };
  return {
    createCycle: useMutation({
      mutationFn: (body: { cycleName: string; admissionYear: number; details?: CycleDetails; methods?: MethodDraft[]; copyFrom?: string }) => api<EditorPayload>(`${root}/cycles`, { method: "POST", body }),
      onSuccess: keep,
    }),
    saveCycle: useMutation({
      mutationFn: ({ id, ...body }: { id: string } & Partial<Pick<EditorCycle, "cycleName" | "admissionYear" | "startDate" | "endDate" | "applyUrl" | "sourceUrl" | "details">>) =>
        api<EditorPayload>(`${root}/cycles/${id}`, { method: "PATCH", body }),
      onSuccess: keep,
    }),
    saveMethods: useMutation({ mutationFn: ({ id, methods }: { id: string; methods: MethodDraft[] }) => api<EditorPayload>(`${root}/cycles/${id}/methods`, { method: "PUT", body: { methods } }), onSuccess: keep }),
    saveQuotas: useMutation({ mutationFn: ({ id, rows }: { id: string; rows: QuotaDraft[] }) => api<EditorPayload>(`${root}/cycles/${id}/quotas`, { method: "PUT", body: { rows } }), onSuccess: keep }),
    publish: useMutation({ mutationFn: ({ id, publish }: { id: string; publish: boolean }) => api<EditorPayload>(`${root}/cycles/${id}/publish`, { method: "POST", body: { publish } }), onSuccess: keep }),
    removeCycle: useMutation({ mutationFn: (id: string) => api<{ deleted: true }>(`${root}/cycles/${id}`, { method: "DELETE" }), onSuccess: () => refresh("school-cycles") }),
    addPrograms: useMutation({
      mutationFn: (items: { code: string; name: string; degreeLevel?: string }[]) => api<{ created: number; skipped: number }>(`${root}/programs`, { method: "POST", body: { items } }),
      onSuccess: () => refresh("adm-programs", "admissions"),
    }),
    saveScores: useMutation({
      mutationFn: (body: ScoreBatch) => api<{ created: number; updated: number; unchanged: number; hostStatus: EditorScore["hostStatus"] }>(`${root}/scores`, { method: "PUT", body }),
      onSuccess: () => refresh("adm-scores", "school-cycles", "admissions"),
    }),
    removeScore: useMutation({ mutationFn: (id: string) => api<{ deleted: true }>(`${root}/scores/${id}`, { method: "DELETE" }), onSuccess: () => refresh("adm-scores", "school-cycles") }),
  };
}

/** Bản nháp của trường trình bày đúng như trang công khai, để xem trước không khác bản thật. */
export function asPublicCycle({ cycle, methods, quotas }: EditorPayload, programs: EditorProgram[]): PublicCycle {
  const byId = new Map(programs.map((p) => [p.id, p]));
  return {
    id: cycle.id, admissionYear: cycle.admissionYear, cycleName: cycle.cycleName, status: cycle.isPublic ? "open" : "draft", sourceUrl: cycle.sourceUrl, sourceDate: null, verificationStatus: "unverified",
    publishedAt: cycle.publishedAt, startDate: cycle.startDate, endDate: cycle.endDate, applyUrl: cycle.applyUrl, details: cycle.details, updatedAt: cycle.updatedAt,
    methods, quotas: quotas.map((q) => ({ ...q, combinationCode: null, programCode: byId.get(q.programId)?.code ?? "", programName: byId.get(q.programId)?.name ?? "Ngành đã ẩn" })),
    totalQuota: quotas.reduce((a, q) => a + (q.quota ?? 0), 0),
  };
}
export const publishedOnly = (rows: EditorScore[]): PublicScore[] => rows.filter((r) => r.status === "PUBLISHED");
