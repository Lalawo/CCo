/** Types, labels and requests of the recruitment reports. Field names are the KPI codes of specs/10-thong-ke-tuyen-dung.md. */
import { useAuth } from "@clerk/react";
import { keepPreviousData, useIsFetching, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ApiError, toQuery } from "../api";

export type Counts = Record<
  "impressions" | "unique_viewers" | "total_views" | "clicks" | "saved_count" | "shared_count" | "apply_clicks" | "total_applications" | "unique_applicants"
  | "valid_applications" | "rejected_applications" | "viewed_applications" | "contacted_candidates" | "shortlisted" | "interview_invited" | "interview_confirmed"
  | "interview_attended" | "interview_passed" | "interview_failed" | "offers_sent" | "offers_accepted" | "offers_declined" | "hired" | "started"
  | "probation_passed" | "probation_failed" | "withdrawn", number>;
export type RateKey = "view_to_apply_rate" | "impression_ctr" | "apply_completion_rate" | "valid_cv_rate" | "shortlist_rate" | "valid_to_shortlist_rate" | "shortlist_to_interview_rate" | "offer_to_hire_rate" | "hired_to_started_rate" | "interview_rate" | "interview_pass_rate"
  | "offer_rate" | "offer_acceptance_rate" | "hire_rate" | "joining_rate" | "probation_success_rate";
export type Rates = Record<RateKey, number | null>;
export type Span = { from: string; to: string };
export type Head = { period: Span; basis: "period" | "cohort"; tracking: { since: string | null; complete: boolean } };
export type Current = Record<"total_jobs" | "active_jobs" | "pending_jobs" | "expired_jobs" | "closed_jobs" | "paused_jobs" | "rejected_jobs" | "draft_jobs", number> & { applications_by_status: Record<string, number> };
export type SeriesPoint = { bucket: string } & Pick<Counts, "impressions" | "total_views" | "unique_viewers" | "total_applications" | "interview_attended" | "hired">;
export type Overview = Head & { previous_period: Span; overview: Counts; previous: Counts; conversion: Rates; current: Current; series: { unit: "day" | "month"; points: SeriesPoint[] } };
/** Shares are against the first step: readers of the postings, or whoever enters a school's funnel. */
export type FunnelStep = { step: string; count: number; percent_of_viewers?: number | null; percent_of_first?: number | null; percent_of_previous: number | null; drop_off_rate: number | null };
export type Withdrawal = { stage: string; reached: number; withdrawn: number; candidate_drop_off_rate: number | null };
export type Funnel = Head & { steps: FunnelStep[]; withdrawals: Withdrawal[] };
export type Conversion = Head & { previous_period: Span; conversion: Rates; previous: Rates; by_month: { month: string; metrics: Counts; conversion: Rates }[] };
export type Growth = { unit: "day" | "month"; points: { bucket: string; new_companies: number; new_candidates: number | null; new_jobs: number }[] };
export type BreakdownRow = { key: string | null; name: string | null; metrics: Counts; conversion: Rates };
export type Benchmark = { group: "industry" | "all"; industry: string | null; peers: number; min_peers: number; items: { key: string; own: number | null; peer: number | null; peers: number }[] };
export type SourceRow = { source: string; metrics: Counts; conversion: Rates };
export type JobRow = {
  job_id: string; title: string; slug: string; kind: string; status: string; headcount: number | null; published_at: string | null; expires_at: string | null; company_id: number | null;
  owner_name: string | null; department: string | null; featured: boolean; metrics: Counts; conversion: Rates; fulfillment_rate: number | null;
};
export type Efficiency = Record<"average_time_to_hire" | "average_time_to_fill" | "total_cost" | "cost_per_application" | "cost_per_valid_application" | "cost_per_interview" | "cost_per_hire"
  | "applications_per_job" | "hired_per_job" | "job_fulfillment_rate" | "advertising_cost" | "cost_per_click", number | null> & { jobs_filled: number; jobs_in_period: number };
