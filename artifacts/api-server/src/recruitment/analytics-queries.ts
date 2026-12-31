/**
 * Truy vấn số liệu tuyển dụng. `countMetrics` is the only place that counts: the platform, a company, a posting, a source and a
 * month are the same query with another scope or grouping, which is why the three levels always add up.
 */
import { sql, type SQL } from "drizzle-orm";
import { db } from "@workspace/db";
import { bucketsOf, conversionRates, daysIn, emptyCounts, percent, ratio, type CountKey, type Counts, type Period } from "./analytics-kpi";
import { sharedWhileRunning } from "./analytics-reuse";

export type Row = Record<string, unknown>;
export type Scope = {
  period: Period;
  companyId?: number;
  schoolId?: number;
  /** Public id of one posting. */
  jobId?: string;
  departmentId?: number;
  /** Who posts, and what that company or school is: its own industry and home province, so the same unit always lands in the same group. */
  owner?: "company" | "school";
  industryId?: number;
  provinceId?: number;
  kind?: "job" | "internship";
  /** What the posting itself is about, from recruitment_job_dimensions. A function also covers its child functions. */
  jobIndustryId?: number;
  functionId?: number;
  level?: string;
  jobProvinceId?: number;
  region?: string;
  /** The departments the reader is limited to. */
  departmentIds?: number[];
  /** Only postings somebody on C-Co looks after. See `managed`. */
  managedOnly?: boolean;
  /** Leaves one company out, to compare it with the others. */
  exceptCompanyId?: number;
  source?: string;
  /** "period": what happened in the period. "cohort": how far the applications sent in the period have got since. */
  basis: "period" | "cohort";
};
export const DIMENSIONS = ["job_industry", "function_group", "function", "level", "job_province", "region", "company"] as const;
export type Dimension = (typeof DIMENSIONS)[number];
type Group = "none" | "job" | "company" | "source" | "industry" | "province" | "kind" | "day" | "month" | Dimension;
/** Two groups give one figure per pair, under the key `pairKey(first, second)`. */
export type GroupBy = Group | readonly [Group, Group];
export const pairKey = (first: unknown, second: unknown) => `${first ?? ""}|${second ?? ""}`;
export const TZ = sql.raw(`'Asia/Ho_Chi_Minh'`);
export const all = (parts: (SQL | undefined)[]) => sql.join(parts.filter((p): p is SQL => !!p), sql` and `);
export const between = (column: SQL, p: Period) => sql`${column} >= ${p.start.toISOString()}::timestamptz and ${column} < ${p.end.toISOString()}::timestamptz`;

const ownerIndustry = sql`(select oc.industry_id from companies oc where oc.id = jp.company_id)`;
const ownerProvince = sql`coalesce((select oc.province_id from companies oc where oc.id = jp.company_id), (select cc_province_id(os.province) from schools os where os.id = jp.school_id))`;
/** Columns of recruitment_job_dimensions, alias `jd`. */
export const DIMENSION_COLUMN: Record<Exclude<Dimension, "company">, SQL> = {
  job_industry: sql`jd.industry_id::text`, function_group: sql`jd.function_group_id::text`, function: sql`jd.function_id::text`, level: sql`jd.level`, job_province: sql`jd.province_id::text`, region: sql`jd.region`,
};
/** `jp`, with the dimensions of each posting beside it when the grouping needs them. */
export const jobsBy = (by: GroupBy) => ([by].flat().some((g) => g in DIMENSION_COLUMN) ? sql`(job_postings jp join recruitment_job_dimensions jd on jd.job_id = jp.id)` : sql`job_postings jp`);
const byDimension = (s: Partial<Scope>) => {
  const picked = [
    s.jobIndustryId ? sql`x.industry_id = ${s.jobIndustryId}` : undefined, s.functionId ? sql`${s.functionId} in (x.function_id, x.function_group_id)` : undefined, s.level ? sql`x.level = ${s.level}` : undefined,
    s.jobProvinceId ? sql`x.province_id = ${s.jobProvinceId}` : undefined, s.region ? sql`x.region = ${s.region}` : undefined,
  ];
  return picked.some(Boolean) ? sql`jp.id in (select x.job_id from recruitment_job_dimensions x where ${all(picked)})` : undefined;
};
/**
 * Somebody can open the applications to this posting: a school runs it, or the company has an account. Postings collected from other
 * sites belong to companies without one, so nobody will ever read, interview or hire there, and how fast or how well employers work
 * must not be judged by them.
 */
