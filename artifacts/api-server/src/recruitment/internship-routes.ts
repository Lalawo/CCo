/**
 * Thực tập ba bên, đợt 1 (spec `specs/08-thuc-tap-ba-ben.md`, INT-01 đến INT-07).
 *
 *   /v2/me/internships...                 sinh viên: liên kết MSSV, xem đợt, đăng ký, khai nơi tự liên hệ, rút
 *   /v2/school/:schoolId/internship-...   nhà trường: mở đợt, xét điều kiện, duyệt nơi thực tập
 *   /v2/employer/...internship-placements doanh nghiệp: xác nhận tiếp nhận trong cổng
 *   /v2/internship-confirmations/:token   người hướng dẫn xác nhận qua đường link, không cần tài khoản
 *
 * Một thỏa thuận (internship_placements) chỉ "confirmed" khi trường duyệt VÀ doanh nghiệp xác nhận (INT-06).
 */
import { createHash, randomBytes } from "node:crypto";
import { and, asc, desc, eq, ilike, inArray, isNull, ne, or, sql } from "drizzle-orm";
import { Router, type Request } from "express";
import { z } from "zod/v4";
import {
  db, usersTable, candidateProfilesTable, candidateEducationsTable, resumesTable, studentsTable, schoolsTable, companiesTable,
  jobPostingsTable, jobApplicationsTable, programsTable, admissionCohortsTable, classesTable, studentPlacementsTable,
  notificationsTable, internshipTermsTable, internshipTermTargetsTable, internshipRegistrationsTable, internshipPlacementsTable,
  internshipConfirmationTokensTable, internshipRequestsTable, internshipListingsTable, applicationEventsTable, INTERNSHIP_ROUTES, INTERNSHIP_TERM_KINDS, INTERNSHIP_TERM_STATUSES, REGISTRATION_STATUSES, WORK_SCHEDULES,
  type EvaluationCriterion, type InternshipPlacement, type InternshipTerm, type User,
} from "@workspace/db";
import { HttpError, parse, plainText, rateLimit } from "./http";
import { getOrCreateProfile, requireCompanyRole, userOf, type createAuth } from "./identity";
import { requireSchoolAccess } from "./access";
import { appUrl, escapeHtml, sendMail, type MailDelivery } from "../services/mailer";

const T = internshipTermsTable;
const R = internshipRegistrationsTable;
const P = internshipPlacementsTable;
const text = (max: number) => z.string().trim().max(max).transform(plainText);
const isoDate = z.iso.date();
const schoolParam = z.object({ schoolId: z.coerce.number().int().positive() });
const publicIdParam = z.object({ publicId: z.uuid() });
export const LIVE_PLACEMENT = ["pending", "confirmed", "grading"] as const;
const TOKEN_DAYS = 14;
const DAY = 86_400_000;

export const DEFAULT_EVALUATION_CRITERIA: EvaluationCriterion[] = [
  { key: "discipline", label: "Ý thức, kỷ luật, chấp hành nội quy", max: 10 },
  { key: "knowledge", label: "Kiến thức chuyên môn", max: 10 },
  { key: "completion", label: "Mức độ hoàn thành công việc được giao", max: 10 },
  { key: "soft_skills", label: "Kỹ năng mềm (giao tiếp, làm việc nhóm)", max: 10 },
  { key: "attitude", label: "Tinh thần học hỏi, chủ động", max: 10 },
];

export const today = () => new Date().toISOString().slice(0, 10);
export const weeksBetween = (from: string, to: string) => Math.floor((Date.parse(to) - Date.parse(from)) / DAY / 7);
export const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

// ── Notifications ─────────────────────────────────────────────────────────────
type Note = { type: string; title: string; body?: string | null; link: string };

async function notifyUser(userId: number, n: Note) {
  await db.insert(notificationsTable).values({ userId, type: n.type, title: n.title, body: n.body ?? null, link: n.link });
}
export async function notifyProfile(profileId: number, n: Note) {
  const [owner] = await db.select({ userId: candidateProfilesTable.userId }).from(candidateProfilesTable).where(eq(candidateProfilesTable.id, profileId));
  if (owner) await notifyUser(owner.userId, n);
}
/** Every SCHOOL_ADMIN of the school who has signed in at least once. */
export async function notifySchool(schoolId: number, n: Note) {
  await db.execute(sql`
    insert into ${notificationsTable} (user_id, type, title, body, link)
    select distinct u.id, ${n.type}, ${n.title}, ${n.body ?? null}, ${n.link}
    from school_memberships m join users u on u.auth_provider_id = m.user_id
    where m.school_id = ${schoolId} and m.role = 'SCHOOL_ADMIN'`);
}
export async function notifyCompany(companyId: number, n: Note) {
  await db.execute(sql`
    insert into ${notificationsTable} (user_id, type, title, body, link)
    select m.user_id, ${n.type}, ${n.title}, ${n.body ?? null}, ${n.link}
    from company_memberships m where m.company_id = ${companyId} and m.status = 'active' and m.role in ('OWNER','ADMIN','RECRUITER')`);
}

// ── Student identity and eligibility ─────────────────────────────────────────
type StudentRecord = {
  id: number; schoolId: number; schoolName: string; studentCode: string; fullName: string; email: string; major: string;
  gpa: string | null; creditsEarned: number | null; academicYearNo: number | null; graduationYear: number | null;
  programId: string | null; programName: string | null; cohortId: string | null; cohortName: string | null; classId: string | null; className: string | null;
};

async function loadStudent(studentId: number): Promise<StudentRecord | null> {
  const [row] = await db.select({
    id: studentsTable.id, schoolId: studentsTable.schoolId, schoolName: schoolsTable.name, studentCode: studentsTable.studentCode,
    fullName: studentsTable.fullName, email: studentsTable.email, major: studentsTable.major, gpa: studentsTable.gpa,
    creditsEarned: studentsTable.creditsEarned, academicYearNo: studentsTable.academicYearNo, graduationYear: studentsTable.graduationYear,
    programId: studentPlacementsTable.programId, programName: programsTable.programName,
    cohortId: studentPlacementsTable.cohortId, cohortName: admissionCohortsTable.name,
    classId: studentPlacementsTable.classId, className: classesTable.className,
  }).from(studentsTable)
    .innerJoin(schoolsTable, eq(schoolsTable.id, studentsTable.schoolId))
    .leftJoin(studentPlacementsTable, eq(studentPlacementsTable.studentId, studentsTable.id))
    .leftJoin(programsTable, eq(programsTable.id, studentPlacementsTable.programId))
    .leftJoin(admissionCohortsTable, eq(admissionCohortsTable.id, studentPlacementsTable.cohortId))
    .leftJoin(classesTable, eq(classesTable.id, studentPlacementsTable.classId))
    .where(eq(studentsTable.id, studentId));
  return row ?? null;
}

/**
 * The school record behind a signed-in student. A school e-mail that matches a student row links it on first use;
 * otherwise the student links with MSSV + ngày sinh (POST /me/student-link).
 */
export async function studentOf(user: User, profile: { id: number; studentId: number | null }): Promise<StudentRecord | null> {
  if (profile.studentId) return loadStudent(profile.studentId);
  const [match] = await db.select({ id: studentsTable.id }).from(studentsTable)
    .where(and(sql`lower(${studentsTable.email}) = ${user.email.toLowerCase()}`,
      sql`not exists (select 1 from candidate_profiles cp where cp.student_id = ${studentsTable.id})`));
  if (!match) return null;
  const [linked] = await db.update(candidateProfilesTable).set({ studentId: match.id })
    .where(and(eq(candidateProfilesTable.id, profile.id), isNull(candidateProfilesTable.studentId))).returning({ id: candidateProfilesTable.id });
  return linked ? loadStudent(match.id) : null;
}

/** Schools whose terms this person may see: the linked student record, plus schools that verified their education. */
async function schoolsOf(profileId: number, student: StudentRecord | null): Promise<number[]> {
  const verified = await db.selectDistinct({ schoolId: candidateEducationsTable.schoolId }).from(candidateEducationsTable)
    .where(and(eq(candidateEducationsTable.profileId, profileId), eq(candidateEducationsTable.verificationStatus, "verified")));
  const ids = new Set<number>(verified.map((v) => v.schoolId).filter((v): v is number => v != null));
  if (student) ids.add(student.schoolId);
  return [...ids];
}

type Eligibility = { result: "eligible" | "ineligible" | "needs_review"; reasons: string[] };

