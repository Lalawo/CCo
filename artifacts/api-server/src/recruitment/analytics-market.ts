/**
 * Thị trường nhân lực, nguồn ứng viên, người tuyển dụng, marketing và ba chỉ số tổng hợp (phần G).
 * Definitions are in kpi-definitions.ts. Market figures describe today: openings on show now against people who can be reached now.
 */
import { sql, type SQL } from "drizzle-orm";
import { db } from "@workspace/db";
import { bucketsOf, competitionIndex, COMPETITION_RULES, daysIn, INDEX_MIN_SUBJECTS, lastMonths, percent, periodOf, previousPeriod, ratio, vietnamToday, weightedIndex, type Period } from "./analytics-kpi";
import { MIN_PEERS, TZ, all, between, companyIs, efficiency, jobStatus, live, postings, registered, totals, type Row, type Scope } from "./analytics-queries";
import { PAGE_VIEW_RETENTION_DAYS } from "./analytics-tracking";
import { branding, newUsers, rate, serviceLevels } from "./analytics-growth";
import { MIN_REVIEWS } from "./kpi-definitions";
import { MIN_COMPLETENESS } from "./match-data";
import { recentOutcomes } from "./analytics-outcomes";
import { educationFigures } from "./school-analytics-queries";

const shift = (day: string, by: number) => new Date(Date.parse(`${day}T00:00:00Z`) + by * 86_400_000).toISOString().slice(0, 10);
const changeOf = (now: number | null, before: number | null) => (now != null && before ? Math.round((now / before - 1) * 1000) / 10 : null);

/** First day with visits, sign-up sources, talent searches, match scores and API latency. */
export async function marketRecorded(p: Period) {
  const { rows: [row] } = await db.execute<{ since: string }>(sql`select (market_since at time zone ${TZ})::date::text as since from analytics_meta`);
  const since = row?.since ?? vietnamToday();
  return { since, complete: p.from >= since };
}

// ── Thị trường ──────────────────────────────────────────────────────────────
export const MARKET_BY = ["job_industry", "job_province", "region", "level"] as const;
export type MarketBy = (typeof MARKET_BY)[number];
export const REACHABLE_DAYS = 30;
/** Fewer salaries than this say nothing about the middle. */
export const SALARY_RULES = { min_jobs: 3, min_candidates: 5 } as const;
/** The only filters both sides of the market know: postings and people alike have them. */
const marketScope = (s: Scope): Omit<Scope, "period" | "basis"> => ({ jobIndustryId: s.jobIndustryId, level: s.level, jobProvinceId: s.jobProvinceId, region: s.region });

/** Where someone would work: what they picked, otherwise where they live; alias `cp`. */
export const places = sql`(case when cardinality(cp.desired_province_ids) > 0 then cp.desired_province_ids::int[] when cp.province_id is not null then array[cp.province_id::int] else '{}'::int[] end)`;
/** Open to offers, visible to employers, filled in, and on the site in the last 30 days. */
export const reachable = (s: Scope) => all([
  sql`u.deleted_at is null and u.status = 'active' and cp.visibility <> 'hidden' and cp.job_seeking_status <> 'not_looking' and cp.completeness >= ${MIN_COMPLETENESS} and (u.last_active_on > ${vietnamToday()}::date - ${REACHABLE_DAYS}::int or exists (select 1 from user_activity_days ad where ad.user_id = u.id and ad.day > ${vietnamToday()}::date - ${REACHABLE_DAYS}::int))`,
  s.jobIndustryId ? sql`${s.jobIndustryId}::int = any(cp.desired_industry_ids)` : undefined, s.level ? sql`cp.current_level = ${s.level}` : undefined,
  s.jobProvinceId ? sql`${s.jobProvinceId}::int = any(${places})` : undefined, s.region ? sql`exists (select 1 from provinces rp where rp.id = any(${places}) and rp.region = ${s.region})` : undefined,
]);
const seekers = (s: Scope) => sql`candidate_profiles cp join users u on u.id = cp.user_id where ${reachable(s)}`;
const open = (s: Scope) => sql`job_postings jp join recruitment_job_dimensions jd on jd.job_id = jp.id where ${all([live, sql`${jobStatus} = 'published'`, postings(marketScope(s))])}`;
const DEMAND_KEY: Record<MarketBy, SQL> = { job_industry: sql`jd.industry_id::text`, job_province: sql`jd.province_id::text`, region: sql`jd.region`, level: sql`jd.level` };
/** One person can look in several industries or provinces and then counts in each of them. */
const supplyKeys = (by: MarketBy) => by === "level" ? sql`select cp.current_level as key` : by === "job_industry" ? sql`select distinct i::text as key from unnest(cp.desired_industry_ids) i`
  : by === "job_province" ? sql`select distinct i::text as key from unnest(${places}) i` : sql`select distinct rp.region as key from provinces rp where rp.id = any(${places})`;