export const managed = sql`(jp.company_id is null or exists (select 1 from company_memberships mm where mm.company_id = jp.company_id and mm.status = 'active'))`;
/** Postings a scope covers, alias `jp`. Sample companies never count towards real figures. */
export const postings = (s: Omit<Scope, "period" | "basis">) => all([
  sql`not exists (select 1 from companies sc where sc.id = jp.company_id and sc.is_sample)`,
  s.companyId ? sql`jp.company_id = ${s.companyId}` : undefined,
  s.schoolId ? sql`jp.school_id = ${s.schoolId}` : undefined,
  s.jobId ? sql`jp.public_id = ${s.jobId}::uuid` : undefined,
  s.departmentId ? sql`jp.department_id = ${s.departmentId}` : undefined,
  s.owner ? (s.owner === "company" ? sql`jp.company_id is not null` : sql`jp.school_id is not null`) : undefined,
  s.industryId ? sql`${ownerIndustry} = ${s.industryId}` : undefined,
  s.provinceId ? sql`${ownerProvince} = ${s.provinceId}` : undefined,
  s.kind ? sql`jp.kind = ${s.kind}` : undefined,
  s.managedOnly ? managed : undefined,
  s.exceptCompanyId ? sql`jp.company_id is distinct from ${s.exceptCompanyId}` : undefined,
  s.departmentIds ? sql`jp.department_id = any(${sql.param(s.departmentIds)}::int[])` : undefined,
  byDimension(s),
]);

const realCompany = sql`not c.is_sample`;
/** Companies a scope covers, alias `c`. */
export const companyIs = (s: Partial<Scope>) => all([realCompany, s.companyId ? sql`c.id = ${s.companyId}` : undefined, s.industryId ? sql`c.industry_id = ${s.industryId}` : undefined, s.provinceId ? sql`c.province_id = ${s.provinceId}` : undefined]);

const MILESTONE_KEY: Record<string, CountKey> = {
  application_submitted: "total_applications", application_validated: "valid_applications", application_rejected: "rejected_applications",
  application_shortlisted: "shortlisted", application_viewed: "viewed_applications", candidate_contacted: "contacted_candidates",
  interview_invited: "interview_invited", interview_confirmed: "interview_confirmed", interview_attended: "interview_attended",
  interview_passed: "interview_passed", interview_failed: "interview_failed", offer_sent: "offers_sent", offer_accepted: "offers_accepted",
  offer_declined: "offers_declined", candidate_hired: "hired", candidate_started: "started", probation_passed: "probation_passed",
  probation_failed: "probation_failed", application_withdrawn: "withdrawn",
};

