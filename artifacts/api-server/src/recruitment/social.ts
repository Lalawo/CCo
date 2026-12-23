/**
 * Facebook distribution of approved postings.
 *  - Page: published by this server through the official Pages API, after an admin picked the text (see page-drafts.ts).
 *  - Groups: Meta closed the Groups API on 22/04/2024, so the server only prepares the text and the link and
 *    works out which posting fits which group; a person does the actual posting.
 */
import { sql, type SQL } from "drizzle-orm";
import { db } from "@workspace/db";
import { appUrl } from "../services/mailer";
import { HttpError } from "./http";

type Row = Record<string, unknown>;
/** How far back postings are still worth sharing. */
const QUEUE_DAYS = 21;
const QUEUE_PAIRS = 1500;
/** Local time in which the Page may publish by itself. */
const QUIET_BEFORE = 7, QUIET_FROM = 22;

/** Only live postings that a company or school wrote on this site: no samples, nothing collected by the crawler. */
export const shareable: SQL = sql`(p.status = 'published' and p.deleted_at is null and (p.expires_at is null or p.expires_at > now())
  and p.source = 'direct'
  and not exists (select 1 from companies sc where sc.id = p.company_id and sc.is_sample)
  and not exists (select 1 from job_crawler_items ci where p.legacy_job_id is not null and ci.job_id = p.legacy_job_id))`;

const today = sql`(date_trunc('day', now() at time zone 'Asia/Ho_Chi_Minh') at time zone 'Asia/Ho_Chi_Minh')`;

// ── Text ─────────────────────────────────────────────────────────────────────
export type SharePosting = {
  publicId: string; slug: string; kind: string; title: string; owner: string; provinceName: string | null;
  salaryMin: number | null; salaryMax: number | null; workMode: string; headcount: number | null; expiresAt: Date | string | null;
};

const million = (v: number) => (v / 1_000_000).toLocaleString("vi-VN", { maximumFractionDigits: 1 });
export function salaryText(p: Pick<SharePosting, "salaryMin" | "salaryMax">): string {
  if (p.salaryMin && p.salaryMax) return p.salaryMin === p.salaryMax ? `${million(p.salaryMin)} triệu` : `${million(p.salaryMin)} – ${million(p.salaryMax)} triệu`;
  if (p.salaryMin) return `Từ ${million(p.salaryMin)} triệu`;
  if (p.salaryMax) return `Đến ${million(p.salaryMax)} triệu`;
  return "Thỏa thuận";
}
export const placeText = (p: Pick<SharePosting, "provinceName" | "workMode">) =>
  [p.provinceName, p.workMode === "remote" ? "làm từ xa" : null].filter(Boolean).join(", ") || "Toàn quốc";
export const dateText = (d: Date | string) => new Date(d).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
export const sharePath = (p: { kind: string; slug: string }) => `/${p.kind === "internship" ? "thuc-tap" : "viec-lam"}/${p.slug}`;

/** "Đà Nẵng" → "DaNang", so hashtags work without accents. */
const tag = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").replace(/[^A-Za-z0-9]+/g, "");

/** source: "page" or "g<group id>". It comes back with the visit and the application. */
export const trackedLink = (p: { kind: string; slug: string }, source: string) =>
  appUrl(`${sharePath(p)}?utm_source=facebook&utm_medium=${source === "page" ? "page" : "group"}&utm_campaign=dang-tin&utm_content=${source}`);

/** Standard text, without the closing lines. */
export function captionBody(p: SharePosting): string {
  const internship = p.kind === "internship";
  return [
    `📢 ${internship ? "TUYỂN THỰC TẬP SINH" : "TUYỂN DỤNG"}: ${p.title}`,
    "",
    `🏢 ${p.owner}`,
    `📍 ${placeText(p)}`,
    `💰 ${internship ? "Trợ cấp" : "Mức lương"}: ${salaryText(p)}`,
    p.headcount && p.headcount > 1 ? `👥 Số lượng: ${p.headcount}` : null,
    p.expiresAt ? `⏰ Hạn nộp: ${dateText(p.expiresAt)}` : null,
  ].filter((l) => l !== null).join("\n");
}
/** Link, footer and hashtags. Every post ends with these, whoever wrote the text above them. */
export function captionTail(p: Pick<SharePosting, "kind" | "provinceName">, footer?: string | null): string {
  const internship = p.kind === "internship";
  return [
    "👉 Xem chi tiết và ứng tuyển: {link}",
    footer?.trim() ? `\n${footer.trim()}` : null,
    "",
    [internship ? "#ThucTap" : "#TuyenDung", internship ? "#ThucTapSinh" : "#ViecLam", p.provinceName ? `#ViecLam${tag(p.provinceName)}` : null].filter(Boolean).join(" "),
  ].filter((l) => l !== null).join("\n");
}
export const caption = (p: SharePosting, footer?: string | null) => `${captionBody(p)}\n\n${captionTail(p, footer)}`;

