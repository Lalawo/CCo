import { lookup as dnsLookup } from "node:dns/promises";
import { isIP } from "node:net";
import { request as httpsRequest, type RequestOptions } from "node:https";
import * as cheerio from "cheerio";

export type AdmissionNewsSourceVerificationInput = {
  sourceUrl: string;
  title: string;
  summary: string;
  body: string;
  year: number | null;
  submittedSourceDate: string | null;
  trustedHostnames: string[];
};

export type AdmissionNewsSourceVerificationResult = {
  outcome: "verified" | "manual_required";
  reasonCodes: string[];
  message: string;
  checkedAt: string;
  sourceDate?: string;
  evidence?: string;
};

type ResolvedAddress = { address: string; family: number };
type HtmlResponse = {
  statusCode: number;
  headers: Record<string, string | string[] | undefined>;
  body: Buffer;
};
type RequestLimits = { timeoutMs: number; maxBytes: number };
class SourceRequestFailure extends Error {
  readonly reasonCode: "source_too_large" | "source_timeout";
  constructor(reasonCode: "source_too_large" | "source_timeout") {
    super(reasonCode);
    this.reasonCode = reasonCode;
    this.name = "SourceRequestFailure";
  }
}

type VerifierDependencies = {
  timeoutMs: number;
  resolveHost(hostname: string): Promise<ResolvedAddress[]>;
  requestHtml(url: URL, addresses: ResolvedAddress[], limits: RequestLimits): Promise<HtmlResponse>;
  now(): Date;
};

const MAX_SOURCE_BYTES = 1_000_000;
const MAX_TITLE_LENGTH = 200;
const MAX_BODY_LENGTH = 5_000;
const MIN_BODY_LENGTH = 80;
const REQUEST_TIMEOUT_MS = 5_000;

const reasonMessages: Record<string, string> = {
  invalid_input: "Thông tin nguồn chưa đủ hoặc không hợp lệ để tự động xác minh.",
  invalid_source_url: "Nguồn phải là một URL HTTPS hợp lệ, không chứa thông tin đăng nhập hoặc cổng tùy chỉnh.",
  unapproved_source_host: "Tên miền nguồn chưa có trong danh sách nguồn chính thức đã được phê duyệt.",
  unsafe_source_address: "Địa chỉ máy chủ nguồn không an toàn hoặc không thể xác minh.",
  source_fetch_failed: "Không thể tải nguồn chính thức một cách an toàn.",
  source_timeout: "Yêu cầu tới nguồn chính thức vượt quá thời hạn an toàn.",
  source_redirect: "Nguồn chuyển hướng; cần người kiểm duyệt kiểm tra đích đến.",
  source_too_large: "Trang nguồn vượt quá giới hạn an toàn để tự động kiểm tra.",
  invalid_response_headers: "Phản hồi nguồn có tiêu đề không rõ ràng để tự động xác minh.",
  unsupported_content_type: "Nguồn không phải trang HTML văn bản có thể kiểm tra tự động.",
  source_parse_failed: "Không thể phân tích trang nguồn một cách đáng tin cậy.",
  source_article_not_found: "Không tìm thấy vùng nội dung bài viết rõ ràng trên trang nguồn.",
  table_context_required: "Bài viết có bảng cần người kiểm duyệt xác nhận ngữ cảnh và tiêu đề.",
  source_title_mismatch: "Tiêu đề đã gửi không khớp chính xác với tiêu đề bài viết nguồn.",
  body_content_mismatch: "Toàn bộ nội dung đã gửi phải khớp chính xác nội dung bài viết đã làm sạch; cần người kiểm duyệt nếu khác.",
  summary_excerpt_not_found: "Tóm tắt đã gửi không khớp một đoạn trích liên tục trong bài viết nguồn.",
  missing_source_date: "Không tìm thấy ngày xuất bản tường minh của bài viết nguồn.",
  conflicting_source_dates: "Trang nguồn có nhiều ngày xuất bản không thống nhất.",
  invalid_source_date: "Ngày xuất bản của nguồn không hợp lệ.",
  future_source_date: "Ngày xuất bản của nguồn nằm trong tương lai.",
  source_date_mismatch: "Ngày nguồn đã gửi không khớp ngày xuất bản thực tế của bài viết.",
  year_not_supported: "Năm tuyển sinh chưa được nêu rõ trong nội dung đã gửi.",
};

