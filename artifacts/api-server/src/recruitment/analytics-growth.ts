/**
 * Người dùng hoạt động và giữ chân, kết nối thành công, mức phản hồi, thương hiệu tuyển dụng, khách hàng doanh nghiệp, uptime.
 * Definitions are in kpi-definitions.ts. Whatever is only known since `analytics_meta.growth_since` says so instead of showing zero.
 */
import { sql, type SQL } from "drizzle-orm";
import { db } from "@workspace/db";
import { LATENCY_BUCKETS, bucketsOf, daysIn, lastMonths, percent, percentileEdge, periodOf, previousPeriod, ratio, vietnamToday, type Period } from "./analytics-kpi";
import { MIN_PEERS, TZ, activeIn, all, between, companyIs, jobStatus, live, postings, registered, shownIn, type Row, type Scope } from "./analytics-queries";
import { PAGE_VIEW_RETENTION_DAYS, UPTIME_SLOT_SECONDS } from "./analytics-tracking";
import { CANDIDATE_REPLY_DAYS, MIN_REVIEWS, RESPONSE_DAYS, RESULT_DAYS, SMALL_SAMPLE } from "./kpi-definitions";

/** A rate with what it was computed from, so a reader can judge it. */
export type Rate = { value: number | null; part: number; whole: number; small_sample: boolean };
export const rate = (part: number, whole: number): Rate => ({ value: percent(part, whole), part, whole, small_sample: whole > 0 && whole < SMALL_SAMPLE });
const days = (n: number) => sql.raw(`interval '${n} days'`);
const dayOf = (column: SQL) => sql`(${column} at time zone ${TZ})::date`;
const monthOf = (column: SQL) => sql`to_char(${column} at time zone ${TZ}, 'YYYY-MM')`;
const shift = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);

/** First day with activity, page views and uptime. */
export async function growthSince(): Promise<string> {
  const { rows: [row] } = await db.execute<{ since: string }>(sql`select ${dayOf(sql`growth_since`)}::text as since from analytics_meta`);
  return row?.since ?? vietnamToday();
}
const recorded = async (p: Period) => { const since = await growthSince(); return { since, complete: p.from >= since }; };

// ── Người dùng ──────────────────────────────────────────────────────────────
export const USER_TYPES = ["candidate", "student", "employer", "school"] as const;
type ByType = Record<(typeof USER_TYPES)[number], number>;
const isAdmin = sql`exists (select 1 from school_memberships am where am.user_id = u.auth_provider_id and am.role in ('SYSTEM_ADMIN', 'SUPER_ADMIN'))`;
/** People who use the platform, as opposed to those who run it; alias `u`. */
const realUser = sql`u.deleted_at is null and not ${isAdmin}`;
/** What the account does today decides its type; what was picked at sign-up only counts when nothing else is known. */
const userType = sql`case when exists (select 1 from company_memberships cm where cm.user_id = u.id and cm.status = 'active') then 'employer'
  when exists (select 1 from school_memberships sm where sm.user_id = u.auth_provider_id) then 'school'
  when u.account_type in ('student', 'employer', 'school') then u.account_type else 'candidate' end`;
const byType = (rows: { type: string; n: number }[]) => Object.fromEntries(USER_TYPES.map((t) => [t, rows.find((r) => r.type === t)?.n ?? 0])) as ByType;
const sum = (types: ByType) => USER_TYPES.reduce((n, t) => n + types[t], 0);

