import { date, integer, numeric, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { schoolUnitsTable } from "./school-structure";
import { schoolsTable } from "./schools";
import { studentsTable } from "./students";

export const coursesTable = pgTable("courses", {
  id: uuid("id").defaultRandom().primaryKey(),
  schoolId: integer("school_id").notNull().references(() => schoolsTable.id),
  courseCode: text("course_code").notNull(),
  courseName: text("course_name").notNull(),
  credits: integer("credits").notNull(),
  unitId: uuid("unit_id").references(() => schoolUnitsTable.id),
  status: text("status").notNull().default("active"),
}, table => [uniqueIndex("courses_school_code").on(table.schoolId, table.courseCode)]);

export const courseRegistrationsTable = pgTable("course_registrations", {
  id: uuid("id").defaultRandom().primaryKey(),
  studentId: integer("student_id").notNull().references(() => studentsTable.id),
  courseId: uuid("course_id").notNull().references(() => coursesTable.id),
  semester: text("semester").notNull(),
  academicYear: integer("academic_year").notNull(),
  attemptNo: integer("attempt_no").notNull().default(1),
  status: text("status").notNull().default("registered"),
}, table => [uniqueIndex("course_registrations_attempt").on(table.studentId, table.courseId, table.academicYear, table.semester, table.attemptNo)]);

export const gradesTable = pgTable("grades", {
  id: uuid("id").defaultRandom().primaryKey(),
  courseRegistrationId: uuid("course_registration_id").notNull().unique().references(() => courseRegistrationsTable.id),
  attendanceScore: numeric("attendance_score", { precision: 5, scale: 2 }),
  midtermScore: numeric("midterm_score", { precision: 5, scale: 2 }),
  finalScore: numeric("final_score", { precision: 5, scale: 2 }),
  totalScore: numeric("total_score", { precision: 5, scale: 2 }),
  letterGrade: text("letter_grade"),
  passed: text("passed"),
  gradedAt: timestamp("graded_at", { withTimezone: true }),
});

export const studentStatusHistoryTable = pgTable("student_status_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  studentId: integer("student_id").notNull().references(() => studentsTable.id),
  oldStatus: text("old_status"),
  newStatus: text("new_status").notNull(),
  effectiveAt: timestamp("effective_at", { withTimezone: true }).notNull(),
  reason: text("reason"),
  createdBy: text("created_by"),
});

export const tuitionTable = pgTable("tuition", {
  id: uuid("id").defaultRandom().primaryKey(),
  studentId: integer("student_id").notNull().references(() => studentsTable.id),
  academicYear: integer("academic_year").notNull(),
  semester: text("semester").notNull(),
  amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
  paidAmount: numeric("paid_amount", { precision: 14, scale: 2 }).notNull().default("0"),
  status: text("status").notNull().default("unpaid"),
  dueDate: date("due_date", { mode: "string" }),
  paidAt: timestamp("paid_at", { withTimezone: true }),
}, table => [uniqueIndex("tuition_student_period").on(table.studentId, table.academicYear, table.semester)]);

export const insertCourseSchema = createInsertSchema(coursesTable).omit({ id: true });
export const insertCourseRegistrationSchema = createInsertSchema(courseRegistrationsTable).omit({ id: true });
export const insertGradeSchema = createInsertSchema(gradesTable).omit({ id: true });
export const insertStudentStatusHistorySchema = createInsertSchema(studentStatusHistoryTable).omit({ id: true });
export const insertTuitionSchema = createInsertSchema(tuitionTable).omit({ id: true });
export type InsertCourse = z.infer<typeof insertCourseSchema>;
export type Course = typeof coursesTable.$inferSelect;
export type InsertCourseRegistration = z.infer<typeof insertCourseRegistrationSchema>;
export type CourseRegistration = typeof courseRegistrationsTable.$inferSelect;
export type InsertGrade = z.infer<typeof insertGradeSchema>;
export type Grade = typeof gradesTable.$inferSelect;
export type InsertStudentStatusHistory = z.infer<typeof insertStudentStatusHistorySchema>;
export type StudentStatusHistory = typeof studentStatusHistoryTable.$inferSelect;
export type InsertTuition = z.infer<typeof insertTuitionSchema>;
export type Tuition = typeof tuitionTable.$inferSelect;