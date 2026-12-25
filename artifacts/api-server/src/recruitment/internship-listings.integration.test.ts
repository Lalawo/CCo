/**
 * Đơn xin thực tập và lời mời (spec INT-19 … INT-25) on a real PostgreSQL database.
 * Same requirements as internship.integration.test.ts: a DISPOSABLE database with every migration applied.
 */
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
process.env.SMTP_HOST = "";
// The digest is run by hand below so the counts are exact.
process.env.JOB_ALERT_WORKER = "off";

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
  await query(`delete from companies where tax_code like '96%'`);
  await query(`delete from school_memberships where user_id like 'test_%'`);
  await query(`delete from students where email like '%@test.local'`);
});
after(() => close());

test("masking and matching rules", async () => {
  const { maskContact, matchListing } = await import("./internship-listing-match");
  assert.equal(maskContact("Gọi 0912 345 678 hoặc a.b@mail.com nhé"), "Gọi [liên hệ được ẩn] hoặc [liên hệ được ẩn] nhé");
  assert.equal(maskContact("Tăng 20% trong 2024-2026, 100000000 dòng dữ liệu"), "Tăng 20% trong 2024-2026, 100000000 dòng dữ liệu");
  const listing = { major: "Kỹ thuật phần mềm", position: "Lập trình web", skills: ["React", "SQL"], provinceIds: [1], remoteOk: false, startDate: "2027-03-01", purpose: "graduation" };
  const posting = { title: "TTS web", majors: ["Kỹ thuật phần mềm"], skills: ["react"], provinceId: 2, startDate: "2027-03-10", startFlexible: false, types: ["graduation"], remote: false };
  assert.equal(matchListing(listing, { majors: [], provinceId: null, postings: [posting] }).tier, "strong");
  assert.equal(matchListing(listing, { majors: ["Luật"], provinceId: 1, postings: [] }).tier, "other", "Luật is not Kỹ thuật");
  assert.equal(matchListing(listing, { majors: [], provinceId: 1, postings: [] }).tier, "other", "same province alone is not a fit");
});

