import { Router, type IRouter } from "express";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import { z } from "zod/v4";
import {
  ApproveSchoolForDevelopmentBody,
  ApproveSchoolForDevelopmentResponse,
} from "@workspace/api-zod";
import {
  db, admissionCandidatesTable, admissionApplicationsTable, applicationChoicesTable,
  admissionResultsTable, enrollmentsTable, admissionCyclesTable, admissionMethodsTable,
  admissionCohortsTable, admissionQuotasTable, programsTable, schoolUnitsTable, schoolAdvisorsTable, classesTable, coursesTable,
  studentPlacementsTable, auditLogsTable, schoolMembershipsTable, schoolsTable, tuitionTable,
  courseRegistrationsTable, gradesTable, studentsTable, studentStatusHistoryTable,
} from "@workspace/db";
import { requireEducationAccess, type EducationRole } from "../middlewares/educationAccess";
import { hasCandidateSchoolEvidence } from "../lib/candidateSchoolEvidence";
import { inviteNewStudent } from "../recruitment/admissions-routes";

const router: IRouter = Router();
const uuid = z.string().uuid();
const idParams = z.object({ schoolId: z.coerce.number().int().positive() });
const entityParams = idParams.extend({ candidateId: uuid });
const appParams = idParams.extend({ applicationId: uuid });
const choiceParams = idParams.extend({ choiceId: uuid });
const resultParams = idParams.extend({ resultId: uuid });
const enrollmentParams = idParams.extend({ enrollmentId: uuid });
const studentParams = idParams.extend({ studentId: z.coerce.number().int().positive() });

const candidateBody = z.object({
  candidateCode: z.string().min(1).max(80), fullName: z.string().min(1).max(200),
  nationalIdHash: z.string().max(200).optional(), dateOfBirth: z.string().optional(),
  gender: z.string().max(40).optional(), phone: z.string().max(40).optional(),
  email: z.string().email().optional(), highSchool: z.string().max(200).optional(),
  graduationYear: z.number().int().optional(), status: z.string().max(40).optional(),
});
const applicationBody = z.object({
  candidateId: uuid, admissionCycleId: uuid, applicationCode: z.string().min(1).max(80),
  submittedAt: z.coerce.date().optional(), status: z.string().max(40).optional(),
});
const choiceBody = z.object({
  preferenceNo: z.number().int().positive(), programId: uuid, methodId: uuid,
  combinationCode: z.string().max(80).optional(), score: z.union([z.number(), z.string()]).optional(),
  status: z.string().max(40).optional(),
});
const resultBody = z.object({
  result: z.string().min(1).max(40), admissionScore: z.union([z.number(), z.string()]).optional(),
  rank: z.number().int().optional(), decisionAt: z.coerce.date().optional(), source: z.string().max(100).optional(),
});
const enrollmentBody = z.object({
  enrollmentCode: z.string().min(1).max(80), programId: uuid, cohortId: uuid.optional(),
  enrolledAt: z.coerce.date().optional(), enrollmentStatus: z.string().max(40).optional(),
});
const studentBody = z.object({
  studentCode: z.string().min(1).max(80), email: z.string().email(), major: z.string().min(1).max(200),
  facultyId: z.number().int().positive().optional(),
  graduationYear: z.number().int().optional(),
});
const cohortBody = z.object({ cohortCode: z.string().min(1), admissionYear: z.number().int(), programId: uuid, name: z.string().min(1) });
const advisorBody = z.object({ advisorCode: z.string().min(1), fullName: z.string().min(1), status: z.string().optional() });
const classBody = z.object({ cohortId: uuid, classCode: z.string().min(1), className: z.string().min(1), advisorId: uuid.optional(), status: z.string().optional() });
const courseBody = z.object({ courseCode: z.string().min(1), courseName: z.string().min(1), credits: z.number().int().positive(), unitId: uuid.optional(), status: z.string().optional() });
const registrationBody = z.object({ studentId: z.number().int().positive(), courseId: uuid, semester: z.string().min(1), academicYear: z.number().int(), attemptNo: z.number().int().positive().optional(), status: z.string().optional() });
const gradeBody = z.object({ courseRegistrationId: uuid, attendanceScore: z.union([z.number(), z.string()]).optional(), midtermScore: z.union([z.number(), z.string()]).optional(), finalScore: z.union([z.number(), z.string()]).optional(), totalScore: z.union([z.number(), z.string()]).optional(), letterGrade: z.string().max(10).optional(), passed: z.string().max(20).optional(), gradedAt: z.coerce.date().optional() });
const tuitionBody = z.object({ academicYear: z.number().int(), semester: z.string().min(1), amount: z.coerce.number().nonnegative(), paidAmount: z.coerce.number().nonnegative().default(0), status: z.string().optional(), dueDate: z.string().optional(), paidAt: z.coerce.date().optional() });
const statusBody = z.object({ newStatus: z.string().min(1), effectiveAt: z.coerce.date().optional(), reason: z.string().max(500).optional() });

const access = (roles: EducationRole[]) => async (req: any, res: any) => {
  const parsed = idParams.safeParse(req.params);
  if (!parsed.success) { res.status(400).json({ error: "Mã trường không hợp lệ." }); return null; }
  return requireEducationAccess(req, res, parsed.data.schoolId, roles);
};
const parse = <T extends z.ZodType>(schema: T, value: unknown, res: any): z.output<T> | null => {
  const p = schema.safeParse(value);
  if (!p.success) { res.status(400).json({ error: p.error.message }); return null; }
  return p.data;
};
const admissionRoles: EducationRole[] = ["SUPER_ADMIN", "SYSTEM_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER"];
const academicRoles: EducationRole[] = ["SUPER_ADMIN", "SYSTEM_ADMIN", "SCHOOL_ADMIN", "ACADEMIC_OFFICER"];
const viewRoles: EducationRole[] = [...academicRoles, "ADMISSION_OFFICER", "VIEWER"];
const financeViewRoles: EducationRole[] = ["SUPER_ADMIN", "SYSTEM_ADMIN", "SCHOOL_ADMIN", "FINANCE_OFFICER", "VIEWER"];
async function audit(executor: any, schoolId: number, actorUserId: string, entityType: string, entityId: string, action: string) {
  await executor.insert(auditLogsTable).values({ schoolId, actorUserId, entityType, entityId, action });
}