type Demand = { openings: number; jobs: number; owners: number; salary_jobs: number; salary_median: number | null };
type Supply = { candidates: number; expecting: number; expected_median: number | null };
const demandOf = sql`coalesce(sum(jd.openings), 0)::int as openings, count(*)::int as jobs, count(distinct coalesce('c' || jp.company_id, 's' || jp.school_id))::int as owners, count(jd.salary_mid)::int as salary_jobs,
  round(percentile_cont(0.5) within group (order by jd.salary_mid))::float8 as salary_median`;
const wish = sql`coalesce((cp.expected_salary_min_vnd + cp.expected_salary_max_vnd) / 2, cp.expected_salary_min_vnd, cp.expected_salary_max_vnd)`;
const supplyOf = sql`count(*)::int as candidates, count(nullif(wish, 0))::int as expecting, round(percentile_cont(0.5) within group (order by nullif(wish, 0)))::float8 as expected_median`;
function balanceOf(d: Demand, c: Supply) {
  const salary = d.salary_jobs >= SALARY_RULES.min_jobs ? d.salary_median : null, expected = c.expecting >= SALARY_RULES.min_candidates ? c.expected_median : null;
  return {
    openings: d.openings, jobs: d.jobs, reachable_candidates: c.candidates, candidates_per_opening: ratio(c.candidates, d.openings, 1), competition: competitionIndex(d.openings, c.candidates),
    salary_median: salary, salary_jobs: d.salary_jobs, expected_salary_median: expected, expecting_candidates: c.expecting, salary_gap: changeOf(expected, salary),
  };
}
const noDemand: Demand = { openings: 0, jobs: 0, owners: 0, salary_jobs: 0, salary_median: null }, noSupply: Supply = { candidates: 0, expecting: 0, expected_median: null };