/** INT-01, INT-02: who a term targets and whether the school's own data says the student qualifies. */
async function checkEligibility(term: InternshipTerm, student: StudentRecord | null): Promise<Eligibility> {
  const reasons: string[] = [];
  let unknown = false;
  const targets = await db.select().from(internshipTermTargetsTable).where(eq(internshipTermTargetsTable.termId, term.id));
  if (!student || student.schoolId !== term.schoolId) {
    if (targets.length) return { result: "ineligible", reasons: ["Đợt này dành cho một số ngành, khóa hoặc lớp. Hãy liên kết mã số sinh viên để hệ thống kiểm tra."] };
    return { result: "needs_review", reasons: ["Chưa liên kết mã số sinh viên; trường sẽ kiểm tra điều kiện của bạn."] };
  }
  if (targets.length) {
    const inTarget = targets.some((t) => (t.programId && t.programId === student.programId) || (t.cohortId && t.cohortId === student.cohortId) || (t.classId && t.classId === student.classId));
    if (!inTarget) reasons.push("Ngành, khóa hoặc lớp của bạn không thuộc đối tượng của đợt này.");
  }
  if (term.minCredits != null) {
    if (student.creditsEarned == null) unknown = true;
    else if (student.creditsEarned < term.minCredits) reasons.push(`Cần tích lũy tối thiểu ${term.minCredits} tín chỉ, bạn đang có ${student.creditsEarned}.`);
  }
  if (term.minGpa != null) {
    const gpa = student.gpa ? Number.parseFloat(student.gpa.replace(",", ".")) : Number.NaN;
    if (!Number.isFinite(gpa)) unknown = true;
    else if (gpa < term.minGpa) reasons.push(`Điểm trung bình tích lũy tối thiểu ${term.minGpa}, bạn đang có ${gpa}.`);
  }
  if (reasons.length) return { result: "ineligible", reasons };
  if (unknown) return { result: "needs_review", reasons: ["Trường chưa cập nhật đủ số tín chỉ hoặc điểm trung bình của bạn; cán bộ sẽ kiểm tra thủ công."] };
  return { result: "eligible", reasons: [] };
}

// ── Placement state ───────────────────────────────────────────────────────────
/** Applies the two decisions to the placement and its registration. */
export async function settle(placementId: number): Promise<InternshipPlacement> {
  const [pl] = await db.select().from(P).where(eq(P.id, placementId));
  if (!pl) throw new HttpError(404, "Không tìm thấy thỏa thuận thực tập.");
  if (pl.status !== "pending") return pl;
  let status: InternshipPlacement["status"] = "pending";
  if (pl.schoolDecision === "rejected" || pl.companyDecision === "declined") status = "rejected";
  else if (pl.schoolDecision === "approved" && pl.companyDecision === "confirmed") status = "confirmed";
  if (status === "pending") return pl;
  const [updated] = await db.update(P).set({ status }).where(and(eq(P.id, pl.id), eq(P.status, "pending"))).returning();
  if (status === "confirmed") {
    await db.update(R).set({ status: "placed" }).where(eq(R.id, pl.registrationId));
    const note = { type: "internship_confirmed", title: `Thực tập tại ${pl.companyName} đã được xác nhận`, body: `Bắt đầu ngày ${pl.startDate.split("-").reverse().join("/")}. Trường và doanh nghiệp đều đã đồng ý.`, link: "/student/internships" };
    await notifyProfile(pl.profileId, note);
    await closeOtherRequests(pl);
  } else {
    const who = pl.schoolDecision === "rejected" ? "Nhà trường" : pl.companyName;
    await notifyProfile(pl.profileId, { type: "internship_rejected", title: `${who} chưa đồng ý nơi thực tập ${pl.companyName}`, body: pl.schoolDecision === "rejected" ? pl.schoolNote : pl.companyNote, link: "/student/internships" });
  }
  return updated ?? pl;
}

/** INT-18: once a place is confirmed, the student's other open requests are withdrawn so those companies stop holding a seat. */
async function closeOtherRequests(pl: InternshipPlacement) {
  // INT-19: the listing leaves the company side too; the student can open it again for another term.
  await db.update(internshipListingsTable).set({ status: "placed" }).where(and(eq(internshipListingsTable.profileId, pl.profileId), inArray(internshipListingsTable.status, ["open", "paused"])));
  const closed = await db.update(internshipRequestsTable).set({ status: "withdrawn", decisionNote: "Sinh viên đã có nơi thực tập được xác nhận.", resumeSnapshot: sql`case when ${internshipRequestsTable.status} = 'invited' then null else ${internshipRequestsTable.resumeSnapshot} end` })
    .where(and(eq(internshipRequestsTable.profileId, pl.profileId), inArray(internshipRequestsTable.status, ["invited", "sent", "discussing", "accepted"]),
      or(isNull(internshipRequestsTable.placementId), ne(internshipRequestsTable.placementId, pl.id))))
    .returning({ companyId: internshipRequestsTable.companyId, position: internshipRequestsTable.position, publicId: internshipRequestsTable.publicId });
  for (const r of closed) {
    await notifyCompany(r.companyId, { type: "internship_request_withdrawn", title: "Sinh viên đã chốt nơi thực tập khác", body: r.position, link: `/employer/interns?de-nghi=${r.publicId}` });
  }
}

/** New single-use link for the mentor; older unused links of the same placement stop working. */
export async function issueConfirmationLink(pl: InternshipPlacement, schoolName: string, studentName: string): Promise<{ url: string; emailDelivery: MailDelivery }> {
  const token = randomBytes(24).toString("base64url");
  await db.update(internshipConfirmationTokensTable).set({ usedAt: new Date() })
    .where(and(eq(internshipConfirmationTokensTable.placementId, pl.id), eq(internshipConfirmationTokensTable.purpose, "confirm"), isNull(internshipConfirmationTokensTable.usedAt)));
  await db.insert(internshipConfirmationTokensTable).values({
    placementId: pl.id, tokenHash: hashToken(token), email: pl.mentorEmail, expiresAt: new Date(Date.now() + TOKEN_DAYS * DAY),
  });
  const url = appUrl(`/xac-nhan-thuc-tap/${token}`);
  const subject = `[CareerConnect] ${schoolName} đề nghị xác nhận tiếp nhận thực tập: ${studentName}`;
  const lines = [
    `Kính gửi ${pl.mentorName},`, "",
    `${schoolName} đề nghị ${pl.companyName} xác nhận tiếp nhận sinh viên ${studentName} thực tập vị trí "${pl.position}" từ ${pl.startDate} đến ${pl.endDate}.`,
    `Anh/chị có thể xác nhận hoặc từ chối tại đường link sau (hiệu lực ${TOKEN_DAYS} ngày, không cần tạo tài khoản):`, url, "",
    "Nếu anh/chị không phải người hướng dẫn của sinh viên này, vui lòng bỏ qua email.", "", "CareerConnect.vn",
  ];
  const emailDelivery = await sendMail({
    to: pl.mentorEmail, subject, text: lines.join("\n"),
    html: `<p>Kính gửi ${escapeHtml(pl.mentorName)},</p><p>${escapeHtml(lines[2]!)}</p><p><a href="${escapeHtml(url)}">Xem và xác nhận tiếp nhận</a> (hiệu lực ${TOKEN_DAYS} ngày, không cần tạo tài khoản).</p><p>Nếu anh/chị không phải người hướng dẫn của sinh viên này, vui lòng bỏ qua email.</p><p>CareerConnect.vn</p>`,
  });
  return { url, emailDelivery };
}

// ── Request bodies ────────────────────────────────────────────────────────────
export const phone = z.string().trim().regex(/^(\+?84|0)[0-9 .-]{8,13}$/, "Số điện thoại không hợp lệ");
const placementBody = z.object({
  companyId: z.number().int().positive().nullable().optional(),
  companyName: text(200).pipe(z.string().min(2, "Nhập tên doanh nghiệp")),
  companyTaxCode: z.string().trim().regex(/^\d{10}(-\d{3})?$/, "Mã số thuế gồm 10 hoặc 13 số").nullable().optional(),
  workAddress: text(300).pipe(z.string().min(5, "Nhập địa chỉ nơi thực tập")),
  position: text(160).pipe(z.string().min(2, "Nhập vị trí thực tập")),
  department: text(160).nullable().optional(),
  jobDescription: text(2000).pipe(z.string().min(50, "Mô tả công việc dự kiến tối thiểu 50 ký tự")),
  startDate: isoDate, endDate: isoDate,
  workSchedule: z.enum(WORK_SCHEDULES).default("full_time"),
  daysPerWeek: z.number().int().min(1).max(7).nullable().optional(),
  stipendVnd: z.number().int().min(0).max(200_000_000).nullable().optional(),
  mentorName: text(120).pipe(z.string().min(2, "Nhập tên người hướng dẫn")),
  mentorTitle: text(120).nullable().optional(),
  mentorEmail: z.email("Email người hướng dẫn không hợp lệ").max(200),
  mentorPhone: phone.nullable().optional(),
});
type PlacementInput = z.infer<typeof placementBody>;

const registrationBody = z.object({
  route: z.enum(INTERNSHIP_ROUTES),
  availableFrom: isoDate, availableTo: isoDate,
  workSchedule: z.enum(WORK_SCHEDULES).default("full_time"),
  daysPerWeek: z.number().int().min(1).max(7).nullable().optional(),
  provinceIds: z.array(z.number().int().positive()).max(3).default([]),
  remoteOk: z.boolean().default(false),
  resumeId: z.number().int().positive().nullable().optional(),
  shareGpa: z.boolean().default(false),
  emergencyContact: z.object({ name: text(120).pipe(z.string().min(2)), relation: text(60).pipe(z.string().min(2)), phone }),
  note: text(1000).nullable().optional(),
  commitment: z.literal(true, { error: "Cần cam kết tuân thủ nội quy thực tập" }),
  placement: placementBody.nullable().optional(),
});