router.post("/education/schools/:schoolId/candidates", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); const auth = p ? await access(admissionRoles)(req, res) : null; if (!p || !auth) return;
  const body = parse(candidateBody, req.body, res); if (!body) return;
  const [row] = await db.transaction(async tx => { const [created] = await tx.insert(admissionCandidatesTable).values(body).returning(); await audit(tx, p.schoolId, auth.userId, "candidate", created.id, "created"); return [created]; });
  res.status(201).json(row);
});

router.get("/education/schools/:schoolId/candidates", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  const rows = await db.select({ candidate: admissionCandidatesTable }).from(admissionCandidatesTable)
    .innerJoin(admissionApplicationsTable, eq(admissionApplicationsTable.candidateId, admissionCandidatesTable.id))
    .innerJoin(admissionCyclesTable, and(eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id), eq(admissionCyclesTable.schoolId, p.schoolId)));
  const unique = [...new Map(rows.map(r => [r.candidate.id, r.candidate])).values()];
  res.json(unique);
});

router.post("/education/schools/:schoolId/applications", async (req, res): Promise<void> => {
  const path = parse(idParams, req.params, res); const auth = path ? await access(admissionRoles)(req, res) : null; if (!path || !auth) return;
  const body = parse(applicationBody, req.body, res); if (!body) return;
  const p = { ...body, schoolId: path.schoolId };
  const [cycle] = await db.select().from(admissionCyclesTable).where(and(eq(admissionCyclesTable.id, p.admissionCycleId), eq(admissionCyclesTable.schoolId, p.schoolId)));
  if (!cycle) { res.status(404).json({ error: "Không tìm thấy chu kỳ tuyển sinh của trường." }); return; }

  let creationAudits: Array<{
    schoolId: number | null;
    entityType: string;
    entityId: string;
    action: string;
  }> = [];
  let existingRelations: Array<{ schoolId: number; candidateId: string }> = [];
  if (auth.role !== "SYSTEM_ADMIN" && auth.role !== "SUPER_ADMIN") {
    [creationAudits, existingRelations] = await Promise.all([
      db.select({
        schoolId: auditLogsTable.schoolId,
        entityType: auditLogsTable.entityType,
        entityId: auditLogsTable.entityId,
        action: auditLogsTable.action,
      }).from(auditLogsTable).where(and(
        eq(auditLogsTable.schoolId, p.schoolId),
        eq(auditLogsTable.entityType, "candidate"),
        eq(auditLogsTable.entityId, p.candidateId),
        eq(auditLogsTable.action, "created"),
      )),
      db.select({
        schoolId: admissionCyclesTable.schoolId,
        candidateId: admissionApplicationsTable.candidateId,
      }).from(admissionApplicationsTable)
        .innerJoin(admissionCyclesTable, eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id))
        .where(and(
          eq(admissionApplicationsTable.candidateId, p.candidateId),
          eq(admissionCyclesTable.schoolId, p.schoolId),
        ))
        .limit(1),
    ]);
  }
  if (!hasCandidateSchoolEvidence({
    schoolId: p.schoolId,
    candidateId: p.candidateId,
    role: auth.role,
    creationAudits,
    existingRelations,
  })) {
    res.status(403).json({ error: "Ứng viên chưa có quan hệ được xác minh với trường này." });
    return;
  }

  const [candidate] = await db.select().from(admissionCandidatesTable).where(eq(admissionCandidatesTable.id, p.candidateId));
  if (!candidate) { res.status(404).json({ error: "Không tìm thấy ứng viên." }); return; }
  const [row] = await db.transaction(async tx => { const [created] = await tx.insert(admissionApplicationsTable).values({ candidateId: p.candidateId, admissionCycleId: p.admissionCycleId, applicationCode: p.applicationCode, submittedAt: p.submittedAt, status: p.status }).returning(); await audit(tx, p.schoolId, auth.userId, "application", created.id, "created"); return [created]; });
  res.status(201).json(row);
});

router.get("/education/schools/:schoolId/applications", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  const rows = await db.select({ application: admissionApplicationsTable }).from(admissionApplicationsTable)
    .innerJoin(admissionCyclesTable, and(eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id), eq(admissionCyclesTable.schoolId, p.schoolId)));
  res.json(rows.map(r => r.application));
});

router.post("/education/schools/:schoolId/applications/:applicationId/choices", async (req, res): Promise<void> => {
  const p = parse(appParams, req.params, res); const auth = p ? await access(admissionRoles)(req, res) : null; if (!p || !auth) return;
  const body = parse(choiceBody, req.body, res); if (!body) return;
  const [app] = await db.select({ application: admissionApplicationsTable, cycle: admissionCyclesTable }).from(admissionApplicationsTable)
    .innerJoin(admissionCyclesTable, eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id))
    .where(and(eq(admissionApplicationsTable.id, p.applicationId), eq(admissionCyclesTable.schoolId, p.schoolId)));
  const [method] = await db.select().from(admissionMethodsTable).where(and(eq(admissionMethodsTable.id, body.methodId), eq(admissionMethodsTable.admissionCycleId, app?.cycle.id ?? "")));
  const [program] = await db.select().from(programsTable).where(and(eq(programsTable.id, body.programId), eq(programsTable.schoolId, p.schoolId)));
  const [quota] = app && program ? await db.select().from(admissionQuotasTable).where(and(eq(admissionQuotasTable.admissionCycleId, app.cycle.id), eq(admissionQuotasTable.programId, program.id), eq(admissionQuotasTable.methodId, body.methodId))) : [];
  if (!app || !method || !program || !quota) { res.status(400).json({ error: "Lựa chọn không thuộc chu kỳ/trường hoặc không tương thích phương thức." }); return; }
  const [row] = await db.transaction(async tx => { const [created] = await tx.insert(applicationChoicesTable).values({ ...body, score: body.score == null ? undefined : String(body.score), applicationId: p.applicationId }).returning(); await audit(tx, p.schoolId, auth.userId, "choice", created.id, "created"); return [created]; });
  res.status(201).json(row);
});

