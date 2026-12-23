/** Sharing postings to a Facebook Page and to Facebook groups. DDL: `lib/db/drizzle/0015_social_distribution.sql`, `0016_page_drafts.sql`. */
import { bigint, bigserial, boolean, date, integer, pgTable, primaryKey, serial, smallint, text, timestamp } from "drizzle-orm/pg-core";
import { jobPostingsTable } from "./recruitment";

const createdAt = () => timestamp("created_at", { withTimezone: true }).notNull().defaultNow();
const updatedAt = () => timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date());

/** Empty arrays mean "no restriction". */
export const socialGroupsTable = pgTable("social_groups", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url").notNull().unique(),
  provinceIds: smallint("province_ids").array().notNull().default([]),
  areaKeywords: text("area_keywords").array().notNull().default([]),
  functionIds: integer("function_ids").array().notNull().default([]),
  kinds: text("kinds").array().notNull().default([]),
  dailyLimit: smallint("daily_limit").notNull().default(5),
  active: boolean("active").notNull().default(true),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

/** One row per posting and destination; a null group is the Page. Unique on (posting, coalesce(group, 0)). */
export const socialSharesTable = pgTable("social_shares", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  jobPostingId: bigint("job_posting_id", { mode: "number" }).notNull().references(() => jobPostingsTable.id, { onDelete: "cascade" }),
  groupId: integer("group_id").references(() => socialGroupsTable.id, { onDelete: "cascade" }),
  status: text("status").notNull(),
  /** Page only: the text the admin picked, without the link, footer and hashtags. Null means the standard text. */
  message: text("message"),
  externalId: text("external_id"),
  error: text("error"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const socialSettingsTable = pgTable("social_settings", {
  id: smallint("id").primaryKey().default(1),
  /** Prepare the three AI versions for new postings without being asked. */
  autoDraft: boolean("auto_draft").notNull().default(true),
  /** Facebook refused the token: scheduled posts wait until the connection works again. */
  pagePaused: boolean("page_paused").notNull().default(false),
  pageDailyLimit: smallint("page_daily_limit").notNull().default(8),
  pageGapMinutes: smallint("page_gap_minutes").notNull().default(60),
  footer: text("footer"),
  lastError: text("last_error"),
  aiError: text("ai_error"),
  aiErrorAt: timestamp("ai_error_at", { withTimezone: true }),
  updatedAt: updatedAt(),
});

/** Three AI versions of a Page post, waiting for the admin to pick one. */
export const socialPageDraftsTable = pgTable("social_page_drafts", {
  jobPostingId: bigint("job_posting_id", { mode: "number" }).primaryKey().references(() => jobPostingsTable.id, { onDelete: "cascade" }),
  variants: text("variants").array().notNull().default([]),
  error: text("error"),
  attempts: smallint("attempts").notNull().default(0),
  claimedAt: timestamp("claimed_at", { withTimezone: true }),
  generatedAt: timestamp("generated_at", { withTimezone: true }),
  createdAt: createdAt(),
});

export const socialVisitsTable = pgTable("social_visits", {
  day: date("day").notNull(),
  jobPostingId: bigint("job_posting_id", { mode: "number" }).notNull().references(() => jobPostingsTable.id, { onDelete: "cascade" }),
  source: text("source").notNull(),
  visits: integer("visits").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.day, t.jobPostingId, t.source] })]);
