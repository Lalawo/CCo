/**
 * Thống kê nghiệp vụ của trường: thực tập, việc làm sinh viên, tuyển sinh, sự kiện.
 * Tin tuyển dụng của trường dùng chung truy vấn với doanh nghiệp (analytics-queries.ts).
 * Internship and admissions funnels follow the people who registered or asked in the period and show how far they have got;
 * the employment funnel counts, like the recruitment one, what happened in the period unless basis is "cohort".
 */
import { sql, type SQL } from "drizzle-orm";
import { db } from "@workspace/db";
import { ageCounts, type Ages } from "./analytics-dashboard";
import { bucketsOf, lastMonths, percent, ratio, type Period } from "./analytics-kpi";
import { MIN_PEERS, TZ, type Compared } from "./analytics-queries";

type Row = Record<string, unknown>;
const all = (parts: (SQL | undefined)[]) => sql.join(parts.filter((p): p is SQL => !!p), sql` and `);
const between = (column: SQL, p: Period) => sql`${column} >= ${p.start.toISOString()}::timestamptz and ${column} < ${p.end.toISOString()}::timestamptz`;
type Step = { step: string; count: number };
/** Shares against the first step; a later step can be larger only when an optional step was skipped. */
const steps = (list: Step[]) => list.map((s, i) => {
  const before = i ? list[i - 1]!.count : null;
  return { ...s, percent_of_first: percent(s.count, list[0]!.count), percent_of_previous: before == null ? null : percent(s.count, before), drop_off_rate: before == null || s.count > before ? null : percent(before - s.count, before) };
});

const monthOf = (column: SQL) => sql`to_char(${column} at time zone ${TZ}, 'YYYY-MM')`;
/** The last six months, quiet ones included. */
function fillMonths<K extends string>(p: Period, rows: ({ month: string } & Record<K, number>)[], keys: readonly K[]) {
  const found = new Map(rows.map((r) => [r.month, r]));
  return bucketsOf(p, "month").map((month) => ({ month, ...Object.fromEntries(keys.map((k) => [k, found.get(month)?.[k] ?? 0])) as Record<K, number> }));
}

// ── Sinh viên ──
/** People of this school on the platform: students the school itself recorded, and candidates who declared it and were not turned down. */
const schoolPeople = (schoolId?: number) => sql`(
  select distinct on (profile_id) profile_id, major, graduation_year from (
    select cp.id as profile_id, nullif(trim(s.major), '') as major, s.graduation_year, 0 as pref from students s join candidate_profiles cp on cp.user_id = s.activated_user_id where ${schoolId ? sql`s.school_id = ${schoolId}` : sql`true`}
    union all
    select e.profile_id, nullif(trim(e.major), ''), e.end_year, 1 from candidate_educations e where ${schoolId ? sql`e.school_id = ${schoolId}` : sql`e.school_id is not null`} and e.verification_status <> 'rejected'
  ) x order by profile_id, pref, graduation_year desc nulls last)`;

export async function studentKpis(schoolId: number, p: Period) {
  const { rows: [row] } = await db.execute<Record<"total_students" | "activated_students" | "students_with_profile" | "verified_educations" | "pending_verifications" | "verified_in_period", number>>(sql`select
    (select count(*)::int from students where school_id = ${schoolId}) as total_students,
    (select count(*)::int from students where school_id = ${schoolId} and activated_user_id is not null) as activated_students,
    (select count(*)::int from ${schoolPeople(schoolId)} x) as students_with_profile,
    (select count(*)::int from candidate_educations where school_id = ${schoolId} and verification_status = 'verified') as verified_educations,
    (select count(*)::int from candidate_educations where school_id = ${schoolId} and verification_status = 'unverified') as pending_verifications,
    (select count(*)::int from candidate_educations where school_id = ${schoolId} and verification_status = 'verified' and ${between(sql`verified_at`, p)}) as verified_in_period`);
  return { ...row!, activation_rate: percent(row!.activated_students, row!.total_students) };
}