export type AgeCounts = Record<"0_3" | "4_7" | "8_14" | "15_plus", number>;
type DemandGroup = { name: string | null; jobs: number; needed: number; hired: number; /** Openings that have somebody: extra hires at one posting do not fill another. */ filled: number; fulfillment_rate: number | null };
export type AttentionJob = { job_id: string; title: string; company_id: number | null; owner_name: string | null; days_left: number | null; needed: number | null; hired: number; unread_late: number; reasons: ("unread" | "expiring" | "no_applications")[] };
/** Everything the dashboards by role draw, for one company, one school's postings or the platform. */
export type Dashboard = Head & {
  previous_period: Span; metrics: Counts; previous: Counts; conversion: Rates; previous_conversion: Rates; efficiency: Efficiency; previous_efficiency: Efficiency; steps: FunnelStep[]; by_source: SourceRow[];
  /** The applications sent in the period, followed to today; only of postings somebody looks after. The one fair base for shares. */
  cohort: { conversion: Rates; steps: FunnelStep[]; by_source: { source: string; applications: number; hired: number; hire_rate: number | null }[] };
  /** Offers sent in the period and how many of those were taken up. */
  offers: Offers; previous_offers: Offers;
  by_month: { month: string; applications: number; valid_applications: number; interview_attended: number; offers_sent: number; offers_taken: number; hired: number; offer_acceptance_rate: number | null; average_time_to_hire: number | null }[];
  demand: { by_department: DemandGroup[]; by_level: DemandGroup[]; by_job: { job_id: string; title: string; department: string | null; level: string | null; needed: number; hired: number }[] };
  step_times: { step: string; median_days: number | null; applications: number }[];
  workload: {
    now: Record<"unread" | "unread_late" | "interviews_next_7_days" | "offers_waiting" | "late_after_days", number>; backlog: ({ stage: "new" | "screening" | "interview" | "offer" } & AgeCounts)[];
    jobs: { total: number; items: AttentionJob[] };
  };
};
type Offers = { sent: number; accepted: number; rate: number | null };
export type Unclaimed = { companies: number; applications: number; waiting: number; items: { company_id: number; name: string; province: string | null; applications: number; waiting: number; active_jobs: number; viewers: number }[] };
export type AccountState = "hiring" | "steady" | "falling" | "no_applications" | "no_jobs";
export type Accounts = { total: number; by_state: { state: AccountState; companies: number }[]; items: { company_id: number; name: string; province: string | null; state: AccountState; active_jobs: number; expiring_jobs: number; applications: number; previous_applications: number; hired: number }[] };
export type Operations = {
  late_after_days: number; pending_jobs: AgeCounts; review: { median_hours: number | null; decided: number; rejected: number; rejection_rate: number | null };
  slow_companies: { company_id: number; name: string; unread: number; unread_late: number; oldest_days: number }[];
};
// ── Theo chiều ──
export type Dimension = "job_industry" | "function_group" | "function" | "level" | "job_province" | "region" | "company";
export type Signal = "low_apply" | "low_hire" | "slow_hiring" | "shortage" | "demand_ahead";
export type Figure = Record<"companies" | "jobs" | "new_jobs" | "active_jobs" | "openings" | "new_openings" | "active_openings" | "positions" | "salary_jobs", number>
  & Record<"salary_min" | "salary_max" | "salary_median" | "salary_average" | "applications_per_job" | "hired_per_job" | "applicants_per_opening" | "average_time_to_hire" | "average_time_to_fill", number | null>
  & { metrics: Counts; conversion: Rates; growth: Record<"jobs" | "openings" | "applicants", number | null>; previous: Record<"new_jobs" | "new_openings" | "unique_applicants" | "hired", number>; signals: Signal[] };
