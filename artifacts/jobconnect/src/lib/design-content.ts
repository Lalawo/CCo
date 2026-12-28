import { useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "@clerk/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { resolveDiscoveryContentAccess, selectDiscoveryContentRecords } from "@/lib/discovery-content-access";
import {
  ApiError,
  autoReviewAdminDiscoveryContent,
  createAdminDiscoveryContent,
  deleteAdminDiscoveryContent,
  getAdminDiscoveryContentHistory,
  listAdminDiscoveryContent,
  listPublishedDiscoveryContent,
  reviewAdminDiscoveryContent,
  setAdminDiscoveryContentPublication,
  updateAdminDiscoveryContent,
  type AutoReviewReport as AutoReviewReportDto,
  type DiscoveryContentAdminRecord as DiscoveryContentDto,
  type DiscoveryContentAdminRecordReviewMethod,
  type DiscoveryContentAdminRecordSubmissionOrigin,
  type DiscoveryContentRecord as PublishedDiscoveryContentDto,
} from "@workspace/api-client-react";

export const DESIGN_CONTENT_KINDS = {
  major: "Ngành học",
  program: "Chương trình đào tạo",
  method: "Phương thức tuyển sinh",
  combination: "Tổ hợp xét tuyển",
  quota: "Chỉ tiêu",
  calendar: "Lịch tuyển sinh",
  scholarship: "Học bổng",
  conversion: "Bảng quy đổi điểm",
  news: "Tin tuyển sinh",
  "self-discovery": "Câu hỏi khám phá bản thân",
  "industry-guide": "Khám phá ngành nghề",
  "major-guide": "Hướng dẫn chọn ngành",
  "career-path": "Lộ trình nghề nghiệp",
  "explore-guide": "Hướng dẫn so sánh và bản đồ",
} as const;

export type DesignContentKind = keyof typeof DESIGN_CONTENT_KINDS;
export type ReviewStatus = "pending" | "approved" | "rejected";
export type VerificationStatus = "unverified" | "verified";
export type SubmissionOrigin = DiscoveryContentAdminRecordSubmissionOrigin;
export type ReviewMethod = DiscoveryContentAdminRecordReviewMethod;
export type AutoReviewReport = AutoReviewReportDto;
export type DesignContentRecord = {
  id: string;
  kind: DesignContentKind;
  title: string;
  summary: string;
  body: string;
  status: "draft" | "published";
  schoolId?: number;
  schoolName?: string;
  year?: number;
  sourceUrl: string;
  tags: string[];
  metadata: Record<string, string>;
  createdAt: string;
  updatedAt: string;
  version: number;
  reviewStatus: ReviewStatus;
  verificationStatus: VerificationStatus;
  sourceDate?: string | null;
  sourceLevel?: "school" | "ministry" | "official_document" | null;
  evidence?: string | null;
  reviewedAt?: string | null;
  submissionOrigin?: SubmissionOrigin;
  submittedSourceDate?: string | null;
  submittedAt?: string | null;
  reviewMethod?: ReviewMethod;
  autoReviewReport?: AutoReviewReport | null;
  origin?: "shared" | "preview";
};

/** Exact author-owned fields accepted by the shared CMS API. */
export type DesignContentAuthorInput = {
  kind: DesignContentKind;
  title: string;
  summary: string;
  body: string;
  schoolId: number | null;
  year: number | null;
  sourceUrl: string;
  tags: string[];
  metadata: Record<string, string>;
};

/** Legacy browser-only authoring input retained for existing DEV previews. */
export type DesignContentInput = Omit<DesignContentRecord, "id" | "createdAt" | "updatedAt" | "version" | "reviewStatus" | "verificationStatus" | "submissionOrigin" | "submittedSourceDate" | "submittedAt" | "reviewMethod" | "autoReviewReport" | "origin"> & {
  id?: string;
  version?: number;
  reviewStatus?: ReviewStatus;
  verificationStatus?: VerificationStatus;
  origin?: "preview" | "shared";
};

export type DesignContentReviewInput = {
  expectedVersion: number;
  decision: "approved" | "rejected";
  sourceDate?: string;
  sourceLevel?: "school" | "ministry" | "official_document";
  evidence?: string;
  notes?: string;
};

export type DesignContentHistoryEntry = {
  id: string;
  recordId: string;
  version: number;
  action: string;
  changedBy: string;
  changedAt: string;
  snapshot: unknown;
};

export const DESIGN_CONTENT_STORAGE_KEY = "careerconnect:design-content:v1";
const CHANGED_EVENT = "careerconnect-design-content-changed";
const SIGNAL_KEY = "careerconnect:discovery-content-signal";
const CHANNEL_NAME = "careerconnect-discovery-content";
const publicKey = ["design-content", "public"] as const;
const adminKey = (userId: string) => ["design-content", "admin", userId] as const;
let signalChannel: BroadcastChannel | null = null;

function isContentRecord(value: unknown): value is DesignContentRecord {
  if (!value || typeof value !== "object") return false;
  const r = value as Partial<DesignContentRecord>;
  return typeof r.id === "string" && typeof r.kind === "string" &&
    Object.hasOwn(DESIGN_CONTENT_KINDS, r.kind) &&
    ["title", "summary", "body", "sourceUrl", "createdAt", "updatedAt"].every(key => typeof (r as Record<string, unknown>)[key] === "string") &&
    (r.status === "draft" || r.status === "published") &&
    Array.isArray(r.tags) && r.tags.every(tag => typeof tag === "string") &&
    !!r.metadata && typeof r.metadata === "object" && !Array.isArray(r.metadata) &&
    Object.values(r.metadata).every(item => typeof item === "string") &&
    (r.schoolId === undefined || (Number.isSafeInteger(r.schoolId) && r.schoolId > 0)) &&
    (r.schoolName === undefined || typeof r.schoolName === "string") &&
    (r.year === undefined || (Number.isSafeInteger(r.year) && r.year >= 2000 && r.year <= 2100));
}

function normalizeRecord(record: DesignContentRecord | DiscoveryContentDto | PublishedDiscoveryContentDto, origin: "shared" | "preview"): DesignContentRecord {
  const submission = record as DiscoveryContentDto & Partial<Pick<DesignContentRecord, "submissionOrigin" | "submittedSourceDate" | "submittedAt" | "reviewMethod" | "autoReviewReport">>;
  return {
    ...record,
    schoolId: record.schoolId ?? undefined,
    schoolName: record.schoolName ?? undefined,
    year: record.year ?? undefined,
    version: Number.isSafeInteger(record.version) ? record.version : 0,
    reviewStatus: origin === "preview" ? "pending" : record.reviewStatus ?? "pending",
    verificationStatus: origin === "preview" ? "unverified" : record.verificationStatus ?? "unverified",
    sourceDate: record.sourceDate ?? null,
    sourceLevel: record.sourceLevel ?? null,
    evidence: record.evidence ?? null,
    reviewedAt: record.reviewedAt ?? null,
    submissionOrigin: submission.submissionOrigin ?? "platform",
    submittedSourceDate: submission.submittedSourceDate ?? null,
    submittedAt: submission.submittedAt ?? null,
    reviewMethod: submission.reviewMethod ?? null,
    autoReviewReport: submission.autoReviewReport ?? null,
    origin,
  };
}

export function safeContentUrl(value: string): string | undefined {
  try {
    const url = new URL(value);
    return ["https:", "http:"].includes(url.protocol) ? url.href : undefined;
  } catch { return undefined; }
}

function readContent(): { records: DesignContentRecord[]; error: string | null } {
  if (!import.meta.env.DEV) return { records: [], error: null };
  try {
    const raw = localStorage.getItem(DESIGN_CONTENT_STORAGE_KEY);
    if (!raw) return { records: [], error: null };
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || !parsed.every(isContentRecord)) {
      throw new Error("Dữ liệu bản thiết kế không đúng định dạng. Không ghi đè để tránh mất nội dung.");
    }
    return { records: parsed.map(record => normalizeRecord(record, "preview")), error: null };
  } catch (error) {
    return { records: [], error: error instanceof Error ? error.message : "Không thể đọc dữ liệu bản thiết kế trên trình duyệt." };
  }
}

