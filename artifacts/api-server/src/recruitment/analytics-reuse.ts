/**
 * Two ways to not compute the same figures twice.
 *   `sharedWhileRunning`  several reports of one screen ask the same question at the same moment: it is asked once.
 *   `reportCache`         a finished platform report is sent again. After a few minutes it is marked as old: the page shows it at once,
 *                         with the time it was computed, and asks for a new one in the background.
 */
import type { RequestHandler } from "express";

/** Same arguments, same promise, but only until it settles: nothing old is ever returned. Callers must not change the result. */
export function sharedWhileRunning<A extends unknown[], R>(work: (...args: A) => Promise<R>): (...args: A) => Promise<R> {
  const running = new Map<string, Promise<R>>();
  return (...args) => {
    // Sorted, because the same scope is put together in different orders.
    const key = JSON.stringify(args, (_name, value) => (value && typeof value === "object" && !Array.isArray(value) ? Object.fromEntries(Object.entries(value).sort(([a], [b]) => (a < b ? -1 : 1))) : value));
    const found = running.get(key);
    if (found) return found;
    const promise = work(...args).finally(() => running.delete(key));
    running.set(key, promise);
    return promise;
  };
}

export const REPORT_FRESH_MS = 5 * 60_000;
/** Older than this is not worth showing even for a moment. */
export const REPORT_KEPT_MS = 12 * 3_600_000;
const MAX_BYTES = 32 * 1024 * 1024;
/**
 * Reports on the whole platform: the same for every platform admin. Left out are lists people edit (leads, orders, costs, targets, saved
 * views), searches, and everything of one company or school, which is quick and must stay behind its own access check.
 */
const REPORT = /^\/(model|overview|dashboard|operations|accounts|unclaimed|connections|service|customers|health|talent|pathways|indexes|acquisition|outcomes|care|branding|companies|jobs|recruitment|revenue|schools|breakdown|cross|performance|company-activity|users\/(activity|retention)|market\/(balance|skills)|dimensions\/[a-z_]+)$/;
type Entry = { body: string; at: number };

/** Mount behind the check for platform admins: it answers without asking who is reading. */
export function reportCache(freshMs = REPORT_FRESH_MS, now: () => number = Date.now): RequestHandler {
  const done = new Map<string, Entry>(), running = new Map<string, Promise<Entry | null>>();
  let bytes = 0, version = 0;
  const drop = (key: string) => { const old = done.get(key); if (old) { bytes -= old.body.length; done.delete(key); } };
  const keep = (key: string, entry: Entry) => {
    drop(key);
    if (entry.body.length > MAX_BYTES / 4) return;
    done.set(key, entry);
    bytes += entry.body.length;
    // Oldest first: a Map keeps the order things were added in.
    for (const [other, { at }] of done) { if (bytes <= MAX_BYTES && now() - at < REPORT_KEPT_MS) break; drop(other); }
  };
  return async (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      // Whatever was changed here (a cost, an order, a target) must show in the next report, also in one being computed right now.
      const forget = () => { version++; done.clear(); running.clear(); bytes = 0; };
      forget();
      res.once("finish", forget);
      return next();
    }
    if (req.method !== "GET" || !REPORT.test(req.path)) return next();
    const query = new URLSearchParams(req.originalUrl.split("?")[1] ?? "");
    query.sort();
    const key = `${req.path}?${query}`;
    const send = (entry: Entry) => {
      if (now() - entry.at >= freshMs) res.setHeader("X-Report-Stale", "1");
      res.setHeader("Cache-Control", "private, no-store");
      res.setHeader("X-Report-Time", new Date(entry.at).toISOString());
      res.type("json").send(entry.body);
    };
    const found = done.get(key);
    if (found && now() - found.at < REPORT_KEPT_MS && !req.headers["x-report-refresh"]) return send(found);
    const other = running.get(key);
    if (other) {
      const entry = await other;
      if (entry) return send(entry);
    }
    let settle: (entry: Entry | null) => void = () => {};
    const started = version, promise = new Promise<Entry | null>((resolve) => { settle = resolve; });
    running.set(key, promise);
    const finish = (entry: Entry | null) => { if (running.get(key) === promise) running.delete(key); settle(entry); };
    res.once("finish", () => finish(null));
    const json = res.json.bind(res);
    res.json = (value: unknown) => {
      if (res.statusCode !== 200) { finish(null); return json(value); }
      const entry = { body: JSON.stringify(value), at: now() };
      if (started === version) keep(key, entry);
      finish(entry);
      send(entry);
      return res;
    };
    next();
  };
}
