/**
 * Ghi nhận ngày hoạt động của tài khoản, lượt xem trang doanh nghiệp và trang trường, lịch sử theo dõi, uptime.
 * Events on postings are recorded in analytics-events.ts.
 */
import { sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import { PAGE_TYPES, db, type User } from "@workspace/db";
import { visitOf, type Visit } from "./analytics-events";
import { vietnamToday } from "./analytics-kpi";
import { parse, rateLimit } from "./http";
import type { createAuth } from "./identity";

// ── Ngày hoạt động ──
let markedDay = "";
const marked = new Set<number>();
/** The first signed-in request of a day writes one row; the rest of that day only looks in memory. Never fails the request it is part of. */
export async function markActive(userId: number): Promise<void> {
  const day = vietnamToday();
  if (day !== markedDay) { markedDay = day; marked.clear(); }
  if (marked.has(userId)) return;
  marked.add(userId);
  try { await db.execute(sql`insert into user_activity_days (user_id, day) values (${userId}, ${day}::date) on conflict do nothing`); }
  catch { marked.delete(userId); }
}

// ── Lượt xem trang ──
type PageType = (typeof PAGE_TYPES)[number];
/** Raw views are only needed to tell repeats apart and to count people; the totals stay in page_daily. */
export const PAGE_VIEW_RETENTION_DAYS = 90;
const REPEAT_SECONDS = 300;

/** Not counted: bots, sample companies, pages that are not public, reloads, members of the company or school, and platform admins. */
export async function recordPageView(visit: Visit, user: User | null, view: { eventId: string; pageType: PageType; id: number }): Promise<boolean> {
  if (visit.bot || (!user && !visit.sessionId)) return false;
  const userId = user?.id ?? null;
  if (userId && visit.sessionId) {
    await db.execute(sql`update page_events set user_id = ${userId} where session_id = ${visit.sessionId} and user_id is null and created_at > now() - interval '30 days'`);
  }
  const page = view.pageType === "company"
    ? sql`select c.id from companies c where c.id = ${view.id} and c.status <> 'inactive' and not c.is_sample and not exists (select 1 from company_memberships m where m.company_id = c.id and m.user_id = ${userId}::bigint and m.status = 'active')`
    : sql`select s.id from schools s where s.id = ${view.id} and not exists (select 1 from school_memberships m where m.school_id = s.id and m.user_id = ${user?.authProviderId ?? null}::text)`;
  const { rows } = await db.execute(sql`
    with added as (
      insert into page_events (event_id, page_type, entity_id, user_id, session_id, source, device)
      select ${view.eventId}::uuid, ${view.pageType}, p.id, ${userId}::bigint, ${visit.sessionId}::uuid, ${visit.source}, ${visit.device} from (${page}) p
      where not exists (select 1 from school_memberships m where m.user_id = ${user?.authProviderId ?? null}::text and m.role in ('SYSTEM_ADMIN', 'SUPER_ADMIN'))
        and not exists (select 1 from page_events e where e.page_type = ${view.pageType} and e.entity_id = p.id and e.created_at > now() - make_interval(secs => ${REPEAT_SECONDS})
          and e.viewer_key = coalesce('u' || ${userId}::bigint::text, 's' || ${visit.sessionId}::uuid::text))
      on conflict (event_id) do nothing returning entity_id, source, created_at
    )
    insert into page_daily (day, page_type, entity_id, source, views)
    select (created_at at time zone 'Asia/Ho_Chi_Minh')::date, ${view.pageType}, entity_id, source, 1 from added
    on conflict (day, page_type, entity_id, source) do update set views = page_daily.views + excluded.views returning views`);
  return rows.length > 0;
}
/** Bounded per run; the worker calls it once an hour. */
export async function purgeOldPageViews(): Promise<number> {
  const result = await db.execute(sql`delete from page_events where id in (select id from page_events where created_at < now() - make_interval(days => ${PAGE_VIEW_RETENTION_DAYS}) limit 50000)`);
  return result.rowCount ?? 0;
}
export function pageViewRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  const perVisitor = rateLimit({ windowMs: 60_000, max: 60, key: (req) => `pv:${visitOf(req).sessionId ?? "none"}` });
  const body = z.object({ eventId: z.uuid(), pageType: z.enum(PAGE_TYPES), id: z.number().int().positive().max(2_147_483_647) });
  router.post("/page-views", perVisitor, async (req, res) => {
    const view = parse(body, req.body);
    await recordPageView(visitOf(req), await auth.currentUser(req, res), view);
    res.sendStatus(204);
  });
  return router;
}

// ── Theo dõi doanh nghiệp ──
/** The follow and its history are written by one statement, and only when something changed. */
export async function setFollowing(companyId: number, userId: number, following: boolean): Promise<void> {
  const change = following
    ? sql`insert into company_followers (company_id, user_id) values (${companyId}, ${userId}) on conflict do nothing returning company_id, user_id`
    : sql`delete from company_followers where company_id = ${companyId} and user_id = ${userId} returning company_id, user_id`;
  await db.execute(sql`with changed as (${change}) insert into company_follower_history (company_id, user_id, action) select company_id, user_id, ${following ? "follow" : "unfollow"} from changed`);
}

// ── Uptime ──
export const UPTIME_SLOT_SECONDS = 300;
/** A slot is good when at least one check in it succeeded, so several instances or a quick restart do not count against the site. */
export async function recordUptime(ok: boolean, latencyMs: number | null): Promise<void> {
  await db.execute(sql`insert into uptime_checks (checked_at, ok, latency_ms) values (to_timestamp(floor(extract(epoch from now()) / ${UPTIME_SLOT_SECONDS}) * ${UPTIME_SLOT_SECONDS}), ${ok}, ${latencyMs})
    on conflict (checked_at) do update set ok = uptime_checks.ok or excluded.ok, latency_ms = coalesce(excluded.latency_ms, uptime_checks.latency_ms)`);
}
/** Asks this server's own health address every minute. While the server is down nothing is written, and the report counts the gap as downtime. */
export function startUptimeMonitor(log: { error: (o: unknown, m: string) => void }, port: number, everyMs = 60_000): void {
  const check = async () => {
    const started = Date.now();
    const ok = await fetch(`http://127.0.0.1:${port}/api/healthz`, { signal: AbortSignal.timeout(10_000) }).then((r) => r.ok, () => false);
    await recordUptime(ok, ok ? Date.now() - started : null).catch((err) => log.error({ err }, "Uptime check could not be stored"));
  };
  void check();
  setInterval(() => void check(), everyMs).unref();
}
