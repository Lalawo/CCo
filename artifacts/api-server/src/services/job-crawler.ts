import { createHash } from "node:crypto";
import { and, asc, count, desc, eq, inArray, isNull, lte, notInArray, sql } from "drizzle-orm";
import {
  companiesTable, companyLogosTable, db, jobCrawlerItemsTable, jobCrawlerRunsTable, jobCrawlerSettingsTable, jobCrawlerSourcesTable,
  jobIndustriesTable, jobPostingSkillsTable, jobPostingsTable, jobsTable, provincesTable, skillsTable, type JobCrawlerSettings, type JobCrawlerSource,
} from "@workspace/db";
import { HttpError, PoliteFetcher, RobotsDenied } from "./crawler-fetch";
import { nextRunAt, type Frequency, type Schedule } from "./crawler-schedule";
import { ExpiredJob, externalIdOf, jobLinks, NO_REQUIREMENTS, NotAJob, parseJobPage, provinceOf, UNKNOWN_COMPANY, type SourceSite, type StructuredJob } from "./crawler-sources";

/** A request the admin can correct; the message is shown as is. */
export class CrawlerError extends Error {
  constructor(readonly status: number, message: string) { super(message); }
}

const SOURCE_DEFAULTS = [
  {
    key: "careerviet",
    name: "CareerViet",
    baseUrl: "https://careerviet.vn",
    listingUrl: "https://careerviet.vn/viec-lam/tat-ca-viec-lam-vi.html",
    adapter: "careerviet",
    enabled: true,
    policyStatus: "allowed",
    policyNote: "Chỉ đọc trang tuyển dụng công khai; tôn trọng robots.txt và giới hạn tốc độ.",
  },
  {
    key: "vietnamworks",
    name: "VietnamWorks",
    baseUrl: "https://www.vietnamworks.com",
    listingUrl: "https://www.vietnamworks.com/viec-lam",
    enabled: false,
    policyStatus: "restricted",
    policyNote: "Tạm khóa crawl tự động cho đến khi có API hoặc chấp thuận chính thức từ nguồn.",
  },
];
const isBuiltIn = (key: string) => SOURCE_DEFAULTS.some((s) => s.key === key);

const activeRunIds = new Set<number>();

export async function ensureCrawlerSources() {
  await db.insert(jobCrawlerSourcesTable).values(SOURCE_DEFAULTS).onConflictDoNothing();
}

export async function crawlerSettings(): Promise<JobCrawlerSettings> {
  await db.insert(jobCrawlerSettingsTable).values({ id: 1 }).onConflictDoNothing();
  return (await db.select().from(jobCrawlerSettingsTable))[0]!;
}

function chooseRate(jobCount: number, companyCount: number) {
  const size = jobCount + companyCount * 4;
  if (size < 10_000) return { delayMs: 1_200, tier: "nhanh" };
  if (size < 50_000) return { delayMs: 1_800, tier: "cân bằng" };
  return { delayMs: 2_500, tier: "thận trọng" };
}

// ── Review ───────────────────────────────────────────────────────────────────
/** Why auto-approval leaves a posting for a person. One definition for new postings, the screen's counters and the bulk button. */
const problems = sql<string[]>`array_remove(array[
  case when char_length(j.description) < s.auto_min_description then 'short_description' end,
  case when s.auto_require_company and (c.id is null or c.name like ${`${UNKNOWN_COMPANY}%`}) then 'company' end,
  case when s.auto_require_province and cc_province_id(j.province) is null then 'province' end,
  case when s.auto_require_industry and j.industry in ('', 'Khác') then 'industry' end,
  case when p.expires_at <= now() then 'expired' end,
  case when cardinality(s.auto_blocked_keywords) > 0 and exists (
    select 1 from (select ' ' || cc_search_text(j.title || ' ' || j.description || ' ' || j.requirements) || ' ' as body offset 0) t, unnest(s.auto_blocked_keywords) k
    where position(' ' || trim(cc_search_text(k)) || ' ' in t.body) > 0) then 'keyword' end
], null)`;
const pendingFrom = sql`from job_crawler_items i join jobs j on j.id = i.job_id and j.status = 'pending'
  left join companies c on c.id = j.company_id left join job_postings p on p.legacy_job_id = j.id cross join job_crawler_settings s`;

