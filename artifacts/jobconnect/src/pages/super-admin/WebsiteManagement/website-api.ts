import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetAdminWebsiteQueryKey,
  getGetPublishedWebsiteQueryKey,
  useGetAdminWebsite,
  useGetPublishedWebsite,
  usePublishAdminWebsite,
  useSaveAdminWebsite,
} from "@workspace/api-client-react";
import type { WebsiteDocument, WebsitePage } from "@workspace/api-client-react";

export type EditorTab = "menus" | "home" | "testimonials" | "footer" | "modules";

function getHttpStatus(error: unknown) {
  const candidate = error as { status?: number; statusCode?: number; response?: { status?: number } };
  return candidate?.status ?? candidate?.statusCode ?? candidate?.response?.status;
}

export function useWebsiteEditor() {
  const { isSignedIn, userId } = useAuth();
  const queryClient = useQueryClient();
  const publicQuery = useGetPublishedWebsite({
    query: { refetchOnWindowFocus: true, refetchInterval: 60_000 },
  });
  const adminQuery = useGetAdminWebsite({
    query: {
      queryKey: [...getGetAdminWebsiteQueryKey(), userId ?? "guest"],
      enabled: Boolean(isSignedIn && userId),
      refetchOnWindowFocus: true,
      refetchInterval: 60_000,
      retry: false,
    },
  });
  const saveMutation = useSaveAdminWebsite({
    mutation: {
      onSuccess: async (saved) => {
        queryClient.setQueryData([...getGetAdminWebsiteQueryKey(), userId ?? "guest"], saved);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetAdminWebsiteQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetPublishedWebsiteQueryKey() }),
        ]);
      },
      onError: async (error) => {
        if (getHttpStatus(error) === 401 || getHttpStatus(error) === 403) {
          queryClient.removeQueries({ queryKey: [...getGetAdminWebsiteQueryKey(), userId ?? "guest"], exact: true });
        }
        await queryClient.invalidateQueries({ queryKey: getGetAdminWebsiteQueryKey() });
      },
    },
  });
  const publishMutation = usePublishAdminWebsite({
    mutation: {
      onSuccess: async (published) => {
        queryClient.setQueryData([...getGetAdminWebsiteQueryKey(), userId ?? "guest"], published);
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: getGetAdminWebsiteQueryKey() }),
          queryClient.invalidateQueries({ queryKey: getGetPublishedWebsiteQueryKey() }),
        ]);
      },
      onError: async (error) => {
        if (getHttpStatus(error) === 401 || getHttpStatus(error) === 403) {
          queryClient.removeQueries({ queryKey: [...getGetAdminWebsiteQueryKey(), userId ?? "guest"], exact: true });
        }
        await queryClient.invalidateQueries({ queryKey: getGetAdminWebsiteQueryKey() });
      },
    },
  });

  const canManage = Boolean(isSignedIn && userId && adminQuery.data && !adminQuery.isError);
  const scopeKey = `${userId ?? "guest"}:${canManage ? "admin" : "public"}`;
  const adminDocument = canManage ? adminQuery.data?.draft : undefined;
  const publicDocument = publicQuery.data?.document;
  const baseDocument = adminDocument ?? publicDocument;
  const [document, setDocument] = useState<WebsiteDocument | undefined>();
  const [baseFingerprint, setBaseFingerprint] = useState("");
  const [baseRevision, setBaseRevision] = useState<number | null>(null);
  const [privateDraftLoaded, setPrivateDraftLoaded] = useState(false);
  const commitErrorRef = useRef<unknown>(undefined);
  const fingerprint = useMemo(() => baseDocument ? JSON.stringify(baseDocument) : "", [baseDocument]);
  const ownerKey = userId ?? "guest";
  const [loadedFor, setLoadedFor] = useState("");

  useEffect(() => {
    if (!fingerprint) return;
    const localIsDirty = Boolean(document && baseFingerprint && JSON.stringify(document) !== baseFingerprint);
    const ownershipChanged = loadedFor !== ownerKey;
    const sourceChanged = Boolean(baseFingerprint && fingerprint !== baseFingerprint);
    if (ownershipChanged || !document || (sourceChanged && !localIsDirty)) {
      const next = JSON.parse(fingerprint) as WebsiteDocument;
      setDocument(next);
      setBaseFingerprint(fingerprint);
      setBaseRevision(canManage ? adminQuery.data?.revision ?? null : null);
      setPrivateDraftLoaded(canManage);
      setLoadedFor(ownerKey);
    } else if (canManage && !sourceChanged && baseRevision !== (adminQuery.data?.revision ?? null)) {
      // The public copy loaded first and the private draft has the same content. Local edits are based on that
      // content, so only the revision is missing; without it the editor reports a conflict that does not exist.
      setBaseRevision(adminQuery.data?.revision ?? null);
      setPrivateDraftLoaded(true);
    }
  }, [adminQuery.data?.revision, baseRevision, baseFingerprint, canManage, document, fingerprint, loadedFor, ownerKey]);

  // Do not render a prior principal's local document even for the render before effects run.
  const effectiveDocument = canManage
    ? loadedFor === ownerKey ? document ?? baseDocument : baseDocument
    : loadedFor === ownerKey && !privateDraftLoaded ? document ?? publicDocument : publicDocument;
  const dirty = Boolean(loadedFor === ownerKey && document && baseFingerprint && JSON.stringify(document) !== baseFingerprint);
  const stale = Boolean(canManage && adminQuery.data && (baseRevision === null || adminQuery.data.revision !== baseRevision));
  const setDoc = (updater: (current: WebsiteDocument) => WebsiteDocument) => {
    setDocument((current) => {
      const source = canManage
        ? loadedFor === ownerKey ? current ?? baseDocument : baseDocument
        : loadedFor === ownerKey && !privateDraftLoaded ? current ?? publicDocument : publicDocument;
      return source ? updater(source) : current;
    });
    if (!canManage && privateDraftLoaded && publicDocument) {
      setBaseFingerprint(JSON.stringify(publicDocument));
      setBaseRevision(null);
      setPrivateDraftLoaded(false);
    }
    if (loadedFor !== ownerKey) setLoadedFor(ownerKey);
  };
  const replaceFromServer = () => {
    const next = canManage ? adminQuery.data?.draft : publicQuery.data?.document;
    if (!next) return;
    const copy = structuredClone(next);
    setDocument(copy);
    setBaseFingerprint(JSON.stringify(copy));
    setBaseRevision(canManage ? adminQuery.data?.revision ?? null : null);
    setPrivateDraftLoaded(canManage);
    setLoadedFor(ownerKey);
  };
  const commit = async (publish = false) => {
    if (effectiveDocument && new Blob([JSON.stringify(effectiveDocument)]).size > 10 * 1024 * 1024) {
      commitErrorRef.current = new Error("Phiên bản website vượt quá 10 MB. Giảm bớt nội dung trước khi lưu.");
      return false;
    }
    commitErrorRef.current = undefined;
    if (!canManage || !effectiveDocument || !adminQuery.data) return false;
    if (stale) {
      commitErrorRef.current = new Error("Bản nháp đã thay đổi trên máy chủ. Hãy tải lại trước khi lưu.");
      return false;
    }
    try {
      let revision = baseRevision ?? adminQuery.data.revision;
      if (dirty) {
        const saved = await saveMutation.mutateAsync({
          data: { revision, document: effectiveDocument },
        });
        revision = saved.revision;
        setBaseFingerprint(JSON.stringify(saved.draft));
        setBaseRevision(saved.revision);
        setPrivateDraftLoaded(true);
        setDocument(structuredClone(saved.draft));
        setLoadedFor(ownerKey);
      }
      if (publish) {
        const result = await publishMutation.mutateAsync({ data: { revision } });
        setBaseFingerprint(JSON.stringify(result.draft));
        setBaseRevision(result.revision);
        setPrivateDraftLoaded(true);
        setDocument(structuredClone(result.draft));
        setLoadedFor(ownerKey);
      }
      return true;
    } catch (error) {
      commitErrorRef.current = error;
      return false;
    }
  };
  const getCommitError = () => commitErrorRef.current;

  return {
    userId,
    scopeKey,
    canManage,
    adminQuery,
    publicQuery,
    document: effectiveDocument,
    dirty,
    stale,
    setDoc,
    replaceFromServer,
    commit,
    saving: saveMutation.isPending,
    publishing: publishMutation.isPending,
    saveError: saveMutation.error,
    publishError: publishMutation.error,
    getCommitError,
    isBusy: saveMutation.isPending || publishMutation.isPending,
  };
}

export function makePageSlug(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function makePage(title = "Trang mới"): WebsitePage {
  return {
    id: typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `page-${Date.now()}`,
    slug: makePageSlug(title) || `trang-${Date.now()}`,
    title,
    summary: "",
    body: "",
    status: "draft",
  };
}

export function getErrorMessage(error: unknown) {
  const candidate = error as { message?: string; status?: number; response?: { status?: number } };
  const status = candidate?.status ?? candidate?.response?.status;
  if (status === 409) return "Bản nháp đã được cập nhật ở nơi khác. Nội dung bạn đang sửa vẫn được giữ lại; hãy tải phiên bản mới trước khi lưu tiếp.";
  if (status === 401 || status === 403) return "Quyền quản trị website không còn khả dụng. Hãy đăng nhập bằng tài khoản Super Admin.";
  return candidate?.message || "Không thể hoàn tất thao tác. Hãy thử lại.";
}