export type Group = Figure & { key: string | null; name: string | null; parent: string | null };
export type TrendPoint = Record<"new_jobs" | "new_openings" | "applications" | "hired", number>;
export type DimensionData = Head & {
  previous_period: Span; by: Dimension; total: Figure; groups: number; items: Group[]; trend: { keys: string[]; months: { month: string; groups: Record<string, TrendPoint> }[] };
  coverage: Record<"jobs" | "industry" | "industry_inferred" | "function" | "province" | "level" | "openings" | "salary", number>;
  rules: Record<"min_viewers" | "apply_rate_below" | "min_applications" | "hire_rate_below" | "min_hires" | "slower_than_average" | "min_openings" | "applicants_per_opening_below" | "growth_gap", number>;
};
export type CrossCell = { row: string; column: string } & Record<"companies" | "jobs" | "openings" | "unique_viewers" | "total_applications" | "interview_attended" | "hired", number> & Record<"salary_median" | "average_time_to_hire" | "view_to_apply_rate", number | null>;
export type Cross = Head & { row: Dimension; column: Dimension; total: Omit<Figure, "signals">; rows: { key: string; name: string | null }[]; columns: { key: string; name: string | null }[]; truncated: boolean; cells: CrossCell[] };
export type Performance = Head & {
  low_apply: { unique_viewers: number; unique_applicants: number; rate: number } | null; times: { step: "to_apply" | "to_screen" | "to_interview" | "to_offer" | "to_hire"; median_days: number | null; applications: number }[];
  now: Record<"offers_pending" | "waiting_to_start" | "in_probation", number>; no_show: { missed: number; planned: number; rate: number | null };
};
export type IdleState = "hiring" | "under_30" | "30_59" | "60_89" | "90_plus" | "never";
export type ActivityCompany = { company_id: number; name: string; province: string | null; created_at: string; last_active_on: string | null; state: IdleState; idle_days: number | null; new_openings: number; previous_openings: number; change: number };
export type CompanyActivity = { period: Span; previous_period: Span; total: number; by_state: { state: IdleState; companies: number }[]; idle: ActivityCompany[]; rising: ActivityCompany[]; falling: ActivityCompany[] };
/** The catalogue behind the filters; comes from the database. */
export type DimensionChoices = { industries: { id: number; name: string }[]; functions: { id: number; name: string; parent_id: number | null }[]; provinces: { id: number; name: string; region: string }[] };
export type LogItem = { event_id: string; event_name: string; created_at: string; source: string; device: string; inferred: boolean; job_id: string; job_title: string; application_id: string | null; candidate_name: string | null; signed_in: boolean };
export type Cost = { id: number; category: string; amount: number; spent_on: string; note: string | null; job_id: string | null; job_title: string | null };
export type CompanyRow = { company_id: number; name: string; status: string; province: string | null; registered: boolean; active_jobs: number; metrics: Counts; conversion: Rates };
export type CompanyKpis = Record<"total_companies" | "registered_companies" | "new_companies" | "active_companies" | "inactive_companies" | "verified_companies" | "unverified_companies", number>
  & Record<"paid_companies" | "free_companies" | "renewed_companies" | "churned_companies", number | null>;
export type JobKpis = {
  current: Record<"total_jobs" | "published_jobs" | "managed_jobs" | "pending_jobs" | "featured_jobs", number> & { average_jobs_per_company: number | null };
  period: Record<"new_jobs" | "approved_jobs" | "rejected_jobs" | "expired_jobs" | "closed_jobs", number> & { reported_jobs: number | null };
};
export type AdminOverview = Overview & { companies: CompanyKpis; jobs: JobKpis; candidates: Record<"total_candidates" | "new_candidates" | "active_candidates", number> };

