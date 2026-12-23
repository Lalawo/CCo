/** 1200×630 preview card of a posting, and the <meta> tags that make Facebook and Zalo show it. */
import { sql } from "drizzle-orm";
import { db } from "@workspace/db";
import { appUrl, escapeHtml } from "../services/mailer";
import { dateText, placeText, salaryText, sharePath, type SharePosting } from "./social";

type CardPosting = SharePosting & { version: string; isSample: boolean } & Record<string, unknown>;

async function findPosting(where: ReturnType<typeof sql>): Promise<CardPosting | null> {
  const { rows: [row] } = await db.execute<CardPosting>(sql`
    select p.public_id as "publicId", p.slug, p.kind, p.title, coalesce(c.name, s.name, 'Đơn vị tuyển dụng') as owner, pr.name as "provinceName",
      p.salary_min_vnd::float8 as "salaryMin", p.salary_max_vnd::float8 as "salaryMax", p.work_mode as "workMode", p.headcount, p.expires_at as "expiresAt",
      md5(concat_ws('|', p.title, c.name, s.name, pr.name, p.salary_min_vnd, p.salary_max_vnd, p.work_mode, p.expires_at)) as version, coalesce(c.is_sample, false) as "isSample"
    from job_postings p left join companies c on c.id = p.company_id left join schools s on s.id = p.school_id left join provinces pr on pr.id = p.province_id
    where ${where} and p.status = 'published' and p.deleted_at is null and (p.expires_at is null or p.expires_at > now()) limit 1`);
  return row ?? null;
}