/** Publishes waiting collected postings: every one, only those that pass the auto-approval conditions, or only some ids. */
export async function approvePending({ onlyEligible, jobId }: { onlyEligible: boolean; jobId?: number }): Promise<number> {
  const result = await db.execute(sql`
    update jobs set status = 'active', updated_at = now()
    where status = 'pending' and id in (select j.id ${pendingFrom}
      where ${jobId === undefined ? sql`true` : sql`j.id = ${jobId}`} and ${onlyEligible ? sql`cardinality(${problems}) = 0` : sql`true`})`);
  return result.rowCount ?? 0;
}

export async function reviewPending(jobId: number, decision: "approve" | "reject"): Promise<boolean> {
  const updated = await db.update(jobsTable).set({ status: decision === "approve" ? "active" : "inactive", updatedAt: new Date() })
    .where(and(eq(jobsTable.id, jobId), eq(jobsTable.status, "pending"),
      inArray(jobsTable.id, db.select({ id: jobCrawlerItemsTable.jobId }).from(jobCrawlerItemsTable)))).returning({ id: jobsTable.id });
  return updated.length > 0;
}

export type AutoApproval = Pick<JobCrawlerSettings, "autoApprove" | "autoMinDescription" | "autoRequireCompany" | "autoRequireProvince" | "autoRequireIndustry" | "autoBlockedKeywords">;
export async function saveAutoApproval(values: AutoApproval, applyNow: boolean): Promise<number> {
  await crawlerSettings();
  await db.update(jobCrawlerSettingsTable).set(values);
  return values.autoApprove && applyNow ? approvePending({ onlyEligible: true }) : 0;
}

// ── Sites and schedule ───────────────────────────────────────────────────────
export type CrawlerConfig = Schedule & { scheduleEnabled: boolean; sources: { key: string; enabled: boolean; maxJobs: number }[] };

export async function saveConfig({ sources, scheduleEnabled, ...schedule }: CrawlerConfig, now = new Date()): Promise<void> {
  await ensureCrawlerSources();
  await crawlerSettings();
  await db.transaction(async (tx) => {
    for (const { key, enabled, maxJobs } of sources) {
      const [source] = await tx.update(jobCrawlerSourcesTable).set({ enabled, maxJobs }).where(and(eq(jobCrawlerSourcesTable.key, key), isNull(jobCrawlerSourcesTable.removedAt))).returning();
      if (!source) throw new CrawlerError(404, "Trang web này không còn trong danh sách. Hãy tải lại trang.");
      if (enabled && source.policyStatus !== "allowed") throw new CrawlerError(409, source.policyNote);
    }
    const [picked] = await tx.select({ n: count() }).from(jobCrawlerSourcesTable).where(eq(jobCrawlerSourcesTable.enabled, true));
    if (scheduleEnabled && !picked!.n) throw new CrawlerError(400, "Hãy chọn ít nhất một trang web trước khi bật chạy định kỳ.");
    await tx.update(jobCrawlerSettingsTable).set({ ...schedule, scheduleEnabled, nextRunAt: scheduleEnabled ? nextRunAt(schedule, now) : null });
  });
}

