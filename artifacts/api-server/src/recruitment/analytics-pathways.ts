/** Từ học vấn đến ngành ứng tuyển và kết quả: hồ sơ nộp trong kỳ, theo bằng cấp cao nhất, ngành của tin và tình trạng hiện tại. */
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { DEGREES } from "./analytics-market";
import { all, between, postings, type Row, type Scope } from "./analytics-queries";

/** Applications, not people: somebody who applied in two industries is on two paths. Always the applications sent in the period, whatever the basis. */
export async function pathways(s: Scope) {
  const { rows } = await db.execute<{ rank: number | null; industry: string | null; result: string; n: number } & Row>(sql`
    select (select min(coalesce(array_position(${sql.param(DEGREES)}::text[], trim(e.degree)), ${DEGREES.length + 1})) from candidate_educations e where e.profile_id = a.profile_id and nullif(trim(e.degree), '') is not null) as rank,
      (select i.label from job_industries i where i.id = jd.industry_id) as industry,
      case when a.stage in ('hired', 'rejected', 'withdrawn') then a.stage else 'open' end as result, count(*)::int as n
    from job_applications a join job_postings jp on jp.id = a.job_posting_id join recruitment_job_dimensions jd on jd.job_id = jp.id
    where ${all([between(sql`a.applied_at`, s.period), postings(s), s.source ? sql`a.channel = ${s.source}` : undefined])} group by 1, 2, 3`);
  return {
    total: rows.reduce((n, r) => n + r.n, 0),
    items: rows.map((r) => ({ degree: r.rank == null ? "unknown" : DEGREES[r.rank - 1] ?? "other", industry: r.industry, result: r.result as "hired" | "rejected" | "withdrawn" | "open", applications: r.n })),
  };
}
