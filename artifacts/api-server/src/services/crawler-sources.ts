import { createHash } from "node:crypto";
import * as cheerio from "cheerio";
import { PoliteFetcher } from "./crawler-fetch";

export type SourceSite = { key: string; name: string; baseUrl: string; listingUrl: string; adapter: string };
export type JobLink = { url: string; title: string };
export type StructuredJob = {
  externalId: string; sourceUrl: string; title: string; companyName: string; companyUrl?: string;
  location: string; description: string; requirements: string; jobType: string; industry: string;
};

/** The page is readable but holds no posting we can take: not a job page, or the job has closed. */
export class NotAJob extends Error {}

/** Stands in for a missing employer name. The auto-approval check recognises it by this prefix. */
export const UNKNOWN_COMPANY = "Doanh nghiệp từ ";

export function externalIdOf(site: SourceSite, url: string): string {
  const own = site.adapter === "careerviet" ? url.match(/\.([A-Z0-9]+)\.html/i)?.[1] : undefined;
  return own ?? createHash("sha1").update(url).digest("hex");
}

// ── Finding postings ─────────────────────────────────────────────────────────
const CAREERVIET_JOB = /\/tim-viec-lam\/[^/]+\.[A-Z0-9]+\.html$/i;

/** The public listing, page by page. CareerViet's own API would be simpler, but its robots.txt closes it to programs. */
async function* careerVietLinks(web: PoliteFetcher, site: SourceSite): AsyncGenerator<JobLink[]> {
  const given = new Set<string>();
  for (let page = 1; ; page++) {
    const { body, url } = await web.get(page === 1 ? site.listingUrl : site.listingUrl.replace(/-vi\.html$/, `-trang-${page}-vi.html`));
    const $ = cheerio.load(body);
    const links = new Map<string, string>();
    for (const el of $("a[href]").toArray()) {
      const found = cleanUrl($(el).attr("href")!, url, site.baseUrl);
      if (!found) continue;
      const address = new URL(found);
      address.search = ""; // tracking only; the posting's code is in the path
      if (!CAREERVIET_JOB.test(address.pathname) || given.has(address.href)) continue;
      links.set(address.href, links.get(address.href) || $(el).attr("title")?.trim() || $(el).text().trim());
    }
    if (!links.size) {
      if (page === 1) throw new Error("Không tìm thấy tin nào trên trang danh sách của CareerViet. Có thể trang đã đổi giao diện.");
      return; // past the last page, or the site repeats one it already gave
    }
    for (const address of links.keys()) given.add(address);
    yield [...links].map(([address, title]) => ({ url: address, title }));
  }
}

const JOB_PATH = /(viec|tuyen-?dung|jobs?|career|vacanc|recruit|position)/i;
const bareHost = (host: string) => host.replace(/^www\./, "");
const sameSite = (host: string, base: string) => bareHost(host) === bareHost(base) || host.endsWith(`.${bareHost(base)}`);

function cleanUrl(href: string, from: string, base: string): string | null {
  try {
    const url = new URL(href, from);
    if (!/^https?:$/.test(url.protocol) || !sameSite(url.hostname, new URL(base).hostname)) return null;
    url.hash = "";
    for (const name of [...url.searchParams.keys()]) if (/^(utm_|fbclid|gclid)/i.test(name)) url.searchParams.delete(name);
    return url.href;
  } catch { return null; }
}

/** Any site: follows a sitemap, or a listing page and its rel="next" pages. */
async function* siteLinks(web: PoliteFetcher, site: SourceSite): AsyncGenerator<JobLink[]> {
  const queue = [site.listingUrl];
  const visited = new Set<string>();
  const given = new Set<string>([site.listingUrl]);
  while (queue.length && visited.size < 200) {
    const address = queue.shift()!;
    if (visited.has(address)) continue;
    visited.add(address);
    const { body, url } = await web.get(address);
    const xml = /^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)*<(urlset|sitemapindex)\b/i.exec(body);
    const $ = cheerio.load(body, { xml: Boolean(xml) });
    let links: JobLink[];
    if (xml) {
      const found = $("loc").toArray().map((el) => cleanUrl($(el).text().trim(), url, site.baseUrl)).filter((u) => u !== null);
      const jobs = found.filter((u) => JOB_PATH.test(new URL(u).pathname));
      const useful = jobs.length ? jobs : found;
      if (xml[3]!.toLowerCase() === "sitemapindex") { queue.push(...useful.filter((u) => !u.endsWith(".gz"))); continue; }
      links = useful.map((u) => ({ url: u, title: "" }));
    } else {
      links = $("a[href]").toArray().flatMap((el) => {
        const u = cleanUrl($(el).attr("href")!, url, site.baseUrl);
        const path = u ? new URL(u).pathname : "";
        // A posting's address has a name or a number in its last part; category pages are mostly shorter.
        return u && JOB_PATH.test(path) && /(\d|-.*-)/.test(path.split("/").filter(Boolean).at(-1) ?? "") ? [{ url: u, title: $(el).text().trim() }] : [];
      });
      const next = $('a[rel~="next"], link[rel~="next"]').first().attr("href");
      const nextUrl = next ? cleanUrl(next, url, site.baseUrl) : null;
      if (nextUrl) queue.push(nextUrl);
    }
    const fresh = links.filter((l) => !given.has(l.url) && given.add(l.url));
    if (fresh.length) yield fresh;
  }
}

export const jobLinks = (web: PoliteFetcher, site: SourceSite) => (site.adapter === "careerviet" ? careerVietLinks(web, site) : siteLinks(web, site));