/** "steps" counts what happened to applications, "applications" also the people who sent them. What is left out stays at zero, so only ask for less when nothing else is read. */
type Parts = "all" | "applications" | "steps";
/** The reports of one screen ask for the same totals at the same time, so equal calls share one answer. */
const count = sharedWhileRunning(async (s: Scope, by: GroupBy, parts: Parts) => {
  const part = (group: Group, time: SQL, source: SQL) => ({
    ...DIMENSION_COLUMN, none: sql`''`, job: sql`jp.public_id::text`, company: sql`jp.company_id::text`, source, industry: sql`${ownerIndustry}::text`, province: sql`${ownerProvince}::text`, kind: sql`jp.kind`,
    day: sql`to_char(${time} at time zone ${TZ}, 'YYYY-MM-DD')`, month: sql`to_char(${time} at time zone ${TZ}, 'YYYY-MM')`,
  })[group];
  const key = (time: SQL, source: SQL, dayColumn?: SQL) => {
    const one = (g: Group) => (dayColumn && g === "day" ? sql`${dayColumn}::text` : dayColumn && g === "month" ? sql`to_char(${dayColumn}, 'YYYY-MM')` : part(g, time, source));
    return typeof by === "string" ? one(by) : sql`coalesce(${one(by[0])}, '') || '|' || coalesce(${one(by[1])}, '')`;
  };
  const jobs = jobsBy(by);
  const scope = postings(s);
  const appliedIn = between(sql`a.applied_at`, s.period);
  const channel = s.source ? sql`a.channel = ${s.source}` : undefined;
  const reached = s.basis === "cohort" ? sql`a.applied_at` : sql`m.reached_at`;
  const nothing: { rows: Row[] } = { rows: [] }, whole = parts === "all";
  const [behaviour, viewers, milestones, applicants] = await Promise.all([
    !whole ? nothing : db.execute<Row>(sql`select ${key(sql`now()`, sql`d.source`, sql`d.day`)} as key, sum(impressions)::int as impressions, sum(views)::int as total_views, sum(clicks)::int as clicks,
        sum(saves)::int as saved_count, sum(shares)::int as shared_count, sum(apply_clicks)::int as apply_clicks
      from analytics_daily d join ${jobs} on jp.id = d.job_id
      where ${all([sql`d.day between ${s.period.from}::date and ${s.period.to}::date`, scope, s.source ? sql`d.source = ${s.source}` : undefined])} group by 1`),
    // Compared byte by byte: sorting these keys by the rules of a language gives the same number, far more slowly.
    !whole ? nothing : db.execute<Row>(sql`select ${key(sql`e.created_at`, sql`e.source`)} as key, count(distinct e.viewer_key collate "C")::int as unique_viewers
      from recruitment_events e join ${jobs} on jp.id = e.job_id
      where ${all([sql`e.event_name = 'job_view'`, between(sql`e.created_at`, s.period), s.companyId ? sql`e.company_id = ${s.companyId}` : undefined, scope, s.source ? sql`e.source = ${s.source}` : undefined])} group by 1`),
    db.execute<Row>(sql`select ${key(reached, sql`a.channel`)} as key, m.event_name, count(*)::int as n
      from application_milestones m join job_applications a on a.id = m.application_id join ${jobs} on jp.id = a.job_posting_id
      where ${all([between(reached, s.period), scope, channel])} group by 1, 2`),
    parts === "steps" ? nothing : db.execute<Row>(sql`select ${key(sql`a.applied_at`, sql`a.channel`)} as key, count(distinct a.profile_id)::int as unique_applicants
      from job_applications a join ${jobs} on jp.id = a.job_posting_id where ${all([appliedIn, scope, channel])} group by 1`),
  ]);
  const out = new Map<string, Counts>();
  const at = (k: unknown) => {
    const id = String(k ?? "");
    if (!out.has(id)) out.set(id, emptyCounts());
    return out.get(id)!;
  };
  for (const { key: k, ...counts } of [...behaviour.rows, ...viewers.rows, ...applicants.rows]) for (const [name, n] of Object.entries(counts)) at(k)[name as CountKey] = Number(n);
  for (const row of milestones.rows) { const name = MILESTONE_KEY[String(row["event_name"])]; if (name) at(row["key"])[name] = Number(row["n"]); }
  return out;
});
export const countMetrics = (s: Scope, by: GroupBy, parts: Parts = "all"): Promise<ReadonlyMap<string, Counts>> => count(s, by, parts);
export const totals = async (s: Scope) => (await countMetrics(s, "none")).get("") ?? emptyCounts();

/** Daily up to three months, monthly beyond. */
export async function series(s: Scope) {
  const unit = daysIn(s.period) > 92 ? "month" as const : "day" as const;
  const found = await countMetrics({ ...s, basis: "period" }, unit);
  return { unit, points: bucketsOf(s.period, unit).map((bucket) => {
    const c = found.get(bucket) ?? emptyCounts();
    return { bucket, impressions: c.impressions, total_views: c.total_views, unique_viewers: c.unique_viewers, total_applications: c.total_applications, interview_attended: c.interview_attended, hired: c.hired };
  }) };
}

export async function trackingInfo(p: Period) {
  const { rows: [row] } = await db.execute<{ since: string } & Row>(sql`select to_char(tracking_since at time zone ${TZ}, 'YYYY-MM-DD') as since from analytics_meta`);
  const since = row?.since ?? null;
  // Views and clicks before this day were never recorded, so rates that need them are incomplete.
  return { since, complete: since != null && p.from >= since };
}