// ── Picture ──────────────────────────────────────────────────────────────────
/** Average glyph width of Be Vietnam Pro Bold, slightly generous so a line never leaves the card. */
const units = (s: string) => [...s].reduce((n, ch) => n + (/[ .,:;'|()ilI1!-]/.test(ch) ? 0.34 : /[MWmwƠƯ@%]/.test(ch) ? 0.9 : /\p{Lu}/u.test(ch) ? 0.72 : 0.58), 0);

export function wrapText(text: string, size: number, width: number, maxLines: number): string[] {
  const max = width / size;
  const clip = (s: string) => { let t = s; while (t && units(`${t}…`) > max) t = [...t].slice(0, -1).join(""); return `${t.trimEnd()}…`; };
  const lines: string[] = [];
  for (const word of text.trim().split(/\s+/)) {
    const last = lines[lines.length - 1];
    if (last !== undefined && units(`${last} ${word}`) <= max) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(units(word) > max ? clip(word) : word);
  }
  if (lines.length <= maxLines) return lines;
  return [...lines.slice(0, maxLines - 1), clip(lines.slice(maxLines - 1).join(" "))];
}

function cardSvg(p: CardPosting): string {
  let size = 64, title = wrapText(p.title, size, 1060, 2);
  if (wrapText(p.title, size, 1060, 3).length > 2) { size = 52; title = wrapText(p.title, size, 1060, 3); }
  const facts: [string, string][] = [
    [p.kind === "internship" ? "Trợ cấp" : "Mức lương", salaryText(p)],
    ["Địa điểm", placeText(p)],
    ["Hạn nộp", p.expiresAt ? dateText(p.expiresAt) : "Đến khi tuyển đủ"],
  ];
  const text = (x: number, y: number, s: number, fill: string, value: string, weight = 700) =>
    `<text x="${x}" y="${y}" font-size="${s}" font-weight="${weight}" fill="${fill}">${escapeHtml(value)}</text>`;
  const label = p.isSample ? "TIN MẪU" : p.kind === "internship" ? "TUYỂN THỰC TẬP SINH" : "TUYỂN DỤNG";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Be Vietnam Pro">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#7d1233"/><stop offset="1" stop-color="#bd1e46"/></linearGradient></defs>
    <rect width="1200" height="630" fill="url(#g)"/>
    <circle cx="1130" cy="40" r="210" fill="#ffffff" opacity=".06"/>
    ${text(70, 92, 28, "#ffd3a1", label)}
    ${title.map((line, i) => text(70, 178 + i * size * 1.22, size, "#ffffff", line)).join("")}
    ${text(70, 178 + title.length * size * 1.22 + 6, 32, "#ffe4ea", wrapText(p.owner, 32, 1060, 1)[0]!, 600)}
    <rect x="40" y="430" width="1120" height="126" rx="22" fill="#ffffff"/>
    ${facts.map(([k, v], i) => text(74 + i * 372, 478, 22, "#64748b", k, 600) + text(74 + i * 372, 522, 30, i === 0 ? "#bd1e46" : "#0f172a", wrapText(v, 30, 340, 1)[0]!)).join("")}
    ${text(70, 602, 24, "#ffffff", "CareerConnect.vn")}${text(330, 602, 24, "#ffd9e1", "Xem chi tiết và ứng tuyển trực tuyến", 600)}
  </svg>`;
}

type Render = (svg: string) => Uint8Array;
let renderer: Promise<Render> | undefined;
/** Loaded on the first card so a server that never draws one does not pay for it. */
async function loadRenderer(): Promise<Render> {
  const [{ initWasm, Resvg }, wasm, bold, semi] = await Promise.all([
    import("@resvg/resvg-wasm"), import("@resvg/resvg-wasm/index_bg.wasm"),
    import("../../assets/fonts/BeVietnamPro-Bold.ttf"), import("../../assets/fonts/BeVietnamPro-SemiBold.ttf"),
  ]);
  const bytes = (m: { default: string }) => Buffer.from(m.default, "base64");
  await initWasm(bytes(wasm));
  const fontBuffers = [bytes(bold), bytes(semi)];
  return (svg) => {
    const image = new Resvg(svg, { font: { fontBuffers, defaultFontFamily: "Be Vietnam Pro" } });
    try { const out = image.render(); try { return out.asPng(); } finally { out.free(); } } finally { image.free(); }
  };
}

const CACHE_SIZE = 100;
const cache = new Map<string, Buffer>();

export async function postingCardImage(publicId: string): Promise<Buffer | null> {
  const posting = await findPosting(sql`p.public_id::text = ${publicId.toLowerCase()}`);
  if (!posting) return null;
  const key = `${posting.publicId}:${posting.version}`;
  const hit = cache.get(key);
  if (hit) return hit;
  renderer ??= loadRenderer().catch((e) => { renderer = undefined; throw e; });
  const png = Buffer.from((await renderer)(cardSvg(posting)));
  if (cache.size >= CACHE_SIZE) cache.delete(cache.keys().next().value!);
  cache.set(key, png);
  return png;
}

// ── Page shell ───────────────────────────────────────────────────────────────
/** Replaces the site-wide title and preview tags with the posting's own. Other pages come back unchanged. */
export async function withPostingMeta(html: string, path: string): Promise<string> {
  const match = /^\/(viec-lam|thuc-tap)\/([^/]{1,200})\/?$/.exec(path);
  if (!match) return html;
  let slug: string;
  try { slug = decodeURIComponent(match[2]!); } catch { return html; }
  const p = await findPosting(sql`p.slug = ${slug} and p.kind = ${match[1] === "thuc-tap" ? "internship" : "job"}`);
  if (!p) return html;
  const title = `${p.title} – ${p.owner}`;
  const description = `${p.kind === "internship" ? "Trợ cấp" : "Lương"}: ${salaryText(p)} · ${placeText(p)}${p.expiresAt ? ` · Hạn nộp ${dateText(p.expiresAt)}` : ""}. Xem chi tiết và ứng tuyển trên CareerConnect.vn.`;
  const image = appUrl(`/api/v2/share-cards/${p.publicId}.png?v=${p.version.slice(0, 8)}`);
  const meta = (key: "property" | "name", name: string, content: string) => `<meta ${key}="${name}" content="${escapeHtml(content)}" />`;
  const tags = [
    `<title>${escapeHtml(`${title} | CareerConnect.vn`)}</title>`,
    meta("name", "description", description),
    meta("property", "og:site_name", "CareerConnect.vn"), meta("property", "og:type", "article"), meta("property", "og:locale", "vi_VN"),
    meta("property", "og:url", appUrl(sharePath(p))), meta("property", "og:title", title), meta("property", "og:description", description),
    meta("property", "og:image", image), meta("property", "og:image:width", "1200"), meta("property", "og:image:height", "630"),
    meta("name", "twitter:card", "summary_large_image"), meta("name", "twitter:title", title), meta("name", "twitter:description", description), meta("name", "twitter:image", image),
  ].join("\n    ");
  return html
    .replace(/<title>[\s\S]*?<\/title>\s*/, "")
    .replace(/<meta (?:name="(?:description|twitter:[^"]*)"|property="og:[^"]*")[^>]*>\s*/g, "")
    .replace("</head>", () => `  ${tags}\n  </head>`);
}
