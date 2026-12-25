/**
 * Số liệu đo thuật toán kết nối (đợt 3, mục "Đo lường và lộ trình" của thiết kế).
 * A push is good when it is opened and leads to an application that gets past screening, not when it is sent.
 * Weights and thresholds should only be tuned once each group has a few hundred pushes; `enoughData` says when.
 */
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";

/** Pushes per audience before the numbers are worth tuning weights on. */
export const MIN_PUSHES_TO_TUNE = 300;

export type MatchMetrics = {
  days: number;
  pushes: { candidate: number; employer: number };
  instant: { sent: number; read: number };
  actedWithin7d: number;
  applications: { fromPush: number; fromPushScreened: number; organic: number; organicScreened: number };
  invitations: { sent: number; applied: number; declined: number };
  annoyance: { turnedOff: number; withPreferences: number; slowedDown: number };
  coverage: { newPostings: number; withStrongCandidate: number };
  enoughData: boolean;
};

export async function matchMetrics(days: number): Promise<MatchMetrics> {
  const since = sql`now() - make_interval(days => ${days})`;
  const [row] = (await db.execute<Record<string, number>>(sql`
    with pushes as (
      select l.recipient_id as user_id, l.subject_id as posting_id, l.created_at, cp.id as profile_id
      from match_push_log l left join candidate_profiles cp on cp.user_id = l.recipient_id
      where l.audience = 'candidate' and l.created_at > ${since}
    ),
    apps as (
      select ja.id, ja.stage, ja.profile_id, ja.job_posting_id, ja.applied_at,
        exists (select 1 from pushes p where p.profile_id = ja.profile_id and p.posting_id = ja.job_posting_id
          and ja.applied_at between p.created_at and p.created_at + interval '7 days') as from_push
      from job_applications ja where ja.applied_at > ${since}
    )
    select
      (select count(*)::int from pushes) as pushes_candidate,
      (select count(*)::int from match_push_log where audience = 'posting' and created_at > ${since}) as pushes_employer,
      (select count(*)::int from notifications where type = 'job_match' and created_at > ${since}) as instant_sent,
      (select count(read_at)::int from notifications where type = 'job_match' and created_at > ${since}) as instant_read,
      (select count(*)::int from pushes p where
        exists (select 1 from job_applications ja where ja.profile_id = p.profile_id and ja.job_posting_id = p.posting_id and ja.applied_at between p.created_at and p.created_at + interval '7 days')
        or exists (select 1 from saved_jobs s where s.user_id = p.user_id and s.job_posting_id = p.posting_id and s.created_at between p.created_at and p.created_at + interval '7 days')) as acted,
      (select count(*)::int from apps where from_push) as apps_push,
      (select count(*)::int from apps where from_push and stage in ('screening', 'interview', 'offer', 'hired')) as apps_push_screened,
      (select count(*)::int from apps where not from_push) as apps_organic,
      (select count(*)::int from apps where not from_push and stage in ('screening', 'interview', 'offer', 'hired')) as apps_organic_screened,
      (select count(*)::int from job_invitations where created_at > ${since}) as inv_sent,
      (select count(*)::int from job_invitations where created_at > ${since} and status = 'applied') as inv_applied,
      (select count(*)::int from job_invitations where created_at > ${since} and status = 'declined') as inv_declined,
      (select count(*)::int from notification_preferences where job_matches = 'off') as turned_off,
      (select count(*)::int from notification_preferences) as with_prefs,
      (select count(*)::int from (select user_id from notifications where type = 'job_match' and created_at > now() - interval '14 days'
        group by user_id having count(*) >= 5 and count(read_at) = 0) s) as slowed,
      (select count(*)::int from job_postings jp where jp.published_at > ${since} and jp.deleted_at is null and jp.kind = 'job') as new_postings,
      (select count(*)::int from job_postings jp where jp.published_at > ${since} and jp.deleted_at is null and jp.kind = 'job'
        and exists (select 1 from match_push_log l where l.audience = 'posting' and l.recipient_id = jp.id)) as covered`)).rows;
  const n = (k: string) => Number(row?.[k] ?? 0);
  return {
    days,
    pushes: { candidate: n("pushes_candidate"), employer: n("pushes_employer") },
    instant: { sent: n("instant_sent"), read: n("instant_read") },
    actedWithin7d: n("acted"),
    applications: { fromPush: n("apps_push"), fromPushScreened: n("apps_push_screened"), organic: n("apps_organic"), organicScreened: n("apps_organic_screened") },
    invitations: { sent: n("inv_sent"), applied: n("inv_applied"), declined: n("inv_declined") },
    annoyance: { turnedOff: n("turned_off"), withPreferences: n("with_prefs"), slowedDown: n("slowed") },
    coverage: { newPostings: n("new_postings"), withStrongCandidate: n("covered") },
    enoughData: n("pushes_candidate") >= MIN_PUSHES_TO_TUNE,
  };
}
