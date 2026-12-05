import type { DesignContentRecord } from "@/lib/design-content";

export type ContentPublicationFields = {
  origin?: "shared" | "preview";
  version?: string | number | null;
  reviewStatus?: string | null;
  verificationStatus?: "unverified" | "verified";
  sourceDate?: string | null;
  sourceLevel?: string | null;
  evidence?: string | null;
  reviewedAt?: string | null;
};

export type PublishedContentRecord = DesignContentRecord & ContentPublicationFields;
export type PublicationContext = "admissions" | "editorial";

export function withPublicationFields(record: DesignContentRecord): PublishedContentRecord {
  return record as PublishedContentRecord;
}

export function contentOrigin(record: ContentPublicationFields): "shared" | "preview" {
  // Records returned by older local-only hook versions are local previews.
  return record.origin === "shared" ? "shared" : "preview";
}

export function publicationLabel(record: ContentPublicationFields, context: PublicationContext = "admissions") {
  if (contentOrigin(record) === "preview") return "Bản xem trước cục bộ · chưa xác minh";
  if (context === "editorial") return "Tài liệu tham khảo biên tập · không chính thức";
  return record.verificationStatus === "verified"
    ? "Nội dung máy chủ · đã xác minh"
    : "Nội dung máy chủ · đã duyệt";
}

export function isVerifiedSharedContent(record: ContentPublicationFields) {
  return contentOrigin(record) === "shared" && record.verificationStatus === "verified";
}

export type PublicContentQueryState = {
  loading: boolean;
  error: string | null;
  retry?: () => void;
};

function errorText(value: unknown): string | null {
  if (typeof value === "string") return value;
  if (value instanceof Error) return value.message;
  if (value && typeof value === "object" && "message" in value) {
    const message = (value as { message?: unknown }).message;
    return typeof message === "string" ? message : null;
  }
  return null;
}

/**
 * Hook versions may expose different optional loading/error fields while the
 * shared publication endpoint is integrated. Keep public consumers safe
 * during that transition and never interpret an outage as an empty catalog.
 */
export function publicContentQueryState(query: unknown): PublicContentQueryState {
  if (!query || typeof query !== "object") return { loading: false, error: null };
  const state = query as Record<string, unknown>;
  const loading = state.isLoading === true || state.loading === true || state.status === "pending";
  const retry = typeof state.refetch === "function" ? () => { void (state.refetch as () => unknown)(); } : undefined;
  const serverError = state.serverError ?? state.loadError;
  const localError = state.localError;
  const error = errorText(serverError) ?? errorText(localError) ?? errorText(state.error);
  if (!error) return { loading, error: null, retry };
  if (serverError != null) return { loading, error: `Không thể tải nội dung đã duyệt từ máy chủ: ${error}`, retry };
  if (localError != null) return { loading, error: `Không thể đọc bản xem trước cục bộ: ${error}`, retry };
  return { loading, error: `Không thể tải nội dung công khai: ${error}`, retry };
}