export const RATE_INFO: Record<RateKey, [label: string, formula: string]> = {
  view_to_apply_rate: ["Xem tin → ứng tuyển", "người ứng tuyển ÷ người xem"],
  impression_ctr: ["Hiển thị → click", "lượt click ÷ lượt hiển thị"],
  apply_completion_rate: ["Hoàn tất ứng tuyển", "hồ sơ gửi thành công ÷ lượt bấm ứng tuyển"],
  valid_cv_rate: ["CV đạt yêu cầu", "CV đạt ÷ hồ sơ ứng tuyển"],
  shortlist_rate: ["Qua vòng lọc", "qua lọc ÷ hồ sơ ứng tuyển"],
  valid_to_shortlist_rate: ["CV đạt → qua vòng lọc", "qua lọc ÷ CV đạt"],
  shortlist_to_interview_rate: ["Qua vòng lọc → phỏng vấn", "đã phỏng vấn ÷ qua lọc"],
  interview_rate: ["Tham gia phỏng vấn", "đã phỏng vấn ÷ hồ sơ ứng tuyển"],
  interview_pass_rate: ["Đạt phỏng vấn", "đạt ÷ đã phỏng vấn"],
  offer_rate: ["Gửi offer", "offer đã gửi ÷ đã phỏng vấn"],
  offer_acceptance_rate: ["Chấp nhận offer", "offer được nhận ÷ offer đã gửi"],
  offer_to_hire_rate: ["Offer → được tuyển", "được tuyển ÷ offer đã gửi"],
  hire_rate: ["Tuyển thành công", "được tuyển ÷ hồ sơ ứng tuyển"],
  joining_rate: ["Đi làm thực tế", "đã đi làm ÷ offer được nhận"],
  hired_to_started_rate: ["Được tuyển → đi làm", "đã đi làm ÷ được tuyển"],
  probation_success_rate: ["Hoàn thành thử việc", "đạt thử việc ÷ đã kết thúc thử việc"],
};
export const STEP_LABEL: Record<string, string> = {
  viewers: "Người xem tin", applicants: "Người ứng tuyển", valid: "CV đạt yêu cầu", shortlisted: "Qua vòng lọc", interview_invited: "Được mời phỏng vấn",
  interview_attended: "Đã phỏng vấn", offers_sent: "Nhận offer", offers_accepted: "Chấp nhận offer", hired: "Được tuyển", started: "Đã đi làm",
};
export const APPLICATION_STEP: Record<string, string> = { sent: "Đã nộp hồ sơ", valid: "CV đạt yêu cầu", interviewed: "Đã phỏng vấn", offered: "Nhận offer", hired: "Được tuyển" };
export const SOURCE_LABEL: Record<string, string> = {
  website: "Website C-Co", facebook: "Facebook", google: "Google", zalo: "Zalo", tiktok: "TikTok", linkedin: "LinkedIn", email: "Email", other: "Nguồn khác", unknown: "Chưa xác định",
};
export const EVENT_NAME: Record<string, string> = {
  job_impression: "Tin được hiển thị", job_view: "Xem tin", job_click: "Click vào tin", job_save: "Lưu tin", job_share: "Chia sẻ tin", apply_click: "Bấm ứng tuyển",
  application_submitted: "Nộp hồ sơ", application_viewed: "Nhà tuyển dụng xem hồ sơ", candidate_contacted: "Đã liên hệ ứng viên", application_validated: "CV đạt yêu cầu",
  application_rejected: "Từ chối hồ sơ", application_shortlisted: "Qua vòng lọc", interview_invited: "Mời phỏng vấn", interview_confirmed: "Xác nhận phỏng vấn",
  interview_attended: "Tham gia phỏng vấn", interview_passed: "Đạt phỏng vấn", interview_failed: "Trượt phỏng vấn", offer_sent: "Gửi offer", offer_accepted: "Chấp nhận offer",
  offer_declined: "Từ chối offer", candidate_hired: "Được tuyển", candidate_started: "Đã đi làm", probation_passed: "Đạt thử việc", probation_failed: "Không đạt thử việc", application_withdrawn: "Ứng viên rút hồ sơ",
};
export const KIND_LABEL: Record<string, string> = { job: "Việc làm", internship: "Thực tập" };
export const COST_LABEL: Record<string, string> = { posting: "Phí đăng tin", advertising: "Quảng cáo", agency: "Dịch vụ tuyển dụng", event: "Sự kiện, ngày hội", referral: "Thưởng giới thiệu", other: "Khác" };

export const num = (n: number | null | undefined) => (n == null ? "–" : n.toLocaleString("vi-VN"));
export const pct = (n: number | null | undefined) => (n == null ? "–" : `${n.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}%`);
export const vnd = (n: number | null | undefined) => (n == null ? "–" : `${n.toLocaleString("vi-VN")} đ`);
export const day = (iso: string) => iso.split("-").reverse().join("/");