/** Adds a site after reading a few of its pages, so a site we cannot read is refused here and not at 2 a.m. */
export async function addSource(name: string, listingUrl: string): Promise<{ source: JobCrawlerSource; sampleTitle: string | null }> {
  await ensureCrawlerSources();
  let url: URL;
  try { url = new URL(listingUrl); } catch { throw new CrawlerError(400, "Địa chỉ trang web không hợp lệ."); }
  const key = url.host.replace(/^www\./, "").toLowerCase();
  for (const known of await db.select().from(jobCrawlerSourcesTable)) {
    const host = new URL(known.baseUrl).host.replace(/^www\./, "");
    if (key !== host && !key.endsWith(`.${host}`)) continue;
    // A removed site comes back as it was; a locked one stays locked, removed or not.
    if (known.removedAt && known.policyStatus === "allowed") {
      const [source] = await db.update(jobCrawlerSourcesTable).set({ removedAt: null, enabled: true }).where(eq(jobCrawlerSourcesTable.key, known.key)).returning();
      return { source: source!, sampleTitle: null };
    }
    throw new CrawlerError(409, known.policyStatus === "allowed" ? `${known.name} đã có trong danh sách.` : `${known.name}: ${known.policyNote}`);
  }
  const site = { key, name, baseUrl: url.origin, listingUrl: url.href, adapter: "jsonld" };
  const web = new PoliteFetcher();
  let sampleTitle = "";
  let denied = "";
  try {
    for await (const links of jobLinks(web, site)) {
      for (const link of links.slice(0, 6)) {
        try { sampleTitle = parseJobPage((await web.get(link.url)).body, site, link).title; break; }
        catch (error) { if (error instanceof RobotsDenied) denied = error.message; }
      }
      break;
    }
  } catch (error) {
    throw new CrawlerError(422, `Không đọc được trang này. ${error instanceof Error ? error.message : ""}`.trim());
  }
  if (!sampleTitle) throw new CrawlerError(422, denied || "Không tìm thấy tin tuyển dụng đọc được (dữ liệu chuẩn JobPosting) ở địa chỉ này. Hãy thử địa chỉ trang danh sách việc làm hoặc sitemap việc làm của trang.");
  const [source] = await db.insert(jobCrawlerSourcesTable).values({
    ...site, enabled: true, maxJobs: 500, policyStatus: "allowed",
    policyNote: "Trang do quản trị viên thêm. Hệ thống tuân theo robots.txt; hãy chắc chắn bạn được phép dùng lại tin của trang này.",
  }).onConflictDoNothing().returning();
  if (!source) throw new CrawlerError(409, `${name} đã có trong danh sách.`);
  return { source, sampleTitle };
}

export async function removeSource(key: string): Promise<void> {
  await stopCrawler(key);
  const removed = isBuiltIn(key)
    ? await db.update(jobCrawlerSourcesTable).set({ removedAt: new Date(), enabled: false })
      .where(and(eq(jobCrawlerSourcesTable.key, key), isNull(jobCrawlerSourcesTable.removedAt))).returning({ id: jobCrawlerSourcesTable.id })
    : await db.delete(jobCrawlerSourcesTable).where(eq(jobCrawlerSourcesTable.key, key)).returning({ id: jobCrawlerSourcesTable.id });
  if (!removed.length) throw new CrawlerError(404, "Không tìm thấy trang web này.");
  const [picked] = await db.select({ n: count() }).from(jobCrawlerSourcesTable).where(eq(jobCrawlerSourcesTable.enabled, true));
  if (!picked!.n) await db.update(jobCrawlerSettingsTable).set({ scheduleEnabled: false, nextRunAt: null });
}

// ── Import ───────────────────────────────────────────────────────────────────
type Catalogue = { industries: string[]; provinces: string[]; skills: Map<string, number> };

/** Accents are kept when the source writes them: without them "tư vấn" would match "vận tải" and "văn phòng". */
const hasAccents = (value: string) => /[\u0300-\u036fđ]/i.test(value.normalize("NFD"));
function normalizedWords(value: string, keepAccents: boolean) {
  const text = value.toLowerCase().normalize("NFD").replace(/đ/g, keepAccents ? "đ" : "d");
  return (keepAccents ? text : text.replace(/[\u0300-\u036f]/g, "")).normalize("NFC").split(/[^\p{L}\p{N}]+/u).filter((word) => word.length > 2);
}

async function loadCatalogue(): Promise<Catalogue> {
  const [industries, provinces, skills] = await Promise.all([
    db.select({ label: jobIndustriesTable.label }).from(jobIndustriesTable).where(eq(jobIndustriesTable.active, true)).orderBy(asc(jobIndustriesTable.sortOrder), asc(jobIndustriesTable.id)),
    db.select({ name: provincesTable.name }).from(provincesTable),
    db.select({ id: skillsTable.id, name: skillsTable.name }).from(skillsTable),
  ]);
  return { industries: industries.map((i) => i.label), provinces: provinces.map((p) => p.name), skills: new Map(skills.map((s) => [s.name.toLowerCase(), s.id])) };
}

