import { useGetPublishedWebsite, getGetPublishedWebsiteQueryKey } from "@workspace/api-client-react";

export function useWebsite() {
  return useGetPublishedWebsite({
    query: {
      queryKey: getGetPublishedWebsiteQueryKey(),
      staleTime: 60_000,
      refetchInterval: 5 * 60_000,
      refetchOnWindowFocus: true,
      retry: 1,
    },
  });
}