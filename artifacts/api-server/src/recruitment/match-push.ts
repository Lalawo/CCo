/**
 * Đẩy tin và hồ sơ phù hợp tới đúng người (thiết kế "Thuật toán kết nối và đẩy tin", mục "Đẩy tin và CV").
 *
 *   enqueueMatch     ghi một việc vào hàng chờ khi tin lên sàn hoặc hồ sơ đủ để tìm việc; không chờ ghép.
 *   runMatchQueue    tiến trình nền: truy xuất, chấm, ghi các cặp "Rất phù hợp" một lần, báo ngay cho ứng viên chọn "ngay".
 *   runMatchDigests  mỗi giờ: thông báo gộp cho ứng viên chọn "mỗi ngày" hoặc đã hết lượt trong ngày, email gộp mỗi ngày,
 *                    bản tin hồ sơ mới cho người tuyển dụng của từng tin (mỗi tin mỗi ngày một lần).
 *
 * Every claim uses FOR UPDATE SKIP LOCKED or a conditional update, so several instances can run at once without double sends.
 * Employers only ever get anonymous cards: no e-mail or phone number, as in talent search.
 */
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db, matchPushLogTable, matchQueueTable, notificationPreferencesTable, notificationsTable } from "@workspace/db";
import { appUrl, escapeHtml, sendMail } from "../services/mailer";
import { loadPostings, loadProfiles, recallPostingsForProfile, recallProfilesForPosting } from "./match-data";
import { scorePair, type PairMatch } from "./matching";

const QUEUE_BATCH = 20;
/** In-app match notifications per person per day; the rest wait for the next digest. */
export const DAILY_IN_APP_CAP = 3;
/** Employers a profile is pushed to per week, best pairs first, so one strong profile is not flooded. */
export const WEEKLY_PROFILE_PUSHES = 10;
/** Someone who left this many instant match notifications unread in two weeks gets the daily digest instead. */
export const IGNORED_BEFORE_SLOWDOWN = 5;
/** Vietnam time: no e-mail before 7:00 or from 21:00. */
export const QUIET_FROM = 21;
export const QUIET_TO = 7;

export type MatchSubject = "posting" | "profile";

/** Queues a subject for matching. A subject already waiting is not queued twice. */
export async function enqueueMatch(kind: MatchSubject, id: number): Promise<void> {
  await db.insert(matchQueueTable).values({ subjectKind: kind, subjectId: id }).onConflictDoNothing();
}

type Pref = { jobMatches: string; jobMatchEmail: boolean; candidateMatches: string; importantEmail: boolean };
const DEFAULT_PREF: Pref = { jobMatches: "instant", jobMatchEmail: true, candidateMatches: "daily", importantEmail: true };

export async function preferencesOf(userIds: number[]): Promise<Map<number, Pref>> {
  const rows = userIds.length ? await db.select().from(notificationPreferencesTable).where(inArray(notificationPreferencesTable.userId, userIds)) : [];
  return new Map(userIds.map((id) => [id, rows.find((r) => r.userId === id) ?? DEFAULT_PREF]));
}

type Pair = { profileId: number; userId: number; postingId: number; match: PairMatch };

/** Writes each new strong pair once per side. Returns the pairs that were new for the candidate. */
async function record(pairs: Pair[]): Promise<Pair[]> {
  if (!pairs.length) return [];
  pairs.sort((a, b) => b.match.score - a.match.score);
  // Fairness: a profile reaches at most WEEKLY_PROFILE_PUSHES postings a week, best pairs first.
  const profileIds = [...new Set(pairs.map((x) => x.profileId))];
  const recent = await db.select({ subjectId: matchPushLogTable.subjectId, n: sql<number>`count(*)::int` }).from(matchPushLogTable)
    .where(and(eq(matchPushLogTable.audience, "posting"), inArray(matchPushLogTable.subjectId, profileIds), sql`${matchPushLogTable.createdAt} > now() - interval '7 days'`))
    .groupBy(matchPushLogTable.subjectId);
  const used = new Map(recent.map((r) => [Number(r.subjectId), r.n]));
  const toEmployers: Pair[] = [];
  for (const pair of pairs) {
    const n = used.get(pair.profileId) ?? 0;
    if (n >= WEEKLY_PROFILE_PUSHES) continue;
    used.set(pair.profileId, n + 1);
    toEmployers.push(pair);
  }
  if (toEmployers.length) {
    await db.insert(matchPushLogTable).values(toEmployers.map((x) => ({ audience: "posting", recipientId: x.postingId, subjectId: x.profileId, tier: x.match.tier, reasons: x.match.reasons.slice(0, 4) })))
      .onConflictDoNothing();
  }
  const fresh = await db.insert(matchPushLogTable)
    .values(pairs.map((x) => ({ audience: "candidate", recipientId: x.userId, subjectId: x.postingId, tier: x.match.tier, reasons: x.match.reasons.slice(0, 4) })))
    .onConflictDoNothing().returning({ recipientId: matchPushLogTable.recipientId, subjectId: matchPushLogTable.subjectId });
  const key = (u: number, p: number) => `${u}:${p}`;
  const isNew = new Set(fresh.map((f) => key(Number(f.recipientId), Number(f.subjectId))));
  return pairs.filter((x) => isNew.has(key(x.userId, x.postingId)));
}

