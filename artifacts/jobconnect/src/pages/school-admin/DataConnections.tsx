import { useMemo, useRef, useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import {
  Activity, AlertCircle, Check, CheckCircle2, ChevronDown, ChevronUp, CircleDashed,
  CloudUpload, Database, FileSpreadsheet, Globe2, HardDrive, Loader2, MoreHorizontal,
  Plus, RefreshCw, Server, ShieldCheck, Trash2, Upload, Webhook, X, Zap,
} from "lucide-react";

type Method = "rest_api" | "webhook" | "sftp_csv" | "manual_upload";
type Status = "draft" | "connected" | "error";
type Group = "students" | "admissions" | "programs" | "enrollment";
type Connection = {
  id: string; schoolId?: string; name: string; method: Method; status: Status;
  endpoint?: string; host?: string; port?: number; path?: string; schedule?: string;
  syncGroups: Group[]; lastSyncAt?: string; lastError?: string;
};
type SyncRun = {
  id: string; connectionId: string; group: Group; source?: string; status: string;
  received?: number; created?: number; updated?: number; rejected?: number;
  errorSummary?: string; startedAt?: string; finishedAt?: string;
};

const GROUPS: { value: Group; label: string }[] = [
  { value: "students", label: "Sinh viên" }, { value: "admissions", label: "Tuyển sinh" },
  { value: "programs", label: "Ngành đào tạo" }, { value: "enrollment", label: "Nhập học" },
];
const METHODS: { value: Method; label: string; icon: typeof Globe2; hint: string }[] = [
  { value: "rest_api", label: "REST API", icon: Globe2, hint: "Đồng bộ từ API HTTPS của trường" },
  { value: "webhook", label: "Webhook", icon: Webhook, hint: "Nhận cập nhật thời gian thực từ SIS" },
  { value: "sftp_csv", label: "SFTP / CSV", icon: HardDrive, hint: "Lấy tệp CSV theo lịch định kỳ" },
  { value: "manual_upload", label: "Upload thủ công", icon: FileSpreadsheet, hint: "Tải CSV lên khi cần đồng bộ" },
];

async function api<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, { credentials: "include", headers: { "Content-Type": "application/json", ...(options?.headers ?? {}) }, ...options });
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: string } | null;
    throw new Error(body?.error || `Máy chủ trả lỗi ${response.status}. Vui lòng thử lại.`);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}
