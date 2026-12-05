import { Router, type IRouter } from "express";
import { and, eq, sql } from "drizzle-orm";
import { candidatesTable, db, schoolsTable, simulatedTestAccountsTable, studentsTable } from "@workspace/db";

const router: IRouter = Router();

router.get("/admin/users", async (req, res): Promise<void> => {
  const page = Math.max(1, Number.parseInt(String(req.query.page ?? "1"), 10) || 1);
  const limit = Math.min(100, Math.max(20, Number.parseInt(String(req.query.limit ?? "50"), 10) || 50));
  const offset = (page - 1) * limit;
  const search = String(req.query.search ?? "").trim().slice(0, 100);
  const role = req.query.role === "STUDENT" || req.query.role === "CANDIDATE" ? req.query.role : "";
  const login = req.query.login === "enabled" || req.query.login === "disabled" ? req.query.login : "";
  const province = String(req.query.province ?? "").trim().slice(0, 100);

  const roleCondition = role ? sql`p.role = ${role}` : sql`true`;
  const searchPattern = `%${search}%`;
  const isExactEmail = search.includes("@");
  const searchCondition = search
    ? isExactEmail
      ? sql`p.email = ${search.toLowerCase()}`
      : sql`(p.full_name ILIKE ${searchPattern} OR p.email ILIKE ${searchPattern})`
    : sql`true`;
  const loginCondition = login === "enabled"
    ? sql`a.id IS NOT NULL AND a.active = true`
    : login === "disabled"
      ? sql`(a.id IS NULL OR a.active = false)`
      : sql`true`;
  const provinceCondition = province ? sql`s.province = ${province}` : sql`true`;

  const profiles = sql`
    SELECT id, full_name, email, school_id, created_at, 'STUDENT'::text AS role, 'student'::text AS profile_type
    FROM students
    UNION ALL
    SELECT id, full_name, email, school_id, created_at, 'CANDIDATE'::text AS role, 'candidate'::text AS profile_type
    FROM candidates
  `;

  const listQuery = sql`
    WITH p AS (${profiles})
    SELECT
      p.profile_type || '-' || p.id AS id,
      p.full_name AS "fullName",
      p.email,
      p.role,
      p.profile_type AS "profileType",
      p.id AS "profileId",
      p.created_at AS "createdAt",
      s.name AS "tenantName",
      COALESCE(a.active, false) AS "loginEnabled"
    FROM p
    LEFT JOIN simulated_test_accounts a
      ON a.profile_type = p.profile_type AND a.profile_id = p.id
    LEFT JOIN schools s ON s.id = p.school_id
    WHERE ${roleCondition} AND ${searchCondition} AND ${loginCondition} AND ${provinceCondition}
    LIMIT ${limit} OFFSET ${offset}
  `;

  const summaryResult = await db.execute(sql`
    SELECT
      (SELECT COUNT(*)::int FROM students) AS students,
      (SELECT COUNT(*)::int FROM candidates) AS candidates,
      (SELECT COUNT(*)::int FROM simulated_test_accounts WHERE active = true) AS login_enabled
  `);
  const students = Number(summaryResult.rows[0]?.students ?? 0);
  const candidates = Number(summaryResult.rows[0]?.candidates ?? 0);
  const loginEnabled = Number(summaryResult.rows[0]?.login_enabled ?? 0);
  const enabledForRoleResult = role ? await db.execute(sql`
    SELECT COUNT(*)::int AS total
    FROM simulated_test_accounts
    WHERE active = true AND profile_type = ${role === "STUDENT" ? "student" : "candidate"}
  `) : null;
  const enabledForRole = role ? Number(enabledForRoleResult?.rows[0]?.total ?? 0) : loginEnabled;
  const base = role === "STUDENT" ? students : role === "CANDIDATE" ? candidates : students + candidates;

  let total: number;
  if (!search && !province) {
    total = login === "enabled" ? enabledForRole : login === "disabled" ? base - enabledForRole : base;
  } else {
    const countResult = await db.execute(sql`
      WITH p AS (${profiles})
      SELECT COUNT(*)::int AS total
      FROM p
      LEFT JOIN simulated_test_accounts a
        ON a.profile_type = p.profile_type AND a.profile_id = p.id
      LEFT JOIN schools s ON s.id = p.school_id
      WHERE ${roleCondition} AND ${searchCondition} AND ${loginCondition} AND ${provinceCondition}
    `);
    total = Number(countResult.rows[0]?.total ?? 0);
  }

  const result = await db.execute(listQuery);
  res.json({
    users: result.rows,
    pagination: { page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) },
    summary: { total: students + candidates, students, candidates, loginEnabled },
  });
});

