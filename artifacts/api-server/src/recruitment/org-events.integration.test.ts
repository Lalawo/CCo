/** Events of companies and schools, and the admin view of everything they publish. See recruitment.integration.test.ts for the set-up. */
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
const opts = { skip: !url };

let base = "";
let close: () => Promise<void> = async () => {};
let sql: (text: string, params?: unknown[]) => Promise<any[]>;
const ids: Record<string, number> = {};
const DAY = 86_400_000;
const at = (days: number) => new Date(Date.now() + days * DAY).toISOString();

async function call(method: string, path: string, body?: unknown, as?: string): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", ...(as ? { "x-test-user": as } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}
const admin = (method: string, path: string, body?: unknown) => call(method, `/admin/recruitment/activity${path}`, body);
const event = (over: Record<string, unknown> = {}) => ({
  title: "Hội thảo nghề kế toán", eventType: "workshop", mode: "onsite", provinceId: 1, address: "12 Lê Lợi", startsAt: at(5), endsAt: at(5.2),
  description: "Chia sẻ công việc thực tế của kế toán viên trong doanh nghiệp.", ...over,
});
const notes = (name: string) => sql(`select type, title, body from notifications n join users u on u.id = n.user_id where u.full_name = $1 order by n.id`, [name]);
const person = (name: string) => ({ fullName: name, email: `${name}@test.local`, phone: "0912 345 678" });

before(async () => {
  if (!url) return;
  const { createRecruitmentRouter } = await import("./index");
  const { pool } = await import("@workspace/db");
  sql = async (text, params) => (await pool.query(text, params)).rows;
  const app = express();
  app.use(express.json());
  app.use("/api", createRecruitmentRouter(async (req) => {
    const id = req.header("x-test-user");
    return id ? { authId: `test_${id}`, loadProfile: async () => ({ email: `${id}@test.local`, emailVerified: true, fullName: id, avatarUrl: null }) } : null;
  }));
  const server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  close = async () => { server.close(); await pool.end(); };

  await sql(`truncate users, job_postings, org_events restart identity cascade`);
  await sql(`delete from companies where tax_code like '97%'`);
  await sql(`delete from school_memberships where user_id like 'test_%'`);
  const company = async (tax: string, status: string) => (await sql(`insert into companies (name, tax_code, industry, province, size, description, status) values ($1, $2, 'x', 'Hà Nội', '1-9', 'x', $3) returning id`, [`Công ty ${tax}`, tax, status]))[0].id;
  ids.verified = await company("9700000001", "active");
  ids.pending = await company("9700000002", "pending");
  ids.school = (await sql(`select id from schools order by id limit 1`))[0].id;
  await sql(`update schools set profile_verification_status = 'verified' where id = $1`, [ids.school]);
  for (const name of ["chu", "moi", "truong", "sv1", "sv2"]) await call("GET", "/v2/me", undefined, name);
  const member = (name: string, companyId: number) => sql(`insert into company_memberships (company_id, user_id, role, status) select $1, id, 'OWNER', 'active' from users where full_name = $2`, [companyId, name]);
  await member("chu", ids.verified!);
  await member("moi", ids.pending!);
  await sql(`insert into school_memberships (user_id, school_id, role) values ('test_truong', $1, 'SCHOOL_ADMIN')`, [ids.school]);
});
after(() => close());

test("only the owner manages an event, and input is checked", opts, async () => {
  const path = `/v2/event-management/company/${ids.verified}`;
  assert.equal((await call("POST", path, event())).status, 401);
  assert.equal((await call("POST", path, event(), "moi")).status, 403);
  assert.equal((await call("POST", path, event({ endsAt: at(4) }), "chu")).status, 400);
  assert.equal((await call("POST", path, event({ address: null }), "chu")).status, 400);
  assert.equal((await call("POST", path, event({ onlineUrl: "javascript:alert(1)", mode: "online" }), "chu")).status, 400);
  const created = await call("POST", path, event(), "chu");
  assert.equal(created.status, 201);
  assert.equal(created.body.status, "draft");
  assert.equal((await call("GET", `/v2/events/${created.body.slug}`)).status, 404, "a draft is not public");
  assert.equal((await call("PUT", `/v2/event-management/events/${created.body.publicId}`, event(), "moi")).status, 403);
  assert.equal((await call("GET", `/v2/event-management/events/${created.body.publicId}/registrations`, undefined, "moi")).status, 403);
  assert.equal((await call("POST", `/v2/event-management/school/${ids.school}`, event(), "chu")).status, 403);
});

test("people sign up until the event is full; the meeting link is for them only", opts, async () => {
  const { body: made } = await call("POST", `/v2/event-management/company/${ids.verified}`, event({ mode: "hybrid", onlineUrl: "https://meet.example/abc", capacity: 1 }), "chu");
  assert.equal((await call("POST", `/v2/event-management/events/${made.publicId}/status`, { status: "published" }, "chu")).body.status, "published");
  const list = await call("GET", `/v2/events?companyId=${ids.verified}&q=ke%20toan`);
  assert.deepEqual(list.body.items.map((i: any) => i.slug), [made.slug]);
  assert.equal("moderationNote" in list.body.items[0], false);
  assert.equal((await call("GET", `/v2/events/${made.slug}`)).body.onlineUrl, null);
  assert.equal((await call("POST", `/v2/events/${made.slug}/registration`, person("sv1"))).status, 401);
  const both = await Promise.all(["sv1", "sv2"].map((n) => call("POST", `/v2/events/${made.slug}/registration`, person(n), n)));
  assert.deepEqual(both.map((r) => r.status).sort(), [201, 409], "the last seat is given once");
  const winner = both[0]!.status === 201 ? "sv1" : "sv2";
  assert.equal((await call("GET", `/v2/events/${made.slug}`, undefined, winner)).body.onlineUrl, "https://meet.example/abc");
  assert.equal((await call("GET", "/v2/me/events", undefined, winner)).body.length, 1);
  assert.equal((await call("GET", `/v2/event-management/events/${made.publicId}/registrations`, undefined, "chu")).body[0].fullName, winner);
  await call("PUT", `/v2/event-management/events/${made.publicId}`, event({ startsAt: at(6), endsAt: at(6.2) }), "chu");
  assert.equal((await call("DELETE", `/v2/event-management/events/${made.publicId}`, undefined, "chu")).status, 409);
  await call("POST", `/v2/event-management/events/${made.publicId}/status`, { status: "cancelled" }, "chu");
  assert.deepEqual((await notes(winner)).map((n) => n.type), ["event_changed", "event_cancelled"]);
});

