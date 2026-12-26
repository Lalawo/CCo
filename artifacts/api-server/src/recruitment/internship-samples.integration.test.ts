/**
 * Nội dung minh họa của sàn thực tập (spec INT-26) on a real PostgreSQL database.
 * Same requirements as internship.integration.test.ts: a DISPOSABLE database with every migration applied.
 */
import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
process.env.SMTP_HOST = "";
process.env.JOB_ALERT_WORKER = "off";

let base = "";
let close: () => Promise<void> = async () => {};
let query: (sql: string, params?: unknown[]) => Promise<{ rows: any[] }> = async () => ({ rows: [] });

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
  await query(`delete from companies where tax_code like '95%'`);
  await query(`insert into site_feature_flags (key, enabled) values ('internship_samples', true) on conflict (key) do update set enabled = true`);
});
after(() => close());

test("illustrations are complete, labelled and never touch real data", { skip: !url }, async () => {
  const { body } = await call("GET", "/v2/internship-listings/samples");
  assert.ok(body.listings.length >= 20 && body.hosts.length >= 8);
  const provinces = new Set((await query("select name from provinces")).rows.map((r) => r.name));
  const today = new Date().toISOString().slice(0, 10);
  for (const l of body.listings) {
    assert.ok(l.fullName.startsWith("[Mẫu] ") && l.schoolName.startsWith("[Mẫu] "), l.fullName);
    assert.ok(l.startDate > today && l.endDate > l.startDate && l.skills.length >= 3 && l.wishes.length >= 40 && l.strengths.length >= 40);
    assert.equal(l.provinceIds.length, l.provinces.length, `unknown province in ${l.fullName}`);
    assert.equal(l.verifiedBySchool, false);
  }
  for (const h of body.hosts) assert.ok(h.name.startsWith("[Mẫu] ") && provinces.has(h.province), h.name);
  assert.ok([body.conversation.companyName, body.conversation.studentName, body.school.schoolName].every((n: string) => n.startsWith("[Mẫu] ")));

  // An employer sees them apart from real listings, ranked by its own needs, and cannot open, save or invite one.
  await call("GET", "/v2/me", "hr");
  const { rows: [company] } = await query(`insert into companies (name, tax_code, industry, province, description, size, status, internship_majors) values ('Công ty Thật', '9500000001', 'Kế toán', 'Hà Nội', 'Mô tả', '10-49', 'active', '{Kế toán}') returning id`);
  await query(`insert into company_memberships (company_id, user_id, role) select $1, id, 'OWNER' from users where email = 'hr@test.local'`, [company.id]);
  const path = `/v2/employer/companies/${company.id}/internship-listings`;
  const match = (await call("GET", path, "hr")).body;
  assert.deepEqual([match.total, match.items.length, match.counts.all], [0, 0, 0]);
  assert.equal(match.samples[0].major, "Kế toán");
  assert.ok(match.samples[0].match.reasons.length > 0);
  assert.equal((await call("GET", `${path}?view=all`, "hr")).body.samples.length, body.listings.length);
  assert.equal((await call("GET", `${path}?view=saved`, "hr")).body.samples.length, 0);
  const id = match.samples[0].publicId;
  assert.equal((await call("GET", `${path}/${id}`, "hr")).status, 404);
  assert.equal((await call("PUT", `${path}/${id}/saved`, "hr", { saved: true })).status, 404);
  assert.equal((await call("POST", `${path}/${id}/invite`, "hr", { position: "Kế toán", message: "Mời em trao đổi về vị trí thực tập kế toán tại công ty." })).status, 404);

  // Numbers, digests and the anonymous public list know only real listings.
  const { runListingDigests } = await import("./internship-listing-routes");
  assert.equal(await runListingDigests(), 0);
  const preview = (await call("GET", "/v2/internship-listings/preview")).body;
  assert.deepEqual([preview.total, preview.items.length], [0, 0]);
  const summary = (await call("GET", "/admin/recruitment/internship-exchange/summary")).body;
  assert.deepEqual([summary.totals.listings, summary.totals.invitations, summary.majors.length], [0, 0, 0]);
  assert.equal((await query("select count(*)::int as n from users where full_name like '[Mẫu]%'")).rows[0].n, 0);
});

test("they step aside at 20 real listings and go with the other sample data", { skip: !url }, async () => {
  const count = async () => (await call("GET", "/v2/internship-listings/samples")).body.listings.length;
  await query(`with u as (insert into users (email, full_name, account_type) select 'sv' || n || '@test.local', 'SV ' || n, 'student' from generate_series(1, 20) n returning id),
      p as (insert into candidate_profiles (user_id) select id from u returning id)
    insert into internship_listings (profile_id, purpose, position, wishes, strengths, school_name, major, start_date, end_date, resume_snapshot)
      select id, 'course', 'Kế toán', 'x', 'x', 'Trường', 'Kế toán', current_date + 30, current_date + 90, '{}' from p`);
  assert.equal(await count(), 0);
  await query("update internship_listings set status = 'paused' where id = (select min(id) from internship_listings)");
  assert.ok(await count() > 0);

  assert.equal((await call("GET", "/admin/recruitment/sample-data")).body.internshipSamples, true);
  assert.equal((await call("POST", "/admin/recruitment/sample-data/remove")).status, 200);
  assert.equal((await call("GET", "/admin/recruitment/sample-data")).body.internshipSamples, false);
  assert.deepEqual((await call("GET", "/v2/internship-listings/samples")).body, { listings: [], hosts: [], conversation: null, school: null, gaps: [] });
});