export const jobStatus = sql`case when jp.status = 'published' and jp.expires_at < now() then 'expired' else jp.status end`;
export const live = sql`(jp.deleted_at is null)`;

/** The situation right now. Never add these to the figures of a period. */
export async function currentState(s: Scope) {
  const [jobs, pipeline] = await Promise.all([
    db.execute<{ status: string; n: number } & Row>(sql`select ${jobStatus} as status, count(*)::int as n from job_postings jp where ${all([live, postings(s)])} group by 1`),
    db.execute<{ status: string; n: number } & Row>(sql`select a.status, count(*)::int as n from job_applications a join job_postings jp on jp.id = a.job_posting_id
      where ${all([postings(s), s.source ? sql`a.channel = ${s.source}` : undefined])} group by 1`),
  ]);
  const n = (status: string) => jobs.rows.find((r) => r.status === status)?.n ?? 0;
  return {
    total_jobs: jobs.rows.reduce((sum, r) => sum + (r.status === "draft" ? 0 : r.n), 0),
    active_jobs: n("published"), pending_jobs: n("pending_review"), expired_jobs: n("expired"), closed_jobs: n("closed"), paused_jobs: n("paused"),
    rejected_jobs: n("rejected"), draft_jobs: n("draft"),
    applications_by_status: Object.fromEntries(pipeline.rows.map((r) => [r.status, r.n])) as Record<string, number>,
  };
}

/** Postings on show at some point in the period. */
export const shownIn = (p: Period) => sql`(jp.published_at < ${p.end.toISOString()}::timestamptz and (jp.status = 'published' or exists (
  select 1 from posting_status_history h where h.job_posting_id = jp.id and h.from_status = 'published' and h.changed_at >= ${p.start.toISOString()}::timestamptz)))`;

/** Every posting that was on show or had any activity in the period, with its own figures. Level 3 of the reports. */
export async function jobTable(s: Scope, limit = 500) {
  const counts = await countMetrics(s, "job");
  const active = [...counts.keys()];
  const rows = await db.execute<Row & { job_id: string }>(sql`
    select jp.public_id as job_id, jp.title, jp.slug, jp.kind, ${jobStatus} as status, jp.headcount, jp.published_at, jp.expires_at, jp.company_id,
      coalesce(c.name, sch.name) as owner_name, d.name as department, (jp.featured_until > now()) as featured
    from job_postings jp left join companies c on c.id = jp.company_id left join schools sch on sch.id = jp.school_id left join company_departments d on d.id = jp.department_id
    where ${all([postings(s), s.jobId ? undefined : sql`(${shownIn(s.period)} and ${live} or jp.public_id = any(${sql.param(active)}::uuid[]))`])}
    order by jp.published_at desc nulls last, jp.id desc limit 5000`);
  return rows.rows.map((row) => {
    const c = counts.get(row.job_id) ?? emptyCounts();
    return { ...row, featured: row["featured"] === true, metrics: c, conversion: conversionRates(c), fulfillment_rate: percent(c.hired, Number(row["headcount"] ?? 0)) };
  }).sort((a, b) => b.metrics.total_applications - a.metrics.total_applications || b.metrics.total_views - a.metrics.total_views).slice(0, limit);
}

export async function sourceTable(s: Scope) {
  const found = await countMetrics(s, "source");
  return [...found].map(([source, c]) => ({ source, metrics: c, conversion: conversionRates(c) }))
    .sort((a, b) => b.metrics.total_applications - a.metrics.total_applications || b.metrics.total_views - a.metrics.total_views);
}

/** Candidates who left by themselves (withdrew or declined an offer), by the step they were at. */
export async function withdrawals(s: Scope) {
  const time = s.basis === "cohort" ? sql`a.applied_at` : sql`h.changed_at`;
  const { rows } = await db.execute<{ stage: string; reached: number; left: number } & Row>(sql`
    with moves as (
      select h.application_id, cc_status_stage(h.from_status) as from_stage, cc_status_stage(h.to_status) as to_stage
      from application_stage_history h join job_applications a on a.id = h.application_id join job_postings jp on jp.id = a.job_posting_id
      where ${all([between(time, s.period), postings(s), s.source ? sql`a.channel = ${s.source}` : undefined])}
    )
    select x.stage, (select count(distinct application_id)::int from moves where to_stage = x.stage) as reached,
      (select count(distinct application_id)::int from moves where from_stage = x.stage and to_stage = 'withdrawn') as left
    from unnest(array['new', 'screening', 'interview', 'offer']) as x(stage)`);
  return rows.map((r) => ({ stage: r.stage, reached: r.reached, withdrawn: r.left, candidate_drop_off_rate: percent(r.left, r.reached) }));
}