test("an unverified company waits for an admin, and a taken-down event cannot return by itself", opts, async () => {
  const { body: made } = await call("POST", `/v2/event-management/company/${ids.pending}`, event({ title: "Ngày hội việc làm" }), "moi");
  const own = (path: string, body: unknown, method = "POST") => call(method, `/v2/event-management/events/${made.publicId}${path}`, body, "moi");
  assert.equal((await own("/status", { status: "published" })).body.status, "pending_review");
  assert.equal((await call("GET", "/admin/recruitment/overview")).body.totals.pending_events, 1);
  const { body: queue } = await admin("GET", "/events?owner=company&status=pending_review");
  assert.deepEqual([queue.total, queue.items[0].title], [1, "Ngày hội việc làm"]);
  assert.equal((await admin("POST", `/events/${made.publicId}`, { action: "reject" })).status, 400, "a reason is required");
  assert.equal((await admin("POST", `/events/${made.publicId}`, { action: "approve" })).body.status, "published");
  assert.equal((await own("", event({ title: "Nội dung khác hẳn" }), "PUT")).body.status, "pending_review", "edits are checked again");
  await admin("POST", `/events/${made.publicId}`, { action: "approve" });
  await sql(`update companies set status = 'active' where id = $1`, [ids.pending]);
  await admin("POST", `/events/${made.publicId}`, { action: "reject", note: "Địa điểm không có thật" });
  await own("/status", { status: "draft" });
  assert.equal((await own("/status", { status: "published" })).body.status, "pending_review");
  assert.deepEqual((await notes("moi")).map((n) => n.type), ["event_approved", "event_approved", "event_rejected"]);
  await sql(`update companies set status = 'pending' where id = $1`, [ids.pending]);
});

test("admins see and take down every posting of companies and schools", opts, async () => {
  const posting = async (title: string, over: Record<string, unknown>) => {
    const row = { title, slug: title.toLowerCase().replace(/[^a-z0-9]+/g, "-"), kind: "job", description: "Mô tả", requirements: "Yêu cầu", status: "published", published_at: new Date(), ...over };
    return (await sql(`insert into job_postings (${Object.keys(row).join(",")}) values (${Object.keys(row).map((_, i) => `$${i + 1}`).join(",")}) returning public_id`, Object.values(row)))[0].public_id as string;
  };
  const live = await posting("Ke toan truong", { company_id: ids.verified });
  await posting("Thuc tap sinh", { company_id: ids.verified, kind: "internship", internship_track: "employment", status: "draft", published_at: null });
  const waiting = await posting("Tro giang", { school_id: ids.school, status: "pending_review", published_at: null });
  await posting("Het han", { company_id: ids.verified, expires_at: new Date(Date.now() - DAY) });

  const all = (await admin("GET", "/postings")).body;
  assert.deepEqual([all.all, all.statusCounts], [4, { published: 1, draft: 1, pending_review: 1, expired: 1 }]);
  assert.equal(all.items[0].publicId, waiting, "what needs a decision comes first");
  assert.deepEqual((await admin("GET", "/postings?owner=school")).body.items.map((i: any) => i.publicId), [waiting]);
  assert.equal((await admin("GET", `/postings?owner=company&ownerId=${ids.verified}&status=published`)).body.total, 1);
  assert.equal((await admin("GET", "/postings?q=k%E1%BA%BF%20to%C3%A1n")).body.all, 1);

  assert.equal((await admin("POST", `/postings/${live}`, { action: "reject", note: "Thu phí ứng viên" })).body.status, "rejected");
  const status = (s: string) => call("POST", `/v2/employer/job-postings/${live}/status`, { status: s }, "chu");
  await status("draft");
  assert.equal((await status("published")).body.status, "pending_review", "a draft detour does not skip the review");
  assert.equal((await admin("POST", `/postings/${live}`, { action: "approve" })).body.status, "published");
  await status("paused");
  assert.equal((await status("published")).body.status, "published", "an approved posting is free again");

  await call("POST", `/v2/event-management/school/${ids.school}`, event(), "truong");
  const companies = (await admin("GET", "/organizations?type=company&q=9700000001")).body.items;
  assert.deepEqual([companies[0].postings, companies[0].live, companies[0].events], [3, 1, 2]);
  const [school] = (await admin("GET", "/organizations?type=school")).body.items;
  assert.deepEqual([school.id, school.pendingPostings, school.events, school.verified], [ids.school, 1, 1, true]);
  assert.ok(!Number.isNaN(Date.parse(school.lastActivityAt)));

  await admin("POST", `/postings/${live}`, { action: "delete", note: "Tin trùng lặp" });
  assert.equal((await admin("GET", `/postings/${live}`)).status, 404);
  assert.deepEqual((await notes("chu")).map((n) => n.type), ["posting_rejected", "posting_approved", "posting_removed"]);
});
