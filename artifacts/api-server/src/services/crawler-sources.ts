import { createHash } from "node:crypto";
import * as cheerio from "cheerio";
import type { BENEFIT_CODES, EMPLOYMENT_TYPES, JOB_LEVELS } from "@workspace/db";
import { PoliteFetcher } from "./crawler-fetch";

export type SourceSite = { key: string; name: string; baseUrl: string; listingUrl: string; adapter: string };
export type JobLink = { url: string; title: string };
export type StructuredJob = {
  externalId: string; sourceUrl: string; title: string; companyName: string; companyUrl?: string;
  location: string; description: string; requirements: string; jobType: string; industry: string;
  details: JobDetails; company: CompanyDetails;
};
/** Everything the source may leave out. Null or empty means it did not say, never a guess. */
export type JobDetails = {
  /** VND per month. */
  salaryMin: number | null; salaryMax: number | null;
  expiresAt: Date | null;
  level: (typeof JOB_LEVELS)[number] | null;
  employmentType: (typeof EMPLOYMENT_TYPES)[number] | null;
  remote: boolean;
  headcount: number | null; minYearsExperience: number | null;
  benefits: string; benefitCodes: (typeof BENEFIT_CODES)[number][];
  skills: string[];
};
export type CompanyDetails = { logoUrl: string | null; description: string; address: string; size: string };

/** The page is readable but holds no posting we can take: not a job page, or the job has closed. */
export class NotAJob extends Error {}
export class ExpiredJob extends NotAJob {
  constructor(readonly expiresAt: Date) { super("Tin đã hết hạn."); }
}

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
  const facts = labelledFacts($, plainText(posting?.description), site);
  const expiresAt = closingTime(posting?.validThrough ?? facts.get("hết hạn nộp") ?? facts.get("hạn nộp hồ sơ"));
  if (expiresAt && expiresAt < now) throw new ExpiredJob(expiresAt);

  const place = first(posting?.jobLocation);
  const address = typeof place === "string" ? place : place?.address;
  const location = addressText(address);
  const employer = first(posting?.hiringOrganization);
  const pageCompany = site.adapter === "careerviet" ? $('a[href*="/vi/nha-tuyen-dung/"]').first().text() : "";
  const website = first(employer?.sameAs) ?? employer?.url;
  const title = line(posting?.title) || line(link.title);
  if (!title) throw new NotAJob("Tin không có tiêu đề.");

  const companyName = line(typeof employer === "string" ? employer : employer?.name) || line(pageCompany) || `${UNKNOWN_COMPANY}${site.name}`;
  const sections = site.adapter === "careerviet" ? careerVietSections($) : null;
  const salary = monthlySalary(posting?.baseSalary);
  const skills = [...new Set([...[posting?.skills].flat().flatMap((s: any) => line(s?.name ?? s).split(/[,;]/)),
    ...(sections ? $(".job-tags a").toArray().map((el) => line($(el).text())) : [])].map((s) => s.trim()).filter(Boolean))];
  const benefitItems = [plainText(posting?.jobBenefits), ...(sections ? $(".welfare-list li").toArray().map((el) => line($(el).text())) : [])]
    .flatMap((text) => text.split("\n")).map((s) => s.trim()).filter(Boolean);
  const benefits = [...new Set(benefitItems)].join("\n") || sections?.benefits || "";
  const asked = [posting?.qualifications, posting?.experienceRequirements].map((v) => plainText(v?.description ?? v)).filter(Boolean).join("\n");
  const education = line([posting?.educationRequirements].flat().map((e: any) => e?.credentialCategory ?? e?.description ?? e).filter((e) => typeof e === "string").map((e) => EDUCATION[e.toLowerCase()] ?? e).join(", "))
    || facts.get("bằng cấp");
  const requirements = [sections?.requirements || asked, education && `Học vấn: ${education}`, skills.length && `Kỹ năng: ${skills.join(", ")}`].filter(Boolean).join("\n");
  const months = Number(first(posting?.experienceRequirements)?.monthsOfExperience);
  const description = sections?.description || plainText(posting?.description) || line($('meta[name="description"]').attr("content")) || title;
  const more = [sections?.other, posting?.workHours && `Thời gian làm việc: ${line(posting.workHours)}`, salary.text && `Mức lương: ${salary.text}`].filter(Boolean).join("\n");
  return {
    externalId: externalIdOf(site, link.url),
    sourceUrl: link.url,
    title,
    companyName,
    companyUrl: typeof website === "string" && /^https?:\/\//i.test(website) ? website : undefined,
    location: location || "Việt Nam",
    description: more ? `${description}\n\n${more}` : description,
    requirements: requirements || NO_REQUIREMENTS,
    jobType: String(first(posting?.employmentType) || "full-time").toLowerCase().replace(/_/g, "-"),
    industry: line(first(posting?.industry)) || facts.get("ngành nghề") || "Khác",
    details: {
      salaryMin: salary.min, salaryMax: salary.max, expiresAt,
      level: levelOf(facts.get("cấp bậc") ?? facts.get("chức vụ") ?? ""),
      employmentType: employmentTypeOf([posting?.employmentType].flat().map(line).join(" ")) ?? employmentTypeOf(facts.get("hình thức") ?? ""),
      remote: line(posting?.jobLocationType).toUpperCase() === "TELECOMMUTE",
      headcount: whole(posting?.totalJobOpenings ?? facts.get("số lượng tuyển") ?? facts.get("số lượng"), 1, 10_000),
      minYearsExperience: months > 0 ? whole(Math.floor(months / 12), 1, 50) : yearsOf(facts.get("kinh nghiệm") ?? ""),
      benefits, benefitCodes: benefitCodesOf(benefits), skills,
    },
    company: {
      logoUrl: logoAddress(employer?.logo ?? (sections && careerVietLogo($, companyName)), link.url),
      description: plainText(employer?.description),
      address: addressText(employer?.address),
      size: sizeOf(employer?.numberOfEmployees),
    },
  };
}