function writeContent(records: DesignContentRecord[]) {
  if (!import.meta.env.DEV) throw new Error("Chỉnh sửa nội dung cục bộ chỉ khả dụng trong môi trường phát triển.");
  localStorage.setItem(DESIGN_CONTENT_STORAGE_KEY, JSON.stringify(records.map(record => normalizeRecord(record, "preview"))));
  window.dispatchEvent(new Event(CHANGED_EVENT));
}

/** Synchronous, DEV-only local authoring retained as a distinct preview store. */
export function saveDesignContent(input: DesignContentInput): DesignContentRecord {
  if (!import.meta.env.DEV) throw new Error("Chỉnh sửa nội dung cục bộ chỉ khả dụng trong môi trường phát triển.");
  const current = readContent();
  if (current.error) throw new Error(current.error);
  if (!input.title.trim()) throw new Error("Vui lòng nhập tiêu đề.");
  if (input.sourceUrl.trim() && !safeContentUrl(input.sourceUrl.trim())) throw new Error("Nguồn phải là đường dẫn http hoặc https hợp lệ.");
  const previous = input.id ? current.records.find(record => record.id === input.id) : undefined;
  if (input.id && !previous) throw new Error("Bản xem trước cục bộ đã bị xóa ở cửa sổ khác. Vui lòng tải lại danh sách.");
  const now = new Date().toISOString();
  const record = normalizeRecord({
    ...input,
    title: input.title.trim(),
    sourceUrl: input.sourceUrl.trim(),
    id: previous?.id ?? crypto.randomUUID(),
    createdAt: previous?.createdAt ?? now,
    updatedAt: now,
    version: previous?.version ?? 0,
    reviewStatus: "pending",
    verificationStatus: "unverified",
    origin: "preview",
  } as DesignContentRecord, "preview");
  if (!isContentRecord(record)) throw new Error("Nội dung không đúng định dạng.");
  writeContent(previous ? current.records.map(item => item.id === record.id ? record : item) : [...current.records, record]);
  return record;
}

