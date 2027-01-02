import { and, gt, sql } from "drizzle-orm";
import { db, jobPostingsTable, notificationsTable, type JobAlertCriteria } from "@workspace/db";
import { notSamplePosting, searchConditions, type JobSearchQuery } from "./job-search";
import { notifyPostingOwners } from "./access";
import { runDraftWriter } from "./page-drafts";
import { runPagePublisher } from "./social";
import { runInternshipReminders } from "./internship-ops-routes";
import { expireInvitations, runListingDigests } from "./internship-listing-routes";
import { purgeOldImpressions } from "./analytics-events";
import { purgeOldJobSearches, purgeOldVisits } from "./analytics-recording";
import { purgeOldPageViews } from "./analytics-tracking";
import { runMatchDigests, runMatchQueue } from "./match-push";
import { runImportantMail } from "./important-mail";

const BATCH = 200;

type DueAlert = { id: number; user_id: number; name: string; criteria: JobAlertCriteria; since: string } & Record<string, unknown>;

function toQuery(c: JobAlertCriteria): JobSearchQuery {
  return {
    q: c.q?.trim() || undefined, kind: c.kind,
    provinceIds: c.provinceId ? [c.provinceId] : undefined,
    industryIds: c.industryId ? [c.industryId] : undefined,
    levels: c.level ? [c.level] : undefined,
    workModes: c.workMode ? [c.workMode] : undefined,
    salaryMin: c.salaryMin, page: 1, pageSize: 20,
  };
}

function linkOf(c: JobAlertCriteria): string {
  const s = new URLSearchParams();
  if (c.q) s.set("q", c.q);
  if (c.provinceId) s.set("tinh", String(c.provinceId));
  if (c.industryId) s.set("nganh", String(c.industryId));
  if (c.level) s.set("cap-bac", c.level);
  if (c.workMode) s.set("hinh-thuc", c.workMode);
  if (c.salaryMin) s.set("luong", String(Math.floor(c.salaryMin / 1_000_000)));
  s.set("sap-xep", "newest");
  return `${c.kind === "internship" ? "/thuc-tap" : "/viec-lam"}?${s}`;
}

/**
 * Sends in-app notifications for job alerts that are due. Safe to run on several instances at once:
 * each run claims its batch with FOR UPDATE SKIP LOCKED and stamps last_sent_at in the same statement.
 * Returns how many alerts were processed; call again while it returns a full batch.
 */
export async function runJobAlerts(): Promise<number> {
  const due = await db.execute<DueAlert>(sql`
    with due as (
      select id, coalesce(last_sent_at, created_at) as since from job_alerts
      where active and (last_sent_at is null or last_sent_at < now() - case frequency
        when 'instant' then interval '15 minutes' when 'daily' then interval '1 day' else interval '7 days' end)
      order by last_sent_at nulls first limit ${BATCH} for update skip locked
    )
    update job_alerts a set last_sent_at = now() from due where a.id = due.id
    returning a.id, a.user_id, a.name, a.criteria, due.since`);

  for (const alert of due.rows) {
    const { where } = searchConditions(toQuery(alert.criteria));
    const fresh = await db.select({ title: jobPostingsTable.title }).from(jobPostingsTable)
      .where(and(where, notSamplePosting, gt(jobPostingsTable.publishedAt, new Date(alert.since))))
      .orderBy(sql`${jobPostingsTable.publishedAt} desc nulls last`).limit(21);
    if (fresh.length === 0) continue;
    const count = fresh.length > 20 ? "Hơn 20" : String(fresh.length);
    await db.insert(notificationsTable).values({
      userId: alert.user_id, type: "job_alert",
      title: `${count} tin mới cho "${alert.name}"`,
      body: fresh.slice(0, 3).map((f) => f.title).join(" · "),
      link: linkOf(alert.criteria),
    });
  }
  return due.rows.length;
}

/**
 * Moves published postings past their deadline to "expired" and tells the people who can renew them.
 * Search already hides them by date; this keeps the employer's list and counters truthful.
 */
export async function expireDuePostings(): Promise<number> {
  const due = await db.execute<{ id: number; title: string; kind: string; school_id: number | null } & Record<string, unknown>>(sql`
    update job_postings set status = 'expired'
    where id in (select id from job_postings where status = 'published' and expires_at is not null and expires_at < now() limit 500 for update skip locked)
    returning id, title, kind, school_id`);
  for (const row of due.rows) {
    await notifyPostingOwners(row.id, {
      type: "posting_expired", title: `Tin "${row.title}" đã hết hạn nộp hồ sơ`,
      body: "Cập nhật hạn nộp rồi đăng lại nếu bạn vẫn đang tuyển.",
      link: row.school_id ? "/school-admin/jobs" : row.kind === "internship" ? "/employer/internships" : "/employer/jobs",
    });
  }
  return due.rows.length;
}

/** Starts the periodic run. Disable with JOB_ALERT_WORKER=off on instances that should only serve HTTP. */
export function startJobAlertWorker(log: { error: (o: unknown, m: string) => void }, everyMs = 5 * 60_000): void {
  if (process.env["JOB_ALERT_WORKER"] === "off") return;
  let running = false;
  let lastInternshipRun = 0;
  const tick = async () => {
    if (running) return;
    running = true;
    try {
      for (let i = 0; i < 20 && (await expireDuePostings()) === 500; i++);
      for (let i = 0; i < 50 && (await runJobAlerts()) === BATCH; i++);
      // Matching is bounded per run; what is left waits for the next tick.
      for (let i = 0; i < 10 && (await runMatchQueue()) > 0; i++);
      // Internship reminders are deduplicated per person per week; once an hour is enough.
      if (Date.now() - lastInternshipRun > 3_600_000) { lastInternshipRun = Date.now(); await runInternshipReminders(); await expireInvitations(); await runListingDigests(); await runMatchDigests(); await purgeOldImpressions(); await purgeOldPageViews(); await purgeOldVisits(); await purgeOldJobSearches(); }
      await runImportantMail();
      await runPagePublisher();
      await runDraftWriter();
    }
    catch (err) { log.error({ err }, "Job alert run failed"); }
    finally { running = false; }
  };
  setInterval(tick, everyMs).unref();
}
