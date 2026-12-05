import { integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const admissionInquiriesTable = pgTable("admission_inquiries", {
  id: serial("id").primaryKey(),
  schoolId: integer("school_id").notNull(),
  seasonId: integer("season_id").notNull(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email"),
  interest: text("interest"),
  note: text("note"),
  status: text("status").notNull().default("new"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});