// ── The finer facts of a posting ─────────────────────────────────────────────
/** Stands in for missing requirements, so a later reading knows it may replace them. */
export const NO_REQUIREMENTS = "Xem yêu cầu chi tiết tại nguồn tuyển dụng.";
const EDUCATION: Record<string, string> = {
  "high school": "Trung học phổ thông", "associate degree": "Cao đẳng", "bachelor degree": "Đại học", "professional certificate": "Chứng chỉ nghề", "postgraduate degree": "Sau đại học",
};

function addressText(address: any): string {
  if (typeof address === "string") return line(address);
  return [address?.streetAddress, address?.addressLocality, address?.addressRegion].map(line).filter((v, i, all) => v && all.indexOf(v) === i).join(", ");
}

function whole(value: unknown, min: number, max: number): number | null {
  const n = typeof value === "string" ? Number(/\d+/.exec(value)?.[0]) : Number(value ?? NaN);
  return Number.isInteger(n) && n >= min && n <= max ? n : null;
}

/** Short "Kinh nghiệm: 2 - 5 Năm" lines at the end of a description; CareerViet also shows them in a box beside it. */
function labelledFacts($: cheerio.CheerioAPI, description: string, site: SourceSite): Map<string, string> {
  const facts = new Map<string, string>();
  const add = (label: string, value: string) => { if (label && value && !facts.has(label)) facts.set(label, value); };
  if (site.adapter === "careerviet") {
    for (const el of $(".detail-box li, .detail-box div").toArray()) {
      const label = line($(el).children("strong").text()).replace(/:$/, "").toLowerCase();
      if (label) add(label, line($(el).children("p").toArray().map((p) => $(p).text()).join(", ")));
    }
  }
  for (const text of description.split("\n")) {
    const found = /^[-•*\s]*(ngành nghề|kinh nghiệm|cấp bậc|chức vụ|hình thức|bằng cấp|số lượng tuyển|số lượng|hạn nộp hồ sơ)\s*:\s*(.{1,120})$/i.exec(text);
    if (found) add(found[1]!.toLowerCase(), found[2]!.trim());
  }
  return facts;
}

