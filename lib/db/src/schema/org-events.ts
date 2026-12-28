/**
 * Sự kiện do doanh nghiệp hoặc nhà trường tổ chức và người đăng ký tham dự.
 * The physical DDL lives in `lib/db/drizzle/0031_organization_events.sql`.
 */
import { sql } from "drizzle-orm";
import { bigint, bigserial, check, index, integer, pgTable, smallint, text, timestamp, unique, uuid } from "drizzle-orm/pg-core";
import { companiesTable } from "./companies";
import { provincesTable, usersTable } from "./recruitment";
import { schoolsTable } from "./schools";

export const ORG_EVENT_TYPES = ["job_fair", "career_talk", "workshop", "admission", "internship", "open_day", "other"] as const;
export const ORG_EVENT_MODES = ["onsite", "online", "hybrid"] as const;
export const ORG_EVENT_STATUSES = ["draft", "pending_review", "published", "cancelled", "rejected"] as const;

export const orgEventsTable = pgTable("org_events", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  publicId: uuid("public_id").notNull().defaultRandom().unique(),
  slug: text("slug").notNull().unique(),
  /** Exactly one of companyId and schoolId is set. */
  companyId: integer("company_id").references(() => companiesTable.id, { onDelete: "cascade" }),
  schoolId: integer("school_id").references(() => schoolsTable.id, { onDelete: "cascade" }),
  createdBy: bigint("created_by", { mode: "number" }).references(() => usersTable.id, { onDelete: "set null" }),
  title: text("title").notNull(),
  eventType: text("event_type").$type<(typeof ORG_EVENT_TYPES)[number]>().notNull(),
  mode: text("mode").$type<(typeof ORG_EVENT_MODES)[number]>().notNull().default("onsite"),
  provinceId: smallint("province_id").references(() => provincesTable.id),
  address: text("address"),
  onlineUrl: text("online_url"),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  registrationDeadline: timestamp("registration_deadline", { withTimezone: true }),
  capacity: integer("capacity"),
  description: text("description").notNull(),
  coverImage: text("cover_image"),
  status: text("status").$type<(typeof ORG_EVENT_STATUSES)[number]>().notNull().default("draft"),
  moderationNote: text("moderation_note"),
  moderatedAt: timestamp("moderated_at", { withTimezone: true }),
  publishedAt: timestamp("published_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
  deletedAt: timestamp("deleted_at", { withTimezone: true }),
}, (t) => [
  index("org_events_public").on(t.startsAt).where(sql`${t.status} = 'published' and ${t.deletedAt} is null`),
  index("org_events_company").on(t.companyId, t.startsAt.desc()).where(sql`${t.companyId} is not null`),
  index("org_events_school").on(t.schoolId, t.startsAt.desc()).where(sql`${t.schoolId} is not null`),
  index("org_events_pending").on(t.createdAt).where(sql`${t.status} = 'pending_review' and ${t.deletedAt} is null`),
  check("org_events_owner_check", sql`(${t.companyId} is null) <> (${t.schoolId} is null)`),
  check("org_events_type_check", sql`${t.eventType} in ('job_fair', 'career_talk', 'workshop', 'admission', 'internship', 'open_day', 'other')`),
  check("org_events_mode_check", sql`${t.mode} in ('onsite', 'online', 'hybrid')`),
  check("org_events_status_check", sql`${t.status} in ('draft', 'pending_review', 'published', 'cancelled', 'rejected')`),
  check("org_events_time_check", sql`${t.endsAt} > ${t.startsAt}`),
  check("org_events_capacity_check", sql`${t.capacity} is null or ${t.capacity} > 0`),
]);
export type OrgEvent = typeof orgEventsTable.$inferSelect;

export const orgEventRegistrationsTable = pgTable("org_event_registrations", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  eventId: bigint("event_id", { mode: "number" }).notNull().references(() => orgEventsTable.id, { onDelete: "cascade" }),
  userId: bigint("user_id", { mode: "number" }).notNull().references(() => usersTable.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  email: text("email").notNull(),
  phone: text("phone"),
  note: text("note"),
  /** Marked by the organiser at the door. Empty: not marked, which is not the same as absent until somebody of the event is marked. */
  attendedAt: timestamp("attended_at", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [
  unique("org_event_registrations_once").on(t.eventId, t.userId),
  index("org_event_registrations_user").on(t.userId, t.createdAt.desc()),
]);
