/**
 * End-to-end test of what each role does around an application: CV files, messages, interview changes, reports,
 * account locking, platform roles, the audit log and the e-mails about them.
 * Needs RECRUITMENT_TEST_DATABASE_URL pointing at a DISPOSABLE database with every migration applied.
 */
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
process.env.NODE_ENV = "production"; // the pretty log printer of development needs files a bundled test does not have

let base = "";
let close: () => Promise<void> = async () => {};
let pool: any;

async function raw(method: string, path: string, as?: string, body?: string | Uint8Array | null, type = "application/json") {
  return fetch(`${base}${path}`, { method, headers: { "content-type": type, ...(as ? { "x-test-user": as } : {}) }, body: body ?? undefined });
}
async function call(method: string, path: string, as?: string, body?: unknown): Promise<{ status: number; body: any }> {
  const response = await raw(method, path, as, body === undefined ? null : JSON.stringify(body));
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}
const inbox = async (as: string) => (await call("GET", "/v2/me/notifications", as)).body as { type: string; title: string; body: string | null; link: string | null }[];

before(async () => {
  if (!url) return;
  const { createRecruitmentRouter } = await import("./index");
  const { adminAudit } = await import("../middlewares/adminAudit");
  ({ pool } = await import("@workspace/db"));
  const router = createRecruitmentRouter(async (req) => {
    const id = req.header("x-test-user");
    return id ? { authId: `test_${id}`, loadProfile: async () => ({ email: `${id}@test.local`, emailVerified: true, fullName: `Người ${id}`, avatarUrl: null }) } : null;
  });
  const app = express();
  app.use(express.json());
  app.use("/api", adminAudit((req) => (req.header("x-test-user") ? `test_${req.header("x-test-user")}` : null)), router);
  const server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  close = async () => { server.close(); await pool.end(); };
  await pool.query(`truncate users, job_postings, skills, audit_logs restart identity cascade`);
  await pool.query(`delete from companies where tax_code like '99%'`);
  await pool.query(`delete from school_memberships where user_id like 'test_%'`);
});
after(() => close());

const draft = {
  kind: "job", title: "Nhân viên kinh doanh khu vực Hà Nội", provinceId: 1, level: "junior", workMode: "onsite", salaryMin: 10_000_000, salaryMax: 15_000_000,
  description: "Chăm sóc khách hàng doanh nghiệp, mở rộng thị trường tại Hà Nội.", requirements: "Giao tiếp tốt, trung thực.", skills: ["Bán hàng"],
};
let companyId = 0;
let postingId = "";
async function publish(as: string, path: string) {
  const posting = await call("POST", path, as, draft);
  assert.equal(posting.status, 201, JSON.stringify(posting.body));
  await pool.query(`update job_postings set status = 'published', published_at = now(), expires_at = now() + interval '30 days' where public_id = $1`, [posting.body.publicId]);
  return posting.body.publicId as string;
}
const pdf = (text = "xin chào") => Buffer.from(`%PDF-1.7\n% ${text}\n%%EOF`);
const upload = async (as: string, data: Buffer, name: string) => {
  const r = await raw("POST", `/v2/me/resume-files?name=${encodeURIComponent(name)}`, as, new Uint8Array(data), "application/octet-stream");
  return { status: r.status, body: await r.json() as any };
};

