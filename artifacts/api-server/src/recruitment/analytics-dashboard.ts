/**
 * Số liệu cho các bảng điều khiển theo vai trò: xu hướng theo tháng, chất lượng tuyển, thời gian từng bước, việc đang chờ xử lý.
 * Counts come from `countMetrics` like every other report. Only what that function cannot express is queried here.
 */
import { sql, type SQL } from "drizzle-orm";
import { db } from "@workspace/db";
import { applicationSteps, bucketsOf, conversionRates, emptyCounts, funnelSteps, lastMonths, percent, previousPeriod, type Period } from "./analytics-kpi";
import { TZ, all, between, companyIs, companyTable, countMetrics, efficiency, jobStatus, live, managed, postings, registered, shownIn, sourceTable, totals, type Row, type Scope } from "./analytics-queries";

export const AGE_BUCKETS = ["0_3", "4_7", "8_14", "15_plus"] as const;
/** How long something has been waiting, in whole days. */
export const ageCounts = (since: SQL) => {
  const days = sql`extract(epoch from now() - ${since}) / 86400`;
  return sql`count(*) filter (where ${days} < 4)::int as "0_3", count(*) filter (where ${days} >= 4 and ${days} < 8)::int as "4_7",
    count(*) filter (where ${days} >= 8 and ${days} < 15)::int as "8_14", count(*) filter (where ${days} >= 15)::int as "15_plus"`;
};
export type Ages = Record<(typeof AGE_BUCKETS)[number], number>;
const LATE_DAYS = 3;
/** Received but not opened by the employer. */
const unread = sql`(a.status = 'applied' and a.employer_viewed_at is null)`;
const late = sql`a.applied_at < now() - interval '${sql.raw(String(LATE_DAYS))} days'`;
const channelOf = (s: Scope) => (s.source ? sql`a.channel = ${s.source}` : undefined);
const applicationsOf = (s: Scope) => all([postings(s), channelOf(s)]);
const hiredOf = (before: Date) => sql`(select count(*)::int from application_milestones m join job_applications a on a.id = m.application_id
  where a.job_posting_id = jp.id and m.event_name = 'candidate_hired' and m.reached_at < ${before.toISOString()}::timestamptz)`;

/** Offers by the day they were sent, and how many of those same offers were taken up since. Both happening in one period would mix offers of two periods. */
async function offers(s: Scope, by: "none" | "month" = "none") {
  const { rows } = await db.execute<{ key: string; sent: number; accepted: number } & Row>(sql`select ${by === "month" ? sql`to_char(m.reached_at at time zone ${TZ}, 'YYYY-MM')` : sql`''`} as key, count(*)::int as sent,
      count(*) filter (where exists (select 1 from application_milestones y where y.application_id = m.application_id and y.event_name = 'offer_accepted'))::int as accepted
    from application_milestones m join job_applications a on a.id = m.application_id join job_postings jp on jp.id = a.job_posting_id
    where ${all([sql`m.event_name = 'offer_sent'`, between(sql`m.reached_at`, s.period), applicationsOf(s)])} group by 1`);
  const found = new Map(rows.map((r) => [r.key, r]));
  return (key = "") => { const { sent, accepted } = found.get(key) ?? { sent: 0, accepted: 0 }; return { sent, accepted, rate: percent(accepted, sent) }; };
}

/** Six months of offers and hires. A month without hires has no time to hire. */
async function monthly(s: Scope) {
  const months = { ...s, basis: "period" as const, period: lastMonths(s.period.to, 6) };
  const [taken, counts, speed] = await Promise.all([
    offers(months, "month"), countMetrics(months, "month"),
    db.execute<{ month: string; days: number } & Row>(sql`select to_char(m.reached_at at time zone ${TZ}, 'YYYY-MM') as month, round(avg(extract(epoch from m.reached_at - a.applied_at) / 86400)::numeric, 1)::float8 as days
      from application_milestones m join job_applications a on a.id = m.application_id join job_postings jp on jp.id = a.job_posting_id
      where ${all([sql`m.event_name = 'candidate_hired'`, between(sql`m.reached_at`, months.period), applicationsOf(s)])} group by 1`),
  ]);
  const days = new Map(speed.rows.map((r) => [r.month, r.days]));
  return bucketsOf(months.period, "month").map((month) => {
    const c = counts.get(month) ?? emptyCounts();
    return { month, applications: c.total_applications, valid_applications: c.valid_applications, interview_attended: c.interview_attended, offers_sent: c.offers_sent, offers_taken: taken(month).accepted, hired: c.hired, offer_acceptance_rate: taken(month).rate, average_time_to_hire: days.get(month) ?? null };
  });
}