export async function newUsers(p: Period) {
  const { rows } = await db.execute<{ type: string; n: number }>(sql`select ${userType} as type, count(*)::int as n from users u where ${realUser} and ${between(sql`u.created_at`, p)} group by 1`);
  const types = byType(rows);
  return { total: sum(types), by_type: types };
}
/** Accounts, who comes back, and how complete the candidate profiles are. */
export async function userActivity(p: Period) {
  const today = vietnamToday(), last = p.to < today ? p.to : today;
  // A period that has not started yet has nobody active in it.
  const first = shift(last, -29);
  const [info, accounts, added, before, active, daily, profiles] = await Promise.all([
    recorded(p),
    db.execute<{ type: string; n: number }>(sql`select ${userType} as type, count(*)::int as n from users u where ${realUser} group by 1`),
    newUsers(p), newUsers(previousPeriod(p)),
    db.execute<{ type: string } & Record<"d1" | "d7" | "d30" | "visits", number>>(sql`select type, count(*) filter (where last_day = ${last}::date)::int as d1, count(*) filter (where last_day > ${last}::date - 7)::int as d7, count(*)::int as d30, sum(n)::int as visits
      from (select ${userType} as type, max(a.day) as last_day, count(*) as n from user_activity_days a join users u on u.id = a.user_id where ${realUser} and a.day between ${first}::date and ${last}::date group by u.id) x group by 1`),
    db.execute<{ day: string; n: number }>(sql`select a.day::text as day, count(*)::int as n from user_activity_days a join users u on u.id = a.user_id where ${realUser} and a.day between ${p.from}::date and ${last}::date group by 1`),
    db.execute<Record<"profiles" | "complete" | "looking", number>>(sql`select count(*)::int as profiles, count(*) filter (where cp.completeness >= 80)::int as complete, count(*) filter (where cp.job_seeking_status = 'actively_looking')::int as looking
      from candidate_profiles cp join users u on u.id = cp.user_id where ${realUser} and ${userType} in ('candidate', 'student')`),
  ]);
  const total = byType(accounts.rows), of = (key: "d1" | "d7" | "d30") => { const types = byType(active.rows.map((r) => ({ type: r.type, n: r[key] }))); return { total: sum(types), by_type: types }; };
  const [dau, wau, mau] = [of("d1"), of("d7"), of("d30")], visits = active.rows.reduce((n, r) => n + r.visits, 0);
  const found = new Map(daily.rows.map((r) => [r.day, r.n])), start = p.from > info.since ? p.from : info.since;
  // The most recent 92 days: more points than that cannot be told apart on the chart.
  const points = start > last ? [] : bucketsOf(periodOf(start, last), "day").slice(-92).map((day) => ({ bucket: day, active_users: found.get(day) ?? 0 }));
  const full = first >= info.since, q = profiles.rows[0]!;
  return {
    recorded: info, as_of: last, accounts: { total: sum(total), by_type: total }, new_users: { ...added, previous: before.total },
    // Before thirty recorded days the monthly figure is still filling up, so the share would look better than it is.
    active: { daily: dau, weekly: wau, monthly: mau, monthly_complete: full, stickiness: full && mau.total ? percent(visits / 30, mau.total) : null, series: points },
    profiles: { total: q.profiles, complete: rate(q.complete, q.profiles), actively_looking: rate(q.looking, q.profiles) },
  };
}

const WINDOWS = [["d7", 1, 7], ["d30", 8, 30], ["d90", 31, 90]] as const;
type Cohort = Record<`${"d7" | "d30" | "d90"}_${"due" | "back"}`, number> & { users: number };
/**
 * Twelve sign-up months, and the share of each that was active in every calendar month since. Unlike the windows below, everybody of a
 * month counts at once, so the figure of the running month is still growing. Months before activity was recorded are left out.
 */