test("candidate sends an uploaded CV; only the owner of the posting opens it", { skip: !url }, async () => {
  const company = await call("POST", "/v2/employer/companies", "boss", { name: "Công ty Quy Trình", taxCode: "9900000077", industry: "Bán lẻ", province: "Hà Nội", size: "50-199", description: "Doanh nghiệp dùng cho kiểm thử." });
  companyId = company.body.id;
  await pool.query(`update companies set status = 'active' where id = $1`, [companyId]);
  postingId = await publish("boss", `/v2/employer/companies/${companyId}/job-postings`);

  assert.equal((await upload("an", Buffer.from("<html><script>alert(1)</script></html>"), "cv.pdf")).status, 400, "the content decides, not the name");
  assert.equal((await upload("an", Buffer.concat([Buffer.from([0x50, 0x4b, 3, 4]), Buffer.from("word/document.xml word/vbaProject.bin")]), "cv.docx")).status, 400, "macros are refused");
  assert.equal((await upload("an", Buffer.concat([pdf(), Buffer.alloc(5 * 1024 * 1024)]), "to.pdf")).status, 413);
  assert.equal((await raw("POST", "/v2/me/resume-files?name=a.pdf", undefined, new Uint8Array(pdf()), "application/pdf")).status, 401);
  const file = await upload("an", pdf(), "../../Nguyễn An <b>CV</b>.docx");
  assert.equal(file.status, 201, JSON.stringify(file.body));
  assert.equal(file.body.file.name, "Nguyễn An CV.pdf", "path, tags and wrong extension are dropped");
  assert.equal(file.body.isDefault, true, "the first CV is used for quick apply");
  assert.equal((await call("GET", "/v2/me/resumes", "an")).body[0].file.size, pdf().length);
  assert.equal((await raw("GET", `/v2/me/resume-files/${file.body.fileId}`, "binh")).status, 404, "another candidate cannot open it");
  const own = await raw("GET", `/v2/me/resume-files/${file.body.fileId}`, "an");
  assert.match(own.headers.get("content-disposition")!, /^inline/);
  assert.equal(own.headers.get("cache-control"), "private, no-store");

  const applied = await call("POST", `/v2/job-postings/${postingId}/apply`, "an", {});
  assert.equal(applied.status, 201, JSON.stringify(applied.body));
  const id = applied.body.publicId;
  assert.equal((await call("GET", `/v2/employer/applications/${id}`, "boss")).body.hasCvFile, true);
  // The candidate tidies their list; the employer keeps what was sent.
  assert.equal((await call("DELETE", `/v2/me/resumes/${file.body.id}`, "an")).status, 204);
  const received = await raw("GET", `/v2/employer/applications/${id}/cv`, "boss");
  assert.equal(received.status, 200);
  assert.deepEqual(Buffer.from(await received.arrayBuffer()), pdf());
  assert.equal((await raw("GET", `/v2/employer/applications/${id}/cv`, "stranger")).status, 403);
  // A file nobody received really disappears.
  const spare = await upload("an", pdf("bản nháp"), "nhap.pdf");
  await call("DELETE", `/v2/me/resumes/${spare.body.id}`, "an");
  assert.equal((await pool.query(`select count(*)::int as n from resume_files`)).rows[0].n, 1);
  // Limits: five files per account.
  for (let n = 0; n < 5; n++) assert.equal((await upload("an", pdf(String(n)), `cv${n}.pdf`)).status, 201);
  assert.equal((await upload("an", pdf("6"), "cv6.pdf")).status, 409);
});

test("both sides write inside the application, and nobody else can", { skip: !url }, async () => {
  const [app] = (await call("GET", `/v2/employer/companies/${companyId}/applications`, "boss")).body.items;
  const mine = `/v2/me/applications/${app.publicId}/messages`, theirs = `/v2/employer/applications/${app.publicId}/messages`;
  for (const [path, as] of [[mine, "binh"], [theirs, "stranger"], [theirs, "an"]] as const) assert.ok([403, 404].includes((await call("GET", path, as)).status), `${as} on ${path}`);
  assert.equal((await call("POST", theirs, "boss", { body: "   " })).status, 400);
  assert.equal((await call("POST", theirs, "boss", { body: "Chào bạn, <b>thứ Ba</b> bạn rảnh không?" })).status, 201);
  assert.equal((await call("POST", theirs, "boss", { body: "Mình gọi lúc 9 giờ nhé." })).status, 201);
  assert.equal((await inbox("an")).filter((n) => n.type === "application_message").length, 1, "messages in a row are one notification");
  assert.equal((await call("GET", "/v2/me/applications", "an")).body[0].unreadMessages, 2);
  const read = await call("GET", mine, "an");
  assert.deepEqual(read.body.map((m: any) => [m.side, m.body]), [["employer", "Chào bạn, thứ Ba bạn rảnh không?"], ["employer", "Mình gọi lúc 9 giờ nhé."]]);
  assert.equal((await call("GET", "/v2/me/applications", "an")).body[0].unreadMessages, 0);
  assert.equal((await call("POST", mine, "an", { body: "Dạ được ạ." })).status, 201);
  assert.equal((await inbox("boss")).find((n) => n.type === "application_message")!.link, `/employer/applications?application=${app.publicId}`);
  assert.equal((await call("GET", `/v2/employer/companies/${companyId}/applications`, "boss")).body.items[0].unreadMessages, 1);
  for (let n = 0; n < 4; n++) assert.equal((await call("POST", mine, "an", { body: `Tin ${n}` })).status, 201);
  assert.equal((await call("POST", mine, "an", { body: "Tin thứ sáu" })).status, 429, "five unanswered messages is the limit");
  assert.equal((await call("GET", `/v2/employer/companies/${companyId}/applications?q=nguoi%20AN`, "boss")).body.items.length, 1, "search ignores accents and case");
  assert.equal((await call("GET", `/v2/employer/companies/${companyId}/applications?q=khong-co-ai`, "boss")).body.items.length, 0);
});

