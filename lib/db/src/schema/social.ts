/** Sharing postings to a Facebook Page and to Facebook groups. DDL: `lib/db/drizzle/0015_social_distribution.sql`. */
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
  externalId: text("external_id"),
  error: text("error"),
  createdAt: createdAt(),
  updatedAt: updatedAt(),
});

export const socialSettingsTable = pgTable("social_settings", {
  id: smallint("id").primaryKey().default(1),
  autoPage: boolean("auto_page").notNull().default(false),
  pageDailyLimit: smallint("page_daily_limit").notNull().default(8),
  pageGapMinutes: smallint("page_gap_minutes").notNull().default(60),
  footer: text("footer"),
  lastError: text("last_error"),
  updatedAt: updatedAt(),
});

export const socialVisitsTable = pgTable("social_visits", {
  day: date("day").notNull(),
  jobPostingId: bigint("job_posting_id", { mode: "number" }).notNull().references(() => jobPostingsTable.id, { onDelete: "cascade" }),
  source: text("source").notNull(),
  visits: integer("visits").notNull().default(0),
}, (t) => [primaryKey({ columns: [t.day, t.jobPostingId, t.source] })]);