async function monthlyRetention(p: Period, since: string) {
  const months = lastMonths(p.to, 12), joined = dayOf(sql`u.created_at`), label = (day: SQL) => sql`to_char(${day}, 'YYYY-MM')`;
  const people = sql`users u where ${realUser} and u.auth_provider_id is not null and ${between(sql`u.created_at`, months)} and ${joined} >= ${since}::date`;
  const [size, back] = await Promise.all([
    db.execute<{ month: string; n: number }>(sql`select ${monthOf(sql`u.created_at`)} as month, count(*)::int as n from ${people} group by 1`),
    db.execute<{ month: string; active: string; n: number }>(sql`select to_char(x.month, 'YYYY-MM') as month, ${label(sql`x.active`)} as active, count(*)::int as n from (
        select distinct u.id, date_trunc('month', u.joined)::date as month, date_trunc('month', a.day)::date as active from (select u.id, ${joined} as joined from ${people}) u
        join user_activity_days a on a.user_id = u.id and a.day > u.joined and a.day <= ${p.to}::date and date_trunc('month', a.day) > date_trunc('month', u.joined)) x group by x.month, x.active`),
  ]);
  const today = vietnamToday(), last = p.to < today ? p.to : today, keys = bucketsOf(months, "month").filter((m) => m <= last.slice(0, 7));
  // Until its last day has passed, the newest month can only grow.
  const unfinished = shift(last, 1).slice(0, 7) === last.slice(0, 7) || last === today ? last.slice(0, 7) : null;
  return keys.flatMap((month, i) => {
    const users = size.rows.find((r) => r.month === month)?.n ?? 0;
    if (!users) return [];
    return [{ month, users, back: keys.slice(i + 1).map((active) => { const n = back.rows.find((r) => r.month === month && r.active === active)?.n ?? 0; return { users: n, rate: percent(n, users), running: active === unfinished }; }) }];
  });
}
/** Of the people who signed up in a month, how many came back. Someone only counts once the whole window has passed for them. */
export async function userRetention(p: Period) {
  const months = lastMonths(p.to, 6), since = await growthSince(), today = vietnamToday();
  const joined = dayOf(sql`u.created_at`);
  const { rows } = await db.execute<Cohort & { month: string }>(sql`select month, count(*)::int as users, ${sql.join(WINDOWS.flatMap(([key, from, to]) => [
      sql`count(*) filter (where joined + ${to}::int < ${today}::date)::int as ${sql.raw(`${key}_due`)}`,
      sql`count(*) filter (where joined + ${to}::int < ${today}::date and exists (select 1 from user_activity_days a where a.user_id = x.id and a.day between joined + ${from}::int and joined + ${to}::int))::int as ${sql.raw(`${key}_back`)}`,
    ]), sql`, `)}
    from (select u.id, ${joined} as joined, ${monthOf(sql`u.created_at`)} as month from users u where ${realUser} and u.auth_provider_id is not null and ${between(sql`u.created_at`, months)} and ${joined} >= ${since}::date) x group by month`);
  const row = (r: Cohort) => ({ users: r.users, d7: rate(r.d7_back, r.d7_due), d30: rate(r.d30_back, r.d30_due), d90: rate(r.d90_back, r.d90_due) });
  const monthly = await monthlyRetention(p, since);
  const none: Cohort = { users: 0, d7_due: 0, d7_back: 0, d30_due: 0, d30_back: 0, d90_due: 0, d90_back: 0 };
  const total = rows.reduce((t, r) => Object.fromEntries(Object.keys(none).map((k) => [k, t[k as keyof Cohort] + r[k as keyof Cohort]])) as Cohort, none);
  return { since, monthly, total: row(total), cohorts: bucketsOf(months, "month").map((month) => ({ month, ...row(rows.find((r) => r.month === month) ?? none) })) };
}

// ── Kết nối thành công ──────────────────────────────────────────────────────
const connected = (p: Period) => sql`(
  select a.profile_id, m.reached_at as at, 'job' as kind from application_milestones m join job_applications a on a.id = m.application_id join job_postings jp on jp.id = a.job_posting_id
    where m.event_name = 'candidate_hired' and jp.kind = 'job' and ${postings({})} and ${between(sql`m.reached_at`, p)}
  union all
  select profile_id, at, 'internship' from (select ip.profile_id, ip.company_id, greatest(ip.school_decided_at, ip.company_decided_at, ip.created_at) as at from internship_placements ip where ip.status in ('confirmed', 'grading', 'completed')) x
    where ${between(sql`at`, p)} and not exists (select 1 from companies sc where sc.id = x.company_id and sc.is_sample))`;