// ── Reading one posting ──────────────────────────────────────────────────────
/** HTML, or HTML escaped once more inside JSON-LD, to plain text that keeps its line breaks. */
export function plainText(value: unknown): string {
  if (Array.isArray(value)) return value.map(plainText).filter(Boolean).join("\n");
  if (typeof value !== "string" && typeof value !== "number") return "";
  let html = String(value);
  if (!/<[a-z]/i.test(html) && /&lt;\/?[a-z]/i.test(html)) html = cheerio.load(html, null, false).text();
  html = html.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "").replace(/<li\b[^>]*>/gi, "\n- ").replace(/<br\s*\/?>|<\/(p|div|ul|ol|h\d|tr)>/gi, "\n");
  return cheerio.load(html, null, false).text().normalize("NFC")
    .replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
const line = (value: unknown) => plainText(value).replace(/\s+/g, " ").trim();
const first = (value: any) => (Array.isArray(value) ? value[0] : value);

function findPosting(value: any): any {
  if (Array.isArray(value)) { for (const v of value) { const hit = findPosting(v); if (hit) return hit; } return undefined; }
  if (!value || typeof value !== "object") return undefined;
  if ([value["@type"]].flat().includes("JobPosting")) return value;
  return value["@graph"] ? findPosting(value["@graph"]) : undefined;
}

export function parseJobPage(html: string, site: SourceSite, link: JobLink, now = new Date()): StructuredJob {
  const $ = cheerio.load(html);
  let posting: any;
  for (const el of $('script[type="application/ld+json"]').toArray()) {
    // Sites often leave raw line breaks inside strings, which strict JSON forbids.
    try { posting = findPosting(JSON.parse($(el).text().replace(/[\u0000-\u001f]+/g, " "))); } catch { /* another block may be fine */ }
    if (posting) break;
  }
  if (!posting && site.adapter !== "careerviet") throw new NotAJob("Trang không có dữ liệu JobPosting.");
  const closes = posting?.validThrough ? new Date(posting.validThrough) : null;
  // A bare date means the whole of that day.
  if (closes && closes.getTime() + 86_400_000 < now.getTime()) throw new NotAJob("Tin đã hết hạn.");

  const place = first(posting?.jobLocation);
  const address = typeof place === "string" ? place : place?.address;
  const location = typeof address === "string" ? line(address)
    : [address?.streetAddress, address?.addressLocality, address?.addressRegion].map(line).filter((v, i, all) => v && all.indexOf(v) === i).join(", ");
  const employer = first(posting?.hiringOrganization);
  const pageCompany = site.adapter === "careerviet" ? $('a[href*="/vi/nha-tuyen-dung/"]').first().text() : "";
  const website = first(employer?.sameAs) ?? employer?.url;
  const title = line(posting?.title) || line(link.title);
  if (!title) throw new NotAJob("Tin không có tiêu đề.");
  return {
    externalId: externalIdOf(site, link.url),
    sourceUrl: link.url,
    title,
    companyName: line(typeof employer === "string" ? employer : employer?.name) || line(pageCompany) || `${UNKNOWN_COMPANY}${site.name}`,
    companyUrl: typeof website === "string" && /^https?:\/\//i.test(website) ? website : undefined,
    location: location || "Việt Nam",
    description: plainText(posting?.description) || line($('meta[name="description"]').attr("content")) || title,
    requirements: [posting?.qualifications, posting?.experienceRequirements, posting?.skills].map((v) => plainText(v?.description ?? v)).filter(Boolean).join("\n")
      || "Xem yêu cầu chi tiết tại nguồn tuyển dụng.",
    jobType: String(first(posting?.employmentType) || "full-time").toLowerCase().replace(/_/g, "-"),
    industry: line(first(posting?.industry)) || "Khác",
  };
}

// ── Province ─────────────────────────────────────────────────────────────────
/** Names other sites still use for provinces merged in 2025, and common spellings. */
const PROVINCE_ALIASES: Record<string, string[]> = {
  "TP.HCM": ["Hồ Chí Minh", "HCM", "Sài Gòn", "Vũng Tàu"], "Bắc Ninh": ["Bắc Giang"], "Thái Nguyên": ["Bắc Kạn"], "Phú Thọ": ["Vĩnh Phúc", "Hòa Bình"],
  "Tuyên Quang": ["Hà Giang"], "Lào Cai": ["Yên Bái"], "Hưng Yên": ["Thái Bình"], "Hải Phòng": ["Hải Dương"], "Ninh Bình": ["Nam Định", "Hà Nam"],
  "Quảng Trị": ["Quảng Bình"], "Đà Nẵng": ["Quảng Nam"], "Quảng Ngãi": ["Kon Tum"], "Khánh Hòa": ["Ninh Thuận", "Nha Trang"], "Gia Lai": ["Bình Định"],
  "Đắk Lắk": ["Phú Yên", "Đắc Lắc", "Daklak"], "Lâm Đồng": ["Bình Thuận", "Đắk Nông"], "Đồng Nai": ["Bình Phước", "Biên Hòa"], "Tây Ninh": ["Long An"],
  "Cần Thơ": ["Sóc Trăng", "Hậu Giang"], "Vĩnh Long": ["Bến Tre", "Trà Vinh"], "Đồng Tháp": ["Tiền Giang"], "An Giang": ["Kiên Giang"], "Cà Mau": ["Bạc Liêu"],
};
const words = (s: string) => ` ${s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;

/** Addresses run from street to province, so the name found last wins ("Phú Thọ, Quận 11, Hồ Chí Minh"). */
export function provinceOf(location: string, provinces: string[]): string | null {
  const text = words(location);
  let best: string | null = null, at = -1;
  for (const province of provinces) {
    for (const name of [province, ...(PROVINCE_ALIASES[province] ?? [])]) {
      const index = text.lastIndexOf(words(name));
      if (index > at) { at = index; best = province; }
    }
  }
  return best;
}