// ── Thực tập ──
export type InternshipScope = { /** Left out: every school. */ schoolId?: number; period: Period; /** Public id of one term; its registrations count whenever they were sent. */ termId?: string };
const LIVE = sql`('pending', 'confirmed', 'grading', 'completed')`, RUNNING = sql`('confirmed', 'grading', 'completed')`;
const registrations = (s: InternshipScope) => sql`(
  select r.id, r.profile_id, r.route, r.status, r.submitted_at, t.public_id as term_id, t.name as term_name, t.start_date as term_start, coalesce(nullif(trim(st.major), ''), 'Chưa rõ ngành') as major,
    p.id as placement_id, p.status as placement_status, p.company_id, p.company_name, p.stipend_vnd,
    case when p.status in ${RUNNING} then greatest(p.school_decided_at, p.company_decided_at, p.created_at) end as confirmed_at,
    e.score as company_score, e.hire_recommendation, case when g.published_at is not null then g.final_score end as final_score
  from internship_registrations r join internship_terms t on t.id = r.term_id left join students st on st.id = r.student_id
  left join lateral (select * from internship_placements p where p.registration_id = r.id and p.status in ${LIVE} order by p.created_at desc limit 1) p on true
  left join internship_evaluations e on e.placement_id = p.id left join internship_grades g on g.placement_id = p.id
  where ${s.schoolId ? sql`t.school_id = ${s.schoolId}` : sql`true`} and ${s.termId ? sql`t.public_id = ${s.termId}::uuid` : between(sql`r.submitted_at`, s.period)})`;
const internshipCounts = sql`count(*)::int as registered,
  count(*) filter (where status in ('eligible', 'placed', 'completed') or placement_id is not null)::int as eligible, count(placement_id)::int as found_place,
  count(confirmed_at)::int as confirmed, count(company_score)::int as evaluated, count(*) filter (where placement_status = 'completed')::int as completed,
  count(*) filter (where status = 'withdrawn')::int as withdrawn, count(*) filter (where status = 'ineligible')::int as ineligible, count(*) filter (where status = 'submitted' and placement_id is null)::int as awaiting_check,
  count(*) filter (where status in ('submitted', 'eligible') and placement_id is null)::int as unplaced,
  count(*) filter (where hire_recommendation = 'yes')::int as recommended, round(avg(final_score), 2)::float8 as average_final_score, round(avg(company_score), 2)::float8 as average_company_score,
  round(avg(extract(epoch from confirmed_at - submitted_at) / 86400)::numeric, 1)::float8 as average_days_to_place, round(avg(nullif(stipend_vnd, 0)) filter (where confirmed_at is not null))::float8 as average_stipend`;
type InternshipCounts = Record<"registered" | "eligible" | "found_place" | "confirmed" | "evaluated" | "completed" | "withdrawn" | "ineligible" | "awaiting_check" | "unplaced" | "recommended", number>
  & Record<"average_final_score" | "average_company_score" | "average_days_to_place" | "average_stipend", number | null>;
const withRates = <T extends InternshipCounts>(r: T) => ({ ...r, placement_rate: percent(r.confirmed, r.eligible), completion_rate: percent(r.completed, r.confirmed), recommendation_rate: percent(r.recommended, r.evaluated) });