router.post("/education/schools/:schoolId/choices/:choiceId/results", async (req, res): Promise<void> => {
  const p = parse(choiceParams, req.params, res); const auth = p ? await access(admissionRoles)(req, res) : null; if (!p || !auth) return;
  const body = parse(resultBody, req.body, res); if (!body) return;
  const [choice] = await db.select({ choice: applicationChoicesTable }).from(applicationChoicesTable)
    .innerJoin(admissionApplicationsTable, eq(applicationChoicesTable.applicationId, admissionApplicationsTable.id))
    .innerJoin(admissionCyclesTable, and(eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id), eq(admissionCyclesTable.schoolId, p.schoolId)))
    .where(eq(applicationChoicesTable.id, p.choiceId));
  if (!choice) { res.status(404).json({ error: "Lựa chọn không thuộc trường." }); return; }
  if (!["admitted", "rejected", "pending"].includes(body.result.toLowerCase())) { res.status(400).json({ error: "Kết quả không hợp lệ." }); return; }
  const row = await db.transaction(async tx => {
    const [created] = await tx.insert(admissionResultsTable).values({ ...body, admissionScore: body.admissionScore == null ? undefined : String(body.admissionScore), applicationChoiceId: p.choiceId }).returning();
    await audit(tx, p.schoolId, auth.userId, "admission_result", created.id, "created");
    return [created];
  });
  res.status(201).json(row);
});

router.post("/education/schools/:schoolId/results/:resultId/enrollments", async (req, res): Promise<void> => {
  const p = parse(resultParams, req.params, res); const auth = p ? await access(admissionRoles)(req, res) : null; if (!p || !auth) return;
  const body = parse(enrollmentBody, req.body, res); if (!body) return;
  const [found] = await db.select({ result: admissionResultsTable, choice: applicationChoicesTable, cycle: admissionCyclesTable }).from(admissionResultsTable)
    .innerJoin(applicationChoicesTable, eq(admissionResultsTable.applicationChoiceId, applicationChoicesTable.id))
    .innerJoin(admissionApplicationsTable, eq(applicationChoicesTable.applicationId, admissionApplicationsTable.id))
    .innerJoin(admissionCyclesTable, and(eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id), eq(admissionCyclesTable.schoolId, p.schoolId)))
    .where(eq(admissionResultsTable.id, p.resultId));
  const [program] = await db.select().from(programsTable).where(and(eq(programsTable.id, body.programId), eq(programsTable.schoolId, p.schoolId)));
  const [cohort] = body.cohortId ? await db.select().from(admissionCohortsTable).where(and(eq(admissionCohortsTable.id, body.cohortId), eq(admissionCohortsTable.schoolId, p.schoolId), eq(admissionCohortsTable.programId, body.programId))) : [null];
  if (!found || found.result.result.toLowerCase() !== "admitted" || found.choice.programId !== body.programId || !program || (body.cohortId && !cohort)) { res.status(400).json({ error: "Chỉ kết quả trúng tuyển hợp lệ mới được ghi danh." }); return; }
  const row = await db.transaction(async tx => {
    const existing = (await tx.select().from(enrollmentsTable).where(eq(enrollmentsTable.admissionResultId, p.resultId)).for("update"))[0];
    if (existing) return existing;
    const [created] = await tx.insert(enrollmentsTable).values({ ...body, admissionResultId: p.resultId }).returning();
    await audit(tx, p.schoolId, auth.userId, "enrollment", created.id, "created");
    return created;
  });
  res.status(201).json(row);
});

