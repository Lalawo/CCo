import { pgTable, text, serial, integer, timestamp, date, smallint, bigint } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { schoolsTable } from "./schools";
import { facultiesTable } from "./faculties";

export const studentsTable = pgTable("students", {
  id: serial("id").primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  facultyId: integer("faculty_id").references(() => facultiesTable.id),
  studentCode: text("student_code").notNull(),
  fullName: text("full_name").notNull(),
  email: text("email").notNull().unique(),
  major: text("major").notNull(),
  gpa: text("gpa"),
  graduationYear: integer("graduation_year"),
  /** 0009: dữ liệu học tập trường cung cấp, dùng để kiểm tra điều kiện thực tập. */
  dateOfBirth: date("date_of_birth", { mode: "string" }),
  creditsEarned: smallint("credits_earned"),
  academicYearNo: smallint("academic_year_no"),
  status: text("status").notNull().default("active"),
  /** 0011: lời mời kích hoạt tài khoản và tài khoản đã nối (ADS-14). */
  inviteSentAt: timestamp("invite_sent_at", { withTimezone: true }),
  activatedUserId: bigint("activated_user_id", { mode: "number" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export const insertStudentSchema = createInsertSchema(studentsTable).omit({ id: true, createdAt: true, updatedAt: true });
export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = typeof studentsTable.$inferSelect;
