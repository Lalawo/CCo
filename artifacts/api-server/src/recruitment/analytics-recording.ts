/**
 * Ghi nhận lượt ghé website, nguồn của tài khoản mới, lượt tìm ứng viên, điểm phù hợp lúc nộp và độ trễ API (phần G).
 * Recording never fails the request it is part of, except for the endpoint whose only job is to record.
 */
import { createHash } from "node:crypto";
import type { RequestHandler } from "express";
import { sql } from "drizzle-orm";
import { Router } from "express";
import { z } from "zod/v4";
import { db, type User } from "@workspace/db";
import { visitOf, type Visit } from "./analytics-events";
import { latencyBucket } from "./analytics-kpi";
import { parse, plainText, rateLimit } from "./http";
import type { createAuth } from "./identity";
import type { JobSearchQuery } from "./job-search";
import { loadPostings, loadProfiles } from "./match-data";
import { scorePair } from "./matching";

const quiet = async (work: Promise<unknown>, what: string) => { try { await work; } catch (error) { console.error(`${what} could not be recorded`, error); } };

// ── Lượt ghé website ──
export const VISIT_RETENTION_DAYS = 90;
/** Not counted: bots, browsers without an id, platform admins. A browser that returns the same day from the same place is still one visit. */
export async function recordVisit(visit: Visit, user: User | null, from: { medium: string; campaign: string }): Promise<boolean> {
  if (visit.bot || !visit.sessionId) return false;
  const { rows } = await db.execute(sql`
    with added as (
      insert into site_visits (day, visitor_id, source, medium, campaign, device)
      select (now() at time zone 'Asia/Ho_Chi_Minh')::date, ${visit.sessionId}::uuid, ${visit.source}, ${from.medium}, ${from.campaign}, ${visit.device}
      where not exists (select 1 from school_memberships m where m.user_id = ${user?.authProviderId ?? null}::text and m.role in ('SYSTEM_ADMIN', 'SUPER_ADMIN'))
      on conflict do nothing returning day, source, campaign
    )
    insert into site_daily (day, source, campaign, visits) select day, source, campaign, 1 from added
    on conflict (day, source, campaign) do update set visits = site_daily.visits + 1 returning visits`);
  return rows.length > 0;
}
/** Bounded per run; the worker calls it once an hour. */
export async function purgeOldVisits(): Promise<number> {
  const result = await db.execute(sql`delete from site_visits where ctid in (select ctid from site_visits where created_at < now() - make_interval(days => ${VISIT_RETENTION_DAYS}) limit 50000)`);
  return result.rowCount ?? 0;
}
const tag = z.string().max(100).default("").transform((v) => plainText(v).trim().toLowerCase());
export function visitRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  const perVisitor = rateLimit({ windowMs: 60_000, max: 20, key: (req) => `visit:${visitOf(req).sessionId ?? "none"}` });
  router.post("/visits", perVisitor, async (req, res) => {
    const from = parse(z.object({ medium: tag, campaign: tag }), req.body ?? {});
    await recordVisit(visitOf(req), await auth.currentUser(req, res), from);
    res.sendStatus(204);
  });
  return router;
}
/** The first visit of this browser in the last 30 days that did not come from the site itself decides where the account came from. */
export const recordAcquisition = (userId: number, visit: Visit) => quiet(db.execute(sql`
  insert into user_acquisition (user_id, source, medium, campaign)
  select ${userId}, coalesce(v.source, ${visit.source}), coalesce(v.medium, ''), coalesce(v.campaign, '') from (select 1) one left join lateral (
    select source, medium, campaign from site_visits where visitor_id = ${visit.sessionId}::uuid and created_at > now() - interval '30 days'
    order by (source in ('website', 'unknown')), created_at limit 1) v on true
  on conflict do nothing`), "Sign-up source");

// ── Tìm ứng viên ──
/** The same person running the same search again within five minutes is one search. */
export const recordSearch = (companyId: number, userId: number, filters: Record<string, unknown>, results: number) => {
  const used = JSON.stringify(Object.fromEntries(Object.entries(filters).filter(([, v]) => v != null && v !== "").sort(([a], [b]) => a.localeCompare(b))));
  return quiet(db.execute(sql`insert into candidate_search_events (company_id, user_id, filters, result_count) select ${companyId}, ${userId}, ${used}::jsonb, ${results}
    where not exists (select 1 from candidate_search_events e where e.company_id = ${companyId} and e.user_id = ${userId} and e.filters = ${used}::jsonb and e.created_at > now() - interval '5 minutes')`), "Talent search");
};

// ── Tìm việc ──
/** Long enough to compare a month with the same month a year before. */
export const JOB_SEARCH_RETENTION_DAYS = 400;
const REPEAT_SEARCH_MINUTES = 30;
const single = <T>(list: T[] | undefined) => (list?.length === 1 ? list[0]! : null);
/**
 * What somebody looked for and how many postings there were. Not counted: bots, browsers without an id, platform admins, further pages, a list
 * without any criterion, and the same search by the same browser again within half an hour.
 */
