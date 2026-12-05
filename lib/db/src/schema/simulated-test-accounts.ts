import { boolean, integer, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

export const simulatedTestAccountsTable = pgTable("simulated_test_accounts", {
  id: serial("id").primaryKey(),
  email: text("email").notNull().unique(),
  fullName: text("full_name").notNull(),
  role: text("role").notNull(),
  profileType: text("profile_type").notNull(),
  profileId: integer("profile_id").notNull(),
  schoolId: integer("school_id"),
  active: boolean("active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});