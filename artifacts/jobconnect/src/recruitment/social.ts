/** Facebook sharing: admin API hooks, and crediting visits and applications to the link a reader came from. */
import { useEffect } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { adminApi, api, type Kind } from "./api";
import type { GroupDraft } from "./group-detect";

export type SharedPosting = {
  publicId: string; slug: string; kind: Kind; title: string; owner: string; provinceId: number | null; provinceName: string | null;
  salaryMin: number | null; salaryMax: number | null; expiresAt: string | null; publishedAt: string; path: string;
};
export type QueuePosting = SharedPosting & { caption: string; pagePostUrl: string | null; groups: { groupId: number; link: string }[] };
export type QueueGroup = { id: number; name: string; url: string; dailyLimit: number; postedToday: number };
export type ShareQueue = { truncated: boolean; groups: QueueGroup[]; postings: QueuePosting[] };
export type GroupInput = GroupDraft & { dailyLimit: number; active: boolean };
export type SocialGroup = GroupInput & { id: number };
export type PageSettings = { autoPage: boolean; pageDailyLimit: number; pageGapMinutes: number; footer: string | null };
export type PageBoard = {
  configured: boolean; settings: PageSettings & { lastError: string | null };
  postings: (SharedPosting & { status: "publishing" | "posted" | "failed" | "skipped" | null; error: string | null; sharedAt: string | null; url: string | null })[];
};
export type ShareStat = { source: string; name: string; posts: number; visits: number; applications: number };

const useSocial = <T,>(name: string) => useQuery({ queryKey: ["v2", "social", name], queryFn: () => adminApi<T>(`/social/${name}`), retry: false });
export const useShareQueue = () => useSocial<ShareQueue>("queue");
export const useSocialGroups = () => useSocial<SocialGroup[]>("groups");
export const usePageBoard = () => useSocial<PageBoard>("page");
export const useShareStats = () => useSocial<ShareStat[]>("stats");

export function useSocialActions() {
  const client = useQueryClient();
  const m = <V, R = unknown>(fn: (v: V) => Promise<R>) => useMutation({ mutationFn: fn, onSettled: () => client.invalidateQueries({ queryKey: ["v2", "social"] }) });
  return {
    mark: m((v: { publicId: string; groupId: number; status: "posted" | "skipped" }) => adminApi("/social/shares", v)),
    undo: m((v: { publicId: string; groupId: number }) => adminApi("/social/shares/undo", v)),
    addGroups: m((groups: GroupDraft[]) => adminApi<{ added: number; existing: number }>("/social/groups", { groups })),
    saveGroup: m(({ id, ...body }: SocialGroup) => adminApi(`/social/groups/${id}`, body)),
    savePage: m((v: PageSettings) => adminApi("/social/page/settings", v)),
    testPage: m((_: void) => adminApi<{ name: string; link: string | null }>("/social/page/test", {})),
    publish: m((publicId: string) => adminApi(`/social/page/postings/${publicId}`, {})),
  };
}

const SOURCE_KEY = "cc_fb_source";
/** The Facebook link this browser tab arrived through, if any. */
export function shareSource(): string | undefined {
  try { return window.sessionStorage.getItem(SOURCE_KEY) ?? undefined; } catch { return undefined; }
}
/** Counts the visit once per tab, posting and source, and remembers the source for a later application. */
export function useShareVisit(publicId: string | undefined) {
  useEffect(() => {
    if (!publicId) return;
    const query = new URLSearchParams(window.location.search);
    const source = query.get("utm_source") === "facebook" ? query.get("utm_content") : null;
    if (!source || !/^(page|g[1-9]\d{0,8})$/.test(source)) return;
    try {
      const seen = `${SOURCE_KEY}:${publicId}:${source}`;
      window.sessionStorage.setItem(SOURCE_KEY, source);
      if (window.sessionStorage.getItem(seen)) return;
      window.sessionStorage.setItem(seen, "1");
    } catch { return; }
    api("/social/visits", { method: "POST", body: { publicId, source } }).catch(() => undefined);
  }, [publicId]);
}