function checkPlacementDates(term: InternshipTerm, input: { startDate: string; endDate: string }) {
  if (input.endDate <= input.startDate) throw new HttpError(400, "Ngày kết thúc phải sau ngày bắt đầu.");
  const weeks = weeksBetween(input.startDate, input.endDate);
  if (weeks < term.minWeeks) throw new HttpError(400, `Đợt này yêu cầu thực tập tối thiểu ${term.minWeeks} tuần; thời gian bạn khai là ${weeks} tuần.`);
}

/** Matches a self-declared company to the directory by tax code, so the company sees it in its portal. */
async function resolveCompany(input: PlacementInput): Promise<{ id: number | null; name: string }> {
  if (input.companyId) {
    const [c] = await db.select({ id: companiesTable.id, name: companiesTable.name }).from(companiesTable).where(eq(companiesTable.id, input.companyId));
    if (c) return c;
  }
  if (input.companyTaxCode) {
    const [c] = await db.select({ id: companiesTable.id, name: companiesTable.name }).from(companiesTable).where(eq(companiesTable.taxCode, input.companyTaxCode));
    if (c) return c;
  }
  return { id: null, name: input.companyName };
}

async function createSelfArrangedPlacement(term: InternshipTerm, registration: { id: number; profileId: number }, input: PlacementInput) {
  checkPlacementDates(term, input);
  const company = await resolveCompany(input);
  const [pl] = await db.insert(P).values({
    registrationId: registration.id, termId: term.id, schoolId: term.schoolId, profileId: registration.profileId, route: "self_arranged",
    companyId: company.id, companyName: company.name, companyTaxCode: input.companyTaxCode ?? null,
    position: input.position, department: input.department ?? null, workAddress: input.workAddress, jobDescription: input.jobDescription,
    startDate: input.startDate, endDate: input.endDate, workSchedule: input.workSchedule, daysPerWeek: input.daysPerWeek ?? null,
    stipendVnd: input.stipendVnd ?? null, mentorName: input.mentorName, mentorTitle: input.mentorTitle ?? null,
    mentorEmail: input.mentorEmail.toLowerCase(), mentorPhone: input.mentorPhone ?? null,
  }).returning();
  await notifySchool(term.schoolId, { type: "internship_placement_submitted", title: "Có nơi thực tập mới cần duyệt", body: `${company.name} · ${input.position}`, link: "/school-admin/internship-queue" });
  return pl!;
}

// ── Shapes returned to each party ─────────────────────────────────────────────
export const termColumns = {
  publicId: T.publicId, name: T.name, academicYear: T.academicYear, semester: T.semester, kind: T.kind,
  registrationDeadline: T.registrationDeadline, startDate: T.startDate, endDate: T.endDate, minWeeks: T.minWeeks,
  minCredits: T.minCredits, minGpa: T.minGpa, gpaScale: T.gpaScale, prerequisiteNote: T.prerequisiteNote, allowedRoutes: T.allowedRoutes,
  creditCount: T.creditCount, contactName: T.contactName, contactEmail: T.contactEmail, contactPhone: T.contactPhone, status: T.status,
};
export const placementColumns = {
  publicId: P.publicId, route: P.route, companyId: P.companyId, companyName: P.companyName, companyTaxCode: P.companyTaxCode,
  position: P.position, department: P.department, workAddress: P.workAddress, jobDescription: P.jobDescription,
  startDate: P.startDate, endDate: P.endDate, workSchedule: P.workSchedule, daysPerWeek: P.daysPerWeek, stipendVnd: P.stipendVnd,
  mentorName: P.mentorName, mentorTitle: P.mentorTitle, mentorEmail: P.mentorEmail, mentorPhone: P.mentorPhone,
  status: P.status, schoolDecision: P.schoolDecision, schoolDecidedAt: P.schoolDecidedAt, schoolNote: P.schoolNote,
  companyDecision: P.companyDecision, companyDecidedAt: P.companyDecidedAt, companySignerName: P.companySignerName, companyNote: P.companyNote,
  cancelReason: P.cancelReason, createdAt: P.createdAt,
};

