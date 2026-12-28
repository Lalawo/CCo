/** Mục tiêu theo kỳ và mức đạt (PLT-07). The actual figure always comes from the same function as the report it belongs to. */
import { sql } from "drizzle-orm";
import { z } from "zod/v4";
import { db } from "@workspace/db";
import { HttpError, parse } from "./http";
import { daysIn, percent, periodOf, targetState, vietnamToday, type Period } from "./analytics-kpi";
import { companyKpis, efficiency, totals, type Scope } from "./analytics-queries";
import { revenueReport } from "./analytics-customers";
import { connectionTotals, newUsers, serviceLevels } from "./analytics-growth";
import { targetable, type KpiLevel } from "./kpi-definitions";
import { careerTotals, internshipTotals } from "./school-analytics-queries";

export type TargetOwner = { companyId: number } | { schoolId: number } | null;
const levelOf = (o: TargetOwner): KpiLevel => (!o ? "platform" : "companyId" in o ? "company" : "school");
const ownerIs = (o: TargetOwner) => sql`company_id is not distinct from ${o && "companyId" in o ? o.companyId : null}::int and school_id is not distinct from ${o && "schoolId" in o ? o.schoolId : null}::int`;

async function actualOf(code: string, owner: TargetOwner, period: Period): Promise<number | null> {
  const s: Scope = { period, basis: "period", ...(owner ?? {}) };
  switch (code) {
    case "PLT-01": return (await connectionTotals(period)).total;
    case "PLT-04": return (await totals(s)).total_applications;
    case "PLT-05": return (await totals(s)).hired;
    case "USR-01": return (await newUsers(period)).total;
    case "EMP-02": return (await companyKpis(period)).new_companies;
    case "EMP-03": return (await companyKpis(period)).active_companies;
    case "EMP-07": return (await serviceLevels(s)).response.value;
    case "EMP-09": return (await serviceLevels(s)).result.value;
    case "JOB-10": return (await efficiency(s, await totals(s))).job_fulfillment_rate;
    case "REC-09": return (await efficiency(s, await totals(s))).average_time_to_hire;
    case "INT-02": return owner && "schoolId" in owner ? (await internshipTotals({ schoolId: owner.schoolId, period })).placement_rate : null;
    case "INT-03": return owner && "schoolId" in owner ? (await internshipTotals({ schoolId: owner.schoolId, period })).completion_rate : null;
    case "INT-08": return owner && "schoolId" in owner ? (await careerTotals({ schoolId: owner.schoolId, period, basis: "period" })).hire_rate : null;
    case "REV-03": return (await revenueReport(s)).revenue.total_revenue;
    case "REV-05": return (await revenueReport(s)).revenue.paid_companies;
    default: return null;
  }
}

const MAX_SHOWN = 24;
export async function listTargets(owner: TargetOwner) {
  const level = levelOf(owner), today = vietnamToday();
  const { rows } = await db.execute<{ code: string; from: string; to: string; target: number }>(sql`select kpi_code as code, period_start::text as "from", period_end::text as "to", target::float8 as target from kpi_targets where ${ownerIs(owner)}
    order by (period_end >= ${today}::date) desc, period_end desc, period_start desc, kpi_code limit ${MAX_SHOWN}`);
  const items = [];
  for (const r of rows) {
    const kpi = targetable(r.code, level);
    if (!kpi) continue;
    const period = periodOf(r.from, r.to), begun = r.from <= today;
    const actual = begun ? await actualOf(r.code, owner, period) : null;
    const elapsed = begun ? Math.min(1, daysIn(periodOf(r.from, today < r.to ? today : r.to)) / daysIn(period)) : 0;
    const better = kpi.target!.better, done = today > r.to;
    items.push({
      code: r.code, name: kpi.name, unit: kpi.unit, better, period_start: r.from, period_end: r.to, target: r.target, actual,
      achievement: actual == null ? null : better === "higher" ? percent(actual, r.target) : actual > 0 ? percent(r.target, actual) : null,
      // The last day itself is still running.
      state: targetState({ unit: kpi.unit, better, actual, target: r.target, elapsed: done ? 1 : Math.min(elapsed, 0.999) }), elapsed_rate: percent(elapsed, 1),
    });
  }
  return items;
}

const body = z.object({ kpi_code: z.string().max(20), period_start: z.iso.date(), period_end: z.iso.date(), /** null takes the target away. */ target: z.number().positive().max(999_999_999_999).nullable() });
export async function saveTarget(owner: TargetOwner, input: unknown, userId: number | null) {
  const t = parse(body, input), kpi = targetable(t.kpi_code, levelOf(owner));
  if (!kpi) throw new HttpError(400, "Chỉ tiêu này không đặt mục tiêu được.");
  if (t.period_start > t.period_end) throw new HttpError(400, "Ngày bắt đầu phải trước hoặc bằng ngày kết thúc.");
  if (daysIn(periodOf(t.period_start, t.period_end)) > 366) throw new HttpError(400, "Kỳ mục tiêu dài tối đa một năm.");
  if (t.target != null && kpi.unit === "percent" && t.target > 100) throw new HttpError(400, "Mục tiêu theo tỷ lệ không vượt quá 100%.");
  if (t.target != null && Math.round(t.target * 100) < 1) throw new HttpError(400, "Mục tiêu phải lớn hơn 0.");
  if (t.target == null) await db.execute(sql`delete from kpi_targets where ${ownerIs(owner)} and kpi_code = ${t.kpi_code} and period_start = ${t.period_start}::date and period_end = ${t.period_end}::date`);
  else await db.execute(sql`insert into kpi_targets (kpi_code, company_id, school_id, period_start, period_end, target, created_by)
    values (${t.kpi_code}, ${owner && "companyId" in owner ? owner.companyId : null}, ${owner && "schoolId" in owner ? owner.schoolId : null}, ${t.period_start}, ${t.period_end}, ${t.target}, ${userId})
    on conflict (kpi_code, coalesce(company_id, 0), coalesce(school_id, 0), period_start, period_end) do update set target = excluded.target, created_by = excluded.created_by, updated_at = now()`);
}
