import { useQueryClient } from "@tanstack/react-query";
import {
  useListAdmissionScores, useCompareAdmissionCutoffs, useListSchoolAdmissionScores,
  useCreateSchoolAdmissionScore, useUpdateSchoolAdmissionScore, useDeleteSchoolAdmissionScore, useReviewSchoolAdmissionScore,
  getListAdmissionScoresQueryKey, getCompareAdmissionCutoffsQueryKey, getListSchoolAdmissionScoresQueryKey,
  useListSchoolAdmissionSourceHosts, useCreateSchoolAdmissionSourceHost, useReviewSchoolAdmissionSourceHost,
  getListSchoolAdmissionSourceHostsQueryKey,
  type AdmissionScore, type AdmissionSourceHost, type AdmissionSourceHostInput,
  type ListAdmissionScoresParams, type ListSchoolAdmissionScoresParams,
} from "@workspace/api-client-react";

export type { AdmissionScore };
export type ScoreType = "FLOOR" | "CUTOFF";

export const usePublicScores = (params: ListAdmissionScoresParams) =>
  useListAdmissionScores(params, { query: { queryKey: getListAdmissionScoresQueryKey(params) } });
export const useCompareScores = (ids: string[]) => {
  const params = { ids: ids.join(",") };
  return useCompareAdmissionCutoffs(params, { query: { enabled: ids.length >= 2 && ids.length <= 4, queryKey: getCompareAdmissionCutoffsQueryKey(params) } });
};
export const useEditorScores = (schoolId: number, params: ListSchoolAdmissionScoresParams) =>
  useListSchoolAdmissionScores(schoolId, params, { query: { enabled: schoolId > 0, retry: false, queryKey: getListSchoolAdmissionScoresQueryKey(schoolId, params) } });
export const useSchoolAdmissionSourceHosts = (schoolId: number) =>
  useListSchoolAdmissionSourceHosts(schoolId, { query: { enabled: schoolId > 0, retry: false, queryKey: getListSchoolAdmissionSourceHostsQueryKey(schoolId) } });
export type { AdmissionSourceHost, AdmissionSourceHostInput };
export function useAdmissionSourceHostMutations() {
  const qc = useQueryClient();
  const onSuccess = () => qc.invalidateQueries();
  const opt = { mutation: { onSuccess } };
  return {
    create: useCreateSchoolAdmissionSourceHost(opt),
    review: useReviewSchoolAdmissionSourceHost(opt),
  };
}
export function useScoreMutations() {
  const qc = useQueryClient();
  const onSuccess = () => qc.invalidateQueries();
  const opt = { mutation: { onSuccess } };
  return { create: useCreateSchoolAdmissionScore(opt), update: useUpdateSchoolAdmissionScore(opt), remove: useDeleteSchoolAdmissionScore(opt), review: useReviewSchoolAdmissionScore(opt) };
}