router.post("/education/schools/:schoolId/enrollments/:enrollmentId/create-student", async (req, res): Promise<void> => {
  const p = parse(enrollmentParams, req.params, res); const auth = p ? await access(admissionRoles)(req, res) : null; if (!p || !auth) return;
  const body = parse(studentBody, req.body, res); if (!body) return;
  const [enrollment] = await db.select({ enrollment: enrollmentsTable, cycle: admissionCyclesTable }).from(enrollmentsTable)
    .innerJoin(admissionResultsTable, eq(enrollmentsTable.admissionResultId, admissionResultsTable.id))
    .innerJoin(applicationChoicesTable, eq(admissionResultsTable.applicationChoiceId, applicationChoicesTable.id))
    .innerJoin(admissionApplicationsTable, eq(applicationChoicesTable.applicationId, admissionApplicationsTable.id))
    .innerJoin(admissionCyclesTable, and(eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id), eq(admissionCyclesTable.schoolId, p.schoolId)))
    .where(eq(enrollmentsTable.id, p.enrollmentId));
  if (!enrollment) { res.status(404).json({ error: "Ghi danh không thuộc trường." }); return; }
  const result = await db.transaction(async tx => {
    if (enrollment.enrollment.studentId) return (await tx.select().from(studentsTable).where(eq(studentsTable.id, enrollment.enrollment.studentId)))[0];
    const locked = (await tx.select().from(enrollmentsTable).where(eq(enrollmentsTable.id, p.enrollmentId)).for("update"))[0];
    if (locked?.studentId) return (await tx.select().from(studentsTable).where(eq(studentsTable.id, locked.studentId)))[0];
    const [candidate] = await tx.select({ candidate: admissionCandidatesTable }).from(admissionCandidatesTable)
      .innerJoin(admissionApplicationsTable, eq(admissionApplicationsTable.candidateId, admissionCandidatesTable.id))
      .innerJoin(applicationChoicesTable, eq(applicationChoicesTable.applicationId, admissionApplicationsTable.id))
      .innerJoin(admissionResultsTable, eq(admissionResultsTable.applicationChoiceId, applicationChoicesTable.id))
      .where(eq(admissionResultsTable.id, enrollment.enrollment.admissionResultId));
    if (!candidate) throw new Error("Không tìm thấy ứng viên liên kết.");
    if (candidate.candidate.email && candidate.candidate.email.toLowerCase() !== body.email.toLowerCase()) throw new Error("Email không khớp ứng viên.");
    const duplicate = (await tx.select().from(studentsTable).where(and(eq(studentsTable.schoolId, p.schoolId), eq(studentsTable.email, body.email))))[0];
    if (duplicate) throw new Error("Email đã thuộc một sinh viên khác.");
    const student = (await tx.insert(studentsTable).values({ studentCode: body.studentCode, email: body.email, major: body.major, facultyId: body.facultyId, graduationYear: body.graduationYear, schoolId: p.schoolId, fullName: candidate.candidate.fullName }).returning())[0];
    await tx.update(enrollmentsTable).set({ studentId: student.id, enrollmentStatus: "enrolled", enrolledAt: new Date() }).where(eq(enrollmentsTable.id, p.enrollmentId));
    await tx.insert(studentPlacementsTable).values({ schoolId: p.schoolId, studentId: student.id, programId: enrollment.enrollment.programId, cohortId: enrollment.enrollment.cohortId });
    await audit(tx, p.schoolId, auth.userId, "student", String(student.id), "created_from_enrollment");
    return student;
  });
  // ADS-14: the new student gets an activation invite at the e-mail the school recorded.
  if (result) await inviteNewStudent(result.id).catch((err) => req.log?.error?.({ err }, "student invite failed"));
  res.status(200).json(result);
});

router.post("/education/schools/:schoolId/cohorts", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); const auth = p ? await access(academicRoles)(req, res) : null; if (!p || !auth) return;
  const body = parse(cohortBody, req.body, res); if (!body) return;
  const [program] = await db.select().from(programsTable).where(and(eq(programsTable.id, body.programId), eq(programsTable.schoolId, p.schoolId)));
  if (!program) { res.status(400).json({ error: "Chương trình không thuộc trường." }); return; }
  const [row] = await db.transaction(async tx => { const [created] = await tx.insert(admissionCohortsTable).values({ ...body, schoolId: p.schoolId }).returning(); await audit(tx, p.schoolId, auth.userId, "cohort", created.id, "created"); return [created]; });
  res.status(201).json(row);
});

router.post("/education/schools/:schoolId/classes", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); const auth = p ? await access(academicRoles)(req, res) : null; if (!p || !auth) return;
  const body = parse(classBody, req.body, res); if (!body) return;
  const [cohort] = await db.select().from(admissionCohortsTable).where(and(eq(admissionCohortsTable.id, body.cohortId), eq(admissionCohortsTable.schoolId, p.schoolId)));
  if (!cohort) { res.status(400).json({ error: "Khóa học không thuộc trường." }); return; }
  if (body.advisorId) {
    const [advisor] = await db.select().from(schoolAdvisorsTable).where(and(eq(schoolAdvisorsTable.id, body.advisorId), eq(schoolAdvisorsTable.schoolId, p.schoolId)));
    if (!advisor) { res.status(400).json({ error: "Cố vấn không thuộc trường." }); return; }
  }
  const [row] = await db.transaction(async tx => { const [created] = await tx.insert(classesTable).values({ ...body, schoolId: p.schoolId }).returning(); await audit(tx, p.schoolId, auth.userId, "class", created.id, "created"); return [created]; });
  res.status(201).json(row);
});

router.get("/education/schools/:schoolId/advisors", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  res.json(await db.select().from(schoolAdvisorsTable).where(eq(schoolAdvisorsTable.schoolId, p.schoolId)));
});

router.post("/education/schools/:schoolId/advisors", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); const auth = p ? await access(academicRoles)(req, res) : null; if (!p || !auth) return;
  const body = parse(advisorBody, req.body, res); if (!body) return;
  const [row] = await db.transaction(async tx => { const [created] = await tx.insert(schoolAdvisorsTable).values({ ...body, schoolId: p.schoolId }).returning(); await audit(tx, p.schoolId, auth.userId, "school_advisor", created.id, "CREATE"); return [created]; });
  res.status(201).json(row);
});

router.post("/education/schools/:schoolId/courses", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); const auth = p ? await access(academicRoles)(req, res) : null; if (!p || !auth) return;
  const body = parse(courseBody, req.body, res); if (!body) return;
  if (body.unitId) {
    const [unit] = await db.select().from(schoolUnitsTable).where(and(eq(schoolUnitsTable.id, body.unitId), eq(schoolUnitsTable.schoolId, p.schoolId)));
    if (!unit) { res.status(400).json({ error: "Đơn vị không thuộc trường." }); return; }
  }
  const [row] = await db.transaction(async tx => { const [created] = await tx.insert(coursesTable).values({ ...body, schoolId: p.schoolId }).returning(); await audit(tx, p.schoolId, auth.userId, "course", created.id, "created"); return [created]; });
  res.status(201).json(row);
});

router.post("/education/schools/:schoolId/registrations", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); const auth = p ? await access(academicRoles)(req, res) : null; if (!p || !auth) return;
  const body = parse(registrationBody, req.body, res); if (!body) return;
  const [[student], [course]] = await Promise.all([
    db.select().from(studentsTable).where(and(eq(studentsTable.id, body.studentId), eq(studentsTable.schoolId, p.schoolId))),
    db.select().from(coursesTable).where(and(eq(coursesTable.id, body.courseId), eq(coursesTable.schoolId, p.schoolId))),
  ]);
  if (!student || !course) { res.status(400).json({ error: "Sinh viên hoặc học phần không thuộc trường." }); return; }
  const [row] = await db.transaction(async tx => { const [created] = await tx.insert(courseRegistrationsTable).values(body).returning(); await audit(tx, p.schoolId, auth.userId, "registration", created.id, "created"); return [created]; });
  res.status(201).json(row);
});

