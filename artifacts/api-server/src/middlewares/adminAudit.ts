import { getAuth } from "@clerk/express";
import type { Request, RequestHandler } from "express";
import { auditLogsTable, db } from "@workspace/db";
import { logger } from "../lib/logger";
import { describeAdminPath, keptFields } from "../lib/audit-entry";

/** POSTs that only calculate or show something. */
const READ_ONLY = /\/(?:preview|suggest|search|validate)$/;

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
