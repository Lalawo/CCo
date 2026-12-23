/**
 * Students asking companies for an internship (spec INT-15 … INT-18) against a real PostgreSQL database.
 * Same requirements as internship.integration.test.ts: a DISPOSABLE database with every migration applied.
 */
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
process.env.SMTP_HOST = "";

let base = "";
let close: () => Promise<void> = async () => {};
let query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> = async () => ({ rows: [] });
const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);

async function call(method: string, path: string, as?: string, body?: unknown): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}${path}`, {
    method, headers: { "content-type": "application/json", ...(as ? { "x-test-user": as } : {}) }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const raw = await response.text();
  return { status: response.status, body: raw ? JSON.parse(raw) : null };
}

before(async () => {
  if (!url) return;
  const { createRecruitmentRouter } = await import("./index");
  const { pool } = await import("@workspace/db");
  const app = express();
  app.use(express.json());
  app.use("/api", createRecruitmentRouter(async (req) => {
    const id = req.header("x-test-user");
    return id ? { authId: `test_${id}`, loadProfile: async () => ({ email: `${id}@test.local`, emailVerified: true, fullName: `User ${id}`, avatarUrl: null }) } : null;
  }));
  const server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  close = async () => { server.close(); await pool.end(); };
  query = (sql, params) => pool.query(sql, params as any[]);
  await query(`truncate users, job_postings, skills restart identity cascade`);
  await query(`delete from companies where tax_code like '97%'`);
  await query(`delete from school_memberships where user_id like 'test_%'`);
  await query(`delete from students where email like '%@test.local'`);
});
after(() => close());

test("internship requests: ask, talk, accept, choose, school approves", { skip: !url }, async () => {
  for (const who of ["dean", "an", "binh", "hr1", "hr2", "hr3"]) await call("GET", "/v2/me", who);
  const school = (await query(`insert into schools(name, province, description, type) values ('Trường Đề Nghị Kiểm Thử', 'Hà Nội', 'Trường dùng cho kiểm thử', 'university') returning id`)).rows[0].id as number;
  await query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_dean', 'SCHOOL_ADMIN')`, [school]);
  await query(`insert into students(school_id, student_code, full_name, email, major, gpa, credits_earned, academic_year_no) values ($1, 'SV101', 'Nguyễn Văn An', 'an@test.local', 'Công nghệ thông tin', '3.20', 120, 4)`, [school]);
  const company = async (hr: string, tax: string, name: string) => {
    const id = (await query(`insert into companies(name, tax_code, industry, province, description, size, status) values ($1, $2, 'Công nghệ thông tin', 'Hà Nội', 'Doanh nghiệp kiểm thử', '10-49', 'active') returning id`, [name, tax])).rows[0].id as number;
    await query(`insert into company_memberships(company_id, user_id, role) select $1, id, 'OWNER' from users where email = $2`, [id, `${hr}@test.local`]);
    return id;
  };
  const c1 = await company("hr1", "9700000001", "Công ty Kiểm Thử Một");
  const c2 = await company("hr2", "9700000002", "Công ty Kiểm Thử Hai");
  const c3 = await company("hr3", "9700000003", "Công ty Kiểm Thử Ba");

  // ── INT-15: only companies that can answer are listed ──
  await query(`insert into companies(name, tax_code, industry, province, description, size, status) values ('Công ty Không Người Đọc', '9700000009', 'Công nghệ thông tin', 'Hà Nội', 'x', '10-49', 'active')`);
  assert.equal((await call("PUT", `/v2/employer/companies/${c3}/internship-intake`, "hr1", { open: false, majors: [], note: null })).status, 403);
  assert.equal((await call("PUT", `/v2/employer/companies/${c3}/internship-intake`, "hr3", { open: false, majors: [], note: null })).status, 200);
  assert.equal((await call("PUT", `/v2/employer/companies/${c1}/internship-intake`, "hr1", { open: true, majors: ["Công nghệ thông tin"], note: "Nhận sinh viên năm cuối" })).status, 200);
  const list = await call("GET", "/v2/internship-companies?q=Kiểm Thử");
  assert.deepEqual(list.body.items.map((c: any) => c.id).sort(), [c1, c2].sort(), JSON.stringify(list.body));
  assert.equal(list.body.items.find((c: any) => c.id === c1).repliedPercent, null, "no reply rate without enough data");
  assert.equal((await call("GET", "/v2/internship-companies?q=Không Người Đọc")).body.total, 0);

  const input = {
    companyId: c1, purpose: "graduation", position: "Lập trình web", thesisTopic: "Hệ thống quản lý kho", startDate: day(30), endDate: day(30 + 7 * 12), workSchedule: "full_time",
    introduction: "Em là sinh viên năm cuối, đã làm hai đồ án web bằng React và muốn thực tập tại công ty để hoàn thành đồ án tốt nghiệp về quản lý kho.", shareGpa: false, consent: true,
  };
  assert.equal((await call("POST", "/v2/me/internship-requests", undefined, input)).status, 401);
  assert.equal((await call("POST", "/v2/me/internship-requests", "an", { ...input, consent: false })).status, 400);
  assert.equal((await call("POST", "/v2/me/internship-requests", "an", { ...input, companyId: c3 })).status, 409, "requests are switched off");
  assert.equal((await call("POST", "/v2/me/internship-requests", "binh", input)).status, 400, "someone without a school must name it");
  const first = await call("POST", "/v2/me/internship-requests", "an", input);
  assert.equal(first.status, 201, JSON.stringify(first.body));
  assert.equal((await call("POST", "/v2/me/internship-requests", "an", input)).status, 409, "one live request per company");
  const second = await call("POST", "/v2/me/internship-requests", "an", { ...input, companyId: c2 });
  assert.equal(second.status, 201);
  const id = first.body.publicId as string;

  // ── INT-16: only the two sides can read and write; GPA stays hidden unless shared ──
  assert.equal((await call("GET", `/v2/me/internship-requests/${id}`, "binh")).status, 404);
  assert.equal((await call("GET", `/v2/employer/internship-requests/${id}`, "hr2")).status, 403);
  assert.equal((await call("GET", `/v2/employer/companies/${c1}/internship-requests`, "hr2")).status, 403);
  assert.equal((await call("GET", `/v2/employer/companies/${c1}/internship-requests`, "hr1")).body.counts.unseen, 1);
  const seen = await call("GET", `/v2/employer/internship-requests/${id}`, "hr1");
  assert.equal(seen.body.email, "an@test.local");
  assert.equal(seen.body.gpa, null);
  assert.equal(seen.body.verifiedBySchool, true);
  assert.equal((await call("POST", `/v2/employer/internship-requests/${id}/messages`, "hr2", { body: "x" })).status, 403);
  assert.equal((await call("POST", `/v2/employer/internship-requests/${id}/messages`, "hr1", { body: "Em gửi thêm link sản phẩm nhé." })).status, 201);
  let mine = (await call("GET", "/v2/me/internship-requests", "an")).body.items.find((i: any) => i.publicId === id);
  assert.equal(mine.status, "discussing");
  assert.equal(mine.unread, 1);
  assert.ok(mine.companyViewedAt);
  await call("GET", `/v2/me/internship-requests/${id}`, "an");
  assert.equal((await call("POST", `/v2/me/internship-requests/${id}/messages`, "an", { body: "Dạ em gửi link ạ." })).status, 201);
  mine = (await call("GET", "/v2/me/internship-requests", "an")).body.items.find((i: any) => i.publicId === id);
  assert.equal(mine.unread, 0);

  // ── INT-17: accept with conditions, then the student chooses ──
  const offer = {
    position: "Thực tập sinh lập trình web", workAddress: "12 Duy Tân, Cầu Giấy, Hà Nội", jobDescription: "Tham gia xây dựng và kiểm thử phân hệ quản lý kho cùng nhóm sản phẩm của công ty.",
    startDate: day(30), endDate: day(30 + 7 * 8), workSchedule: "full_time", daysPerWeek: null, stipendVnd: 3_000_000, mentorName: "Lê Hướng Dẫn", mentorTitle: "Trưởng nhóm", mentorEmail: "Mentor@kiemthu.vn", mentorPhone: null,
  };
  assert.equal((await call("POST", `/v2/me/internship-requests/${id}/choose`, "an")).status, 409, "nothing to choose yet");
  assert.equal((await call("POST", `/v2/employer/internship-requests/${id}/decision`, "hr1", { decision: "declined", note: "" })).status, 400, "a refusal needs a reason");
  assert.equal((await call("POST", `/v2/employer/internship-requests/${id}/decision`, "hr1", { decision: "accepted", offer })).status, 200);
  assert.match((await call("POST", `/v2/me/internship-requests/${id}/choose`, "an")).body.error, /Đăng ký đợt/);

  const term = await call("POST", `/v2/school/${school}/internship-terms`, "dean", {
    name: "Thực tập tốt nghiệp kiểm thử", academicYear: "2026-2027", kind: "graduation", registrationDeadline: day(20), startDate: day(30), endDate: day(30 + 7 * 12), minWeeks: 10,
  });
  await call("POST", `/v2/school/${school}/internship-terms/${term.body.publicId}/status`, "dean", { status: "open" });
  const registered = await call("POST", `/v2/me/internships/terms/${term.body.publicId}/register`, "an", {
    route: "apply", availableFrom: day(30), availableTo: day(30 + 7 * 12), emergencyContact: { name: "Nguyễn Văn Bố", relation: "Bố", phone: "0912345678" }, commitment: true,
  });
  assert.equal(registered.status, 201, JSON.stringify(registered.body));
  assert.match((await call("POST", `/v2/me/internship-requests/${id}/choose`, "an")).body.error, /10 tuần/, "too short for the school's term");
  assert.equal((await call("POST", `/v2/employer/internship-requests/${id}/decision`, "hr1", { decision: "accepted", note: "Đã kéo dài", offer: { ...offer, endDate: day(30 + 7 * 12) } })).status, 200, "the company may adjust before the student chooses");
  const chosen = await call("POST", `/v2/me/internship-requests/${id}/choose`, "an");
  assert.equal(chosen.status, 201, JSON.stringify(chosen.body));
  assert.equal((await call("POST", `/v2/me/internship-requests/${id}/choose`, "an")).status, 409);
  assert.equal((await call("POST", `/v2/me/internship-requests/${id}/withdraw`, "an")).status, 409);
  assert.equal((await call("POST", `/v2/employer/internship-requests/${id}/decision`, "hr1", { decision: "declined", note: "Đổi ý rồi" })).status, 409);

  // ── INT-18: the school approves, the agreement is confirmed at once and other requests are closed ──
  const queue = await call("GET", `/v2/school/${school}/internship-placements?view=queue`, "dean");
  assert.equal(queue.body.items.length, 1);
  assert.equal(queue.body.items[0].companyDecision, "confirmed");
  assert.equal(queue.body.items[0].mentorEmail, "mentor@kiemthu.vn");
  const approved = await call("POST", `/v2/school/${school}/internship-placements/${queue.body.items[0].publicId}/decision`, "dean", { decision: "approved" });
  assert.equal(approved.body.status, "confirmed");
  const after = (await call("GET", "/v2/me/internship-requests", "an")).body.items;
  assert.equal(after.find((i: any) => i.publicId === second.body.publicId).status, "withdrawn");
  assert.equal(after.find((i: any) => i.publicId === id).placementStatus, "confirmed");
  assert.equal((await call("POST", `/v2/employer/internship-requests/${second.body.publicId}/messages`, "hr2", { body: "Còn quan tâm không em?" })).status, 409);

  // ── INT-05: hired through a posting first, registered the term afterwards ──
  await query(`insert into students(school_id, student_code, full_name, email, major, credits_earned, academic_year_no) values ($1, 'SV102', 'Trần Thị Bình', 'binh@test.local', 'Công nghệ thông tin', 110, 4)`, [school]);
  const posting = (await query(`insert into job_postings(kind, company_id, slug, title, description, requirements, status, published_at, employment_type, internship_track, mentor)
    values ('internship', $1, 'tts-kiem-thu', 'Thực tập sinh kiểm thử', 'Mô tả công việc kiểm thử phần mềm', 'Sinh viên năm cuối', 'published', now(), 'internship', 'graduation_project', '{"name":"Phạm Hướng Dẫn","email":"pham@kiemthu.vn"}') returning public_id`, [c2])).rows[0].public_id as string;
  const applied = await call("POST", `/v2/job-postings/${posting}/apply`, "binh", { coverLetter: "Em quan tâm vị trí này", phone: "0901234567", consent: true });
  assert.equal(applied.status, 201, JSON.stringify(applied.body));
  const application = (await call("GET", `/v2/employer/companies/${c2}/applications`, "hr2")).body.items[0];
  assert.equal((await call("PATCH", `/v2/employer/applications/${application.publicId}`, "hr2", { stage: "hired" })).status, 200);
  assert.equal((await call("POST", `/v2/me/internships/terms/${term.body.publicId}/register`, "binh", {
    route: "apply", availableFrom: day(30), availableTo: day(30 + 7 * 12), emergencyContact: { name: "Trần Văn Ba", relation: "Bố", phone: "0912345678" }, commitment: true,
  })).status, 201);
  const waiting = await call("GET", `/v2/school/${school}/internship-placements?view=queue`, "dean");
  assert.equal(waiting.body.items.length, 1);
  assert.equal(waiting.body.items[0].companyDecision, "confirmed");

  // ── The school's student list and partner list come from these records, nothing else ──
  const roster = await call("GET", `/v2/school/${school}/students-overview`, "dean");
  assert.equal(roster.status, 200, JSON.stringify(roster.body));
  assert.equal(roster.body.items.length, roster.body.counts.all);
  assert.equal(roster.body.counts.interning, 1);
  const interning = await call("GET", `/v2/school/${school}/students-overview?state=interning`, "dean");
  assert.equal(interning.body.total, 1);
  assert.equal(interning.body.items[0].internshipStatus, "confirmed");
  assert.equal((await call("GET", `/v2/school/${school}/students-overview?q=SV102`, "dean")).body.items[0].internshipStatus, "pending");
  const partners = await call("GET", `/v2/school/${school}/partners`, "dean");
  assert.equal(partners.status, 200, JSON.stringify(partners.body));
  assert.equal(partners.body.items.length, 2);
  assert.equal(partners.body.items[0].current, 1);
  assert.equal(partners.body.items[0].contactEmail, "mentor@kiemthu.vn");
  for (const path of ["students-overview", "partners"]) assert.equal((await call("GET", `/v2/school/${school}/${path}`, "an")).status, 403);
});
