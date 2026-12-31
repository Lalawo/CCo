/**
 * Thống kê theo chiều: ngành, vị trí, cấp bậc, địa điểm, doanh nghiệp, và hai chiều kết hợp.
 * People and applications are counted by `countMetrics`, like every other report. This file adds what belongs to the postings
 * themselves: openings, salaries, how long hiring takes, growth, and the signals drawn from them.
 */
import { sql, type SQL } from "drizzle-orm";
import { JOB_LEVELS, db } from "@workspace/db";
import { bucketsOf, conversionRates, emptyCounts, growthRate, lastMonths, percent, previousPeriod, ratio, type Counts } from "./analytics-kpi";
import { stepTimes } from "./analytics-dashboard";
import { DIMENSION_COLUMN, TZ, all, between, companyIs, countMetrics, jobStatus, live, pairKey, postings, registered, shownIn, totals, type Dimension, type Row, type Scope } from "./analytics-queries";
import { sharedWhileRunning } from "./analytics-reuse";

type By = "none" | Dimension | readonly [Dimension, Dimension];
const column = (d: Dimension) => (d === "company" ? sql`jp.company_id::text` : DIMENSION_COLUMN[d]);
const keyOf = (by: By) => (by === "none" ? sql`''` : typeof by === "string" ? sql`coalesce(${column(by)}, '')` : sql`coalesce(${column(by[0])}, '') || '|' || coalesce(${column(by[1])}, '')`);
/** Always with the dimensions: salaries and positions come from there. */
const JOBS = sql`job_postings jp join recruitment_job_dimensions jd on jd.job_id = jp.id`;

type Postings = {
  companies: number; jobs: number; new_jobs: number; active_jobs: number; openings: number; new_openings: number; active_openings: number; positions: number;
  salary_min: number | null; salary_max: number | null; salary_median: number | null; salary_average: number | null; salary_jobs: number;
};
const noPostings = (): Postings => ({ companies: 0, jobs: 0, new_jobs: 0, active_jobs: 0, openings: 0, new_openings: 0, active_openings: 0, positions: 0, salary_min: null, salary_max: null, salary_median: null, salary_average: null, salary_jobs: 0 });
/** `jobs`, `openings`, companies and salaries: postings on show in the period. `new_…`: published in it. `active_…`: on show right now. */
const figuresOf = sharedWhileRunning(async (s: Omit<Scope, "basis" | "source">, by: By): Promise<Map<string, Postings>> => {
  const { rows } = await db.execute<Postings & { key: string }>(sql`
    select key, count(distinct company_id) filter (where shown)::int as companies, count(*) filter (where shown)::int as jobs, count(*) filter (where fresh)::int as new_jobs, count(*) filter (where active)::int as active_jobs,
      coalesce(sum(openings) filter (where shown), 0)::int as openings, coalesce(sum(openings) filter (where fresh), 0)::int as new_openings, coalesce(sum(openings) filter (where active), 0)::int as active_openings,
      count(distinct function_id) filter (where shown)::int as positions,
      min(salary_low) filter (where shown)::float8 as salary_min, max(salary_high) filter (where shown)::float8 as salary_max, count(salary_mid) filter (where shown)::int as salary_jobs,
      round(percentile_cont(0.5) within group (order by salary_mid) filter (where shown))::float8 as salary_median, round(avg(salary_mid) filter (where shown))::float8 as salary_average
    from (select ${keyOf(by)} as key, jd.*, ${shownIn(s.period)} as shown, coalesce(${between(sql`jp.published_at`, s.period)}, false) as fresh, (${live} and ${jobStatus} = 'published') as active
      from ${JOBS} where ${postings(s)}) x
    where shown or fresh or active group by key`);
  return new Map(rows.map(({ key, ...figures }) => [key, figures]));
});
/** Postings know neither the source of a reader nor the way applications are counted, so both are left out before asking. */
const postingFigures = ({ basis: _basis, source: _source, ...s }: Scope, by: By) => figuresOf(s, by);

/** Only what was published in the period, for the comparison with the one before. */
const publishedIn = sharedWhileRunning(async (s: Scope, by: By) => {
  const { rows } = await db.execute<{ key: string; new_jobs: number; new_openings: number } & Row>(sql`select ${keyOf(by)} as key, count(*)::int as new_jobs, coalesce(sum(jd.openings), 0)::int as new_openings
    from ${JOBS} where ${all([between(sql`jp.published_at`, s.period), postings(s)])} group by 1`);
  return new Map(rows.map(({ key, ...found }) => [key, found]));
});