export function deleteDesignContent(id: string) {
  if (!import.meta.env.DEV) throw new Error("Xóa nội dung cục bộ chỉ khả dụng trong môi trường phát triển.");
  const current = readContent();
  if (current.error) throw new Error(current.error);
  writeContent(current.records.filter(record => record.id !== id));
}

function publicRecordsQuery() {
  return {
    queryKey: publicKey,
    queryFn: async () => {
      const response = await listPublishedDiscoveryContent({
        credentials: "omit",
        responseType: "json",
      });
      if (!response || !Array.isArray(response.records)) throw new Error("Phản hồi nội dung công khai không đúng định dạng.");
      return response.records.map(record => normalizeRecord(record, "shared"));
    },
    refetchInterval: 60_000,
    refetchOnMount: "always" as const,
    refetchOnWindowFocus: true,
    staleTime: 0,
  };
}

function privateRecordsQuery(userId: string, token: string) {
  return {
    queryKey: adminKey(userId),
    queryFn: async () => {
      const response = await listAdminDiscoveryContent({
        credentials: "same-origin",
        headers: { Authorization: `Bearer ${token}` },
        responseType: "json",
      });
      if (!response || !Array.isArray(response.records)) throw new Error("Phản hồi quản trị nội dung không đúng định dạng.");
      return response.records.map(record => normalizeRecord(record, "shared"));
    },
    refetchInterval: 30_000,
    refetchOnMount: "always" as const,
    refetchOnWindowFocus: true,
    staleTime: 0,
  };
}

