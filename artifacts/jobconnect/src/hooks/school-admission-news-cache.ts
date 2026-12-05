import type { QueryClient } from "@tanstack/react-query";

export const schoolAdmissionNewsListKey = (principalId: string, schoolId: number) =>
  [`/api/schools/${schoolId}/admission-news`, "clerk-principal", principalId] as const;

const isPrivateAdmissionNewsQuery = (query: { queryKey: readonly unknown[] }, principalId: string) => {
  const [endpoint, scope, owner] = query.queryKey;
  return typeof endpoint === "string"
    && /^\/api\/schools\/\d+\/admission-news$/.test(endpoint)
    && scope === "clerk-principal"
    && owner === principalId;
};

export function evictPrincipalAdmissionNews(queryClient: QueryClient, principalId: string) {
  const predicate = (query: { queryKey: readonly unknown[] }) => isPrivateAdmissionNewsQuery(query, principalId);
  const queries = queryClient.getQueryCache().findAll({ predicate });
  void queryClient.cancelQueries({ predicate });
  queries.forEach(query => query.reset());
  queryClient.removeQueries({ predicate });
}

export function evictDeniedAdmissionNewsList(queryClient: QueryClient, principalId: string, schoolId: number) {
  const queryKey = schoolAdmissionNewsListKey(principalId, schoolId);
  const queries = queryClient.getQueryCache().findAll({ queryKey, exact: true });
  void queryClient.cancelQueries({ queryKey, exact: true });
  queries.forEach(query => query.reset());
  queryClient.removeQueries({ queryKey, exact: true });
}