// ═════════════════════════════════════════════════════════════════════════════
// Sinh viên
// ═════════════════════════════════════════════════════════════════════════════
export function internshipMeRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use("/me/internships", auth.requireUser);
  router.use("/me/student-link", auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 30, key: (_req, res) => `int:${userOf(res).id}` });
  const linkLimit = rateLimit({ windowMs: 10 * 60_000, max: 5, key: (_req, res) => `link:${userOf(res).id}` });

  router.get("/me/internships", async (_req, res) => {
    const user = userOf(res);
    const profile = await getOrCreateProfile(user);
    const student = await studentOf(user, profile);
    const schoolIds = await schoolsOf(profile.id, student);
    const terms = schoolIds.length ? await db.select({ ...termColumns, id: T.id, schoolId: T.schoolId, schoolName: schoolsTable.name })
      .from(T).innerJoin(schoolsTable, eq(schoolsTable.id, T.schoolId))
      .where(and(inArray(T.schoolId, schoolIds), eq(T.status, "open"), sql`${T.registrationDeadline} >= current_date`))
      .orderBy(asc(T.registrationDeadline)) : [];
    const registrations = await db.select({
      publicId: R.publicId, termId: R.termId, route: R.route, status: R.status, eligibilityNote: R.eligibilityNote,
      availableFrom: R.availableFrom, availableTo: R.availableTo, workSchedule: R.workSchedule, daysPerWeek: R.daysPerWeek,
      shareGpa: R.shareGpa, submittedAt: R.submittedAt, term: { ...termColumns, schoolName: schoolsTable.name },
    }).from(R).innerJoin(T, eq(T.id, R.termId)).innerJoin(schoolsTable, eq(schoolsTable.id, T.schoolId))
      .where(eq(R.profileId, profile.id)).orderBy(desc(R.submittedAt));
    const placements = registrations.length ? await db.select({ ...placementColumns, registrationPublicId: R.publicId })
      .from(P).innerJoin(R, eq(R.id, P.registrationId)).where(eq(P.profileId, profile.id)).orderBy(desc(P.createdAt)) : [];
    const registeredTermIds = new Set(registrations.map((r) => r.termId));
    const openTerms = await Promise.all(terms.map(async ({ id, schoolId: _s, ...term }) => {
      const full = (await db.select().from(T).where(eq(T.id, id)))[0]!;
      return { ...term, registered: registeredTermIds.has(id), eligibility: await checkEligibility(full, student) };
    }));
    res.json({
      student: student && {
        schoolId: student.schoolId, schoolName: student.schoolName, studentCode: student.studentCode, fullName: student.fullName, major: student.major,
        programName: student.programName, cohortName: student.cohortName, className: student.className, gpa: student.gpa,
        creditsEarned: student.creditsEarned, academicYearNo: student.academicYearNo,
      },
      openTerms,
      registrations: registrations.map(({ termId: _t, ...r }) => ({ ...r, placements: placements.filter((p) => p.registrationPublicId === r.publicId) })),
    });
  });

  /** Links the account to the school's student record by MSSV + date of birth (when the e-mail did not match). */
  router.post("/me/student-link", linkLimit, async (req, res) => {
    const user = userOf(res);
    const body = parse(z.object({ schoolId: z.number().int().positive(), studentCode: z.string().trim().min(3).max(40), dateOfBirth: isoDate }), req.body);
    const profile = await getOrCreateProfile(user);
    if (profile.studentId) throw new HttpError(409, "Tài khoản đã liên kết với một mã số sinh viên.");
    const [match] = await db.select({ id: studentsTable.id }).from(studentsTable).where(and(
      eq(studentsTable.schoolId, body.schoolId), sql`upper(${studentsTable.studentCode}) = ${body.studentCode.toUpperCase()}`, eq(studentsTable.dateOfBirth, body.dateOfBirth)));
    if (!match) throw new HttpError(404, "Không tìm thấy sinh viên với mã số và ngày sinh này. Kiểm tra lại hoặc liên hệ phòng đào tạo để cập nhật dữ liệu.");
    const [taken] = await db.select({ id: candidateProfilesTable.id }).from(candidateProfilesTable).where(eq(candidateProfilesTable.studentId, match.id));
    if (taken) throw new HttpError(409, "Mã số sinh viên này đã được liên kết với tài khoản khác. Liên hệ nhà trường nếu đó không phải bạn.");
    await db.update(candidateProfilesTable).set({ studentId: match.id }).where(eq(candidateProfilesTable.id, profile.id));
    res.json({ linked: true });
  });

  router.post("/me/internships/terms/:publicId/register", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(publicIdParam, req.params);
    const body = parse(registrationBody, req.body);
    const [term] = await db.select().from(T).where(eq(T.publicId, publicId));
    if (!term || term.status !== "open") throw new HttpError(404, "Đợt thực tập không tồn tại hoặc đã đóng đăng ký.");
    if (term.registrationDeadline < today()) throw new HttpError(409, "Đợt thực tập đã hết hạn đăng ký.");
    if (!term.allowedRoutes.includes(body.route)) throw new HttpError(400, "Đợt này không nhận hình thức bạn chọn.");
    if (body.availableTo <= body.availableFrom) throw new HttpError(400, "Ngày kết thúc phải sau ngày bắt đầu.");
    if (body.route === "self_arranged" && !body.placement) throw new HttpError(400, "Khai thông tin nơi thực tập bạn đã liên hệ.");
    const profile = await getOrCreateProfile(user);
    const student = await studentOf(user, profile);
    const schoolIds = await schoolsOf(profile.id, student);
    if (!schoolIds.includes(term.schoolId)) throw new HttpError(403, "Đợt này chỉ dành cho sinh viên của trường. Liên kết mã số sinh viên hoặc chờ trường xác nhận học vấn.");
    const eligibility = await checkEligibility(term, student);
    if (eligibility.result === "ineligible") throw new HttpError(400, `Chưa đủ điều kiện: ${eligibility.reasons.join(" ")}`);
    if (body.resumeId) {
      const [own] = await db.select({ id: resumesTable.id }).from(resumesTable).where(and(eq(resumesTable.id, body.resumeId), eq(resumesTable.profileId, profile.id)));
      if (!own) throw new HttpError(400, "CV không thuộc tài khoản của bạn.");
    }
    if (body.placement) checkPlacementDates(term, body.placement);

    const [registration] = await db.insert(R).values({
      termId: term.id, profileId: profile.id, studentId: student?.schoolId === term.schoolId ? student.id : null, route: body.route,
      availableFrom: body.availableFrom, availableTo: body.availableTo, workSchedule: body.workSchedule, daysPerWeek: body.daysPerWeek ?? null,
      provinceIds: body.provinceIds, remoteOk: body.remoteOk, resumeId: body.resumeId ?? null, shareGpa: body.shareGpa,
      emergencyContact: body.emergencyContact, note: body.note ?? null,
      status: eligibility.result === "eligible" ? "eligible" : "submitted",
      eligibilityNote: eligibility.result === "needs_review" ? eligibility.reasons.join(" ") : null,
    }).onConflictDoNothing().returning();
    if (!registration) throw new HttpError(409, "Bạn đã đăng ký đợt thực tập này.");
    if (body.route === "self_arranged" && body.placement) await createSelfArrangedPlacement(term, registration, body.placement);
    else await notifySchool(term.schoolId, { type: "internship_registration", title: `Đăng ký mới: ${term.name}`, body: user.fullName, link: "/school-admin/internship-queue" });
    if (body.route === "apply") await linkEarlierHire(profile.id);
    res.status(201).json({ publicId: registration.publicId, status: registration.status });
  });

  /** Declares a self-arranged place after registering (also used to try again after a refusal). */
  router.post("/me/internships/registrations/:publicId/placement", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(publicIdParam, req.params);
    const body = parse(placementBody, req.body);
    const profile = await getOrCreateProfile(user);
    const [reg] = await db.select().from(R).where(and(eq(R.publicId, publicId), eq(R.profileId, profile.id)));
    if (!reg) throw new HttpError(404, "Không tìm thấy đăng ký thực tập.");
    if (!["submitted", "eligible"].includes(reg.status)) throw new HttpError(409, "Đăng ký này không còn nhận khai báo nơi thực tập.");
    const [term] = await db.select().from(T).where(eq(T.id, reg.termId));
    if (!term!.allowedRoutes.includes("self_arranged")) throw new HttpError(400, "Đợt này không nhận nơi thực tập tự liên hệ.");
    const [live] = await db.select({ id: P.id }).from(P).where(and(eq(P.registrationId, reg.id), inArray(P.status, [...LIVE_PLACEMENT])));
    if (live) throw new HttpError(409, "Bạn đang có một nơi thực tập chờ xác nhận hoặc đã được xác nhận.");
    if (reg.route !== "self_arranged") await db.update(R).set({ route: "self_arranged" }).where(eq(R.id, reg.id));
    const pl = await createSelfArrangedPlacement(term!, reg, body);
    res.status(201).json({ publicId: pl.publicId, status: pl.status });
  });

  router.post("/me/internships/registrations/:publicId/withdraw", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(publicIdParam, req.params);
    const profile = await getOrCreateProfile(user);
    const [reg] = await db.select().from(R).where(and(eq(R.publicId, publicId), eq(R.profileId, profile.id)));
    if (!reg) throw new HttpError(404, "Không tìm thấy đăng ký thực tập.");
    if (!["submitted", "eligible", "ineligible"].includes(reg.status)) throw new HttpError(409, "Nơi thực tập đã được xác nhận; liên hệ nhà trường nếu cần dừng thực tập.");
    await db.transaction(async (tx) => {
      await tx.update(P).set({ status: "cancelled", cancelReason: "Sinh viên rút đăng ký" }).where(and(eq(P.registrationId, reg.id), eq(P.status, "pending")));
      await tx.update(R).set({ status: "withdrawn" }).where(eq(R.id, reg.id));
    });
    res.json({ publicId, status: "withdrawn" });
  });

  return router;
}

// ═════════════════════════════════════════════════════════════════════════════
// Nhà trường
// ═════════════════════════════════════════════════════════════════════════════
const termBody = z.object({
  name: text(200).pipe(z.string().min(5, "Tên đợt tối thiểu 5 ký tự")),
  academicYear: z.string().trim().regex(/^\d{4}\s*[-–]\s*\d{4}$/, "Năm học dạng 2026-2027"),
  semester: text(40).nullable().optional(),
  kind: z.enum(INTERNSHIP_TERM_KINDS),
  registrationDeadline: isoDate, startDate: isoDate, endDate: isoDate,
  minWeeks: z.number().int().min(1).max(52).default(8),
  minCredits: z.number().int().min(0).max(300).nullable().optional(),
  minGpa: z.number().min(0).max(10).nullable().optional(),
  gpaScale: z.union([z.literal(4), z.literal(10)]).nullable().optional(),
  prerequisiteNote: text(1000).nullable().optional(),
  allowedRoutes: z.array(z.enum(INTERNSHIP_ROUTES)).min(1, "Chọn ít nhất một hình thức tìm nơi thực tập").default(["apply", "self_arranged", "school_assigned"]),
  creditCount: z.number().int().min(0).max(30).nullable().optional(),
  gradingWeights: z.object({ company: z.number().int().min(0).max(100), advisor: z.number().int().min(0).max(100), report: z.number().int().min(0).max(100), defense: z.number().int().min(0).max(100) })
    .refine((w) => w.company + w.advisor + w.report + w.defense === 100, "Tổng trọng số phải bằng 100%")
    .default({ company: 40, advisor: 30, report: 30, defense: 0 }),
  evaluationCriteria: z.array(z.object({ key: z.string().trim().regex(/^[a-z0-9_]{2,40}$/), label: text(200).pipe(z.string().min(3)), max: z.number().int().min(1).max(100) })).max(12).optional(),
  contactName: text(120).nullable().optional(),
  contactEmail: z.email().max(200).nullable().optional(),
  contactPhone: phone.nullable().optional(),
  targets: z.array(z.object({ programId: z.uuid().optional(), cohortId: z.uuid().optional(), classId: z.uuid().optional() })
    .refine((t) => [t.programId, t.cohortId, t.classId].filter(Boolean).length === 1, "Mỗi đối tượng chọn đúng một ngành, khóa hoặc lớp")).max(100).default([]),
});

function checkTermDates(body: z.infer<typeof termBody>) {
  if (body.endDate <= body.startDate) throw new HttpError(400, "Ngày kết thúc đợt phải sau ngày bắt đầu.");
  if (body.registrationDeadline > body.endDate) throw new HttpError(400, "Hạn đăng ký phải trước ngày kết thúc đợt.");
  if (weeksBetween(body.startDate, body.endDate) < body.minWeeks) throw new HttpError(400, "Khoảng thời gian của đợt ngắn hơn số tuần tối thiểu.");
}

async function saveTargets(schoolId: number, termId: number, targets: z.infer<typeof termBody>["targets"]) {
  const programIds = targets.map((t) => t.programId).filter((v): v is string => !!v);
  const cohortIds = targets.map((t) => t.cohortId).filter((v): v is string => !!v);
  const classIds = targets.map((t) => t.classId).filter((v): v is string => !!v);
  const [pr, co, cl] = await Promise.all([
    programIds.length ? db.select({ id: programsTable.id }).from(programsTable).where(and(eq(programsTable.schoolId, schoolId), inArray(programsTable.id, programIds))) : [],
    cohortIds.length ? db.select({ id: admissionCohortsTable.id }).from(admissionCohortsTable).where(and(eq(admissionCohortsTable.schoolId, schoolId), inArray(admissionCohortsTable.id, cohortIds))) : [],
    classIds.length ? db.select({ id: classesTable.id }).from(classesTable).where(and(eq(classesTable.schoolId, schoolId), inArray(classesTable.id, classIds))) : [],
  ]);
  if (pr.length !== new Set(programIds).size || co.length !== new Set(cohortIds).size || cl.length !== new Set(classIds).size) {
    throw new HttpError(400, "Có ngành, khóa hoặc lớp không thuộc trường này.");
  }
  await db.delete(internshipTermTargetsTable).where(eq(internshipTermTargetsTable.termId, termId));
  if (targets.length) await db.insert(internshipTermTargetsTable).values(targets.map((t) => ({ termId, programId: t.programId ?? null, cohortId: t.cohortId ?? null, classId: t.classId ?? null })));
}