test("internship listing: publish, be found, be invited, agree, school and admin views", { skip: !url }, async () => {
  const { runListingDigests, expireInvitations } = await import("./internship-listing-routes");
  for (const who of ["dean", "an", "binh", "hr1", "hr2", "hr3"]) await call("GET", "/v2/me", who);
  await query(`update users set phone = '0912345678' where email = 'an@test.local'`);
  const school = (await query(`insert into schools(name, province, description, type) values ('Trường Đơn Thực Tập Kiểm Thử', 'Hà Nội', 'Trường dùng cho kiểm thử', 'university') returning id`)).rows[0].id as number;
  await query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_dean', 'SCHOOL_ADMIN')`, [school]);
  await query(`insert into students(school_id, student_code, full_name, email, major, gpa, credits_earned, academic_year_no) values ($1, 'SV201', 'Nguyễn Văn An', 'an@test.local', 'Công nghệ thông tin', '3.20', 120, 4)`, [school]);
  const hanoi = (await query(`select id from provinces where name = 'Hà Nội'`)).rows[0].id as number;
  const company = async (hr: string, tax: string, name: string, majors: string[], status = "active") => {
    const id = (await query(`insert into companies(name, tax_code, industry, province, description, size, status, internship_majors) values ($1, $2, 'Công nghệ thông tin', 'Hà Nội', 'Doanh nghiệp kiểm thử', '10-49', $3, $4) returning id`, [name, tax, status, majors])).rows[0].id as number;
    await query(`insert into company_memberships(company_id, user_id, role) select $1, id, 'OWNER' from users where email = $2`, [id, `${hr}@test.local`]);
    return id;
  };
  const c1 = await company("hr1", "9600000001", "Công ty Công Nghệ Một", ["Công nghệ thông tin"]);
  const c2 = await company("hr2", "9600000002", "Công ty Kế Toán Hai", ["Kế toán"]);
  const c3 = await company("hr3", "9600000003", "Công ty Chờ Duyệt Ba", ["Công nghệ thông tin"], "pending");

  // ── INT-19: the listing needs a real CV and consent; contact details are masked ──
  const cv = await call("POST", "/v2/me/resumes", "an", { title: "CV của An", template: "classic", data: { fullName: "User an", contact: "an@test.local · 0912345678", summary: "Muốn làm web. Gọi 0912345678.", skills: "React, SQL" } });
  assert.equal(cv.status, 201, JSON.stringify(cv.body));
  const input = {
    purpose: "graduation", position: "Lập trình web", wishes: "Em muốn được tham gia một sản phẩm thật, có người góp ý mã nguồn hằng tuần.", strengths: "Đã làm hai đồ án web bằng React và SQL, xem tại GitHub hoặc email an@test.local.",
    thesisTopic: "Hệ thống quản lý kho", skills: ["React", "SQL", "Git", "react"], portfolioUrl: "https://github.com/example", startDate: day(30), endDate: day(30 + 7 * 12), workSchedule: "full_time",
    provinceIds: [hanoi], remoteOk: false, resumeId: cv.body.id, shareGpa: false, publicPreview: false, consent: true,
  };
  assert.equal((await call("PUT", "/v2/me/internship-listing", undefined, input)).status, 401);
  assert.equal((await call("PUT", "/v2/me/internship-listing", "an", { ...input, consent: false })).status, 400);
  assert.equal((await call("PUT", "/v2/me/internship-listing", "an", { ...input, provinceIds: [] })).status, 400);
  assert.equal((await call("PUT", "/v2/me/internship-listing", "binh", { ...input, schoolName: "X", major: "Y" })).status, 400, "someone else's CV");
  const listed = await call("PUT", "/v2/me/internship-listing", "an", input);
  assert.equal(listed.status, 201, JSON.stringify(listed.body));
  const id = listed.body.publicId as string;
  assert.equal((await call("PUT", "/v2/me/internship-listing", "an", input)).body.publicId, id, "one listing per student");
  const own = await call("GET", "/v2/me/internship-listing", "an");
  assert.equal(own.body.listing.live, true);
  assert.equal(own.body.listing.schoolName, "Trường Đơn Thực Tập Kiểm Thử");
  assert.deepEqual(own.body.listing.skills.length, 3);
  assert.equal(own.body.activity.matchingCompanies, 1);

  // ── Public preview: only with the student's opt-in, never identifying ──
  const closed = await call("GET", "/v2/internship-listings/preview");
  assert.equal(closed.body.items.length, 0);
  assert.deepEqual(closed.body.majors, [], "majors come from opted-in listings only");
  await call("PUT", "/v2/me/internship-listing", "an", { ...input, publicPreview: true });
  const preview = await call("GET", "/v2/internship-listings/preview");
  assert.equal(preview.body.items.length, 1);
  assert.doesNotMatch(JSON.stringify(preview.body), /User an|Trường Đơn|github|test\.local/);

  // ── INT-20: verified companies only, best fit first, with reasons ──
  const listings = (c: number) => `/v2/employer/companies/${c}/internship-listings`;
  assert.equal((await call("GET", listings(c1))).status, 401);
  assert.equal((await call("GET", listings(c1), "hr2")).status, 403);
  assert.equal((await call("GET", listings(c3), "hr3")).status, 403, "unverified company");
  const found = await call("GET", listings(c1), "hr1");
  assert.equal(found.body.items[0].match.tier, "strong", JSON.stringify(found.body));
  assert.ok(found.body.items[0].match.reasons.length >= 2);
  assert.equal((await call("GET", listings(c2), "hr2")).body.items.length, 0);
  assert.equal((await call("GET", `${listings(c2)}?view=all&q=lap trinh`, "hr2")).body.items.length, 1);
  const detail = await call("GET", `${listings(c1)}/${id}`, "hr1");
  assert.equal(detail.status, 200, JSON.stringify(detail.body));
  assert.equal(detail.body.gpa, null);
  assert.doesNotMatch(JSON.stringify(detail.body), /an@test\.local|0912345678/, "no contact detail before the student agrees");
  assert.equal((await call("PUT", `${listings(c1)}/${id}/saved`, "hr1", { saved: true })).status, 200);
  assert.equal((await call("GET", `${listings(c1)}?view=saved`, "hr1")).body.items.length, 1);
  const seen = await call("GET", "/v2/me/internship-listing", "an");
  assert.equal(seen.body.activity.viewers[0].companyName, "Công ty Công Nghệ Một");

  // ── INT-23: one message a day, only to companies with a fitting need ──
  assert.equal(await runListingDigests(), 1);
  assert.equal(await runListingDigests(), 0);
  assert.equal((await query(`select count(*)::int as n from notifications where type = 'internship_listing_match'`)).rows[0].n, 1);

  // ── INT-21: invite, contact stays closed until the student agrees ──
  const invite = { position: "Thực tập sinh Frontend", stipendVnd: 3_000_000, workAddress: "Cầu Giấy, Hà Nội", message: "Chào em, công ty muốn mời em tham gia nhóm sản phẩm quản lý kho." };
  assert.equal((await call("POST", `${listings(c1)}/${id}/invite`, "hr1", { ...invite, message: "Em nộp phí giữ chỗ 500 nghìn để được nhận vào thực tập nhé." })).status, 400);
  const sent = await call("POST", `${listings(c1)}/${id}/invite`, "hr1", invite);
  assert.equal(sent.status, 201, JSON.stringify(sent.body));
  const rid = sent.body.publicId as string;
  assert.equal((await call("POST", `${listings(c1)}/${id}/invite`, "hr1", invite)).status, 409);
  const before = await call("GET", `/v2/employer/internship-requests/${rid}`, "hr1");
  assert.equal(before.body.email, null);
  assert.equal(before.body.phone, null);
  assert.equal((await call("POST", `/v2/employer/internship-requests/${rid}/messages`, "hr1", { body: "Em xem chưa?" })).status, 409);
  assert.equal((await call("POST", `/v2/employer/internship-requests/${rid}/decision`, "hr1", { decision: "declined", note: "Đổi ý rồi" })).status, 409);
  assert.equal((await call("GET", `/v2/employer/companies/${c1}/internship-requests?view=invited`, "hr1")).body.counts.invited, 1);
  const mine = (await call("GET", "/v2/me/internship-requests", "an")).body.items[0];
  assert.equal(mine.status, "invited");
  assert.equal(mine.unread, 1);
  assert.equal(mine.invite.stipendVnd, 3_000_000);
  const ask = { companyId: c1, purpose: "graduation", position: "Web", introduction: "x".repeat(90), startDate: day(30), endDate: day(100), workSchedule: "full_time", shareGpa: false, consent: true };
  assert.match((await call("POST", "/v2/me/internship-requests", "an", ask)).body.error, /lời mời/);
  assert.equal((await call("POST", `/v2/me/internship-requests/${rid}/respond`, "binh", { accept: true })).status, 404);
  assert.equal((await call("POST", `/v2/me/internship-requests/${rid}/respond`, "an", { accept: true, note: "Dạ em rất quan tâm ạ." })).body.status, "discussing");
  assert.equal((await call("POST", `/v2/me/internship-requests/${rid}/respond`, "an", { accept: false })).status, 409);
  const open = await call("GET", `/v2/employer/internship-requests/${rid}`, "hr1");
  assert.equal(open.body.email, "an@test.local");
  assert.equal(open.body.phone, "0912345678");
  assert.equal((await call("POST", `/v2/employer/internship-requests/${rid}/messages`, "hr1", { body: "Hẹn em thứ Hai." })).status, 201);

  // A refusal takes the CV back and stops repeat invitations; silence expires.
  const no = await call("POST", `${listings(c2)}/${id}/invite`, "hr2", invite);
  await call("POST", `/v2/me/internship-requests/${no.body.publicId}/respond`, "an", { accept: false });
  const refused = await call("GET", `/v2/employer/internship-requests/${no.body.publicId}`, "hr2");
  assert.equal(refused.body.email, null);
  assert.equal(refused.body.resumeSnapshot, null);
  assert.equal((await call("POST", `${listings(c2)}/${id}/invite`, "hr2", invite)).status, 409);
  await query(`update internship_requests set status = 'invited', created_at = now() - interval '15 days' where public_id = $1`, [no.body.publicId]);
  assert.equal(await expireInvitations(), 1);

  // ── INT-24: the school sees who has no place and reminds them once a week ──
  const term = await call("POST", `/v2/school/${school}/internship-terms`, "dean", { name: "Đợt kiểm thử đơn", academicYear: "2026-2027", kind: "graduation", registrationDeadline: day(20), startDate: day(30), endDate: day(30 + 7 * 12), minWeeks: 10 });
  await call("POST", `/v2/school/${school}/internship-terms/${term.body.publicId}/status`, "dean", { status: "open" });
  assert.equal((await call("POST", `/v2/me/internships/terms/${term.body.publicId}/register`, "an", { route: "apply", availableFrom: day(30), availableTo: day(30 + 7 * 12), emergencyContact: { name: "Nguyễn Văn Bố", relation: "Bố", phone: "0912345678" }, commitment: true })).status, 201);
  assert.equal((await call("GET", `/v2/school/${school}/internship-unplaced`, "hr1")).status, 403);
  const unplaced = await call("GET", `/v2/school/${school}/internship-unplaced`, "dean");
  assert.equal(unplaced.body.length, 1, JSON.stringify(unplaced.body));
  assert.equal(unplaced.body[0].listingOpen, true);
  assert.equal(unplaced.body[0].contacted, 1);
  const remind = { publicIds: [unplaced.body[0].publicId] };
  assert.equal((await call("POST", `/v2/school/${school}/internship-unplaced/remind`, "dean", remind)).body.reminded, 1);
  assert.equal((await call("POST", `/v2/school/${school}/internship-unplaced/remind`, "dean", remind)).body.reminded, 0);

  // ── INT-25: the admin exchange works on real data (the /admin guard is tested in apiSecurityPolicy) ──
  const admin = "/admin/recruitment/internship-exchange";
  const summary = await call("GET", `${admin}/summary`);
  assert.equal(summary.body.totals.listings, 1, JSON.stringify(summary.body));
  assert.equal(summary.body.totals.invitations_accepted, 1);
  assert.equal(summary.body.majors[0].companies, 1);
  assert.equal((await call("GET", `${admin}/listings?q=cong nghe`)).body.items[0].invitations, 2);
  // Counts belong to one student: Bình has no invitation even though An has two.
  const cvBinh = await call("POST", "/v2/me/resumes", "binh", { title: "CV của Bình", template: "classic", data: { skills: "Excel" } });
  assert.equal((await call("PUT", "/v2/me/internship-listing", "binh", { ...input, resumeId: cvBinh.body.id, schoolName: "Trường Khác", major: "Kế toán" })).status, 201);
  const binh = (await call("GET", `${admin}/listings?q=ke toan`)).body.items[0];
  assert.deepEqual([binh.views, binh.introduced, binh.invitations, binh.requests], [0, 0, 0, 0]);
  await call("DELETE", "/v2/me/internship-listing", "binh");
  const suggestions = await call("GET", `${admin}/listings/${id}/companies`);
  assert.deepEqual(suggestions.body.companies.map((c: any) => c.companyId), [c1]);
  assert.equal((await call("POST", `${admin}/listings/${id}/introduce`, undefined, { companyIds: [c2, c3] })).body.introduced, 1, "unverified companies are never introduced");
  assert.equal((await call("GET", listings(c2), "hr2")).body.items[0].introduced, true);
  assert.equal((await call("POST", `${admin}/listings/${id}/visibility`, undefined, { hidden: true, note: "Nội dung chưa phù hợp" })).status, 200);
  assert.equal((await call("GET", `${listings(c1)}/${id}`, "hr1")).status, 404);
  assert.equal((await call("PUT", "/v2/me/internship-listing", "an", input)).status, 409);
  await call("POST", `${admin}/listings/${id}/visibility`, undefined, { hidden: false });

  // ── The student can pause, publish again and remove everything ──
  assert.equal((await call("PUT", "/v2/me/internship-listing", "an", input)).status, 200);
  assert.equal((await call("POST", "/v2/me/internship-listing/pause", "an")).body.status, "paused");
  assert.equal((await call("GET", `${listings(c1)}?view=all`, "hr1")).body.items.length, 0);
  assert.equal((await call("DELETE", "/v2/me/internship-listing", "an")).status, 200);
  assert.equal((await call("GET", "/v2/me/internship-listing", "an")).body.listing, null);
});