const EXPERIENCE = [["under_1", 0, 1], ["1_3", 1, 3], ["3_5", 3, 5], ["5_10", 5, 10], ["10_plus", 10, null]] as const;
/** Highest first. Whatever else was typed in is "other". */
export const DEGREES = ["Tiến sĩ", "Thạc sĩ", "Kỹ sư", "Cử nhân", "Cao đẳng", "Trung cấp", "Chứng chỉ"];
/** `shared`: read by a company, so a group that fewer than three employers post in is left out: its openings would be somebody's hiring plan. */
export async function marketBalance(s: Scope, by: MarketBy, shared: boolean) {
  const [demand, supply, wholeDemand, wholeSupply, experience, degree, names] = await Promise.all([
    db.execute<Demand & { key: string }>(sql`select ${DEMAND_KEY[by]} as key, ${demandOf} from ${open(s)} and ${DEMAND_KEY[by]} is not null group by 1`),
    db.execute<Supply & { key: string }>(sql`select key, ${supplyOf} from (select k.key, ${wish} as wish from candidate_profiles cp join users u on u.id = cp.user_id cross join lateral (${supplyKeys(by)}) k where ${reachable(s)} and k.key is not null) x group by 1`),
    db.execute<Demand>(sql`select ${demandOf} from ${open(s)}`),
    db.execute<Supply>(sql`select ${supplyOf} from (select ${wish} as wish from ${seekers(s)}) x`),
    db.execute<Record<string, number>>(sql`select ${sql.join(EXPERIENCE.map(([key, from, to]) => sql`count(*) filter (where cp.years_experience >= ${sql.raw(String(from))}${to == null ? sql`` : sql` and cp.years_experience < ${sql.raw(String(to))}`})::int as ${sql.raw(`"${key}"`)}`), sql`, `)} from ${seekers(s)}`),
    db.execute<{ rank: number | null; n: number }>(sql`select best as rank, count(*)::int as n from (select (select min(coalesce(array_position(${sql.param(DEGREES)}::text[], trim(e.degree)), ${DEGREES.length + 1})) from candidate_educations e where e.profile_id = cp.id and nullif(trim(e.degree), '') is not null) as best from ${seekers(s)}) x group by 1`),
    by === "job_industry" ? db.execute<{ key: string; name: string }>(sql`select id::text as key, label as name from job_industries`) : by === "job_province" ? db.execute<{ key: string; name: string }>(sql`select id::text as key, name from provinces`) : { rows: [] as { key: string; name: string }[] },
  ]);
  const supplies = new Map(supply.rows.map((r) => [r.key, r])), demands = new Map(demand.rows.map((r) => [r.key, r])), named = new Map(names.rows.map((r) => [r.key, r.name]));
  const hidden = (d: Demand) => shared && d.owners > 0 && d.owners < MIN_PEERS;
  const groups = [...new Set([...demands.keys(), ...supplies.keys()])].map((key) => ({ key, name: named.get(key) ?? null, d: demands.get(key) ?? noDemand, c: supplies.get(key) ?? noSupply }));
  const rank = (n: number | null) => (n == null ? "unknown" : DEGREES[n - 1] ?? "other");
  const whole = wholeDemand.rows[0]!;
  return {
    as_of: vietnamToday(), by, rules: { reachable_days: REACHABLE_DAYS, ...COMPETITION_RULES, min_salary_jobs: SALARY_RULES.min_jobs, min_salary_candidates: SALARY_RULES.min_candidates, min_employers: shared ? MIN_PEERS : 1 },
    total: hidden(whole) ? null : balanceOf(whole, wholeSupply.rows[0]!), hidden_groups: groups.filter((g) => hidden(g.d)).length,
    items: groups.filter((g) => !hidden(g.d)).map((g) => ({ key: g.key, name: g.name, ...balanceOf(g.d, g.c) })).sort((a, b) => b.openings - a.openings || b.reachable_candidates - a.reachable_candidates).slice(0, 63),
    supply: { by_experience: EXPERIENCE.map(([key]) => ({ key, candidates: experience.rows[0]![key] ?? 0 })), by_degree: degree.rows.map((r) => ({ key: rank(r.rank), candidates: r.n })).sort((a, b) => b.candidates - a.candidates) },
  };
}