function resolveIndustry(sourceIndustry: string, { industries }: Catalogue): string {
  const accents = hasAccents(sourceIndustry);
  const sourceWords = new Set(normalizedWords(sourceIndustry, accents));
  let best = "Khác", bestScore = 0;
  for (const label of industries) {
    const score = normalizedWords(label, accents).filter((word) => sourceWords.has(word)).length;
    if (score > bestScore) { best = label; bestScore = score; }
  }
  return best;
}

type Tx = Parameters<Parameters<typeof db.transaction>[0]>[0];
const COMPANY_NOTE = "Hồ sơ được tạo khi nhập tin tuyển dụng từ ";
const NO_SIZE = "Chưa cập nhật";

/** Postings without an employer name share one stand-in company, which must not take on any one employer's logo or story. */
const isEmployer = (job: StructuredJob) => and(sql`lower(${companiesTable.name}) = lower(${job.companyName})`, sql`${companiesTable.name} not like ${`${UNKNOWN_COMPANY}%`}`);

/** Fills what is still empty on the posting and its company. Whatever an admin or the employer entered stays. */
async function applyDetails(tx: Tx, jobId: number, job: StructuredJob, catalogue: Catalogue): Promise<void> {
  const [before] = await tx.select().from(jobsTable).where(eq(jobsTable.id, jobId)).for("update");
  const [posting] = await tx.select().from(jobPostingsTable).where(eq(jobPostingsTable.legacyJobId, jobId));
  if (!before || !posting) return;
  const { details, company } = job;
  await tx.update(jobPostingsTable).set({
    expiresAt: posting.expiresAt ?? details.expiresAt,
    level: posting.level ?? details.level,
    // These two always hold a value, so only the default gives way.
    employmentType: posting.employmentType === "full_time" ? details.employmentType ?? "full_time" : posting.employmentType,
    workMode: posting.workMode === "onsite" && details.remote ? "remote" : posting.workMode,
    headcount: posting.headcount ?? details.headcount,
    minYearsExperience: posting.minYearsExperience ?? details.minYearsExperience,
    benefits: posting.benefits || details.benefits || null,
    benefitCodes: posting.benefitCodes.length ? posting.benefitCodes : details.benefitCodes,
  }).where(eq(jobPostingsTable.id, posting.id));
  // Setting the closing date makes a trigger rewrite the jobs row from the posting, which would end "pending".
  // Writing the row back restores it, and carries the salary to the posting.
  const noSalary = before.salaryMin === null && before.salaryMax === null;
  await tx.update(jobsTable).set({
    status: before.status, location: before.location, province: before.province, industry: before.industry,
    salaryMin: noSalary ? details.salaryMin : before.salaryMin, salaryMax: noSalary ? details.salaryMax : before.salaryMax,
    description: before.description.length < 200 && job.description.length > before.description.length ? job.description : before.description,
    requirements: before.requirements === NO_REQUIREMENTS ? job.requirements : before.requirements,
  }).where(eq(jobsTable.id, jobId));

  const skillIds = [...new Set(details.skills.map((name) => catalogue.skills.get(name.toLowerCase())).filter((id) => id !== undefined))];
  if (skillIds.length) await tx.insert(jobPostingSkillsTable).values(skillIds.map((skillId) => ({ jobPostingId: posting.id, skillId }))).onConflictDoNothing();
  if (before.companyId) {
    await tx.update(companiesTable).set({
      description: sql`case when ${company.description} <> '' and (coalesce(${companiesTable.description}, '') = '' or ${companiesTable.description} like ${`${COMPANY_NOTE}%`}) then ${company.description} else ${companiesTable.description} end`,
      address: sql`coalesce(nullif(${companiesTable.address}, ''), nullif(${company.address}, ''))`,
      size: sql`case when ${company.size} <> '' and coalesce(${companiesTable.size}, '') in ('', ${NO_SIZE}) then ${company.size} else ${companiesTable.size} end`,
    }).where(and(eq(companiesTable.id, before.companyId), isEmployer(job)));
  }
}