test("interviews can be moved, declined and cancelled, and the other side always hears about it", { skip: !url }, async () => {
  const [app] = (await call("GET", `/v2/employer/companies/${companyId}/applications`, "boss")).body.items;
  const at = (days: number) => { const s = new Date(Date.now() + days * 86_400_000); return { mode: "video", scheduledStart: s.toISOString(), scheduledEnd: new Date(s.getTime() + 3_600_000).toISOString(), locationOrLink: "https://meet.test/a" }; };
  const path = `/v2/employer/applications/${app.publicId}/interviews`;
  const first = await call("POST", path, "boss", at(2));
  assert.equal((await call("POST", `/v2/me/interviews/${first.body.id}/answer`, "an", { answer: "reschedule" })).status, 400, "asking for another time needs a proposal");
  assert.equal((await call("POST", `/v2/me/interviews/${first.body.id}/answer`, "an", { answer: "reschedule", note: "Sau 14 giờ thứ Tư ạ" })).status, 200);
  assert.match((await inbox("boss"))[0]!.title, /xin đổi giờ phỏng vấn/);
  const moved = await call("PUT", `${path}/${first.body.id}`, "boss", at(3));
  assert.equal(moved.body.candidateResponse, null, "the candidate is asked again");
  assert.equal((await inbox("an"))[0]!.type, "interview_changed");
  assert.equal((await call("PUT", `${path}/${first.body.id}`, "stranger", at(3))).status, 403);
  assert.equal((await call("POST", `/v2/me/interviews/${first.body.id}/answer`, "an", { answer: "confirmed" })).status, 200);
  assert.equal((await call("POST", `${path}/${first.body.id}/close`, "boss", { status: "completed" })).status, 409, "it has not happened yet");
  assert.equal((await call("POST", `${path}/${first.body.id}/close`, "boss", { status: "cancelled" })).status, 400, "cancelling needs a reason");
  assert.equal((await call("POST", `${path}/${first.body.id}/close`, "boss", { status: "cancelled", reason: "Trưởng phòng đi công tác" })).status, 200);
  assert.equal((await call("POST", `/v2/me/interviews/${first.body.id}/answer`, "an", { answer: "confirmed" })).status, 409);
  const second = await call("POST", path, "boss", at(4));
  assert.equal((await call("POST", `/v2/me/interviews/${second.body.id}/answer`, "an", { answer: "declined", note: "Mình đã nhận việc khác" })).status, 200);
  assert.equal((await call("GET", "/v2/me/interviews", "an")).body[0].status, "cancelled");
  assert.equal((await call("POST", `/v2/me/applications/${app.publicId}/withdraw`, "an")).status, 200);
  assert.equal((await inbox("boss"))[0]!.type, "application_withdrawn");
  assert.equal((await call("POST", `/v2/employer/applications/${app.publicId}/messages`, "boss", { body: "Tiếc quá" })).status, 409);
});

test("a school hears about applicants to its own postings, with a link to its own screen", { skip: !url }, async () => {
  const { rows: [school] } = await pool.query(`insert into schools(name, province, description, type) values ('Trường Quy Trình', 'Hà Nội', 'Kiểm thử', 'university') returning id`);
  for (const who of ["dean", "vice"]) { await call("GET", "/v2/me", who); await pool.query(`insert into school_memberships(school_id, user_id, role) values ($1, $2, 'SCHOOL_ADMIN')`, [school.id, `test_${who}`]); }
  const posting = await publish("dean", `/v2/school/${school.id}/job-postings`);
  const applied = await call("POST", `/v2/job-postings/${posting}/apply`, "binh", {});
  assert.equal(applied.status, 201, JSON.stringify(applied.body));
  for (const who of ["dean", "vice"]) assert.equal((await inbox(who))[0]!.link, `/school-admin/job-applications?application=${applied.body.publicId}`, who);
  assert.equal((await call("GET", `/v2/school/${school.id}/applications?q=binh&pageSize=100`, "vice")).body.items.length, 1);
});