// ── Kỳ thống kê, theo lịch Việt Nam ──
const shift = (iso: string, days: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
export const today = () => new Date(Date.now() + 7 * 3_600_000).toISOString().slice(0, 10);
const monthStart = (iso: string, offset = 0) => new Date(Date.UTC(Number(iso.slice(0, 4)), Number(iso.slice(5, 7)) - 1 + offset, 1)).toISOString().slice(0, 10);
export const PRESETS: [key: string, label: string][] = [["month", "Tháng này"], ["last_month", "Tháng trước"], ["30d", "30 ngày qua"], ["quarter", "Quý này"], ["last_quarter", "Quý trước"], ["year", "Năm nay"], ["custom", "Tùy chọn ngày"]];
export function presetSpan(key: string, now = today()): Span {
  const quarter = monthStart(now, -((Number(now.slice(5, 7)) - 1) % 3));
  switch (key) {
    case "last_month": return { from: monthStart(now, -1), to: shift(monthStart(now), -1) };
    case "30d": return { from: shift(now, -29), to: now };
    case "quarter": return { from: quarter, to: now };
    case "last_quarter": return { from: monthStart(quarter, -3), to: shift(quarter, -1) };
    case "year": return { from: `${now.slice(0, 4)}-01-01`, to: now };
    default: return { from: monthStart(now), to: now };
  }
}

// ── Requests ──
/** `root` is /company/analytics, /admin/analytics or /admin/analytics/company/:id; the server checks the right to each. */
export type Source = { root: string; companyId?: number; schoolId?: number; jobId?: string };
export type Filters = Span & { job_id?: string; department_id?: string; source?: string; kind?: string; basis?: string; /** "1": only postings somebody on C-Co looks after. Platform reports only. */ managed?: string };
/** What the postings are about. */
export type DimensionFilters = { job_industry_id?: string; function_id?: string; level?: string; job_province_id?: string; region?: string; company?: string };
/** Platform filters on who posts: companies or schools, their industry and home province. */
export type GroupFilters = { owner?: string; industry_id?: string; province_id?: string };
const base = `${import.meta.env.BASE_URL.replace(/\/$/, "")}/api`;
async function request(path: string, init?: { method: string; body?: unknown }, headers?: Record<string, string>): Promise<Response> {
  const response = await fetch(`${base}${path}`, {
    method: init?.method ?? "GET", credentials: "same-origin", headers: init?.body === undefined ? headers : { "Content-Type": "application/json" }, body: init?.body === undefined ? undefined : JSON.stringify(init.body),
  });
  if (!response.ok) throw new ApiError(response.status, (await response.json().catch(() => ({}))).error || `Yêu cầu thất bại (${response.status})`);
  return response;
}
export async function call<T>(path: string, init?: { method: string; body?: unknown }): Promise<T> {
  const response = await request(path, init);
  return (response.status === 204 ? undefined : await response.json()) as T;
}
/** When the server computed each platform report, by path. Reports of one company or school are always computed when asked for. */
const computedAt = new Map<string, string>();
/** Paths whose next request must not be answered with an earlier result. */
const wantNew = new Set<string>();
export function useReport<T>(source: Source, name: string, filters: Partial<Filters> & Record<string, string | number | undefined>, enabled = true) {
  const { userId } = useAuth(), client = useQueryClient();
  const path = `${source.root}/${name}${toQuery({ ...filters, ...(source.jobId ? { job_id: source.jobId } : {}), company_id: source.companyId, school_id: source.schoolId })}`;
  const queryKey = ["analytics", path, userId ?? null];
  const load = async (): Promise<T> => {
    const again = wantNew.delete(path), response = await request(path, undefined, again ? { "X-Report-Refresh": "1" } : undefined);
    const at = response.headers.get("X-Report-Time");
    if (at) computedAt.set(path, at);
    const data = await response.json() as T;
    if (response.headers.get("X-Report-Stale") && !again) {
      // After this request has ended, or the new one would be taken for the same.
      // Earlier figures now, new ones as soon as they are ready. If that fails, the earlier ones stay, with their time beside them.
      window.setTimeout(() => { wantNew.add(path); void client.fetchQuery({ queryKey, queryFn: () => load().catch(() => client.getQueryData<T>(queryKey) as T), staleTime: 0 }); }, 0);
    }
    return data;
  };
  // The figures of the previous filter stay on screen, dimmed, while the new ones load. Going back to a section shows it at once.
  return useQuery({ queryKey, queryFn: load, placeholderData: keepPreviousData, retry: false, enabled, staleTime: source.root === "/admin/analytics" ? 5 * 60_000 : 60_000, gcTime: 30 * 60_000 });
}
/** The oldest figures on screen, and a way to have all of them computed again. */
export function useReportTime() {
  const client = useQueryClient(), loading = useIsFetching({ queryKey: ["analytics"] }) > 0;
  const paths = client.getQueryCache().findAll({ queryKey: ["analytics"], type: "active" }).map((q) => String(q.queryKey[1]));
  const at = paths.map((p) => computedAt.get(p)).filter((x): x is string => !!x).sort()[0] ?? null;
  return { at, loading, refresh: () => { for (const p of paths) wantNew.add(p); void client.refetchQueries({ queryKey: ["analytics"], type: "active" }); } };
}
export function useCostActions(source: Source) {
  const client = useQueryClient();
  const query = toQuery({ company_id: source.companyId });
  const onSuccess = () => client.invalidateQueries({ queryKey: ["analytics"] });
  return {
    add: useMutation({ mutationFn: (body: { job_id: string | null; category: string; amount: number; spent_on: string; note: string | null }) => call(`${source.root}/costs${query}`, { method: "POST", body }), onSuccess }),
    remove: useMutation({ mutationFn: (id: number) => call(`${source.root}/costs/${id}${query}`, { method: "DELETE" }), onSuccess }),
  };
}

function save(name: string, content: BlobPart, type: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
export type Sheet = { name: string; columns: string[]; rows: (string | number | null)[][] };
/** One table as CSV. The byte order mark makes Excel read Vietnamese; text that looks like a formula is kept as text. */
export function exportCsv(name: string, sheet: Sheet) {
  const cell = (v: string | number | null) => (v == null ? "" : typeof v === "number" ? String(v) : `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replace(/"/g, '""')}"`);
  save(`${name}.csv`, `\ufeff${[sheet.columns, ...sheet.rows].map((row) => row.map(cell).join(",")).join("\r\n")}`, "text/csv;charset=utf-8");
}
/** Excel workbook of what the report shows; one sheet per table. A missing figure is an empty cell. */
export async function exportWorkbook(name: string, sheets: Sheet[]) {
  const { default: ExcelJS } = await import("exceljs");
  const book = new ExcelJS.Workbook();
  for (const sheet of sheets) {
    const page = book.addWorksheet(sheet.name, { views: [{ state: "frozen", ySplit: 1 }] });
    page.addRow(sheet.columns).font = { bold: true };
    // Text from postings could start with "=", so it is written as text, never as a formula.
    sheet.rows.forEach((row) => page.addRow(row));
    page.columns.forEach((column, i) => { column.width = i === 0 ? 42 : 18; });
  }
  save(`${name}.xlsx`, await book.xlsx.writeBuffer(), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
}
const JOB_COLUMNS: [string, (j: JobRow) => string | number | null][] = [
  ["Tin tuyển dụng", (j) => j.title], ["Đơn vị", (j) => j.owner_name], ["Phòng ban", (j) => j.department], ["Số lượng tuyển", (j) => j.headcount],
  ["Lượt hiển thị", (j) => j.metrics.impressions], ["Người xem", (j) => j.metrics.unique_viewers], ["Lượt xem", (j) => j.metrics.total_views], ["Click", (j) => j.metrics.clicks],
  ["Lưu tin", (j) => j.metrics.saved_count], ["Chia sẻ", (j) => j.metrics.shared_count], ["Bấm ứng tuyển", (j) => j.metrics.apply_clicks],
  ["Hồ sơ", (j) => j.metrics.total_applications], ["CV đạt", (j) => j.metrics.valid_applications], ["CV loại", (j) => j.metrics.rejected_applications], ["Qua lọc", (j) => j.metrics.shortlisted],
  ["Mời phỏng vấn", (j) => j.metrics.interview_invited], ["Đã phỏng vấn", (j) => j.metrics.interview_attended], ["Đạt phỏng vấn", (j) => j.metrics.interview_passed],
  ["Offer đã gửi", (j) => j.metrics.offers_sent], ["Nhận offer", (j) => j.metrics.offers_accepted], ["Được tuyển", (j) => j.metrics.hired], ["Đã đi làm", (j) => j.metrics.started],
  ["Xem → ứng tuyển (%)", (j) => j.conversion.view_to_apply_rate], ["Tuyển thành công (%)", (j) => j.conversion.hire_rate], ["Đáp ứng nhu cầu (%)", (j) => j.fulfillment_rate],
];
export const jobSheet = (jobs: JobRow[]) => ({ name: "Theo tin", columns: JOB_COLUMNS.map(([label]) => label), rows: jobs.map((j) => JOB_COLUMNS.map(([, value]) => value(j))) });
