/** Facebook distribution against a real PostgreSQL database and a fake Graph API. See recruitment.integration.test.ts for the set-up. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
process.env.PUBLIC_APP_URL = "https://viec.example";

let base = "";
let close: () => Promise<void> = async () => {};
let sql: (text: string, params?: unknown[]) => Promise<any[]>;
const sent: { path: string; auth: string | undefined; body: URLSearchParams }[] = [];
let graphAnswer: { status: number; body: unknown } | "hang-up" = { status: 200, body: { id: "123_1" } };

async function call(method: string, path: string, body?: unknown, as?: string): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}${path}`, { method, headers: { "content-type": "application/json", ...(as ? { "x-test-user": as } : {}) }, body: body === undefined ? undefined : JSON.stringify(body) });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) : null };
}
const admin = (method: string, path: string, body?: unknown) => call(method, `/admin/recruitment/social${path}`, body);

const ids: Record<string, string> = {};
async function posting(key: string, v: Record<string, unknown> = {}) {
  const row = { title: `Tin ${key}`, province_id: 1, address: null, kind: "job", internship_track: null, job_function_id: null, source: "direct", status: "published", company_id: ids.company, published_at: new Date(), ...v };
  const cols = { ...row, slug: `tin-${key}`, description: "Mô tả công việc", requirements: "Yêu cầu" };
  const [created] = await sql(`insert into job_postings (${Object.keys(cols).join(",")}) values (${Object.keys(cols).map((_, i) => `$${i + 1}`).join(",")}) returning public_id`, Object.values(cols));
  ids[key] = created.public_id;
}

before(async () => {
  if (!url) return;
  const graph = createServer((req, res) => {
    let data = "";
    req.on("data", (c) => { data += c; }).on("end", () => {
      sent.push({ path: req.url!, auth: req.headers.authorization, body: new URLSearchParams(data) });
      if (graphAnswer === "hang-up") { req.socket.destroy(); return; }
      res.writeHead(graphAnswer.status, { "content-type": "application/json" }).end(JSON.stringify(graphAnswer.body));
    });
  }).listen(0);
  process.env.FACEBOOK_GRAPH_URL = `http://127.0.0.1:${(graph.address() as AddressInfo).port}`;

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
  close = async () => { server.close(); graph.close(); await pool.end(); };

  await sql(`truncate users, job_postings, social_groups restart identity cascade`);
  await sql(`delete from companies where tax_code like '98%'`);
  await sql(`update social_settings set auto_page = false, last_error = null, footer = null, page_gap_minutes = 60, page_daily_limit = 8`);
  const company = (tax: string, sample: boolean) => sql(`insert into companies (name, tax_code, industry, province, size, description, status, is_sample) values ('Công ty "An & Bình"', $1, 'x', 'Hà Nội', '1-9', 'x', 'active', $2) returning id`, [tax, sample]);
  ids.company = (await company("9800000001", false))[0].id;
  ids.sampleCompany = (await company("9800000002", true))[0].id;
  const [it] = await sql(`select c.id, c.parent_id from job_functions c join job_functions g on g.id = c.parent_id where g.label like 'Công Nghệ Thông Tin%' limit 1`);
  ids.itGroup = it.parent_id;
  await posting("hanoi", { title: "Kế toán <tổng hợp> $& \"A\"", salary_min_vnd: 12_000_000, salary_max_vnd: 15_500_000 });
  await posting("hcm-it", { province_id: 26, job_function_id: it.id });
  await posting("vungtau", { province_id: 26, address: "12 Lê Lợi, Vũng Tàu" });
  await posting("intern", { kind: "internship", internship_track: "employment" });
  await posting("noprovince", { province_id: null });
  await posting("sample", { company_id: ids.sampleCompany });
  await posting("crawled", { source: "crawler" });
  await posting("draft", { status: "draft", published_at: null });
  await posting("old", { published_at: new Date(Date.now() - 40 * 86_400_000) });
});
after(() => close());

const titlesFor = (queue: any, groupId: number) => queue.postings.filter((p: any) => p.groups.some((g: any) => g.groupId === groupId)).map((p: any) => p.slug.slice(4)).sort();

test("groups receive the postings of their province, area, field and kind", { skip: !url }, async () => {
  const groups = [
    { name: "Toàn quốc", url: "facebook.com/groups/all" },
    { name: "Việc làm Hà Nội", url: "https://m.facebook.com/groups/hanoi/?ref=share", provinceIds: [1] },
    { name: "Việc làm Vũng Tàu", url: "https://www.facebook.com/groups/vungtau", provinceIds: [26], areaKeywords: ["Vũng Tàu"] },
    { name: "IT Sài Gòn", url: "https://fb.com/groups/itsg", provinceIds: [26], functionIds: [ids.itGroup] },
    { name: "Thực tập sinh", url: "https://www.facebook.com/groups/intern", kinds: ["internship"] },
  ];
  assert.deepEqual((await admin("POST", "/groups", { groups })).body, { added: 5, existing: 0 });
  assert.deepEqual((await admin("POST", "/groups", { groups: [{ name: "Trùng", url: "https://www.facebook.com/groups/hanoi" }] })).body, { added: 0, existing: 1 });
  for (const bad of ["https://evil.example/groups/x", "https://facebook.com/somepage", "https://facebook.com.evil.example/groups/x"]) {
    assert.equal((await admin("POST", "/groups", { groups: [{ name: "Sai link", url: bad }] })).status, 400, bad);
  }
  const { body: queue } = await admin("GET", "/queue");
  assert.deepEqual(titlesFor(queue, 1), ["hanoi", "hcm-it", "intern", "noprovince", "vungtau"], "no samples, crawled, draft or old postings");
  assert.deepEqual(titlesFor(queue, 2), ["hanoi", "intern"]);
  assert.deepEqual(titlesFor(queue, 3), ["vungtau"]);
  assert.deepEqual(titlesFor(queue, 4), ["hcm-it"]);
  assert.deepEqual(titlesFor(queue, 5), ["intern"]);
  const first = queue.postings.find((p: any) => p.slug === "tin-hanoi");
  assert.match(first.caption, /12 – 15,5 triệu/);
  assert.match(first.caption, /#ViecLamHaNoi/);
  assert.equal(first.groups[1].link, "https://viec.example/viec-lam/tin-hanoi?utm_source=facebook&utm_medium=group&utm_campaign=dang-tin&utm_content=g2");
  assert.equal("id" in first, false);
});

test("marking a posting as shared removes it once and can be undone", { skip: !url }, async () => {
  const pair = { publicId: ids.hanoi, groupId: 2 };
  await admin("POST", "/shares", { ...pair, status: "posted" });
  await admin("POST", "/shares", { ...pair, status: "posted" });
  let { body: queue } = await admin("GET", "/queue");
  assert.deepEqual(titlesFor(queue, 2), ["intern"]);
  assert.ok(titlesFor(queue, 1).includes("hanoi"), "other groups keep it");
  assert.equal(queue.groups.find((g: any) => g.id === 2).postedToday, 1);
  await admin("POST", "/shares/undo", pair);
  ({ body: queue } = await admin("GET", "/queue"));
  assert.deepEqual(titlesFor(queue, 2), ["hanoi", "intern"]);
  await admin("POST", "/shares", { ...pair, status: "posted" });
});

test("the Page publishes one posting at a time, on a schedule, and never twice", { skip: !url }, async () => {
  const { runPagePublisher } = await import("./social");
  const noon = new Date("2026-12-23T05:00:00Z"), night = new Date("2026-12-23T18:00:00Z");
  const settings = { autoPage: true, pageDailyLimit: 3, pageGapMinutes: 5, footer: "Hotline 1900" };
  assert.equal((await admin("POST", "/page/settings", settings)).status, 409, "needs credentials first");
  process.env.FACEBOOK_PAGE_ID = "123"; process.env.FACEBOOK_PAGE_ACCESS_TOKEN = "SECRET";
  assert.equal(await runPagePublisher(noon), "idle", "off by default");
  assert.equal((await admin("POST", "/page/settings", settings)).body.autoPage, true);
  assert.equal(await runPagePublisher(night), "idle");

  const results = await Promise.all([runPagePublisher(noon), runPagePublisher(noon), runPagePublisher(noon)]);
  assert.deepEqual(results.sort(), ["idle", "idle", "posted"], "parallel instances send one posting");
  assert.equal(sent.length, 1);
  assert.equal(sent[0]!.path, "/123/feed");
  assert.equal(sent[0]!.auth, "Bearer SECRET");
  assert.equal(sent[0]!.body.get("access_token"), null);
  assert.match(sent[0]!.body.get("message")!, /\$& "A"[\s\S]*utm_content=page[\s\S]*Hotline 1900/);

  const later = () => sql(`update social_shares set created_at = created_at - interval '6 minutes' where group_id is null`);
  assert.equal(await runPagePublisher(noon), "idle", "gap not over");
  await later();
  graphAnswer = { status: 400, body: { error: { message: "Error validating access token", code: 190 } } };
  assert.equal(await runPagePublisher(noon), "released");
  let page = (await admin("GET", "/page")).body;
  assert.equal(page.settings.autoPage, false, "a dead token stops the automatic run");
  assert.match(page.settings.lastError, /validating/);
  assert.equal(JSON.stringify(page).includes("SECRET"), false);

  await admin("POST", "/page/settings", settings);
  graphAnswer = "hang-up";
  assert.equal(await runPagePublisher(noon), "failed", "unknown outcome is not resent");
  await later();
  graphAnswer = { status: 200, body: { id: "123_2" } };
  assert.equal(await runPagePublisher(noon), "posted");
  await later();
  assert.equal(await runPagePublisher(noon), "idle", "daily limit");

  page = (await admin("GET", "/page")).body;
  const failed = page.postings.find((p: any) => p.status === "failed");
  assert.equal((await admin("POST", `/page/postings/${failed.publicId}`)).status, 200, "manual retry");
  assert.equal((await admin("POST", `/page/postings/${failed.publicId}`)).status, 409, "already on the Page");
  assert.equal((await admin("POST", `/page/postings/${ids.sample}`)).status, 409, "sample postings never go out");
});

test("visits and applications are credited to the link they came from", { skip: !url }, async () => {
  const visit = (source: string) => call("POST", "/v2/social/visits", { publicId: ids.hanoi, source });
  assert.equal((await visit("g2")).status, 204);
  await visit("g2"); await visit("page"); await visit("g999");
  assert.equal((await visit("'; drop")).status, 400);
  assert.equal((await call("POST", `/v2/job-postings/${ids.hanoi}/apply`, { source: "g2" }, "an")).status, 201);
  const { body: stats } = await admin("GET", "/stats");
  assert.deepEqual(stats[0], { source: "g2", name: "Việc làm Hà Nội", posts: 1, visits: 2, applications: 1 });
  assert.equal(stats.find((s: any) => s.source === "page").visits, 1);
  assert.equal((await sql(`select count(*)::int as n from social_visits where source = 'g999'`))[0].n, 0);
});

test("a shared link shows the posting's own title and picture", { skip: !url }, async () => {
  const { withPostingMeta, wrapText } = await import("./share-card");
  const shell = `<head><title>Chung</title>\n<meta name="description" content="x" /><meta property="og:title" content="Chung" /><meta name="twitter:card" content="summary" /></head><body>`;
  const html = await withPostingMeta(shell, "/viec-lam/tin-hanoi");
  assert.match(html, /<title>Kế toán &lt;tổng hợp&gt; \$&amp; &quot;A&quot; – Công ty &quot;An &amp; Bình&quot; \| CareerConnect.vn<\/title>/);
  assert.equal(html.match(/og:title/g)!.length, 1);
  assert.match(html, new RegExp(`og:image" content="https://viec.example/api/v2/share-cards/${ids.hanoi}.png`));
  assert.equal(await withPostingMeta(shell, "/viec-lam/khong-co"), shell);
  assert.equal(await withPostingMeta(shell, "/thuc-tap/tin-hanoi"), shell);
  assert.equal(await withPostingMeta(shell, "/viec-lam/%E0%A4%A"), shell);

  const image = await fetch(`${base}/v2/share-cards/${ids.hanoi}.png`);
  assert.equal(image.headers.get("content-type"), "image/png");
  assert.equal(Buffer.from(await image.arrayBuffer()).readUInt32BE(16), 1200);
  assert.equal((await fetch(`${base}/v2/share-cards/${ids.draft}.png`)).status, 404);
  assert.equal(wrapText("một hai ba bốn năm sáu bảy tám chín mười ".repeat(9), 52, 1060, 3).length, 3);
});
