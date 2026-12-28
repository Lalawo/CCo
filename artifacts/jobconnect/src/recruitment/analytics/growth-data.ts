/** Types, labels and the one write of the reports on growth, branding, targets and operations (specs/10-thong-ke-tuyen-dung.md, phần F). */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toQuery } from "../api";
import { call, num, pct, type Source, type Span } from "./data";

export type Rate = { value: number | null; part: number; whole: number; small_sample: boolean };
export type Recorded = { since: string; complete: boolean };
export type UserType = "candidate" | "student" | "employer" | "school";
type Split = { total: number; by_type: Record<UserType, number> };
export type UserActivity = {
  recorded: Recorded; as_of: string; accounts: Split; new_users: Split & { previous: number };
  active: { daily: Split; weekly: Split; monthly: Split; monthly_complete: boolean; stickiness: number | null; series: { bucket: string; active_users: number }[] };
  profiles: { total: number; complete: Rate; actively_looking: Rate };
};
type Returned = { users: number; d7: Rate; d30: Rate; d90: Rate };
export type Retention = { since: string; monthly: { month: string; users: number; back: { users: number; rate: number | null; running: boolean }[] }[]; total: Returned; cohorts: (Returned & { month: string })[] };
type Connected = Record<"total" | "hired" | "interns", number>;
export type Connections = Connected & { previous: Connected; by_month: (Connected & { month: string })[] };
export type Grade = "high" | "normal" | "low" | "unrated";
export type GradedJob = { job_id: string; title: string; company_id: number | null; owner_name: string | null; applications: number; grade: Grade; /** Only platform admins see what the posting was compared with. */ middle?: number; compared_with?: "region" | "country" };
export type Service = {
  response: Rate & { days: number }; reply: Rate & { days: number }; result: Rate & { days: number }; applications_per_applicant: number | null; applicants: number; unknown_source: Rate;
  job_ages: { key: string; jobs: number }[]; job_grades: { rules: { min_jobs: number; min_owners: number; min_days_shown: number }; counts: { grade: Grade; jobs: number }[]; low: GradedJob[]; high: GradedJob[] };
};
export type PageViews = { recorded: Recorded; views: number; previous_views: number | null; viewers: number | null; by_source: { source: string; views: number }[]; unit: "day" | "month"; points: { bucket: string; page_views: number }[] };
export type Peers = { industry: string | null; min_peers: number; peers: number | null; items: { key: "page_views" | "followers" | "followers_gained" | "average_rating" | "recommend_rate"; own: number | null; middle: number | null }[] };
export type Branding = {
  page: PageViews; followers: Record<"now" | "at_end" | "followed" | "unfollowed" | "gained", number>;
  reviews: { total: number; in_period: number; waiting: number; min_reviews: number; average: number | null; recommend: Rate }; by_month: { month: string; reviews: number; average_rating: number | null }[];
  apply: { within_days: number; running: boolean; conversion: Rate | null }; compared?: Peers;
  companies?: { company_id: number; name: string; province: string | null; views: number; followers: number; gained: number; reviews: number; average: number | null }[];
};
export type Customers = { previous_period: Span; retention: Rate; first_posting: { median_days: number | null; companies: number } };
type Answers = { requests: number; errors: number; error_rate: number | null; p95_ms: number | null; p50_ms: number | null };
export type Health = { recorded: Recorded; slot_minutes: number; uptime: number | null; checks: number; failed: number; down_minutes: number; average_latency_ms: number | null; by_day: { day: string; uptime: number | null; down_minutes: number }[]; api: Answers & { by_day: (Answers & { day: string })[] }; crawler: { success: Rate; stopped: number; imported: number } };
export type Definition = { code: string; name: string; formula: string; unit: "count" | "percent" | "days" | "score" | "money" | "ms"; version: number; better: "higher" | "lower" | null; can_target: boolean };
export type TargetState = "not_started" | "no_data" | "reached" | "on_track" | "behind" | "missed";
export type Target = { code: string; name: string; unit: Definition["unit"]; better: "higher" | "lower"; period_start: string; period_end: string; target: number; actual: number | null; achievement: number | null; state: TargetState; elapsed_rate: number };

export const USER_TYPE: Record<UserType, string> = { candidate: "Người tìm việc", student: "Sinh viên", employer: "Doanh nghiệp", school: "Trường" };
export const JOB_AGE: Record<string, string> = { "0_7": "Đến 7 ngày", "8_14": "8 đến 14 ngày", "15_30": "15 đến 30 ngày", "31_45": "31 đến 45 ngày", "46_plus": "Trên 45 ngày" };
export const GRADE: Record<Grade, string> = { high: "Cao", normal: "Bình thường", low: "Thấp", unrated: "Chưa đủ để so sánh" };
export const inUnit = (n: number | null, unit: Definition["unit"]) => (n == null ? "–" : unit === "percent" ? pct(n) : unit === "days" ? `${num(n)} ngày` : num(n));
/** What a rate was computed from, and a word of caution when that is little. */
export const basisOf = (r: Rate, unit: string) => (r.whole ? `${num(r.part)}/${num(r.whole)} ${unit}${r.small_sample ? ", mẫu còn nhỏ" : ""}` : undefined);

export function useTargetAction(source: Source) {
  const client = useQueryClient();
  return useMutation({
    mutationFn: (body: { kpi_code: string; period_start: string; period_end: string; target: number | null }) => call(`${source.root}/targets${toQuery({ company_id: source.companyId, school_id: source.schoolId })}`, { method: "PUT", body }),
    onSuccess: () => client.invalidateQueries({ queryKey: ["analytics"] }),
  });
}
