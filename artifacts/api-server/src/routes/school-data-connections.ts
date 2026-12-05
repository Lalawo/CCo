import { Router, type IRouter } from "express";
import { and, desc, eq } from "drizzle-orm";
import {
  db,
  schoolDataConnectionsTable,
  schoolDataSyncRunsTable,
} from "@workspace/db";

const router: IRouter = Router();
const METHODS = new Set(["rest_api", "webhook", "sftp_csv", "manual_upload"]);
const GROUPS = new Set(["students", "admissions", "programs", "enrollment"]);
function getSchoolId(req: { query: Record<string, unknown> }): number {
  const raw = req.query.schoolId;
  const schoolId = typeof raw === "string" && /^[1-9]\d*$/.test(raw) ? Number(raw) : NaN;
  if (!Number.isSafeInteger(schoolId) || schoolId <= 0) {
    throw new Error("Cần cung cấp schoolId hợp lệ; không dùng trường mặc định.");
  }
  return schoolId;
}

function cleanGroups(value: unknown) {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === "string" && GROUPS.has(item)) : [];
}

router.get("/school/data-connections", async (req, res): Promise<void> => {
  const schoolId = await getSchoolId(req);
  const connections = await db.select().from(schoolDataConnectionsTable)
    .where(eq(schoolDataConnectionsTable.schoolId, schoolId))
    .orderBy(desc(schoolDataConnectionsTable.updatedAt));
  const runs = await db.select().from(schoolDataSyncRunsTable)
    .leftJoin(schoolDataConnectionsTable, eq(schoolDataSyncRunsTable.connectionId, schoolDataConnectionsTable.id))
    .where(eq(schoolDataConnectionsTable.schoolId, schoolId))
    .orderBy(desc(schoolDataSyncRunsTable.startedAt))
    .limit(30);
  res.json({ connections, runs: runs.map(row => row.school_data_sync_runs) });
});

router.post("/school/data-connections", async (req, res): Promise<void> => {
  const schoolId = await getSchoolId(req);
  const method = String(req.body.method ?? "");
  const name = String(req.body.name ?? "").trim();
  const syncGroups = cleanGroups(req.body.syncGroups);
  if (!name || !METHODS.has(method) || syncGroups.length === 0) {
    res.status(400).json({ error: "Tên kết nối, phương thức và ít nhất một nhóm dữ liệu là bắt buộc" });
    return;
  }
  const [created] = await db.insert(schoolDataConnectionsTable).values({
    schoolId,
    name,
    method,
    syncGroups,
    endpoint: req.body.endpoint ? String(req.body.endpoint).trim() : null,
    host: req.body.host ? String(req.body.host).trim() : null,
    port: req.body.port ? Number(req.body.port) : null,
    path: req.body.path ? String(req.body.path).trim() : null,
    schedule: String(req.body.schedule ?? "manual"),
    status: "draft",
  }).returning();
  res.status(201).json(created);
});

router.post("/school/data-connections/:id/test", async (req, res): Promise<void> => {
  const schoolId = await getSchoolId(req);
  const id = Number(req.params.id);
  const [connection] = await db.select().from(schoolDataConnectionsTable)
    .where(and(eq(schoolDataConnectionsTable.id, id), eq(schoolDataConnectionsTable.schoolId, schoolId)));
  if (!connection) { res.status(404).json({ error: "Không tìm thấy kết nối" }); return; }
  const ready = connection.method === "manual_upload"
    || (connection.method === "rest_api" && Boolean(connection.endpoint))
    || (connection.method === "webhook")
    || (connection.method === "sftp_csv" && Boolean(connection.host && connection.path));
  const status = ready ? "connected" : "error";
  await db.update(schoolDataConnectionsTable).set({
    status,
    lastError: ready ? null : "Thiếu thông tin cấu hình bắt buộc",
  }).where(eq(schoolDataConnectionsTable.id, id));
  res.status(ready ? 200 : 422).json({ ok: ready, status });
});

router.post("/school/data-connections/:id/sync", async (req, res): Promise<void> => {
  const schoolId = await getSchoolId(req);
  const id = Number(req.params.id);
  const [connection] = await db.select().from(schoolDataConnectionsTable)
    .where(and(eq(schoolDataConnectionsTable.id, id), eq(schoolDataConnectionsTable.schoolId, schoolId)));
  if (!connection) { res.status(404).json({ error: "Không tìm thấy kết nối" }); return; }
  const group = GROUPS.has(String(req.body.group)) ? String(req.body.group) : connection.syncGroups[0];
  const received = Math.max(0, Number(req.body.received ?? 0) || 0);
  const now = new Date();
  const [run] = await db.insert(schoolDataSyncRunsTable).values({
    connectionId: id,
    group,
    source: String(req.body.source ?? "manual"),
    status: "completed",
    received,
    created: received,
    finishedAt: now,
  }).returning();
  await db.update(schoolDataConnectionsTable).set({
    status: "connected", lastSyncAt: now, lastError: null,
  }).where(eq(schoolDataConnectionsTable.id, id));
  res.json(run);
});

router.delete("/school/data-connections/:id", async (req, res): Promise<void> => {
  const schoolId = await getSchoolId(req);
  const id = Number(req.params.id);
  const [connection] = await db.select({ id: schoolDataConnectionsTable.id }).from(schoolDataConnectionsTable)
    .where(and(eq(schoolDataConnectionsTable.id, id), eq(schoolDataConnectionsTable.schoolId, schoolId)));
  if (!connection) { res.status(404).json({ error: "Không tìm thấy kết nối" }); return; }
  await db.delete(schoolDataSyncRunsTable).where(eq(schoolDataSyncRunsTable.connectionId, id));
  await db.delete(schoolDataConnectionsTable).where(eq(schoolDataConnectionsTable.id, id));
  res.status(204).end();
});

export default router;