/** Job crawler against a real PostgreSQL database and a fake recruitment site. See recruitment.integration.test.ts for the set-up. */
import assert from "node:assert/strict";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import test, { after, before } from "node:test";
import express from "express";
import { imageType, parseRobots, robotsAllow } from "./crawler-fetch";
import { nextRunAt } from "./crawler-schedule";
import { closingTime, externalIdOf, jobLinks, parseJobPage, plainText, provinceOf } from "./crawler-sources";

const url = process.env.RECRUITMENT_TEST_DATABASE_URL;
process.env.DATABASE_URL = url ?? "postgres://unused";
process.env.JOB_CRAWLER_ALLOW_PRIVATE_HOSTS = "on";
process.env.JOB_CRAWLER_DELAY_MS = "0";

let base = "", site = "", key = "";
let close: () => Promise<void> = async () => {};
let sql: (text: string, params?: unknown[]) => Promise<any[]>;
let crawler: typeof import("./job-crawler");
const asked: string[] = [];
const pages = new Map<string, string | Buffer>();
const PNG = Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), Buffer.alloc(400, 1)]);
const LONG = "Mô tả công việc chi tiết. ".repeat(12);

const jobPage = (v: Record<string, unknown> = {}) => `<html><script type="application/ld+json">${JSON.stringify({ "@graph": [{ "@type": "WebPage" }, {
  "@type": "JobPosting", title: "Kế toán", description: `<p>${LONG}</p><ul><li>Việc A</li></ul>`, hiringOrganization: { name: "Công ty Thật" },
  jobLocation: [{ address: { addressLocality: "Quận 1", addressRegion: "Hồ Chí Minh" } }], industry: "Kế toán", validThrough: "2999-01-01", ...v }] })}</script></html>`;

const FULL = {
  validThrough: "2999-01-31", employmentType: "PART_TIME", jobLocationType: "TELECOMMUTE", totalJobOpenings: 3, workHours: "Thứ 2 - Thứ 6",
  description: `<p>${LONG}</p><p>Cấp bậc: Trưởng nhóm / Giám sát</p>`, qualifications: "Cẩn thận", skills: "Excel, Kỹ năng lạ",
  baseSalary: { "@type": "MonetaryAmount", currency: "VND", value: { minValue: 15000000, maxValue: 20000000, unitText: "MONTH" } },
  jobBenefits: "<p>Thưởng tháng 13</p><p>Du lịch hằng năm</p>",
  experienceRequirements: { monthsOfExperience: 24 }, educationRequirements: { credentialCategory: "bachelor degree" },
  hiringOrganization: { name: "T: Công ty Đủ", logo: "/logo.png", description: "Giới thiệu công ty", address: { streetAddress: "Số 1 Lê Lợi", addressRegion: "Hà Nội" }, numberOfEmployees: { minValue: 50, maxValue: 100 } },
};

