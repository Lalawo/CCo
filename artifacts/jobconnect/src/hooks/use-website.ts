import { useGetPublishedWebsite, getGetPublishedWebsiteQueryKey } from "@workspace/api-client-react";

export function useWebsite() {
  return useGetPublishedWebsite({
    query: {
      queryKey: getGetPublishedWebsiteQueryKey(),
      staleTime: 10_000,
      refetchInterval: 30_000,
      refetchOnWindowFocus: true,
      retry: 1,
    },
  });
}