function formatTime(value?: string) {
  if (!value) return "Chưa có";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium", timeStyle: "short" }).format(date);
}
function methodMeta(method: Method) { return METHODS.find(item => item.value === method) ?? METHODS[0]; }
function groupLabel(group: Group) { return GROUPS.find(item => item.value === group)?.label ?? group; }
function statusMeta(status: Status) {
  return status === "connected"
    ? { label: "Đã kết nối", dot: "bg-emerald-500", text: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200" }
    : status === "error"
      ? { label: "Cần xử lý", dot: "bg-rose-500", text: "text-rose-700", bg: "bg-rose-50 border-rose-200" }
      : { label: "Bản nháp", dot: "bg-slate-400", text: "text-slate-600", bg: "bg-slate-50 border-slate-200" };
}

export default function DataConnections() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const { schoolId } = useSchoolAdminSchool();
  // The server refuses requests that do not name the school they are for.
  const forSchool = (url: string) => `${url}?schoolId=${schoolId}`;
  const queryKey = ["/api/school/data-connections", schoolId];
  const [showCreate, setShowCreate] = useState(false);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [syncGroup, setSyncGroup] = useState<Record<string, Group>>({});
  const [uploading, setUploading] = useState<string | null>(null);
  const fileRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const query = useQuery<{ connections: Connection[]; runs: SyncRun[] }>({
    queryKey,
    queryFn: () => api(forSchool("/api/school/data-connections")),
    enabled: schoolId > 0,
  });
  const invalidate = () => queryClient.invalidateQueries({ queryKey });
  const mutation = useMutation({
    mutationFn: ({ url, method = "POST", body }: { url: string; method?: string; body?: unknown }) =>
      api(forSchool(url), { method, body: body ? JSON.stringify(body) : undefined }),
    onSuccess: (_, variables) => {
      invalidate();
      if (variables.url.endsWith("/test")) toast({ title: "Kiểm tra thành công", description: "Kết nối đã sẵn sàng để đồng bộ." });
      else if (variables.url.endsWith("/sync")) toast({ title: "Đồng bộ hoàn tất", description: "Kết quả mới nhất đã được ghi vào lịch sử." });
      else if (variables.method === "DELETE") toast({ title: "Đã xóa kết nối" });
      else toast({ title: "Đã tạo kết nối", description: "Bạn có thể kiểm tra cấu hình ngay bây giờ." });
    },
    onError: (error) => toast({ title: "Không thể hoàn tất thao tác", description: error instanceof Error ? error.message : "Vui lòng thử lại." , variant: "destructive" }),
  });
  const connections = query.data?.connections ?? [];
  const runs = query.data?.runs ?? [];
  const connected = connections.filter(item => item.status === "connected").length;
  const failedRuns = runs.filter(item => item.status === "error" || item.status === "failed").length;
  const totalReceived = runs.reduce((sum, run) => sum + (run.received ?? 0), 0);
  const sortedRuns = useMemo(() => [...runs].sort((a, b) => new Date(b.startedAt ?? 0).getTime() - new Date(a.startedAt ?? 0).getTime()).slice(0, 8), [runs]);

  const handleDelete = (connection: Connection) => {
    if (window.confirm(`Xóa kết nối "${connection.name}"? Thao tác này không thể hoàn tác.`)) mutation.mutate({ url: `/api/school/data-connections/${connection.id}`, method: "DELETE" });
  };
  const handleSync = (connection: Connection, received?: number, source = "manual") => {
    const group = syncGroup[connection.id] ?? connection.syncGroups[0] ?? "students";
    mutation.mutate({ url: `/api/school/data-connections/${connection.id}/sync`, body: { group, source, ...(received === undefined ? {} : { received }) } });
  };
  const handleCsv = (connection: Connection, file?: File) => {
    if (!file) return;
    setUploading(connection.id);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "").trim();
      const rows = text ? text.split(/\r?\n/).filter(Boolean) : [];
      const received = Math.max(0, rows.length - 1);
      setUploading(null);
      handleSync(connection, received, "manual_csv");
      toast({ title: "Đã nhận tệp CSV", description: `Phát hiện ${received.toLocaleString("vi-VN")} dòng dữ liệu.` });
    };
    reader.onerror = () => { setUploading(null); toast({ title: "Không thể đọc tệp CSV", variant: "destructive" }); };
    reader.readAsText(file);
  };

  return (
    <SchoolAdminLayout>
      <div className="mx-auto max-w-[1320px] space-y-5 pb-10">
        <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em] text-teal-700">
              <Database className="h-3.5 w-3.5" /> Vận hành dữ liệu
            </div>
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">Kết nối dữ liệu trường học</h1>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">Thiết lập luồng dữ liệu tin cậy giữa hệ thống của trường và CareerConnect.</p>
          </div>
          <button data-testid="button-create-connection" onClick={() => setShowCreate(true)} className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-semibold text-white shadow-sm transition-all hover:-translate-y-0.5 hover:bg-teal-800 active:translate-y-0">
            <Plus className="h-4 w-4" /> Tạo kết nối
          </button>
        </header>

        {query.isLoading && <div data-testid="loading-connections" className="grid gap-3 md:grid-cols-3"><Skeleton /><Skeleton /><Skeleton /></div>}
        {query.isError && <div data-testid="error-connections" className="flex items-center justify-between rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><span className="flex items-center gap-2"><AlertCircle className="h-4 w-4" /> Không thể tải dữ liệu kết nối.</span><button data-testid="button-retry-connections" onClick={() => query.refetch()} className="font-semibold underline">Thử lại</button></div>}
        {!query.isLoading && !query.isError && (
          <>
            <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Metric label="Kết nối hoạt động" value={`${connected}/${connections.length}`} icon={<Activity className="h-4 w-4" />} accent="teal" />
              <Metric label="Bản ghi đã nhận" value={totalReceived.toLocaleString("vi-VN")} icon={<CloudUpload className="h-4 w-4" />} accent="indigo" />
              <Metric label="Lượt đồng bộ" value={runs.length.toString()} icon={<RefreshCw className="h-4 w-4" />} accent="amber" />
              <Metric label="Cần xử lý" value={failedRuns.toString()} icon={<AlertCircle className="h-4 w-4" />} accent={failedRuns ? "rose" : "slate"} />
            </section>
            <div className="grid gap-5 xl:grid-cols-[minmax(0,1.45fr)_minmax(360px,.8fr)]">
              <section className="min-w-0 space-y-3">
                <div className="flex items-center justify-between"><div><h2 className="font-display text-lg font-bold text-slate-900">Luồng dữ liệu</h2><p className="text-xs text-slate-500">Cấu hình, kiểm tra và vận hành từng nguồn độc lập.</p></div><span data-testid="text-connection-count" className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-700">{connections.length} kết nối</span></div>
                {connections.length === 0 ? <EmptyState onCreate={() => setShowCreate(true)} /> : connections.map(connection => (
                  <ConnectionCard key={connection.id} connection={connection} runs={runs.filter(run => run.connectionId === connection.id)} expanded={expanded === connection.id} onToggle={() => setExpanded(expanded === connection.id ? null : connection.id)} selectedGroup={syncGroup[connection.id] ?? connection.syncGroups[0] ?? "students"} onGroup={(group) => setSyncGroup(prev => ({ ...prev, [connection.id]: group }))} onTest={() => mutation.mutate({ url: `/api/school/data-connections/${connection.id}/test` })} onSync={() => handleSync(connection)} onDelete={() => handleDelete(connection)} onUpload={() => fileRefs.current[connection.id]?.click()} uploading={uploading === connection.id} pending={mutation.isPending} fileRef={(node) => { fileRefs.current[connection.id] = node; }} onFile={(file) => handleCsv(connection, file)} />
                ))}
              </section>
              <RecentRuns runs={sortedRuns} />
            </div>
          </>
        )}
      </div>
      {showCreate && <CreateDialog pending={mutation.isPending} onClose={() => setShowCreate(false)} onCreate={(body) => { mutation.mutate({ url: "/api/school/data-connections", body }); setShowCreate(false); }} />}
    </SchoolAdminLayout>
  );
}

