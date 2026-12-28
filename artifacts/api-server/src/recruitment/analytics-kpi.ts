/**
 * KPI formulas, kept apart from the queries so every screen, export and test uses the same definition.
 * Codes and formulas follow specs/10-thong-ke-tuyen-dung.md. A rate without a denominator is null, never 0.
 */
export const COUNT_KEYS = [
  "impressions", "unique_viewers", "total_views", "clicks", "saved_count", "shared_count", "apply_clicks",
  "total_applications", "unique_applicants", "valid_applications", "rejected_applications", "viewed_applications", "contacted_candidates", "shortlisted",
  "interview_invited", "interview_confirmed", "interview_attended", "interview_passed", "interview_failed",
  "offers_sent", "offers_accepted", "offers_declined", "hired", "started", "probation_passed", "probation_failed", "withdrawn",
] as const;
export type CountKey = (typeof COUNT_KEYS)[number];
export type Counts = Record<CountKey, number>;
export const emptyCounts = (): Counts => Object.fromEntries(COUNT_KEYS.map((k) => [k, 0])) as Counts;

const round = (n: number, digits = 2) => Math.round((n + Number.EPSILON) * 10 ** digits) / 10 ** digits;
export const percent = (part: number, whole: number): number | null => (whole > 0 ? round((part / whole) * 100) : null);
export const ratio = (part: number | null, whole: number, digits = 2): number | null => (part != null && whole > 0 ? round(part / whole, digits) : null);

export function conversionRates(c: Counts) {
  return {
    view_to_apply_rate: percent(c.unique_applicants, c.unique_viewers),
    impression_ctr: percent(c.clicks, c.impressions),
    apply_completion_rate: percent(c.total_applications, c.apply_clicks),
    valid_cv_rate: percent(c.valid_applications, c.total_applications),
    shortlist_rate: percent(c.shortlisted, c.total_applications),
    valid_to_shortlist_rate: percent(c.shortlisted, c.valid_applications),
    shortlist_to_interview_rate: percent(c.interview_attended, c.shortlisted),
    interview_rate: percent(c.interview_attended, c.total_applications),
    interview_pass_rate: percent(c.interview_passed, c.interview_attended),
    offer_rate: percent(c.offers_sent, c.interview_attended),
    offer_acceptance_rate: percent(c.offers_accepted, c.offers_sent),
    offer_to_hire_rate: percent(c.hired, c.offers_sent),
    hire_rate: percent(c.hired, c.total_applications),
    joining_rate: percent(c.started, c.offers_accepted),
    hired_to_started_rate: percent(c.started, c.hired),
    probation_success_rate: percent(c.probation_passed, c.probation_passed + c.probation_failed),
  };
}
export type Rates = ReturnType<typeof conversionRates>;

const FUNNEL: [key: string, count: CountKey][] = [
  ["viewers", "unique_viewers"], ["applicants", "unique_applicants"], ["valid", "valid_applications"], ["shortlisted", "shortlisted"],
  ["interview_invited", "interview_invited"], ["interview_attended", "interview_attended"], ["offers_sent", "offers_sent"],
  ["offers_accepted", "offers_accepted"], ["hired", "hired"], ["started", "started"],
];
/** Change against an earlier figure. Growth from nothing has no percentage. */
export const growthRate = (now: number, before: number): number | null => (before > 0 ? round(((now - before) / before) * 100, 1) : null);

/** `drop_off_rate` is what was lost since the previous step; null when a later step is larger, e.g. an offer without an interview. */
export function funnelSteps(c: Counts) {
  return FUNNEL.map(([step, key], i) => {
    const count = c[key];
    const previous = i ? c[FUNNEL[i - 1]![1]] : null;
    return {
      step, count,
      percent_of_viewers: percent(count, c.unique_viewers),
      percent_of_previous: previous == null ? null : percent(count, previous),
      drop_off_rate: previous == null || count > previous ? null : percent(previous - count, previous),
    };
  });
}

// ── Kỳ thống kê ─────────────────────────────────────────────────────────────
const DAY = 86_400_000;
export type Period = { from: string; to: string; start: Date; end: Date };
const iso = (d: Date) => d.toISOString().slice(0, 10);
const utc = (day: string) => new Date(`${day}T00:00:00Z`);
/** Both days inclusive, on the Vietnamese calendar (UTC+7, no daylight saving). */
export function periodOf(from: string, to: string): Period {
  return { from, to, start: new Date(`${from}T00:00:00+07:00`), end: new Date(new Date(`${to}T00:00:00+07:00`).getTime() + DAY) };
}
export const vietnamToday = (now = new Date()) => iso(new Date(now.getTime() + 7 * 3_600_000));
export const daysIn = (p: Period) => Math.round((p.end.getTime() - p.start.getTime()) / DAY);

const monthShift = (day: string, months: number) => { const d = utc(day); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + months, 1)); };
/** The period just before: whole months compare with as many whole months, anything else with as many days. */
export function previousPeriod(p: Period): Period {
  const first = utc(p.from), last = utc(p.to);
  const wholeMonths = first.getUTCDate() === 1 && new Date(last.getTime() + DAY).getUTCDate() === 1;
  if (wholeMonths) {
    const months = (last.getUTCFullYear() - first.getUTCFullYear()) * 12 + last.getUTCMonth() - first.getUTCMonth() + 1;
    return periodOf(iso(monthShift(p.from, -months)), iso(new Date(first.getTime() - DAY)));
  }
  return periodOf(iso(new Date(first.getTime() - daysIn(p) * DAY)), iso(new Date(first.getTime() - DAY)));
}
/** The month `to` falls in and the ones before it, up to `to`. */
export const lastMonths = (to: string, months: number): Period => periodOf(iso(monthShift(to, 1 - months)), to);

/** Every bucket of a period, so a chart shows quiet days as zero instead of skipping them. */
export function bucketsOf(p: Period, unit: "day" | "month"): string[] {
  const out: string[] = [];
  if (unit === "day") for (let t = utc(p.from).getTime(); t <= utc(p.to).getTime(); t += DAY) out.push(iso(new Date(t)));
  else for (let i = 0, d = monthShift(p.from, 0); d <= utc(p.to); d = monthShift(p.from, ++i)) out.push(iso(d).slice(0, 7));
  return out;
}

// ── Mục tiêu ────────────────────────────────────────────────────────────────
export type TargetState = "not_started" | "no_data" | "reached" | "on_track" | "behind" | "missed";
/**
 * A count grows through the period, so half way through it is on track at half the target. A rate or a duration is
 * compared as it stands. After the last day only "reached" and "missed" are left.
 */
export function targetState(t: { unit: string; better: "higher" | "lower"; actual: number | null; target: number; elapsed: number }): TargetState {
  if (t.elapsed <= 0) return "not_started";
  const over = t.elapsed >= 1;
  if (t.actual == null) return over ? "missed" : "no_data";
  const met = t.better === "higher" ? t.actual >= t.target : t.actual <= t.target;
  if (over) return met ? "reached" : "missed";
  if (t.unit === "count") return met ? "reached" : t.actual >= t.target * t.elapsed ? "on_track" : "behind";
  return met ? "on_track" : "behind";
}