export async function efficiency(s: Scope, c: Counts) {
  const hireTime = s.basis === "cohort" ? sql`a.applied_at` : sql`m.reached_at`;
  const scope = postings(s);
  const [hire, fill, jobs, cost] = await Promise.all([
    db.execute<Row>(sql`select round(avg(extract(epoch from m.reached_at - a.applied_at) / 86400)::numeric, 1)::float8 as days
      from application_milestones m join job_applications a on a.id = m.application_id join job_postings jp on jp.id = a.job_posting_id
      where ${all([sql`m.event_name = 'candidate_hired'`, between(hireTime, s.period), scope, s.source ? sql`a.channel = ${s.source}` : undefined])}`),
    db.execute<Row>(sql`select round(avg(extract(epoch from filled_at - published_at) / 86400)::numeric, 1)::float8 as days, count(*)::int as n from (
        select jp.published_at, m.reached_at as filled_at, jp.headcount, row_number() over (partition by jp.id order by m.reached_at) as nth
        from application_milestones m join job_applications a on a.id = m.application_id join job_postings jp on jp.id = a.job_posting_id
        where ${all([sql`m.event_name = 'candidate_hired' and jp.headcount > 0 and jp.published_at is not null`, scope])}
      ) x where nth = headcount and ${between(sql`filled_at`, s.period)}`),
    db.execute<Row>(sql`select count(*)::int as jobs, coalesce(sum(jp.headcount) filter (where ${managed}), 0)::int as headcount,
        coalesce(sum(least(jp.headcount, (select count(*) from application_milestones m join job_applications a on a.id = m.application_id
          where a.job_posting_id = jp.id and m.event_name = 'candidate_hired' and m.reached_at < ${s.period.end.toISOString()}::timestamptz))) filter (where jp.headcount > 0 and ${managed}), 0)::int as hired
      from job_postings jp where ${all([shownIn(s.period), scope])}`),
    // Extra hires at one posting do not fill the openings of another, so each counts up to its own number.
    // Costs are not recorded per source, department or dimension, so they cannot be split that way; schools do not record any.
    s.source || s.departmentId || s.departmentIds || byDimension(s) || s.schoolId || s.kind || s.owner === "school" ? null : db.execute<Row>(sql`select sum(rc.amount_vnd)::float8 as total, (sum(rc.amount_vnd) filter (where rc.category = 'advertising'))::float8 as advertising from recruitment_costs rc left join job_postings jp on jp.id = rc.job_posting_id
      where ${all([sql`rc.spent_on between ${s.period.from}::date and ${s.period.to}::date`, s.companyId ? sql`rc.company_id = ${s.companyId}` : undefined, s.exceptCompanyId ? sql`rc.company_id <> ${s.exceptCompanyId}` : undefined,
        sql`exists (select 1 from companies c where ${all([sql`c.id = rc.company_id`, companyIs(s)])})`, s.jobId ? sql`jp.public_id = ${s.jobId}::uuid` : undefined])}`),
  ]);
  const total = (cost?.rows[0]?.["total"] as number | null | undefined) ?? null;
  const advertising = (cost?.rows[0]?.["advertising"] as number | null | undefined) ?? null;
  const j = jobs.rows[0]!;
  const nJobs = Number(j["jobs"]);
  return {
    average_time_to_hire: (hire.rows[0]?.["days"] as number | null) ?? null,
    average_time_to_fill: (fill.rows[0]?.["days"] as number | null) ?? null,
    jobs_filled: Number(fill.rows[0]?.["n"] ?? 0),
    total_cost: total,
    advertising_cost: advertising,
    cost_per_click: ratio(advertising, c.clicks, 0),
    cost_per_application: ratio(total, c.total_applications, 0),
    cost_per_valid_application: ratio(total, c.valid_applications, 0),
    cost_per_interview: ratio(total, c.interview_attended, 0),
    cost_per_hire: ratio(total, c.hired, 0),
    jobs_in_period: nJobs,
    applications_per_job: ratio(c.total_applications, nJobs, 1),
    hired_per_job: ratio(c.hired, nJobs, 2),
    job_fulfillment_rate: percent(Number(j["hired"]), Number(j["headcount"])),
  };
}