const postingColumns = sql`p.id, p.public_id as "publicId", p.slug, p.kind, p.title, coalesce(c.name, s.name, 'Đơn vị tuyển dụng') as owner,
  pr.name as "provinceName", p.province_id as "provinceId", p.salary_min_vnd::float8 as "salaryMin", p.salary_max_vnd::float8 as "salaryMax",
  p.work_mode as "workMode", p.headcount, p.expires_at as "expiresAt", p.published_at as "publishedAt"`;
const postingJoins = sql`left join companies c on c.id = p.company_id left join schools s on s.id = p.school_id left join provinces pr on pr.id = p.province_id`;
type PostingRow = SharePosting & Row & { id: string; provinceId: number | null; publishedAt: string };

// ── Queue ────────────────────────────────────────────────────────────────────
/** A posting fits a group when province, area names, field and kind all allow it. */
const fits = sql`(
  (g.province_ids = '{}' or p.province_id = any(g.province_ids))
  and (g.kinds = '{}' or p.kind = any(g.kinds))
  and (g.function_ids = '{}' or exists (select 1 from job_functions f where f.id = p.job_function_id and (f.id = any(g.function_ids) or f.parent_id = any(g.function_ids))))
  and (g.area_keywords = '{}' or exists (select 1 from unnest(g.area_keywords) k
    where position(' ' || trim(cc_search_text(k)) || ' ' in ' ' || cc_search_text(concat_ws(' ', p.title, p.address, p.description)) || ' ') > 0)))`;

/** Everything still to be posted: postings, active groups, and which goes where. */
export async function shareQueue() {
  const [pairs, groups, settings] = await Promise.all([
    db.execute<{ posting_id: string; group_id: number } & Row>(sql`
      select p.id as posting_id, g.id as group_id
      from job_postings p join social_groups g on g.active and ${fits}
      where ${shareable} and p.published_at > now() - make_interval(days => ${QUEUE_DAYS})
        and not exists (select 1 from social_shares x where x.job_posting_id = p.id and x.group_id = g.id)
      order by p.published_at desc, p.id desc, g.name limit ${QUEUE_PAIRS}`),
    db.execute<{ id: number; name: string; url: string; dailyLimit: number; postedToday: number } & Row>(sql`
      select g.id, g.name, g.url, g.daily_limit as "dailyLimit",
        (select count(*)::int from social_shares x where x.group_id = g.id and x.status = 'posted' and x.created_at >= ${today}) as "postedToday"
      from social_groups g where g.active order by g.name`),
    getSettings(),
  ]);
  const ids = [...new Set(pairs.rows.map((r) => r.posting_id))];
  const postings = ids.length ? await db.execute<PostingRow & { pagePostId: string | null }>(sql`
    select ${postingColumns}, (select x.external_id from social_shares x where x.job_posting_id = p.id and x.group_id is null and x.status = 'posted') as "pagePostId"
    from job_postings p ${postingJoins} where p.id in (${sql.join(ids.map((i) => sql`${i}`), sql`, `)}) order by p.published_at desc, p.id desc`) : { rows: [] };
  const groupsOf = new Map<string, number[]>();
  for (const r of pairs.rows) groupsOf.set(r.posting_id, [...(groupsOf.get(r.posting_id) ?? []), r.group_id]);
  return {
    truncated: pairs.rows.length === QUEUE_PAIRS,
    groups: groups.rows,
    postings: postings.rows.map(({ id, pagePostId, ...p }) => ({
      ...p, caption: caption(p, settings.footer), path: sharePath(p),
      pagePostUrl: pagePostId ? `https://www.facebook.com/${pagePostId}` : null,
      groups: (groupsOf.get(id) ?? []).map((groupId) => ({ groupId, link: trackedLink(p, `g${groupId}`) })),
    })),
  };
}