router.post("/education/schools/:schoolId/grades", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); const auth = p ? await access(academicRoles)(req, res) : null; if (!p || !auth) return;
  const body = parse(gradeBody, req.body, res); if (!body) return;
  const [registration] = await db.select().from(courseRegistrationsTable)
    .innerJoin(studentsTable, and(eq(courseRegistrationsTable.studentId, studentsTable.id), eq(studentsTable.schoolId, p.schoolId)))
    .where(eq(courseRegistrationsTable.id, body.courseRegistrationId));
  if (!registration) { res.status(404).json({ error: "Đăng ký học phần không thuộc trường." }); return; }
  const row = await db.transaction(async tx => {
    const [created] = await tx.insert(gradesTable).values({ ...body, attendanceScore: body.attendanceScore == null ? undefined : String(body.attendanceScore), midtermScore: body.midtermScore == null ? undefined : String(body.midtermScore), finalScore: body.finalScore == null ? undefined : String(body.finalScore), totalScore: body.totalScore == null ? undefined : String(body.totalScore) }).returning();
    await audit(tx, p.schoolId, auth.userId, "grade", created.id, "created");
    return created;
  });
  res.status(201).json(row);
});

router.get("/education/schools/:schoolId/students", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  res.json(await db.select().from(studentsTable).where(eq(studentsTable.schoolId, p.schoolId)));
});

router.post("/education/schools/:schoolId/students/:studentId/placement", async (req, res): Promise<void> => {
  const p = parse(studentParams, req.params, res); const auth = p ? await access(academicRoles)(req, res) : null; if (!p || !auth) return;
  const body = parse(z.object({ programId: uuid, cohortId: uuid.optional(), classId: uuid.optional() }), req.body, res); if (!body) return;
  const [[student], [program]] = await Promise.all([
    db.select().from(studentsTable).where(and(eq(studentsTable.id, p.studentId), eq(studentsTable.schoolId, p.schoolId))),
    db.select().from(programsTable).where(and(eq(programsTable.id, body.programId), eq(programsTable.schoolId, p.schoolId))),
  ]);
  const [cohort] = body.cohortId ? await db.select().from(admissionCohortsTable).where(and(eq(admissionCohortsTable.id, body.cohortId), eq(admissionCohortsTable.schoolId, p.schoolId), eq(admissionCohortsTable.programId, body.programId))) : [null];
  const [klass] = body.classId ? await db.select().from(classesTable).where(and(eq(classesTable.id, body.classId), eq(classesTable.schoolId, p.schoolId), eq(classesTable.cohortId, body.cohortId ?? ""))) : [null];
  if (!student || !program || (body.cohortId && !cohort) || (body.classId && !klass)) { res.status(400).json({ error: "Phân lớp không thuộc trường hoặc không khớp chương trình." }); return; }
  const [row] = await db.transaction(async tx => { const [updated] = await tx.insert(studentPlacementsTable).values({ schoolId: p.schoolId, studentId: p.studentId, programId: body.programId, cohortId: body.cohortId, classId: body.classId }).onConflictDoUpdate({ target: studentPlacementsTable.studentId, set: { programId: body.programId, cohortId: body.cohortId, classId: body.classId, assignedAt: new Date() } }).returning(); await audit(tx, p.schoolId, auth.userId, "placement", updated.id, "upserted"); return [updated]; });
  res.status(201).json(row);
});