const canonical = sql.raw(`coalesce((select sa.canonical_slug from skill_aliases sa where sa.alias_slug = s.slug), s.slug)`);
/** Openings asking for a skill against the reachable people who have it. A posting that asks for the same skill under two names counts once. */
export async function marketSkills(s: Scope, shared: boolean, limit = 50) {
  const { rows } = await db.execute<{ slug: string; name: string; openings: number; jobs: number; owners: number; candidates: number }>(sql`
    with want as (select slug, coalesce(sum(openings), 0)::int as openings, count(*)::int as jobs, count(distinct owner)::int as owners from (
        select distinct jp.id, ${canonical} as slug, jd.openings, coalesce('c' || jp.company_id, 's' || jp.school_id) as owner
        from job_posting_skills js join skills s on s.id = js.skill_id join job_postings jp on jp.id = js.job_posting_id join recruitment_job_dimensions jd on jd.job_id = jp.id
        where js.required and ${all([live, sql`${jobStatus} = 'published'`, postings(marketScope(s))])}) x group by slug),
    have as (select slug, count(distinct profile_id)::int as candidates from (select cs.profile_id, ${canonical} as slug from candidate_skills cs join skills s on s.id = cs.skill_id
        where cs.profile_id in (select cp.id from ${seekers(s)})) y group by slug)
    select want.slug, coalesce((select s.name from skills s where s.slug = want.slug), (select max(sa.canonical_name) from skill_aliases sa where sa.canonical_slug = want.slug), want.slug) as name,
      want.openings, want.jobs, want.owners, coalesce(have.candidates, 0)::int as candidates
    from want left join have using (slug) where want.owners >= ${shared ? MIN_PEERS : 1} order by want.openings desc, want.jobs desc, want.slug limit ${limit}`);
  return { as_of: vietnamToday(), min_employers: shared ? MIN_PEERS : 1, items: rows.map(({ owners: _owners, ...r }) => ({ ...r, gap: r.openings - r.candidates })) };
}

// ── Nguồn ứng viên và mức phù hợp ───────────────────────────────────────────
export const MATCH_BANDS = [["80_100", 80, 100], ["60_79", 60, 79], ["40_59", 40, 59], ["0_39", 0, 39]] as const;
/** The platform put this person and this posting together before the application; aliases `a` and `cp`. */
const suggested = sql`(exists (select 1 from match_push_log l where l.created_at <= a.applied_at and ((l.audience = 'candidate' and l.recipient_id = cp.user_id and l.subject_id = a.job_posting_id) or (l.audience = 'posting' and l.recipient_id = a.job_posting_id and l.subject_id = a.profile_id)))
  or exists (select 1 from job_invitations i where i.job_posting_id = a.job_posting_id and i.profile_id = a.profile_id and i.created_at <= a.applied_at))`;
export async function talent(s: Scope) {
  const channel = s.source ? sql`a.channel = ${s.source}` : undefined, companies = sql`select c.id from companies c where ${companyIs(s)}`;
  // Searches and opened profiles belong to a company as a whole, so they cannot be narrowed to a posting, a department or a school.
  const whole = !s.schoolId && s.owner !== "school" && !s.departmentIds && !s.jobId && !s.departmentId;
  const [info, scores, applicants, hires, searches, viewed] = await Promise.all([
    marketRecorded(s.period),
    db.execute<Record<string, number>>(sql`select count(*)::int as applications, count(ms.score)::int as scored, round(avg(ms.score), 1)::float8 as average, ${sql.join(MATCH_BANDS.map(([key, from, to]) => sql`count(*) filter (where ms.score between ${sql.raw(String(from))} and ${sql.raw(String(to))})::int as ${sql.raw(`"${key}"`)}`), sql`, `)}
      from job_applications a join job_postings jp on jp.id = a.job_posting_id left join application_match_scores ms on ms.application_id = a.id where ${all([between(sql`a.applied_at`, s.period), postings(s), channel])}`),
    db.execute<{ people: number; back: number }>(sql`select count(*)::int as people, count(*) filter (where days >= 2)::int as back from (select a.profile_id, count(distinct (a.applied_at at time zone ${TZ})::date) as days
      from job_applications a join job_postings jp on jp.id = a.job_posting_id where ${all([between(sql`a.applied_at`, s.period), postings(s), channel])} group by 1) x`),
    db.execute<{ hired: number; helped: number }>(sql`select count(*)::int as hired, count(*) filter (where ${suggested})::int as helped from application_milestones m join job_applications a on a.id = m.application_id join candidate_profiles cp on cp.id = a.profile_id
      join job_postings jp on jp.id = a.job_posting_id where ${all([sql`m.event_name = 'candidate_hired'`, between(sql`m.reached_at`, s.period), postings(s), channel])}`),
    whole ? db.execute<Record<"searches" | "empty" | "searchers" | "companies", number> & { average: number | null }>(sql`select count(*)::int as searches, count(*) filter (where result_count = 0)::int as empty, count(distinct user_id)::int as searchers, count(distinct company_id)::int as companies, round(avg(result_count), 1)::float8 as average
      from candidate_search_events e where e.company_id in (${companies}) and ${between(sql`e.created_at`, s.period)}`) : null,
    whole ? db.execute<Record<"views" | "profiles", number>>(sql`select count(*)::int as views, count(distinct profile_id)::int as profiles from profile_views v where v.viewer_company_id in (${companies}) and ${between(sql`v.viewed_at`, s.period)}`) : null,
  ]);
  const m = scores.rows[0]!, who = applicants.rows[0]!, h = hires.rows[0]!, q = searches?.rows[0];
  return {
    recorded: info,
    match_scores: { applications: m["applications"]!, scored: m["scored"]!, average: m["average"] ?? null, bands: MATCH_BANDS.map(([key]) => ({ key, applications: m[key] ?? 0 })) },
    returning_applicants: rate(who.back, who.people), suggested_hires: rate(h.helped, h.hired),
    searches: q ? { total: q.searches, without_result: q.empty, searchers: q.searchers, companies: q.companies, average_results: q.average } : null,
    profiles_viewed: viewed?.rows[0] ? { profiles: viewed.rows[0].profiles, views: viewed.rows[0].views } : null,
  };
}