export async function internshipTotals(s: InternshipScope & { schoolId: number }) {
  const { rows: [row] } = await db.execute<InternshipCounts & Row>(sql`select ${internshipCounts} from ${registrations(s)} x`);
  return withRates(row!);
}
export async function internshipReport(s: InternshipScope & { schoolId: number }) {
  const group = <K extends string>(columns: SQL, by: SQL, order: SQL) => db.execute<InternshipCounts & Record<K, string>>(sql`select ${columns}, ${internshipCounts} from ${registrations(s)} x group by ${by} order by ${order} limit 100`);
  const months = lastMonths(s.period.to, 6);
  const [totals, routes, majors, terms, companies, retained, offers, byMonth, waiting] = await Promise.all([
    internshipTotals(s), group<"route">(sql`route`, sql`1`, sql`registered desc`), group<"major">(sql`major`, sql`1`, sql`registered desc, major`),
    group<"term_id" | "name">(sql`term_id, max(term_name) as name`, sql`term_id`, sql`max(term_start) desc`),
    db.execute<Row>(sql`select max(company_id) as company_id, max(company_name) as name, count(*)::int as found_place, count(confirmed_at)::int as confirmed, count(*) filter (where placement_status = 'completed')::int as completed,
        round(avg(company_score), 2)::float8 as average_company_score, count(*) filter (where hire_recommendation = 'yes')::int as recommended
      from ${registrations(s)} x where placement_id is not null group by coalesce(company_id::text, lower(trim(company_name))) order by confirmed desc, found_place desc, name limit 50`),
    // Hired by the host company for a job, not for the internship itself.
    db.execute<{ n: number } & Row>(sql`select count(distinct x.profile_id)::int as n from ${registrations(s)} x where x.confirmed_at is not null and exists (
      select 1 from application_milestones m join job_applications a on a.id = m.application_id join job_postings jp on jp.id = a.job_posting_id
      where m.event_name = 'candidate_hired' and m.reached_at > x.confirmed_at and a.profile_id = x.profile_id and jp.company_id = x.company_id and jp.kind = 'job')`),
    db.execute<Record<"companies" | "slots", number>>(sql`select count(distinct o.company_id)::int as companies, coalesce(sum(o.slots), 0)::int as slots from company_internship_offers o join internship_terms t on t.id = o.term_id
      where t.school_id = ${s.schoolId} and o.status <> 'withdrawn' and ${s.termId ? sql`t.public_id = ${s.termId}::uuid` : between(sql`o.created_at`, s.period)}`),
    db.execute<InternshipCounts & { month: string }>(sql`select ${monthOf(sql`submitted_at`)} as month, ${internshipCounts} from ${registrations({ schoolId: s.schoolId, period: months })} x group by 1`),
    db.execute<Ages & Row>(sql`select ${ageCounts(sql`r.submitted_at`)} from internship_registrations r join internship_terms t on t.id = r.term_id where t.school_id = ${s.schoolId} and t.status not in ('draft', 'archived')
      and r.status in ('submitted', 'eligible') and not exists (select 1 from internship_placements p where p.registration_id = r.id and p.status in ${LIVE})`),
  ]);
  return {
    totals: { ...totals, hired_by_host: retained.rows[0]!.n, retention_rate: percent(retained.rows[0]!.n, totals.confirmed), offered_slots: offers.rows[0]!["slots"]!, offering_companies: offers.rows[0]!["companies"]! },
    steps: steps((["registered", "eligible", "found_place", "confirmed", "evaluated", "completed"] as const).map((step) => ({ step, count: totals[step] }))),
    by_route: routes.rows.map(withRates), by_major: majors.rows.map(withRates), by_term: terms.rows.map(withRates), by_company: companies.rows,
    by_month: fillMonths(months, byMonth.rows, ["registered", "confirmed"]), waiting_now: waiting.rows[0]!,
  };
}
export const termChoices = async (schoolId: number) => (await db.execute<{ id: string; name: string } & Row>(sql`select public_id as id, name from internship_terms where school_id = ${schoolId} and status <> 'draft' order by start_date desc limit 100`)).rows;

// ── Việc làm của sinh viên ──
export type CareerScope = { /** Left out: every school. */ schoolId?: number; period: Period; basis: "period" | "cohort" };
/** Counts people: a student who applied five times is one applicant, and one hire per position they were hired for is one hired student. */
const careerRows = (s: CareerScope) => sql`(
  select x.profile_id, coalesce(x.major, 'Chưa rõ ngành') as major, x.graduation_year, m.event_name, m.application_id, m.reached_at, a.applied_at, jp.company_id
  from ${schoolPeople(s.schoolId)} x join job_applications a on a.profile_id = x.profile_id join application_milestones m on m.application_id = a.id join job_postings jp on jp.id = a.job_posting_id
  where jp.kind = 'job' and not exists (select 1 from companies c where c.id = jp.company_id and c.is_sample) and ${between(s.basis === "cohort" ? sql`a.applied_at` : sql`m.reached_at`, s.period)})`;
