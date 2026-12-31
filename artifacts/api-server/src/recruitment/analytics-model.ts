/**
 * Mô hình dữ liệu của báo cáo tương tác (phần L). One answer holds everything a report page needs, as fact tables that share the same
 * dimensions, so the page can filter every chart by a click without asking again.
 * Every measure can be added up over any selection. Figures that cannot (people, medians) are left to the other reports.
 */
import { sql, type SQL } from "drizzle-orm";
import { db } from "@workspace/db";
import { daysIn, previousPeriod, vietnamToday } from "./analytics-kpi";
import { REACHABLE_DAYS, places, reachable } from "./analytics-market";
import { TZ, all, between, postings, trackingInfo, type Scope } from "./analytics-queries";
import { HttpError } from "./http";

/** Order of the columns that open every row of a fact table about postings. The page reads rows by position. */
export const MODEL_DIMENSIONS = ["industry", "group", "level", "province", "kind", "managed"] as const;
const DIMS = sql`bj.industry_id as industry, bj.function_group_id as "group", bj.level, bj.province_id as province, bj.kind, bj.managed::int as managed`;
/** More rows than this are too slow to filter in a browser. */
export const MODEL_MAX_ROWS = 60_000;
/** A search term fewer people than this have typed may say who they are, so it is not shown. */
export const TERM_MIN_PEOPLE = 3;
const TERMS = 80;

type Cell = string | number | null;
type Table = { columns: string[]; rows: Cell[][] };
/** Column by column in the order of the select. */
async function table(query: SQL, columns: string[]): Promise<Table> {
  const { rows } = await db.execute<Record<string, Cell>>(sql`${query} limit ${MODEL_MAX_ROWS + 1}`);
  return { columns, rows: rows.map((r) => columns.map((c) => r[c] ?? null)) };
}
class TooManyRows extends Error {}
const checked = (t: Table) => { if (t.rows.length > MODEL_MAX_ROWS) throw new TooManyRows(); return t; };

/** `platform`: with searches and the people who can be reached, which say something about everybody and not about one owner. */
export async function analyticsModel(s: Scope, platform: boolean) {
  const units = daysIn(s.period) > 92 ? ["month"] as const : ["day", "month"] as const;
  for (const unit of units) {
    try { return await build(s, platform, unit); } catch (error) { if (!(error instanceof TooManyRows)) throw error; }
  }
  throw new HttpError(400, "Kỳ này có quá nhiều dữ liệu để lọc trực tiếp trên trang. Hãy chọn kỳ ngắn hơn.");
}