type Times = { hire: number | null; fill: number | null };
/** Average days from application to hire, and from publishing to the last opening filled. Same rules as `efficiency`. */
const hiringTimes = sharedWhileRunning(async (s: Scope, by: By): Promise<Map<string, Times>> => {
  const hired = sql`application_milestones m join job_applications a on a.id = m.application_id join (${JOBS}) on jp.id = a.job_posting_id`;
  const channel = s.source ? sql`a.channel = ${s.source}` : undefined;
  const [hire, fill] = await Promise.all([
    db.execute<{ key: string; days: number } & Row>(sql`select ${keyOf(by)} as key, round(avg(extract(epoch from m.reached_at - a.applied_at) / 86400)::numeric, 1)::float8 as days
      from ${hired} where ${all([sql`m.event_name = 'candidate_hired'`, between(s.basis === "cohort" ? sql`a.applied_at` : sql`m.reached_at`, s.period), postings(s), channel])} group by 1`),
    db.execute<{ key: string; days: number } & Row>(sql`select key, round(avg(extract(epoch from filled_at - published_at) / 86400)::numeric, 1)::float8 as days from (
        select ${keyOf(by)} as key, jp.published_at, m.reached_at as filled_at, jp.headcount, row_number() over (partition by jp.id order by m.reached_at) as nth
        from ${hired} where ${all([sql`m.event_name = 'candidate_hired' and jp.headcount > 0 and jp.published_at is not null`, postings(s)])}) x
      where nth = headcount and ${between(sql`filled_at`, s.period)} group by key`),
  ]);
  const out = new Map<string, Times>();
  for (const r of hire.rows) out.set(r.key, { hire: r.days, fill: null });
  for (const r of fill.rows) out.set(r.key, { hire: out.get(r.key)?.hire ?? null, fill: r.days });
  return out;
});

/** When a figure is worth a warning. Small groups are left alone: a handful of people proves nothing. */
export const SIGNAL_RULES = { min_viewers: 100, apply_rate_below: 2, min_applications: 20, hire_rate_below: 2, min_hires: 3, slower_than_average: 1.5, min_openings: 5, applicants_per_opening_below: 1, growth_gap: 20 } as const;
export const SIGNALS = ["low_apply", "low_hire", "slow_hiring", "shortage", "demand_ahead"] as const;
export type Signal = (typeof SIGNALS)[number];

function figure(c: Counts, before: Counts, p: Postings, pBefore: Pick<Postings, "new_jobs" | "new_openings">, t: Times | undefined) {
  return {
    ...p, metrics: c, conversion: conversionRates(c),
    applications_per_job: ratio(c.total_applications, p.jobs, 1), hired_per_job: ratio(c.hired, p.jobs, 2), applicants_per_opening: ratio(c.unique_applicants, p.openings, 1),
    average_time_to_hire: t?.hire ?? null, average_time_to_fill: t?.fill ?? null,
    previous: { new_jobs: pBefore.new_jobs, new_openings: pBefore.new_openings, unique_applicants: before.unique_applicants, hired: before.hired },
    growth: { jobs: growthRate(p.new_jobs, pBefore.new_jobs), openings: growthRate(p.new_openings, pBefore.new_openings), applicants: growthRate(c.unique_applicants, before.unique_applicants) },
  };
}
export type Figure = ReturnType<typeof figure>;
function signalsOf(f: Figure, averageDays: number | null): Signal[] {
  const r = SIGNAL_RULES, c = f.metrics, found: Signal[] = [];
  if (c.unique_viewers >= r.min_viewers && (f.conversion.view_to_apply_rate ?? 100) < r.apply_rate_below) found.push("low_apply");
  if (c.total_applications >= r.min_applications && (f.conversion.hire_rate ?? 100) < r.hire_rate_below) found.push("low_hire");
  if (c.hired >= r.min_hires && averageDays && f.average_time_to_hire != null && f.average_time_to_hire >= averageDays * r.slower_than_average) found.push("slow_hiring");
  if (f.openings >= r.min_openings && (f.applicants_per_opening ?? 0) < r.applicants_per_opening_below) found.push("shortage");
  if (f.new_openings >= r.min_openings && f.growth.openings != null && f.growth.openings >= r.growth_gap && (f.growth.applicants ?? 0) <= f.growth.openings - r.growth_gap) found.push("demand_ahead");
  return found;
}