test("reported postings reach a queue, and a decision answers everyone who reported", { skip: !url }, async () => {
  await call("GET", "/v2/me", "admin");
  const { rows: [school] } = await pool.query(`select id from schools order by id limit 1`);
  await pool.query(`insert into school_memberships(school_id, user_id, role) values ($1, 'test_admin', 'SYSTEM_ADMIN')`, [school.id]);
  const report = `/v2/job-postings/${postingId}/report`;
  assert.equal((await call("POST", report, undefined, { reason: "fee" })).status, 401);
  assert.equal((await call("POST", report, "binh", { reason: "other" })).status, 400, "'other' needs words");
  assert.equal((await call("POST", report, "binh", { reason: "fee", detail: "Yêu cầu chuyển 500 nghìn trước khi phỏng vấn" })).status, 201);
  assert.equal((await call("POST", report, "binh", { reason: "fake" })).status, 409);
  assert.equal((await call("POST", report, "cuong", { reason: "fake" })).status, 201);
  const queue = await call("GET", "/admin/recruitment/reports", "admin");
  assert.equal(queue.body.length, 1);
  assert.equal(queue.body[0].reports.length, 2);
  assert.equal((await call("GET", "/admin/recruitment/overview", "admin")).body.totals.pending_reports, 1);
  assert.equal((await call("POST", `/admin/recruitment/reports/${postingId}/decision`, "admin", { action: "take_down" })).status, 400, "the employer must be told why");
  assert.equal((await call("POST", `/admin/recruitment/reports/${postingId}/decision`, "admin", { action: "take_down", note: "Thu phí ứng viên" })).body.closed, 2);
  assert.equal((await call("GET", `/v2/job-postings/${postingId}`)).status, 404);
  assert.equal((await inbox("cuong"))[0]!.type, "report_resolved");
  assert.equal((await inbox("boss"))[0]!.body, "Thu phí ứng viên");
  assert.equal((await call("POST", `/admin/recruitment/reports/${postingId}/decision`, "admin", { action: "dismiss" })).status, 409);
});

test("accounts: lock, unlock and platform roles, each written to the log", { skip: !url }, async () => {
  const find = async (q: string) => (await call("GET", `/admin/recruitment/accounts?q=${q}`, "admin")).body.items.find((x: any) => x.email === q);
  const an = await find("an@test.local"), admin = await find("admin@test.local");
  assert.equal((await call("GET", "/admin/recruitment/accounts?platform=1", "admin")).body.total, 1);
  assert.equal((await call("POST", `/admin/recruitment/accounts/${an.publicId}/status`, "admin", { status: "suspended" })).status, 400);
  assert.equal((await call("POST", `/admin/recruitment/accounts/${an.publicId}/status`, "admin", { status: "suspended", reason: "Gửi tin nhắn rác" })).status, 200);
  const locked = await call("GET", "/v2/me", "an");
  assert.equal(locked.status, 403);
  assert.match(locked.body.error, /đã bị khóa.*Gửi tin nhắn rác/);
  assert.equal((await call("POST", `/admin/recruitment/accounts/${an.publicId}/status`, "admin", { status: "active" })).status, 200);
  assert.equal((await call("GET", "/v2/me", "an")).status, 200);
  assert.equal((await call("POST", `/admin/recruitment/accounts/${admin.publicId}/status`, "admin", { status: "suspended", reason: "Tự khóa mình" })).status, 409);

  const role = `/admin/recruitment/accounts/${an.publicId}/platform-role`;
  assert.equal((await call("POST", role, "admin", { role: "SYSTEM_ADMIN", grant: true })).status, 403, "SYSTEM_ADMIN cannot hand out roles");
  await pool.query(`update school_memberships set role = 'SUPER_ADMIN' where user_id = 'test_admin'`);
  assert.deepEqual((await call("POST", role, "admin", { role: "SYSTEM_ADMIN", grant: true })).body.platformRoles, ["SYSTEM_ADMIN"]);
  assert.equal((await call("GET", "/v2/me", "an")).body.isPlatformAdmin, true);
  assert.deepEqual((await call("POST", role, "admin", { role: "SYSTEM_ADMIN", grant: false })).body.platformRoles, []);
  assert.equal((await call("POST", `/admin/recruitment/accounts/${admin.publicId}/platform-role`, "admin", { role: "SUPER_ADMIN", grant: false })).status, 409, "the last key cannot throw itself away");

  // The guard in front of older /admin and /education paths refuses a locked account too.
  const { membershipAccountActive } = await import("../middlewares/accountStatus");
  const { db, schoolMembershipsTable } = await import("@workspace/db");
  await pool.query(`update users set status = 'suspended' where auth_provider_id = 'test_vice'`);
  const usable = (await db.select({ id: schoolMembershipsTable.userId }).from(schoolMembershipsTable).where(membershipAccountActive)).map((r) => r.id);
  assert.ok(usable.includes("test_dean") && !usable.includes("test_vice"));

  const log = await call("GET", `/admin/recruitment/audit?type=${encodeURIComponent("recruitment/accounts/status")}`, "admin");
  assert.equal(log.body.total, 2, "refused attempts are not changes");
  assert.deepEqual(log.body.items[1].details, { status: "suspended", reason: "Gửi tin nhắn rác" });
  assert.equal(log.body.items[1].actorEmail, "admin@test.local");
  assert.equal(log.body.items[1].entityId, an.publicId);
  const csv = await raw("GET", "/admin/recruitment/audit/export", "admin");
  assert.match(await csv.text(), /Gửi tin nhắn rác/);
  const system = await call("GET", "/admin/recruitment/system", "admin");
  assert.equal(system.body.settings.mail, false);
  assert.equal(system.body.files.cvs, 6);
});