router.get("/admin/users/:profileType/:profileId", async (req, res): Promise<void> => {
  const profileType = req.params.profileType;
  const profileId = Number.parseInt(req.params.profileId, 10);
  if ((profileType !== "student" && profileType !== "candidate") || !Number.isInteger(profileId) || profileId < 1) {
    res.status(400).json({ error: "Hồ sơ không hợp lệ" });
    return;
  }

  if (profileType === "student") {
    const [profile] = await db.select({
      id: studentsTable.id,
      fullName: studentsTable.fullName,
      email: studentsTable.email,
      studentCode: studentsTable.studentCode,
      major: studentsTable.major,
      gpa: studentsTable.gpa,
      graduationYear: studentsTable.graduationYear,
      status: studentsTable.status,
      schoolId: studentsTable.schoolId,
      schoolName: schoolsTable.name,
      createdAt: studentsTable.createdAt,
      updatedAt: studentsTable.updatedAt,
      loginEnabled: simulatedTestAccountsTable.active,
    })
      .from(studentsTable)
      .leftJoin(schoolsTable, eq(studentsTable.schoolId, schoolsTable.id))
      .leftJoin(simulatedTestAccountsTable, and(
        eq(simulatedTestAccountsTable.profileType, "student"),
        eq(simulatedTestAccountsTable.profileId, studentsTable.id),
      ))
      .where(eq(studentsTable.id, profileId));
    if (!profile) {
      res.status(404).json({ error: "Không tìm thấy hồ sơ sinh viên" });
      return;
    }
    res.json({ profileType, role: "STUDENT", ...profile, loginEnabled: profile.loginEnabled === true });
    return;
  }

  const [profile] = await db.select({
    id: candidatesTable.id,
    fullName: candidatesTable.fullName,
    email: candidatesTable.email,
    avatar: candidatesTable.avatar,
    major: candidatesTable.major,
    gpa: candidatesTable.gpa,
    experienceYears: candidatesTable.experienceYears,
    currentTitle: candidatesTable.currentTitle,
    salaryExpectation: candidatesTable.salaryExpectation,
    skills: candidatesTable.skills,
    bio: candidatesTable.bio,
    status: candidatesTable.status,
    schoolId: candidatesTable.schoolId,
    schoolName: schoolsTable.name,
    createdAt: candidatesTable.createdAt,
    updatedAt: candidatesTable.updatedAt,
    loginEnabled: simulatedTestAccountsTable.active,
  })
    .from(candidatesTable)
    .leftJoin(schoolsTable, eq(candidatesTable.schoolId, schoolsTable.id))
    .leftJoin(simulatedTestAccountsTable, and(
      eq(simulatedTestAccountsTable.profileType, "candidate"),
      eq(simulatedTestAccountsTable.profileId, candidatesTable.id),
    ))
    .where(eq(candidatesTable.id, profileId));
  if (!profile) {
    res.status(404).json({ error: "Không tìm thấy hồ sơ người đi làm" });
    return;
  }
  res.json({ profileType, role: "CANDIDATE", ...profile, loginEnabled: profile.loginEnabled === true });
});

export default router;