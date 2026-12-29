/**
 * Kết nối ứng viên và tin tuyển dụng (0028): hàng chờ ghép, nhật ký đã đẩy, cài đặt nhận gợi ý, tên gọi khác của kỹ năng.
 * The physical DDL lives in `lib/db/drizzle/0028_matching.sql` and `0029_job_invitations.sql`.
 */
import { sql } from "drizzle-orm";
import { bigint, bigserial, boolean, check, index, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { candidateProfilesTable, jobPostingsTable, usersTable } from "./recruitment";

export const MATCH_TIERS = ["strong", "good", "possible"] as const;
export const JOB_MATCH_FREQUENCIES = ["instant", "daily", "off"] as const;
export const CANDIDATE_MATCH_FREQUENCIES = ["daily", "off"] as const;
export const JOB_INVITATION_STATUSES = ["sent", "applied", "declined"] as const;

export const skillAliasesTable = pgTable("skill_aliases", {
  aliasSlug: text("alias_slug").primaryKey(),
  canonicalSlug: text("canonical_slug").notNull(),
  canonicalName: text("canonical_name").notNull(),
});

export const matchQueueTable = pgTable("match_queue", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  subjectKind: text("subject_kind").notNull(),
  subjectId: bigint("subject_id", { mode: "number" }).notNull(),
  enqueuedAt: timestamp("enqueued_at", { withTimezone: true }).notNull().defaultNow(),
  doneAt: timestamp("done_at", { withTimezone: true }),
}, (t) => [
  uniqueIndex("match_queue_one_pending").on(t.subjectKind, t.subjectId).where(sql`${t.doneAt} is null`),
  check("match_queue_kind_check", sql`${t.subjectKind} in ('posting', 'profile')`),
]);

export const matchPushLogTable = pgTable("match_push_log", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  /** 'candidate': recipient = user id, subject = posting id. 'posting': recipient = posting id, subject = profile id. */
  audience: text("audience").notNull(),
  recipientId: bigint("recipient_id", { mode: "number" }).notNull(),
  subjectId: bigint("subject_id", { mode: "number" }).notNull(),
  tier: text("tier").notNull(),
  reasons: text("reasons").array().notNull().default(sql`'{}'::text[]`),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  notifiedAt: timestamp("notified_at", { withTimezone: true }),
  emailedAt: timestamp("emailed_at", { withTimezone: true }),
}, (t) => [
  uniqueIndex("match_push_log_pair").on(t.audience, t.recipientId, t.subjectId),
  index("match_push_log_pending").on(t.audience, t.recipientId).where(sql`${t.notifiedAt} is null or ${t.emailedAt} is null`),
]);

export const notificationPreferencesTable = pgTable("notification_preferences", {
  userId: bigint("user_id", { mode: "number" }).primaryKey().references(() => usersTable.id, { onDelete: "cascade" }),
  jobMatches: text("job_matches").notNull().default("instant"),
  jobMatchEmail: boolean("job_match_email").notNull().default(true),
  candidateMatches: text("candidate_matches").notNull().default("daily"),
  /** E-mail for interviews, messages, results and approvals (0039). */
  importantEmail: boolean("important_email").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

/** An employer asking a well-matched candidate to apply to one posting. */
export const jobInvitationsTable = pgTable("job_invitations", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  publicId: uuid("public_id").notNull().defaultRandom().unique(),
  jobPostingId: bigint("job_posting_id", { mode: "number" }).notNull().references(() => jobPostingsTable.id, { onDelete: "cascade" }),
  profileId: bigint("profile_id", { mode: "number" }).notNull().references(() => candidateProfilesTable.id, { onDelete: "cascade" }),
  invitedBy: bigint("invited_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  message: text("message"),
  status: text("status").notNull().default("sent"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  answeredAt: timestamp("answered_at", { withTimezone: true }),
}, (t) => [
  unique("job_invitations_posting_profile").on(t.jobPostingId, t.profileId),
  index("job_invitations_profile").on(t.profileId, t.createdAt.desc()),
  check("job_invitations_status_check", sql`${t.status} in ('sent', 'applied', 'declined')`),
]);
