export type AdmissionScoreStatus = "UNVERIFIED" | "NOT_PUBLISHED" | "PUBLISHED" | "RETRACTED";
export type AdmissionScoreType = "FLOOR" | "CUTOFF";

export interface ScoreComparisonShape {
  scoreType: string;
  methodCode: string;
  scoringBasis: string;
  scaleMaximum: number | string;
  combinationCode: string | null;
}

export interface ScorePublicationShape {
  status: AdmissionScoreStatus;
  permissionToPublish: boolean;
  score: number | string | null;
  verifiedAt: Date | string | null;
  sourceUrl: string | null;
  sourceTitle: string | null;
  sourceDate: string | null;
  sourceExcerpt: string | null;
  trustedSourceHost: string | null;
  sourceHostVerifiedAt: Date | string | null;
  sourceHostStatus: string | null;
}

const PLATFORM_ROLES = new Set(["SYSTEM_ADMIN", "SUPER_ADMIN"]);

export function canReviewAdmissionScore(role: string): boolean {
  return PLATFORM_ROLES.has(role);
}

export function admissionSourceHostTransition(
  status: string,
  action: "approve" | "disable",
): { status: "active" | "disabled"; verifyNow: boolean } | null {
  if (action === "approve" && status !== "active") return { status: "active", verifyNow: true };
  if (action === "disable" && status !== "disabled") return { status: "disabled", verifyNow: false };
  return null;
}

export function canEditAdmissionScore(role: string): boolean {
  return ["SYSTEM_ADMIN", "SUPER_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER"].includes(role);
}

export function publicAdmissionScoreIssue(record: ScorePublicationShape): string | null {
  if (!record.permissionToPublish) return "Record is not explicitly permitted for publication.";
  if (record.status !== "PUBLISHED" && record.status !== "NOT_PUBLISHED") {
    return "Record status is not public.";
  }
  if (record.status === "NOT_PUBLISHED" && record.score !== null) {
    return "A not-published status cannot contain a score.";
  }
  if (record.status === "PUBLISHED" && record.score === null) {
    return "A published score must have a numeric value.";
  }
  if (!record.sourceTitle?.trim() || !isCalendarDate(record.sourceDate)) {
    return "Public admission score needs an official source title and calendar date.";
  }
  const host = trustedSourceHostname(record.sourceUrl, record.trustedSourceHost);
  if (!host || record.sourceHostStatus !== "active" || !record.sourceHostVerifiedAt) {
    return "Public admission score needs an official source on the reviewed school host allowlist.";
  }
  if (record.status === "PUBLISHED" && record.score !== null && !record.verifiedAt) {
    return "A numerical published score needs official-source verification.";
  }
  if (record.status === "NOT_PUBLISHED" && !record.verifiedAt) {
    return "A not-published claim needs official-source verification.";
  }
  return null;
}

export function scoreReviewProvenanceIssue(
  status: AdmissionScoreStatus,
  record: { sourceTitle: string | null; sourceDate: string | null; sourceExcerpt: string | null },
): string | null {
  if (!["PUBLISHED", "NOT_PUBLISHED"].includes(status)) return null;
  if (!record.sourceTitle?.trim() || !isCalendarDate(record.sourceDate) || !record.sourceExcerpt?.trim()) {
    return "Publication review requires an official source title, calendar date and excerpt.";
  }
  return null;
}

export function scoreComparisonIssue(
  left: ScoreComparisonShape,
  right: ScoreComparisonShape,
): string | null {
  if (left.scoreType !== "CUTOFF" || right.scoreType !== "CUTOFF") {
    return "Only cutoff scores can be compared.";
  }
  if (left.methodCode !== right.methodCode) return "Canonical admission methods differ.";
  if (left.scoringBasis !== right.scoringBasis) return "Scoring bases differ.";
  if (Number(left.scaleMaximum) !== Number(right.scaleMaximum)) return "Score scales differ.";

  const commonThreshold = /^COMMON_THRESHOLD(?::|$)/.test(left.scoringBasis);
  if (!commonThreshold && (
    !left.combinationCode?.trim() ||
    !right.combinationCode?.trim() ||
    left.combinationCode !== right.combinationCode
  )) {
    return "Subject combinations differ or are not known to be comparable.";
  }
  return null;
}

export function safeOfficialSourceUrl(value: string, allowedHostnames: readonly string[]): {
  hostname: string;
  normalizedUrl: string;
} | null {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }
  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (
    parsed.protocol !== "https:" ||
    parsed.username !== "" || parsed.password !== "" ||
    (parsed.port !== "" && parsed.port !== "443") ||
    !isPublicDnsHostname(hostname) ||
    !allowedHostnames.some(allowed => allowed.toLowerCase().replace(/\.$/, "") === hostname)
  ) return null;
  parsed.hostname = hostname;
  return { hostname, normalizedUrl: parsed.toString() };
}

export function isSafeReviewedHostname(hostname: string): boolean {
  return isPublicDnsHostname(hostname.toLowerCase().replace(/\.$/, ""));
}

export function normalizeOfficialHostname(value: string): string | null {
  const hostname = value.trim().toLowerCase().replace(/\.$/, "");
  return isPublicDnsHostname(hostname) ? hostname : null;
}

export function safeOfficialEvidenceUrl(value: string): string | null {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    return null;
  }
  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");
  if (
    parsed.protocol !== "https:" ||
    parsed.username !== "" || parsed.password !== "" ||
    (parsed.port !== "" && parsed.port !== "443") ||
    !isPublicDnsHostname(hostname)
  ) return null;
  parsed.hostname = hostname;
  return parsed.toString();
}

function trustedSourceHostname(sourceUrl: string | null, allowedHostname: string | null): boolean {
  if (!sourceUrl || !allowedHostname) return false;
  try {
    const parsed = new URL(sourceUrl);
    return parsed.protocol === "https:" &&
      parsed.username === "" && parsed.password === "" &&
      (parsed.port === "" || parsed.port === "443") &&
      isPublicDnsHostname(parsed.hostname.toLowerCase().replace(/\.$/, "")) &&
      parsed.hostname.toLowerCase().replace(/\.$/, "") === allowedHostname.toLowerCase().replace(/\.$/, "");
  } catch {
    return false;
  }
}

function isCalendarDate(value: string | null): boolean {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day;
}

function isPublicDnsHostname(hostname: string): boolean {
  if (
    hostname.length > 253 ||
    hostname.length < 4 ||
    !hostname.includes(".") ||
    hostname === "localhost" ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".lan") ||
    hostname.endsWith(".home") ||
    hostname.endsWith(".test") ||
    hostname.endsWith(".invalid") ||
    hostname.endsWith(".example") ||
    hostname.endsWith(".onion")
  ) return false;
  const labels = hostname.split(".");
  if (labels.some(label =>
    label.length < 1 || label.length > 63 ||
    !/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(label)
  )) return false;
  // URL.hostname is a bracketed IPv6 literal or dotted IPv4 address for IP URLs.
  return !/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname) &&
    !hostname.startsWith("[") &&
    /^[a-z0-9-]+(?:\.[a-z0-9-]+)*(?:\.[a-z]{2,63}|\.xn--[a-z0-9-]{2,59})$/.test(hostname);
}