function Metric({ label, value, icon, accent }: { label: string; value: string; icon: ReactNode; accent: string }) {
  const colors: Record<string, string> = { teal: "bg-teal-50 text-teal-700", indigo: "bg-indigo-50 text-indigo-700", amber: "bg-amber-50 text-amber-700", rose: "bg-rose-50 text-rose-700", slate: "bg-slate-100 text-slate-600" };
  return <div data-testid={`metric-${label.toLowerCase().replaceAll(" ", "-")}`} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,.025)]"><div className={`mb-3 flex h-8 w-8 items-center justify-center rounded-lg ${colors[accent]}`}>{icon}</div><p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">{label}</p><p className="mt-1 text-xl font-bold text-slate-900">{value}</p></div>;
}

function ConnectionCard({ connection, runs, expanded, onToggle, selectedGroup, onGroup, onTest, onSync, onDelete, onUpload, uploading, pending, fileRef, onFile }: { connection: Connection; runs: SyncRun[]; expanded: boolean; onToggle: () => void; selectedGroup: Group; onGroup: (value: Group) => void; onTest: () => void; onSync: () => void; onDelete: () => void; onUpload: () => void; uploading: boolean; pending: boolean; fileRef: (node: HTMLInputElement | null) => void; onFile: (file?: File) => void }) {
  const meta = statusMeta(connection.status); const method = methodMeta(connection.method); const MethodIcon = method.icon;
  return <article data-testid={`card-connection-${connection.id}`} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-[0_2px_10px_rgba(15,23,42,.025)] transition-shadow hover:shadow-[0_8px_24px_rgba(15,23,42,.07)]">
    <div className="p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700"><MethodIcon className="h-5 w-5" /></div>
        <div className="min-w-0 flex-1"><div className="flex flex-wrap items-center gap-2"><h3 data-testid={`text-connection-name-${connection.id}`} className="font-display font-bold text-slate-900">{connection.name}</h3><span className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${meta.bg} ${meta.text}`}><span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />{meta.label}</span></div><p className="mt-1 text-xs text-slate-500">{method.label} <span className="text-slate-300">·</span> {connection.schedule === "manual" ? "Thủ công" : connection.schedule || "Khi yêu cầu"} <span className="text-slate-300">·</span> Đồng bộ gần nhất {formatTime(connection.lastSyncAt)}</p></div>
        <button data-testid={`button-menu-connection-${connection.id}`} aria-label="Toggle connection details" onClick={onToggle} className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700">{expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}</button>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-1.5">{connection.syncGroups.map(group => <span key={group} className="rounded-md bg-slate-100 px-2 py-1 text-[11px] font-medium text-slate-600">{groupLabel(group)}</span>)}</div>
      {connection.lastError && <div data-testid={`status-error-${connection.id}`} className="mt-3 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{connection.lastError}</div>}
      <div className="mt-4 flex flex-col gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:items-center">
        <select data-testid={`select-sync-group-${connection.id}`} value={selectedGroup} onChange={event => onGroup(event.target.value as Group)} className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100">{connection.syncGroups.map(group => <option key={group} value={group}>{groupLabel(group)}</option>)}</select>
        <button data-testid={`button-run-sync-${connection.id}`} onClick={onSync} disabled={pending} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 text-xs font-semibold text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60"><RefreshCw className={`h-3.5 w-3.5 ${pending ? "animate-spin" : ""}`} />Đồng bộ</button>
        <button data-testid={`button-test-connection-${connection.id}`} onClick={onTest} disabled={pending} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-60"><ShieldCheck className="h-3.5 w-3.5" />Kiểm tra</button>
        <div className="flex-1" />
        <input ref={fileRef} data-testid={`input-csv-${connection.id}`} type="file" accept=".csv,text/csv" className="hidden" onChange={event => { onFile(event.target.files?.[0]); event.currentTarget.value = ""; }} />
        <button data-testid={`button-upload-csv-${connection.id}`} onClick={onUpload} disabled={uploading} className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 text-xs font-semibold text-teal-800 transition-colors hover:bg-teal-100 disabled:opacity-60">{uploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}Upload CSV</button>
        <button data-testid={`button-delete-connection-${connection.id}`} onClick={onDelete} className="inline-flex h-9 items-center justify-center rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600" aria-label={`Delete ${connection.name}`}><Trash2 className="h-4 w-4" /></button>
      </div>
    </div>
    {expanded && <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-4 sm:px-5"><div className="grid gap-3 text-xs sm:grid-cols-2"><Detail label="Endpoint" value={connection.endpoint || connection.host || "Chưa cấu hình"} /><Detail label="Đường dẫn / cổng" value={[connection.path, connection.port].filter(Boolean).join(" · ") || "Chưa cấu hình"} /><Detail label="Lượt gần đây" value={`${runs.length} lượt`} /><Detail label="Mã kết nối" value={connection.id} mono /></div>{runs.length > 0 && <div className="mt-4 border-t border-slate-200 pt-3"><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400">Lần đồng bộ mới nhất</p><RunRow run={runs[0]} compact /></div>}</div>}
  </article>;
}

function Detail({ label, value, mono }: { label: string; value: string; mono?: boolean }) { return <div><p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{label}</p><p className={`mt-1 truncate text-slate-700 ${mono ? "font-mono text-[11px]" : "font-medium"}`}>{value}</p></div>; }
function RecentRuns({ runs }: { runs: SyncRun[] }) {
  return <section className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-[0_2px_10px_rgba(15,23,42,.025)]"><div className="flex items-center justify-between border-b border-slate-100 px-4 py-4"><div><h2 className="font-display font-bold text-slate-900">Lịch sử đồng bộ</h2><p className="mt-0.5 text-xs text-slate-500">Theo dõi các hoạt động nhận dữ liệu gần nhất.</p></div><Activity className="h-4 w-4 text-teal-600" /></div>{runs.length === 0 ? <div data-testid="empty-runs" className="px-4 py-12 text-center"><CircleDashed className="mx-auto h-7 w-7 text-slate-300" /><p className="mt-2 text-sm font-semibold text-slate-600">Chưa có lượt đồng bộ</p><p className="mt-1 text-xs text-slate-400">Chạy đồng bộ để xem kết quả tại đây.</p></div> : <div className="divide-y divide-slate-100">{runs.map(run => <RunRow key={run.id} run={run} />)}</div>}</section>;
}
function RunRow({ run, compact }: { run: SyncRun; compact?: boolean }) {
  const good = run.status === "success" || run.status === "completed" || run.status === "connected";
  const source = run.source === "setup_validation" ? "kiểm tra thiết lập" : run.source || "hệ thống";
  return <div data-testid={`row-sync-run-${run.id}`} className={`flex items-start gap-3 ${compact ? "py-1" : "px-4 py-3.5"}`}><div className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${good ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"}`}>{good ? <Check className="h-3.5 w-3.5" /> : <AlertCircle className="h-3.5 w-3.5" />}</div><div className="min-w-0 flex-1"><div className="flex items-center justify-between gap-2"><p className="truncate text-xs font-semibold text-slate-700">{groupLabel(run.group)} <span className="font-normal text-slate-400">· {source}</span></p><span className={`text-[10px] font-semibold uppercase ${good ? "text-emerald-600" : "text-rose-600"}`}>{good ? "Thành công" : "Lỗi"}</span></div><p className="mt-1 text-[11px] text-slate-400">{formatTime(run.startedAt)} <span className="text-slate-300">·</span> {(run.received ?? 0).toLocaleString("vi-VN")} đã nhận <span className="text-slate-300">·</span> {(run.rejected ?? 0).toLocaleString("vi-VN")} bị từ chối</p>{run.errorSummary && <p className="mt-1 truncate text-[11px] text-rose-600">{run.errorSummary}</p>}</div></div>;
}
function EmptyState({ onCreate }: { onCreate: () => void }) { return <div data-testid="empty-connections" className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-14 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-700"><Server className="h-6 w-6" /></div><h3 className="mt-4 font-display font-bold text-slate-900">Chưa có kết nối dữ liệu</h3><p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">Bắt đầu với hệ thống quản lý dữ liệu sinh viên hoặc tuyển sinh của trường.</p><button data-testid="button-empty-create-connection" onClick={onCreate} className="mt-5 inline-flex h-9 items-center gap-2 rounded-lg bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800"><Plus className="h-3.5 w-3.5" /> Tạo kết nối đầu tiên</button></div>; }
function Skeleton() { return <div className="h-28 animate-pulse rounded-2xl border border-slate-200 bg-slate-100/70" />; }