/** What each member of the company did. `onlyUser`: someone who does not run the company sees their own line. */
export async function recruiters(companyId: number, p: Period, onlyUser?: number) {
  const { rows } = await db.execute<{ user_id: number; full_name: string; role: string; active_days: number; applications: number; invitations: number; interviews: number; searches: number; last_active_on: string | null } & Row>(sql`
    select u.id::int as user_id, u.full_name, m.role, u.last_active_on::text as last_active_on,
      (select count(*)::int from user_activity_days d where d.user_id = u.id and d.day between ${p.from}::date and ${p.to}::date) as active_days,
      (select count(distinct e.application_id)::int from application_events e join job_applications a on a.id = e.application_id join job_postings jp on jp.id = a.job_posting_id where e.actor_user_id = u.id and jp.company_id = m.company_id and ${between(sql`e.created_at`, p)}) as applications,
      (select count(*)::int from job_invitations i join job_postings jp on jp.id = i.job_posting_id where i.invited_by = u.id and jp.company_id = m.company_id and ${between(sql`i.created_at`, p)}) as invitations,
      (select count(*)::int from application_events e join job_applications a on a.id = e.application_id join job_postings jp on jp.id = a.job_posting_id where e.actor_user_id = u.id and e.event_type = 'interview_scheduled' and jp.company_id = m.company_id and ${between(sql`e.created_at`, p)}) as interviews,
      (select count(*)::int from candidate_search_events e where e.user_id = u.id and e.company_id = m.company_id and ${between(sql`e.created_at`, p)}) as searches
    from company_memberships m join users u on u.id = m.user_id where m.company_id = ${companyId} and m.status = 'active' and u.deleted_at is null ${onlyUser ? sql`and u.id = ${onlyUser}` : sql``}
    order by applications desc, active_days desc, u.full_name limit 200`);
  return { recorded: await marketRecorded(p), only_own: !!onlyUser, items: rows };
}