const LOG_PAGE = 50;
/** The events behind a figure, newest first. Readers stay anonymous; applicants are people the company already knows. */
export async function eventLog(s: Scope, q: { eventName?: string; page: number }) {
  const where = all([between(sql`e.created_at`, s.period), postings(s), q.eventName ? sql`e.event_name = ${q.eventName}` : undefined, s.source ? sql`e.source = ${s.source}` : undefined]);
  const [items, count] = await Promise.all([
    db.execute<Row>(sql`select e.event_id, e.event_name, e.created_at, e.source, e.device, e.inferred, jp.public_id as job_id, jp.title as job_title,
        a.public_id as application_id, case when e.application_id is not null then u.full_name end as candidate_name, (e.user_id is not null) as signed_in
      from recruitment_event_log e join job_postings jp on jp.id = e.job_id left join job_applications a on a.id = e.application_id left join users u on u.id = e.user_id
      where ${where} order by e.created_at desc, e.event_id limit ${LOG_PAGE} offset ${(q.page - 1) * LOG_PAGE}`),
    db.execute<{ n: number } & Row>(sql`select count(*)::int as n from recruitment_event_log e join job_postings jp on jp.id = e.job_id where ${where}`),
  ]);
  return { items: items.rows, total: count.rows[0]?.n ?? 0, page: q.page, page_size: LOG_PAGE };
}

// ── Toàn hệ thống ───────────────────────────────────────────────────────────
/** A company somebody signed up for, as opposed to one the crawler or an import added to the directory. */
export const registered = sql`exists (select 1 from company_memberships m where m.company_id = c.id and m.status = 'active')`;

/** The day a company came to C-Co: its first account. Its directory entry may be much older, made by an import. */
const joinedAt = sql`(select min(m.created_at) from company_memberships m where m.company_id = c.id)`;

/** Posted, worked on an application, or ran an event in the period; alias `c`. */
export const activeIn = (p: Period) => sql`(exists (select 1 from job_postings jp join posting_status_history h on h.job_posting_id = jp.id where jp.company_id = c.id and ${between(sql`h.changed_at`, p)})
  or exists (select 1 from job_postings jp join job_applications a on a.job_posting_id = jp.id join application_events e on e.application_id = a.id
    join company_memberships m on m.company_id = c.id and m.user_id = e.actor_user_id where jp.company_id = c.id and ${between(sql`e.created_at`, p)})
  or exists (select 1 from org_events o where o.company_id = c.id and ${between(sql`o.created_at`, p)}))`;

export async function companyKpis(p: Period, s: Partial<Scope> = {}) {
  const { rows: [row] } = await db.execute<Record<"total_companies" | "registered_companies" | "new_companies" | "active_companies" | "inactive_companies" | "verified_companies" | "unverified_companies", number>>(sql`
    select count(*)::int as total_companies, count(*) filter (where reg)::int as registered_companies, count(*) filter (where reg and ${between(sql`joined_at`, p)})::int as new_companies,
      count(*) filter (where reg and did)::int as active_companies, count(*) filter (where reg and not did)::int as inactive_companies,
      count(*) filter (where status = 'active')::int as verified_companies, count(*) filter (where status <> 'active')::int as unverified_companies
    from (select c.status, ${joinedAt} as joined_at, ${registered} as reg, ${activeIn(p)} as did from companies c where ${companyIs(s)}) x`);
  return row!;
}

