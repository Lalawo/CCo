import { useQuery } from "@tanstack/react-query";

export type JobIndustry = {
  id: number;
  label: string;
  slug: string;
  active: boolean;
  sortOrder: number;
  count: number;
};

async function fetchIndustries(includeInactive: boolean): Promise<JobIndustry[]> {
  const response = await fetch(`/api/job-industries${includeInactive ? "?includeInactive=true" : ""}`);
  if (!response.ok) throw new Error("Không thể tải danh mục ngành nghề");
  return response.json();
}

export function useJobIndustries(includeInactive = false) {
  return useQuery({
    queryKey: ["job-industries", includeInactive],
    queryFn: () => fetchIndustries(includeInactive),
    staleTime: 30_000,
  });
}