type Demand = { job_id: string; title: string; department: string | null; level: string | null; needed: number; hired: number };
/** Places to fill against people hired, for the postings on show in the period. Postings without a headcount cannot be measured. */
async function demand(s: Scope) {
  const { rows } = await db.execute<Demand & Row>(sql`select jp.public_id as job_id, jp.title, d.name as department, jp.level, jp.headcount as needed, ${hiredOf(s.period.end)} as hired
    from job_postings jp left join company_departments d on d.id = jp.department_id where ${all([shownIn(s.period), postings(s), managed, sql`jp.headcount > 0`])} order by jp.headcount desc, jp.id desc limit 5000`);
  const group = (key: "department" | "level") => {
    const out = new Map<string | null, { name: string | null; jobs: number; needed: number; hired: number; filled: number }>();
    for (const r of rows) {
      const g = out.get(r[key]) ?? { name: r[key], jobs: 0, needed: 0, hired: 0, filled: 0 };
      out.set(r[key], { ...g, jobs: g.jobs + 1, needed: g.needed + r.needed, hired: g.hired + r.hired, filled: g.filled + Math.min(r.hired, r.needed) });
    }
    return [...out.values()].map((g) => ({ ...g, fulfillment_rate: percent(g.filled, g.needed) })).sort((a, b) => b.needed - a.needed);
  };
  return { by_department: group("department"), by_level: group("level"), by_job: rows.slice(0, 12) };
}

const STEPS = [
  ["to_view", "application_submitted", "application_viewed"], ["to_shortlist", "application_submitted", "application_shortlisted"], ["to_interview", "application_shortlisted", "interview_attended"],
  ["to_offer", "interview_attended", "offer_sent"], ["to_answer", "offer_sent", "offer_accepted"],
] as const;
/**
 * Median days between two steps, by when the later one was reached. Steps that were only filled in from a later one
 * have no time of their own and are left out.
 */
export async function stepTimes<K extends string>(s: Scope, steps: readonly (readonly [step: K, from: string, to: string])[]) {
  const { rows } = await db.execute<{ step: string; days: number; n: number } & Row>(sql`select x.step, round(percentile_cont(0.5) within group (order by extract(epoch from t.reached_at - f.reached_at) / 86400)::numeric, 1)::float8 as days, count(*)::int as n
    from (values ${sql.join(steps.map(([step, from, to]) => sql`(${step}, ${from}, ${to})`), sql`, `)}) as x(step, from_name, to_name)
    join application_milestones t on t.event_name = x.to_name and not t.inferred join application_milestones f on f.application_id = t.application_id and f.event_name = x.from_name and not f.inferred and f.reached_at <= t.reached_at
    join job_applications a on a.id = t.application_id join job_postings jp on jp.id = a.job_posting_id
    where ${all([between(s.basis === "cohort" ? sql`a.applied_at` : sql`t.reached_at`, s.period), applicationsOf(s)])} group by x.step`);
  return steps.map(([step]) => { const r = rows.find((x) => x.step === step); return { step, median_days: r?.days ?? null, applications: r?.n ?? 0 }; });
}

