import { createHash } from "node:crypto";
import { and, count, desc, eq, ilike } from "drizzle-orm";
import {
  companiesTable,
  db,
  jobCrawlerItemsTable,
  jobCrawlerRunsTable,
  jobCrawlerSourcesTable,
  jobIndustriesTable,
  jobsTable,
} from "@workspace/db";

const SOURCE_DEFAULTS = [
  {
    key: "careerviet",
    name: "CareerViet",
    baseUrl: "https://careerviet.vn",
    listingUrl: "https://careerviet.vn/viec-lam/tat-ca-viec-lam-vi.html",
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

const activeRunIds = new Set<number>();

type StructuredJob = {
  externalId: string;
  sourceUrl: string;
  title: string;
  companyName: string;
  companyUrl?: string;
  location: string;
  description: string;
  requirements: string;
  jobType: string;
  industry: string;
};

export async function ensureCrawlerSources() {
  for (const source of SOURCE_DEFAULTS) {
    await db.insert(jobCrawlerSourcesTable).values(source).onConflictDoNothing();
  }
}

function htmlText(value: string) {
  return value
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function chooseRate(jobCount: number, companyCount: number) {
  const size = jobCount + companyCount * 4;
  if (size < 10_000) return { batchLimit: 12, delayMs: 1_200, tier: "nhanh" };
  if (size < 50_000) return { batchLimit: 8, delayMs: 1_800, tier: "cân bằng" };
  return { batchLimit: 5, delayMs: 2_500, tier: "thận trọng" };
}

function findJobUrls(html: string, limit: number) {
  const urls = new Map<string, string>();
  const regex = /href=["'](https:\/\/careerviet\.vn)?(\/vi\/tim-viec-lam\/[^"'?#]+\.35C[A-Z0-9]+\.html)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) && urls.size < limit) {
    const url = `https://careerviet.vn${match[2]}`;
    const title = htmlText(match[3]).replace(/\(Mới\)$/i, "").trim();
    if (title.length > 2) urls.set(url, title);
  }
  return [...urls.entries()].map(([url, title]) => ({ url, title }));
}

type CareerVietListingResponse = {
  data?: Array<{ job_id?: string; job_title?: string; job_link?: string }>;
  metadata?: { page?: number; pageCount?: number; hasNextPage?: boolean };
};

async function fetchCareerVietPage(page: number, limit = 50) {
  const response = await fetch(`https://internal-api.careerviet.vn/api/v1/js/jsk/jobs/public?limit=${limit}&page=${page}`, {
    headers: {
      "User-Agent": "CareerConnectJobImporter/1.0 (+https://careerconnect.vn; respectful public listing importer)",
      "Accept-Language": "vi-VN,vi;q=0.9",
    },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`Nguồn danh sách trả về HTTP ${response.status}`);
  const payload = await response.json() as CareerVietListingResponse;
  const links = (payload.data ?? []).flatMap(item => {
    if (!item.job_link || !item.job_title) return [];
    return [{ url: item.job_link, title: item.job_title }];
  });
  return { links, hasNextPage: Boolean(payload.metadata?.hasNextPage) };
}

function parseJsonLd(html: string, sourceUrl: string, fallbackTitle: string): StructuredJob {
  const scripts = [...html.matchAll(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)];
  let posting: any;
  for (const script of scripts) {
    try {
      const value = JSON.parse(script[1]);
      const candidates = Array.isArray(value) ? value : value?.["@graph"] ?? [value];
      posting = candidates.find((item: any) => item?.["@type"] === "JobPosting");
      if (posting) break;
    } catch {
      // Ignore malformed third-party structured data and use the page fallback.
    }
  }
  const externalId = sourceUrl.match(/\.([A-Z0-9]+)\.html/i)?.[1] ?? createHash("sha1").update(sourceUrl).digest("hex");
  const address = posting?.jobLocation?.address ?? posting?.jobLocation?.[0]?.address;
  const location = [address?.addressLocality, address?.addressRegion].filter(Boolean).join(", ") || "Việt Nam";
  const companyName = posting?.hiringOrganization?.name || htmlText(html.match(/<a[^>]+\/vi\/nha-tuyen-dung\/[^>]+>([\s\S]*?)<\/a>/i)?.[1] ?? "") || "Doanh nghiệp từ CareerViet";
  const companyUrl = posting?.hiringOrganization?.sameAs;
  const description = htmlText(posting?.description || html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)/i)?.[1] || fallbackTitle);
  const requirements = htmlText(posting?.qualifications || posting?.skills || "Xem yêu cầu chi tiết tại nguồn tuyển dụng.");
  return {
    externalId,
    sourceUrl,
    title: htmlText(posting?.title || fallbackTitle),
    companyName,
    companyUrl,
    location,
    description,
    requirements,
    jobType: String(posting?.employmentType || "full-time").toLowerCase(),
    industry: htmlText(posting?.industry || "Khác"),
  };
}

async function fetchHtml(url: string) {
  const response = await fetch(url, {
    headers: {
      "User-Agent": "CareerConnectJobImporter/1.0 (+https://careerconnect.vn; respectful public listing importer)",
      "Accept-Language": "vi-VN,vi;q=0.9",
    },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`Nguồn trả về HTTP ${response.status}`);
  return response.text();
}

function normalizedWords(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d").split(/[^a-z0-9]+/).filter(word => word.length > 2);
}

async function resolveIndustry(sourceIndustry: string) {
  const categories = await db.select({ label: jobIndustriesTable.label }).from(jobIndustriesTable)
    .where(eq(jobIndustriesTable.active, true));
  const sourceWords = new Set(normalizedWords(sourceIndustry));
  let best = "Khác";
  let bestScore = 0;
  for (const category of categories) {
    const words = normalizedWords(category.label);
    const score = words.filter(word => sourceWords.has(word)).length;
    if (score > bestScore) {
      best = category.label;
      bestScore = score;
    }
  }
  return bestScore > 0 ? best : "Khác";
}

async function upsertJob(job: StructuredJob, approvalMode: string) {
  const [known] = await db.select().from(jobCrawlerItemsTable)
    .where(and(eq(jobCrawlerItemsTable.sourceKey, "careerviet"), eq(jobCrawlerItemsTable.externalId, job.externalId))).limit(1);
  if (known) return "duplicate" as const;
  const industry = await resolveIndustry(job.industry);

  let [company] = await db.select().from(companiesTable).where(ilike(companiesTable.name, job.companyName)).limit(1);
  if (!company) {
    [company] = await db.insert(companiesTable).values({
      name: job.companyName,
      industry,
      province: job.location,
      website: job.companyUrl ?? null,
      description: `Hồ sơ được tạo khi nhập tin tuyển dụng từ CareerViet.`,
      size: "Chưa cập nhật",
      status: "active",
    }).returning();
  }
  const [created] = await db.insert(jobsTable).values({
    title: job.title,
    companyId: company.id,
    location: job.location,
    province: job.location,
    industry,
    jobType: job.jobType,
    description: job.description,
    requirements: job.requirements,
    status: approvalMode === "automatic" ? "active" : "pending",
  }).returning();
  const contentHash = createHash("sha256").update(JSON.stringify(job)).digest("hex");
  await db.insert(jobCrawlerItemsTable).values({
    sourceKey: "careerviet",
    externalId: job.externalId,
    sourceUrl: job.sourceUrl,
    contentHash,
    jobId: created.id,
  });
  return "imported" as const;
}

export async function getCrawlerDashboard() {
  await ensureCrawlerSources();
  const orphanedRuns = await db.select({ id: jobCrawlerRunsTable.id }).from(jobCrawlerRunsTable)
    .where(eq(jobCrawlerRunsTable.status, "running"));
  for (const run of orphanedRuns) {
    if (!activeRunIds.has(run.id)) {
      await db.update(jobCrawlerRunsTable).set({
        status: "stopped",
        error: "Lượt crawl dừng do dịch vụ được khởi động lại.",
        finishedAt: new Date(),
      }).where(eq(jobCrawlerRunsTable.id, run.id));
    }
  }
  const [sources, runs, [jobs], [companies], pendingItems] = await Promise.all([
    db.select().from(jobCrawlerSourcesTable).orderBy(jobCrawlerSourcesTable.id),
    db.select().from(jobCrawlerRunsTable).orderBy(desc(jobCrawlerRunsTable.startedAt)).limit(20),
    db.select({ value: count() }).from(jobsTable),
    db.select({ value: count() }).from(companiesTable),
    db.select({
      id: jobCrawlerItemsTable.id,
      jobId: jobsTable.id,
      title: jobsTable.title,
      companyName: companiesTable.name,
      sourceKey: jobCrawlerItemsTable.sourceKey,
      sourceUrl: jobCrawlerItemsTable.sourceUrl,
      status: jobsTable.status,
      importedAt: jobCrawlerItemsTable.importedAt,
    }).from(jobCrawlerItemsTable)
      .innerJoin(jobsTable, eq(jobCrawlerItemsTable.jobId, jobsTable.id))
      .leftJoin(companiesTable, eq(jobsTable.companyId, companiesTable.id))
      .where(eq(jobsTable.status, "pending"))
      .orderBy(desc(jobCrawlerItemsTable.importedAt))
      .limit(50),
  ]);
  const rate = chooseRate(jobs.value, companies.value);
  return { sources, runs, pendingItems, dataset: { jobs: jobs.value, companies: companies.value }, adaptiveRate: rate };
}

async function executeCrawler(sourceKey: string, runId: number, target: number, delayMs: number) {
  let scanned = 0, imported = 0, duplicates = 0, failed = 0;
  try {
    let page = 1;
    while (imported < target) {
      const [currentSource] = await db.select().from(jobCrawlerSourcesTable)
        .where(eq(jobCrawlerSourcesTable.key, sourceKey)).limit(1);
      if (!currentSource?.enabled) {
        await db.update(jobCrawlerRunsTable).set({
          status: "stopped", scanned, imported, duplicates, failed, finishedAt: new Date(),
        }).where(eq(jobCrawlerRunsTable.id, runId));
        return;
      }

      const listing = await fetchCareerVietPage(page);
      if (!listing.links.length) break;
      for (const link of listing.links) {
        if (imported >= target) break;
        const [sourceState] = await db.select({ enabled: jobCrawlerSourcesTable.enabled })
          .from(jobCrawlerSourcesTable).where(eq(jobCrawlerSourcesTable.key, sourceKey)).limit(1);
        if (!sourceState?.enabled) {
          await db.update(jobCrawlerRunsTable).set({
            status: "stopped", scanned, imported, duplicates, failed, finishedAt: new Date(),
          }).where(eq(jobCrawlerRunsTable.id, runId));
          return;
        }
        scanned += 1;
        try {
          const detail = await fetchHtml(link.url);
          const result = await upsertJob(parseJsonLd(detail, link.url, link.title), currentSource.approvalMode);
          if (result === "imported") imported += 1;
          else duplicates += 1;
        } catch {
          failed += 1;
        }
        await db.update(jobCrawlerRunsTable).set({ scanned, imported, duplicates, failed })
          .where(eq(jobCrawlerRunsTable.id, runId));
        if (imported < target) await new Promise(resolve => setTimeout(resolve, delayMs));
      }
      if (!listing.hasNextPage) break;
      page += 1;
    }
    await db.update(jobCrawlerRunsTable).set({
      status: "completed", scanned, imported, duplicates, failed, finishedAt: new Date(),
    }).where(eq(jobCrawlerRunsTable.id, runId));
    await db.update(jobCrawlerSourcesTable).set({
      enabled: false, lastRunAt: new Date(), updatedAt: new Date(),
    }).where(eq(jobCrawlerSourcesTable.key, sourceKey));
  } catch (error) {
    await db.update(jobCrawlerRunsTable).set({
      status: "failed", scanned, imported, duplicates, failed,
      error: error instanceof Error ? error.message : "Lỗi không xác định",
      finishedAt: new Date(),
    }).where(eq(jobCrawlerRunsTable.id, runId));
    await db.update(jobCrawlerSourcesTable).set({ enabled: false, updatedAt: new Date() })
      .where(eq(jobCrawlerSourcesTable.key, sourceKey));
  } finally {
    activeRunIds.delete(runId);
  }
}

export async function startCrawler(sourceKey: string) {
  await ensureCrawlerSources();
  const [source] = await db.select().from(jobCrawlerSourcesTable).where(eq(jobCrawlerSourcesTable.key, sourceKey)).limit(1);
  if (!source) throw new Error("Nguồn crawl không tồn tại");
  if (source.policyStatus !== "allowed") throw new Error(source.policyNote || "Nguồn chưa cho phép crawl tự động");
  if (source.maxJobs < 1) throw new Error("Số tin cần crawl phải lớn hơn 0");
  const [running] = await db.select({ id: jobCrawlerRunsTable.id }).from(jobCrawlerRunsTable)
    .where(and(eq(jobCrawlerRunsTable.sourceKey, sourceKey), eq(jobCrawlerRunsTable.status, "running"))).limit(1);
  if (running) throw new Error("Nguồn này đang có một lượt crawl đang chạy");
  const [[jobs], [companies]] = await Promise.all([
    db.select({ value: count() }).from(jobsTable),
    db.select({ value: count() }).from(companiesTable),
  ]);
  const rate = chooseRate(jobs.value, companies.value);
  const [run] = await db.insert(jobCrawlerRunsTable).values({
    sourceKey,
    datasetJobs: jobs.value,
    datasetCompanies: companies.value,
    batchLimit: source.maxJobs,
    delayMs: rate.delayMs,
  }).returning();
  await db.update(jobCrawlerSourcesTable).set({ enabled: true, updatedAt: new Date() })
    .where(eq(jobCrawlerSourcesTable.id, source.id));
  activeRunIds.add(run.id);
  void executeCrawler(sourceKey, run.id, source.maxJobs, rate.delayMs);
  return { runId: run.id, target: source.maxJobs, rate };
}