// ── Thương hiệu ─────────────────────────────────────────────────────────────
const APPLY_WITHIN_DAYS = 30;
/** Of the people who opened the page in the period, how many applied to that company in the thirty days after. Only while the single views are kept. */
export async function brandConversion(s: Scope) {
  const oldest = shift(vietnamToday(), 1 - PAGE_VIEW_RETENTION_DAYS);
  if (s.period.from < oldest) return { within_days: APPLY_WITHIN_DAYS, running: false, conversion: null };
  const { rows: [r] } = await db.execute<{ viewers: number; applied: number }>(sql`select count(*)::int as viewers, count(*) filter (where did)::int as applied from (
    select e.viewer_key, bool_or(exists (select 1 from candidate_profiles cp join job_applications a on a.profile_id = cp.id join job_postings jp on jp.id = a.job_posting_id
        where cp.user_id = e.user_id and jp.company_id = e.entity_id and a.applied_at >= e.created_at and a.applied_at < e.created_at + make_interval(days => ${APPLY_WITHIN_DAYS}))) as did
      from page_events e where e.page_type = 'company' and e.entity_id in (select c.id from companies c where ${companyIs(s)}) and ${between(sql`e.created_at`, s.period)} group by 1) x`);
  // Somebody who looked yesterday still has a month to apply.
  return { within_days: APPLY_WITHIN_DAYS, running: shift(s.period.to, APPLY_WITHIN_DAYS) >= vietnamToday(), conversion: rate(r!.applied, r!.viewers) };
}
/** One company against the middle of the others in its industry. No other company is named, and nothing is shown with fewer than three of them. */
export async function brandingPeers(companyId: number, p: Period) {
  type Figures = Record<"page_views" | "followers" | "followers_gained" | "average_rating" | "recommend_rate", number | null>;
  const { rows } = await db.execute<Figures & { own: boolean }>(sql`
    select (c.id = ${companyId}) as own, (select coalesce(sum(d.views), 0)::int from page_daily d where d.page_type = 'company' and d.entity_id = c.id and d.day between ${p.from}::date and ${p.to}::date) as page_views,
      (select count(*)::int from company_followers f where f.company_id = c.id) as followers,
      (select coalesce(sum(case h.action when 'follow' then 1 else -1 end), 0)::int from company_follower_history h where h.company_id = c.id and ${between(sql`h.created_at`, p)}) as followers_gained,
      r.average_rating, r.recommend_rate
    from companies c left join lateral (select case when count(*) >= ${MIN_REVIEWS} then round(avg(v.rating_overall), 1)::float8 end as average_rating,
        case when count(v.recommend) >= ${MIN_REVIEWS} then round(100.0 * count(*) filter (where v.recommend) / count(v.recommend), 1)::float8 end as recommend_rate
      from company_reviews v where v.company_id = c.id and v.moderation_status = 'approved') r on true
    where not c.is_sample and c.status = 'active' and ${registered} and c.industry_id = (select o.industry_id from companies o where o.id = ${companyId})`);
  const own = rows.find((r) => r.own), peers = rows.filter((r) => !r.own), enough = peers.length >= MIN_PEERS;
  const middle = (list: number[]) => { const x = [...list].sort((a, b) => a - b), at = (x.length - 1) / 2; return Math.round(((x[Math.floor(at)]! + x[Math.ceil(at)]!) / 2) * 10) / 10; };
  const { rows: [industry] } = await db.execute<{ name: string }>(sql`select ji.label as name from companies c join job_industries ji on ji.id = c.industry_id where c.id = ${companyId}`);
  return {
    industry: industry?.name ?? null, min_peers: MIN_PEERS, peers: enough ? peers.length : null,
    items: (["page_views", "followers", "followers_gained", "average_rating", "recommend_rate"] as const).map((key) => {
      const values = peers.map((r) => r[key]).filter((v): v is number => v != null);
      return { key, own: own?.[key] ?? null, middle: values.length >= MIN_PEERS ? middle(values) : null };
    }),
  };
}

// ── Marketing ───────────────────────────────────────────────────────────────
type Channel = { source: string; campaign: string; visits: number; signups: number; cost: number | null };
export const signupCount = async (p: Period) => (await db.execute<{ total: number; known: number }>(sql`select count(*)::int as total, count(ua.user_id)::int as known from users u left join user_acquisition ua on ua.user_id = u.id
  where u.deleted_at is null and u.auth_provider_id is not null and ${between(sql`u.created_at`, p)}`)).rows[0]!;