/** What is waiting right now, where somebody can act on it. Independent of the period. */
async function workload(all_: Scope) {
  const s = { ...all_, managedOnly: true };
  const [now, backlog, jobs] = await Promise.all([
    db.execute<Record<"unread" | "unread_late" | "interviews_next_7_days" | "offers_waiting", number>>(sql`select count(*) filter (where ${unread})::int as unread, count(*) filter (where ${unread} and ${late})::int as unread_late,
        coalesce(sum((select count(*) from interviews i where i.application_id = a.id and i.status = 'scheduled' and i.scheduled_start >= now() and i.scheduled_start < now() + interval '7 days')), 0)::int as interviews_next_7_days,
        count(*) filter (where a.status = 'offer_sent')::int as offers_waiting
      from job_applications a join job_postings jp on jp.id = a.job_posting_id where ${applicationsOf(s)}`),
    db.execute<Ages & { stage: string } & Row>(sql`select cc_status_stage(a.status) as stage, ${ageCounts(sql`coalesce(a.status_changed_at, a.applied_at)`)} from job_applications a join job_postings jp on jp.id = a.job_posting_id
      where ${all([applicationsOf(s), sql`cc_status_stage(a.status) in ('new', 'screening', 'interview', 'offer')`])} group by 1`),
    db.execute<Row & { days_left: number | null; needed: number | null; hired: number; unread_late: number; recent: number; days_shown: number }>(sql`select * from (
        select jp.public_id as job_id, jp.title, jp.company_id, coalesce(c.name, sch.name) as owner_name, floor(extract(epoch from jp.expires_at - now()) / 86400)::int as days_left, jp.headcount as needed, ${hiredOf(new Date())} as hired,
          (select count(*)::int from job_applications a where a.job_posting_id = jp.id and ${unread} and ${late}) as unread_late,
          (select count(*)::int from job_applications a where a.job_posting_id = jp.id and a.applied_at >= now() - interval '14 days') as recent,
          floor(extract(epoch from now() - jp.published_at) / 86400)::int as days_shown
        from job_postings jp left join companies c on c.id = jp.company_id left join schools sch on sch.id = jp.school_id where ${all([live, sql`${jobStatus} = 'published'`, postings(s)])}) x
      where (needed is null or hired < needed) and (days_left < 7 or unread_late > 0 or (recent = 0 and days_shown >= 14)) order by unread_late desc, days_left nulls last limit 100`),
  ]);
  const stages = new Map(backlog.rows.map((r) => [r.stage, r]));
  return {
    now: { ...now.rows[0]!, late_after_days: LATE_DAYS },
    backlog: (["new", "screening", "interview", "offer"] as const).map((stage) => ({ stage, ...Object.fromEntries(AGE_BUCKETS.map((b) => [b, stages.get(stage)?.[b] ?? 0])) as Ages })),
    jobs: { total: jobs.rows.length, items: jobs.rows.slice(0, 10).map((j) => ({ ...j, reasons: [j.unread_late > 0 && "unread", j.days_left != null && j.days_left < 7 && "expiring", j.recent === 0 && j.days_shown >= 14 && "no_applications"].filter(Boolean) })) },
  };
}

/**
 * How far the applications sent in the period have got since. The only fair base for "how many of them were hired": what merely
 * happened in the period belongs to applications of other periods, and such a share can pass 100%.
 */
async function followed(s: Scope) {
  const sent = { ...s, basis: "cohort" as const, managedOnly: true };
  const [counts, sources] = await Promise.all([totals(sent), sourceTable(sent)]);
  return { conversion: conversionRates(counts), steps: applicationSteps(counts), by_source: sources.map((x) => ({ source: x.source, applications: x.metrics.total_applications, hired: x.metrics.hired, hire_rate: x.conversion.hire_rate })) };
}

/** One request holds everything the role dashboards of a company, a school's postings or the platform draw. */
export async function dashboard(s: Scope) {
  const before = { ...s, period: previousPeriod(s.period) };
  const [metrics, previous, sources, months, needs, times, work, cohort, offered, offeredBefore] = await Promise.all([totals(s), totals(before), sourceTable(s), monthly(s), demand(s), stepTimes(s, STEPS), workload(s), followed(s), offers(s), offers(before)]);
  const [now, then] = await Promise.all([efficiency(s, metrics), efficiency(before, previous)]);
  return {
    previous_period: { from: before.period.from, to: before.period.to }, metrics, previous, conversion: conversionRates(metrics), previous_conversion: conversionRates(previous), efficiency: now, previous_efficiency: then,
    steps: funnelSteps(metrics), cohort, offers: offered(), previous_offers: offeredBefore(), by_source: sources, by_month: months, demand: needs, step_times: times, workload: work,
  };
}

// ── Nền tảng ────────────────────────────────────────────────────────────────
export type AccountState = "hiring" | "steady" | "falling" | "no_applications" | "no_jobs";
/** Companies with someone in charge, sorted by how much they need a call. */
export async function accounts(s: Scope) {
  const before = { ...s, period: previousPeriod(s.period) };
  const [now, then, expiring] = await Promise.all([
    companyTable({ ...s, basis: "period" }, undefined, 5000), countMetrics({ ...before, basis: "period" }, "company"),
    db.execute<{ company_id: number; n: number } & Row>(sql`select jp.company_id, count(*)::int as n from job_postings jp where ${all([live, postings(s), sql`${jobStatus} = 'published' and jp.company_id is not null and jp.expires_at < now() + interval '7 days'`])} group by 1`),
  ]);
  const ending = new Map(expiring.rows.map((r) => [r.company_id, r.n]));
  const items = now.filter((c) => (c as Row)["registered"] === true).map((c) => {
    const applications = c.metrics.total_applications, earlier = then.get(String(c.company_id))?.total_applications ?? 0;
    const state: AccountState = !c.active_jobs ? "no_jobs" : !applications ? "no_applications" : earlier >= 4 && applications <= earlier / 2 ? "falling" : c.metrics.hired ? "hiring" : "steady";
    return { company_id: c.company_id, name: (c as Row)["name"] as string, province: (c as Row)["province"] as string | null, state, active_jobs: c.active_jobs, expiring_jobs: ending.get(c.company_id) ?? 0, applications, previous_applications: earlier, hired: c.metrics.hired };
  });
  const order: AccountState[] = ["no_applications", "falling", "no_jobs", "steady", "hiring"];
  return {
    total: items.length, by_state: order.map((state) => ({ state, companies: items.filter((i) => i.state === state).length })),
    items: items.sort((a, b) => order.indexOf(a.state) - order.indexOf(b.state) || b.previous_applications - a.previous_applications || b.active_jobs - a.active_jobs).slice(0, 30),
  };
}

