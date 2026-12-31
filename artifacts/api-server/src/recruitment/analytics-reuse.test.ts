import assert from "node:assert/strict";
import test from "node:test";
import { REPORT_FRESH_MS, REPORT_KEPT_MS, reportCache, sharedWhileRunning } from "./analytics-reuse";

test("equal calls share one answer while it is being computed, and never afterwards", async () => {
  let runs = 0;
  const work = sharedWhileRunning(async (_scope: { a?: number; b?: number }) => { await new Promise((r) => setTimeout(r, 5)); return ++runs; });
  assert.deepEqual(await Promise.all([work({ a: 1, b: 2 }), work({ b: 2, a: 1 }), work({ a: 1, b: 3 })]), [1, 1, 2]);
  assert.equal(await work({ a: 1, b: 2 }), 3);
  const failing = sharedWhileRunning(async () => { runs++; throw new Error("no"); });
  await assert.rejects(failing()); await assert.rejects(failing());
  assert.equal(runs, 5, "một lần lỗi không được giữ lại");
});

/** Just enough of a response for the middleware. */
function visit(cache: ReturnType<typeof reportCache>, url: string, handler: (res: any) => void, init: { method?: string; headers?: Record<string, string> } = {}) {
  return new Promise<{ body: string; headers: Record<string, string>; status: number }>((resolve) => {
    const headers: Record<string, string> = {}, after: (() => void)[] = [];
    const end = (body: string) => { resolve({ body, headers, status: res.statusCode }); after.splice(0).forEach((f) => f()); };
    const res: any = { statusCode: 200, setHeader: (k: string, v: string) => { headers[k] = v; }, once: (_: string, f: () => void) => after.push(f), type: () => res, send: end, json: (v: unknown) => end(JSON.stringify(v)) };
    void cache({ method: init.method ?? "GET", path: url.split("?")[0], originalUrl: `/api/admin/analytics${url}`, headers: init.headers ?? {} } as any, res, () => handler(res));
  });
}

test("platform reports are kept, marked when old, and dropped after a change", async () => {
  let time = 1_000_000, n = 0;
  const cache = reportCache(REPORT_FRESH_MS, () => time), count = (res: any) => { n++; setTimeout(() => res.json({ n }), 2); };
  const both = await Promise.all([visit(cache, "/overview?from=1&to=2", count), visit(cache, "/overview?to=2&from=1", count)]);
  assert.deepEqual([both.map((x) => x.body), n], [['{"n":1}', '{"n":1}'], 1], "cùng một báo cáo chỉ tính một lần");
  assert.equal((await visit(cache, "/overview?from=1&to=3", count)).body, '{"n":2}');
  time += REPORT_FRESH_MS;
  const old = await visit(cache, "/overview?from=1&to=2", count);
  assert.deepEqual([old.body, old.headers["X-Report-Stale"], old.headers["X-Report-Time"]], ['{"n":1}', "1", new Date(1_000_000).toISOString()]);
  const fresh = await visit(cache, "/overview?from=1&to=2", count, { headers: { "x-report-refresh": "1" } });
  assert.deepEqual([fresh.body, fresh.headers["X-Report-Stale"]], ['{"n":3}', undefined]);
  await visit(cache, "/orders", (res) => res.json({}), { method: "POST" });
  assert.equal((await visit(cache, "/overview?from=1&to=2", count)).body, '{"n":4}');
  time += REPORT_KEPT_MS;
  assert.equal((await visit(cache, "/overview?from=1&to=2", count)).body, '{"n":5}');
});

test("lists people edit, one company, and errors are never kept", async () => {
  let n = 0;
  const cache = reportCache(), count = (res: any) => { n++; res.json({ n }); };
  for (const path of ["/targets", "/reports", "/orders", "/leads", "/marketing-costs", "/partners?q=a", "/company/5/overview", "/school/5/overview"]) {
    const [a, b] = [await visit(cache, path, count), await visit(cache, path, count)];
    assert.notEqual(a.body, b.body, path);
  }
  const fail = (res: any) => { n++; res.statusCode = 400; res.json({ n }); };
  const [a, b] = await Promise.all([visit(cache, "/overview", fail), visit(cache, "/overview", fail)]);
  assert.deepEqual([a.status, b.status, a.body === b.body], [400, 400, false]);
});

test("a report that was being computed during a change is not kept", async () => {
  const cache = reportCache();
  const slow = visit(cache, "/revenue", (res) => setTimeout(() => res.json({ v: "before" }), 10));
  await visit(cache, "/orders/1", (res) => res.json({}), { method: "PUT" });
  await slow;
  assert.equal((await visit(cache, "/revenue", (res) => res.json({ v: "after" }))).body, '{"v":"after"}');
});
