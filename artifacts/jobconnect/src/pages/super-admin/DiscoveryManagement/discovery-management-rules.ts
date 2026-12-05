export const ADMISSIONS_VERIFICATION_REQUIRED_KINDS = [
  "major",
  "program",
  "method",
  "combination",
  "quota",
  "calendar",
  "scholarship",
  "conversion",
  "news",
] as const;

const verifiedAdmissionKinds = new Set<string>(ADMISSIONS_VERIFICATION_REQUIRED_KINDS);

export function isPublicationAllowed(record: {
  origin?: "shared" | "preview";
  kind: string;
  reviewStatus: string;
  verificationStatus: string;
}): boolean {
  if (record.origin === "preview") return true;
  return record.reviewStatus === "approved" &&
    (!verifiedAdmissionKinds.has(record.kind) || record.verificationStatus === "verified");
}

export type SchoolNewsSubmission = {
  kind: string;
  origin?: "shared" | "preview";
  submissionOrigin?: "school" | "platform";
  reviewStatus: string;
};

export function isSchoolNewsSubmission(record: SchoolNewsSubmission): boolean {
  return record.origin !== "preview" && record.kind === "news" && record.submissionOrigin === "school";
}

export function isEligibleForAutoReview(record: SchoolNewsSubmission): boolean {
  return isSchoolNewsSubmission(record) && record.reviewStatus === "pending";
}

export function selectAutoReviewBatch<T>(items: T[], maxItems = 10): T[] {
  return items.slice(0, Math.max(0, Math.min(10, Math.floor(maxItems))));
}

export function updateAutoReviewSelection(
  selectedIds: Set<string>,
  record: SchoolNewsSubmission & { id: string },
  selected: boolean,
  maxItems = 10,
): Set<string> {
  const next = new Set(selectedIds);
  if (!selected) {
    next.delete(record.id);
    return next;
  }
  if (isEligibleForAutoReview(record) && next.size < Math.max(0, Math.min(10, Math.floor(maxItems)))) {
    next.add(record.id);
  }
  return next;
}

export function isTerminalReviewDenial(error: unknown): boolean {
  return !!error && typeof error === "object" &&
    ((error as { status?: unknown }).status === 401 || (error as { status?: unknown }).status === 403);
}

export async function runAutoReviewBatch<T>(
  items: T[],
  review: (item: T) => Promise<unknown>,
  canContinue: () => boolean,
  onItem: (item: T, outcome: { ok: true; result: unknown } | { ok: false; error: unknown }, completed: number, total: number) => void,
): Promise<{ completed: number; aborted: boolean }> {
  const batch = selectAutoReviewBatch(items);
  let completed = 0;
  for (const item of batch) {
    if (!canContinue()) return { completed, aborted: true };
    try {
      const result = await review(item);
      completed += 1;
      onItem(item, { ok: true, result }, completed, batch.length);
    } catch (error) {
      completed += 1;
      onItem(item, { ok: false, error }, completed, batch.length);
      if (isTerminalReviewDenial(error) || !canContinue()) return { completed, aborted: true };
    }
  }
  return { completed, aborted: false };
}

export function canShowSharedDialog(access: string, currentPrincipalId: string | null, capturedPrincipalId: string | null): boolean {
  return access === "authorized" && !!currentPrincipalId && currentPrincipalId === capturedPrincipalId;
}

export function canShowPreviewDialog(isDevelopment: boolean, origin: string): boolean {
  return isDevelopment && origin === "preview";
}

export function editorConflictMessage(
  message: string,
  staleRecordId: string | null,
  editing: { id: string; origin?: "shared" | "preview" } | null,
): string | null {
  return staleRecordId && editing?.id === staleRecordId && editing.origin !== "preview" && message
    ? message
    : null;
}

const pad2 = (value: number) => String(value).padStart(2, "0");

export function formatDateTimeLocal(value?: string | null): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return `${String(date.getFullYear()).padStart(4, "0")}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}T${pad2(date.getHours())}:${pad2(date.getMinutes())}`;
}

export function serializeDateTimeLocal(value: string): string {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
}