/** Money spent on bringing people in; the cost of selling to companies is kept apart. */
const inDays = (column: SQL, p: Period) => sql`${column} between ${p.from}::date and ${p.to}::date`;
async function channels(p: Period): Promise<Channel[]> {
  const { rows } = await db.execute<Channel>(sql`select source, campaign, sum(visits)::int as visits, sum(signups)::int as signups, sum(cost)::float8 as cost from (
      select source, campaign, visits, 0 as signups, null::bigint as cost from site_daily where ${inDays(sql`day`, p)}
      union all select ua.source, ua.campaign, 0, 1, null from user_acquisition ua join users u on u.id = ua.user_id where u.deleted_at is null and ${between(sql`u.created_at`, p)}
      union all select source, campaign, 0, 0, amount_vnd from marketing_costs where category = 'marketing' and ${inDays(sql`spent_on`, p)}) x group by 1, 2`);
  return rows;
}
const sumOf = (list: Channel[]) => {
  const costs = list.filter((c) => c.cost != null), visits = list.reduce((n, c) => n + c.visits, 0), signups = list.reduce((n, c) => n + c.signups, 0), cost = costs.length ? costs.reduce((n, c) => n + c.cost!, 0) : null;
  return { visits, signups, signup_rate: percent(signups, visits), cost, cost_per_signup: ratio(cost, signups, 0) };
};
const groupBy = (list: Channel[], key: (c: Channel) => string) => { const out = new Map<string, Channel[]>(); for (const c of list) out.set(key(c), [...(out.get(key(c)) ?? []), c]); return out; };
export async function acquisition(p: Period) {
  const before = previousPeriod(p), unit = daysIn(p) > 92 ? "month" as const : "day" as const, bucket = (column: SQL) => sql`to_char(${column}, ${unit === "day" ? "YYYY-MM-DD" : "YYYY-MM"})`;
  const [info, now, then, users, invited, visits, signups, total] = await Promise.all([
    marketRecorded(p), channels(p), channels(before), newUsers(p),
    db.execute<{ n: number }>(sql`select count(*)::int as n from users u where u.deleted_at is null and u.referred_by is not null and ${between(sql`u.created_at`, p)}`),
    db.execute<{ key: string; n: number }>(sql`select ${bucket(sql`day`)} as key, sum(visits)::int as n from site_daily where ${inDays(sql`day`, p)} group by 1`),
    db.execute<{ key: string; n: number }>(sql`select ${bucket(sql`(u.created_at at time zone ${TZ})`)} as key, count(*)::int as n from users u where u.deleted_at is null and u.auth_provider_id is not null and ${between(sql`u.created_at`, p)} group by 1`),
    signupCount(p),
  ]);
  const v = new Map(visits.rows.map((r) => [r.key, r.n])), n = new Map(signups.rows.map((r) => [r.key, r.n]));
  const sources = [...groupBy(now, (c) => c.source)].map(([source, list]) => ({ source, ...sumOf(list) })).sort((a, b) => b.visits - a.visits || b.signups - a.signups);
  const campaigns = [...groupBy(now.filter((c) => c.campaign), (c) => c.campaign)].map(([campaign, list]) => ({ campaign, sources: [...new Set(list.map((c) => c.source))].sort(), ...sumOf(list) })).sort((a, b) => b.signups - a.signups || b.visits - a.visits).slice(0, 50);
  const all_ = sumOf(now);
  return {
    recorded: info, previous_period: { from: before.from, to: before.to },
    totals: { visits: all_.visits, signups: total.total, signups_with_source: rate(total.known, total.total), signup_rate: percent(total.known, all_.visits), cost: all_.cost, cost_per_signup: ratio(all_.cost, total.total, 0), referred: rate(invited.rows[0]!.n, users.total) },
    previous: before.from >= info.since ? { visits: sumOf(then).visits, signups: (await signupCount(before)).total } : null,
    by_source: sources, by_campaign: campaigns, unit, points: bucketsOf(p, unit).map((b) => ({ bucket: b, visits: v.get(b) ?? 0, signups: n.get(b) ?? 0 })),
  };
}

