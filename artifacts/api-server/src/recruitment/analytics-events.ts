/**
 * Ghi nhận hành vi trên tin tuyển dụng (hiển thị, xem, click, lưu, chia sẻ, bấm ứng tuyển).
 * The event and its daily total are written by one statement, so a report never disagrees with the log.
 * Recruitment steps (application_submitted … probation_failed) are recorded by the database, see migration 0032.
 */
import type { Request } from "express";
import { sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import { BEHAVIOUR_EVENTS, EVENT_SOURCES, db, jobPostingsTable, type User } from "@workspace/db";
import { parse, rateLimit } from "./http";
import type { createAuth } from "./identity";
import { viewablePostingCondition } from "./job-search";

type EventName = (typeof BEHAVIOUR_EVENTS)[number];
export type Visit = { sessionId: string | null; source: (typeof EVENT_SOURCES)[number]; device: "mobile" | "tablet" | "desktop" | "unknown"; bot: boolean };

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|preview|facebookexternalhit|zalo-?bot|curl|wget|python-requests/i;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Raw impressions are only needed to tell repeats apart; reports read the daily totals. */
export const IMPRESSION_RETENTION_DAYS = 90;
/** The same reader doing the same thing on the same posting again within this time is a reload or a double tap. */
const REPEAT_SECONDS: Record<EventName, number> = { job_impression: 1800, job_view: 300, job_click: 5, job_save: 5, job_share: 5, apply_click: 5 };

/** The web app sends "X-CC-Visit: <browser id>;<source>" with every request; the device is read from the browser itself. */
export function visitOf(req: Request): Visit {
  const [id = "", source = ""] = (req.header("x-cc-visit") ?? "").split(";");
  const agent = req.header("user-agent") ?? "";
  return {
    sessionId: UUID.test(id) ? id.toLowerCase() : null,
    source: (EVENT_SOURCES as readonly string[]).includes(source) ? source as Visit["source"] : "unknown",
    device: !agent ? "unknown" : /ipad|tablet|android(?!.*mobile)/i.test(agent) ? "tablet" : /mobi|iphone|android/i.test(agent) ? "mobile" : "desktop",
    bot: BOT.test(agent),
  };
}

/**
 * Not counted: bots, sample postings, postings that are not public, repeats, and people looking at their own postings
 * (members of the company or school, platform admins).
 */
export async function recordEvents(visit: Visit, user: User | null, events: { eventId: string; name: EventName; publicId: string }[]): Promise<number> {
  if (visit.bot || !events.length || (!user && !visit.sessionId)) return 0;
  const rows = [...new Map(events.map((e) => [`${e.name}:${e.publicId}`, e])).values()]
    .map((e) => ({ event_id: e.eventId, event_name: e.name, public_id: e.publicId, repeat_seconds: REPEAT_SECONDS[e.name] }));
  const userId = user?.id ?? null;
  // A reader who signs in is the same person as before, so what this browser did anonymously becomes theirs.
  if (userId && visit.sessionId) {
    await db.execute(sql`update recruitment_events set user_id = ${userId} where session_id = ${visit.sessionId} and user_id is null and created_at > now() - interval '30 days'`);
  }
  const { rows: [done] } = await db.execute<{ n: number } & Record<string, unknown>>(sql`
    with input as (
      select * from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as x(event_id uuid, event_name text, public_id uuid, repeat_seconds int)
    ), added as (
      insert into recruitment_events (event_id, event_name, company_id, school_id, job_id, user_id, session_id, source, device)
      select i.event_id, i.event_name, ${jobPostingsTable.companyId}, ${jobPostingsTable.schoolId}, ${jobPostingsTable.id}, ${userId}::bigint, ${visit.sessionId}::uuid, ${visit.source}, ${visit.device}
      from input i join ${jobPostingsTable} on ${jobPostingsTable.publicId} = i.public_id
      where ${viewablePostingCondition}
        and not exists (select 1 from companies c where c.id = ${jobPostingsTable.companyId} and c.is_sample)
        and not exists (select 1 from company_memberships m where m.company_id = ${jobPostingsTable.companyId} and m.user_id = ${userId}::bigint and m.status = 'active')
        and not exists (select 1 from school_memberships m where m.user_id = ${user?.authProviderId ?? null}::text
          and (m.role in ('SYSTEM_ADMIN', 'SUPER_ADMIN') or m.school_id = ${jobPostingsTable.schoolId}))
        and not exists (select 1 from recruitment_events e where e.job_id = ${jobPostingsTable.id} and e.event_name = i.event_name
          and e.created_at > now() - make_interval(secs => i.repeat_seconds)
          and e.viewer_key = coalesce('u' || ${userId}::bigint::text, 's' || ${visit.sessionId}::uuid::text))
      on conflict (event_id) do nothing
      returning job_id, event_name, source, device, created_at
    ), daily as (
      insert into analytics_daily (day, job_id, source, device, impressions, views, clicks, saves, shares, apply_clicks)
      select (created_at at time zone 'Asia/Ho_Chi_Minh')::date, job_id, source, device,
        count(*) filter (where event_name = 'job_impression'), count(*) filter (where event_name = 'job_view'), count(*) filter (where event_name = 'job_click'),
        count(*) filter (where event_name = 'job_save'), count(*) filter (where event_name = 'job_share'), count(*) filter (where event_name = 'apply_click')
      from added group by 1, 2, 3, 4 order by 1, 2, 3, 4
      on conflict (day, job_id, source, device) do update set impressions = analytics_daily.impressions + excluded.impressions, views = analytics_daily.views + excluded.views,
        clicks = analytics_daily.clicks + excluded.clicks, saves = analytics_daily.saves + excluded.saves, shares = analytics_daily.shares + excluded.shares,
        apply_clicks = analytics_daily.apply_clicks + excluded.apply_clicks
    ), counter as (
      update job_postings set view_count = view_count + 1 where id in (select job_id from added where event_name = 'job_view')
    )
    select count(*)::int as n from added`);
  return Number(done?.n ?? 0);
}

/** Bounded per run; the worker calls it once an hour. */
export async function purgeOldImpressions(): Promise<number> {
  const result = await db.execute(sql`delete from recruitment_events where id in (
    select id from recruitment_events where event_name = 'job_impression' and created_at < now() - make_interval(days => ${IMPRESSION_RETENTION_DAYS}) limit 50000)`);
  return result.rowCount ?? 0;
}

export function analyticsEventRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  const perVisitor = rateLimit({ windowMs: 60_000, max: 120, key: (req) => `ev:${visitOf(req).sessionId ?? "none"}` });
  // job_save is written by the save endpoint itself, so a browser cannot claim one.
  const body = z.object({
    events: z.array(z.object({ eventId: z.uuid(), name: z.enum(BEHAVIOUR_EVENTS).exclude(["job_save"]), jobId: z.uuid() })).min(1).max(50),
  });
  router.post("/events", perVisitor, async (req, res) => {
    const { events } = parse(body, req.body);
    const user = await auth.currentUser(req, res);
    await recordEvents(visitOf(req), user, events.map((e) => ({ eventId: e.eventId, name: e.name, publicId: e.jobId })));
    res.sendStatus(204);
  });
  return router;
}