export async function jobKpis(p: Period, companies: number, s: Partial<Scope> = {}) {
  const scope = postings(s);
  const [state, events] = await Promise.all([
    db.execute<Record<string, number>>(sql`select count(*) filter (where status <> 'draft')::int as total_jobs, count(*) filter (where status = 'published')::int as published_jobs,
        count(*) filter (where status = 'pending_review')::int as pending_jobs, count(*) filter (where status = 'published' and featured_until > now())::int as featured_jobs, count(*) filter (where status = 'published' and managed)::int as managed_jobs,
        count(distinct company_id) filter (where status <> 'draft')::int as posting_companies, count(*) filter (where status <> 'draft' and company_id is not null)::int as company_jobs
      from (select ${jobStatus} as status, jp.featured_until, jp.company_id, ${managed} as managed from job_postings jp where ${all([live, scope])}) x`),
    db.execute<Record<string, number>>(sql`select
        (select count(*)::int from job_postings jp where ${all([between(sql`jp.published_at`, p), scope])}) as new_jobs,
        count(distinct h.job_posting_id) filter (where h.from_status = 'pending_review' and h.to_status = 'published')::int as approved_jobs,
        count(distinct h.job_posting_id) filter (where h.to_status = 'rejected')::int as rejected_jobs,
        count(distinct h.job_posting_id) filter (where h.to_status = 'expired')::int as expired_jobs,
        count(distinct h.job_posting_id) filter (where h.to_status = 'closed')::int as closed_jobs
      from posting_status_history h join job_postings jp on jp.id = h.job_posting_id where ${all([between(sql`h.changed_at`, p), scope])}`),
  ]);
  const now = state.rows[0]!;
  return {
    current: { total_jobs: now["total_jobs"]!, published_jobs: now["published_jobs"]!, pending_jobs: now["pending_jobs"]!, featured_jobs: now["featured_jobs"]!, managed_jobs: now["managed_jobs"]!, average_jobs_per_company: ratio(now["company_jobs"]!, companies) },
    // The site has no "report this posting" button yet, so nothing can be counted.
    period: { ...events.rows[0]!, reported_jobs: null },
  };
}

export async function candidateKpis(p: Period) {
  const { rows: [row] } = await db.execute<Record<string, number>>(sql`
    select count(*)::int as total_candidates, count(*) filter (where ${between(sql`cp.created_at`, p)})::int as new_candidates,
      count(*) filter (where u.last_active_on between ${p.from}::date and ${p.to}::date
        or exists (select 1 from recruitment_events e where e.user_id = u.id and ${between(sql`e.created_at`, p)})
        or exists (select 1 from job_applications a where a.profile_id = cp.id and ${between(sql`a.applied_at`, p)}))::int as active_candidates
    from candidate_profiles cp join users u on u.id = cp.user_id where u.deleted_at is null and coalesce(u.account_type, 'candidate') in ('student', 'candidate')`);
  return row!;
}

/** Figures of each industry, province or kind of posting, named and ranked by applications. */
export async function breakdown(s: Scope, by: "industry" | "province" | "kind") {
  const found = await countMetrics(s, by);
  const names = by === "kind" ? new Map<string, string>() : new Map((await db.execute<{ id: number; name: string } & Row>(by === "industry" ? sql`select id, label as name from job_industries` : sql`select id, name from provinces`)).rows.map((r) => [String(r.id), r.name]));
  return [...found].map(([key, c]) => ({ key: key || null, name: names.get(key) ?? null, metrics: c, conversion: conversionRates(c) }))
    .sort((a, b) => b.metrics.total_applications - a.metrics.total_applications || b.metrics.unique_viewers - a.metrics.unique_viewers);
}

/** New companies, candidates and postings over time. Candidates have no industry or province of an employer, so those filters leave them out. */
export async function growth(s: Scope) {
  const unit = daysIn(s.period) > 92 ? "month" as const : "day" as const;
  const bucket = (column: SQL) => sql`to_char(${column} at time zone ${TZ}, ${sql.raw(unit === "day" ? `'YYYY-MM-DD'` : `'YYYY-MM'`)})`;
  const filtered = !!(s.owner || s.industryId || s.provinceId || s.kind || s.companyId || byDimension(s));
  const [companies, candidates, jobs] = await Promise.all([
    db.execute<{ key: string; n: number } & Row>(sql`select ${bucket(sql`x.at`)} as key, count(*)::int as n from (select ${joinedAt} as at from companies c where ${all([companyIs(s), registered])}) x where ${between(sql`x.at`, s.period)} group by 1`),
    filtered ? null : db.execute<{ key: string; n: number } & Row>(sql`select ${bucket(sql`cp.created_at`)} as key, count(*)::int as n from candidate_profiles cp join users u on u.id = cp.user_id
      where u.deleted_at is null and coalesce(u.account_type, 'candidate') in ('student', 'candidate') and ${between(sql`cp.created_at`, s.period)} group by 1`),
    db.execute<{ key: string; n: number } & Row>(sql`select ${bucket(sql`jp.published_at`)} as key, count(*)::int as n from job_postings jp where ${all([postings(s), between(sql`jp.published_at`, s.period)])} group by 1`),
  ]);
  const at = (found: { rows: { key: string; n: number }[] }) => { const map = new Map(found.rows.map((r) => [r.key, r.n])); return (key: string) => map.get(key) ?? 0; };
  const [company, candidate, job] = [at(companies), candidates && at(candidates), at(jobs)];
  return { unit, points: bucketsOf(s.period, unit).map((key) => ({ bucket: key, new_companies: company(key), new_candidates: candidate ? candidate(key) : null, new_jobs: job(key) })) };
}