const people = (event: string) => sql`count(distinct profile_id) filter (where event_name = ${event})::int`;
const careerCounts = sql`count(*) filter (where event_name = 'application_submitted')::int as applications, ${people("application_submitted")} as applied, ${people("interview_invited")} as interviewed,
  ${people("offer_sent")} as offered, ${people("candidate_hired")} as hired, ${people("candidate_started")} as started,
  round(avg(extract(epoch from reached_at - applied_at) / 86400) filter (where event_name = 'candidate_hired')::numeric, 1)::float8 as average_time_to_hire`;
type CareerCounts = Record<"applications" | "applied" | "interviewed" | "offered" | "hired" | "started", number> & { average_time_to_hire: number | null };
const hireRate = <T extends CareerCounts>(r: T) => ({ ...r, hire_rate: percent(r.hired, r.applied) });

export async function careerTotals(s: CareerScope & { schoolId: number }) {
  const [{ rows: [row] }, { rows: [sent] }] = await Promise.all([
    db.execute<CareerCounts & Row>(sql`select ${careerCounts} from ${careerRows(s)} r`), db.execute<CareerCounts & Row>(sql`select ${careerCounts} from ${careerRows({ ...s, basis: "cohort" })} r`),
  ]);
  // Hired out of those who applied in the period. People hired now often applied in an earlier one, and would push the share past 100%.
  return { ...row!, hire_rate: percent(sent!.hired, sent!.applied), sent_applied: sent!.applied, sent_hired: sent!.hired };
}
export async function careerReport(s: CareerScope & { schoolId: number }) {
  const by = (column: SQL, order: SQL) => db.execute<CareerCounts & Row>(sql`select ${column}, ${careerCounts} from ${careerRows(s)} r group by 1 order by ${order} limit 100`);
  const months = lastMonths(s.period.to, 6);
  const [totals, sizes, majors, years, employers, base, byMonth] = await Promise.all([
    careerTotals(s), db.execute<{ major: string; n: number } & Row>(sql`select coalesce(major, 'Chưa rõ ngành') as major, count(*)::int as n from ${schoolPeople(s.schoolId)} x group by 1`),
    by(sql`major`, sql`applied desc, major`), by(sql`graduation_year`, sql`graduation_year desc nulls last`),
    db.execute<CareerCounts & Row>(sql`select r.company_id, max(c.name) as name, ${careerCounts} from ${careerRows(s)} r join companies c on c.id = r.company_id group by r.company_id order by hired desc, applications desc limit 50`),
    db.execute<{ n: number } & Row>(sql`select count(*)::int as n from ${schoolPeople(s.schoolId)} x`),
    db.execute<CareerCounts & { month: string }>(sql`select ${monthOf(sql`reached_at`)} as month, ${careerCounts} from ${careerRows({ schoolId: s.schoolId, period: months, basis: "period" })} r group by 1`),
  ]);
  const size = new Map(sizes.rows.map((r) => [r.major, r.n]));
  return {
    totals: { ...totals, students_with_profile: base.rows[0]!.n, applications_per_applicant: ratio(totals.applications, totals.applied, 1) },
    steps: steps([{ step: "students_with_profile", count: base.rows[0]!.n }, ...(["applied", "interviewed", "offered", "hired", "started"] as const).map((step) => ({ step, count: totals[step] }))]),
    by_major: majors.rows.map((r) => ({ ...hireRate(r), students_with_profile: size.get(String(r["major"])) ?? 0 })), by_graduation_year: years.rows.map(hireRate), by_company: employers.rows.map(hireRate),
    by_month: fillMonths(months, byMonth.rows, ["applied", "interviewed", "hired"]),
  };
}