async function build(s: Scope, platform: boolean, unit: "day" | "month") {
  const before = previousPeriod(s.period), whole = { ...s.period, from: before.from, start: before.start };
  const from = sql`${s.period.start.toISOString()}::timestamptz`, format = sql.raw(unit === "day" ? `'YYYY-MM-DD'` : `'YYYY-MM'`);
  /** `now`: 1 in the period, 0 in the one before, which has the same length and is only there to compare with. */
  const time = (column: SQL) => sql`(${column} >= ${from})::int as now, to_char(${column} at time zone ${TZ}, ${format}) as bucket`;
  const jobs = sql`job_postings jp join bi_dim_job bj on bj.job_id = jp.id`, scope = postings(s);
  const about = ["now", "bucket", ...MODEL_DIMENSIONS], grouped = (n: number) => sql.raw(`group by ${Array.from({ length: n }, (_, i) => i + 1).join(", ")}`);
  const asked = sql`e.created_at`;
  const [applications, engagement, opened, demand, searches, supply, tracking, meta] = await Promise.all([
    table(sql`select ${time(sql`fa.applied_at`)}, ${DIMS}, fa.source, fa.outcome, count(*)::int as applications, sum(fa.valid)::int as valid, sum(fa.interviewed)::int as interviewed, sum(fa.offered)::int as offered, sum(fa.hired)::int as hired
      from bi_fact_application fa join ${jobs} on jp.id = fa.job_id where ${all([between(sql`fa.applied_at`, whole), scope])} ${grouped(10)}`, [...about, "source", "outcome", "applications", "valid", "interviewed", "offered", "hired"]),
    table(sql`select (fe.day >= ${s.period.from}::date)::int as now, to_char(fe.day, ${format}) as bucket, ${DIMS}, fe.source, sum(fe.views)::int as views, sum(fe.apply_clicks)::int as apply_clicks
      from bi_fact_engagement fe join ${jobs} on jp.id = fe.job_id where ${all([sql`fe.day between ${whole.from}::date and ${s.period.to}::date`, scope])} ${grouped(9)} having sum(fe.views) + sum(fe.apply_clicks) > 0`, [...about, "source", "views", "apply_clicks"]),
    table(sql`select ${time(sql`bj.published_at`)}, ${DIMS}, bj.salary_band, count(*)::int as jobs, sum(bj.openings)::int as openings from ${jobs} where ${all([between(sql`bj.published_at`, whole), scope])} ${grouped(9)}`, [...about, "salary_band", "jobs", "openings"]),
    // Today, whatever period is chosen.
    table(sql`select ${DIMS}, bj.salary_band, count(*)::int as jobs, sum(bj.openings)::int as openings from ${jobs} where ${all([sql`bj.on_show`, scope])} ${grouped(7)}`, [...MODEL_DIMENSIONS, "salary_band", "jobs", "openings"]),
    !platform ? null : table(sql`with typed as (select e.*, cc_unaccent(e.term) as plain from job_search_events e where ${between(asked, whole)}),
        known as (select plain, mode() within group (order by term) as term from typed where plain is not null and created_at >= ${from} group by plain having count(distinct viewer_key) >= ${TERM_MIN_PEOPLE} order by count(*) desc, plain limit ${TERMS})
      select ${time(asked)}, e.industry_id as industry, e.function_group_id as "group", e.level, e.province_id as province, e.kind, e.source, k.term, count(*)::int as searches, count(e.plain)::int as typed, count(*) filter (where e.result_count = 0)::int as empty
      from typed e left join known k on k.plain = e.plain ${grouped(9)}`, ["now", "bucket", "industry", "group", "level", "province", "kind", "source", "term", "searches", "typed", "empty"]),
    // One row per combination of wishes, so somebody open to two provinces is still one person in a total.
    !platform ? null : table(sql`select cp.desired_industry_ids as industries, ${places} as provinces, cp.current_level as level, count(*)::int as people from candidate_profiles cp join users u on u.id = cp.user_id where ${reachable({ period: s.period, basis: "period" })} group by 1, 2, 3`, ["industries", "provinces", "level", "people"]),
    trackingInfo(s.period),
    db.execute<{ since: string }>(sql`select (search_since at time zone ${TZ})::date::text as since from analytics_meta`),
  ]);
  const facts = { applications: checked(applications), engagement: checked(engagement), postings: checked(opened), demand: checked(demand), ...(searches ? { searches: checked(searches) } : {}), ...(supply ? { supply: checked(supply) } : {}) };
  const [industries, groups, provinces] = await Promise.all([
    db.execute<{ id: number; name: string }>(sql`select id, label as name from job_industries order by sort_order, label`),
    db.execute<{ id: number; name: string }>(sql`select id, label as name from job_functions where parent_id is null order by sort_order, label`),
    db.execute<{ id: number; name: string; region: string }>(sql`select id, name, region from provinces order by name`),
  ]);
  const searchSince = meta.rows[0]?.since ?? vietnamToday();
  return {
    period: { from: s.period.from, to: s.period.to }, previous_period: { from: before.from, to: before.to }, unit, as_of: vietnamToday(), basis: "cohort" as const, tracking,
    searching: { since: searchSince, complete: s.period.from >= searchSince }, rules: { term_min_people: TERM_MIN_PEOPLE, reachable_days: REACHABLE_DAYS },
    dimensions: { industry: industries.rows, group: groups.rows, province: provinces.rows }, facts,
  };
}