router.get(["/education/students/:studentId/timeline", "/students/:studentId/timeline"], async (req, res): Promise<void> => {
  if (!getAuth(req).userId) { res.status(401).json({ error: "Cần đăng nhập bằng tài khoản được cấp quyền." }); return; }
  const p = parse(z.object({ studentId: z.coerce.number().int().positive() }), req.params, res); if (!p) return;
  const [student] = await db.select().from(studentsTable).where(eq(studentsTable.id, p.studentId));
  if (!student) { res.status(404).json({ error: "Không tìm thấy sinh viên." }); return; }
  if (!await requireEducationAccess(req, res, student.schoolId, viewRoles)) return;
  const [statuses, registrations, admissions] = await Promise.all([
    db.select().from(studentStatusHistoryTable).where(eq(studentStatusHistoryTable.studentId, student.id)),
    db.select({ registration: courseRegistrationsTable, grade: gradesTable, course: coursesTable }).from(courseRegistrationsTable)
      .leftJoin(gradesTable, eq(gradesTable.courseRegistrationId, courseRegistrationsTable.id))
      .innerJoin(coursesTable, eq(coursesTable.id, courseRegistrationsTable.courseId))
      .where(and(eq(courseRegistrationsTable.studentId, student.id), eq(coursesTable.schoolId, student.schoolId))),
    db.select({ result: admissionResultsTable, choice: applicationChoicesTable, application: admissionApplicationsTable, candidate: admissionCandidatesTable, method: admissionMethodsTable, program: programsTable, enrollment: enrollmentsTable, cohort: admissionCohortsTable, klass: classesTable }).from(enrollmentsTable)
      .innerJoin(admissionResultsTable, eq(enrollmentsTable.admissionResultId, admissionResultsTable.id))
      .innerJoin(applicationChoicesTable, eq(admissionResultsTable.applicationChoiceId, applicationChoicesTable.id))
      .innerJoin(admissionApplicationsTable, eq(applicationChoicesTable.applicationId, admissionApplicationsTable.id))
      .innerJoin(admissionCandidatesTable, eq(admissionApplicationsTable.candidateId, admissionCandidatesTable.id))
      .innerJoin(admissionMethodsTable, eq(applicationChoicesTable.methodId, admissionMethodsTable.id))
      .innerJoin(programsTable, eq(applicationChoicesTable.programId, programsTable.id))
      .leftJoin(studentPlacementsTable, eq(studentPlacementsTable.studentId, enrollmentsTable.studentId))
      .leftJoin(admissionCohortsTable, eq(studentPlacementsTable.cohortId, admissionCohortsTable.id))
      .leftJoin(classesTable, eq(studentPlacementsTable.classId, classesTable.id))
      .where(and(eq(enrollmentsTable.studentId, student.id), eq(programsTable.schoolId, student.schoolId))),
  ]);
  const applicationIds = [...new Set(admissions.map(a => a.application.id))];
  const allChoices = applicationIds.length
    ? await db.select({
      choice: applicationChoicesTable, method: admissionMethodsTable,
      program: programsTable, result: admissionResultsTable,
    }).from(applicationChoicesTable)
      .innerJoin(admissionMethodsTable, eq(applicationChoicesTable.methodId, admissionMethodsTable.id))
      .innerJoin(programsTable, and(eq(applicationChoicesTable.programId, programsTable.id), eq(programsTable.schoolId, student.schoolId)))
      .leftJoin(admissionResultsTable, eq(admissionResultsTable.applicationChoiceId, applicationChoicesTable.id))
      .where(inArray(applicationChoicesTable.applicationId, applicationIds))
    : [];
  res.json({ studentId: student.id, schoolId: student.schoolId, events: [
    ...statuses.map(s => ({ type: "status", occurredAt: s.effectiveAt, data: { newStatus: s.newStatus, reason: s.reason } })),
    ...admissions.flatMap(a => [
      { type: "candidate", occurredAt: a.application.submittedAt, data: { candidateId: a.candidate.id } },
      { type: "application", occurredAt: a.application.submittedAt, data: { applicationId: a.application.id, status: a.application.status } },
      { type: "enrollment", occurredAt: a.enrollment.enrolledAt, data: { enrollmentId: a.enrollment.id, cohortId: a.cohort?.id ?? null, classId: a.klass?.id ?? null } },
    ]),
    ...allChoices.flatMap(c => [
      { type: "choice", occurredAt: admissions[0]?.application.submittedAt ?? null, data: { choiceId: c.choice.id, preferenceNo: c.choice.preferenceNo, methodId: c.method.id, methodName: c.method.methodName, programId: c.program.id, programName: c.program.programName } },
      ...(c.result ? [{ type: "result", occurredAt: c.result.decisionAt, data: { resultId: c.result.id, result: c.result.result, choiceId: c.choice.id, preferenceNo: c.choice.preferenceNo } }] : []),
    ]),
    ...registrations.map(r => ({ type: "course", occurredAt: r.grade?.gradedAt ?? null, data: { courseId: r.course.id, courseCode: r.course.courseCode, semester: r.registration.semester, academicYear: r.registration.academicYear, grade: r.grade?.letterGrade ?? null, passed: r.grade?.passed ?? null } })),
  ].sort((a, b) => String(a.occurredAt ?? "").localeCompare(String(b.occurredAt ?? ""))) });
});

router.get("/education/me/access", async (req, res): Promise<void> => {
  const userId = getAuth(req).userId;
  if (!userId) { res.status(401).json({ error: "Cần đăng nhập." }); return; }
  res.json(await db.select({ schoolId: schoolMembershipsTable.schoolId, role: schoolMembershipsTable.role })
    .from(schoolMembershipsTable).where(eq(schoolMembershipsTable.userId, userId)));
});

router.post("/education/me/dev-school-approval", async (req, res): Promise<void> => {
  if (process.env.NODE_ENV !== "development") {
    res.status(404).json({ error: "Tự duyệt trường chỉ khả dụng trong development." });
    return;
  }

  const userId = getAuth(req).userId;
  if (!userId) { res.status(401).json({ error: "Cần đăng nhập bằng phiên Clerk hợp lệ." }); return; }

  const body = ApproveSchoolForDevelopmentBody.safeParse(req.body);
  if (!body.success) { res.status(400).json({ error: "Mã trường không hợp lệ." }); return; }

  const [school] = await db.select({ id: schoolsTable.id, name: schoolsTable.name })
    .from(schoolsTable).where(eq(schoolsTable.id, body.data.schoolId)).limit(1);
  if (!school) { res.status(404).json({ error: "Không tìm thấy trường." }); return; }

  const memberships = await db.select({
    schoolId: schoolMembershipsTable.schoolId,
    role: schoolMembershipsTable.role,
  }).from(schoolMembershipsTable).where(eq(schoolMembershipsTable.userId, userId));
  if (memberships.some(membership => membership.schoolId !== school.id)) {
    res.status(409).json({ error: "Tài khoản đã được gán vào một trường khác." });
    return;
  }

  const alreadyApproved = memberships.some(
    membership => membership.schoolId === school.id && membership.role === "SCHOOL_ADMIN",
  );
  if (!alreadyApproved) {
    await db.transaction(async tx => {
      const [created] = await tx.insert(schoolMembershipsTable).values({
        userId,
        schoolId: school.id,
        role: "SCHOOL_ADMIN",
      }).onConflictDoNothing().returning({ id: schoolMembershipsTable.id });
      if (created) {
        await audit(tx, school.id, userId, "school_membership", userId, "DEV_AUTO_APPROVED");
      }
    });
  }

  res.json(ApproveSchoolForDevelopmentResponse.parse({
    approved: true,
    schoolId: school.id,
    schoolName: school.name,
    role: "SCHOOL_ADMIN",
  }));
});