function manual(
  reasonCodes: string[],
  checkedAt: string,
): AdmissionNewsSourceVerificationResult {
  const uniqueCodes = [...new Set(reasonCodes)];
  return {
    outcome: "manual_required",
    reasonCodes: uniqueCodes,
    message: reasonMessages[uniqueCodes[0]] ?? reasonMessages.source_fetch_failed,
    checkedAt,
  };
}

function withTimeout<T>(operation: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new SourceRequestFailure("source_timeout")), timeoutMs);
  });
  return Promise.race([operation, timeout]).finally(() => clearTimeout(timer));
}

function normalizeText(value: string): string {
  return value.normalize("NFC").replace(/\s+/gu, " ").trim();
}

function comparableText(value: string): string {
  return normalizeText(value).toLocaleLowerCase("en-US");
}

function isCalendarDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  return date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day;
}

function dateOnly(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const match = value.trim().match(/^(\d{4}-\d{2}-\d{2})(?:$|T)/);
  if (!match || !isCalendarDate(match[1])) return null;
  if (value.trim().length > match[1].length && !Number.isFinite(Date.parse(value))) return null;
  return match[1];
}

function canonicalHostname(value: string): string | null {
  const hostname = value.toLowerCase();
  if (!hostname || hostname.endsWith(".") || isIP(hostname) !== 0) return null;
  if (hostname === "localhost" || hostname.endsWith(".localhost") ||
    hostname.endsWith(".local") || hostname.endsWith(".internal")) return null;
  if (!hostname.includes(".")) return null;
  if (!/^(?=.{1,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)(?:\.(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?))*$/i.test(hostname)) {
    return null;
  }
  return hostname;
}

function parseIpv4(address: string): number[] | null {
  if (isIP(address) !== 4) return null;
  const octets = address.split(".").map(Number);
  return octets.length === 4 ? octets : null;
}

function isPublicIpv4(address: string): boolean {
  const parts = parseIpv4(address);
  if (!parts) return false;
  const [a, b, c] = parts;
  if (a === 0 || a === 10 || a === 127 || a >= 224) return false;
  if (a === 100 && b >= 64 && b <= 127) return false;
  if (a === 169 && b === 254) return false;
  if (a === 172 && b >= 16 && b <= 31) return false;
  if (a === 192 && b === 0 && c === 0) return false;
  if (a === 192 && b === 0 && c === 2) return false;
  if (a === 192 && b === 88 && c === 99) return false;
  if (a === 192 && b === 168) return false;
  if (a === 198 && (b === 18 || b === 19)) return false;
  if (a === 198 && b === 51 && c === 100) return false;
  if (a === 203 && b === 0 && c === 113) return false;
  return true;
}

function ipv6ToBigInt(address: string): bigint | null {
  if (address.includes("%")) return null;
  let input = address.toLowerCase();
  const embeddedIpv4 = input.match(/(?:^|:)(\d{1,3}(?:\.\d{1,3}){3})$/);
  if (embeddedIpv4) {
    const octets = parseIpv4(embeddedIpv4[1]);
    if (!octets) return null;
    const first = ((octets[0] << 8) | octets[1]).toString(16);
    const second = ((octets[2] << 8) | octets[3]).toString(16);
    input = input.slice(0, input.length - embeddedIpv4[1].length) + `${first}:${second}`;
  }
  const halves = input.split("::");
  if (halves.length > 2) return null;
  const left = halves[0] ? halves[0].split(":") : [];
  const right = halves.length === 2 && halves[1] ? halves[1].split(":") : [];
  if (halves.length === 1 && left.length !== 8) return null;
  const missing = 8 - left.length - right.length;
  if ((halves.length === 2 && missing < 1) || missing < 0) return null;
  const groups = [...left, ...Array(missing).fill("0"), ...right];
  if (groups.length !== 8 || groups.some(group => !/^[\da-f]{1,4}$/.test(group))) return null;
  return groups.reduce((value, group) => (value << 16n) | BigInt(`0x${group}`), 0n);
}

function isPublicIpv6(address: string): boolean {
  if (isIP(address) !== 6) return false;
  const value = ipv6ToBigInt(address);
  if (value === null) return false;
  // Only global-unicast 2000::/3 is eligible; deny protocol, documentation,
  // transition, and translation prefixes within that range as well.
  if ((value >> 125n) !== 1n) return false;
  if ((value >> 105n) === 0x100080n) return false; // 2001::/23 protocol assignments
  if ((value >> 96n) === 0x20010db8n) return false; // 2001:db8::/32 documentation
  if ((value >> 112n) === 0x2002n) return false; // 2002::/16 6to4
  if ((value >> 108n) === 0x3fff0n) return false; // 3fff::/20 documentation
  if ((value >> 32n) === 0x64ff9b000000000000000000n) return false; // NAT64 well-known prefix
  if ((value >> 80n) === 0x64ff9b000001n) return false; // NAT64 local-use prefix
  return true;
}

function isPublicAddress(address: string, family: number): boolean {
  const actualFamily = isIP(address);
  if (actualFamily === 4 && family === 4) return isPublicIpv4(address);
  if (actualFamily === 6 && family === 6) return isPublicIpv6(address);
  return false;
}

async function resolveHost(hostname: string): Promise<ResolvedAddress[]> {
  return dnsLookup(hostname, { all: true, verbatim: true });
}

function requestPinnedHtml(
  url: URL,
  addresses: ResolvedAddress[],
  limits: RequestLimits,
): Promise<HtmlResponse> {
  const selected = addresses[0];
  if (!selected) return Promise.reject(new Error("No pinned address"));

  return new Promise((resolve, reject) => {
    let settled = false;
    const finish = (error?: Error, response?: HtmlResponse) => {
      if (settled) return;
      settled = true;
      clearTimeout(overallTimeout);
      if (error) reject(error);
      else if (response) resolve(response);
      else reject(new Error("Empty source response"));
    };

    const lookupPinned = (
      _hostname: string,
      options: { all?: boolean },
      callback: (error: NodeJS.ErrnoException | null, address: string | Array<{ address: string; family: number }>, family?: number) => void,
    ) => {
      if (options?.all) callback(null, addresses);
      else callback(null, selected.address, selected.family);
    };

    const requestOptions: RequestOptions = {
      protocol: "https:",
      hostname: url.hostname,
      port: 443,
      method: "GET",
      path: `${url.pathname}${url.search}`,
      headers: {
        Accept: "text/html",
        "Accept-Encoding": "identity",
        "User-Agent": "CareerConnect-Official-Source-Review/1.0",
      },
      lookup: lookupPinned as NonNullable<RequestOptions["lookup"]>,
      servername: url.hostname,
      rejectUnauthorized: true,
      agent: false,
      maxHeaderSize: 32 * 1024,
    };

    const request = httpsRequest(requestOptions, response => {
      const chunks: Buffer[] = [];
      let byteLength = 0;
      response.on("data", (chunk: Buffer | string) => {
        const buffer = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        byteLength += buffer.length;
        if (byteLength > limits.maxBytes) {
          const error = new SourceRequestFailure("source_too_large");
          request.destroy(error);
          finish(error);
          return;
        }
        chunks.push(buffer);
      });
      response.on("end", () => {
        finish(undefined, {
          statusCode: response.statusCode ?? 0,
          headers: Object.fromEntries(
            Object.entries(response.headers).map(([name, value]) => [name.toLowerCase(), value]),
          ),
          body: Buffer.concat(chunks, byteLength),
        });
      });
      response.on("error", error => finish(error));
    });

    const overallTimeout = setTimeout(() => {
      const error = new SourceRequestFailure("source_timeout");
      request.destroy(error);
      finish(error);
    }, limits.timeoutMs);
    request.setTimeout(limits.timeoutMs, () => {
      const error = new SourceRequestFailure("source_timeout");
      request.destroy(error);
      finish(error);
    });
    request.on("error", error => finish(error));
    request.end();
  });
}

function parseSourceUrl(sourceUrl: string, trustedHostnames: string[]): { url: URL; hostname: string } | string {
  if (typeof sourceUrl !== "string" || sourceUrl.length > 2_048 ||
    sourceUrl.trim() !== sourceUrl) return "invalid_source_url";
  let url: URL;
  try {
    url = new URL(sourceUrl);
  } catch {
    return "invalid_source_url";
  }
  if (url.protocol !== "https:" || url.username || url.password ||
    /^https:\/\/[^/?#]*@/i.test(sourceUrl) || url.port ||
    url.hostname.startsWith("[") || isIP(url.hostname) !== 0) return "invalid_source_url";
  const hostname = canonicalHostname(url.hostname);
  if (!hostname) return "invalid_source_url";
  const approved = trustedHostnames.some(candidate =>
    typeof candidate === "string" && canonicalHostname(candidate) === hostname);
  if (!approved) return "unapproved_source_host";
  url.hash = "";
  return { url, hostname };
}

type HtmlNode = ReturnType<cheerio.CheerioAPI> extends cheerio.Cheerio<infer Node> ? Node : never;

function getArticleRegions($: cheerio.CheerioAPI): cheerio.Cheerio<HtmlNode>[] {
  const articleNodes = $("article").toArray();
  if (articleNodes.length) {
    return articleNodes.length === 1 ? [$(articleNodes[0])] : [];
  }

  const itempropNodes = $('[itemprop~="articleBody"]').toArray();
  if (itempropNodes.length) {
    return itempropNodes.length === 1 ? [$(itempropNodes[0])] : [];
  }

  const selectors = [
    ".entry-content",
    ".post-content",
    ".article-content",
    ".article-body",
    ".news-content",
    ".news-detail-content",
    ".news-body",
    ".post-body",
    ".detail-content",
    ".content-detail",
  ];
  const regions: cheerio.Cheerio<HtmlNode>[] = [];
  const seen = new Set<HtmlNode>();
  for (const selector of selectors) {
    $(selector).each((_index, element) => {
      if (!seen.has(element)) {
        seen.add(element);
        regions.push($(element));
      }
    });
  }
  const candidates = new Set(seen);
  const outermost = regions.filter(region =>
    !region.parents().toArray().some(parent => candidates.has(parent)));
  return outermost.length === 1 ? outermost : [];
}

const excludedArticleElements = [
  "script", "style", "noscript", "template", "nav", "footer", "aside", "form",
  "button", "svg", "iframe", "[hidden]", "[aria-hidden='true']",
  "[style*='display:none']", "[style*='display: none']",
  "[style*='visibility:hidden']", "[style*='visibility: hidden']",
  ".hidden", ".hide", ".d-none", ".visually-hidden", ".sr-only",
  ".share", ".sharing", ".related", ".related-posts", ".recommendations",
  ".advertisement", ".ads", ".breadcrumb", ".breadcrumbs",
  "h1", "[itemprop~='headline']", "time[itemprop~='datePublished']",
  "time[pubdate]", "details:not([open])", "dialog:not([open])",
  "[rel='author']", "[itemprop~='author']",
  "[itemprop='datePublished']", ".byline", ".author", ".article-meta",
  ".post-meta", ".entry-meta", ".published", ".publication-date", ".post-date",
].join(",");

function blockText(element: HtmlNode): string {
  const blockTags = new Set([
    "address", "article", "blockquote", "div", "dl", "dt", "dd", "figcaption",
    "figure", "h1", "h2", "h3", "h4", "h5", "h6", "li", "ol", "p", "section",
    "table", "tr", "td", "th", "ul",
  ]);
  if (element.type === "text") return element.data ?? "";
  if (element.type !== "tag" && element.type !== "script") return "";
  const tagName = element.name.toLowerCase();
  if (tagName === "ol" || tagName === "ul") {
    const listItems = element.children.filter(child => child.type === "tag" && child.name === "li");
    const reversed = tagName === "ol" && Object.hasOwn(element.attribs, "reversed");
    let ordinal = Number.parseInt(
      element.attribs.start ?? (reversed ? String(listItems.length) : "1"),
      10,
    );
    if (!Number.isFinite(ordinal)) ordinal = 1;
    const renderedItems = listItems.map(item => {
      if (tagName === "ul") return `• ${blockText(item).trim()}`;
      const customOrdinal = item.type === "tag"
        ? Number.parseInt(item.attribs.value ?? "", 10)
        : Number.NaN;
      if (Number.isFinite(customOrdinal)) ordinal = customOrdinal;
      const line = `${ordinal}. ${blockText(item).trim()}`;
      ordinal += reversed ? -1 : 1;
      return line;
    });
    return `\n${renderedItems.join("\n")}\n`;
  }
  const contents = (element.children ?? []).map(child => blockText(child)).join("");
  if (tagName === "br" || tagName === "hr") return "\n";
  return blockTags.has(tagName) ? `\n${contents}\n` : contents;
}

function jsonLdArticleRecords($: cheerio.CheerioAPI): Array<Record<string, unknown>> {
  const articles: Array<Record<string, unknown>> = [];
  const visit = (value: unknown): void => {
    if (Array.isArray(value)) {
      for (const item of value) visit(item);
      return;
    }
    if (!value || typeof value !== "object") return;
    const record = value as Record<string, unknown>;
    const rawType = record["@type"];
    const types = Array.isArray(rawType) ? rawType : [rawType];
    if (types.some(type => ["Article", "NewsArticle", "BlogPosting"].includes(String(type)))) {
      articles.push(record);
    }
    if (record["@graph"]) visit(record["@graph"]);
    for (const [key, nested] of Object.entries(record)) {
      if (key !== "@graph" && nested && typeof nested === "object") visit(nested);
    }
  };

  $('script[type="application/ld+json"]').each((_index, element) => {
    const raw = $(element).text().trim();
    if (!raw) return;
    let parsed: unknown;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error("Invalid JSON-LD");
    }
    visit(parsed);
  });
  return articles;
}

function collectDates(
  $: cheerio.CheerioAPI,
  regions: cheerio.Cheerio<HtmlNode>[],
  articles: Array<Record<string, unknown>>,
): { dates: string[]; invalid: boolean } {
  const rawDates: unknown[] = [];
  $('meta[property="article:published_time"], meta[property="og:article:published_time"], meta[name="datePublished"], meta[itemprop="datePublished"], meta[name="publish_date"]')
    .each((_index, element) => { rawDates.push($(element).attr("content")); });
  for (const region of regions) {
    region.find('time[itemprop~="datePublished"][datetime], time[pubdate][datetime]')
      .each((_index, element) => { rawDates.push($(element).attr("datetime")); });
  }
  for (const article of articles) {
    if (Object.hasOwn(article, "datePublished")) rawDates.push(article.datePublished);
  }
  let invalid = false;
  const dates: string[] = [];
  for (const rawDate of rawDates) {
    const parsed = dateOnly(rawDate);
    if (!parsed) invalid = true;
    else dates.push(parsed);
  }
  return { dates: [...new Set(dates)], invalid };
}

function collectArticleTitles(
  $: cheerio.CheerioAPI,
  regions: cheerio.Cheerio<HtmlNode>[],
  articles: Array<Record<string, unknown>>,
): string[] {
  const titles: string[] = [];
  $("article h1, article [itemprop~='headline'], [itemprop~='headline']")
    .each((_index, element) => {
      const title = normalizeText($(element).text());
      if (title) titles.push(title);
    });
  const globalH1 = $("h1").toArray();
  if (!titles.length && globalH1.length === 1) {
    const title = normalizeText($(globalH1[0]).text());
    if (title) titles.push(title);
  }
  $('meta[property="og:title"]').each((_index, element) => {
    const title = normalizeText($(element).attr("content") ?? "");
    if (title) titles.push(title);
  });
  for (const article of articles) {
    if (typeof article.headline === "string" && normalizeText(article.headline)) {
      titles.push(normalizeText(article.headline));
    }
  }
  // If an article region itself is a headline-bearing entry content block,
  // allow its nearest article wrapper's title to identify it.
  if (!titles.length) {
    for (const region of regions) {
      const parentTitle = region.closest("article").find("h1, [itemprop~='headline']").first().text();
      if (normalizeText(parentTitle)) titles.push(normalizeText(parentTitle));
    }
  }
  return [...new Set(titles)];
}

function findFullArticleBody(
  $: cheerio.CheerioAPI,
  regions: cheerio.Cheerio<HtmlNode>[],
  submitted: string,
): string | null {
  const normalized = normalizeText(submitted);
  if (normalized.length < MIN_BODY_LENGTH || normalized.length > MAX_BODY_LENGTH) return null;
  for (const region of regions) {
    const article = region.clone();
    article.find(excludedArticleElements).remove();
    const text = normalizeText(blockText(article[0]));
    if (text === normalized) return normalized;
  }
  return null;
}

function hasDataTable(
  regions: cheerio.Cheerio<HtmlNode>[],
): boolean {
  return regions.some(region => region.find("table").toArray().some(table =>
    (table.children ?? []).length > 0 || (table.children ?? []).some(child => child.type === "tag")));
}

function parseHtml(html: string): cheerio.CheerioAPI {
  return cheerio.load(html);
}

function removeHiddenNodes($: cheerio.CheerioAPI): void {
  $("[hidden], [type='hidden'], .hidden, .hide, .d-none, .visually-hidden, .sr-only, details:not([open]), dialog:not([open])").remove();
  $("[aria-hidden]").each((_index, element) => {
    if (($(element).attr("aria-hidden") ?? "").trim().toLowerCase() === "true") {
      $(element).remove();
    }
  });
  $("[style]").each((_index, element) => {
    const style = $(element).attr("style") ?? "";
    if (/(?:display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse)|content-visibility\s*:\s*hidden|opacity\s*:\s*0(?:\.0+)?\s*(?:!important)?\s*(?:;|$))/i.test(style)) {
      $(element).remove();
    }
  });
}