export async function markGroupShare(publicId: string, groupId: number, status: "posted" | "skipped"): Promise<void> {
  const { rows } = await db.execute<Row>(sql`
    insert into social_shares (job_posting_id, group_id, status)
    select p.id, g.id, ${status} from job_postings p, social_groups g where p.public_id = ${publicId} and g.id = ${groupId}
    on conflict (job_posting_id, coalesce(group_id, 0)) do update set status = excluded.status, created_at = now(), updated_at = now() returning id`);
  if (!rows.length) throw new HttpError(404, "Không tìm thấy tin hoặc group.");
}

export async function undoGroupShare(publicId: string, groupId: number): Promise<void> {
  await db.execute(sql`delete from social_shares x using job_postings p where p.id = x.job_posting_id and p.public_id = ${publicId} and x.group_id = ${groupId}`);
}

// ── Page ─────────────────────────────────────────────────────────────────────
export type SocialSettings = {
  autoDraft: boolean; pageDailyLimit: number; pageGapMinutes: number; footer: string | null; pagePaused: boolean; lastError: string | null; aiError: string | null;
};
export async function getSettings(): Promise<SocialSettings> {
  const { rows: [row] } = await db.execute<SocialSettings & Row>(sql`
    select auto_draft as "autoDraft", page_daily_limit as "pageDailyLimit", page_gap_minutes as "pageGapMinutes", footer,
      page_paused as "pagePaused", last_error as "lastError", ai_error as "aiError" from social_settings where id = 1`);
  return row ?? { autoDraft: true, pageDailyLimit: 8, pageGapMinutes: 60, footer: null, pagePaused: false, lastError: null, aiError: null };
}

/** The token stays in the server environment: it is never stored in the database or sent to a browser. */
function pageCredentials(): { pageId: string; token: string } | null {
  const pageId = process.env.FACEBOOK_PAGE_ID?.trim(), token = process.env.FACEBOOK_PAGE_ACCESS_TOKEN?.trim();
  return pageId && /^\d+$/.test(pageId) && token ? { pageId, token } : null;
}
export const pageConfigured = () => pageCredentials() !== null;

class GraphError extends Error {
  constructor(message: string, readonly code: number | null, readonly answered: boolean) { super(message); }
  /** Expired token, missing permission, or an app that may not act: every further attempt fails the same way. */
  get needsAdmin() { return this.code !== null && (this.code === 10 || this.code === 102 || this.code === 190 || (this.code >= 200 && this.code <= 299)); }
  /** Rate limits and temporary blocks: the posting itself is fine, try again later. */
  get temporary() { return this.code !== null && [2, 4, 17, 32, 341, 368, 613].includes(this.code); }
}

async function graph<T>(method: "GET" | "POST", path: string, params: Record<string, string>): Promise<T> {
  const base = process.env.FACEBOOK_GRAPH_URL || "https://graph.facebook.com/v26.0";
  const body = new URLSearchParams(params);
  let response: Response, payload: { error?: { message?: string; code?: number } } & Row;
  try {
    // The token travels in a header so it cannot end up in an access log.
    const { access_token: token, ...rest } = params;
    body.delete("access_token");
    response = await fetch(`${base}${path}${method === "GET" && Object.keys(rest).length ? `?${body}` : ""}`, {
      method, headers: { Authorization: `Bearer ${token}` }, body: method === "POST" ? body : undefined, signal: AbortSignal.timeout(20_000),
    });
    payload = await response.json() as typeof payload;
  } catch {
    throw new GraphError("Không nhận được phản hồi từ Facebook.", null, false);
  }
  if (!response.ok || payload.error) throw new GraphError(payload.error?.message ?? `Facebook trả về lỗi ${response.status}.`, payload.error?.code ?? null, true);
  return payload as T;
}

export async function testPage(): Promise<{ name: string; link: string | null }> {
  const cred = pageCredentials();
  if (!cred) throw new HttpError(409, "Chưa khai báo FACEBOOK_PAGE_ID và FACEBOOK_PAGE_ACCESS_TOKEN trên máy chủ.");
  try {
    const page = await graph<{ name: string; link?: string }>("GET", `/${cred.pageId}`, { fields: "name,link", access_token: cred.token });
    await db.execute(sql`update social_settings set last_error = null, page_paused = false where id = 1`);
    return { name: page.name, link: page.link ?? null };
  } catch (e) {
    throw new HttpError(502, `Facebook từ chối kết nối: ${(e as Error).message}`);
  }
}