const people = sql`count(distinct profile_id)::int as total, count(distinct profile_id) filter (where kind = 'job')::int as hired, count(distinct profile_id) filter (where kind = 'internship')::int as interns`;
type Connected = Record<"total" | "hired" | "interns", number>;
export const connectionTotals = async (p: Period) => (await db.execute<Connected>(sql`select ${people} from ${connected(p)} c`)).rows[0]!;
/** The north-star figure. Someone who was hired and also did an internship is one person, so the two parts can add up to more than the total. */
export async function connections(p: Period) {
  const months = lastMonths(p.to, 12);
  const [now, before, { rows }] = await Promise.all([connectionTotals(p), connectionTotals(previousPeriod(p)), db.execute<Connected & { month: string }>(sql`select ${monthOf(sql`at`)} as month, ${people} from ${connected(months)} c group by 1`)]);
  return { ...now, previous: before, by_month: bucketsOf(months, "month").map((month) => { const r = rows.find((x) => x.month === month); return { month, total: r?.total ?? 0, hired: r?.hired ?? 0, interns: r?.interns ?? 0 }; }) };
}

// ── Mức phản hồi và chất lượng tin ──────────────────────────────────────────
/** The first thing the employer did with an application; alias `a`. */
const answeredAt = sql`(select min(m.reached_at) from application_milestones m where m.application_id = a.id and m.event_name in ('application_viewed', 'candidate_contacted', 'application_validated', 'application_rejected', 'application_shortlisted', 'interview_invited', 'offer_sent', 'candidate_hired'))`;
/** Only where somebody can answer: applications to companies without an account are reported by `unclaimed`. */
export async function serviceLevels(all_: Scope) {
  const s = { ...all_, managedOnly: true };
  const { rows: [r] } = await db.execute<Record<"applications" | "applicants" | "unknown_source" | "due_response" | "in_response" | "due_reply" | "in_reply" | "due_result" | "with_result", number>>(sql`select count(*)::int as applications, count(distinct profile_id)::int as applicants, count(*) filter (where channel = 'unknown')::int as unknown_source,
      count(*) filter (where applied_at <= now() - ${days(RESPONSE_DAYS)})::int as due_response, count(*) filter (where applied_at <= now() - ${days(RESPONSE_DAYS)} and answered <= applied_at + ${days(RESPONSE_DAYS)})::int as in_response,
      count(*) filter (where applied_at <= now() - ${days(CANDIDATE_REPLY_DAYS)})::int as due_reply, count(*) filter (where applied_at <= now() - ${days(CANDIDATE_REPLY_DAYS)} and answered <= applied_at + ${days(CANDIDATE_REPLY_DAYS)})::int as in_reply,
      count(*) filter (where applied_at <= now() - ${days(RESULT_DAYS)})::int as due_result, count(*) filter (where applied_at <= now() - ${days(RESULT_DAYS)} and stage in ('hired', 'rejected', 'withdrawn'))::int as with_result
    from (select a.profile_id, a.channel, a.applied_at, cc_status_stage(a.status) as stage, ${answeredAt} as answered from job_applications a join job_postings jp on jp.id = a.job_posting_id
      where ${all([between(sql`a.applied_at`, s.period), postings(s), s.source ? sql`a.channel = ${s.source}` : undefined])}) x`);
  return {
    response: { ...rate(r!.in_response, r!.due_response), days: RESPONSE_DAYS }, reply: { ...rate(r!.in_reply, r!.due_reply), days: CANDIDATE_REPLY_DAYS }, result: { ...rate(r!.with_result, r!.due_result), days: RESULT_DAYS },
    applications_per_applicant: ratio(r!.applications, r!.applicants), applicants: r!.applicants, unknown_source: rate(r!.unknown_source, r!.applications),
  };
}