/** The source says the posting has closed, so it stops showing here too. */
async function expirePosting(jobId: number, expiresAt: Date): Promise<void> {
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(jobsTable).where(eq(jobsTable.id, jobId)).for("update");
    await tx.update(jobPostingsTable).set({ expiresAt }).where(and(eq(jobPostingsTable.legacyJobId, jobId), isNull(jobPostingsTable.expiresAt)));
    const { id: _, ...row } = before!;
    await tx.update(jobsTable).set(row).where(eq(jobsTable.id, jobId)); // undoes the trigger described above
  });
}

/** Copies the logo when the company has none. A logo that cannot be read never costs the posting. */
async function saveLogo(web: PoliteFetcher, jobId: number, job: StructuredJob, tried: Set<string>): Promise<boolean> {
  const { logoUrl } = job.company;
  if (!logoUrl) return false;
  const noLogo = sql`coalesce(${companiesTable.logo}, '') = ''`;
  const [company] = await db.select({ id: companiesTable.id }).from(companiesTable)
    .innerJoin(jobsTable, eq(jobsTable.companyId, companiesTable.id)).where(and(eq(jobsTable.id, jobId), noLogo, isEmployer(job)));
  const attempt = `${company?.id} ${logoUrl}`;
  if (!company || tried.has(attempt)) return false;
  tried.add(attempt);
  const image = await web.image(logoUrl).catch(() => null);
  if (!image) return false;
  const version = createHash("sha256").update(image.data).digest("hex").slice(0, 12);
  return db.transaction(async (tx) => {
    const row = { ...image, sourceUrl: logoUrl, fetchedAt: new Date() };
    await tx.insert(companyLogosTable).values({ companyId: company.id, ...row }).onConflictDoUpdate({ target: companyLogosTable.companyId, set: row });
    const set = await tx.update(companiesTable).set({ logo: `/api/companies/${company.id}/logo?v=${version}` }).where(and(eq(companiesTable.id, company.id), noLogo)).returning({ id: companiesTable.id });
    return set.length > 0;
  });
}

/** Saves the posting as waiting. The caller then applies auto-approval, so both paths use the same check. */
async function saveJob(site: SourceSite, job: StructuredJob, catalogue: Catalogue): Promise<number> {
  const industry = resolveIndustry(job.industry, catalogue);
  const province = provinceOf(job.location, catalogue.provinces) ?? job.location;
  return db.transaction(async (tx) => {
    let [company] = await tx.select({ id: companiesTable.id }).from(companiesTable)
      .where(sql`lower(${companiesTable.name}) = lower(${job.companyName})`).orderBy(asc(companiesTable.id)).limit(1);
    if (!company) {
      [company] = await tx.insert(companiesTable).values({
        // The first posting's field is not the employer's (a bank hires salespeople), so a telling name wins.
        name: job.companyName, industry: sql`coalesce(cc_industry_from_name(${job.companyName}), ${industry})`, province, website: job.companyUrl ?? null,
        description: `${COMPANY_NOTE}${site.name}.`, size: NO_SIZE, status: "active",
      }).returning({ id: companiesTable.id });
    }
    const [created] = await tx.insert(jobsTable).values({
      title: job.title, companyId: company!.id, location: job.location, province, industry, jobType: job.jobType,
      description: job.description, requirements: job.requirements, status: "pending",
    }).returning({ id: jobsTable.id });
    await tx.insert(jobCrawlerItemsTable).values({
      sourceKey: site.key, externalId: job.externalId, sourceUrl: job.sourceUrl, jobId: created!.id, detailsAt: new Date(),
      contentHash: createHash("sha256").update(JSON.stringify(job)).digest("hex"),
    });
    // The posting is created by a database trigger that runs before the item above exists.
    await tx.update(jobPostingsTable).set({ source: "crawler", sourceUrl: job.sourceUrl }).where(eq(jobPostingsTable.legacyJobId, created!.id));
    await applyDetails(tx, created!.id, job, catalogue);
    return created!.id;
  });
}

const MAX_FAILURES_IN_A_ROW = 10;
const MAX_NON_JOBS_IN_A_ROW = 40;

