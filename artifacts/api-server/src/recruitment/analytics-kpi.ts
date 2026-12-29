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

const APPLICATION_STEPS: [key: string, count: CountKey][] = [
  ["sent", "total_applications"], ["valid", "valid_applications"], ["interviewed", "interview_attended"], ["offered", "offers_sent"], ["hired", "hired"],
];
/** The same applications from being sent to a hire, one unit all the way down. Meant for counts on the cohort basis. */
export const applicationSteps = (c: Counts) => APPLICATION_STEPS.map(([step, key], i) => {
  const count = c[key], previous = i ? c[APPLICATION_STEPS[i - 1]![1]] : null;
  return { step, count, percent_of_first: percent(count, c.total_applications), percent_of_previous: previous == null ? null : percent(count, previous), drop_off_rate: previous == null || count > previous ? null : percent(previous - count, previous) };
});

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

// ── Độ trễ API ──────────────────────────────────────────────────────────────
/** Upper edges in milliseconds. The last one takes everything slower. */
export const LATENCY_BUCKETS = [25, 50, 100, 150, 200, 300, 400, 500, 750, 1000, 1500, 2000, 3000, 5000, 10_000, 30_000] as const;
export const latencyBucket = (ms: number): number => LATENCY_BUCKETS.find((edge) => ms <= edge) ?? LATENCY_BUCKETS[LATENCY_BUCKETS.length - 1]!;
/** The edge below which this share of the answers falls. Never better than it was: the real figure lies at or under it. */
export function percentileEdge(rows: { upper_ms: number; requests: number }[], share: number): number | null {
  const total = rows.reduce((n, r) => n + r.requests, 0);
  if (!total) return null;
  let seen = 0;
  for (const r of [...rows].sort((a, b) => a.upper_ms - b.upper_ms)) { seen += r.requests; if (seen >= total * share) return r.upper_ms; }
  return null;
}

// ── Chỉ số tổng hợp ─────────────────────────────────────────────────────────
export const COMPETITION_RULES = { min_openings: 5, min_candidates: 20 } as const;
/** 0–100, higher is harder to hire; 50 when there is one reachable candidate for every opening. */
export const competitionIndex = (openings: number, candidates: number): number | null =>
  (openings >= COMPETITION_RULES.min_openings && candidates >= COMPETITION_RULES.min_candidates ? round((100 * openings) / (openings + candidates), 1) : null);

export const INDEX_MIN_SUBJECTS = 20;
export type IndexPart = { key: string; weight: number; value: number | null; /** How many postings, people or answers the value stands on. */ subjects: number };
/** Weighted mean of parts on 0–100. A part with too few subjects is missing; with one missing the others share its weight, with two there is no score. */
export function weightedIndex(parts: IndexPart[]) {
  const checked = parts.map((p) => ({ ...p, value: p.value == null || p.subjects < INDEX_MIN_SUBJECTS ? null : round(Math.max(0, Math.min(100, p.value)), 1) }));
  const present = checked.filter((p) => p.value != null), missing = checked.length - present.length;
  const weights = present.reduce((n, p) => n + p.weight, 0);
  return {
    score: missing > 1 || !weights ? null : round(present.reduce((n, p) => n + p.value! * p.weight, 0) / weights, 1), reweighted: missing === 1,
    parts: checked.map((p) => ({ ...p, used_weight: missing > 1 || p.value == null ? 0 : round((p.weight / weights) * 100, 1) })),
  };
}