type Claim = Row & { id: string; job_posting_id: string; message: string | null };
/** Sends one claimed posting. The caller has already inserted its "publishing" row, so no other instance sends it too. */
async function sendToPage(claim: Claim, queued: boolean): Promise<{ status: "posted" | "failed" | "released"; error?: string }> {
  const cred = pageCredentials()!;
  const { rows: [posting] } = await db.execute<PostingRow>(sql`select ${postingColumns} from job_postings p ${postingJoins} where p.id = ${claim.job_posting_id}`);
  const { footer } = await getSettings();
  const link = trackedLink(posting!, "page");
  const message = `${claim.message ?? captionBody(posting!)}\n\n${captionTail(posting!, footer).replace("{link}", () => link)}`;
  try {
    const result = await graph<{ id: string }>("POST", `/${cred.pageId}/feed`, { message, link, access_token: cred.token });
    await db.execute(sql`update social_shares set status = 'posted', external_id = ${result.id}, error = null, updated_at = now() where id = ${claim.id}`);
    await db.execute(sql`update social_settings set last_error = null, page_paused = false where id = 1`);
    return { status: "posted" };
  } catch (e) {
    if (!(e instanceof GraphError)) throw e;
    if (e.needsAdmin || e.temporary) {
      // Not the posting's fault: put it back where it was. A dead token also stops the scheduled posts.
      await db.execute(queued
        ? sql`update social_shares set status = 'queued', updated_at = now() where id = ${claim.id}`
        : sql`delete from social_shares where id = ${claim.id}`);
      await db.execute(sql`update social_settings set last_error = ${e.message}, page_paused = page_paused or ${e.needsAdmin} where id = 1`);
      return { status: "released", error: e.message };
    }
    const error = e.answered ? e.message : "Không rõ Facebook đã nhận bài chưa. Hãy xem Fanpage trước khi đăng lại.";
    await db.execute(sql`update social_shares set status = 'failed', error = ${error}, updated_at = now() where id = ${claim.id}`);
    return { status: "failed", error };
  }
}

/** The admin picked a text. "now" sends it at once; "queue" lets runPagePublisher send it in its turn. */
export async function publishToPage(publicId: string, message: string | null, when: "now" | "queue"): Promise<void> {
  if (!pageConfigured()) throw new HttpError(409, "Chưa khai báo FACEBOOK_PAGE_ID và FACEBOOK_PAGE_ACCESS_TOKEN trên máy chủ.");
  const status = when === "now" ? "publishing" : "queued";
  const { rows: [claim] } = await db.execute<Claim>(sql`
    insert into social_shares (job_posting_id, status, message) select p.id, ${status}, ${message} from job_postings p where p.public_id = ${publicId} and ${shareable}
    on conflict (job_posting_id, coalesce(group_id, 0)) do update set status = excluded.status, message = excluded.message, error = null, created_at = now(), updated_at = now()
      where social_shares.status in ('failed', 'skipped', 'queued')
    returning id, job_posting_id, message`);
  if (!claim) throw new HttpError(409, "Tin không còn hiển thị, đang được đăng hoặc đã có trên Fanpage.");
  if (when === "queue") return;
  const result = await sendToPage(claim, false);
  if (result.status !== "posted") throw new HttpError(502, `Chưa đăng được: ${result.error}`);
}

/** Takes a scheduled post out of the queue. */
export async function unqueuePagePost(publicId: string): Promise<void> {
  const { rows } = await db.execute<Row>(sql`
    delete from social_shares x using job_postings p where p.id = x.job_posting_id and p.public_id = ${publicId} and x.group_id is null and x.status = 'queued' returning x.id`);
  if (!rows.length) throw new HttpError(409, "Bài này không còn trong lịch chờ đăng.");
}

/**
 * Sends the scheduled posts: at most one per call, spaced out, in the daytime, oldest first.
 * The settings row is locked while claiming, so several instances share one rhythm.
 */