function publishChange(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: ["design-content"] });
  if (typeof window === "undefined") return;
  const payload = { changedAt: Date.now(), scope: "shared" };
  try {
    if (typeof BroadcastChannel !== "undefined") {
      signalChannel ??= new BroadcastChannel(CHANNEL_NAME);
      signalChannel.postMessage(payload);
    } else {
      // Cross-tab signal only; shared content is never written to localStorage.
      localStorage.setItem(SIGNAL_KEY, JSON.stringify(payload));
    }
  } catch { /* The local mutation cache has already been invalidated. */ }
}

function isApiErrorStatus(error: unknown, status: number) {
  return error instanceof ApiError && error.status === status;
}

export function discoveryErrorMessage(error: unknown): string {
  if (isApiErrorStatus(error, 401)) return "Phiên đăng nhập chưa hợp lệ. Đăng nhập lại để tiếp tục.";
  if (isApiErrorStatus(error, 403)) return "Máy chủ chưa xác nhận membership SUPER_ADMIN được lưu cho tài khoản này. Nội dung dùng chung chỉ ở chế độ xem.";
  if (isApiErrorStatus(error, 409)) return "Nội dung đã được người khác thay đổi. Tải phiên bản mới nhất trước khi thử lại.";
  return error instanceof Error ? error.message : "Không thể hoàn tất yêu cầu nội dung.";
}

type DesignContentState = {
  records: DesignContentRecord[];
  previewRecords: DesignContentRecord[];
  principalId: string | null;
  error: string | null;
  adminError: string | null;
  isLoading: boolean;
  access: "loading" | "signed-out" | "unauthorized" | "authorized" | "forbidden" | "error";
  refresh: () => Promise<void>;
  refreshRecord: (id: string) => Promise<DesignContentRecord | undefined>;
  saveRecord: (input: DesignContentInput) => Promise<DesignContentRecord>;
  deleteRecord: (id: string) => Promise<void>;
  reviewRecord: (id: string, input: DesignContentReviewInput) => Promise<DesignContentRecord>;
  autoReviewRecord: (id: string, expectedVersion: number) => Promise<{
    record: DesignContentRecord;
    result: AutoReviewReport;
  }>;
  setPublication: (id: string, expectedVersion: number, status: "published" | "draft") => Promise<DesignContentRecord>;
  getHistory: (id: string) => Promise<DesignContentHistoryEntry[]>;
};

