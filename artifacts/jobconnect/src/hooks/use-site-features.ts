import { useQuery } from "@tanstack/react-query";

export type SiteFeatures = {
  companyTourVisible: boolean;
  careerFairVisible: boolean;
  developmentVisible: boolean;
  socialMarketingVisible: boolean;
};

const PREVIEW_STORAGE_KEY = "careerconnect.site-feature-preview";
type SiteFeatureKey = keyof SiteFeatures;

function readPreviewOverrides(): Partial<SiteFeatures> {
  try {
    const parsed: unknown = JSON.parse(sessionStorage.getItem(PREVIEW_STORAGE_KEY) ?? "{}");
    if (!parsed || typeof parsed !== "object") return {};
    const record = parsed as Record<string, unknown>;
    return {
      ...(typeof record.companyTourVisible === "boolean" ? { companyTourVisible: record.companyTourVisible } : {}),
      ...(typeof record.careerFairVisible === "boolean" ? { careerFairVisible: record.careerFairVisible } : {}),
      ...(typeof record.developmentVisible === "boolean" ? { developmentVisible: record.developmentVisible } : {}),
      ...(typeof record.socialMarketingVisible === "boolean" ? { socialMarketingVisible: record.socialMarketingVisible } : {}),
    };
  } catch {
    return {};
  }
}

export function hasSiteFeaturePreview(): boolean {
  return Object.keys(readPreviewOverrides()).length > 0;
}

/** Keeps unauthenticated design-preview changes in this browser session only. */
export function setSiteFeaturePreview(key: SiteFeatureKey, enabled: boolean) {
  try {
    sessionStorage.setItem(PREVIEW_STORAGE_KEY, JSON.stringify({ ...readPreviewOverrides(), [key]: enabled }));
  } catch {
    // The page's query cache still previews the change if browser storage is unavailable.
  }
}

/** Clear simulated values once an authorized admin opens the real settings. */
export function clearSiteFeaturePreview(): boolean {
  try {
    const hadPreview = sessionStorage.getItem(PREVIEW_STORAGE_KEY) !== null;
    sessionStorage.removeItem(PREVIEW_STORAGE_KEY);
    return hadPreview;
  } catch {
    return false;
  }
}

export function useSiteFeatures() {
  return useQuery<SiteFeatures>({
    queryKey: ["site-features"],
    queryFn: async () => {
      const response = await fetch("/api/site-features");
      if (!response.ok) throw new Error("Không thể tải cấu hình website");
      const actual = await response.json() as SiteFeatures;
      return { ...actual, ...readPreviewOverrides() };
    },
    staleTime: 30_000,
  });
}