async function figures(s: Scope, by: By): Promise<Map<string, Figure>> {
  const before = { ...s, period: previousPeriod(s.period) };
  const [counts, countsBefore, jobs, jobsBefore, times] = await Promise.all([countMetrics(s, by), countMetrics(before, by, "applications"), postingFigures(s, by), publishedIn(before, by), hiringTimes(s, by)]);
  // Postings that only appear as "on show right now" keep their row; one that only existed in the period before does not.
  const keys = new Set([...counts.keys(), ...jobs.keys()]);
  return new Map([...keys].map((k) => [k, figure(counts.get(k) ?? emptyCounts(), countsBefore.get(k) ?? emptyCounts(), jobs.get(k) ?? noPostings(), jobsBefore.get(k) ?? noPostings(), times.get(k))]));
}
const nothing = () => figure(emptyCounts(), emptyCounts(), noPostings(), noPostings(), undefined);

/** Names of the groups. Levels and regions are codes the page translates. */
async function namesOf(d: Dimension, keys: string[]): Promise<Map<string, { name: string; parent: string | null }>> {
  if (d === "level" || d === "region") return new Map();
  const ids = sql`any(${sql.param(keys.filter(Boolean).map(Number))}::int[])`;
  const query: Record<Exclude<Dimension, "level" | "region">, SQL> = {
    job_industry: sql`select id, label as name, null as parent from job_industries where id = ${ids}`,
    function: sql`select f.id, f.label as name, g.label as parent from job_functions f left join job_functions g on g.id = f.parent_id where f.id = ${ids}`,
    function_group: sql`select id, label as name, null as parent from job_functions where id = ${ids}`,
    job_province: sql`select id, name, region as parent from provinces where id = ${ids}`,
    company: sql`select id, name, province as parent from companies where id = ${ids}`,
  };
  const { rows } = await db.execute<{ id: number; name: string; parent: string | null } & Row>(query[d]);
  return new Map(rows.map((r) => [String(r.id), { name: r.name, parent: r.parent }]));
}
const levelOrder = (key: string) => { const i = (JOB_LEVELS as readonly string[]).indexOf(key); return i < 0 ? JOB_LEVELS.length : i; };

/** Share of the postings on show that carry each piece of standard information. */
async function coverage(s: Scope) {
  const { rows: [r] } = await db.execute<Record<"jobs" | "industry" | "industry_inferred" | "function" | "province" | "level" | "openings" | "salary", number>>(sql`
    select count(*)::int as jobs, count(jd.industry_id)::int as industry, count(*) filter (where jd.industry_inferred)::int as industry_inferred, count(jd.function_id)::int as function, count(jd.province_id)::int as province,
      count(jd.level)::int as level, count(jd.openings)::int as openings, count(jd.salary_mid)::int as salary from ${JOBS} where ${all([shownIn(s.period), postings(s)])}`);
  return r!;
}

const MAX_GROUPS = 300;
/** Every group of one dimension, with the whole beside it. People are counted once per group, so groups must not be summed. */
export async function dimensionReport(s: Scope, by: Dimension) {
  const [groups, whole, complete] = await Promise.all([figures(s, by), figures(s, "none"), coverage(s)]);
  const total = whole.get("") ?? nothing();
  const names = await namesOf(by, [...groups.keys()]);
  const items = [...groups].filter(([key]) => by !== "company" || key).map(([key, f]) => ({ key: key || null, name: names.get(key)?.name ?? null, parent: names.get(key)?.parent ?? null, ...f, signals: signalsOf(f, total.average_time_to_hire) }))
    .sort((a, b) => (by === "level" ? levelOrder(a.key ?? "") - levelOrder(b.key ?? "") : 0) || b.openings - a.openings || b.jobs - a.jobs || b.metrics.total_applications - a.metrics.total_applications || Number(a.key) - Number(b.key));
  return { by, total: { ...total, signals: signalsOf(total, null) }, groups: items.length, items: items.slice(0, MAX_GROUPS), coverage: complete, rules: SIGNAL_RULES };
}

