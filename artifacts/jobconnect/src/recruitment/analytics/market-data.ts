/** Types, labels and writes of the market, acquisition, recruiter and index reports (specs/10-thong-ke-tuyen-dung.md, phần G). */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toQuery } from "../api";
import { call, type Source, type Span } from "./data";
import type { Rate, Recorded } from "./growth-data";

export type MarketBy = "job_industry" | "job_province" | "region" | "level";
export type Balance = Record<"openings" | "jobs" | "reachable_candidates" | "salary_jobs" | "expecting_candidates", number> & Record<"candidates_per_opening" | "competition" | "salary_median" | "expected_salary_median" | "salary_gap", number | null>;
export type MarketGroup = Balance & { key: string; name: string | null };
export type Market = {
  as_of: string; by: MarketBy; rules: Record<"reachable_days" | "min_openings" | "min_candidates" | "min_salary_jobs" | "min_salary_candidates" | "min_employers", number>;
  /** Missing when so few employers fall under the filter that the figures would be theirs alone. */ total: Balance | null; hidden_groups: number; items: MarketGroup[];
  supply: { by_experience: { key: string; candidates: number }[]; by_degree: { key: string; candidates: number }[] };
};
export type Skills = { as_of: string; min_employers: number; items: { slug: string; name: string; openings: number; jobs: number; candidates: number; gap: number }[] };
export type Talent = {
  recorded: Recorded; match_scores: { applications: number; scored: number; average: number | null; bands: { key: string; applications: number }[] }; returning_applicants: Rate; suggested_hires: Rate;
  searches: { total: number; without_result: number; searchers: number; companies: number; average_results: number | null } | null; profiles_viewed: { profiles: number; views: number } | null;
};
export type Recruiter = Record<"user_id" | "active_days" | "applications" | "invitations" | "interviews" | "searches", number> & { full_name: string; role: string; last_active_on: string | null };
export type Recruiters = { recorded: Recorded; only_own: boolean; items: Recruiter[] };
export type Channel = { visits: number; signups: number; signup_rate: number | null; cost: number | null; cost_per_signup: number | null };
export type Acquisition = {
  recorded: Recorded; previous_period: Span; totals: Channel & { signups_with_source: Rate; referred: Rate }; previous: { visits: number; signups: number } | null;
  by_source: (Channel & { source: string })[]; by_campaign: (Channel & { campaign: string; sources: string[] })[]; unit: "day" | "month"; points: { bucket: string; visits: number; signups: number }[];
};
export type IndexPart = { key: string; weight: number; used_weight: number; value: number | null; subjects: number };
export type Indexes = { period: Span; min_subjects: number; fill_target_days: number; items: { key: "PLI" | "RSI" | "E2E"; score: number | null; reweighted: boolean; parts: IndexPart[] }[] };
export type MarketingCost = { id: number; category: "marketing" | "sales"; source: string; campaign: string; amount: number; spent_on: string; note: string | null };
export type SavedReport = { id: number; name: string; query: string; shared: boolean; own: boolean; can_delete: boolean; owner_name: string };

export const MARKET_BY: Record<MarketBy, string> = { job_industry: "Ngành nghề", job_province: "Tỉnh thành", region: "Vùng", level: "Cấp bậc" };
export const EXPERIENCE: Record<string, string> = { under_1: "Dưới 1 năm", "1_3": "1 đến dưới 3 năm", "3_5": "3 đến dưới 5 năm", "5_10": "5 đến dưới 10 năm", "10_plus": "Từ 10 năm" };
export const DEGREE: Record<string, string> = { other: "Bằng cấp khác", unknown: "Chưa ghi học vấn" };
export const MATCH_BAND: Record<string, string> = { "80_100": "80 đến 100 điểm", "60_79": "60 đến 79 điểm", "40_59": "40 đến 59 điểm", "0_39": "Dưới 40 điểm" };
export const INDEX: Record<Indexes["items"][number]["key"], [name: string, question: string]> = {
  PLI: ["Kết nối thị trường (PLI)", "Tin đăng lên có gặp được người phù hợp không?"], RSI: ["Tuyển dụng thành công (RSI)", "Doanh nghiệp có tuyển được người không?"], E2E: ["Từ trường đến việc làm (E2E)", "Sinh viên có đi từ trường đến việc làm không?"],
};
export const INDEX_PART: Record<string, [name: string, unit: string]> = {
  served_jobs: ["Tin có hồ sơ đạt trong 14 ngày đầu", "tin"], supply: ["Đủ nguồn cung", "chỗ tuyển hoặc ứng viên"], reply: ["Ứng viên được phản hồi", "hồ sơ"], fulfillment: ["Đáp ứng nhu cầu", "tin"], speed: ["Tốc độ lấp đầy", "tin đã tuyển đủ"], acceptance: ["Nhận việc", "offer"],
  outcome_hired: ["Được tuyển trên C-Co, tạm dùng khi trường chưa ghi đủ kết quả sau tốt nghiệp", "người ứng tuyển"], probation: ["Qua thử việc", "người"], placement: ["Có chỗ thực tập", "sinh viên"], completion: ["Hoàn thành thực tập", "sinh viên"], recommendation: ["Doanh nghiệp đề xuất tuyển", "đánh giá"], outcome: ["Có việc hoặc học tiếp", "người"],
};

const ownerQuery = (source: Source) => toQuery({ company_id: source.companyId, school_id: source.schoolId });
/** Adding to and removing from one list of the reports; every report on screen is read again afterwards. */
export function useListActions<T>(source: Source, path: string) {
  const client = useQueryClient(), onSuccess = () => client.invalidateQueries({ queryKey: ["analytics"] });
  return {
    add: useMutation({ mutationFn: (body: T) => call(`${source.root}/${path}${ownerQuery(source)}`, { method: "POST", body }), onSuccess }),
    remove: useMutation({ mutationFn: (id: number | string) => call(`${source.root}/${path}/${id}${ownerQuery(source)}`, { method: "DELETE" }), onSuccess }),
  };
}