// ── Tuyển sinh ──
const inquiryRows = (schoolId: number, p: Period) => sql`(
  select i.id, i.source, i.method_code, i.program_ids, i.created_at, i.replied_at, i.stage, array(select stage from admission_inquiry_milestones m where m.inquiry_id = i.id) as reached
  from admission_inquiries i where i.school_id = ${schoolId} and ${between(sql`i.created_at`, p)})`;
const reached = (stage: string) => sql`count(*) filter (where ${stage} = any(reached))::int`;
const inquiryCounts = sql`count(*)::int as inquiries, count(replied_at)::int as replied, ${reached("contacted")} as contacted, ${reached("appointment")} as appointment, ${reached("applied")} as applied, ${reached("admitted")} as admitted,
  ${reached("enrolled")} as enrolled, ${reached("dropped")} as dropped, round(avg(extract(epoch from replied_at - created_at) / 3600)::numeric, 1)::float8 as average_reply_hours`;
type InquiryCounts = Record<"inquiries" | "replied" | "contacted" | "appointment" | "applied" | "admitted" | "enrolled" | "dropped", number> & { average_reply_hours: number | null };
const inquiryRates = <T extends InquiryCounts>(r: T) => ({ ...r, contact_rate: percent(r.contacted, r.inquiries), application_rate: percent(r.applied, r.inquiries), enrollment_rate: percent(r.enrolled, r.inquiries) });

export async function admissionTotals(schoolId: number, p: Period) {
  const { rows: [row] } = await db.execute<InquiryCounts & Row>(sql`select ${inquiryCounts} from ${inquiryRows(schoolId, p)} x`);
  return inquiryRates(row!);
}
export async function admissionReport(schoolId: number, p: Period) {
  const months = lastMonths(p.to, 6);
  const [totals, sources, programs, cycles, waiting, byMonth] = await Promise.all([
    admissionTotals(schoolId, p),
    db.execute<InquiryCounts & Row>(sql`select coalesce(source, 'other') as source, ${inquiryCounts} from ${inquiryRows(schoolId, p)} x group by 1 order by inquiries desc`),
    db.execute<InquiryCounts & Row>(sql`select pr.program_name as program, ${inquiryCounts} from ${inquiryRows(schoolId, p)} x join programs pr on pr.id = any(x.program_ids) group by pr.id, pr.program_name order by inquiries desc, program limit 50`),
    // Hồ sơ xét tuyển trường đã nhập vào hệ thống, theo đợt. The quota is for the whole season, so everything of the season counts, whatever the period.
    db.execute<Row>(sql`select c.id, c.cycle_name as name, c.admission_year as year, (select sum(q.quota)::int from admission_quotas q where q.admission_cycle_id = c.id) as quota,
        count(distinct aa.id)::int as applications, count(distinct aa.id) filter (where lower(ar.result) = 'admitted')::int as admitted, count(distinct en.id) filter (where en.enrollment_status = 'enrolled')::int as enrolled
      from admission_cycles c left join admission_applications aa on aa.admission_cycle_id = c.id and aa.submitted_at is not null
        left join application_choices ac on ac.application_id = aa.id left join admission_results ar on ar.application_choice_id = ac.id left join enrollments en on en.admission_result_id = ar.id
      where c.school_id = ${schoolId} group by c.id order by c.admission_year desc, c.cycle_name limit 30`),
    db.execute<Ages & { n: number } & Row>(sql`select count(*)::int as n, ${ageCounts(sql`created_at`)} from admission_inquiries where school_id = ${schoolId} and stage = 'new'`),
    db.execute<InquiryCounts & { month: string }>(sql`select ${monthOf(sql`created_at`)} as month, ${inquiryCounts} from ${inquiryRows(schoolId, months)} x group by 1`),
  ]);
  const { n: waitingNow, ...waitingAges } = waiting.rows[0]!;
  return {
    totals: { ...totals, waiting_now: waitingNow }, waiting_ages: waitingAges, by_month: fillMonths(months, byMonth.rows, ["inquiries", "contacted", "applied", "enrolled"]),
    steps: steps((["inquiries", "contacted", "applied", "admitted", "enrolled"] as const).map((step) => ({ step, count: totals[step] }))),
    by_source: sources.rows.map(inquiryRates), by_program: programs.rows.map(inquiryRates),
    by_cycle: cycles.rows.map((r) => ({ ...r, admission_rate: percent(Number(r["admitted"]), Number(r["applications"])), enrollment_rate: percent(Number(r["enrolled"]), Number(r["admitted"])), quota_fill_rate: percent(Number(r["enrolled"]), Number(r["quota"] ?? 0)) })),
  };
}