/** Jobs go to everyone; internship postings only to students, who are the ones that can take them. */
const kindsFor = (profile: { isStudent: boolean }) => (profile.isStudent ? ["job", "internship"] : ["job"]);
/** Where a posting is read: internships live under /thuc-tap, jobs under /viec-lam. */
export const postingPath = (posting: { kind: string; slug: string }) => `${posting.kind === "internship" ? "/thuc-tap" : "/viec-lam"}/${posting.slug}`;

async function pairsForPosting(postingId: number): Promise<Pair[]> {
  const postings = await loadPostings([postingId]);
  const posting = postings.get(postingId);
  if (!posting) return [];
  const profiles = await loadProfiles(await recallProfilesForPosting(postingId));
  return [...profiles.values()].filter((profile) => kindsFor(profile).includes(posting.kind))
    .map((profile) => ({ profileId: profile.profileId, userId: profile.userId, postingId, match: scorePair(profile, posting) }))
    .filter((x) => x.match.tier === "strong");
}

async function pairsForProfile(profileId: number): Promise<Pair[]> {
  const profiles = await loadProfiles([profileId]);
  const profile = profiles.get(profileId);
  if (!profile) return [];
  const postings = await loadPostings(await recallPostingsForProfile(profileId, kindsFor(profile)));
  return [...postings.values()].map((posting) => ({ profileId, userId: profile.userId, postingId: posting.postingId, match: scorePair(profile, posting) }))
    .filter((x) => x.match.tier === "strong");
}

/** Vietnam calendar day start, as a timestamp. */
const vnDayStart = sql`(date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh')`;

/** Instant in-app notifications for people who chose "ngay", within the daily cap. */
async function notifyInstant(pairs: Pair[]): Promise<void> {
  if (!pairs.length) return;
  const users = [...new Set(pairs.map((x) => x.userId))];
  const prefs = await preferencesOf(users);
  const sentToday = await db.select({ userId: notificationsTable.userId, n: sql<number>`count(*)::int` }).from(notificationsTable)
    .where(and(inArray(notificationsTable.userId, users), inArray(notificationsTable.type, ["job_match", "job_match_digest"]), sql`${notificationsTable.createdAt} >= ${vnDayStart}`))
    .groupBy(notificationsTable.userId);
  const count = new Map(sentToday.map((r) => [Number(r.userId), r.n]));
  // Instant notifications nobody opens are noise: slow those people down to the daily digest until they read one again.
  const ignoring = new Set((await db.select({ userId: notificationsTable.userId }).from(notificationsTable)
    .where(and(inArray(notificationsTable.userId, users), eq(notificationsTable.type, "job_match"), sql`${notificationsTable.createdAt} > now() - interval '14 days'`))
    .groupBy(notificationsTable.userId)
    .having(sql`count(*) >= ${IGNORED_BEFORE_SLOWDOWN} and count(${notificationsTable.readAt}) = 0`)).map((r) => Number(r.userId)));
  const postings = await loadPostings([...new Set(pairs.map((x) => x.postingId))]);
  for (const pair of pairs) {
    const pref = prefs.get(pair.userId)!;
    if (pref.jobMatches === "off") {
      // Nothing will be sent for this pair, now or in a digest.
      await db.update(matchPushLogTable).set({ notifiedAt: new Date(), emailedAt: new Date() })
        .where(and(eq(matchPushLogTable.audience, "candidate"), eq(matchPushLogTable.recipientId, pair.userId), eq(matchPushLogTable.subjectId, pair.postingId)));
      continue;
    }
    const n = count.get(pair.userId) ?? 0;
    if (pref.jobMatches !== "instant" || n >= DAILY_IN_APP_CAP || ignoring.has(pair.userId)) continue;
    const posting = postings.get(pair.postingId);
    if (!posting) continue;
    count.set(pair.userId, n + 1);
    await db.insert(notificationsTable).values({
      userId: pair.userId, type: "job_match",
      title: `${posting.kind === "internship" ? "Tin thực tập" : "Việc làm"} rất phù hợp với bạn: ${posting.title}`,
      body: [posting.companyName, ...pair.match.reasons.slice(0, 2)].filter(Boolean).join(" · ").slice(0, 300),
      link: postingPath(posting),
    });
    await db.update(matchPushLogTable).set({ notifiedAt: new Date() })
      .where(and(eq(matchPushLogTable.audience, "candidate"), eq(matchPushLogTable.recipientId, pair.userId), eq(matchPushLogTable.subjectId, pair.postingId)));
  }
}

