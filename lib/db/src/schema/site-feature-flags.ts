import { boolean, pgTable, text, timestamp } from "drizzle-orm/pg-core";

export const siteFeatureFlagsTable = pgTable("site_feature_flags", {
  key: text("key").primaryKey(),
  enabled: boolean("enabled").notNull().default(true),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});