router.get("/education/me/school", async (req, res): Promise<void> => {
  const userId = getAuth(req).userId;
  if (!userId) { res.status(401).json({ error: "Cần đăng nhập bằng tài khoản trường." }); return; }
  const memberships = await db.select({
    schoolId: schoolMembershipsTable.schoolId,
    role: schoolMembershipsTable.role,
    id: schoolsTable.id,
    name: schoolsTable.name,
    code: schoolsTable.code,
    province: schoolsTable.province,
    logo: schoolsTable.logo,
  }).from(schoolMembershipsTable)
    .innerJoin(schoolsTable, eq(schoolMembershipsTable.schoolId, schoolsTable.id))
    .where(eq(schoolMembershipsTable.userId, userId));
  const schoolIds = new Set(memberships.map(row => row.schoolId));
  if (schoolIds.size === 0) { res.status(403).json({ error: "Tài khoản chưa được gán cho trường nào. Liên hệ quản trị hệ thống để được cấp quyền." }); return; }
  if (schoolIds.size !== 1) { res.status(409).json({ error: "Tài khoản đang được gán nhiều trường; portal School Admin chỉ hỗ trợ một trường. Liên hệ quản trị để điều chỉnh quyền." }); return; }
  const first = memberships[0];
  res.json({
    schoolId: first.schoolId,
    roles: [...new Set(memberships.map(row => row.role))],
    school: { id: first.id, name: first.name, code: first.code, province: first.province, logo: first.logo },
  });
});

router.get("/education/schools/:schoolId/applications/:applicationId/detail", async (req, res): Promise<void> => {
  const p = parse(appParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  const [app] = await db.select({ application: admissionApplicationsTable, candidate: admissionCandidatesTable, cycle: admissionCyclesTable })
    .from(admissionApplicationsTable).innerJoin(admissionCandidatesTable, eq(admissionApplicationsTable.candidateId, admissionCandidatesTable.id))
    .innerJoin(admissionCyclesTable, and(eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id), eq(admissionCyclesTable.schoolId, p.schoolId)))
    .where(eq(admissionApplicationsTable.id, p.applicationId));
  if (!app) { res.status(404).json({ error: "Không tìm thấy hồ sơ." }); return; }
  const choices = await db.select({ choice: applicationChoicesTable, program: programsTable, method: admissionMethodsTable, result: admissionResultsTable, enrollment: enrollmentsTable })
    .from(applicationChoicesTable).innerJoin(programsTable, eq(applicationChoicesTable.programId, programsTable.id))
    .innerJoin(admissionMethodsTable, eq(applicationChoicesTable.methodId, admissionMethodsTable.id))
    .leftJoin(admissionResultsTable, eq(admissionResultsTable.applicationChoiceId, applicationChoicesTable.id))
    .leftJoin(enrollmentsTable, eq(enrollmentsTable.admissionResultId, admissionResultsTable.id))
    .where(eq(applicationChoicesTable.applicationId, p.applicationId));
  res.json({ application: app.application, candidate: app.candidate, choices: choices.map(x => ({ ...x.choice, program: x.program, method: x.method, resultId: x.result?.id ?? null, enrollmentId: x.enrollment?.id ?? null })) });
});

