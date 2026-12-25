import { and, eq, sql } from "drizzle-orm";
import { internshipsTable, jobsTable } from "@workspace/db";

// The legacy rows are closed by the expiry run a few minutes after the deadline (or never, when that run is
// switched off), so the deadline of the matching posting is checked here as well.
export const publicJobCondition = and(
  eq(jobsTable.status, "active"),
  sql`not exists (select 1 from job_postings jp where jp.legacy_job_id = ${jobsTable.id} and jp.expires_at <= now())`,
)!;

export const publicInternshipCondition = and(
  eq(internshipsTable.status, "active"),
  sql`not exists (select 1 from job_postings jp where jp.legacy_internship_id = ${internshipsTable.id} and jp.expires_at <= now())`,
)!;