export const JOB_AGES = [["0_7", 0, 7], ["8_14", 8, 14], ["15_30", 15, 30], ["31_45", 31, 45], ["46_plus", 46, null]] as const;
/** Postings on show right now by days since they were published. */
export async function jobAges(s: Scope) {
  const age = sql`floor(extract(epoch from now() - jp.published_at) / 86400)`;
  const { rows: [r] } = await db.execute<Record<string, number>>(sql`select ${sql.join(JOB_AGES.map(([key, from, to]) => sql`count(*) filter (where ${age} >= ${sql.raw(String(from))}${to == null ? sql`` : sql` and ${age} <= ${sql.raw(String(to))}`})::int as ${sql.raw(`"${key}"`)}`), sql`, `)}
    from job_postings jp where ${all([live, sql`${jobStatus} = 'published'`, postings(s)])}`);
  return JOB_AGES.map(([key]) => ({ key, jobs: r![key] ?? 0 }));
}

/** Enough postings, from enough owners, for a middle value that says something and gives nobody's figures away. */
export const GRADE_RULES = { min_jobs: 5, min_owners: MIN_PEERS, min_days_shown: 7, low_below: 0.5, high_from: 1.5 };
export type Grade = "low" | "normal" | "high" | "unrated";
/** Applications each posting received in the period against the middle of postings for the same kind of work in the same region, or in the country when the region has too few. */
export async function jobGrades(s: Scope) {
  const { rows } = await db.execute<{ job_id: string; title: string; company_id: number | null; owner_name: string | null; applications: number; middle: number | null; wide: boolean }>(sql`
    with j as (select jp.id, jd.function_group_id as grp, jd.region, coalesce('c' || jp.company_id, 's' || jp.school_id) as owner,
        (select count(*) from job_applications a where a.job_posting_id = jp.id and ${between(sql`a.applied_at`, s.period)})::int as n
      from job_postings jp join recruitment_job_dimensions jd on jd.job_id = jp.id
      where ${all([postings({}), shownIn(s.period), sql`jp.published_at <= least(now(), ${s.period.end.toISOString()}::timestamptz) - ${days(GRADE_RULES.min_days_shown)} and jd.function_group_id is not null`])}),
    near as (select grp, region, percentile_cont(0.5) within group (order by n) as middle from j where region is not null group by 1, 2 having count(*) >= ${GRADE_RULES.min_jobs} and count(distinct owner) >= ${GRADE_RULES.min_owners}),
    wide as (select grp, percentile_cont(0.5) within group (order by n) as middle from j group by 1 having count(*) >= ${GRADE_RULES.min_jobs} and count(distinct owner) >= ${GRADE_RULES.min_owners})
    select jp.public_id as job_id, jp.title, jp.company_id, coalesce(c.name, sch.name) as owner_name, coalesce(j.n, (select count(*) from job_applications a where a.job_posting_id = jp.id and ${between(sql`a.applied_at`, s.period)}))::int as applications,
      coalesce(near.middle, wide.middle)::float8 as middle, (near.middle is null) as wide
    from job_postings jp left join j on j.id = jp.id left join near on near.grp = j.grp and near.region = j.region left join wide on wide.grp = j.grp left join companies c on c.id = jp.company_id left join schools sch on sch.id = jp.school_id
    where ${all([live, shownIn(s.period), postings(s)])} order by jp.id desc limit 5000`);
  const graded = rows.map((r) => ({ ...r, grade: (!r.middle ? "unrated" : r.applications < r.middle * GRADE_RULES.low_below ? "low" : r.applications >= r.middle * GRADE_RULES.high_from ? "high" : "normal") as Grade }));
  // The middle of the others stays with platform admins, like every other comparison between companies.
  const own = s.companyId || s.schoolId;
  const list = (grade: Grade, order: 1 | -1) => graded.filter((r) => r.grade === grade).sort((a, b) => order * (a.applications / a.middle! - b.applications / b.middle!)).slice(0, 10).map(({ middle, wide, ...r }) => (own ? r : { ...r, middle, compared_with: wide ? "country" as const : "region" as const }));
  return { rules: GRADE_RULES, counts: (["high", "normal", "low", "unrated"] as const).map((grade) => ({ grade, jobs: graded.filter((r) => r.grade === grade).length })), low: list("low", 1), high: list("high", -1) };
}