// ── Ba chỉ số tổng hợp ──────────────────────────────────────────────────────
const FIRST_DAYS = 14;
/** Starting point until companies set their own: a posting filled within this many days is fully on time. */
export const FILL_TARGET_DAYS = 45;
/** Always the twelve months up to the end of the period: hires are counted over time, openings are not, so a single quarter would look far worse than it is. */
export async function strategicIndexes(to: string) {
  const end = to < vietnamToday() ? to : vietnamToday(), period = lastMonths(end, 12), s: Scope = { period, basis: "period" };
  const published = periodOf(period.from, shift(end, -FIRST_DAYS));
  const [early, market, service, counts, school, graduates] = await Promise.all([
    db.execute<{ jobs: number; served: number }>(sql`select count(*)::int as jobs, count(*) filter (where exists (select 1 from job_applications a join application_milestones m on m.application_id = a.id and m.event_name = 'application_validated'
        where a.job_posting_id = jp.id and a.applied_at < jp.published_at + make_interval(days => ${FIRST_DAYS})))::int as served from job_postings jp where ${all([between(sql`jp.published_at`, published), postings({ managedOnly: true })])}`),
    marketBalance(s, "region", false), serviceLevels(s), totals(s), educationFigures(period), recentOutcomes(),
  ]);
  const speed = await efficiency(s, counts), a = early.rows[0]!, m = market.total!, probation = counts.probation_passed + counts.probation_failed;
  const index = (key: string, parts: Parameters<typeof weightedIndex>[0]) => ({ key, ...weightedIndex(parts) });
  return {
    period: { from: period.from, to: period.to }, min_subjects: INDEX_MIN_SUBJECTS, fill_target_days: FILL_TARGET_DAYS,
    items: [
      index("PLI", [
        { key: "served_jobs", weight: 0.4, value: percent(a.served, a.jobs), subjects: a.jobs },
        { key: "supply", weight: 0.25, value: percent(m.reachable_candidates, 3 * m.openings), subjects: Math.min(m.openings, m.reachable_candidates) },
        { key: "reply", weight: 0.35, value: service.reply.value, subjects: service.reply.whole },
      ]),
      index("RSI", [
        { key: "fulfillment", weight: 0.4, value: speed.job_fulfillment_rate, subjects: speed.jobs_in_period },
        { key: "speed", weight: 0.2, value: speed.average_time_to_fill == null ? null : percent(FILL_TARGET_DAYS, Math.max(speed.average_time_to_fill, 1)), subjects: speed.jobs_filled },
        { key: "acceptance", weight: 0.2, value: percent(counts.offers_accepted, counts.offers_sent), subjects: counts.offers_sent },
        { key: "probation", weight: 0.2, value: percent(counts.probation_passed, probation), subjects: probation },
      ]),
      index("E2E", [
        { key: "placement", weight: 0.25, value: percent(school.confirmed, school.eligible), subjects: school.eligible },
        { key: "completion", weight: 0.25, value: percent(school.completed, school.confirmed), subjects: school.confirmed },
        { key: "recommendation", weight: 0.2, value: percent(school.recommended, school.evaluated), subjects: school.evaluated },
        // What schools know about their graduates; hires on C-Co stand in until enough of them are known.
        graduates.subjects >= INDEX_MIN_SUBJECTS ? { key: "outcome", weight: 0.3, value: graduates.rate, subjects: graduates.subjects } : { key: "outcome_hired", weight: 0.3, value: percent(school.hired, school.applied), subjects: school.applied },
      ]),
    ],
  };
}