export function internshipSchoolRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 90, key: (_req, res) => `sint:${userOf(res).id}` });
  router.use((req, res, next) => (req.method === "GET" ? next() : writeLimit(req, res, next)));

  async function ownedTerm(schoolId: number, publicId: string) {
    const [term] = await db.select().from(T).where(and(eq(T.publicId, publicId), eq(T.schoolId, schoolId)));
    if (!term) throw new HttpError(404, "Không tìm thấy đợt thực tập của trường.");
    return term;
  }

  /** Programs, cohorts and classes the term form can target. */
  router.get("/:schoolId/internship-options", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const [programs, cohorts, classes] = await Promise.all([
      db.select({ id: programsTable.id, name: programsTable.programName, code: programsTable.programCode }).from(programsTable).where(and(eq(programsTable.schoolId, schoolId), eq(programsTable.status, "active"))).orderBy(programsTable.programName),
      db.select({ id: admissionCohortsTable.id, name: admissionCohortsTable.name, code: admissionCohortsTable.cohortCode }).from(admissionCohortsTable).where(eq(admissionCohortsTable.schoolId, schoolId)).orderBy(desc(admissionCohortsTable.admissionYear)),
      db.select({ id: classesTable.id, name: classesTable.className, code: classesTable.classCode }).from(classesTable).where(and(eq(classesTable.schoolId, schoolId), eq(classesTable.status, "active"))).orderBy(classesTable.classCode),
    ]);
    res.json({ programs, cohorts, classes, defaultCriteria: DEFAULT_EVALUATION_CRITERIA });
  });

  router.get("/:schoolId/internship-terms", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const terms = await db.select({
      ...termColumns, gradingWeights: T.gradingWeights, evaluationCriteria: T.evaluationCriteria, createdAt: T.createdAt,
      registrations: sql<number>`(select count(*)::int from internship_registrations r where r.term_id = internship_terms.id and r.status <> 'withdrawn')`,
      awaitingCheck: sql<number>`(select count(*)::int from internship_registrations r where r.term_id = internship_terms.id and r.status = 'submitted')`,
      placed: sql<number>`(select count(*)::int from internship_registrations r where r.term_id = internship_terms.id and r.status in ('placed', 'completed'))`,
      pendingPlacements: sql<number>`(select count(*)::int from internship_placements p where p.term_id = internship_terms.id and p.status = 'pending')`,
      targets: sql<{ programId: string | null; cohortId: string | null; classId: string | null; label: string }[]>`coalesce((
        select json_agg(json_build_object('programId', t.program_id, 'cohortId', t.cohort_id, 'classId', t.class_id,
          'label', coalesce(pr.program_name, co.name, cl.class_name)))
        from internship_term_targets t left join programs pr on pr.id = t.program_id left join admission_cohorts co on co.id = t.cohort_id left join classes cl on cl.id = t.class_id
        where t.term_id = internship_terms.id), '[]'::json)`,
    }).from(T).where(eq(T.schoolId, schoolId)).orderBy(desc(T.startDate));
    res.json(terms);
  });

  router.post("/:schoolId/internship-terms", async (req, res) => {
    const user = userOf(res);
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(user, schoolId);
    const body = parse(termBody, req.body);
    checkTermDates(body);
    const { targets, evaluationCriteria, ...values } = body;
    const [term] = await db.insert(T).values({ ...values, schoolId, createdBy: user.id, evaluationCriteria: evaluationCriteria ?? DEFAULT_EVALUATION_CRITERIA, status: "draft" }).returning();
    await saveTargets(schoolId, term!.id, targets);
    res.status(201).json({ publicId: term!.publicId, status: term!.status });
  });

  router.put("/:schoolId/internship-terms/:publicId", async (req, res) => {
    const { schoolId, publicId } = parse(schoolParam.extend(publicIdParam.shape), req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const term = await ownedTerm(schoolId, publicId);
    if (term.status === "archived") throw new HttpError(409, "Đợt đã lưu trữ, không sửa được.");
    const body = parse(termBody, req.body);
    checkTermDates(body);
    const { targets, evaluationCriteria, ...values } = body;
    await db.update(T).set({ ...values, ...(evaluationCriteria ? { evaluationCriteria } : {}) }).where(eq(T.id, term.id));
    await saveTargets(schoolId, term.id, targets);
    res.json({ publicId, status: term.status });
  });

  router.post("/:schoolId/internship-terms/:publicId/status", async (req, res) => {
    const { schoolId, publicId } = parse(schoolParam.extend(publicIdParam.shape), req.params);
    const school = await requireSchoolAccess(userOf(res), schoolId);
    const term = await ownedTerm(schoolId, publicId);
    const { status } = parse(z.object({ status: z.enum(INTERNSHIP_TERM_STATUSES) }), req.body);
    const allowed: Record<string, string[]> = { draft: ["open", "archived"], open: ["closed", "draft"], closed: ["open", "grading"], grading: ["archived"], archived: [] };
    if (!allowed[term.status]!.includes(status)) throw new HttpError(409, "Không chuyển được sang trạng thái này.");
    if (status === "open" && term.registrationDeadline < today()) throw new HttpError(400, "Hạn đăng ký đã qua; sửa hạn trước khi mở đợt.");
    await db.update(T).set({ status }).where(eq(T.id, term.id));
    if (status === "open" && term.status === "draft") {
      // INT-01: only students the term targets (or, without targets, every linked student of the school) hear about it.
      await db.execute(sql`
        insert into ${notificationsTable} (user_id, type, title, body, link)
        select cp.user_id, 'internship_term_opened', ${`${school.schoolName} mở đăng ký: ${term.name}`}, ${`Hạn đăng ký ${term.registrationDeadline.split("-").reverse().join("/")}`}, '/student/internships'
        from candidate_profiles cp join students s on s.id = cp.student_id left join student_placements sp on sp.student_id = s.id
        where s.school_id = ${schoolId} and (
          not exists (select 1 from internship_term_targets t where t.term_id = ${term.id})
          or exists (select 1 from internship_term_targets t where t.term_id = ${term.id}
                     and (t.program_id = sp.program_id or t.cohort_id = sp.cohort_id or t.class_id = sp.class_id)))`);
    }
    res.json({ publicId, status });
  });

  router.get("/:schoolId/internship-registrations", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const query = parse(z.object({ term: z.uuid().optional(), status: z.enum(REGISTRATION_STATUSES).optional(), q: z.string().trim().max(100).optional(), page: z.coerce.number().int().min(1).max(500).default(1) }), req.query);
    const like = query.q ? `%${query.q}%` : null;
    const where = and(eq(T.schoolId, schoolId), query.term ? eq(T.publicId, query.term) : undefined, query.status ? eq(R.status, query.status) : undefined,
      like ? or(ilike(usersTable.fullName, like), ilike(usersTable.email, like), ilike(studentsTable.studentCode, like)) : undefined);
    const [items, counts] = await Promise.all([
      db.select({
        publicId: R.publicId, route: R.route, status: R.status, eligibilityNote: R.eligibilityNote, availableFrom: R.availableFrom, availableTo: R.availableTo,
        workSchedule: R.workSchedule, daysPerWeek: R.daysPerWeek, remoteOk: R.remoteOk, shareGpa: R.shareGpa, note: R.note, emergencyContact: R.emergencyContact, submittedAt: R.submittedAt,
        provinces: sql<string[]>`coalesce((select array_agg(pv.name) from provinces pv where pv.id = any(${R.provinceIds})), '{}')`,
        termPublicId: T.publicId, termName: T.name,
        fullName: usersTable.fullName, email: usersTable.email, phone: usersTable.phone,
        studentCode: studentsTable.studentCode, major: studentsTable.major, gpa: studentsTable.gpa, creditsEarned: studentsTable.creditsEarned,
        placement: sql<{ publicId: string; companyName: string; status: string } | null>`(select json_build_object('publicId', p.public_id, 'companyName', p.company_name, 'status', p.status, 'schoolDecision', p.school_decision, 'companyDecision', p.company_decision)
          from internship_placements p where p.registration_id = ${R.id} order by p.created_at desc limit 1)`,
      }).from(R).innerJoin(T, eq(T.id, R.termId))
        .innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, R.profileId)).innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
        .leftJoin(studentsTable, eq(studentsTable.id, R.studentId))
        .where(where).orderBy(asc(R.submittedAt)).limit(50).offset((query.page - 1) * 50),
      db.select({ status: R.status, n: sql<number>`count(*)::int` }).from(R).innerJoin(T, eq(T.id, R.termId))
        .where(and(eq(T.schoolId, schoolId), query.term ? eq(T.publicId, query.term) : undefined)).groupBy(R.status),
    ]);
    res.json({ items, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])), page: query.page, pageSize: 50 });
  });

  router.post("/:schoolId/internship-registrations/:publicId/eligibility", async (req, res) => {
    const user = userOf(res);
    const { schoolId, publicId } = parse(schoolParam.extend(publicIdParam.shape), req.params);
    await requireSchoolAccess(user, schoolId);
    const body = parse(z.object({ decision: z.enum(["eligible", "ineligible"]), note: text(500).nullable().optional() }), req.body);
    if (body.decision === "ineligible" && !body.note) throw new HttpError(400, "Ghi lý do để sinh viên biết cần bổ sung gì.");
    const [reg] = await db.select({ id: R.id, profileId: R.profileId, status: R.status, termName: T.name }).from(R).innerJoin(T, eq(T.id, R.termId))
      .where(and(eq(R.publicId, publicId), eq(T.schoolId, schoolId)));
    if (!reg) throw new HttpError(404, "Không tìm thấy đăng ký.");
    if (!["submitted", "eligible", "ineligible"].includes(reg.status)) throw new HttpError(409, "Đăng ký đã có nơi thực tập hoặc đã rút.");
    await db.update(R).set({ status: body.decision, eligibilityNote: body.note ?? null, decidedBy: user.id, decidedAt: new Date() }).where(eq(R.id, reg.id));
    await notifyProfile(reg.profileId, body.decision === "eligible"
      ? { type: "internship_eligible", title: `Bạn đủ điều kiện tham gia ${reg.termName}`, link: "/student/internships" }
      : { type: "internship_ineligible", title: `Chưa đủ điều kiện tham gia ${reg.termName}`, body: body.note, link: "/student/internships" });
    res.json({ publicId, status: body.decision });
  });

  router.get("/:schoolId/internship-placements", async (req, res) => {
    const { schoolId } = parse(schoolParam, req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const query = parse(z.object({ term: z.uuid().optional(), view: z.enum(["queue", "waiting_company", "current", "closed", "all"]).default("queue"), page: z.coerce.number().int().min(1).max(500).default(1) }), req.query);
    const viewWhere = {
      queue: and(eq(P.status, "pending"), eq(P.schoolDecision, "pending")),
      waiting_company: and(eq(P.status, "pending"), eq(P.schoolDecision, "approved")),
      current: inArray(P.status, ["confirmed", "grading"]),
      closed: inArray(P.status, ["completed", "rejected", "cancelled", "transferred"]),
      all: undefined,
    }[query.view];
    const scope = and(eq(P.schoolId, schoolId), query.term ? eq(T.publicId, query.term) : undefined);
    const [items, counts] = await Promise.all([
      db.select({
        ...placementColumns, termPublicId: T.publicId, termName: T.name, termMinWeeks: T.minWeeks,
        fullName: usersTable.fullName, email: usersTable.email, studentCode: studentsTable.studentCode, major: studentsTable.major,
        companyVerified: sql<boolean>`${companiesTable.status} = 'active'`, companyIndustry: companiesTable.industry,
        lastLinkSentAt: sql<string | null>`(select max(created_at) from internship_confirmation_tokens k where k.placement_id = ${P.id})`,
      }).from(P).innerJoin(T, eq(T.id, P.termId)).innerJoin(R, eq(R.id, P.registrationId))
        .innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, P.profileId)).innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
        .leftJoin(studentsTable, eq(studentsTable.id, R.studentId)).leftJoin(companiesTable, eq(companiesTable.id, P.companyId))
        .where(and(scope, viewWhere)).orderBy(query.view === "current" ? asc(P.startDate) : asc(P.createdAt)).limit(50).offset((query.page - 1) * 50),
      db.execute<{ view: string; n: number } & Record<string, unknown>>(sql`
        select case when p.status = 'pending' and p.school_decision = 'pending' then 'queue'
                    when p.status = 'pending' then 'waiting_company'
                    when p.status in ('confirmed', 'grading') then 'current' else 'closed' end as view, count(*)::int as n
        from internship_placements p join internship_terms t on t.id = p.term_id
        where p.school_id = ${schoolId} ${query.term ? sql`and t.public_id = ${query.term}` : sql``}
        group by 1`),
    ]);
    // Warnings the reviewer should see before approving (F-TR2).
    const withWarnings = items.map((it) => {
      const warnings: string[] = [];
      if (!it.companyId) warnings.push("Doanh nghiệp chưa có trên CareerConnect (chưa xác minh mã số thuế).");
      else if (!it.companyVerified) warnings.push("Doanh nghiệp chưa được xác minh.");
      if (weeksBetween(it.startDate, it.endDate) < it.termMinWeeks) warnings.push(`Thời gian ngắn hơn ${it.termMinWeeks} tuần.`);
      if (/@(gmail|yahoo|hotmail|outlook|icloud)\./i.test(it.mentorEmail)) warnings.push("Người hướng dẫn dùng email cá nhân.");
      return { ...it, warnings };
    });
    res.json({ items: withWarnings, counts: Object.fromEntries(counts.rows.map((c) => [c.view, c.n])), page: query.page, pageSize: 50 });
  });

  async function ownedPlacement(schoolId: number, publicId: string) {
    const [pl] = await db.select().from(P).where(and(eq(P.publicId, publicId), eq(P.schoolId, schoolId)));
    if (!pl) throw new HttpError(404, "Không tìm thấy thỏa thuận thực tập.");
    return pl;
  }
  async function studentName(profileId: number) {
    const [u] = await db.select({ fullName: usersTable.fullName }).from(candidateProfilesTable).innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId)).where(eq(candidateProfilesTable.id, profileId));
    return u?.fullName ?? "sinh viên";
  }

  router.post("/:schoolId/internship-placements/:publicId/decision", async (req, res) => {
    const user = userOf(res);
    const { schoolId, publicId } = parse(schoolParam.extend(publicIdParam.shape), req.params);
    const school = await requireSchoolAccess(user, schoolId);
    const body = parse(z.object({ decision: z.enum(["approved", "rejected"]), note: text(1000).nullable().optional() }), req.body);
    if (body.decision === "rejected" && !body.note) throw new HttpError(400, "Ghi lý do để sinh viên biết cần tìm nơi khác hay bổ sung gì.");
    const pl = await ownedPlacement(schoolId, publicId);
    if (pl.status !== "pending" || pl.schoolDecision !== "pending") throw new HttpError(409, "Thỏa thuận này đã được trường quyết định.");
    await db.update(P).set({ schoolDecision: body.decision, schoolDecidedBy: user.id, schoolDecidedAt: new Date(), schoolNote: body.note ?? null }).where(eq(P.id, pl.id));
    let confirmation: { url: string; emailDelivery: MailDelivery } | null = null;
    const after = await settle(pl.id);
    if (body.decision === "approved" && after.status === "pending" && after.companyDecision === "pending") {
      confirmation = await issueConfirmationLink(after, school.schoolName, await studentName(pl.profileId));
      if (after.companyId) await notifyCompany(after.companyId, { type: "internship_confirmation_requested", title: `${school.schoolName} đề nghị xác nhận tiếp nhận thực tập`, body: after.position, link: "/employer/interns" });
      await notifyProfile(pl.profileId, { type: "internship_school_approved", title: `Trường đã duyệt nơi thực tập ${pl.companyName}`, body: "Đang chờ doanh nghiệp xác nhận tiếp nhận.", link: "/student/internships" });
    }
    res.json({ publicId, status: after.status, schoolDecision: body.decision, confirmationUrl: confirmation?.url ?? null, emailDelivery: confirmation?.emailDelivery ?? null });
  });

  router.post("/:schoolId/internship-placements/:publicId/confirmation-link", async (req, res) => {
    const { schoolId, publicId } = parse(schoolParam.extend(publicIdParam.shape), req.params);
    const school = await requireSchoolAccess(userOf(res), schoolId);
    const pl = await ownedPlacement(schoolId, publicId);
    if (pl.status !== "pending" || pl.schoolDecision !== "approved" || pl.companyDecision !== "pending") throw new HttpError(409, "Thỏa thuận này không còn chờ doanh nghiệp xác nhận.");
    const link = await issueConfirmationLink(pl, school.schoolName, await studentName(pl.profileId));
    res.json({ confirmationUrl: link.url, emailDelivery: link.emailDelivery });
  });

  router.post("/:schoolId/internship-placements/:publicId/cancel", async (req, res) => {
    const { schoolId, publicId } = parse(schoolParam.extend(publicIdParam.shape), req.params);
    await requireSchoolAccess(userOf(res), schoolId);
    const { reason } = parse(z.object({ reason: text(1000).pipe(z.string().min(5, "Ghi lý do hủy")) }), req.body);
    const pl = await ownedPlacement(schoolId, publicId);
    if (!["pending", "confirmed"].includes(pl.status)) throw new HttpError(409, "Thỏa thuận này không hủy được.");
    await db.transaction(async (tx) => {
      await tx.update(P).set({ status: "cancelled", cancelReason: reason }).where(eq(P.id, pl.id));
      await tx.update(R).set({ status: "eligible" }).where(and(eq(R.id, pl.registrationId), eq(R.status, "placed")));
      await tx.update(internshipConfirmationTokensTable).set({ usedAt: new Date() }).where(and(eq(internshipConfirmationTokensTable.placementId, pl.id), isNull(internshipConfirmationTokensTable.usedAt)));
    });
    await notifyProfile(pl.profileId, { type: "internship_cancelled", title: `Nhà trường đã hủy thỏa thuận thực tập tại ${pl.companyName}`, body: reason, link: "/student/internships" });
    if (pl.companyId) await notifyCompany(pl.companyId, { type: "internship_cancelled", title: "Một thỏa thuận thực tập đã bị nhà trường hủy", body: reason, link: "/employer/interns" });
    res.json({ publicId, status: "cancelled" });
  });

  return router;
}