// ── Trang và thương hiệu tuyển dụng ─────────────────────────────────────────
type Page = { type: "company" | "school"; id?: number; /** The companies a platform scope covers. */ within?: Scope };
const pageIs = (page: Page, column: SQL) => all([sql`page_type = ${page.type}`, page.id ? sql`${column} = ${page.id}` : undefined, page.within ? sql`${column} in (select c.id from companies c where ${companyIs(page.within)})` : undefined]);
export async function pageViews(page: Page, p: Period) {
  const before = previousPeriod(p), unit = daysIn(p) > 92 ? "month" as const : "day" as const;
  const inDays = (x: Period) => sql`day between ${x.from}::date and ${x.to}::date`;
  const [info, now, then, sources, series, viewers] = await Promise.all([
    recorded(p),
    db.execute<{ n: number }>(sql`select coalesce(sum(views), 0)::int as n from page_daily where ${pageIs(page, sql`entity_id`)} and ${inDays(p)}`),
    db.execute<{ n: number }>(sql`select coalesce(sum(views), 0)::int as n from page_daily where ${pageIs(page, sql`entity_id`)} and ${inDays(before)}`),
    db.execute<{ source: string; views: number }>(sql`select source, sum(views)::int as views from page_daily where ${pageIs(page, sql`entity_id`)} and ${inDays(p)} group by 1 order by 2 desc`),
    db.execute<{ key: string; n: number }>(sql`select to_char(day, ${unit === "day" ? "YYYY-MM-DD" : "YYYY-MM"}) as key, sum(views)::int as n from page_daily where ${pageIs(page, sql`entity_id`)} and ${inDays(p)} group by 1`),
    db.execute<{ n: number }>(sql`select count(distinct viewer_key)::int as n from page_events where ${pageIs(page, sql`entity_id`)} and ${between(sql`created_at`, p)}`),
  ]);
  const oldest = shift(vietnamToday(), 1 - PAGE_VIEW_RETENTION_DAYS), found = new Map(series.rows.map((r) => [r.key, r.n]));
  return {
    recorded: info, views: now.rows[0]!.n, previous_views: before.from >= info.since ? then.rows[0]!.n : null,
    // People can only be counted while the single views are still there.
    viewers: (p.from > info.since ? p.from : info.since) >= oldest ? viewers.rows[0]!.n : null,
    by_source: sources.rows, unit, points: bucketsOf(p, unit).map((bucket) => ({ bucket, page_views: found.get(bucket) ?? 0 })),
  };
}