/** A date without a real hour means the whole of that day in Vietnam, whatever time zone the site wrote. */
export function closingTime(value: unknown): Date | null {
  const text = line(value).replace(/:\s+/g, ":");
  const vn = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/.exec(text);
  const day = vn ? `${vn[3]}-${vn[2]!.padStart(2, "0")}-${vn[1]!.padStart(2, "0")}` : /^\d{4}-\d{2}-\d{2}/.exec(text)?.[0];
  const hour = vn ? undefined : /[T ](\d{2}:\d{2})/.exec(text)?.[1];
  const time = day && (!hour || hour === "00:00" || hour === "23:59") ? new Date(`${day}T23:59:59+07:00`) : new Date(text);
  return text && !Number.isNaN(time.getTime()) ? time : null;
}

function amount(value: unknown): number | null {
  const text = String(value ?? "").trim();
  const n = Number(/^\d{1,3}([.,]\d{3})+$/.test(text) ? text.replace(/[.,]/g, "") : text);
  return n > 0 && Number.isFinite(n) ? n : null;
}

/** Only VND by the month or year becomes a figure people can filter by. Any other pay is kept as the source wrote it. */
function monthlySalary(salary: any): { min: number | null; max: number | null; text: string } {
  const value = first(first(salary)?.value) ?? first(salary);
  const exact = amount(typeof value === "object" ? value?.value : value);
  let min = amount(value?.minValue) ?? exact, max = amount(value?.maxValue) ?? exact;
  if (!min && !max) return { min: null, max: null, text: "" };
  if (min && max && min > max) [min, max] = [max, min];
  const currency = line(first(salary)?.currency ?? value?.currency).toUpperCase() || "VND";
  const unit = line(value?.unitText ?? first(salary)?.unitText).toUpperCase() || "MONTH";
  const perMonth = /^(MONTH|MONTHLY|THÁNG)$/.test(unit) ? 1 : /^(YEAR|YEARLY|ANNUAL|ANNUALLY|NĂM)$/.test(unit) ? 12 : 0;
  if (/^(VND|VNĐ|Đ)$/.test(currency) && perMonth) {
    const [low, high] = [min, max].map((n) => n && Math.round(n / perMonth));
    // Outside this range the site has a unit wrong, and a wrong salary is worse than none.
    return [low, high].every((n) => !n || (n >= 500_000 && n <= 2_000_000_000)) ? { min: low!, max: high!, text: "" } : { min: null, max: null, text: "" };
  }
  const show = (n: number) => n.toLocaleString("vi-VN");
  const range = min && max ? (min === max ? show(min) : `${show(min)} – ${show(max)}`) : min ? `từ ${show(min)}` : `đến ${show(max!)}`;
  const per: Record<string, string> = { HOUR: "giờ", DAY: "ngày", WEEK: "tuần", MONTH: "tháng", YEAR: "năm" };
  return { min: null, max: null, text: `${range} ${currency}/${per[unit] ?? unit.toLowerCase()}` };
}

function levelOf(text: string): JobDetails["level"] {
  const rules: [RegExp, NonNullable<JobDetails["level"]>][] = [
    [/chuyên viên (cao cấp|cấp cao)|senior/i, "senior"], [/thực tập|sinh viên|intern/i, "intern"], [/mới tốt nghiệp|fresher/i, "fresher"], [/giám đốc|điều hành|cấp cao|director|executive/i, "director"],
    [/trưởng nhóm|giám sát|leader|supervisor/i, "lead"], [/quản lý|trưởng phòng|manager/i, "manager"], [/chuyên viên|chuyên gia/i, "middle"], [/nhân viên|staff/i, "junior"],
  ];
  return rules.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}