test("important news also goes out by e-mail: once, not at night, not to people who opted out or already read it", { skip: !url }, async () => {
  const { runImportantMail } = await import("./important-mail");
  const mails: { to: string; subject: string; text: string }[] = [];
  const send = async (mail: { to: string; subject: string; text: string }) => { mails.push(mail); return "sent" as const; };
  await pool.query(`delete from notifications`);
  await call("POST", `/v2/employer/companies/${companyId}/members`, "boss", { email: "moi@test.local", fullName: "Người Mới", role: "RECRUITER" });
  assert.equal(await runImportantMail({ quiet: false, send }), 0, "a few minutes to read it in the app first");
  const add = (who: string, type: string, title: string) => pool.query(`insert into notifications(user_id, type, title, link) select id, $2, $3, '/candidate/interviews' from users where email = $1`, [`${who}@test.local`, type, title]);
  await add("an", "interview_scheduled", "Lịch phỏng vấn: A"); await add("an", "interview_changed", "Đổi lịch: A"); await add("an", "job_alert", "Tin mới"); await add("binh", "interview_scheduled", "Lịch phỏng vấn: B"); await add("cuong", "interview_scheduled", "Lịch phỏng vấn: C");
  await call("PUT", "/v2/me/notification-preferences", "binh", { jobMatches: "instant", jobMatchEmail: true, candidateMatches: "daily", importantEmail: false });
  await call("POST", "/v2/me/notifications/read", "cuong", {});
  await pool.query(`update notifications set created_at = now() - interval '20 minutes'`);
  await pool.query(`update users set account_type = 'student' where email = 'an@test.local'`);
  assert.equal(await runImportantMail({ quiet: true, send }), 0);
  assert.equal(await runImportantMail({ quiet: false, send }), 2);
  assert.deepEqual(mails.map((m) => m.to).sort(), ["an@test.local", "moi@test.local"], "an invited colleague hears about it before their first sign-in");
  const an = mails.find((m) => m.to === "an@test.local")!;
  assert.match(an.subject, /^2 việc mới/);
  assert.match(an.text, /\/student\/interviews/);
  assert.match(an.text, /\/student\/notifications/);
  assert.doesNotMatch(an.text, /Tin mới/);
  assert.equal(await runImportantMail({ quiet: false, send }), 0, "nothing is sent twice");
});

test("the sitemap lists what is live and leaves drafts and samples out", { skip: !url }, async () => {
  const { siteBase, sitemapXml } = await import("../lib/site-files");
  const slug = (await pool.query(`update job_postings set status = 'published', published_at = now(), expires_at = now() + interval '5 days' where public_id = $1 returning slug`, [postingId])).rows[0].slug;
  const live = await sitemapXml("https://c-co.test");
  assert.match(live, new RegExp(`<loc>https://c-co.test/viec-lam/${slug}</loc><lastmod>`));
  await pool.query(`update job_postings set status = 'paused' where public_id = $1`, [postingId]);
  assert.doesNotMatch(await sitemapXml("https://c-co.test"), new RegExp(slug));
  assert.equal(siteBase({ get: () => "evil.test/<x>" } as never), null);
});