/** One company, or every company a platform scope covers. */
export async function branding(s: Scope) {
  const own = all([companyIs(s)]), months = lastMonths(s.period.to, 6), after = sql`h.created_at >= ${s.period.end.toISOString()}::timestamptz`;
  const step = sql`case h.action when 'follow' then 1 else -1 end`;
  const [followers, moves, reviews, trend] = await Promise.all([
    db.execute<{ n: number }>(sql`select count(*)::int as n from company_followers f join companies c on c.id = f.company_id where ${own}`),
    db.execute<Record<"followed" | "unfollowed" | "later", number>>(sql`select count(*) filter (where h.action = 'follow' and ${between(sql`h.created_at`, s.period)})::int as followed, count(*) filter (where h.action = 'unfollow' and ${between(sql`h.created_at`, s.period)})::int as unfollowed,
      coalesce(sum(${step}) filter (where ${after}), 0)::int as later from company_follower_history h join companies c on c.id = h.company_id where ${own}`),
    db.execute<Record<"approved" | "answered" | "recommend" | "in_period" | "waiting", number> & { average: number | null }>(sql`select count(*) filter (where r.moderation_status = 'approved')::int as approved, count(*) filter (where r.moderation_status = 'approved' and r.recommend is not null)::int as answered,
      count(*) filter (where r.moderation_status = 'approved' and r.recommend)::int as recommend, count(*) filter (where r.moderation_status = 'approved' and ${between(sql`r.created_at`, s.period)})::int as in_period, count(*) filter (where r.moderation_status = 'pending')::int as waiting,
      round(avg(r.rating_overall) filter (where r.moderation_status = 'approved'), 1)::float8 as average from company_reviews r join companies c on c.id = r.company_id where ${own}`),
    db.execute<{ month: string; reviews: number; average: number }>(sql`select ${monthOf(sql`r.created_at`)} as month, count(*)::int as reviews, round(avg(r.rating_overall), 1)::float8 as average from company_reviews r join companies c on c.id = r.company_id where ${own} and r.moderation_status = 'approved' and ${between(sql`r.created_at`, months)} group by 1`),
  ]);
  const r = reviews.rows[0]!, m = moves.rows[0]!, now = followers.rows[0]!.n;
  return {
    followers: { now, at_end: now - m.later, followed: m.followed, unfollowed: m.unfollowed, gained: m.followed - m.unfollowed },
    reviews: { total: r.approved, in_period: r.in_period, waiting: r.waiting, min_reviews: MIN_REVIEWS, average: r.approved >= MIN_REVIEWS ? r.average : null, recommend: rate(r.recommend, r.answered) },
    by_month: bucketsOf(months, "month").map((month) => { const x = trend.rows.find((t) => t.month === month); return { month, reviews: x?.reviews ?? 0, average_rating: x?.average ?? null }; }),
  };
}
/** Companies ranked by views of their page, for platform admins. */
export async function brandingTable(s: Scope, limit = 50) {
  const { rows } = await db.execute<{ company_id: number; name: string; province: string | null; views: number; followers: number; gained: number; reviews: number; average: number | null }>(sql`select * from (
      select c.id as company_id, c.name, c.province, (select coalesce(sum(d.views), 0)::int from page_daily d where d.page_type = 'company' and d.entity_id = c.id and d.day between ${s.period.from}::date and ${s.period.to}::date) as views,
        (select count(*)::int from company_followers f where f.company_id = c.id) as followers,
        (select coalesce(sum(case h.action when 'follow' then 1 else -1 end), 0)::int from company_follower_history h where h.company_id = c.id and ${between(sql`h.created_at`, s.period)}) as gained,
        (select count(*)::int from company_reviews r where r.company_id = c.id and r.moderation_status = 'approved') as reviews,
        (select case when count(*) >= ${MIN_REVIEWS} then round(avg(r.rating_overall), 1)::float8 end from company_reviews r where r.company_id = c.id and r.moderation_status = 'approved') as average
      from companies c where ${companyIs(s)}) x where views > 0 or followers > 0 or reviews > 0 order by views desc, followers desc, reviews desc, name limit ${limit}`);
  return rows;
}

// ── Khách hàng doanh nghiệp ─────────────────────────────────────────────────
export async function customers(s: Scope) {
  const before = previousPeriod(s.period), of = all([companyIs(s), registered]);
  const [kept, first] = await Promise.all([
    db.execute<{ earlier: number; kept: number }>(sql`select count(*)::int as earlier, count(*) filter (where still)::int as kept from (select ${activeIn(s.period)} as still from companies c where ${of} and ${activeIn(before)}) x`),
    db.execute<{ n: number; days: number | null }>(sql`select count(*)::int as n, round(percentile_cont(0.5) within group (order by extract(epoch from at - created_at) / 86400)::numeric, 1)::float8 as days
      from (select c.created_at, (select min(jp.published_at) from job_postings jp where jp.company_id = c.id) as at from companies c where ${of}) x where at >= created_at and ${between(sql`at`, s.period)}`),
  ]);
  return { previous_period: { from: before.from, to: before.to }, retention: rate(kept.rows[0]!.kept, kept.rows[0]!.earlier), first_posting: { median_days: first.rows[0]!.days, companies: first.rows[0]!.n } };
}

