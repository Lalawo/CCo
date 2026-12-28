/** Types, labels and writes of the revenue, customer care and graduate reports (specs/10-thong-ke-tuyen-dung.md, phần G). */
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toQuery } from "../api";
import { call, type Source } from "./data";
import type { OutcomeStatus } from "./survey";

type Nullable = number | null;
export type Product = "posting" | "vip" | "subscription" | "advertising" | "other";
export type OrderStatus = "pending" | "paid" | "cancelled";
export type OrderInput = {
  company_id: number; product: Product; plan_name: string; amount: number; status: OrderStatus; ordered_on: string; paid_on: string | null; starts_on: string; ends_on: string; refunded: number; refunded_on: string | null; note: string | null;
};
export type Order = Omit<OrderInput, "company_id"> & { id: number; company_id: number | null; company_name: string };
export type LeadStatus = "new" | "contacted" | "proposal" | "won" | "lost";
export type LeadInput = { company_id: number | null; company_name: string; contact: string | null; source: string; status: LeadStatus; opened_on: string; note: string | null };
export type Lead = LeadInput & { id: number };
type LeadGroup = { key: string; leads: number; converted: number };
export type Revenue = {
  available: boolean; reason: string | null; gross_margin: Nullable;
  leads: { total: number; converted: number; conversion_rate: Nullable; not_linked: number; by_status: LeadGroup[]; by_source: LeadGroup[] };
  by_month: { month: string; mrr: number; revenue: number; plan_companies: number }[];
  revenue: Record<"total_revenue" | "job_posting_revenue" | "vip_revenue" | "subscription_revenue" | "advertising_revenue" | "other_revenue" | "total_orders" | "paid_orders" | "pending_payments" | "refunded_amount" | "average_revenue_per_company" | "mrr" | "paid_companies", Nullable>;
  retention: (Record<"plans_due" | "plans_renewed" | "plans_waiting" | "paying_at_start" | "churned", number> & Record<"renewal_rate" | "churn_rate", Nullable>) | null;
  customers: ({ new_customers: number } & Record<"acquisition_cost" | "cac" | "monthly_arpa" | "monthly_churn" | "ltv", Nullable>) | null;
};
export type Survey = { answers: number; min_answers: number; average: Nullable; satisfied_rate: Nullable; by_score: number[] | null; comments: { score: number; comment: string; created_at: string; stage: string }[] };
export type Care = { candidate: Survey; employer: Survey; support: Record<"opened" | "closed" | "on_time" | "open_now" | "overdue_now" | "working_days", number> & { median_hours: Nullable; on_time_rate: Nullable } };
export type Topic = "posting" | "candidates" | "account" | "billing" | "other";
export type Ticket = { id: number; topic: Topic; subject: string; body: string; status: "open" | "closed"; due_at: string; reply: string | null; closed_at: string | null; created_at: string; company_name?: string; company_id?: number };
export type PostingReturn = { hire_value: Nullable; cost: number; hired: number; roi: Nullable; items: { job_id: string; title: string; cost: number; hired: number; roi: Nullable }[] };

export type OutcomeCounts = Record<OutcomeStatus | "graduates" | "known" | "positive", number> & Record<"knowledge_rate" | "outcome_rate" | "same_field_rate", Nullable>;
export type Outcomes = { year: number; totals: OutcomeCounts; by_year: (OutcomeCounts & { year: number })[]; by_major: (OutcomeCounts & { major: string | null })[]; by_school: (OutcomeCounts & { school_id: number; name: string })[] | null };

export const PRODUCT: Record<Product, string> = { posting: "Đăng tin", vip: "Gói VIP", subscription: "Gói thuê bao", advertising: "Quảng cáo", other: "Khác" };
export const ORDER_STATUS: Record<OrderStatus, string> = { pending: "Chờ thanh toán", paid: "Đã thanh toán", cancelled: "Đã hủy" };
export const LEAD_STATUS: Record<LeadStatus, string> = { new: "Mới", contacted: "Đã liên hệ", proposal: "Đã gửi báo giá", won: "Đồng ý mua", lost: "Không mua" };
export const TOPIC: Record<Topic, string> = { posting: "Tin tuyển dụng", candidates: "Ứng viên, hồ sơ", account: "Tài khoản, phân quyền", billing: "Gói dịch vụ, thanh toán", other: "Khác" };
const ownerQuery = (source: Source) => toQuery({ company_id: source.companyId, school_id: source.schoolId });
/** One write to the reports of this owner; everything on screen is read again afterwards. */
export function useReportAction<T>(source: Source) {
  const client = useQueryClient();
  return useMutation({ mutationFn: ({ path, method, body }: { path: string; method: "POST" | "PUT" | "DELETE"; body?: T }) => call(`${source.root}/${path}${ownerQuery(source)}`, { method, body }), onSuccess: () => client.invalidateQueries({ queryKey: ["analytics"] }) });
}