// ── Sự kiện ──
export async function eventReport(schoolId: number, p: Period) {
  const [items, totals] = await Promise.all([
    db.execute<Row & { registrations: number; attended: number; capacity: number | null }>(sql`select e.public_id as event_id, e.title, e.event_type, e.starts_at, e.capacity, (select count(*)::int from org_event_registrations r where r.event_id = e.id) as registrations,
        (select count(r.attended_at)::int from org_event_registrations r where r.event_id = e.id) as attended
      from org_events e where e.school_id = ${schoolId} and e.status = 'published' and e.deleted_at is null and ${between(sql`e.starts_at`, p)} order by e.starts_at desc limit 200`),
    db.execute<Record<"registrations" | "registrants", number>>(sql`select count(*)::int as registrations, count(distinct r.user_id)::int as registrants from org_event_registrations r join org_events e on e.id = r.event_id
      where e.school_id = ${schoolId} and ${between(sql`r.created_at`, p)}`),
  ]);
  const limited = items.rows.filter((e) => e.capacity);
  // An event nobody was marked at was not checked, so it says nothing about who came.
  const checked = items.rows.filter((e) => e.attended), came = checked.reduce((n, e) => n + e.attended, 0);
  return {
    totals: { events: items.rows.length, registrations: totals.rows[0]!["registrations"]!, registrants: totals.rows[0]!["registrants"]!, attended: checked.length ? came : null, attendance_rate: percent(came, checked.reduce((n, e) => n + e.registrations, 0)), checked_events: checked.length, fill_rate: percent(limited.reduce((n, e) => n + e.registrations, 0), limited.reduce((n, e) => n + e.capacity!, 0)) },
    items: items.rows.map((e) => ({ ...e, attended: e.attended || null, attendance_rate: e.attended ? percent(e.attended, e.registrations) : null, fill_rate: percent(e.registrations, e.capacity ?? 0) })),
  };
}

/** Every school that did something in the period, for platform admins. Built from the same totals as the school's own report. */
export async function schoolTable(p: Period, q: string | undefined, provinceId?: number) {
  const { rows } = await db.execute<{ school_id: number; name: string; province: string | null; managed: boolean } & Row>(sql`
    select s.id as school_id, s.name, s.province, exists (select 1 from school_memberships m where m.school_id = s.id and m.role = 'SCHOOL_ADMIN') as managed from schools s
    where ${provinceId ? sql`cc_province_id(s.province) = ${provinceId}` : sql`true`} and ${q ? sql`cc_unaccent(lower(s.name)) like '%' || cc_unaccent(lower(${q.replace(/[%_\\]/g, "\\$&")})) || '%'` : sql`(
      exists (select 1 from school_memberships m where m.school_id = s.id and m.role = 'SCHOOL_ADMIN')
      or exists (select 1 from students st where st.school_id = s.id) or exists (select 1 from candidate_educations e where e.school_id = s.id)
      or exists (select 1 from admission_inquiries i where i.school_id = s.id and ${between(sql`i.created_at`, p)}))`}
    order by managed desc, s.name limit 60`);
  const out = [];
  // A few at a time: each school takes four small queries and the pool is shared with the site.
  for (let i = 0; i < rows.length; i += 5) {
    out.push(...await Promise.all(rows.slice(i, i + 5).map(async (school) => {
      const [students, internships, careers, admissions] = await Promise.all([
        studentKpis(school.school_id, p), internshipTotals({ schoolId: school.school_id, period: p }), careerTotals({ schoolId: school.school_id, period: p, basis: "period" }), admissionTotals(school.school_id, p),
      ]);
      return { ...school, students, internships, careers, admissions };
    })));
  }
  return out;
}

