/** robots.txt and sitemap.xml: what search engines may read, with addresses of the host the site really runs on. */
import { readFileSync } from "node:fs";
import path from "node:path";
import { Router, type Request } from "express";
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";

const PAGES = [
  "/", "/viec-lam", "/thuc-tap", "/thuc-tap/tot-nghiep", "/doanh-nghiep", "/luong", "/su-kien", "/truong-hoc", "/tuyen-sinh", "/nganh-hoc", "/chuong-trinh", "/diem-chuan", "/diem-san",
  "/tuyen-sinh/phuong-thuc", "/tuyen-sinh/to-hop", "/tuyen-sinh/chi-tieu", "/tuyen-sinh/lich", "/hoc-bong", "/quy-doi-diem", "/tin-tuyen-sinh", "/so-sanh/truong-hoc", "/so-sanh/nganh", "/ban-do",
  "/dinh-huong/thu-vien", "/dinh-huong/ban-do-360", "/dinh-huong/nganh-nghe", "/blog", "/cong-cu", "/cong-cu/kha-nang-dau-dai-hoc", "/cong-cu/tinh-luong-gross-net", "/cong-cu/tinh-bhxh-mot-lan", "/cong-cu/tinh-tro-cap-that-nghiep",
  "/cong-cu/tinh-thue-tncn", "/cong-cu/ke-hoach-tiet-kiem", "/cong-cu/cau-hoi-phong-van", "/cong-cu/la-ban-huong-nghiep", "/cong-cu/trac-nghiem-tinh-cach",
  "/nha-tuyen-dung", "/nha-truong", "/gioi-thieu", "/lien-he", "/hoi-dap", "/tim-viec-an-toan", "/dieu-khoan-su-dung", "/chinh-sach-bao-mat", "/quy-che-hoat-dong",
];
const escapeXml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The configured address, otherwise the host this request came to. Null when that host is not a plain name. */
export function siteBase(req: Pick<Request, "get">): string | null {
  const configured = process.env["PUBLIC_APP_URL"]?.trim();
  if (configured && URL.canParse(configured)) return new URL(configured).origin;
  const host = req.get("host") ?? "";
  return /^[a-z0-9.-]+(?::\d+)?$/i.test(host) ? `https://${host}` : null;
}

/** Live postings, real companies, schools and coming events. Sample content stays out. */
export async function sitemapXml(base: string): Promise<string> {
  const { rows } = await db.execute<{ path: string; changed: string | null }>(sql`
    (select case jp.kind when 'internship' then '/thuc-tap/' else '/viec-lam/' end || jp.slug as path, to_char(jp.updated_at, 'YYYY-MM-DD') as changed
      from job_postings jp left join companies c on c.id = jp.company_id
      where jp.status = 'published' and jp.expires_at > now() and jp.deleted_at is null and not coalesce(c.is_sample, false) order by jp.published_at desc limit 30000)
    union all (select '/doanh-nghiep/' || id, to_char(updated_at, 'YYYY-MM-DD') from companies where status = 'active' and not is_sample order by id limit 5000)
    union all (select '/truong-hoc/' || id, null from schools order by id limit 5000)
    union all (select '/su-kien/' || slug, to_char(updated_at, 'YYYY-MM-DD') from org_events where status = 'published' and ends_at > now() and deleted_at is null order by starts_at limit 5000)`);
  const entries = [...PAGES.map((path) => ({ path, changed: null })), ...rows];
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries
    .map((e) => `<url><loc>${escapeXml(base + encodeURI(e.path))}</loc>${e.changed ? `<lastmod>${e.changed}</lastmod>` : ""}</url>`).join("\n")}\n</urlset>\n`;
}

export function siteFiles(root: string): Router {
  const router = Router();
  let kept: { base: string; xml: string; until: number } | null = null;
  router.get("/robots.txt", (req, res) => {
    const base = siteBase(req);
    res.type("text/plain").set("Cache-Control", "public, max-age=3600").send(`${readFileSync(path.join(root, "robots.txt"), "utf8").trimEnd()}\n${base ? `\nSitemap: ${base}/sitemap.xml\n` : ""}`);
  });
  router.get("/sitemap.xml", async (req, res) => {
    const base = siteBase(req);
    if (!base) { res.status(404).type("text/plain").send("Not found"); return; }
    if (kept?.base !== base || kept.until < Date.now()) kept = { base, xml: await sitemapXml(base), until: Date.now() + 3_600_000 };
    res.type("application/xml").set("Cache-Control", "public, max-age=3600").send(kept.xml);
  });
  return router;
}
