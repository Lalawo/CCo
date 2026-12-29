import { getAuth } from "@clerk/express";
import type { Request, RequestHandler } from "express";
import { auditLogsTable, db } from "@workspace/db";
import { logger } from "../lib/logger";

const ID = /^(?:\d+|[0-9a-f]{8}-[0-9a-f-]{27}|[0-9a-f]{64})$/i;
/** Only these answers of the admin are copied into the log. Everything else in a request may hold personal data or secrets. */
const KEPT_FIELDS = ["decision", "action", "status", "role", "grant", "active", "enabled", "reason", "note"];
/** POSTs that only calculate or show something. */
const READ_ONLY = /\/(?:preview|suggest|search|validate)$/;

/** "/admin/recruitment/job-postings/<uuid>/decision" becomes what was touched and which one. */
export function describeAdminPath(path: string): { entityType: string; entityId: string } {
  // These two are addressed by a name instead of a number.
  const named = /^\/admin\/(discovery-content|job-crawler\/sources)\/([^/]+)(\/.*)?$/.exec(path);
  if (named) return { entityType: `${named[1]}${named[3] ?? ""}`, entityId: decodeURIComponent(named[2]!).slice(0, 200) };
  const parts = path.replace(/^\/admin\/?/, "").split("/").filter(Boolean);
  return { entityType: parts.filter((x) => !ID.test(x)).join("/").slice(0, 200) || "admin", entityId: parts.find((x) => ID.test(x)) ?? "-" };
}

export function keptFields(body: unknown): Record<string, unknown> | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const kept = Object.entries(body).filter(([k, v]) => KEPT_FIELDS.includes(k) && ["string", "number", "boolean"].includes(typeof v))
    .map(([k, v]) => [k, typeof v === "string" ? v.slice(0, 300) : v]);
  return kept.length ? Object.fromEntries(kept) : null;
}

/**
 * Records every change a platform admin makes through /admin/*, once it has succeeded (ADM-10).
 * It runs behind the admin guard and never delays or breaks the request itself.
 */
export function adminAudit(actorOf: (req: Request) => string | null = (req) => getAuth(req).userId ?? null): RequestHandler {
  return (req, res, next) => {
    const path = req.path.replace(/\/+$/, "");
    if (!path.startsWith("/admin/") || ["GET", "HEAD", "OPTIONS"].includes(req.method) || READ_ONLY.test(path)) { next(); return; }
    res.once("finish", () => {
      if (res.statusCode >= 400) return;
      db.insert(auditLogsTable).values({ ...describeAdminPath(path), actorUserId: actorOf(req), action: req.method, afterJson: keptFields(req.body) })
        .catch((err) => logger.error({ err }, "admin audit log failed"));
    });
    next();
  };
}
