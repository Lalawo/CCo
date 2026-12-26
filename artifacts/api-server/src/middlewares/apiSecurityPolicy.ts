export type GuardPolicy = "public" | "education" | "admin" | "school-data" | "school-portal" | "delegated";

function isPublicRead(method: string, path: string): boolean {
  if (method !== "GET" && method !== "HEAD") return false;
  return [
    /^\/healthz\/?$/,
    /^\/auth\/status\/?$/,
    /^\/jobs(?:\/[^/]+)?\/?$/,
    /^\/internships(?:\/[^/]+)?\/?$/,
    /^\/companies(?:\/[^/]+)?\/?$/,
    /^\/companies\/\d+\/logo\/?$/,
    /^\/schools(?:\/[^/]+)?\/?$/,
    /^\/admissions(?:\/\d+)?\/?$/,
    /^\/admission-scores\/?$/,
    /^\/admission-scores\/compare\/?$/,
    /^\/discovery-content\/?$/,
    /^\/career-fairs(?:\/[^/]+)?\/?$/,
    /^\/job-industries\/?$/,
    /^\/site-features\/?$/,
    /^\/website\/?$/,
    /^\/dashboard\/(?:stats|recent-jobs|recent-companies|upcoming-career-fairs)\/?$/,
  ].some((pattern) => pattern.test(path));
}

export function apiGuardPolicy(method: string, rawPath: string): GuardPolicy {
  const path = rawPath.replace(/\/+$/, "") || "/";
  // Recruitment v2 authenticates and checks ownership inside each handler (see src/recruitment).
  if (path === "/v2" || path.startsWith("/v2/")) return "delegated";
  // Company and school reports resolve the owner from the session and check membership themselves.
  if (/^\/(?:company|school)\/analytics(?:\/|$)/.test(path)) return "delegated";
  if (path === "/auth/test-login" && method === "POST") return "public";
  if (path.startsWith("/education/") || /^\/students\/\d+\/timeline$/.test(path)) return "education";
  if (/^\/schools\/\d+\/admission-news(?:\/[^/]+)?$/.test(path)) return "education";
  if (method === "POST" && /^\/admissions\/\d+\/inquiries$/.test(path)) return "public";
  if (path === "/healthz" || isPublicRead(method, path)) return "public";
  if (
    path === "/admin" || path.startsWith("/admin/") ||
    path === "/candidates" || path.startsWith("/candidates/") ||
    path === "/applications" || path.startsWith("/applications/") ||
    path === "/candidate" || path.startsWith("/candidate/") ||
    path === "/employer" || path.startsWith("/employer/") ||
    path === "/dashboard/application-pipeline"
  ) return "admin";
  if (path === "/school/data-connections" || path.startsWith("/school/data-connections/")) {
    return "school-data";
  }
  if (path === "/school" || path.startsWith("/school/")) return "school-portal";
  if (method !== "GET" && method !== "HEAD" && method !== "OPTIONS") return "admin";
  // Only explicit public routes are anonymous; unknown legacy reads deny by default.
  return method === "OPTIONS" ? "public" : "admin";
}