// ═════════════════════════════════════════════════════════════════════════════
// Doanh nghiệp và người hướng dẫn
// ═════════════════════════════════════════════════════════════════════════════
const companyDecisionBody = z.object({
  decision: z.enum(["confirmed", "declined"]),
  note: text(1000).nullable().optional(),
  startDate: isoDate.optional(), endDate: isoDate.optional(),
  workSchedule: z.enum(WORK_SCHEDULES).optional(),
  daysPerWeek: z.number().int().min(1).max(7).nullable().optional(),
  stipendVnd: z.number().int().min(0).max(200_000_000).nullable().optional(),
  workAddress: text(300).optional(),
  mentorName: text(120).optional(), mentorTitle: text(120).nullable().optional(), mentorPhone: phone.nullable().optional(),
});

/** Records the company's answer, keeping what the school approved unless the company corrects it. */
async function applyCompanyDecision(pl: InternshipPlacement, body: z.infer<typeof companyDecisionBody>, signer: { name: string; title: string | null; email: string; ip: string | null }) {
  if (pl.status !== "pending" || pl.companyDecision !== "pending") throw new HttpError(409, "Doanh nghiệp đã trả lời đề nghị này.");
  if (body.decision === "declined" && !body.note) throw new HttpError(400, "Ghi lý do từ chối để sinh viên và nhà trường biết.");
  const startDate = body.startDate ?? pl.startDate;
  const endDate = body.endDate ?? pl.endDate;
  if (endDate <= startDate) throw new HttpError(400, "Ngày kết thúc phải sau ngày bắt đầu.");
  await db.update(P).set({
    companyDecision: body.decision, companyDecidedAt: new Date(), companyNote: body.note ?? null,
    companySignerName: signer.name, companySignerTitle: signer.title, companySignerEmail: signer.email, companySignerIp: signer.ip,
    ...(body.decision === "confirmed" ? {
      startDate, endDate,
      ...(body.workSchedule ? { workSchedule: body.workSchedule } : {}),
      ...(body.daysPerWeek !== undefined ? { daysPerWeek: body.daysPerWeek } : {}),
      ...(body.stipendVnd !== undefined ? { stipendVnd: body.stipendVnd } : {}),
      ...(body.workAddress ? { workAddress: body.workAddress } : {}),
      ...(body.mentorName ? { mentorName: body.mentorName } : {}),
      ...(body.mentorTitle !== undefined ? { mentorTitle: body.mentorTitle } : {}),
      ...(body.mentorPhone !== undefined ? { mentorPhone: body.mentorPhone } : {}),
    } : {}),
  }).where(eq(P.id, pl.id));
  await db.update(internshipConfirmationTokensTable).set({ usedAt: new Date() }).where(and(eq(internshipConfirmationTokensTable.placementId, pl.id), eq(internshipConfirmationTokensTable.purpose, "confirm"), isNull(internshipConfirmationTokensTable.usedAt)));
  const after = await settle(pl.id);
  await notifySchool(pl.schoolId, {
    type: body.decision === "confirmed" ? "internship_company_confirmed" : "internship_company_declined",
    title: body.decision === "confirmed" ? `${pl.companyName} đã xác nhận tiếp nhận thực tập` : `${pl.companyName} từ chối tiếp nhận thực tập`,
    body: body.note ?? pl.position, link: "/school-admin/internships",
  });
  if (body.decision === "confirmed" && after.status === "pending") {
    await notifyProfile(pl.profileId, { type: "internship_company_confirmed", title: `${pl.companyName} đã đồng ý nhận bạn thực tập`, body: "Đang chờ nhà trường duyệt.", link: "/student/internships" });
  }
  return after;
}

