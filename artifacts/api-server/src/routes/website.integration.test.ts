import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import test from "node:test";
import { eq } from "drizzle-orm";
import { db, pool, websiteConfigurationTable as table } from "@workspace/db";
import { createWebsiteRouter } from "./website";

test("real database draft, publish, public privacy, stale revision, withdrawal and deletion", {
  skip: process.env.WEBSITE_REAL_DB_TEST !== "1",
}, async () => {
  assert.equal(process.env.NODE_ENV, "development");
  assert.equal(Boolean(process.env.REPLIT_DEPLOYMENT), false);
  const result = await pool.query("SELECT current_database() AS name");
  assert.equal(/(^|[_-])(prod|production)([_-]|$)/i.test(result.rows[0].name), false);
  const key = `test-${randomUUID()}`;
  const router = createWebsiteRouter(key);
  // Exercise real route handlers with isolated DB key; never grant any identity.
  // Production auth is separately checked through the running protected endpoints.
  const invoke = async (method: string, path: string, body?: unknown) => {
    const layer = router.stack.find((entry: any) => entry.route?.path === path && entry.route.methods[method]);
    assert.ok(layer);
    const handler = layer.route!.stack.at(-1)!.handle as (req: any, res: any) => Promise<void>;
    let status = 200;
    let payload: any;
    const response = {
      status(code: number) { status = code; return this; },
      setHeader() {},
      json(data: unknown) { payload = data; },
    };
    await handler({ body }, response);
    return { status, data: payload };
  };
  try {
    const initial = await invoke("get", "/admin/website");
    assert.equal(initial.status, 200);
    assert.equal(initial.data.revision, 0);
    const doc = initial.data.draft;
    doc.home.title = "Tiêu đề kiểm thử";
    doc.home.accent = "Cụm nhấn kiểm thử";
    doc.home.subtitle = "Mô tả kiểm thử";
    doc.home.searchSuggestions = ["Thực tập AI", "Phân tích dữ liệu"];
    doc.testimonials = [
      { id: "approved-story", quote: "Approved quote", name: "Public participant", role: "Student", source: "private-consent-record", consentConfirmed: true, status: "approved" },
      { id: "draft-story", quote: "PRIVATE DRAFT TEST", name: "Draft participant", role: "", source: "draft-source", consentConfirmed: false, status: "draft" },
    ];
    doc.pages = [
      { id: "public-page", slug: "test-page", title: "Real test title", summary: "", body: "Real persisted body", status: "published" },
      { id: "private-page", slug: "private-page", title: "Private draft", summary: "", body: "NEVER EXPOSE THIS", status: "draft" },
    ];
    doc.menus.push({ id: "test-menu", label: "Real menu", parentId: null, href: "/trang/test-page", visible: true, feature: null });
    const saved = await invoke("put", "/admin/website", { revision: 0, document: doc });
    assert.equal(saved.data.revision, 1);
    const savedDraft = (await invoke("get", "/admin/website")).data.draft;
    assert.equal(savedDraft.pages[0].body, "Real persisted body");
    assert.equal(savedDraft.home.title, "Tiêu đề kiểm thử");
    assert.deepEqual(savedDraft.home.searchSuggestions, ["Thực tập AI", "Phân tích dữ liệu"]);
    assert.equal((await invoke("get", "/website")).data.document.pages.length, 0);
    assert.equal((await invoke("put", "/admin/website", { revision: 0, document: doc })).status, 409);
    assert.equal((await invoke("post", "/admin/website/publish", { revision: 0 })).status, 409);
    const published = await invoke("post", "/admin/website/publish", { revision: 1 });
    assert.equal(published.data.publishedRevision, 2);
    const publicView = await invoke("get", "/website");
    assert.equal(publicView.data.document.pages.length, 1);
    assert.equal(publicView.data.document.home.title, "Tiêu đề kiểm thử");
    assert.equal(publicView.data.document.home.subtitle, "Mô tả kiểm thử");
    assert.deepEqual(publicView.data.document.home.searchSuggestions, ["Thực tập AI", "Phân tích dữ liệu"]);
    assert.deepEqual(publicView.data.document.testimonials, [{
      id: "approved-story", quote: "Approved quote", name: "Public participant", role: "Student", status: "approved",
    }]);
    assert.equal(JSON.stringify(publicView.data).includes("NEVER EXPOSE THIS"), false);
    assert.equal(JSON.stringify(publicView.data).includes("PRIVATE DRAFT TEST"), false);
    assert.equal(JSON.stringify(publicView.data).includes("private-consent-record"), false);
    doc.pages[0].body = "Edited shared draft";
    await invoke("put", "/admin/website", { revision: 2, document: doc });
    assert.equal((await invoke("get", "/website")).data.document.pages[0].body, "Real persisted body");
    doc.pages[0].status = "archived";
    await invoke("put", "/admin/website", { revision: 3, document: doc });
    assert.equal((await invoke("post", "/admin/website/publish", { revision: 4 })).status, 400);
    doc.menus.find((menu: any) => menu.id === "test-menu").visible = false;
    await invoke("put", "/admin/website", { revision: 4, document: doc });
    assert.equal((await invoke("post", "/admin/website/publish", { revision: 5 })).status, 200);
    assert.equal((await invoke("get", "/website")).data.document.pages.length, 0);
    doc.pages = [];
    doc.menus = doc.menus.filter((menu: any) => menu.id !== "test-menu");
    await invoke("put", "/admin/website", { revision: 6, document: doc });
    assert.equal((await invoke("post", "/admin/website/publish", { revision: 7 })).status, 200);
  } finally {
    await db.delete(table).where(eq(table.id, key));
    await pool.end();
  }
});