function employmentTypeOf(text: string): JobDetails["employmentType"] {
  const rules: [RegExp, NonNullable<JobDetails["employmentType"]>][] = [
    [/full[-_ ]?time|chính thức|toàn thời gian/i, "full_time"], [/part[-_ ]?time|bán thời gian/i, "part_time"], [/intern|thực tập/i, "internship"],
    [/temporary|seasonal|per_diem|thời vụ/i, "seasonal"], [/freelance|tự do/i, "freelance"], [/contract|hợp đồng/i, "contract"],
  ];
  return rules.find(([pattern]) => pattern.test(text))?.[1] ?? null;
}

/** "2 - 5 năm" and "trên 2 năm" ask for 2; "dưới 1 năm" and "đến 2 năm" ask for none. */
function yearsOf(text: string): number | null {
  if (/dưới|ít hơn|^(lên )?đến|không/i.test(text) || !/năm|year/i.test(text)) return null;
  return whole(text, 1, 50);
}

const BENEFIT_WORDS: [RegExp, JobDetails["benefitCodes"][number]][] = [
  [/giải thưởng|khen thưởng/i, "award"], [/(?<!giải |khen )thưởng/i, "bonus"], [/căn[- ]?tin|(ăn|cơm) trưa|bữa trưa/i, "canteen"], [/sức kh[ỏo][ẻe]/i, "health_check"],
  [/trông trẻ|nhà trẻ/i, "childcare"], [/điện thoại/i, "phone"], [/nghỉ phép|phép năm/i, "leave"], [/team ?building|câu lạc bộ|\bclb\b|thể thao/i, "team_activity"],
  [/đào tạo/i, "training"], [/đưa đón|đi lại|xăng xe|gửi xe/i, "transport"], [/laptop|máy tính/i, "laptop"], [/thư viện/i, "library"], [/du lịch/i, "travel"], [/quà|sinh nhật/i, "gift"],
];
const benefitCodesOf = (text: string) => BENEFIT_WORDS.filter(([pattern]) => pattern.test(text)).map(([, code]) => code);

function sizeOf(value: any): string {
  if (typeof value !== "object" || !value) return whole(value, 1, 10_000_000) ? `${line(value)} nhân viên` : "";
  const range = [value.minValue, value.maxValue].map(line).filter(Boolean).join(" - ") || line(value.value);
  return range ? `${range} nhân viên` : "";
}

function logoAddress(logo: any, page: string): string | null {
  const text = first(logo)?.url ?? first(logo)?.contentUrl ?? first(logo);
  if (typeof text !== "string" || !text.trim() || /no[-_]?(logo|image)|default|blank|placeholder/i.test(text)) return null;
  try {
    const url = new URL(text.trim(), page);
    return /^https?:$/.test(url.protocol) ? url.href : null;
  } catch { return null; }
}
/** The page also shows other employers, so only a picture named after this one counts. */
function careerVietLogo($: cheerio.CheerioAPI, company: string): string | undefined {
  const image = $('a[href*="/vi/nha-tuyen-dung/"] img').filter((_, el) => line($(el).attr("alt")).toLowerCase() === company.toLowerCase()).first();
  return image.attr("data-src") ?? image.attr("src");
}

/** CareerViet's page splits the posting under headings, which its JSON-LD runs together. */
function careerVietSections($: cheerio.CheerioAPI) {
  const found = { description: "", requirements: "", benefits: "", other: "" };
  for (const el of $(".detail-row").toArray()) {
    const row = $(el).clone();
    const heading = row.find("h2, h3, .detail-title").first();
    const title = line(heading.text());
    heading.remove();
    const part = /mô tả/i.test(title) ? "description" : /yêu cầu/i.test(title) ? "requirements" : /phúc lợi|quyền lợi/i.test(title) ? "benefits" : /thông tin khác/i.test(title) ? "other" : null;
    if (part && !found[part]) found[part] = plainText(row.html());
  }
  return found;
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