router.get("/education/schools/:schoolId/cohorts", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  res.json(await db.select().from(admissionCohortsTable).where(eq(admissionCohortsTable.schoolId, p.schoolId)));
});
router.get("/education/schools/:schoolId/classes", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  res.json(await db.select().from(classesTable).where(eq(classesTable.schoolId, p.schoolId)));
});
router.get("/education/schools/:schoolId/courses", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  res.json(await db.select().from(coursesTable).where(eq(coursesTable.schoolId, p.schoolId)));
});
router.get("/education/schools/:schoolId/results", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  res.json(await db.select({ result: admissionResultsTable, choice: applicationChoicesTable }).from(admissionResultsTable)
    .innerJoin(applicationChoicesTable, eq(admissionResultsTable.applicationChoiceId, applicationChoicesTable.id))
    .innerJoin(admissionApplicationsTable, eq(applicationChoicesTable.applicationId, admissionApplicationsTable.id))
    .innerJoin(admissionCyclesTable, and(eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id), eq(admissionCyclesTable.schoolId, p.schoolId))));
});
router.get("/education/schools/:schoolId/enrollments", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  res.json(await db.select({ enrollment: enrollmentsTable, result: admissionResultsTable }).from(enrollmentsTable)
    .innerJoin(admissionResultsTable, eq(enrollmentsTable.admissionResultId, admissionResultsTable.id))
    .innerJoin(applicationChoicesTable, eq(admissionResultsTable.applicationChoiceId, applicationChoicesTable.id))
    .innerJoin(admissionApplicationsTable, eq(applicationChoicesTable.applicationId, admissionApplicationsTable.id))
    .innerJoin(admissionCyclesTable, and(eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id), eq(admissionCyclesTable.schoolId, p.schoolId))));
});
router.get("/education/schools/:schoolId/students/:studentId/registrations", async (req, res): Promise<void> => {
  const p = parse(studentParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  const [student] = await db.select().from(studentsTable).where(and(eq(studentsTable.id, p.studentId), eq(studentsTable.schoolId, p.schoolId)));
  if (!student) { res.status(404).json({ error: "Không tìm thấy sinh viên." }); return; }
  res.json(await db.select({ registration: courseRegistrationsTable, course: coursesTable, grade: gradesTable }).from(courseRegistrationsTable)
    .innerJoin(coursesTable, and(eq(courseRegistrationsTable.courseId, coursesTable.id), eq(coursesTable.schoolId, p.schoolId)))
    .leftJoin(gradesTable, eq(gradesTable.courseRegistrationId, courseRegistrationsTable.id))
    .where(eq(courseRegistrationsTable.studentId, p.studentId)));
});

router.post("/education/schools/:schoolId/students/:studentId/tuition", async (req, res): Promise<void> => {
  const p = parse(studentParams, req.params, res); const auth = p ? await access(["SUPER_ADMIN", "SYSTEM_ADMIN", "SCHOOL_ADMIN", "FINANCE_OFFICER"])(req, res) : null; if (!p || !auth) return;
  const body = parse(tuitionBody, req.body, res); if (!body || body.paidAmount > body.amount) { if (body) res.status(400).json({ error: "Số tiền đã nộp không được vượt số tiền phải thu." }); return; }
  const [student] = await db.select().from(studentsTable).where(and(eq(studentsTable.id, p.studentId), eq(studentsTable.schoolId, p.schoolId)));
  if (!student) { res.status(404).json({ error: "Không tìm thấy sinh viên." }); return; }
  const [row] = await db.transaction(async tx => { const [created] = await tx.insert(tuitionTable).values({ ...body, studentId: p.studentId, amount: String(body.amount), paidAmount: String(body.paidAmount) }).returning(); await audit(tx, p.schoolId, auth.userId, "tuition", created.id, "created"); return [created]; });
  res.status(201).json(row);
});
router.get("/education/schools/:schoolId/students/:studentId/tuition", async (req, res): Promise<void> => {
  const p = parse(studentParams, req.params, res); if (!p || !await access(financeViewRoles)(req, res)) return;
  const [student] = await db.select().from(studentsTable).where(and(eq(studentsTable.id, p.studentId), eq(studentsTable.schoolId, p.schoolId)));
  if (!student) { res.status(404).json({ error: "Không tìm thấy sinh viên." }); return; }
  res.json(await db.select().from(tuitionTable).where(eq(tuitionTable.studentId, p.studentId)));
});

router.post("/education/schools/:schoolId/students/:studentId/status-history", async (req, res): Promise<void> => {
  const p = parse(studentParams, req.params, res); if (!p) return;
  const auth = await access(academicRoles)(req, res); if (!auth) return;
  const body = parse(statusBody, req.body, res); if (!body) return;
  const row = await db.transaction(async tx => {
    const [student] = await tx.select().from(studentsTable)
      .where(and(eq(studentsTable.id, p.studentId), eq(studentsTable.schoolId, p.schoolId))).for("update");
    if (!student) return null;
    const [created] = await tx.insert(studentStatusHistoryTable).values({
      studentId: p.studentId, oldStatus: student.status, newStatus: body.newStatus,
      effectiveAt: body.effectiveAt ?? new Date(), reason: body.reason, createdBy: auth.userId,
    }).returning();
    await tx.update(studentsTable).set({ status: body.newStatus }).where(eq(studentsTable.id, p.studentId));
    await audit(tx, p.schoolId, auth.userId, "student_status", created.id, "CREATE");
    return created;
  });
  if (!row) { res.status(404).json({ error: "Không tìm thấy sinh viên." }); return; }
  res.status(201).json(row);
});
router.get("/education/schools/:schoolId/students/:studentId/status-history", async (req, res): Promise<void> => {
  const p = parse(studentParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  const [student] = await db.select().from(studentsTable).where(and(eq(studentsTable.id, p.studentId), eq(studentsTable.schoolId, p.schoolId)));
  if (!student) { res.status(404).json({ error: "Không tìm thấy sinh viên." }); return; }
  res.json(await db.select().from(studentStatusHistoryTable).where(eq(studentStatusHistoryTable.studentId, p.studentId)));
});

router.get("/education/schools/:schoolId/report", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); if (!p || !await access(viewRoles)(req, res)) return;
  const [cycles, apps, admitted, enrolled, students, nullQuotas] = await Promise.all([
    db.select().from(admissionCyclesTable).where(eq(admissionCyclesTable.schoolId, p.schoolId)),
    db.select({ id: admissionApplicationsTable.candidateId }).from(admissionApplicationsTable).innerJoin(admissionCyclesTable, and(eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id), eq(admissionCyclesTable.schoolId, p.schoolId))),
    db.select({ id: admissionResultsTable.id }).from(admissionResultsTable).innerJoin(applicationChoicesTable, eq(admissionResultsTable.applicationChoiceId, applicationChoicesTable.id)).innerJoin(admissionApplicationsTable, eq(applicationChoicesTable.applicationId, admissionApplicationsTable.id)).innerJoin(admissionCyclesTable, and(eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id), eq(admissionCyclesTable.schoolId, p.schoolId))).where(eq(admissionResultsTable.result, "admitted")),
    db.select({ id: enrollmentsTable.id }).from(enrollmentsTable).innerJoin(admissionResultsTable, eq(enrollmentsTable.admissionResultId, admissionResultsTable.id)).innerJoin(applicationChoicesTable, eq(admissionResultsTable.applicationChoiceId, applicationChoicesTable.id)).innerJoin(admissionApplicationsTable, eq(applicationChoicesTable.applicationId, admissionApplicationsTable.id)).innerJoin(admissionCyclesTable, and(eq(admissionApplicationsTable.admissionCycleId, admissionCyclesTable.id), eq(admissionCyclesTable.schoolId, p.schoolId))),
    db.select().from(studentsTable).where(eq(studentsTable.schoolId, p.schoolId)),
    db.select().from(admissionQuotasTable).innerJoin(admissionCyclesTable, and(eq(admissionQuotasTable.admissionCycleId, admissionCyclesTable.id), eq(admissionCyclesTable.schoolId, p.schoolId))).where(isNull(admissionQuotasTable.quota)),
  ]);
  res.json({ cycles: cycles.length, candidates: new Set(apps.map(a => a.id)).size, admitted: admitted.length, enrolled: enrolled.length, students: students.length, nullQuotas: nullQuotas.length });
});
router.get("/education/schools/:schoolId/audit", async (req, res): Promise<void> => {
  const p = parse(idParams, req.params, res); if (!p || !await access(["SUPER_ADMIN", "SYSTEM_ADMIN", "SCHOOL_ADMIN"])(req, res)) return;
  res.json(await db.select().from(auditLogsTable).where(eq(auditLogsTable.schoolId, p.schoolId)));
});

export default router;