/** The last twelve months of the groups that published most, for one line each. */
export async function dimensionTrend(s: Scope, by: Dimension, keys: string[]) {
  const months = { ...s, basis: "period" as const, period: lastMonths(s.period.to, 12) };
  const [counts, jobs] = await Promise.all([
    countMetrics(months, [by, "month"], "steps"),
    db.execute<{ key: string; month: string; jobs: number; openings: number } & Row>(sql`select ${keyOf(by)} as key, to_char(jp.published_at at time zone ${TZ}, 'YYYY-MM') as month, count(*)::int as jobs, coalesce(sum(jp.headcount), 0)::int as openings
      from ${JOBS} where ${all([between(sql`jp.published_at`, months.period), postings(s)])} group by 1, 2`),
  ]);
  const published = new Map(jobs.rows.map((r) => [pairKey(r.key, r.month), r]));
  return bucketsOf(months.period, "month").map((month) => ({ month, groups: Object.fromEntries(keys.map((key) => {
    const c = counts.get(pairKey(key, month)), p = published.get(pairKey(key, month));
    return [key, { new_jobs: p?.jobs ?? 0, new_openings: p?.openings ?? 0, applications: c?.total_applications ?? 0, hired: c?.hired ?? 0 }];
  })) }));
}

const MAX_CELLS = 4000;
/** Two dimensions at once. Only pairs that have something are returned. */
export async function crossReport(s: Scope, row: Dimension, col: Dimension) {
  const pair = [row, col] as const;
  const [cells, whole] = await Promise.all([figures(s, pair), figures(s, "none")]);
  const found = [...cells].map(([key, f]) => { const at = key.indexOf("|"); return { row: key.slice(0, at), column: key.slice(at + 1), f }; });
  const labels = async (d: Dimension, keys: string[]) => { const unique = [...new Set(keys)], names = await namesOf(d, unique); return unique.map((key) => ({ key, name: names.get(key)?.name ?? null })); };
  const [rows, columns] = await Promise.all([labels(row, found.map((c) => c.row)), labels(col, found.map((c) => c.column))]);
  return {
    row, column: col, total: whole.get("") ?? nothing(), rows, columns, truncated: found.length > MAX_CELLS,
    cells: found.sort((a, b) => b.f.openings - a.f.openings).slice(0, MAX_CELLS).map(({ row: r, column: c, f }) => ({
      row: r, column: c, companies: f.companies, jobs: f.jobs, openings: f.openings, unique_viewers: f.metrics.unique_viewers, total_applications: f.metrics.total_applications, interview_attended: f.metrics.interview_attended, hired: f.metrics.hired,
      salary_median: f.salary_median, average_time_to_hire: f.average_time_to_hire, view_to_apply_rate: f.conversion.view_to_apply_rate,
    })),
  };
}

// ── Hiệu quả tuyển dụng ─────────────────────────────────────────────────────
const SINCE_APPLIED = [
  ["to_screen", "application_submitted", "application_viewed"], ["to_interview", "application_submitted", "interview_attended"], ["to_offer", "application_submitted", "offer_sent"], ["to_hire", "application_submitted", "candidate_hired"],
] as const;
/** What the funnel does not say: how long each step takes from the application on, and who is in the middle of a step right now. */
export async function performance(s: Scope) {
  const channel = s.source ? sql`a.channel = ${s.source}` : undefined;
  const [counts, times, apply, now, missed] = await Promise.all([
    totals(s),
    stepTimes(s, SINCE_APPLIED),
    // Only people who read the posting on C-Co before applying, signed in or recognised later on the same browser.
    db.execute<{ days: number | null; n: number } & Row>(sql`select round(percentile_cont(0.5) within group (order by extract(epoch from applied_at - seen_at) / 86400)::numeric, 1)::float8 as days, count(seen_at)::int as n from (
        select a.applied_at, (select min(e.created_at) from recruitment_events e where e.job_id = a.job_posting_id and e.user_id = cp.user_id and e.event_name = 'job_view' and e.created_at <= a.applied_at) as seen_at
        from job_applications a join job_postings jp on jp.id = a.job_posting_id join candidate_profiles cp on cp.id = a.profile_id where ${all([between(sql`a.applied_at`, s.period), postings(s), channel])}) x where seen_at is not null`),
    db.execute<Record<"offers_pending" | "waiting_to_start" | "in_probation", number>>(sql`select count(*) filter (where a.status = 'offer_sent')::int as offers_pending, count(*) filter (where a.status in ('offer_accepted', 'hired'))::int as waiting_to_start, count(*) filter (where a.status = 'started')::int as in_probation
      from job_applications a join job_postings jp on jp.id = a.job_posting_id where ${all([postings(s), channel])}`),
    db.execute<{ missed: number; planned: number } & Row>(sql`select count(*) filter (where i.status = 'no_show')::int as missed, count(*) filter (where i.status in ('completed', 'no_show'))::int as planned
      from interviews i join job_applications a on a.id = i.application_id join job_postings jp on jp.id = a.job_posting_id where ${all([between(sql`i.scheduled_start`, s.period), postings(s), channel])}`),
  ]);
  const a = apply.rows[0]!, m = missed.rows[0]!;
  const rate = conversionRates(counts).view_to_apply_rate;
  return {
    // Many readers, hardly any of them apply: the postings themselves need a look.
    low_apply: counts.unique_viewers >= SIGNAL_RULES.min_viewers && rate != null && rate < SIGNAL_RULES.apply_rate_below ? { unique_viewers: counts.unique_viewers, unique_applicants: counts.unique_applicants, rate } : null,
    times: [{ step: "to_apply", median_days: a.days, applications: a.n }, ...times], now: now.rows[0]!, no_show: { missed: m.missed, planned: m.planned, rate: percent(m.missed, m.planned) } };
}