function createDefaultDependencies(): VerifierDependencies {
  return {
    timeoutMs: REQUEST_TIMEOUT_MS,
    resolveHost,
    requestHtml: requestPinnedHtml,
    now: () => new Date(),
  };
}

/** Test seam for deterministic DNS, HTTP, and clock tests. Production callers use verifyAdmissionNewsSource. */
export function createAdmissionNewsSourceVerifierForTests(
  overrides: Partial<VerifierDependencies> = {},
): (input: AdmissionNewsSourceVerificationInput) => Promise<AdmissionNewsSourceVerificationResult> {
  const dependencies = { ...createDefaultDependencies(), ...overrides };
  return async input => {
    let checkedAt = new Date().toISOString();
    try {
      const currentCheckTime = dependencies.now();
      if (!(currentCheckTime instanceof Date) || !Number.isFinite(currentCheckTime.getTime())) {
        return manual(["source_fetch_failed"], checkedAt);
      }
      checkedAt = currentCheckTime.toISOString();
      if (!input || typeof input !== "object" ||
        typeof input.title !== "string" || !input.title.trim() ||
        input.title.length > MAX_TITLE_LENGTH ||
        typeof input.summary !== "string" ||
        input.summary.length > MAX_BODY_LENGTH ||
        typeof input.body !== "string" ||
        normalizeText(input.body).length < MIN_BODY_LENGTH ||
        normalizeText(input.body).length > MAX_BODY_LENGTH ||
        !Array.isArray(input.trustedHostnames) ||
        (input.year !== null && (!Number.isInteger(input.year) || input.year < 2000 || input.year > 2100)) ||
        (input.submittedSourceDate !== null && typeof input.submittedSourceDate !== "string")) {
        return manual(["invalid_input"], checkedAt);
      }

      const parsedUrl = parseSourceUrl(input.sourceUrl, input.trustedHostnames);
      if (typeof parsedUrl === "string") return manual([parsedUrl], checkedAt);
      let addresses: ResolvedAddress[];
      try {
        addresses = await withTimeout(
          Promise.resolve().then(() => dependencies.resolveHost(parsedUrl.hostname)),
          dependencies.timeoutMs,
        );
      } catch (error) {
        if (error instanceof SourceRequestFailure) return manual([error.reasonCode], checkedAt);
        return manual(["source_fetch_failed"], checkedAt);
      }
      if (!addresses.length || addresses.some(address =>
        !address || !isPublicAddress(address.address, address.family))) {
        return manual(["unsafe_source_address"], checkedAt);
      }

      let response: HtmlResponse;
      try {
        response = await withTimeout(
          Promise.resolve().then(() => dependencies.requestHtml(parsedUrl.url, addresses, {
            timeoutMs: dependencies.timeoutMs,
            maxBytes: MAX_SOURCE_BYTES,
          })),
          dependencies.timeoutMs,
        );
      } catch (error) {
        if (error instanceof SourceRequestFailure) return manual([error.reasonCode], checkedAt);
        if (error instanceof Error && error.name === "TimeoutError") {
          return manual(["source_timeout"], checkedAt);
        }
        return manual(["source_fetch_failed"], checkedAt);
      }
      if (response.statusCode >= 300 && response.statusCode < 400) {
        return manual(["source_redirect"], checkedAt);
      }
      if (response.statusCode < 200 || response.statusCode >= 300) {
        return manual(["source_fetch_failed"], checkedAt);
      }
      const rawContentType = response.headers["content-type"];
      if (Array.isArray(rawContentType) && rawContentType.length !== 1) {
        return manual(["unsupported_content_type"], checkedAt);
      }
      const contentType = Array.isArray(rawContentType) ? rawContentType[0] : rawContentType;
      if (typeof contentType !== "string" || !/^text\/html(?:\s*;|$)/i.test(contentType)) {
        return manual(["unsupported_content_type"], checkedAt);
      }
      const contentEncoding = response.headers["content-encoding"];
      const encodings = Array.isArray(contentEncoding) ? contentEncoding : [contentEncoding];
      if (encodings.some(encoding =>
        typeof encoding === "string" && encoding.toLowerCase() !== "identity")) {
        return manual(["unsupported_content_type"], checkedAt);
      }
      const contentLength = response.headers["content-length"];
      if (Array.isArray(contentLength) && contentLength.length !== 1) {
        return manual(["invalid_response_headers"], checkedAt);
      }
      const declaredLength = Array.isArray(contentLength) ? contentLength[0] : contentLength;
      if (declaredLength && !/^\d+$/.test(declaredLength)) {
        return manual(["invalid_response_headers"], checkedAt);
      }
      if ((declaredLength && Number(declaredLength) > MAX_SOURCE_BYTES) ||
        !Buffer.isBuffer(response.body) || response.body.byteLength > MAX_SOURCE_BYTES) {
        return manual(["source_too_large"], checkedAt);
      }
      const charset = contentType.match(/charset\s*=\s*"?([^;"\s]+)/i)?.[1];
      if (charset && !["utf-8", "utf8"].includes(charset.toLowerCase())) {
        return manual(["unsupported_content_type"], checkedAt);
      }

      let $: cheerio.CheerioAPI;
      let articleRecords: Array<Record<string, unknown>>;
      try {
        const html = new TextDecoder("utf-8", { fatal: true }).decode(response.body);
        $ = parseHtml(html);
        articleRecords = jsonLdArticleRecords($);
        removeHiddenNodes($);
      } catch {
        return manual(["source_parse_failed"], checkedAt);
      }
      const regions = getArticleRegions($);
      if (!regions.length) return manual(["source_article_not_found"], checkedAt);
      if (hasDataTable(regions)) return manual(["table_context_required"], checkedAt);

      const submittedTitle = comparableText(input.title);
      const sourceTitles = collectArticleTitles($, regions, articleRecords);
      if (!sourceTitles.length || sourceTitles.some(title => comparableText(title) !== submittedTitle)) {
        return manual(["source_title_mismatch"], checkedAt);
      }

      const evidence = findFullArticleBody($, regions, input.body);
      if (!evidence) return manual(["body_content_mismatch"], checkedAt);
      if (input.summary.trim()) {
        const summary = normalizeText(input.summary);
        const summarySupported = summary.length <= MAX_BODY_LENGTH && regions.some(region => {
          const article = region.clone();
          article.find(excludedArticleElements).remove();
          return normalizeText(blockText(article[0])).includes(summary);
        });
        if (!summarySupported) return manual(["summary_excerpt_not_found"], checkedAt);
      }

      if (input.year !== null) {
        const yearPattern = new RegExp(`(^|\\D)${input.year}(?!\\d)`);
        if (!yearPattern.test(normalizeText(input.body))) {
          return manual(["year_not_supported"], checkedAt);
        }
      }

      const sourceDates = collectDates($, regions, articleRecords);
      if (sourceDates.invalid) return manual(["invalid_source_date"], checkedAt);
      if (!sourceDates.dates.length) return manual(["missing_source_date"], checkedAt);
      if (sourceDates.dates.length > 1) return manual(["conflicting_source_dates"], checkedAt);
      const sourceDate = sourceDates.dates[0];
      const checkedDay = checkedAt.slice(0, 10);
      if (sourceDate > checkedDay) return manual(["future_source_date"], checkedAt);
      if (input.submittedSourceDate !== null) {
        const submittedDate = input.submittedSourceDate.trim();
        if (!isCalendarDate(submittedDate) || submittedDate !== sourceDate) {
          return manual(["source_date_mismatch"], checkedAt);
        }
      }

      return {
        outcome: "verified",
        reasonCodes: [],
        message: "Nguồn chính thức khớp chính xác với nội dung đã gửi.",
        checkedAt,
        sourceDate,
        evidence,
      };
    } catch {
      // Network, parser, DNS, and unexpected errors intentionally reveal no
      // host, address, URL, response body, or low-level error detail.
      return manual(["source_fetch_failed"], checkedAt);
    }
  };
}

const productionVerifier = createAdmissionNewsSourceVerifierForTests();

export function verifyAdmissionNewsSource(
  input: AdmissionNewsSourceVerificationInput,
): Promise<AdmissionNewsSourceVerificationResult> {
  return productionVerifier(input);
}