export function internshipEmployerRoutes(auth: ReturnType<typeof createAuth>): Router {
  const router = Router();
  router.use(auth.requireUser);
  const writeLimit = rateLimit({ windowMs: 60_000, max: 60, key: (_req, res) => `eint:${userOf(res).id}` });

  router.get("/companies/:companyId/internship-placements", async (req, res) => {
    const { companyId } = parse(z.object({ companyId: z.coerce.number().int().positive() }), req.params);
    await requireCompanyRole(userOf(res), companyId);
    const query = parse(z.object({ view: z.enum(["requests", "current", "closed"]).default("requests") }), req.query);
    const where = {
      requests: and(eq(P.status, "pending"), eq(P.companyDecision, "pending")),
      current: or(inArray(P.status, ["confirmed", "grading"]), and(eq(P.status, "pending"), eq(P.companyDecision, "confirmed"))),
      closed: inArray(P.status, ["completed", "rejected", "cancelled", "transferred"]),
    }[query.view];
    const [items, counts] = await Promise.all([
      db.select({
        ...placementColumns, termName: T.name, termKind: T.kind, termMinWeeks: T.minWeeks, schoolName: schoolsTable.name,
        schoolContactName: T.contactName, schoolContactEmail: T.contactEmail, schoolContactPhone: T.contactPhone,
        fullName: usersTable.fullName, email: usersTable.email, phone: usersTable.phone, major: studentsTable.major,
        academicYearNo: studentsTable.academicYearNo, shareGpa: R.shareGpa, gpa: sql<string | null>`case when ${R.shareGpa} then ${studentsTable.gpa} end`,
      }).from(P).innerJoin(T, eq(T.id, P.termId)).innerJoin(schoolsTable, eq(schoolsTable.id, P.schoolId)).innerJoin(R, eq(R.id, P.registrationId))
        .innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, P.profileId)).innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
        .leftJoin(studentsTable, eq(studentsTable.id, R.studentId))
        .where(and(eq(P.companyId, companyId), where)).orderBy(asc(P.startDate)).limit(100),
      db.execute<{ view: string; n: number } & Record<string, unknown>>(sql`
        select case when status = 'pending' and company_decision = 'pending' then 'requests'
                    when status in ('confirmed', 'grading') or (status = 'pending' and company_decision = 'confirmed') then 'current'
                    else 'closed' end as view, count(*)::int as n
        from internship_placements where company_id = ${companyId} group by 1`),
    ]);
    res.json({ items, counts: Object.fromEntries(counts.rows.map((c) => [c.view, c.n])) });
  });

  router.post("/internship-placements/:publicId/decision", writeLimit, async (req, res) => {
    const user = userOf(res);
    const { publicId } = parse(publicIdParam, req.params);
    const body = parse(companyDecisionBody, req.body);
    const [pl] = await db.select().from(P).where(eq(P.publicId, publicId));
    if (!pl || !pl.companyId) throw new HttpError(404, "Không tìm thấy đề nghị thực tập.");
    await requireCompanyRole(user, pl.companyId, "RECRUITER");
    const after = await applyCompanyDecision(pl, body, { name: user.fullName, title: null, email: user.email, ip: null });
    res.json({ publicId, status: after.status, companyDecision: body.decision });
  });

  return router;
}