/** Companies without an account whose postings still receive applications: nobody can open these, and an applicant is the best reason to call. */
export async function unclaimed(s: Scope) {
  const { rows } = await db.execute<{ company_id: number; name: string; province: string | null; applications: number; waiting: number; active_jobs: number; viewers: number } & Row>(sql`select * from (
      select c.id as company_id, c.name, c.province, (select count(*)::int from job_applications a join job_postings jp on jp.id = a.job_posting_id where jp.company_id = c.id and ${all([postings(s), between(sql`a.applied_at`, s.period)])}) as applications,
        (select count(*)::int from job_applications a join job_postings jp on jp.id = a.job_posting_id where jp.company_id = c.id and ${postings(s)} and cc_status_stage(a.status) = 'new') as waiting,
        (select count(*)::int from job_postings jp where jp.company_id = c.id and ${all([live, postings(s), sql`${jobStatus} = 'published'`])}) as active_jobs,
        (select count(distinct e.viewer_key)::int from recruitment_events e join job_postings jp on jp.id = e.job_id where jp.company_id = c.id and e.event_name = 'job_view' and ${all([postings(s), between(sql`e.created_at`, s.period)])}) as viewers
      from companies c where ${companyIs(s)} and not ${registered}
        and (exists (select 1 from job_applications a join job_postings jp on jp.id = a.job_posting_id where jp.company_id = c.id and cc_status_stage(a.status) = 'new') or exists (select 1 from job_applications a join job_postings jp on jp.id = a.job_posting_id where jp.company_id = c.id and ${between(sql`a.applied_at`, s.period)}))
    ) x where applications > 0 or waiting > 0 order by waiting desc, applications desc, viewers desc, name`);
  const sum = (key: "applications" | "waiting") => rows.reduce((n, r) => n + r[key], 0);
  return { companies: rows.length, applications: sum("applications"), waiting: sum("waiting"), items: rows.slice(0, 20) };
}

/** Moderation and employers who leave applicants waiting. */
export async function operations(s: Scope) {
  const p: Period = s.period;
  const [pending, review, slow] = await Promise.all([
    db.execute<Ages & Row>(sql`select ${ageCounts(sql`coalesce((select max(h.changed_at) from posting_status_history h where h.job_posting_id = jp.id and h.to_status = 'pending_review'), jp.updated_at)`)} from job_postings jp where ${all([live, sql`jp.status = 'pending_review'`, postings(s)])}`),
    db.execute<{ hours: number | null; n: number; rejected: number } & Row>(sql`select round(percentile_cont(0.5) within group (order by extract(epoch from h.changed_at - sent.at) / 3600)::numeric, 1)::float8 as hours, count(*)::int as n, count(*) filter (where h.to_status = 'rejected')::int as rejected
      from posting_status_history h join job_postings jp on jp.id = h.job_posting_id
        join lateral (select max(x.changed_at) as at from posting_status_history x where x.job_posting_id = h.job_posting_id and x.to_status = 'pending_review' and x.changed_at <= h.changed_at) sent on sent.at is not null
      where ${all([sql`h.from_status = 'pending_review' and h.to_status in ('published', 'rejected')`, between(sql`h.changed_at`, p), postings(s)])}`),
    db.execute<Row>(sql`select c.id as company_id, c.name, count(*)::int as unread, count(*) filter (where ${late})::int as unread_late, floor(extract(epoch from now() - min(a.applied_at)) / 86400)::int as oldest_days
      from job_applications a join job_postings jp on jp.id = a.job_posting_id join companies c on c.id = jp.company_id where ${all([unread, companyIs(s), applicationsOf(s), managed])} group by c.id, c.name having count(*) filter (where ${late}) > 0 order by unread_late desc, oldest_days desc limit 10`),
  ]);
  const r = review.rows[0]!;
  return { late_after_days: LATE_DAYS, pending_jobs: pending.rows[0]!, review: { median_hours: r.hours, decided: r.n, rejected: r.rejected, rejection_rate: percent(r.rejected, r.n) }, slow_companies: slow.rows };
}
