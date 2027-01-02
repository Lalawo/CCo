import { pgTable, text, serial, integer, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const schoolsTable = pgTable("schools", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").unique(),
  region: text("region"),
  taxCode: text("tax_code"),
  province: text("province").notNull(),
  address: text("address"),
  website: text("website"),
  logo: text("logo"),
  /** Ảnh khuôn viên trường, hiện dưới logo trên thẻ trường. */
  coverImage: text("cover_image"),
  description: text("description").notNull(),
  type: text("type").notNull(),
  ownership: text("ownership"),
  /** Lĩnh vực đào tạo chính, suy ra từ tên trường. Null: chưa phân loại. */
  trainingField: text("training_field"),
  establishedYear: text("established_year"),
  studentCount: integer("student_count"),
  studentCountNote: text("student_count_note"),
  contactName: text("contact_name"),
  contactPhone: text("contact_phone"),
  faculties: text("faculties"),
  businessPartnerships: text("business_partnerships"),
  verificationSource: text("verification_source"),
  verificationDate: text("verification_date"),
  verificationLevel: text("verification_level"),
  profileVerificationStatus: text("profile_verification_status").notNull().default("unverified"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertSchoolSchema = createInsertSchema(schoolsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertSchool = z.infer<typeof insertSchoolSchema>;
export type School = typeof schoolsTable.$inferSelect;