/** Public, token-based confirmation for mentors without an account (INT-04). */
export function internshipConfirmationRoutes(): Router {
  const router = Router();
  const limit = rateLimit({ windowMs: 10 * 60_000, max: 30, key: (req) => `conf:${req.ip}` });
  router.use("/internship-confirmations", limit);

  async function byToken(token: string) {
    if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) throw new HttpError(404, "Đường link không hợp lệ.");
    const [row] = await db.select({ token: internshipConfirmationTokensTable, placement: P }).from(internshipConfirmationTokensTable)
      .innerJoin(P, eq(P.id, internshipConfirmationTokensTable.placementId)).where(and(eq(internshipConfirmationTokensTable.tokenHash, hashToken(token)), eq(internshipConfirmationTokensTable.purpose, "confirm")));
    if (!row) throw new HttpError(404, "Đường link không hợp lệ hoặc đã được thay bằng link mới.");
    if (row.token.usedAt) throw new HttpError(410, "Đường link đã được sử dụng hoặc đã bị thay bằng link mới.");
    if (row.token.expiresAt.getTime() < Date.now()) throw new HttpError(410, "Đường link đã hết hạn. Liên hệ nhà trường để nhận link mới.");
    return row;
  }

  router.get("/internship-confirmations/:token", async (req, res) => {
    const { placement: pl, token } = await byToken(String(req.params.token));
    const [info] = await db.select({
      studentName: usersTable.fullName, schoolName: schoolsTable.name, termName: T.name, termKind: T.kind, termMinWeeks: T.minWeeks,
      contactName: T.contactName, contactEmail: T.contactEmail, contactPhone: T.contactPhone, major: studentsTable.major, academicYearNo: studentsTable.academicYearNo,
    }).from(P).innerJoin(T, eq(T.id, P.termId)).innerJoin(schoolsTable, eq(schoolsTable.id, P.schoolId)).innerJoin(R, eq(R.id, P.registrationId))
      .innerJoin(candidateProfilesTable, eq(candidateProfilesTable.id, P.profileId)).innerJoin(usersTable, eq(usersTable.id, candidateProfilesTable.userId))
      .leftJoin(studentsTable, eq(studentsTable.id, R.studentId)).where(eq(P.id, pl.id));
    res.json({
      ...info, expiresAt: token.expiresAt, companyName: pl.companyName, position: pl.position, department: pl.department, workAddress: pl.workAddress,
      jobDescription: pl.jobDescription, startDate: pl.startDate, endDate: pl.endDate, workSchedule: pl.workSchedule, daysPerWeek: pl.daysPerWeek,
      stipendVnd: pl.stipendVnd, mentorName: pl.mentorName, mentorTitle: pl.mentorTitle, mentorEmail: pl.mentorEmail, mentorPhone: pl.mentorPhone,
    });
  });

  router.post("/internship-confirmations/:token", async (req: Request, res) => {
    const { placement: pl, token } = await byToken(String(req.params.token));
    const body = parse(companyDecisionBody.extend({
      signerName: text(120).pipe(z.string().min(2, "Nhập họ tên người xác nhận")),
      signerTitle: text(120).pipe(z.string().min(2, "Nhập chức vụ")),
      authority: z.literal(true, { error: "Cần xác nhận anh/chị có thẩm quyền tiếp nhận sinh viên" }),
    }), req.body);
    const after = await applyCompanyDecision(pl, body, { name: body.signerName, title: body.signerTitle, email: token.email, ip: req.ip ?? null });
    res.json({ status: after.status, companyDecision: body.decision });
  });

  return router;
}

// ═════════════════════════════════════════════════════════════════════════════
// Nối với quy trình tuyển dụng (đường A, INT-05) và hồ sơ phía doanh nghiệp (INT-07)
// ═════════════════════════════════════════════════════════════════════════════
/**
 * A company marks an internship applicant "hired". If the student registered a school term with route "apply" and has
 * no live placement, this becomes a placement the company has already confirmed and the school still has to approve.
 */
export async function onInternshipHired(applicationId: number, actor: User): Promise<void> {
  const [row] = await db.select({
    profileId: jobApplicationsTable.profileId, kind: jobPostingsTable.kind, companyId: jobPostingsTable.companyId, title: jobPostingsTable.title,
    address: jobPostingsTable.address, startDate: jobPostingsTable.internshipStartDate, endDate: jobPostingsTable.internshipEndDate,
    schedule: jobPostingsTable.workSchedule, daysPerWeek: jobPostingsTable.daysPerWeek, mentor: jobPostingsTable.mentor,
    stipend: jobPostingsTable.salaryMin, description: jobPostingsTable.description, companyName: companiesTable.name, taxCode: companiesTable.taxCode,
  }).from(jobApplicationsTable).innerJoin(jobPostingsTable, eq(jobPostingsTable.id, jobApplicationsTable.jobPostingId))
    .leftJoin(companiesTable, eq(companiesTable.id, jobPostingsTable.companyId)).where(eq(jobApplicationsTable.id, applicationId));
  if (!row || row.kind !== "internship" || !row.companyId || !row.companyName) return;
  const [reg] = await db.select({ reg: R, term: T }).from(R).innerJoin(T, eq(T.id, R.termId))
    .where(and(eq(R.profileId, row.profileId), eq(R.route, "apply"), inArray(R.status, ["submitted", "eligible"]), inArray(T.status, ["open", "closed"]),
      sql`not exists (select 1 from internship_placements p where p.registration_id = ${R.id} and p.status in ('pending', 'confirmed', 'grading'))`))
    .orderBy(desc(R.submittedAt)).limit(1);
  if (!reg) return;
  const startDate = row.startDate && row.startDate >= reg.reg.availableFrom ? row.startDate : reg.reg.availableFrom;
  const endDate = row.endDate && row.endDate > startDate ? row.endDate : reg.reg.availableTo;
  const [pl] = await db.insert(P).values({
    registrationId: reg.reg.id, termId: reg.term.id, schoolId: reg.term.schoolId, profileId: row.profileId, route: "apply",
    companyId: row.companyId, companyName: row.companyName, companyTaxCode: row.taxCode, jobApplicationId: applicationId,
    position: row.title, workAddress: row.address, jobDescription: row.description.slice(0, 2000), startDate, endDate,
    workSchedule: row.schedule ?? reg.reg.workSchedule, daysPerWeek: row.daysPerWeek ?? reg.reg.daysPerWeek, stipendVnd: row.stipend,
    mentorName: row.mentor?.name ?? actor.fullName, mentorTitle: row.mentor?.title ?? null, mentorEmail: (row.mentor?.email ?? actor.email).toLowerCase(), mentorPhone: row.mentor?.phone ?? null,
    companyDecision: "confirmed", companyDecidedAt: new Date(), companySignerName: actor.fullName, companySignerEmail: actor.email,
  }).onConflictDoNothing().returning();
  if (!pl) return;
  await notifySchool(reg.term.schoolId, { type: "internship_placement_submitted", title: `${row.companyName} nhận sinh viên thực tập, cần trường duyệt`, body: row.title, link: "/school-admin/internship-queue" });
  await notifyProfile(row.profileId, { type: "internship_company_confirmed", title: `${row.companyName} nhận bạn thực tập`, body: `Đã gửi nhà trường duyệt để tính vào ${reg.term.name}.`, link: "/student/internships" });
}

/** INT-05: a company may hire before the school opens its term, so registering afterwards must pick that result up. */
async function linkEarlierHire(profileId: number): Promise<void> {
  const [hire] = await db.select({ applicationId: jobApplicationsTable.id, actor: usersTable }).from(jobApplicationsTable)
    .innerJoin(jobPostingsTable, eq(jobPostingsTable.id, jobApplicationsTable.jobPostingId))
    .innerJoin(applicationEventsTable, and(eq(applicationEventsTable.applicationId, jobApplicationsTable.id), eq(applicationEventsTable.toStage, "hired")))
    .innerJoin(usersTable, eq(usersTable.id, applicationEventsTable.actorUserId))
    .where(and(eq(jobApplicationsTable.profileId, profileId), eq(jobApplicationsTable.stage, "hired"), eq(jobPostingsTable.kind, "internship"),
      sql`${applicationEventsTable.createdAt} > now() - interval '180 days'`,
      sql`not exists (select 1 from internship_placements p where p.job_application_id = ${jobApplicationsTable.id})`))
    .orderBy(desc(applicationEventsTable.createdAt)).limit(1);
  if (hire) await onInternshipHired(hire.applicationId, hire.actor);
}

/** What a company sees about the school side of an internship applicant (3.4 b). GPA only when the student allows it. */
export async function internshipContextForApplication(profileId: number) {
  const [row] = await db.select({
    termName: T.name, termKind: T.kind, startDate: T.startDate, endDate: T.endDate, minWeeks: T.minWeeks, schoolName: schoolsTable.name,
    contactName: T.contactName, contactEmail: T.contactEmail, contactPhone: T.contactPhone,
    availableFrom: R.availableFrom, availableTo: R.availableTo, workSchedule: R.workSchedule, daysPerWeek: R.daysPerWeek, remoteOk: R.remoteOk,
    shareGpa: R.shareGpa, status: R.status, studentMajor: studentsTable.major, academicYearNo: studentsTable.academicYearNo,
    gpa: sql<string | null>`case when ${R.shareGpa} then ${studentsTable.gpa} end`,
    provinces: sql<string[]>`coalesce((select array_agg(pv.name) from provinces pv where pv.id = any(${R.provinceIds})), '{}')`,
  }).from(R).innerJoin(T, eq(T.id, R.termId)).innerJoin(schoolsTable, eq(schoolsTable.id, T.schoolId)).leftJoin(studentsTable, eq(studentsTable.id, R.studentId))
    .where(and(eq(R.profileId, profileId), inArray(R.status, ["submitted", "eligible", "placed"]), inArray(T.status, ["open", "closed", "grading"])))
    .orderBy(desc(R.submittedAt)).limit(1);
  return row ?? null;
}