function CreateDialog({ onClose, onCreate, pending }: { onClose: () => void; onCreate: (body: Record<string, unknown>) => void; pending: boolean }) {
  const [name, setName] = useState(""); const [method, setMethod] = useState<Method>("rest_api"); const [endpoint, setEndpoint] = useState(""); const [host, setHost] = useState(""); const [port, setPort] = useState(""); const [path, setPath] = useState(""); const [schedule, setSchedule] = useState("manual"); const [groups, setGroups] = useState<Group[]>(["students"]);
  const toggle = (group: Group) => setGroups(current => current.includes(group) ? current.filter(item => item !== group) : [...current, group]);
  const submit = (event: FormEvent) => { event.preventDefault(); if (!name.trim() || groups.length === 0) return; onCreate({ name: name.trim(), method, ...(endpoint ? { endpoint } : {}), ...(host ? { host } : {}), ...(port ? { port: Number(port) } : {}), ...(path ? { path } : {}), schedule, syncGroups: groups }); };
  return <div data-testid="dialog-create-connection" className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"><form onSubmit={submit} className="max-h-[92dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-3xl sm:p-6"><div className="flex items-start justify-between"><div><p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal-700">Luồng dữ liệu mới</p><h2 className="mt-1 font-display text-xl font-bold text-slate-900">Thêm kết nối dữ liệu</h2><p className="mt-1 text-xs text-slate-500">Cổng không yêu cầu hoặc lưu mật khẩu, token trong cấu hình này.</p></div><button type="button" data-testid="button-close-create-connection" onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X className="h-5 w-5" /></button></div>
    <label className="mt-5 block text-xs font-semibold text-slate-700">Tên kết nối<input data-testid="input-connection-name" required value={name} onChange={e => setName(e.target.value)} placeholder="Hệ thống quản lý sinh viên" className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100" /></label>
    <fieldset className="mt-5"><legend className="text-xs font-semibold text-slate-700">Phương thức kết nối</legend><div className="mt-2 grid grid-cols-2 gap-2">{METHODS.map(item => { const Icon = item.icon; return <button type="button" data-testid={`button-method-${item.value}`} key={item.value} onClick={() => setMethod(item.value)} className={`flex items-start gap-2 rounded-xl border p-3 text-left transition-colors ${method === item.value ? "border-teal-500 bg-teal-50 ring-1 ring-teal-500" : "border-slate-200 hover:border-slate-300"}`}><Icon className={`mt-0.5 h-4 w-4 ${method === item.value ? "text-teal-700" : "text-slate-400"}`} /><span><span className="block text-xs font-semibold text-slate-800">{item.label}</span><span className="mt-0.5 block text-[10px] leading-tight text-slate-500">{item.hint}</span></span></button>; })}</div></fieldset>
    {method === "rest_api" || method === "webhook" ? <Field label={method === "webhook" ? "Webhook endpoint" : "HTTPS endpoint"} testId="input-endpoint" value={endpoint} onChange={setEndpoint} placeholder="https://sis.example.edu/data" /> : null}
    {method === "sftp_csv" ? <div className="mt-4 grid grid-cols-[1fr_100px] gap-3"><Field label="SFTP host" testId="input-host" value={host} onChange={setHost} placeholder="sftp.example.edu" /><Field label="Port" testId="input-port" value={port} onChange={setPort} placeholder="22" /></div> : null}
    {method === "sftp_csv" ? <Field label="CSV path" testId="input-path" value={path} onChange={setPath} placeholder="/exports/students.csv" /> : null}
    <div className="mt-4 grid gap-4 sm:grid-cols-2"><label className="block text-xs font-semibold text-slate-700">Lịch đồng bộ<select data-testid="select-schedule" value={schedule} onChange={e => setSchedule(e.target.value)} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm outline-none focus:border-teal-500"><option value="manual">Khi yêu cầu</option><option value="hourly">Mỗi giờ</option><option value="six_hours">Mỗi 6 giờ</option><option value="daily_0200">Hằng ngày lúc 02:00</option></select></label><fieldset><legend className="text-xs font-semibold text-slate-700">Nhóm dữ liệu đồng bộ</legend><div className="mt-2 flex flex-wrap gap-1.5">{GROUPS.map(group => <button type="button" data-testid={`button-group-${group.value}`} key={group.value} onClick={() => toggle(group.value)} className={`rounded-md border px-2 py-1.5 text-[11px] font-semibold ${groups.includes(group.value) ? "border-teal-500 bg-teal-50 text-teal-700" : "border-slate-200 text-slate-500"}`}>{group.label}</button>)}</div></fieldset></div>
    <div className="mt-6 flex justify-end gap-2 border-t border-slate-100 pt-4"><button type="button" data-testid="button-cancel-create-connection" onClick={onClose} className="h-10 rounded-lg px-3.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Hủy</button><button data-testid="button-submit-create-connection" disabled={pending || !name.trim() || groups.length === 0} className="inline-flex h-10 items-center gap-2 rounded-lg bg-teal-700 px-4 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50">{pending && <Loader2 className="h-4 w-4 animate-spin" />}Tạo kết nối</button></div>
  </form></div>;
}
function Field({ label, value, onChange, placeholder, testId }: { label: string; value: string; onChange: (value: string) => void; placeholder: string; testId: string }) { return <label className="mt-4 block text-xs font-semibold text-slate-700">{label}<input data-testid={testId} value={value} onChange={e => onChange(e.target.value)} placeholder={placeholder} className="mt-1.5 h-10 w-full rounded-lg border border-slate-200 px-3 text-sm outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-100" /></label>; }