async function call(method: string, path: string, body?: unknown): Promise<{ status: number; body: any }> {
  const response = await fetch(`${base}/admin/job-crawler${path}`, { method, headers: { "content-type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  return { status: response.status, body: await response.json() };
}
const board = async () => (await call("GET", "")).body;
async function finished(): Promise<any> {
  for (let i = 0; i < 200; i++) {
    const [run] = await sql("select * from job_crawler_runs order by id desc limit 1");
    if (run?.status !== "running") return run;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error("run did not finish");
}
const config = (v: Record<string, unknown> = {}, enabled = true) => ({
  scheduleEnabled: false, frequency: "daily", runHour: 2, runMinute: 30, weekday: 1, monthDay: 1, sources: [{ key, enabled, maxJobs: 100 }, { key: "careerviet", enabled: false, maxJobs: 100 }], ...v,
});
const auto = (v: Record<string, unknown> = {}) => ({
  autoApprove: true, autoMinDescription: 200, autoRequireCompany: true, autoRequireProvince: true, autoRequireIndustry: false, autoBlockedKeywords: ["đặt cọc"], applyNow: false, ...v,
});
const statuses = async () => Object.fromEntries((await sql("select title, status from jobs where title like 'T:%'")).map((r) => [r.title, r.status]));

before(async () => {
  if (!url) return;
  const fake = createServer((req, res) => {
    asked.push(req.url!);
    const page = pages.get(req.url!);
    res.writeHead(page === undefined ? 404 : 200, { "content-type": "text/html; charset=utf-8" }).end(page ?? "");
  }).listen(0);
  key = `127.0.0.1:${(fake.address() as AddressInfo).port}`;
  site = `http://${key}`;
  pages.set("/robots.txt", "User-agent: *\nDisallow: /viec-lam/cam-");
  pages.set("/viec-lam", `<a href="/viec-lam/ke-toan-tong-hop-1?utm_source=x">T: đủ</a><a href="/viec-lam/dat-coc-viec-2">x</a><a href="/viec-lam/cam-doc-tin-3">x</a>
    <a href="/gioi-thieu">Giới thiệu</a><a href="https://khac.example/viec-lam/tin-la-9">x</a><a rel="next" href="/viec-lam?page=2">2</a>`);
  pages.set("/viec-lam?page=2", `<a href="/viec-lam/tin-ngan-gon-4">x</a><a href="/viec-lam/tin-het-han-5">x</a><a href="/viec-lam/khong-co-tin-6">x</a>`);
  pages.set("/viec-lam/ke-toan-tong-hop-1", jobPage({ title: "T: đủ" }));
  pages.set("/viec-lam/dat-coc-viec-2", jobPage({ title: "T: cọc", description: `${LONG} Ứng viên ĐẶT CỌC trước 500 nghìn.` }));
  pages.set("/viec-lam/cam-doc-tin-3", jobPage({ title: "T: cấm" }));
  pages.set("/viec-lam/tin-ngan-gon-4", jobPage({ title: "T: ngắn", description: "Ngắn", hiringOrganization: undefined, jobLocation: undefined }));
  pages.set("/viec-lam/tin-het-han-5", jobPage({ title: "T: hết hạn", validThrough: "2020-01-01" }));
  pages.set("/viec-lam/khong-co-tin-6", "<p>Không có tin</p>");

  const { pool } = await import("@workspace/db");
  sql = async (text, params) => (await pool.query(text, params)).rows;
  crawler = await import("./job-crawler");
  const app = express();
  app.use(express.json());
  app.use("/api", (await import("../routes/job-crawler")).default, (await import("../routes/companies")).default);
  const server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  close = async () => { server.close(); fake.close(); fake.closeAllConnections(); await pool.end(); };
  await sql("delete from jobs where id in (select job_id from job_crawler_items)");
  await sql("truncate job_crawler_sources, job_crawler_runs, job_crawler_items, job_crawler_settings restart identity");
  await sql("delete from companies where name like 'T: %'");
});
after(() => close());

test("the next run is computed in Vietnam time", () => {
  const at = (frequency: any, now: string, v = {}) => nextRunAt({ frequency, runHour: 2, runMinute: 30, weekday: 1, monthDay: 1, ...v }, new Date(now)).toISOString();
  // 23/12/2026 is a Wednesday; 02:30 in Vietnam is 19:30 UTC the day before.
  assert.equal(at("daily", "2026-12-23T09:00:00Z"), "2026-12-23T19:30:00.000Z");
  assert.equal(at("daily", "2026-12-23T19:30:00Z"), "2026-12-24T19:30:00.000Z", "never the same moment again");
  assert.equal(at("every_6h", "2026-12-23T09:00:00Z"), "2026-12-23T13:30:00.000Z");
  assert.equal(at("every_12h", "2026-12-23T09:00:00Z", { runHour: 14 }), "2026-12-23T19:30:00.000Z");
  assert.equal(at("weekly", "2026-12-23T09:00:00Z"), "2026-12-27T19:30:00.000Z", "Monday 28/12");
  assert.equal(at("weekly", "2026-12-23T09:00:00Z", { weekday: 7 }), "2026-12-26T19:30:00.000Z", "Sunday 27/12");
  assert.equal(at("monthly", "2026-12-23T09:00:00Z"), "2026-12-31T19:30:00.000Z", "1/1 next year");
});

test("robots.txt: longest rule wins, our own group beats the general one", () => {
  const robots = parseRobots("User-agent: *\nDisallow: /a\nAllow: /a/b\nDisallow: /*.php$\nCrawl-delay: 3\n\nUser-agent: other\nDisallow: /");
  assert.equal(robots.delayMs, 3000);
  assert.deepEqual(["/a/x", "/a/b/c", "/x.php", "/x.php?y", "/z"].map((p) => robotsAllow(robots, p)), [false, true, false, true, true]);
  assert.equal(robotsAllow(parseRobots("User-agent: *\nDisallow: /\nUser-agent: CareerConnectJobImporter\nDisallow:"), "/x"), true);
});

test("postings are read into clean text and today's provinces", () => {
  assert.equal(plainText("&lt;p&gt;Một &amp;amp; hai&lt;/p&gt;&lt;ul&gt;&lt;li&gt;Ba&lt;/li&gt;&lt;/ul&gt;"), "Một & hai\n\n- Ba");
  const all = ["Phú Thọ", "TP.HCM", "Bắc Ninh", "Hà Nội"];
  assert.equal(provinceOf("Phường Phú Thọ, Quận 11, Hồ Chí Minh", all), "TP.HCM");
  assert.equal(provinceOf("Việt Yên, Bắc Giang", all), "Bắc Ninh");
  assert.equal(provinceOf("Việt Nam", all), null);
  const job = parseJobPage(jobPage({ employmentType: ["PART_TIME"], validThrough: "2026-12-23" }), { key: "x", name: "X", baseUrl: "https://x.vn", listingUrl: "https://x.vn", adapter: "jsonld" }, { url: "https://x.vn/1", title: "" }, new Date("2026-12-23T09:00:00Z"));
  assert.deepEqual([job.jobType, job.location, job.companyName], ["part-time", "Quận 1, Hồ Chí Minh", "Công ty Thật"]);
});

test("CareerViet is read from its public listing, not the API its robots.txt closes", async () => {
  const cv = { key: "careerviet", name: "CareerViet", baseUrl: "https://careerviet.vn", listingUrl: "https://careerviet.vn/viec-lam/tat-ca-viec-lam-vi.html", adapter: "careerviet" };
  const job = (code: string) => `/vi/tim-viec-lam/ke-toan-truong.${code}.html`;
  const listing: Record<string, string> = {
    "https://careerviet.vn/viec-lam/tat-ca-viec-lam-vi.html": `<a href="https://careerviet.vn${job("35C1A")}?ref=x"><img></a><a class="job_link" title="Kế toán trưởng" href="${job("35C1A")}">Kế toán trưởng (Mới)</a>
      <a href="/vi/nha-tuyen-dung/cong-ty.35A1.html">Công ty</a><a href="/viec-lam/ke-toan-c2-vi.html">Ngành</a><a href="${job("35C1B")}">Kiểm toán</a>`,
    "https://careerviet.vn/viec-lam/tat-ca-viec-lam-trang-2-vi.html": `<a href="${job("35C1C")}">Thủ quỹ</a>`,
    "https://careerviet.vn/viec-lam/tat-ca-viec-lam-trang-3-vi.html": `<a href="${job("35C1C")}">Thủ quỹ</a>`,
  };
  const read: string[] = [];
  const web = { get: async (url: string) => { read.push(url); return { url, body: listing[url] ?? "" }; } } as any;
  const found = [];
  for await (const links of jobLinks(web, cv)) found.push(...links);
  assert.deepEqual(found.map((l) => [externalIdOf(cv, l.url), l.title]), [["35C1A", "Kế toán trưởng"], ["35C1B", "Kiểm toán"], ["35C1C", "Thủ quỹ"]]);
  assert.equal(found[0]!.url, "https://careerviet.vn/vi/tim-viec-lam/ke-toan-truong.35C1A.html");
  assert.deepEqual(read, Object.keys(listing), "stops when a page repeats");
  await assert.rejects(async () => { for await (const _ of jobLinks({ get: async (url: string) => ({ url, body: "" }) } as any, cv)); }, /đổi giao diện/);
});

const X = { key: "x", name: "X", baseUrl: "https://x.vn", listingUrl: "https://x.vn", adapter: "jsonld" };
const read = (v: Record<string, unknown>) => parseJobPage(jobPage(v), X, { url: "https://x.vn/viec/1", title: "" }, new Date("2026-12-23T09:00:00Z"));

test("every fact the source gives is read, and none is guessed", () => {
  const { details: d, company, description, requirements } = read(FULL);
  assert.deepEqual(d, {
    salaryMin: 15_000_000, salaryMax: 20_000_000, expiresAt: new Date("2999-01-31T23:59:59+07:00"), level: "lead", employmentType: "part_time", remote: true,
    headcount: 3, minYearsExperience: 2, benefits: "Thưởng tháng 13\nDu lịch hằng năm", benefitCodes: ["bonus", "travel"], skills: ["Excel", "Kỹ năng lạ"],
  });
  assert.deepEqual(company, { logoUrl: "https://x.vn/logo.png", description: "Giới thiệu công ty", address: "Số 1 Lê Lợi, Hà Nội", size: "50 - 100 nhân viên" });
  assert.match(description, /Thời gian làm việc: Thứ 2 - Thứ 6$/);
  assert.equal(requirements, "Cẩn thận\nHọc vấn: Đại học\nKỹ năng: Excel, Kỹ năng lạ");

  const bare = read({});
  assert.deepEqual(bare.details, { salaryMin: null, salaryMax: null, expiresAt: new Date("2999-01-01T23:59:59+07:00"), level: null, employmentType: null, remote: false,
    headcount: null, minYearsExperience: null, benefits: "", benefitCodes: [], skills: [] });
  assert.deepEqual(bare.company, { logoUrl: null, description: "", address: "", size: "" });

  const pay = (value: unknown, currency = "VND") => { const j = read({ baseSalary: { currency, value } }); return [j.details.salaryMin, j.details.salaryMax, /Mức lương: .*/.exec(j.description)?.[0]]; };
  assert.deepEqual(pay({ minValue: "120,000,000", maxValue: 240_000_000, unitText: "YEAR" }), [10_000_000, 20_000_000, undefined]);
  assert.deepEqual(pay({ minValue: 0, maxValue: 12_000_000, unitText: "MONTH" }), [null, 12_000_000, undefined]);
  assert.deepEqual(pay({ minValue: 1000, maxValue: 2000, unitText: "MONTH" }, "USD"), [null, null, "Mức lương: 1.000 – 2.000 USD/tháng"]);
  assert.deepEqual(pay({ value: 30_000, unitText: "HOUR" }), [null, null, "Mức lương: 30.000 VND/giờ"]);
  assert.deepEqual(pay({ value: "Cạnh tranh" }), [null, null, undefined]);
  assert.deepEqual(pay({ minValue: 15, maxValue: 20, unitText: "MONTH" }), [null, null, undefined], "not a real monthly wage");
  assert.equal(closingTime("2026-11-04T23:59:00Z")!.toISOString(), "2026-11-04T16:59:59.000Z", "the day the site shows");
  assert.equal(closingTime("31/12/2026")!.toISOString(), "2026-12-31T16:59:59.000Z");
  assert.equal(closingTime("sớm nhất"), null);
  assert.equal(imageType(Buffer.from("<svg onload='x'>")), null);
});

test("CareerViet: facts, sections and logo come from the page", () => {
  const cv = { key: "careerviet", name: "CareerViet", baseUrl: "https://careerviet.vn", listingUrl: "https://careerviet.vn/viec-lam/tat-ca-viec-lam-vi.html", adapter: "careerviet" };
  const html = `<a href="/vi/nha-tuyen-dung/khac.1.html"><img alt="Khác" src="/khac.png"></a>
    <a href="/vi/nha-tuyen-dung/that.2.html"><img alt="Công ty Thật" data-src="https://images.careerviet.vn/a/logo.png" src="blank.gif"></a>
    <div class="detail-box"><ul><li><strong>Kinh nghiệm</strong><p> 2 - 5 Năm </p></li><li><strong>Cấp bậc</strong><p>Nhân viên</p></li><li><strong>Hết hạn nộp</strong><p>31/12/2026</p></li></ul></div>
    <div class="detail-row"><h2 class="detail-title">Phúc lợi</h2><ul class="welfare-list"><li>Laptop</li><li>Chế độ thưởng</li></ul></div>
    <div class="detail-row"><h2 class="detail-title">Mô tả Công việc</h2><p>${LONG}</p></div>
    <div class="detail-row"><h2 class="detail-title">Yêu Cầu Công Việc</h2><p>Biết việc</p></div>
    <div class="job-tags"><ul><li><a>Excel</a></li></ul></div>${jobPage({ validThrough: undefined, description: `<p>${LONG}</p><p>Biết việc</p><p>Hình thức: Nhân viên chính thức</p>` })}`;
  const job = parseJobPage(html, cv, { url: "https://careerviet.vn/vi/tim-viec-lam/a.35C1A.html", title: "" }, new Date("2026-12-23T09:00:00Z"));
  const { details: d } = job;
  assert.deepEqual([d.minYearsExperience, d.level, d.employmentType, d.benefits, d.benefitCodes, d.skills], [2, "junior", "full_time", "Laptop\nChế độ thưởng", ["bonus", "laptop"], ["Excel"]]);
  assert.equal(d.expiresAt!.toISOString(), "2026-12-31T16:59:59.000Z");
  assert.equal(job.requirements, "Biết việc\nKỹ năng: Excel");
  assert.ok(!job.description.includes("Biết việc"));
  assert.equal(job.company.logoUrl, "https://images.careerviet.vn/a/logo.png");
});

test("the server refuses to read its own network", { skip: !url }, async () => {
  delete process.env.JOB_CRAWLER_ALLOW_PRIVATE_HOSTS;
  for (const address of [`${site}/viec-lam`, "http://169.254.169.254/latest", "http://[::1]/", "http://localhost/", "file:///etc/passwd"]) {
    assert.equal((await call("POST", "/sources", { name: "Nội bộ", url: address })).status, 422, address);
  }
  process.env.JOB_CRAWLER_ALLOW_PRIVATE_HOSTS = "on";
});

test("an admin adds a readable site; locked, repeated and unreadable ones are refused", { skip: !url }, async () => {
  assert.equal((await call("POST", "/sources", { name: "VNW", url: "https://www.vietnamworks.com/viec-lam" })).status, 409);
  assert.equal((await call("POST", "/sources", { name: "Trang", url: `${site}/khong-co` })).status, 422);
  const added = await call("POST", "/sources", { name: "Trang thử", url: `${site}/viec-lam` });
  assert.equal(added.status, 201);
  assert.equal(added.body.sampleTitle, "T: đủ");
  assert.equal((await call("POST", "/sources", { name: "Lần nữa", url: `${site}/viec-lam` })).status, 409);
  assert.equal((await call("PUT", "/config", config({ sources: [{ key: "vietnamworks", enabled: true, maxJobs: 5 }] }))).status, 409);
  assert.equal((await call("PUT", "/config", config({ sources: [{ key, enabled: true, maxJobs: 0 }] }))).status, 400);
  assert.equal((await call("PUT", "/config", config())).status, 200);
});

test("without auto-approval everything waits, with the reasons shown", { skip: !url }, async () => {
  asked.length = 0;
  assert.equal((await call("POST", "/run")).status, 202);
  const run = await finished();
  assert.deepEqual([run.status, run.scanned, run.imported, run.skipped, run.failed, run.approved], ["completed", 6, 3, 2, 1, 0], run.error);
  assert.ok(!asked.includes("/viec-lam/cam-doc-tin-3"), "robots.txt is obeyed");
  assert.ok(!asked.includes("/gioi-thieu"));
  const { pending } = await board();
  assert.deepEqual([pending.total, pending.eligible], [3, 1]);
  const reasons = Object.fromEntries(pending.items.map((i: any) => [i.title, i.problems]));
  assert.deepEqual(reasons, { "T: đủ": [], "T: cọc": ["keyword"], "T: ngắn": ["short_description", "company", "province"] });
  const [posting] = await sql("select p.*, v.name as province from job_postings p left join provinces v on v.id = p.province_id where p.title = 'T: đủ'");
  assert.deepEqual([posting.status, posting.source, posting.source_url, posting.province], ["closed", "crawler", `${site}/viec-lam/ke-toan-tong-hop-1`, "TP.HCM"]);
});

test("a second run reads nothing it already has", { skip: !url }, async () => {
  asked.length = 0;
  await call("POST", `/sources/${encodeURIComponent(key)}/run`);
  const run = await finished();
  assert.deepEqual([run.imported, run.duplicates], [0, 3]);
  assert.ok(!asked.includes("/viec-lam/ke-toan-tong-hop-1"));
});

test("bulk approval: safe ones first, then all; other waiting postings are untouched", { skip: !url }, async () => {
  const [other] = await sql("insert into jobs (title, company_id, location, description, requirements, status) select 'Không phải tin thu thập', min(id), 'HN', 'x', 'x', 'pending' from companies returning id");
  assert.deepEqual((await call("POST", "/approve-all", { onlyEligible: true })).body, { approved: 1 });
  assert.deepEqual(await statuses(), { "T: đủ": "active", "T: cọc": "pending", "T: ngắn": "pending" });
  assert.equal((await sql("select status from job_postings where title = 'T: đủ'"))[0].status, "published");
  assert.equal((await call("POST", "/approve-all", {})).status, 400, "the choice must be explicit");

  const [scam] = await sql("select id from jobs where title = 'T: cọc'");
  assert.equal((await call("PATCH", `/jobs/${scam.id}/review`, { decision: "reject" })).status, 200);
  assert.equal((await call("PATCH", `/jobs/${scam.id}/review`, { decision: "approve" })).status, 404, "already decided");
  assert.equal((await call("PATCH", `/jobs/${other.id}/review`, { decision: "approve" })).status, 404);
  assert.deepEqual((await call("POST", "/approve-all", { onlyEligible: false })).body, { approved: 1 });
  assert.deepEqual(await statuses(), { "T: đủ": "active", "T: cọc": "inactive", "T: ngắn": "active" });
  assert.equal((await sql("select status from jobs where id = $1", [other.id]))[0].status, "pending");
  await sql("delete from jobs where id = $1", [other.id]);
});

test("auto-approval publishes only postings that pass, and can be applied to the queue", { skip: !url }, async () => {
  pages.set("/viec-lam?page=2", `<a href="/viec-lam/tin-moi-tot-7">x</a><a href="/viec-lam/tin-moi-ngan-8">x</a>`);
  pages.set("/viec-lam/tin-moi-tot-7", jobPage({ title: "T: tốt" }));
  pages.set("/viec-lam/tin-moi-ngan-8", jobPage({ title: "T: ngắn 2", description: "Ngắn" }));
  assert.equal((await call("PUT", "/auto-approval", auto({ autoBlockedKeywords: ["x"] }))).status, 400);
  assert.deepEqual((await call("PUT", "/auto-approval", auto())).body, { approved: 0 });
  await call("POST", "/run");
  const run = await finished();
  assert.deepEqual([run.imported, run.approved], [2, 1]);
  const now = await statuses();
  assert.deepEqual([now["T: tốt"], now["T: ngắn 2"]], ["active", "pending"]);
  assert.deepEqual((await call("PUT", "/auto-approval", auto({ autoMinDescription: 0, applyNow: true }))).body, { approved: 1 });
});

test("the schedule runs once when due and plans the next time", { skip: !url }, async () => {
  assert.equal((await call("PUT", "/config", config({ scheduleEnabled: true }, false))).status, 400, "needs a site");
  assert.equal((await board()).settings.scheduleEnabled, false);
  await call("PUT", "/config", config({ scheduleEnabled: true }));
  assert.equal(await crawler.runDueSchedule(), null, "not due yet");
  await sql("update job_crawler_settings set next_run_at = now() - interval '3 hours'");
  const runs = await Promise.all([crawler.runDueSchedule(), crawler.runDueSchedule()]);
  assert.deepEqual(runs.filter(Boolean), [{ started: ["Trang thử"], problems: [] }], "two servers, one run");
  assert.equal((await finished()).trigger, "schedule");
  const { settings, sources } = await board();
  assert.ok(new Date(settings.nextRunAt) > new Date());
  assert.equal(sources.find((s: any) => s.key === key).enabled, true, "stays picked for the next run");
  await call("PUT", "/config", config());
  assert.equal((await board()).settings.nextRunAt, null);
});

test("full details and the logo reach the posting page and survive approval", { skip: !url }, async () => {
  await sql("insert into skills (name, slug) values ('Excel', 'excel') on conflict do nothing");
  await call("PUT", "/auto-approval", auto({ autoApprove: false }));
  pages.set("/logo.png", PNG);
  pages.set("/viec-lam", `<a href="/viec-lam/tin-day-du-20">x</a><a href="/viec-lam/tin-day-du-21">x</a><a href="/viec-lam/tin-logo-hong-22">x</a><a href="/viec-lam/tin-khuyet-danh-23">x</a>`);
  pages.set("/viec-lam/tin-khuyet-danh-23", jobPage({ title: "T: khuyết danh", hiringOrganization: { logo: "/logo.png" } }));
  pages.set("/viec-lam/tin-day-du-20", jobPage({ ...FULL, title: "T: đầy đủ" }));
  pages.set("/viec-lam/tin-day-du-21", jobPage({ ...FULL, title: "T: đầy đủ 2" }));
  pages.set("/viec-lam/tin-logo-hong-22", jobPage({ title: "T: logo hỏng", hiringOrganization: { name: "T: Logo hỏng", logo: "/logo.svg" } }));
  pages.set("/logo.svg", `<svg xmlns="http://www.w3.org/2000/svg" onload="x">${" ".repeat(300)}</svg>`);
  asked.length = 0;
  await call("POST", "/run");
  const run = await finished();
  assert.deepEqual([run.status, run.imported, run.failed, run.logos], ["completed", 4, 0, 1], run.error);
  assert.equal(asked.filter((a) => a === "/logo.png").length, 1, "one company, one download");

  const row = async () => (await sql(`select p.status, p.salary_min_vnd::int as min, p.salary_max_vnd::int as max, p.salary_negotiable, p.expires_at, p.level, p.employment_type, p.work_mode, p.headcount,
      p.min_years_experience, p.benefits, p.benefit_codes, j.status as job, j.salary_min, j.province, j.id, c.logo, c.size, c.address,
      (select count(*)::int from job_posting_skills s where s.job_posting_id = p.id) as skills
    from job_postings p join jobs j on j.id = p.legacy_job_id join companies c on c.id = p.company_id where p.title = 'T: đầy đủ'`))[0];
  const { id, logo, expires_at, ...waiting } = await row();
  assert.deepEqual(waiting, { status: "closed", min: 15_000_000, max: 20_000_000, salary_negotiable: false, level: "lead", employment_type: "part_time", work_mode: "remote", headcount: 3,
    min_years_experience: 2, benefits: "Thưởng tháng 13\nDu lịch hằng năm", benefit_codes: ["bonus", "travel"], job: "pending", salary_min: 15_000_000, province: "TP.HCM", size: "50 - 100 nhân viên", address: "Số 1 Lê Lợi, Hà Nội", skills: 1 });
  assert.equal(expires_at.toISOString(), "2999-01-31T16:59:59.000Z");
  const shown = (await board()).pending.items.find((i: any) => i.jobId === id);
  assert.deepEqual([shown.companyLogo, shown.salaryMin, new Date(shown.expiresAt).getTime()], [logo, 15_000_000, expires_at.getTime()]);

  assert.equal((await call("PATCH", `/jobs/${id}/review`, { decision: "approve" })).status, 200);
  const live = await row();
  assert.deepEqual([live.status, live.job, live.min, live.level, live.expires_at.getTime()], ["published", "active", 15_000_000, "lead", expires_at.getTime()]);

  const picture = await fetch(`${base.replace(/\/api$/, "")}${logo}`);
  assert.deepEqual([picture.status, picture.headers.get("content-type"), picture.headers.get("x-content-type-options")], [200, "image/png", "nosniff"]);
  assert.ok(Buffer.from(await picture.arrayBuffer()).equals(PNG));
  assert.equal((await fetch(`${base}/companies/999999999/logo`)).status, 404);
  assert.equal((await sql("select logo from companies where name = 'T: Logo hỏng'"))[0].logo, null, "SVG is refused");
  assert.equal((await sql("select count(*)::int as n from companies where name like 'Doanh nghiệp từ %' and logo is not null"))[0].n, 0, "the stand-in company takes no logo");
});

test("postings taken earlier are completed once, without touching what people changed", { skip: !url }, async () => {
  // As they were before details existed: one plain, one edited by an admin, one now closed at the source, one removed there.
  pages.set("/viec-lam", `<a href="/viec-lam/tin-cu-30">x</a><a href="/viec-lam/tin-cu-31">x</a><a href="/viec-lam/tin-cu-32">x</a><a href="/viec-lam/tin-cu-33">x</a>`);
  for (const [n, title] of [[30, "T: cũ"], [31, "T: cũ đã sửa"], [32, "T: cũ hết hạn"], [33, "T: cũ đã gỡ"]] as const) pages.set(`/viec-lam/tin-cu-${n}`, jobPage({ title, validThrough: undefined }));
  await call("POST", "/run");
  await finished();
  await call("POST", "/approve-all", { onlyEligible: false });
  await sql("update job_crawler_items set details_at = null where source_url like '%/tin-cu-%'");
  await sql("update job_postings set level = 'director', benefits = 'Admin viết' where title = 'T: cũ đã sửa'");
  await sql("update jobs set salary_min = 9000000 where title = 'T: cũ đã sửa'");
  pages.set("/viec-lam/tin-cu-30", jobPage({ ...FULL, title: "T: đổi tên" }));
  pages.set("/viec-lam/tin-cu-31", jobPage({ ...FULL, title: "x" }));
  pages.set("/viec-lam/tin-cu-32", jobPage({ title: "x", validThrough: "2020-01-01" }));
  pages.delete("/viec-lam/tin-cu-33");
  await call("POST", "/run");
  const run = await finished();
  assert.deepEqual([run.status, run.imported, run.enriched, run.skipped, run.failed], ["completed", 0, 2, 2, 0], run.error);
  const rows = Object.fromEntries((await sql(`select p.title, p.status, j.status as job, j.province, p.salary_min_vnd::int as min, p.salary_max_vnd::int as max, p.level, p.benefits, p.expires_at < now() as over
    from job_postings p join jobs j on j.id = p.legacy_job_id where p.title like 'T: cũ%'`)).map(({ title, ...r }) => [title, Object.values(r)]));
  assert.deepEqual(rows, {
    "T: cũ": ["published", "active", "TP.HCM", 15_000_000, 20_000_000, "lead", "Thưởng tháng 13\nDu lịch hằng năm", false],
    "T: cũ đã sửa": ["published", "active", "TP.HCM", 9_000_000, null, "director", "Admin viết", false],
    "T: cũ hết hạn": ["published", "active", "TP.HCM", null, null, null, null, true],
    "T: cũ đã gỡ": ["published", "active", "TP.HCM", null, null, null, null, null],
  });
  asked.length = 0;
  await call("POST", "/run");
  assert.equal((await finished()).enriched, 0);
  assert.ok(!asked.some((a) => a.includes("tin-cu")), "read again only once");
});

test("a run can be stopped, and a broken site ends its run with a reason", { skip: !url }, async () => {
  const many = Array.from({ length: 300 }, (_, i) => `/viec-lam/tin-hang-loat-${100 + i}`);
  many.forEach((path, i) => pages.set(path, jobPage({ title: `T: loạt ${i}` })));
  pages.set("/viec-lam", many.map((path) => `<a href="${path}">x</a>`).join(""));
  await call("POST", "/run");
  assert.equal((await call("POST", `/sources/${encodeURIComponent(key)}/run`)).status, 409, "one run per site");
  await call("POST", `/sources/${encodeURIComponent(key)}/stop`);
  const stopped = await finished();
  assert.equal(stopped.status, "stopped");
  assert.ok(stopped.imported < 100);

  many.forEach((path) => pages.delete(path));
  await call("POST", "/run");
  const failed = await finished();
  assert.equal(failed.status, "failed");
  assert.match(failed.error, /10 trang liên tiếp/);

  assert.equal((await call("DELETE", `/sources/${encodeURIComponent(key)}`)).status, 200);
  assert.equal((await board()).sources.length, 2);
});

test("built-in sites can be removed and do not come back by themselves", { skip: !url }, async () => {
  const keys = async () => (await board()).sources.map((s: any) => s.key);
  assert.equal((await call("PUT", "/config", config({ scheduleEnabled: true, sources: [{ key: "careerviet", enabled: true, maxJobs: 5 }] }))).status, 200);
  assert.equal((await call("DELETE", "/sources/vietnamworks")).status, 200);
  assert.deepEqual(await keys(), ["careerviet"]);
  assert.equal((await board()).settings.scheduleEnabled, true);
  assert.equal((await call("DELETE", "/sources/careerviet")).status, 200);
  assert.deepEqual(await keys(), []);
  assert.deepEqual([(await board()).settings.scheduleEnabled, (await board()).settings.nextRunAt], [false, null], "nothing left to run");
  assert.equal((await call("DELETE", "/sources/careerviet")).status, 404);
  assert.equal((await call("POST", "/sources/careerviet/run")).status, 404);
  assert.equal((await call("POST", "/sources", { name: "VNW", url: "https://www.vietnamworks.com/viec-lam" })).status, 409, "removing does not unlock");
  assert.equal((await call("POST", "/sources", { name: "CV", url: "careerviet.vn/viec-lam" })).body.sampleTitle, null);
  assert.deepEqual(await keys(), ["careerviet"]);
});