/** A group smaller than this could give away the figures of one competitor. */
export const MIN_PEERS = 3;
export type Compared = { key: string; own: number | null; peer: number | null; peers: number };
/** One company against all others of its industry, or of the platform when too few of those had applications. */
export async function companyBenchmark(s: Scope & { companyId: number }) {
  const { rows: [company] } = await db.execute<{ industry_id: number | null; industry: string | null } & Row>(sql`select c.industry_id, i.label as industry from companies c left join job_industries i on i.id = c.industry_id where c.id = ${s.companyId}`);
  const others: Scope = { ...s, companyId: undefined, jobId: undefined, departmentId: undefined, owner: "company", exceptCompanyId: s.companyId };
  const size = async (scope: Scope) => [...(await countMetrics(scope, "company")).values()].filter((c) => c.total_applications > 0).length;
  const sameIndustry: Scope | null = company?.industry_id ? { ...others, industryId: company.industry_id } : null;
  let group = sameIndustry, peers = sameIndustry ? await size(sameIndustry) : 0;
  if (peers < MIN_PEERS) { group = others; peers = await size(others); }
  const figures = async (scope: Scope) => { const c = await totals(scope); return { ...conversionRates(c), ...(await efficiency(scope, c)) }; };
  const [own, peer] = await Promise.all([figures(s), peers >= MIN_PEERS ? figures(group!) : null]);
  const keys = ["view_to_apply_rate", "valid_cv_rate", "interview_rate", "interview_pass_rate", "offer_acceptance_rate", "hire_rate", "joining_rate", "job_fulfillment_rate", "applications_per_job", "average_time_to_hire", "average_time_to_fill"] as const;
  return { group: group === sameIndustry && sameIndustry ? "industry" as const : "all" as const, industry: company?.industry ?? null, peers, min_peers: MIN_PEERS,
    items: keys.map((key): Compared => ({ key, own: own[key], peer: peer?.[key] ?? null, peers })) };
}

/** Companies ranked by what they achieved in the period. */
export async function companyTable(s: Scope, q: string | undefined, limit = 100) {
  const counts = await countMetrics(s, "company");
  const { rows } = await db.execute<Row & { company_id: number; active_jobs: number }>(sql`
    select c.id as company_id, c.name, c.status, c.province, c.created_at, ${registered} as registered,
      (select count(*)::int from job_postings jp where jp.company_id = c.id and jp.deleted_at is null and ${jobStatus} = 'published' and ${s.kind ? sql`jp.kind = ${s.kind}` : sql`true`}) as active_jobs
    from companies c where ${all([companyIs(s), q ? sql`cc_unaccent(lower(c.name)) like '%' || cc_unaccent(lower(${q.replace(/[%_\\]/g, "\\$&")})) || '%'`
      : sql`(c.id = any(${sql.param([...counts.keys()].filter(Boolean).map(Number))}::int[]) or ${registered})`])}
    order by c.id desc limit 5000`);
  return rows.map((row) => {
    const c = counts.get(String(row.company_id)) ?? emptyCounts();
    return { ...row, metrics: c, conversion: conversionRates(c) };
  }).sort((a, b) => b.metrics.total_applications - a.metrics.total_applications || b.metrics.total_views - a.metrics.total_views || b.active_jobs - a.active_jobs).slice(0, limit);
}