export function useDesignContent(): DesignContentState {
  const { isLoaded, isSignedIn, userId, getToken } = useAuth();
  const queryClient = useQueryClient();
  const [localState, setLocalState] = useState(readContent);
  const previousUserId = useRef<string | null>(null);
  const [terminalDenial, setTerminalDenial] = useState<{
    principalId: string;
    status: 401 | 403;
    message: string;
  } | null>(null);
  const terminalDenialForUser = terminalDenial?.principalId === userId ? terminalDenial : null;
  const publicQuery = useQuery(publicRecordsQuery());
  const adminQuery = useQuery({
    ...privateRecordsQuery(userId ?? "", ""),
    queryKey: adminKey(userId ?? "signed-out"),
    queryFn: async () => {
      const token = await getToken();
      if (!token) throw new Error("Phiên Clerk chưa cung cấp token. Vui lòng đăng nhập lại.");
      return privateRecordsQuery(userId ?? "signed-in", token).queryFn();
    },
    enabled: isLoaded && !!isSignedIn && !!userId && !terminalDenialForUser,
  });
  const currentUserIdRef = useRef(userId);
  currentUserIdRef.current = userId;
  const recordTerminalDenial = (failure: unknown, deniedPrincipalId = userId) => {
    const status = isApiErrorStatus(failure, 401) ? 401
      : isApiErrorStatus(failure, 403) ? 403
        : null;
    if (!deniedPrincipalId || !status) return;
    if (currentUserIdRef.current === deniedPrincipalId) {
      setTerminalDenial({
        principalId: deniedPrincipalId,
        status,
        message: discoveryErrorMessage(failure),
      });
    }
    void queryClient.cancelQueries({ queryKey: adminKey(deniedPrincipalId), exact: true }).then(() => {
      queryClient.removeQueries({ queryKey: adminKey(deniedPrincipalId), exact: true });
    });
  };

  useEffect(() => {
    const previousId = previousUserId.current;
    if (previousId !== userId) {
      if (previousId) {
        void queryClient.cancelQueries({ queryKey: adminKey(previousId), exact: true });
        queryClient.removeQueries({ queryKey: adminKey(previousId), exact: true });
      }
      previousUserId.current = userId ?? null;
      setTerminalDenial(current => current?.principalId === userId ? current : null);
    }
    if (!userId) {
      void queryClient.cancelQueries({ queryKey: ["design-content", "admin"] });
      queryClient.removeQueries({ queryKey: ["design-content", "admin"] });
    }
  }, [userId, queryClient]);

  useEffect(() => {
    if (adminQuery.error) recordTerminalDenial(adminQuery.error, userId);
  }, [adminQuery.error, userId, queryClient]);

  // The management page is the only consumer of this private cache. Remove it
  // when that page unmounts so a later Clerk account cannot inherit old data.
  useEffect(() => () => {
    queryClient.removeQueries({ queryKey: ["design-content", "admin"] });
  }, [queryClient]);

  useEffect(() => {
    const refreshLocal = () => setLocalState(readContent());
    const storage = (event: StorageEvent) => {
      if (event.key === DESIGN_CONTENT_STORAGE_KEY || event.key === null) refreshLocal();
      if (event.key === SIGNAL_KEY) void queryClient.invalidateQueries({ queryKey: ["design-content"] });
    };
    const focus = () => {
      void queryClient.invalidateQueries({ queryKey: ["design-content"] });
      refreshLocal();
    };
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;
    if (channel) channel.onmessage = () => { void queryClient.invalidateQueries({ queryKey: ["design-content"] }); };
    window.addEventListener(CHANGED_EVENT, refreshLocal);
    window.addEventListener("storage", storage);
    window.addEventListener("focus", focus);
    refreshLocal();
    return () => {
      window.removeEventListener(CHANGED_EVENT, refreshLocal);
      window.removeEventListener("storage", storage);
      window.removeEventListener("focus", focus);
      channel?.close();
    };
  }, [queryClient]);

  const currentDenial = terminalDenialForUser ?? (isApiErrorStatus(adminQuery.error, 401)
    ? { status: 401 as const, message: discoveryErrorMessage(adminQuery.error) }
    : isApiErrorStatus(adminQuery.error, 403)
      ? { status: 403 as const, message: discoveryErrorMessage(adminQuery.error) }
      : null);
  const access = resolveDiscoveryContentAccess({
    isLoaded,
    isSignedIn,
    principalId: userId,
    isLoading: adminQuery.isLoading,
    isSuccess: adminQuery.isSuccess,
    terminalStatus: currentDenial?.status,
  });
  const adminError = isSignedIn && currentDenial
    ? currentDenial.message
    : isSignedIn && adminQuery.isError ? discoveryErrorMessage(adminQuery.error) : null;
  const previewRecords = import.meta.env.DEV ? localState.records.map(record => normalizeRecord(record, "preview")) : [];
  const records = useMemo(() => {
    const shared = selectDiscoveryContentRecords(access, adminQuery.data, publicQuery.data);
    return [...shared, ...previewRecords];
  }, [access, adminQuery.data, previewRecords, publicQuery.data]);

  const refresh = async () => {
    if (userId && terminalDenialForUser) {
      setTerminalDenial(null);
      queryClient.removeQueries({ queryKey: adminKey(userId), exact: true });
    }
    await Promise.all([publicQuery.refetch(), isSignedIn ? adminQuery.refetch() : Promise.resolve()]);
    setLocalState(readContent());
  };
  const refreshRecord = async (id: string) => {
    const [publicResult, adminResult] = await Promise.all([
      publicQuery.refetch({ throwOnError: true }),
      isSignedIn ? adminQuery.refetch({ throwOnError: true }) : Promise.resolve(undefined),
    ]);
    setLocalState(readContent());
    return (adminResult?.data ?? publicResult.data ?? []).find(record => record.id === id);
  };
  const tokenForWrite = async () => {
    if (!isLoaded || !isSignedIn || !userId) throw new Error("Đăng nhập bằng Clerk để quản lý nội dung dùng chung.");
    if (!adminQuery.isSuccess || terminalDenialForUser) {
      throw new Error("Máy chủ cần xác nhận quyền quản trị cho phiên Clerk hiện tại trước khi sửa nội dung.");
    }
    const token = await getToken();
    if (!token) throw new Error("Phiên Clerk chưa cung cấp token. Vui lòng đăng nhập lại.");
    return token;
  };
  const requestOptions = async () => {
    const token = await tokenForWrite();
    return {
      credentials: "same-origin" as const,
      headers: { Authorization: `Bearer ${token}` },
      responseType: "json" as const,
    };
  };
  const saveRecord = async (input: DesignContentInput) => {
    if (input.origin === "preview" || (input.id && previewRecords.some(record => record.id === input.id))) {
      return saveDesignContent({ ...input, origin: "preview", verificationStatus: "unverified", reviewStatus: "pending" });
    }
    const author: DesignContentAuthorInput = {
      kind: input.kind,
      title: input.title.trim(),
      summary: input.summary.trim(),
      body: input.body.trim(),
      schoolId: input.schoolId ?? null,
      year: input.year ?? null,
      sourceUrl: input.sourceUrl.trim(),
      tags: input.tags,
      metadata: input.metadata,
    };
    let result: DiscoveryContentDto;
    try {
      if (input.id) {
        const latest = (adminQuery.data ?? []).find(record => record.id === input.id);
        if (!latest) throw new Error("Nội dung dùng chung không còn trong danh sách. Tải danh sách mới nhất.");
        result = await updateAdminDiscoveryContent(input.id, {
          ...author,
          expectedVersion: input.version ?? latest.version,
        }, await requestOptions());
      } else {
        result = await createAdminDiscoveryContent(author, await requestOptions());
      }
    } catch (failure) {
      recordTerminalDenial(failure);
      throw failure;
    }
    publishChange(queryClient);
    return normalizeRecord(result, "shared");
  };
  const deleteRecord = async (id: string) => {
    if (previewRecords.some(record => record.id === id)) {
      deleteDesignContent(id);
      return;
    }
    const options = await requestOptions();
    const record = (adminQuery.data ?? []).find(item => item.id === id);
    if (!record) throw new Error("Không tìm thấy nội dung dùng chung mới nhất.");
    try {
      await deleteAdminDiscoveryContent(id, { expectedVersion: record.version }, options);
    } catch (failure) {
      recordTerminalDenial(failure);
      throw failure;
    }
    publishChange(queryClient);
  };
  const reviewRecord = async (id: string, input: DesignContentReviewInput) => {
    let result: DiscoveryContentDto;
    try {
      result = await reviewAdminDiscoveryContent(id, input, await requestOptions());
    } catch (failure) {
      recordTerminalDenial(failure);
      throw failure;
    }
    publishChange(queryClient);
    return normalizeRecord(result, "shared");
  };
  const autoReviewRecord = async (id: string, expectedVersion: number) => {
    let response: Awaited<ReturnType<typeof autoReviewAdminDiscoveryContent>>;
    try {
      response = await autoReviewAdminDiscoveryContent(id, { expectedVersion }, await requestOptions());
    } catch (failure) {
      recordTerminalDenial(failure);
      throw failure;
    }
    if (!response || !response.record || !response.result) throw new Error("Phản hồi kiểm duyệt tự động không đúng định dạng.");
    publishChange(queryClient);
    return {
      record: normalizeRecord(response.record, "shared"),
      result: response.result,
    };
  };
  const setPublication = async (id: string, expectedVersion: number, status: "published" | "draft") => {
    let result: DiscoveryContentDto;
    try {
      result = await setAdminDiscoveryContentPublication(id, { expectedVersion, status }, await requestOptions());
    } catch (failure) {
      recordTerminalDenial(failure);
      throw failure;
    }
    publishChange(queryClient);
    return normalizeRecord(result, "shared");
  };
  const getHistory = async (id: string) => {
    let response: Awaited<ReturnType<typeof getAdminDiscoveryContentHistory>>;
    try {
      response = await getAdminDiscoveryContentHistory(id, await requestOptions());
    } catch (failure) {
      recordTerminalDenial(failure);
      throw failure;
    }
    if (!response || !Array.isArray(response.history)) throw new Error("Lịch sử thay đổi trả về không đúng định dạng.");
    return response.history;
  };
  return {
    records,
    previewRecords,
    principalId: userId ?? null,
    error: publicQuery.isError ? discoveryErrorMessage(publicQuery.error) : localState.error,
    adminError,
    isLoading: publicQuery.isLoading || (!!isSignedIn && adminQuery.isLoading),
    access,
    refresh,
    refreshRecord,
    saveRecord,
    deleteRecord,
    reviewRecord,
    autoReviewRecord,
    setPublication,
    getHistory,
  };
}