/** Postings taken before full details were read, least recently tried first so one bad page cannot block the rest. */
const incompleteItems = (site: SourceSite, limit: number) => db
  .select({ id: jobCrawlerItemsTable.id, jobId: jobCrawlerItemsTable.jobId, url: jobCrawlerItemsTable.sourceUrl, title: jobsTable.title })
  .from(jobCrawlerItemsTable).innerJoin(jobsTable, eq(jobsTable.id, jobCrawlerItemsTable.jobId))
  .where(and(eq(jobCrawlerItemsTable.sourceKey, site.key), isNull(jobCrawlerItemsTable.detailsAt), inArray(jobsTable.status, ["pending", "active"])))
  .orderBy(asc(jobCrawlerItemsTable.updatedAt), asc(jobCrawlerItemsTable.id)).limit(limit);

async function executeCrawler(site: SourceSite, runId: number, target: number, baseDelayMs: number) {
  const tally = { scanned: 0, imported: 0, approved: 0, duplicates: 0, skipped: 0, failed: 0, enriched: 0, logos: 0 };
  const save = (extra: Partial<typeof jobCrawlerRunsTable.$inferInsert> = {}) =>
    db.update(jobCrawlerRunsTable).set({ ...tally, ...extra }).where(eq(jobCrawlerRunsTable.id, runId)).returning({ stop: jobCrawlerRunsTable.stopRequested });
  const finish = (status: string, error?: string) => save({ status, error, finishedAt: new Date() });
  try {
    const web = new PoliteFetcher();
    const catalogue = await loadCatalogue();
    const delayMs = Math.max(baseDelayMs, Math.min(30_000, (await web.robotsFor(site.baseUrl)).delayMs));
    const pause = () => new Promise((resolve) => setTimeout(resolve, delayMs));
    const triedLogos = new Set<string>();
    let failures = 0, nonJobs = 0;
    pages: for await (const links of jobLinks(web, site)) {
      if ((await save())[0]?.stop) { await finish("stopped"); return; }
      const ids = links.map((l) => externalIdOf(site, l.url));
      // Asked in slices: one sitemap file can list 50,000 addresses.
      const known = new Set<string>();
      for (let i = 0; i < ids.length; i += 1000) {
        for (const row of await db.select({ id: jobCrawlerItemsTable.externalId }).from(jobCrawlerItemsTable)
          .where(and(eq(jobCrawlerItemsTable.sourceKey, site.key), inArray(jobCrawlerItemsTable.externalId, ids.slice(i, i + 1000))))) known.add(row.id);
      }
      for (const [i, link] of links.entries()) {
        if (tally.imported >= target) break pages;
        tally.scanned += 1;
        // Postings already taken cost no request, so a daily run only reads what is new.
        if (known.has(ids[i]!)) { tally.duplicates += 1; continue; }
        await pause();
        try {
          const job = parseJobPage((await web.get(link.url)).body, site, link);
          const jobId = await saveJob(site, job, catalogue);
          tally.imported += 1;
          if (await saveLogo(web, jobId, job, triedLogos)) tally.logos += 1;
          if ((await crawlerSettings()).autoApprove) tally.approved += await approvePending({ onlyEligible: true, jobId });
          failures = nonJobs = 0;
        } catch (error) {
          if (error instanceof NotAJob) { tally.skipped += 1; nonJobs += 1; failures = 0; }
          else { tally.failed += 1; failures += 1; }
          if (failures >= MAX_FAILURES_IN_A_ROW) throw new Error(`Dừng vì ${failures} trang liên tiếp bị lỗi. Lỗi cuối: ${error instanceof Error ? error.message : "không rõ"}`);
          if (nonJobs >= MAX_NON_JOBS_IN_A_ROW) throw new Error(`Dừng vì ${nonJobs} trang liên tiếp không có tin còn hạn đọc được.`);
        }
        if ((await save())[0]?.stop) { await finish("stopped"); return; }
      }
      await pause();
    }
    // Older postings are completed last and within the same limit, so a run never reads more than twice what the admin asked for.
    failures = 0;
    for (const item of await incompleteItems(site, target)) {
      await pause();
      const done = (tx: Tx | typeof db) => tx.update(jobCrawlerItemsTable).set({ detailsAt: new Date() }).where(eq(jobCrawlerItemsTable.id, item.id));
      try {
        const job = parseJobPage((await web.get(item.url)).body, site, item);
        await db.transaction(async (tx) => { await applyDetails(tx, item.jobId, job, catalogue); await done(tx); });
        tally.enriched += 1;
        failures = 0;
        if (await saveLogo(web, item.jobId, job, triedLogos)) tally.logos += 1;
      } catch (error) {
        // Closed, removed or forbidden at the source: there is nothing more to read, now or later.
        const gone = error instanceof NotAJob || error instanceof RobotsDenied || (error instanceof HttpError && [404, 410].includes(error.status));
        if (error instanceof ExpiredJob) await expirePosting(item.jobId, error.expiresAt);
        if (gone) { await done(db); tally.skipped += 1; failures = 0; }
        else {
          await db.update(jobCrawlerItemsTable).set({ updatedAt: new Date() }).where(eq(jobCrawlerItemsTable.id, item.id));
          tally.failed += 1; failures += 1;
        }
        if (failures >= MAX_FAILURES_IN_A_ROW) throw new Error(`Dừng vì ${failures} trang liên tiếp bị lỗi. Lỗi cuối: ${error instanceof Error ? error.message : "không rõ"}`);
      }
      if ((await save())[0]?.stop) { await finish("stopped"); return; }
    }
    await finish("completed");
    await db.update(jobCrawlerSourcesTable).set({ lastRunAt: new Date() }).where(eq(jobCrawlerSourcesTable.key, site.key));
  } catch (error) {
    await finish("failed", error instanceof Error ? error.message : "Lỗi không xác định");
  } finally {
    activeRunIds.delete(runId);
  }
}

