import { keepPreviousData, useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { api, toQuery, type JobFunctionGroup } from "./api";

/** Public company directory (/api/v2/companies): filters are ids from the shared catalogues. */
export type CompanyFilters = { q?: string; provinceIds?: number[]; functionIds?: number[]; industry?: string };
export type CompanySummary = {
  id: number; name: string; logo: string | null; coverImage: string | null; description: string; size: string;
  industry: string; subIndustry: string | null; province: string; verified: boolean;
  openPostings: number;
  /** Open postings in the picked Ngành nghề; null when none is picked. */
  matchedPostings: number | null;
};
export type CompanyFacets = { groups: JobFunctionGroup[]; provinces: { id: number; name: string; count: number }[] };
type CompanyPage = { items: CompanySummary[]; total: number; page: number; pageSize: number };

const PAGE_SIZE = 24;

export const useCompanySearch = (filters: CompanyFilters) => useInfiniteQuery({
  queryKey: ["v2", "companies", filters],
  initialPageParam: 1,
  queryFn: ({ pageParam }) => api<CompanyPage>(`/companies${toQuery({ ...filters, page: pageParam, pageSize: PAGE_SIZE })}`),
  getNextPageParam: (last) => (last.items.length < last.pageSize ? undefined : last.page + 1),
  placeholderData: keepPreviousData,
});
export const useCompanyFacets = (filters: CompanyFilters) =>
  useQuery({ queryKey: ["v2", "company-facets", filters], queryFn: () => api<CompanyFacets>(`/companies/facets${toQuery(filters)}`), placeholderData: keepPreviousData, staleTime: 60_000 });
export const useHiringCompanies = () =>
  useQuery({ queryKey: ["v2", "companies-hiring"], queryFn: () => api<CompanyPage>("/companies?sort=hiring&pageSize=8"), staleTime: 60_000 });
export const useCompaniesInIndustry = (industry: string | undefined) =>
  useQuery({ queryKey: ["v2", "companies-industry", industry], queryFn: () => api<CompanyPage>(`/companies${toQuery({ industry, pageSize: 6 })}`), enabled: !!industry });