export function usePublishedDesignContent(kinds?: DesignContentKind | DesignContentKind[]) {
  const queryClient = useQueryClient();
  const { data, error, isLoading, refetch } = useQuery(publicRecordsQuery());
  const [localState, setLocalState] = useState(readContent);
  const kindKey = kinds ? (Array.isArray(kinds) ? [...kinds] : [kinds]).sort().join("|") : null;
  useEffect(() => {
    const refresh = () => setLocalState(readContent());
    const storage = (event: StorageEvent) => {
      if (event.key === DESIGN_CONTENT_STORAGE_KEY || event.key === null) refresh();
      if (event.key === SIGNAL_KEY) void queryClient.invalidateQueries({ queryKey: publicKey });
    };
    const channel = typeof BroadcastChannel !== "undefined" ? new BroadcastChannel(CHANNEL_NAME) : null;
    if (channel) channel.onmessage = () => { void queryClient.invalidateQueries({ queryKey: publicKey }); };
    const focus = () => { refresh(); void queryClient.invalidateQueries({ queryKey: publicKey }); };
    window.addEventListener(CHANGED_EVENT, refresh);
    window.addEventListener("storage", storage);
    window.addEventListener("focus", focus);
    refresh();
    return () => {
      window.removeEventListener(CHANGED_EVENT, refresh);
      window.removeEventListener("storage", storage);
      window.removeEventListener("focus", focus);
      channel?.close();
    };
  }, [queryClient]);
  const records = useMemo(() => {
    const wanted = kindKey?.split("|");
    const shared = (data ?? []).filter(record => record.status === "published" && (!wanted || wanted.includes(record.kind)));
    const local = import.meta.env.DEV
      ? localState.records.filter(record => record.status === "published" && (!wanted || wanted.includes(record.kind))).map(record => normalizeRecord(record, "preview"))
      : [];
    return [...shared, ...local];
  }, [data, kindKey, localState.records]);
  return {
    records,
    error: error ? discoveryErrorMessage(error) : localState.error,
    isLoading,
    refetch,
  };
}