/** Takes up to QUEUE_BATCH subjects off the queue and matches them. Returns how many were taken. */
export async function runMatchQueue(): Promise<number> {
  const taken = await db.execute<{ subject_kind: MatchSubject; subject_id: string | number }>(sql`
    update match_queue set done_at = now()
    where id in (select id from match_queue where done_at is null order by id limit ${QUEUE_BATCH} for update skip locked)
    returning subject_kind, subject_id`);
  for (const row of taken.rows) {
    const id = Number(row.subject_id);
    const pairs = row.subject_kind === "posting" ? await pairsForPosting(id) : await pairsForProfile(id);
    await notifyInstant(await record(pairs));
  }
  return taken.rows.length;
}

export const vnHour = () => Number(new Intl.DateTimeFormat("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Ho_Chi_Minh" }).format(new Date()));

/** Hourly: digests for candidates and for the recruiters of each posting. Returns how many digests were sent. */
export async function runMatchDigests(now = { quiet: (() => { const h = vnHour(); return h >= QUIET_FROM || h < QUIET_TO; })() }): Promise<number> {
  let sent = 0;
  const L = matchPushLogTable;

  // Candidates: one in-app digest a day for what the instant path did not cover.
  const waiting = await db.select({ userId: L.recipientId, n: sql<number>`count(*)::int` }).from(L)
    .where(and(eq(L.audience, "candidate"), isNull(L.notifiedAt))).groupBy(L.recipientId).limit(500);
  if (waiting.length) {
    const users = waiting.map((w) => Number(w.userId));
    const already = new Set((await db.select({ userId: notificationsTable.userId }).from(notificationsTable)
      .where(and(inArray(notificationsTable.userId, users), eq(notificationsTable.type, "job_match_digest"), sql`${notificationsTable.createdAt} >= ${vnDayStart}`))).map((r) => Number(r.userId)));
    const prefs = await preferencesOf(users);
    for (const w of waiting) {
      const userId = Number(w.userId);
      const pref = prefs.get(userId)!;
      if (already.has(userId) && pref.jobMatches !== "off") continue;
      const claimed = await db.update(L).set({ notifiedAt: new Date() }).where(and(eq(L.audience, "candidate"), eq(L.recipientId, userId), isNull(L.notifiedAt))).returning({ id: L.id });
      if (!claimed.length || pref.jobMatches === "off") continue;
      await db.insert(notificationsTable).values({
        userId, type: "job_match_digest", title: `${claimed.length} tin tuyển dụng mới rất phù hợp với hồ sơ của bạn`,
        body: "Xem danh sách gợi ý kèm lý do phù hợp trên trang của bạn.", link: "/candidate",
      });
      sent++;
    }
  }

  // Candidates: one e-mail a day, outside quiet hours.
  if (!now.quiet) {
    const mailable = await db.execute<{ user_id: string | number; email: string; full_name: string }>(sql`
      select u.id as user_id, u.email, u.full_name from users u
      where u.status = 'active' and u.deleted_at is null
        and exists (select 1 from match_push_log l where l.audience = 'candidate' and l.recipient_id = u.id and l.emailed_at is null)
        and not exists (select 1 from match_push_log l where l.audience = 'candidate' and l.recipient_id = u.id and l.emailed_at > now() - interval '20 hours')
        and coalesce((select np.job_match_email and np.job_matches <> 'off' from notification_preferences np where np.user_id = u.id), true)
      limit 200`);
    for (const u of mailable.rows) {
      const userId = Number(u.user_id);
      const claimed = await db.update(L).set({ emailedAt: new Date() }).where(and(eq(L.audience, "candidate"), eq(L.recipientId, userId), isNull(L.emailedAt)))
        .returning({ postingId: L.subjectId, reasons: L.reasons });
      if (!claimed.length) continue;
      const postings = await loadPostings(claimed.map((c) => Number(c.postingId)));
      const lines = claimed.slice(0, 5).flatMap((c) => {
        const posting = postings.get(Number(c.postingId));
        return posting ? [{ title: posting.title, company: posting.companyName ?? "", why: c.reasons.slice(0, 2).join(" · "), url: appUrl(postingPath(posting)) }] : [];
      });
      if (!lines.length) continue;
      const subject = `${claimed.length} tin tuyển dụng rất phù hợp với hồ sơ của bạn`;
      const settings = appUrl("/candidate/notifications");
      await sendMail({
        to: u.email, subject,
        text: `${lines.map((l) => `${l.title} – ${l.company}\n${l.why}\n${l.url}`).join("\n\n")}\n\nĐổi cách nhận gợi ý: ${settings}`,
        html: `<p>Chào ${escapeHtml(u.full_name)},</p><p>Các tin tuyển dụng mới rất phù hợp với hồ sơ của bạn:</p><ul>${lines.map((l) => `<li><a href="${escapeHtml(l.url)}">${escapeHtml(l.title)}</a> – ${escapeHtml(l.company)}<br><small>${escapeHtml(l.why)}</small></li>`).join("")}</ul><p><small><a href="${escapeHtml(settings)}">Đổi cách nhận gợi ý hoặc tắt email này</a></small></p>`,
      });
      sent++;
    }
  }

  // Recruiters: per posting, at most once a day, only while the posting is live.
  const postings = await db.execute<{ id: string | number; title: string; public_id: string; n: number }>(sql`
    select jp.id, jp.title, jp.public_id, count(*)::int as n from match_push_log l join job_postings jp on jp.id = l.recipient_id
    where l.audience = 'posting' and l.notified_at is null and jp.status = 'published' and jp.deleted_at is null
      and (jp.match_digest_at is null or jp.match_digest_at < now() - interval '1 day')
    group by jp.id limit 200`);
  for (const row of postings.rows) {
    const postingId = Number(row.id);
    const [stamp] = await db.execute<{ id: number }>(sql`
      update job_postings set match_digest_at = now() where id = ${postingId} and (match_digest_at is null or match_digest_at < now() - interval '1 day') returning id`).then((r) => r.rows);
    if (!stamp) continue;
    const claimed = await db.update(L).set({ notifiedAt: new Date() }).where(and(eq(L.audience, "posting"), eq(L.recipientId, postingId), isNull(L.notifiedAt))).returning({ id: L.id });
    if (!claimed.length) continue;
    await db.execute(sql`
      insert into notifications (user_id, type, title, body, link)
      select distinct m.user_id, 'candidate_match_digest', ${`Có ${claimed.length} hồ sơ mới rất phù hợp với tin "${row.title}"`},
        'Xem hồ sơ kèm lý do phù hợp và kỹ năng còn thiếu.', ${`/employer/candidates?tin=${row.public_id}`}
      from job_postings jp join company_memberships m on m.company_id = jp.company_id
      where jp.id = ${postingId} and m.status = 'active' and m.role in ('OWNER', 'ADMIN', 'RECRUITER', 'HIRING_MANAGER')
        and coalesce((select np.candidate_matches <> 'off' from notification_preferences np where np.user_id = m.user_id), true)`);
    sent++;
  }
  return sent;
}

/** For the integration test: drains the queue, then runs the digests once. */
export async function runMatchingOnce(opts: { quiet?: boolean } = {}): Promise<void> {
  while ((await runMatchQueue()) === QUEUE_BATCH);
  await runMatchDigests({ quiet: opts.quiet ?? true });
}