type SchoolRow = Awaited<ReturnType<typeof schoolTable>>[number];
/** One school against the pooled figures of the others. Each figure needs enough schools that have something to divide by. */
export async function schoolBenchmark(schoolId: number, p: Period) {
  const others = (await schoolTable(p, undefined)).filter((r) => r.school_id !== schoolId);
  const [students, internships, careers, admissions] = await Promise.all([
    studentKpis(schoolId, p), internshipTotals({ schoolId, period: p }), careerTotals({ schoolId, period: p, basis: "period" }), admissionTotals(schoolId, p),
  ]);
  const own = { students, internships, careers, admissions };
  type Figures = Pick<SchoolRow, keyof typeof own>;
  const sum = (list: Figures[], pick: (f: Figures) => number) => list.reduce((n, f) => n + pick(f), 0);
  const rate = (key: string, part: (f: Figures) => number, whole: (f: Figures) => number): Compared => {
    const group = others.filter((f) => whole(f) > 0);
    return { key, own: percent(part(own), whole(own)), peer: group.length < MIN_PEERS ? null : percent(sum(group, part), sum(group, whole)), peers: group.length };
  };
  const average = (key: string, value: (f: Figures) => number | null, weight: (f: Figures) => number): Compared => {
    const group = others.filter((f) => value(f) != null && weight(f) > 0);
    return { key, own: value(own), peer: group.length < MIN_PEERS ? null : ratio(sum(group, (f) => value(f)! * weight(f)), sum(group, weight), 1), peers: group.length };
  };
  return { group: "all" as const, industry: null, min_peers: MIN_PEERS, peers: others.filter((f) => f.managed).length, items: [
    rate("activation_rate", (f) => f.students.activated_students, (f) => f.students.total_students),
    rate("placement_rate", (f) => f.internships.confirmed, (f) => f.internships.eligible),
    rate("completion_rate", (f) => f.internships.completed, (f) => f.internships.confirmed),
    rate("student_hire_rate", (f) => f.careers.sent_hired, (f) => f.careers.sent_applied),
    rate("contact_rate", (f) => f.admissions.contacted, (f) => f.admissions.inquiries),
    rate("application_rate", (f) => f.admissions.applied, (f) => f.admissions.inquiries),
    rate("enrollment_rate", (f) => f.admissions.enrolled, (f) => f.admissions.inquiries),
    average("average_days_to_place", (f) => f.internships.average_days_to_place, (f) => f.internships.confirmed),
    average("average_reply_hours", (f) => f.admissions.average_reply_hours, (f) => f.admissions.replied),
  ] };
}

/** All schools together, for the Education-to-Employment index. Built from the same rows as each school's own report. */
export async function educationFigures(p: Period) {
  const [internships, careers] = await Promise.all([
    db.execute<InternshipCounts & Row>(sql`select ${internshipCounts} from ${registrations({ period: p })} x`),
    db.execute<CareerCounts & Row>(sql`select ${careerCounts} from ${careerRows({ period: p, basis: "period" })} r`),
  ]);
  const i = internships.rows[0]!, c = careers.rows[0]!;
  return { eligible: i.eligible, confirmed: i.confirmed, completed: i.completed, evaluated: i.evaluated, recommended: i.recommended, applied: c.applied, hired: c.hired };
}