/** A run lives in this process; one still marked running that we do not know was cut off by a restart. */
async function closeOrphanedRuns() {
  await db.update(jobCrawlerRunsTable).set({ status: "stopped", error: "Lượt chạy dừng do dịch vụ được khởi động lại.", finishedAt: new Date() })
    .where(and(eq(jobCrawlerRunsTable.status, "running"), activeRunIds.size ? notInArray(jobCrawlerRunsTable.id, [...activeRunIds]) : undefined));
}

export async function startCrawler(sourceKey: string, trigger: "manual" | "schedule" = "manual") {
  await ensureCrawlerSources();
  await closeOrphanedRuns();
  const [source] = await db.select().from(jobCrawlerSourcesTable).where(and(eq(jobCrawlerSourcesTable.key, sourceKey), isNull(jobCrawlerSourcesTable.removedAt))).limit(1);
  if (!source) throw new CrawlerError(404, "Không tìm thấy trang web này.");
  if (source.policyStatus !== "allowed") throw new CrawlerError(409, source.policyNote || "Trang này chưa cho phép thu thập tự động.");
  if (source.maxJobs < 1) throw new CrawlerError(400, "Số tin tối đa mỗi lượt phải lớn hơn 0.");
  const [[jobs], [companies]] = await Promise.all([
    db.select({ value: count() }).from(jobsTable),
    db.select({ value: count() }).from(companiesTable),
  ]);
  const { delayMs } = chooseRate(jobs!.value, companies!.value);
  const [run] = await db.insert(jobCrawlerRunsTable).values({
    sourceKey, trigger, datasetJobs: jobs!.value, datasetCompanies: companies!.value, batchLimit: source.maxJobs, delayMs,
  }).onConflictDoNothing().returning({ id: jobCrawlerRunsTable.id });
  if (!run) throw new CrawlerError(409, `${source.name} đang có một lượt chạy.`);
  activeRunIds.add(run.id);
  void executeCrawler(source, run.id, source.maxJobs, process.env["JOB_CRAWLER_DELAY_MS"] ? Number(process.env["JOB_CRAWLER_DELAY_MS"]) : delayMs);
  return { runId: run.id, name: source.name, target: source.maxJobs };
}

/** Starts every picked site. A site that is already running or was locked meanwhile does not hold back the others. */
export async function startSelected(trigger: "manual" | "schedule") {
  const picked = await db.select({ key: jobCrawlerSourcesTable.key }).from(jobCrawlerSourcesTable)
    .where(eq(jobCrawlerSourcesTable.enabled, true)).orderBy(jobCrawlerSourcesTable.id);
  if (!picked.length) throw new CrawlerError(400, "Chưa chọn trang web nào.");
  const started: string[] = [], problems: string[] = [];
  for (const { key } of picked) {
    try { started.push((await startCrawler(key, trigger)).name); }
    catch (error) { if (!(error instanceof CrawlerError)) throw error; problems.push(error.message); }
  }
  return { started, problems };
}