export const recordJobSearch = (visit: Visit, user: User | null, query: JobSearchQuery, results: number) => {
  const { page, pageSize: _size, sort: _sort, kind, ...asked } = query;
  const used = Object.entries(asked).filter(([, v]) => v != null && v !== "" && !(Array.isArray(v) && !v.length)).sort(([a], [b]) => a.localeCompare(b));
  if (visit.bot || !visit.sessionId || page !== 1 || !used.length) return Promise.resolve();
  const term = query.q ? plainText(query.q).toLowerCase().replace(/\s+/g, " ").trim() || null : null;
  const fingerprint = createHash("sha256").update(JSON.stringify([kind, ...used.map(([k, v]) => (k === "q" ? [k, term] : [k, v]))])).digest("hex").slice(0, 32);
  return quiet(db.execute(sql`
    insert into job_search_events (user_id, session_id, kind, term, industry_id, function_group_id, province_id, level, fingerprint, result_count, source, device)
    select ${user?.id ?? null}::bigint, ${visit.sessionId}::uuid, ${kind ?? null}, ${term}, (select id from job_industries where id = ${single(query.industryIds)}::int),
      (select coalesce(parent_id, id) from job_functions where id = ${single(query.functionIds)}::int), (select id from provinces where id = ${single(query.provinceIds)}::int), ${single(query.levels)}, ${fingerprint}, ${results}, ${visit.source}, ${visit.device}
    where not exists (select 1 from job_search_events e where e.session_id = ${visit.sessionId}::uuid and e.fingerprint = ${fingerprint} and e.created_at > now() - make_interval(mins => ${REPEAT_SEARCH_MINUTES}))
      and not exists (select 1 from school_memberships m where m.user_id = ${user?.authProviderId ?? null}::text and m.role in ('SYSTEM_ADMIN', 'SUPER_ADMIN'))`), "Job search");
};
/** Bounded per run; the worker calls it once an hour. */
export async function purgeOldJobSearches(): Promise<number> {
  const result = await db.execute(sql`delete from job_search_events where id in (select id from job_search_events where created_at < now() - make_interval(days => ${JOB_SEARCH_RETENTION_DAYS}) limit 50000)`);
  return result.rowCount ?? 0;
}

// ── Mức phù hợp lúc nộp ──
/** Raised whenever the rules in matching.ts change, so scores of different rules are never mixed up. */
export const MATCH_VERSION = 1;
export const recordMatchScore = (applicationId: number, postingId: number, profileId: number) => quiet((async () => {
  const [postings, profiles] = await Promise.all([loadPostings([postingId]), loadProfiles([profileId])]);
  const posting = postings.get(postingId), profile = profiles.get(profileId);
  if (!posting || !profile) return;
  const score = Math.max(0, Math.min(100, Math.round(scorePair(profile, posting).score)));
  await db.execute(sql`insert into application_match_scores (application_id, score, version) values (${applicationId}, ${score}, ${MATCH_VERSION}) on conflict do nothing`);
})(), "Match score");

// ── Độ trễ API ──
const waiting = new Map<string, { hour: number; bucket: number; requests: number; errors: number }>();
export function countResponse(ms: number, status: number, at = Date.now()): void {
  const hour = Math.floor(at / 3_600_000) * 3_600_000, bucket = latencyBucket(ms), key = `${hour}:${bucket}`;
  const row = waiting.get(key) ?? { hour, bucket, requests: 0, errors: 0 };
  row.requests += 1;
  if (status >= 500) row.errors += 1;
  waiting.set(key, row);
}
/** Several instances add to the same row. What could not be stored is tried again with the next flush. */
export async function flushLatency(): Promise<void> {
  const rows = [...waiting.values()];
  if (!rows.length) return;
  waiting.clear();
  try {
    await db.execute(sql`insert into api_latency (hour, upper_ms, requests, errors)
      select to_timestamp(hour / 1000.0), bucket, requests, errors from jsonb_to_recordset(${JSON.stringify(rows)}::jsonb) as x(hour float8, bucket int, requests int, errors int)
      on conflict (hour, upper_ms) do update set requests = api_latency.requests + excluded.requests, errors = api_latency.errors + excluded.errors`);
  } catch (error) {
    for (const r of rows) { const key = `${r.hour}:${r.bucket}`, now = waiting.get(key); waiting.set(key, now ? { ...now, requests: now.requests + r.requests, errors: now.errors + r.errors } : r); }
    throw error;
  }
}
/** Times every API answer. The site's own health check runs every minute and would only flatter the figure. */
export const measureLatency: RequestHandler = (req, res, next) => {
  if (req.path === "/healthz") return next();
  const started = process.hrtime.bigint();
  res.once("finish", () => countResponse(Number(process.hrtime.bigint() - started) / 1e6, res.statusCode));
  next();
};
export function startLatencyRecorder(log: { error: (o: unknown, m: string) => void }, everyMs = 60_000): void {
  setInterval(() => void flushLatency().catch((err) => log.error({ err }, "API latency could not be stored")), everyMs).unref();
}

