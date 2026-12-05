import { useGetCandidate, getGetCandidateQueryKey, useCreateCandidate, useUpdateCandidate, useGetApplication, getGetApplicationQueryKey, useHealthCheck, useGetCareerFair, getGetCareerFairQueryKey, useCreateCareerFair, useGetRecentJobs, getGetRecentJobsQueryKey, useGetRecentCompanies, getGetRecentCompaniesQueryKey, useGetUpcomingCareerFairs, getGetUpcomingCareerFairsQueryKey } from "@workspace/api-client-react";

export function HooksCatcher() {
  const { data: health } = useHealthCheck();
  const { data: candidate } = useGetCandidate(1, { query: { queryKey: getGetCandidateQueryKey(1), enabled: false } });
  const { data: app } = useGetApplication(1, { query: { queryKey: getGetApplicationQueryKey(1), enabled: false } });
  const { data: fair } = useGetCareerFair(1, { query: { queryKey: getGetCareerFairQueryKey(1), enabled: false } });
  const { data: recentJobs } = useGetRecentJobs({}, { query: { queryKey: getGetRecentJobsQueryKey({}) } });
  const { data: recentCompanies } = useGetRecentCompanies({}, { query: { queryKey: getGetRecentCompaniesQueryKey({}) } });
  const { data: upcomingFairs } = useGetUpcomingCareerFairs({ query: { queryKey: getGetUpcomingCareerFairsQueryKey() } });

  const createCandidate = useCreateCandidate();
  const updateCandidate = useUpdateCandidate();
  const createCareerFair = useCreateCareerFair();

  return <div className="hidden" data-testid="hooks-catcher">Hooks Used</div>;
}