export async function stopCrawler(sourceKey: string): Promise<void> {
  await db.update(jobCrawlerRunsTable).set({ stopRequested: true })
    .where(and(eq(jobCrawlerRunsTable.sourceKey, sourceKey), eq(jobCrawlerRunsTable.status, "running")));
}

/** Runs the schedule when it is due. The conditional update lets only one server take each due moment. */
export async function runDueSchedule(now = new Date()): Promise<{ started: string[]; problems: string[] } | null> {
  const settings = await crawlerSettings();
  if (!settings.scheduleEnabled || !settings.nextRunAt || settings.nextRunAt > now) return null;
  const claimed = await db.update(jobCrawlerSettingsTable)
    .set({ nextRunAt: nextRunAt({ ...settings, frequency: settings.frequency as Frequency }, now), lastScheduledAt: now })
    .where(and(eq(jobCrawlerSettingsTable.scheduleEnabled, true), lte(jobCrawlerSettingsTable.nextRunAt, now))).returning({ id: jobCrawlerSettingsTable.id });
  return claimed.length ? startSelected("schedule") : null;
}

/** Disable with JOB_CRAWLER_WORKER=off on instances that should only serve HTTP. */
export function startCrawlerScheduler(log: { info: (o: unknown, m: string) => void; error: (o: unknown, m: string) => void }): void {
  if (process.env["JOB_CRAWLER_WORKER"] === "off") return;
  const tick = () => runDueSchedule()
    .then((result) => { if (result) log.info(result, "Scheduled job crawl started"); })
    .catch((err) => log.error({ err }, "Scheduled job crawl failed"));
  void tick();
  setInterval(tick, 60_000).unref();
}

/** Checking the text of a long queue takes seconds and the screen polls, so the count is kept until the queue or the conditions change. */
let eligibleCount: { stamp: string; value: number } | null = null;
async function pendingCounts(settings: JobCrawlerSettings): Promise<{ total: number; eligible: number }> {
  const { rows: [queue] } = await db.execute<{ total: number; latest: number }>(sql`select count(*)::int as total, coalesce(max(i.id), 0) as latest ${pendingFrom}`);
  const stamp = JSON.stringify([queue!.total, queue!.latest, settings.updatedAt]);
  if (eligibleCount?.stamp !== stamp) {
    const { rows } = await db.execute<{ value: number }>(sql`select count(*)::int as value ${pendingFrom} where cardinality(${problems}) = 0`);
    eligibleCount = { stamp, value: rows[0]!.value };
  }
  return { total: queue!.total, eligible: eligibleCount.value };
}

export async function getCrawlerDashboard() {
  await ensureCrawlerSources();
  await closeOrphanedRuns();
  const settings = await crawlerSettings();
  const [sources, runs, [jobs], [companies], totals, items] = await Promise.all([
    db.select().from(jobCrawlerSourcesTable).where(isNull(jobCrawlerSourcesTable.removedAt)).orderBy(jobCrawlerSourcesTable.id),
    db.select().from(jobCrawlerRunsTable).orderBy(desc(jobCrawlerRunsTable.startedAt)).limit(20),
    db.select({ value: count() }).from(jobsTable),
    db.select({ value: count() }).from(companiesTable),
    pendingCounts(settings),
    db.execute(sql`select j.id as "jobId", j.title, c.name as "companyName", c.logo as "companyLogo",
        j.location, j.salary_min as "salaryMin", j.salary_max as "salaryMax", p.expires_at as "expiresAt", i.source_key as "sourceKey", i.source_url as "sourceUrl",
        i.imported_at as "importedAt", ${problems} as problems ${pendingFrom} order by i.imported_at desc, i.id desc limit 50`),
  ]);
  return {
    sources: sources, runs, settings,
    pending: { ...totals, items: items.rows },
    dataset: { jobs: jobs!.value, companies: companies!.value },
    adaptiveRate: chooseRate(jobs!.value, companies!.value),
  };
}