// ── Doanh nghiệp ngừng tuyển, nhu cầu tăng giảm ─────────────────────────────
export const IDLE = ["hiring", "under_30", "30_59", "60_89", "90_plus", "never"] as const;
/** How long each company with someone in charge has had no posting on show, and whose demand moved most against the period before. */
export async function companyActivity(s: Scope) {
  const before = { ...s, period: previousPeriod(s.period) };
  const [{ rows }, now, then] = await Promise.all([
    db.execute<{ company_id: number; name: string; province: string | null; created_at: string; last_active_on: string | null; active: boolean; last_shown: string | null; days: number | null } & Row>(sql`
      select x.*, floor(extract(epoch from now() - last_shown) / 86400)::int as days from (
        select c.id as company_id, c.name, c.province, c.created_at, (select max(u.last_active_on)::text from company_memberships m join users u on u.id = m.user_id where m.company_id = c.id and m.status = 'active') as last_active_on,
          exists (select 1 from job_postings jp where jp.company_id = c.id and ${live} and ${jobStatus} = 'published') as active,
          (select max(greatest(jp.published_at, coalesce((select max(h.changed_at) from posting_status_history h where h.job_posting_id = jp.id and h.from_status = 'published'), least(jp.expires_at, now()))))
            from job_postings jp where jp.company_id = c.id and jp.published_at is not null) as last_shown
        from companies c where ${companyIs(s)} and ${registered}) x order by last_shown nulls last, company_id limit 5000`),
    publishedIn({ ...s, owner: "company" }, "company"), publishedIn({ ...before, owner: "company" }, "company"),
  ]);
  const companies = rows.map((r) => {
    const days = r.days ?? 0, openings = now.get(String(r.company_id))?.new_openings ?? 0, earlier = then.get(String(r.company_id))?.new_openings ?? 0;
    const state: (typeof IDLE)[number] = r.active ? "hiring" : !r.last_shown ? "never" : days < 30 ? "under_30" : days < 60 ? "30_59" : days < 90 ? "60_89" : "90_plus";
    return { company_id: r.company_id, name: r.name, province: r.province, created_at: r.created_at, last_active_on: r.last_active_on, state, idle_days: r.active ? 0 : r.days, new_openings: openings, previous_openings: earlier, change: openings - earlier };
  });
  const moved = companies.filter((c) => c.change !== 0).sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
  return {
    total: companies.length, by_state: IDLE.map((state) => ({ state, companies: companies.filter((c) => c.state === state).length })),
    idle: companies.filter((c) => c.state !== "hiring" && c.state !== "never" && c.state !== "under_30").sort((a, b) => (b.idle_days ?? 0) - (a.idle_days ?? 0)).slice(0, 50),
    rising: moved.filter((c) => c.change > 0).slice(0, 10), falling: moved.filter((c) => c.change < 0).slice(0, 10),
  };
}
