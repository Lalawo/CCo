import { lookup } from "node:dns/promises";
import { BlockList, isIPv4 } from "node:net";

const AGENT = "CareerConnectJobImporter";
const HEADERS = {
  "User-Agent": `${AGENT}/1.0 (+https://careerconnect.vn; respectful public listing importer)`,
  "Accept-Language": "vi-VN,vi;q=0.9",
};
const MAX_BYTES = 8 * 1024 * 1024;

const internal = new BlockList();
for (const [net, bits] of [["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16],
  ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3]] as const) internal.addSubnet(net, bits, "ipv4");

/** Site addresses are typed in by an admin, so the server must not be talked into reading its own network. */
async function assertPublicHost(url: URL): Promise<void> {
  if (url.protocol !== "https:" && url.protocol !== "http:") throw new Error("Chỉ hỗ trợ địa chỉ http hoặc https.");
  if (process.env["JOB_CRAWLER_ALLOW_PRIVATE_HOSTS"] === "on") return; // tests only
  const host = url.hostname.replace(/^\[|\]$/g, "");
  const found = await lookup(host, { all: true }).catch(() => { throw new Error(`Không tìm thấy máy chủ ${host}.`); });
  for (const { address } of found) {
    const v4 = /^(?:::ffff:)?(\d+\.\d+\.\d+\.\d+)$/i.exec(address)?.[1] ?? null;
    // Public IPv6 is 2000::/3; everything else is loopback, link-local, private or reserved.
    if (v4 && isIPv4(v4) ? internal.check(v4) : !/^[23]/.test(address)) throw new Error(`${host} không phải địa chỉ công khai.`);
  }
}

async function readBody(response: Response): Promise<string> {
  const chunks: Uint8Array[] = [];
  let size = 0;
  for await (const chunk of response.body ?? []) {
    size += chunk.length;
    if (size > MAX_BYTES) throw new Error("Trang quá lớn.");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

async function request(address: string, allowed: (url: URL) => Promise<void>): Promise<{ status: number; body: string; url: string }> {
  let url = new URL(address);
  for (let hop = 0; hop < 5; hop++) {
    await assertPublicHost(url);
    await allowed(url);
    const response = await fetch(url, { headers: HEADERS, redirect: "manual", signal: AbortSignal.timeout(20_000) });
    const next = response.status >= 300 && response.status < 400 ? response.headers.get("location") : null;
    if (!next) return { status: response.status, body: await readBody(response), url: url.href };
    await response.body?.cancel();
    url = new URL(next, url);
  }
  throw new Error("Trang chuyển hướng quá nhiều lần.");
}

type Rule = { allow: boolean; length: number; pattern: RegExp };
export type Robots = { rules: Rule[]; delayMs: number };

/** The group naming our agent wins over "*". */
export function parseRobots(text: string): Robots {
  const groups: { agents: string[]; rules: Rule[]; delayMs: number }[] = [];
  let open = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = /^\s*([a-z-]+)\s*:\s*(.*?)\s*$/i.exec(raw.replace(/#.*/, ""));
    if (!line) continue;
    const field = line[1]!.toLowerCase(), value = line[2]!;
    if (field === "user-agent") {
      if (!open) groups.push({ agents: [], rules: [], delayMs: 0 });
      groups.at(-1)!.agents.push(value.toLowerCase());
      open = true;
      continue;
    }
    const group = groups.at(-1);
    if (!group || !["allow", "disallow", "crawl-delay"].includes(field)) continue;
    open = false;
    if (field === "crawl-delay") group.delayMs = Math.max(0, Number(value) * 1000 || 0);
    else if (value) group.rules.push({
      allow: field === "allow", length: value.length,
      pattern: new RegExp(`^${value.replace(/\*+/g, "*").replace(/[.+?^{}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\$(?!$)/g, "\\$")}`),
    });
  }
  const ours = groups.filter((g) => g.agents.some((a) => a && a !== "*" && AGENT.toLowerCase().includes(a)));
  const used = ours.length ? ours : groups.filter((g) => g.agents.includes("*"));
  return { rules: used.flatMap((g) => g.rules), delayMs: Math.max(0, ...used.map((g) => g.delayMs)) };
}

export function robotsAllow(robots: Robots, path: string): boolean {
  const best = robots.rules.filter((r) => r.pattern.test(path)).sort((a, b) => b.length - a.length || Number(b.allow) - Number(a.allow))[0];
  return best?.allow ?? true;
}

export class RobotsDenied extends Error {}

/** Reads pages the way the admin screen promises: public addresses only, robots.txt obeyed. Make one per run. */
export class PoliteFetcher {
  private robots = new Map<string, Robots>();

  async robotsFor(origin: string): Promise<Robots> {
    const known = this.robots.get(origin);
    if (known) return known;
    const { status, body } = await request(`${origin}/robots.txt`, async () => {});
    if (status >= 500) throw new Error(`Không đọc được robots.txt của ${origin} (HTTP ${status}).`);
    const robots = status < 300 ? parseRobots(body) : { rules: [], delayMs: 0 };
    this.robots.set(origin, robots);
    return robots;
  }

  async get(address: string): Promise<{ body: string; url: string }> {
    const page = await request(address, async (url) => {
      if (!robotsAllow(await this.robotsFor(url.origin), url.pathname + url.search)) throw new RobotsDenied(`robots.txt của ${url.host} không cho phép đọc ${url.pathname}.`);
    });
    if (page.status !== 200) throw new Error(`${new URL(page.url).host} trả về HTTP ${page.status}.`);
    return page;
  }
}
