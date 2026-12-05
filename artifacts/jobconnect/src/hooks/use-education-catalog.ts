import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

export type EducationUnit = { id: string; schoolId: number; unitCode: string; unitName: string; unitType: string; status: string };
export type EducationProgram = {
  id: string; schoolId: number; programCode: string; programName: string; unitId: string | null;
  campusId: string | null; parentProgramId: string | null; hierarchyLevel: number; catalogCode: string | null;
  programVersion: string; effectiveFrom: string | null; effectiveTo: string | null;
  sourceUrl: string | null; sourceDate: string | null; verificationStatus: string;
  fieldName: string | null; degreeLevel: string; status: string;
};
export type EducationCycle = { id: string; schoolId: number; admissionYear: number; cycleName: string; status: string; source: string | null; sourceUrl: string | null; sourceDate: string | null; verificationStatus: string };
export type EducationMethod = { id: string; admissionCycleId: string; methodCode: string; methodName: string; description: string | null; sourceUrl: string | null; sourceDate: string | null; verificationStatus: string };
export type EducationQuota = {
  id: string; admissionCycleId: string; programId: string; methodId: string; quota: number | null;
  minimumScore: string | null; thresholdType: string | null; combinationCode: string | null;
  publicationScope: string | null; tuitionAmount: string | null; tuitionPeriod: string | null;
  scholarshipDetails: string | null; sourceUrl: string | null; sourceTitle: string | null;
  sourceDate: string | null; sourceExcerpt: string | null; verificationStatus: string; reviewStatus: string;
};
export type EducationCampus = { id: string; name: string; code: string | null };
export type EducationOverview = {
  school: { id: number; code: string | null; name: string; province: string };
  counts: { units: number; programs: number; cycles: number; quotas: number };
};

export async function educationJson<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api/education${path}`, {
    credentials: "same-origin",
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    throw new Error(body.error || `Yêu cầu thất bại (${response.status})`);
  }
  return response.json() as Promise<T>;
}

const root = (schoolId: number) => `/schools/${schoolId}`;
const key = (schoolId: number, section: string, cycleId?: string) =>
  ["education", schoolId, section, cycleId ?? ""] as const;

export function useEducationOverview(schoolId: number) {
  return useQuery({
    queryKey: key(schoolId, "overview"),
    queryFn: () => educationJson<EducationOverview>(`${root(schoolId)}/overview`),
    enabled: Number.isSafeInteger(schoolId) && schoolId > 0,
  });
}
export function useEducationUnits(schoolId: number) {
  return useQuery({
    queryKey: key(schoolId, "units"),
    queryFn: () => educationJson<EducationUnit[]>(`${root(schoolId)}/units`),
    enabled: schoolId > 0,
  });
}
export function useEducationPrograms(schoolId: number) {
  return useQuery({
    queryKey: key(schoolId, "programs"),
    queryFn: () => educationJson<EducationProgram[]>(`${root(schoolId)}/programs`),
    enabled: schoolId > 0,
  });
}
export function useEducationCycles(schoolId: number) {
  return useQuery({
    queryKey: key(schoolId, "cycles"),
    queryFn: () => educationJson<EducationCycle[]>(`${root(schoolId)}/cycles`),
    enabled: schoolId > 0,
  });
}
export function useEducationMethods(schoolId: number, cycleId?: string) {
  return useQuery({
    queryKey: key(schoolId, "methods", cycleId),
    queryFn: () => educationJson<EducationMethod[]>(`${root(schoolId)}/cycles/${cycleId}/methods`),
    enabled: schoolId > 0 && !!cycleId,
  });
}
export function useEducationQuotas(schoolId: number, cycleId?: string) {
  return useQuery({
    queryKey: key(schoolId, "quotas", cycleId),
    queryFn: () => educationJson<EducationQuota[]>(`${root(schoolId)}/cycles/${cycleId}/quotas`),
    enabled: schoolId > 0 && !!cycleId,
  });
}
export function useEducationCreate<TInput, TOutput = unknown>(schoolId: number, path: string) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: TInput) => educationJson<TOutput>(`${root(schoolId)}${path}`, {
      method: "POST",
      body: JSON.stringify(body),
    }),
    onSuccess: async () => {
      await client.invalidateQueries({ queryKey: ["education", schoolId] });
    },
  });
}