// ── Uptime ──────────────────────────────────────────────────────────────────
/** Five-minute slots from the first check on. A slot without a good check counts as down; the current one is not over yet and is left out. */
export async function uptime(p: Period) {
  const slot = sql.raw(String(UPTIME_SLOT_SECONDS));
  const { rows } = await db.execute<{ day: string; slots: number; good: number; latency: number | null }>(sql`
    with span as (select greatest(${p.start.toISOString()}::timestamptz, first.at) as a, least(${p.end.toISOString()}::timestamptz, to_timestamp(floor(extract(epoch from now()) / ${slot}) * ${slot})) - interval '1 second' as b from (select min(checked_at) as at from uptime_checks) first where first.at is not null)
    select ${dayOf(sql`t`)}::text as day, count(*)::int as slots, count(*) filter (where u.ok)::int as good, sum(u.latency_ms)::float8 as latency
    from span cross join lateral generate_series(span.a, span.b, make_interval(secs => ${slot})) t left join uptime_checks u on u.checked_at = t group by 1 order by 1`);
  const slots = rows.reduce((n, r) => n + r.slots, 0), good = rows.reduce((n, r) => n + r.good, 0), latency = rows.reduce((n, r) => n + (r.latency ?? 0), 0);
  return {
    recorded: await recorded(p), slot_minutes: UPTIME_SLOT_SECONDS / 60, uptime: percent(good, slots), checks: slots, failed: slots - good, down_minutes: ((slots - good) * UPTIME_SLOT_SECONDS) / 60, average_latency_ms: ratio(latency || null, good, 0),
    by_day: rows.map((r) => ({ day: r.day, uptime: percent(r.good, r.slots), down_minutes: ((r.slots - r.good) * UPTIME_SLOT_SECONDS) / 60 })),
  };
}

// ── Tốc độ và lỗi của API, thu thập tin ─────────────────────────────────────
type Slice = { day: string; upper_ms: number; requests: number; errors: number };
const answers = (rows: Slice[]) => {
  const requests = rows.reduce((n, r) => n + r.requests, 0), errors = rows.reduce((n, r) => n + r.errors, 0);
  return { requests, errors, error_rate: percent(errors, requests), p95_ms: percentileEdge(rows, 0.95), p50_ms: percentileEdge(rows, 0.5) };
};
export async function apiHealth(p: Period) {
  const [{ rows }, runs] = await Promise.all([
    db.execute<Slice>(sql`select ${dayOf(sql`hour`)}::text as day, upper_ms, sum(requests)::int as requests, sum(errors)::int as errors from api_latency where ${between(sql`hour`, p)} group by 1, 2`),
    db.execute<Record<"completed" | "failed" | "stopped" | "imported", number>>(sql`select count(*) filter (where status = 'completed')::int as completed, count(*) filter (where status = 'failed')::int as failed, count(*) filter (where status = 'stopped')::int as stopped, coalesce(sum(imported), 0)::int as imported
      from job_crawler_runs where ${between(sql`started_at`, p)}`),
  ]);
  const byDay = new Map<string, Slice[]>(), r = runs.rows[0]!;
  for (const row of rows) byDay.set(row.day, [...(byDay.get(row.day) ?? []), row]);
  return {
    api: { ...answers(rows), slowest_edge_ms: LATENCY_BUCKETS[LATENCY_BUCKETS.length - 1], by_day: [...byDay].sort(([a], [b]) => a.localeCompare(b)).map(([day, list]) => ({ day, ...answers(list) })) },
    // A run somebody stopped by hand is neither a success nor a failure.
    crawler: { success: rate(r.completed, r.completed + r.failed), stopped: r.stopped, imported: r.imported },
  };
}