export async function runPagePublisher(now = new Date()): Promise<"posted" | "failed" | "released" | "idle"> {
  // A crash between claiming and answering leaves the outcome unknown; never resend by itself.
  await db.execute(sql`update social_shares set status = 'failed', error = 'Bị gián đoạn khi đang đăng. Hãy xem Fanpage trước khi đăng lại.', updated_at = now()
    where status = 'publishing' and updated_at < now() - interval '10 minutes'`);
  if (!pageConfigured()) return "idle";
  const hour = Number(now.toLocaleString("en-GB", { hour: "2-digit", hour12: false, timeZone: "Asia/Ho_Chi_Minh" }));
  if (hour < QUIET_BEFORE || hour >= QUIET_FROM) return "idle";
  const claim = await db.transaction(async (tx) => {
    // Lock first, look second: the check must see what the previous holder of the lock has just claimed.
    await tx.execute(sql`select 1 from social_settings where id = 1 for update`);
    const sentToPage = sql`x.group_id is null and x.status in ('publishing', 'posted', 'failed')`;
    const { rows: [ready] } = await tx.execute<Row>(sql`
      select 1 from social_settings s where s.id = 1 and not s.page_paused
        and not exists (select 1 from social_shares x where ${sentToPage} and x.created_at > now() - make_interval(mins => s.page_gap_minutes))
        and (select count(*) from social_shares x where ${sentToPage} and x.created_at >= ${today}) < s.page_daily_limit`);
    if (!ready) return null;
    // From here on created_at is the time of sending, which the gap and the daily limit are measured by.
    const { rows: [row] } = await tx.execute<Claim>(sql`
      update social_shares set status = 'publishing', created_at = now(), updated_at = now() where status = 'queued' and id = (
        select x.id from social_shares x join job_postings p on p.id = x.job_posting_id
        where x.group_id is null and x.status = 'queued' and ${shareable} order by x.created_at, x.id limit 1)
      returning id, job_posting_id, message`);
    return row ?? null;
  });
  if (!claim) return "idle";
  return (await sendToPage(claim, true)).status;
}

/** Recent postings with their Page status, newest first. */
export async function pageBoard() {
  const { rows } = await db.execute<PostingRow & { status: string | null; externalId: string | null; error: string | null; sharedAt: string | null; drafts: number; draftError: string | null }>(sql`
    select ${postingColumns}, x.status, x.external_id as "externalId", x.error, x.updated_at as "sharedAt",
      coalesce(cardinality(d.variants), 0) as drafts, d.error as "draftError"
    from job_postings p ${postingJoins} left join social_shares x on x.job_posting_id = p.id and x.group_id is null
      left join social_page_drafts d on d.job_posting_id = p.id
    where (${shareable} and p.published_at > now() - make_interval(days => ${QUEUE_DAYS})) or x.created_at > now() - make_interval(days => ${QUEUE_DAYS})
    order by p.published_at desc nulls last limit 100`);
  return rows.map(({ id: _id, externalId, ...p }) => ({ ...p, path: sharePath(p), url: externalId ? `https://www.facebook.com/${externalId}` : null }));
}

// ── Results ──────────────────────────────────────────────────────────────────
export const SOURCE_RE = /^(page|g[1-9]\d{0,8})$/;

export async function recordVisit(publicId: string, source: string): Promise<void> {
  await db.execute(sql`
    insert into social_visits (day, job_posting_id, source, visits)
    select (now() at time zone 'Asia/Ho_Chi_Minh')::date, p.id, ${source}, 1 from job_postings p
    where p.public_id = ${publicId} and (${source} = 'page' or exists (select 1 from social_groups g where 'g' || g.id = ${source}))
    on conflict (day, job_posting_id, source) do update set visits = social_visits.visits + 1`);
}

/** Last 30 days per destination. */
export async function shareStats() {
  const since = sql`now() - interval '30 days'`;
  const { rows } = await db.execute<{ source: string; name: string; posts: number; visits: number; applications: number } & Row>(sql`
    select d.source, d.name,
      (select count(*)::int from social_shares x where coalesce(x.group_id, 0) = d.id and x.status = 'posted' and x.created_at > ${since}) as posts,
      (select coalesce(sum(v.visits), 0)::int from social_visits v where v.source = d.source and v.day > (${since})::date) as visits,
      (select count(*)::int from job_applications a where a.source = d.source and a.applied_at > ${since}) as applications
    from (select 0 as id, 'page' as source, 'Fanpage' as name union all select id, 'g' || id, name from social_groups) d
    order by applications desc, visits desc, posts desc, d.name`);
  return rows;
}
