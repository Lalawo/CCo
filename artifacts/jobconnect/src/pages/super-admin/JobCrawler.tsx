import { useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2, CalendarClock, Check, CheckCheck, Clock3, Database, ExternalLink, Hourglass, Loader2, Play, Plus, RefreshCw, Settings2, Square, Trash2, Wand2, X,
} from "lucide-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { Empty, ErrorNote, Field, formatSalary, inputClass, Logo, PageTitle, Spinner } from "@/recruitment/shared";

type Source = {
  key: string; name: string; baseUrl: string; listingUrl: string; enabled: boolean;
  policyStatus: "allowed" | "restricted"; policyNote: string; maxJobs: number; lastRunAt: string | null;
};
type Run = {
  id: number; sourceKey: string; status: string; trigger: "manual" | "schedule"; batchLimit: number; stopRequested: boolean;
  scanned: number; imported: number; approved: number; duplicates: number; skipped: number; failed: number; enriched: number; logos: number; error: string | null; startedAt: string;
};
type Schedule = { scheduleEnabled: boolean; frequency: string; runHour: number; runMinute: number; weekday: number; monthDay: number };
type AutoApproval = {
  autoApprove: boolean; autoMinDescription: number; autoRequireCompany: boolean; autoRequireProvince: boolean; autoRequireIndustry: boolean; autoBlockedKeywords: string[];
};
type Pending = {
  jobId: number; title: string; companyName: string | null; companyLogo: string | null; location: string; salaryMin: number | null; salaryMax: number | null; expiresAt: string | null;
  sourceKey: string; sourceUrl: string; importedAt: string; problems: string[];
};
type Dashboard = {
  sources: Source[]; runs: Run[]; settings: Schedule & AutoApproval & { nextRunAt: string | null; lastScheduledAt: string | null };
  pending: { total: number; eligible: number; items: Pending[] };
  dataset: { jobs: number; companies: number }; adaptiveRate: { delayMs: number; tier: string };
};
type Config = Schedule & { sources: { key: string; enabled: boolean; maxJobs: number }[] };

const FREQUENCIES = [["every_6h", "Mỗi 6 giờ"], ["every_12h", "Mỗi 12 giờ"], ["daily", "Hàng ngày"], ["weekly", "Hàng tuần"], ["monthly", "Hàng tháng"]];
const WEEKDAYS = ["Thứ Hai", "Thứ Ba", "Thứ Tư", "Thứ Năm", "Thứ Sáu", "Thứ Bảy", "Chủ nhật"];
const PROBLEMS: Record<string, string> = {
  short_description: "Mô tả quá ngắn", company: "Thiếu tên công ty", province: "Không rõ tỉnh thành", industry: "Không rõ ngành nghề", keyword: "Có từ khóa cảnh báo", expired: "Đã hết hạn nộp",
};
const RUN_STATUS: Record<string, [label: string, style: string]> = {
  running: ["Đang chạy", "bg-blue-50 text-blue-700"], completed: ["Hoàn tất", "bg-emerald-50 text-emerald-700"],
  stopped: ["Đã dừng", "bg-slate-100 text-slate-600"], failed: ["Lỗi", "bg-red-50 text-red-700"],
};
const card = "rounded-2xl border border-slate-200 bg-white";
const num = (n: number) => n.toLocaleString("vi-VN");
// The schedule is in Vietnam time, so every time here is too, wherever the admin is.
const time = (iso: string) => new Date(iso).toLocaleString("vi-VN", { dateStyle: "short", timeStyle: "short", timeZone: "Asia/Ho_Chi_Minh" });

async function send<T = unknown>(path: string, method = "GET", body?: unknown): Promise<T> {
  const response = await fetch(`/api/admin/job-crawler${path}`, { method, headers: { "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Không thể thực hiện yêu cầu.");
  return data;
}

export default function JobCrawler() {
  const client = useQueryClient();
  const { toast } = useToast();
  const board = useQuery({
    queryKey: ["job-crawler"], queryFn: () => send<Dashboard>(""), retry: false,
    refetchInterval: (q) => (q.state.data?.runs.some((r) => r.status === "running") ? 15_000 : 60_000),
  });
  const action = useMutation({
    mutationFn: (work: () => Promise<string>) => work(),
    onSuccess: (title) => toast({ title }),
    onError: (error: Error) => toast({ title: "Chưa thực hiện được", description: error.message, variant: "destructive" }),
    onSettled: () => client.invalidateQueries({ queryKey: ["job-crawler"] }),
  });
  const act: Act = (work, done) => action.mutate(work, { onSuccess: done });

  const data = board.data;
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-6xl">
        <PageTitle title="Thu thập tin" subtitle="Lấy tin công khai từ các trang bạn chọn, chống trùng, rồi duyệt trước khi đăng."
          actions={<Button variant="outline" onClick={() => board.refetch()} disabled={board.isFetching}><RefreshCw className={`mr-1 h-4 w-4 ${board.isFetching ? "animate-spin" : ""}`} />Làm mới</Button>} />
        {!data ? (board.isLoading ? <Spinner /> : <ErrorNote error={board.error} onRetry={() => board.refetch()} />) : (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
              <Stat icon={Hourglass} label="Tin chờ duyệt" value={num(data.pending.total)} />
              <Stat icon={CalendarClock} label="Lần chạy định kỳ tới" value={data.settings.nextRunAt ? time(data.settings.nextRunAt) : "Chưa bật"} />
              <Stat icon={Database} label="Tin tuyển dụng hiện có" value={num(data.dataset.jobs)} />
              <Stat icon={Building2} label="Doanh nghiệp hiện có" value={num(data.dataset.companies)} />
            </div>
            <ConfigCard data={data} act={act} busy={action.isPending} />
            <ReviewCard data={data} act={act} busy={action.isPending} />
            <HistoryCard data={data} />
          </div>
        )}
      </div>
    </SuperAdminLayout>
  );
}

type Act = (work: () => Promise<string>, done?: () => void) => void;
type Section = { data: Dashboard; act: Act; busy: boolean };

function Stat({ icon: Icon, label, value }: { icon: typeof Clock3; label: string; value: string }) {
  return (
    <div className={`${card} p-4`}>
      <Icon className="mb-2 h-5 w-5 text-slate-400" />
      <div className="text-xl font-bold tabular-nums text-slate-900">{value}</div>
      <div className="mt-0.5 text-xs text-slate-500">{label}</div>
    </div>
  );
}

// ── Sites and schedule ───────────────────────────────────────────────────────
function ConfigCard({ data, act, busy }: Section) {
  const { settings: s, sources } = data;
  const saved: Config = {
    scheduleEnabled: s.scheduleEnabled, frequency: s.frequency, runHour: s.runHour, runMinute: s.runMinute, weekday: s.weekday, monthDay: s.monthDay,
    sources: sources.map(({ key, enabled, maxJobs }) => ({ key, enabled, maxJobs })),
  };
  /** Only what the admin changed, so a background refresh never throws away their edits. */
  const [edits, setEdits] = useState<Partial<Schedule>>({});
  const [siteEdits, setSiteEdits] = useState<Record<string, { enabled?: boolean; maxJobs?: number }>>({});
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState<Source | null>(null);
  const draft: Config = { ...saved, ...edits, sources: saved.sources.map((x) => ({ ...x, ...siteEdits[x.key] })) };
  const dirty = JSON.stringify(draft) !== JSON.stringify(saved);
  const picked = draft.sources.filter((x) => x.enabled).length;
  const set = (v: Partial<Schedule>) => setEdits((e) => ({ ...e, ...v }));
  const setSite = (key: string, v: { enabled?: boolean; maxJobs?: number }) => setSiteEdits((e) => ({ ...e, [key]: { ...e[key], ...v } }));
  const save = () => send("/config", "PUT", draft);
  const clear = () => { setEdits({}); setSiteEdits({}); };

  return (
    <section className={card}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-5">
        <div>
          <h2 className="font-bold text-slate-900">Trang web thu thập</h2>
          <p className="mt-1 text-sm text-slate-500">Đánh dấu các trang muốn lấy tin. Tin đã lấy rồi sẽ không lấy lại.</p>
        </div>
        <Button variant="outline" onClick={() => setAdding(true)}><Plus className="mr-1 h-4 w-4" />Thêm trang web</Button>
      </header>

      <ul className="divide-y divide-slate-100">
        {sources.map((source) => {
          const values = draft.sources.find((x) => x.key === source.key)!;
          const locked = source.policyStatus !== "allowed";
          const run = data.runs.find((r) => r.sourceKey === source.key && r.status === "running");
          return (
            <li key={source.key} className="flex flex-col gap-3 p-5 md:flex-row md:items-center">
              <label className="flex min-w-0 flex-1 items-start gap-3">
                <Checkbox className="mt-1" checked={values.enabled} disabled={locked} onCheckedChange={(on) => setSite(source.key, { enabled: on === true })} />
                <span className="min-w-0">
                  <span className="font-semibold text-slate-900">{source.name}</span>
                  {locked && <span className="ml-2 rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">Đang khóa</span>}
                  <a href={source.listingUrl} target="_blank" rel="noreferrer" className="block truncate text-xs text-blue-700 hover:underline">{source.listingUrl}</a>
                  <span className="mt-1 block text-xs text-slate-500">{source.policyNote}</span>
                </span>
              </label>
              <div className="flex flex-wrap items-center gap-2 pl-7 md:pl-0">
                {!locked && <>
                  <label className="flex items-center gap-2 text-xs text-slate-500">Tối đa mỗi lượt
                    <input type="number" min={1} max={10000} className={`${inputClass} !w-24`} value={values.maxJobs || ""} onChange={(e) => setSite(source.key, { maxJobs: Number(e.target.value) })} />
                  </label>
                  {run ? (
                    <Button variant="outline" disabled={busy || run.stopRequested} onClick={() => act(async () => { await send(`/sources/${encodeURIComponent(source.key)}/stop`, "POST"); return `Đang dừng ${source.name}`; })}>
                      {run.stopRequested ? <Loader2 className="mr-1 h-4 w-4 animate-spin" /> : <Square className="mr-1 h-4 w-4" />}{run.stopRequested ? "Đang dừng" : `Dừng (${num(run.imported)} tin mới)`}
                    </Button>
                  ) : (
                    <Button variant="outline" disabled={busy || dirty} title={dirty ? "Lưu cấu hình trước khi chạy" : undefined}
                      onClick={() => act(async () => { await send(`/sources/${encodeURIComponent(source.key)}/run`, "POST"); return `Đã bắt đầu thu thập ${source.name}`; })}>
                      <Play className="mr-1 h-4 w-4" />Chạy
                    </Button>
                  )}
                </>}
                <Button variant="outline" className="text-red-600 hover:text-red-700" aria-label={`Xóa ${source.name}`} disabled={busy} onClick={() => setRemoving(source)}><Trash2 className="mr-1 h-4 w-4" />Xóa</Button>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="border-t border-slate-100 p-5">
        <label className="flex items-center gap-3">
          <Switch checked={draft.scheduleEnabled} onCheckedChange={(on) => set({ scheduleEnabled: on })} />
          <span className="font-bold text-slate-900">Chạy định kỳ</span>
        </label>
        <p className="mt-1 text-sm text-slate-500">Hệ thống tự thu thập từ {picked} trang đã chọn theo lịch dưới đây (giờ Việt Nam).</p>
        {draft.scheduleEnabled && (
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            <Field label="Tần suất">
              <select className={inputClass} value={draft.frequency} onChange={(e) => set({ frequency: e.target.value })}>
                {FREQUENCIES.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </Field>
            {draft.frequency === "weekly" && (
              <Field label="Vào ngày">
                <select className={inputClass} value={draft.weekday} onChange={(e) => set({ weekday: Number(e.target.value) })}>
                  {WEEKDAYS.map((label, i) => <option key={label} value={i + 1}>{label}</option>)}
                </select>
              </Field>
            )}
            {draft.frequency === "monthly" && (
              <Field label="Vào ngày">
                <select className={inputClass} value={draft.monthDay} onChange={(e) => set({ monthDay: Number(e.target.value) })}>
                  {Array.from({ length: 28 }, (_, i) => <option key={i} value={i + 1}>Ngày {i + 1}</option>)}
                </select>
              </Field>
            )}
            <Field label={draft.frequency.startsWith("every") ? "Tính từ lúc" : "Lúc"}>
              <input type="time" required className={inputClass} value={`${String(draft.runHour).padStart(2, "0")}:${String(draft.runMinute).padStart(2, "0")}`}
                onChange={(e) => { const [h, m] = e.target.value.split(":").map(Number); if (h !== undefined && m !== undefined) set({ runHour: h, runMinute: m }); }} />
            </Field>
          </div>
        )}
      </div>

      <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 p-5">
        <p className="mr-auto text-sm text-slate-500">
          {dirty ? "Có thay đổi chưa lưu." : s.nextRunAt ? `Lần chạy tới: ${time(s.nextRunAt)}.` : "Lịch định kỳ đang tắt."}
        </p>
        <Button variant="outline" disabled={busy || !picked} onClick={() => act(async () => {
          if (dirty) { await save(); clear(); }
          const { started, problems } = await send<{ started: string[]; problems: string[] }>("/run", "POST");
          if (!started.length) throw new Error(problems.join(" "));
          return `Đã bắt đầu thu thập ${started.join(", ")}`;
        })}><Play className="mr-1 h-4 w-4" />Chạy ngay {picked} trang đã chọn</Button>
        <Button disabled={busy || !dirty} onClick={() => act(async () => { await save(); return "Đã lưu cấu hình"; }, clear)}>Lưu cấu hình</Button>
      </footer>

      {adding && <AddSourceDialog act={act} busy={busy} close={() => setAdding(false)} />}
      {removing && (
        <Confirm title={`Xóa ${removing.name}?`} text={removing.policyStatus === "allowed" ? "Trang này sẽ không được thu thập nữa. Các tin đã lấy vẫn được giữ. Muốn dùng lại, bấm Thêm trang web và nhập địa chỉ của trang." : "Trang này sẽ không còn trong danh sách. Trang đang khóa nên không thêm lại được từ màn hình này."} close={() => setRemoving(null)}>
          <Button variant="destructive" disabled={busy} onClick={() => act(async () => { await send(`/sources/${encodeURIComponent(removing.key)}`, "DELETE"); return `Đã xóa ${removing.name}`; }, () => setRemoving(null))}>Xóa trang</Button>
        </Confirm>
      )}
    </section>
  );
}

function AddSourceDialog({ act, busy, close }: { act: Act; busy: boolean; close: () => void }) {
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Thêm trang web</DialogTitle>
          <DialogDescription>Hệ thống đọc thử vài tin trước khi thêm. Trang cần có dữ liệu tuyển dụng chuẩn (JobPosting) như khi hiện trên Google Việc làm.</DialogDescription>
        </DialogHeader>
        <form id="add-source" className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          act(async () => { const { source, sampleTitle } = await send<{ source: Source; sampleTitle: string | null }>("/sources", "POST", { name, url }); return sampleTitle ? `Đã thêm ${source.name}. Tin đọc thử: ${sampleTitle}` : `Đã khôi phục ${source.name}`; }, close);
        }}>
          <Field label="Tên trang" required><input className={inputClass} required maxLength={100} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Địa chỉ trang danh sách việc làm hoặc sitemap" required hint="Ví dụ: https://tenmien.vn/tuyen-dung hoặc https://tenmien.vn/sitemap-viec-lam.xml">
            <input className={inputClass} required maxLength={2000} value={url} onChange={(e) => setUrl(e.target.value)} />
          </Field>
          <p className="text-sm text-slate-500">Chỉ thêm trang mà bạn được phép dùng lại tin. Hệ thống không đọc phần mà robots.txt của trang đó cấm.</p>
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={close}>Hủy</Button>
          <Button type="submit" form="add-source" disabled={busy}>{busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}{busy ? "Đang đọc thử" : "Kiểm tra và thêm"}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Confirm({ title, text, close, children }: { title: string; text: ReactNode; close: () => void; children: ReactNode }) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent>
        <DialogHeader><DialogTitle>{title}</DialogTitle><DialogDescription>{text}</DialogDescription></DialogHeader>
        <DialogFooter className="gap-2 sm:space-x-0"><Button variant="ghost" onClick={close}>Hủy</Button>{children}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Review ───────────────────────────────────────────────────────────────────
function ReviewCard({ data, act, busy }: Section) {
  const { pending, settings } = data;
  const [open, setOpen] = useState<"all" | "auto" | null>(null);
  const flagged = pending.total - pending.eligible;
  const nameOf = (key: string) => data.sources.find((s) => s.key === key)?.name ?? key;
  const approveAll = (onlyEligible: boolean) => act(async () => {
    const { approved } = await send<{ approved: number }>("/approve-all", "POST", { onlyEligible });
    return `Đã duyệt và đăng ${num(approved)} tin`;
  }, () => setOpen(null));
  const review = (jobId: number, decision: "approve" | "reject") => act(async () => {
    await send(`/jobs/${jobId}/review`, "PATCH", { decision });
    return decision === "approve" ? "Đã duyệt và đăng tin" : "Đã từ chối tin";
  });

  return (
    <section className={card}>
      <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 p-5">
        <div>
          <h2 className="font-bold text-slate-900">Duyệt tin{pending.total > 0 && ` (${num(pending.total)})`}</h2>
          <p className="mt-1 text-sm text-slate-500">
            {settings.autoApprove ? "Tin mới đạt điều kiện sẽ tự đăng. Tin còn lại chờ bạn duyệt ở đây." : "Mọi tin mới đều chờ bạn duyệt ở đây."}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => setOpen("auto")}>
            <Wand2 className="mr-1 h-4 w-4" />Duyệt tự động
            <span className={`ml-2 rounded-full px-2 py-0.5 text-xs font-semibold ${settings.autoApprove ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{settings.autoApprove ? "Đang bật" : "Đang tắt"}</span>
            <Settings2 className="ml-2 h-4 w-4 text-slate-400" />
          </Button>
          <Button disabled={busy || !pending.total} onClick={() => setOpen("all")}><CheckCheck className="mr-1 h-4 w-4" />Duyệt tất cả</Button>
        </div>
      </header>

      {!pending.items.length ? <div className="p-5"><Empty title="Không có tin nào chờ duyệt" hint="Tin mới thu thập cần duyệt sẽ hiện ở đây." /></div> : (
        <ul className="divide-y divide-slate-100">
          {pending.items.map((item) => (
            <li key={item.jobId} className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
              <div className="flex min-w-0 flex-1 gap-3">
                <Logo src={item.companyLogo} name={item.companyName ?? item.title} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-slate-900">{item.title}</p>
                  <p className="mt-0.5 text-sm text-slate-600"><span className="font-medium text-slate-800">{formatSalary(item)}</span> · {item.location} · {item.expiresAt ? `Hạn nộp ${new Date(item.expiresAt).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" })}` : "Không ghi hạn nộp"}</p>
                  <p className="mt-0.5 text-xs text-slate-500">{item.companyName ?? "Chưa rõ công ty"} · {nameOf(item.sourceKey)} · {time(item.importedAt)} · <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-blue-700 hover:underline">Xem tin gốc<ExternalLink className="h-3 w-3" /></a></p>
                  {item.problems.length > 0 && <p className="mt-1.5 flex flex-wrap gap-1.5">{item.problems.map((p) => <span key={p} className="rounded-full bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700">{PROBLEMS[p] ?? p}</span>)}</p>}
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={busy} onClick={() => review(item.jobId, "reject")}><X className="mr-1 h-4 w-4" />Từ chối</Button>
                <Button size="sm" variant="outline" disabled={busy} onClick={() => review(item.jobId, "approve")}><Check className="mr-1 h-4 w-4" />Duyệt</Button>
              </div>
            </li>
          ))}
        </ul>
      )}
      {pending.total > pending.items.length && <p className="border-t border-slate-100 p-4 text-center text-sm text-slate-500">Đang hiện {pending.items.length} tin mới nhất trong {num(pending.total)} tin chờ duyệt.</p>}

      {open === "all" && (
        <Confirm title={`Duyệt tất cả ${num(pending.total)} tin?`} close={() => setOpen(null)}
          text={flagged ? `Các tin này sẽ được đăng ngay lên website. ${num(flagged)} tin có cảnh báo, bạn nên xem lại trước khi đăng.` : "Các tin này sẽ được đăng ngay lên website."}>
          {flagged > 0 && pending.eligible > 0 && <Button variant="outline" disabled={busy} onClick={() => approveAll(true)}>Chỉ {num(pending.eligible)} tin không có cảnh báo</Button>}
          <Button disabled={busy} onClick={() => approveAll(false)}>{busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Duyệt cả {num(pending.total)} tin</Button>
        </Confirm>
      )}
      {open === "auto" && <AutoApprovalDialog data={data} act={act} busy={busy} close={() => setOpen(null)} />}
    </section>
  );
}

function AutoApprovalDialog({ data, act, busy, close }: Section & { close: () => void }) {
  const { settings: s, pending } = data;
  const [v, setV] = useState<Omit<AutoApproval, "autoBlockedKeywords">>({
    autoApprove: s.autoApprove, autoMinDescription: s.autoMinDescription, autoRequireCompany: s.autoRequireCompany, autoRequireProvince: s.autoRequireProvince, autoRequireIndustry: s.autoRequireIndustry,
  });
  const [keywords, setKeywords] = useState(s.autoBlockedKeywords.join("\n"));
  const [applyNow, setApplyNow] = useState(false);
  const check = (key: "autoRequireCompany" | "autoRequireProvince" | "autoRequireIndustry", label: string) => (
    <label className="flex items-center gap-3 text-sm text-slate-700"><Checkbox checked={v[key]} onCheckedChange={(on) => setV({ ...v, [key]: on === true })} />{label}</label>
  );
  return (
    <Dialog open onOpenChange={(open) => { if (!open) close(); }}>
      <DialogContent className="max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Duyệt tự động</DialogTitle>
          <DialogDescription>Tin đạt đủ các điều kiện dưới đây được đăng ngay khi thu thập. Tin không đạt vẫn chờ bạn duyệt.</DialogDescription>
        </DialogHeader>
        <form id="auto-approval" className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          act(async () => {
            const list = [...new Set(keywords.split("\n").map((k) => k.trim()).filter(Boolean))];
            const { approved } = await send<{ approved: number }>("/auto-approval", "PUT", { ...v, autoBlockedKeywords: list, applyNow: v.autoApprove && applyNow });
            return !v.autoApprove ? "Đã tắt duyệt tự động" : approved ? `Đã bật duyệt tự động và đăng ${num(approved)} tin` : "Đã bật duyệt tự động";
          }, close);
        }}>
          <label className="flex items-center gap-3 rounded-xl bg-slate-50 p-3 font-semibold text-slate-900">
            <Switch checked={v.autoApprove} onCheckedChange={(on) => setV({ ...v, autoApprove: on })} />Bật duyệt tự động
          </label>
          <fieldset className="space-y-3">
            <legend className="mb-2 text-sm font-semibold text-slate-900">Điều kiện</legend>
            {check("autoRequireCompany", "Có tên công ty")}
            {check("autoRequireProvince", "Nhận ra được tỉnh thành")}
            {check("autoRequireIndustry", "Nhận ra được ngành nghề")}
            <label className="flex items-center gap-2 text-sm text-slate-700">Mô tả dài từ
              <input type="number" required min={0} max={5000} className={`${inputClass} !w-24`} value={v.autoMinDescription} onChange={(e) => setV({ ...v, autoMinDescription: Number(e.target.value) })} />ký tự
            </label>
          </fieldset>
          <Field label="Giữ lại nếu tin có từ khóa" hint="Mỗi dòng một từ khóa, không phân biệt dấu và chữ hoa.">
            <textarea rows={5} className={inputClass} value={keywords} onChange={(e) => setKeywords(e.target.value)} />
          </Field>
          {v.autoApprove && pending.total > 0 && (
            <label className="flex items-start gap-3 text-sm text-slate-700"><Checkbox className="mt-0.5" checked={applyNow} onCheckedChange={(on) => setApplyNow(on === true)} />Áp dụng luôn cho {num(pending.total)} tin đang chờ duyệt</label>
          )}
        </form>
        <DialogFooter>
          <Button variant="outline" onClick={close}>Hủy</Button>
          <Button type="submit" form="auto-approval" disabled={busy}>{busy && <Loader2 className="mr-1 h-4 w-4 animate-spin" />}Lưu</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── History ──────────────────────────────────────────────────────────────────
function HistoryCard({ data }: { data: Dashboard }) {
  const th = "px-4 py-3 text-right font-medium";
  return (
    <section className={`${card} overflow-hidden`}>
      <header className="border-b border-slate-100 p-5">
        <h2 className="font-bold text-slate-900">Lịch sử chạy</h2>
        <p className="mt-1 text-sm text-slate-500">20 lượt gần nhất. Hệ thống nghỉ ít nhất {(data.adaptiveRate.delayMs / 1000).toLocaleString("vi-VN")} giây giữa hai lần đọc trang.</p>
      </header>
      {!data.runs.length ? <div className="p-5"><Empty title="Chưa có lượt chạy nào" /></div> : (
        <div className="overflow-x-auto">
          <table className="w-full whitespace-nowrap text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr><th className="px-5 py-3 text-left font-medium">Trang web</th><th className="px-4 py-3 text-left font-medium">Trạng thái</th><th className={th}>Đã xem</th><th className={th}>Tin mới</th><th className={th}>Tự duyệt</th><th className={th}>Trùng</th><th className={th} title="Tin hết hạn hoặc trang không có tin">Bỏ qua</th><th className={th}>Lỗi</th><th className={th} title="Tin đã lấy trước đây được đọc lại để thêm lương, hạn nộp, phúc lợi">Bổ sung tin cũ</th><th className={th}>Logo mới</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums">
              {data.runs.map((run) => {
                const [label, style] = RUN_STATUS[run.status] ?? [run.status, "bg-slate-100 text-slate-600"];
                return (
                  <tr key={run.id}>
                    <td className="px-5 py-3"><p className="font-semibold text-slate-800">{data.sources.find((s) => s.key === run.sourceKey)?.name ?? run.sourceKey}</p><p className="text-xs text-slate-500">{time(run.startedAt)} · {run.trigger === "schedule" ? "Theo lịch" : "Bấm chạy"}</p></td>
                    <td className="px-4 py-3"><span className={`rounded-full px-2 py-0.5 text-xs font-medium ${style}`}>{label}</span>{run.error && <p className={`mt-1 max-w-xs whitespace-normal text-xs ${run.status === "failed" ? "text-red-600" : "text-slate-500"}`}>{run.error}</p>}</td>
                    {[run.scanned, run.imported, run.approved, run.duplicates, run.skipped, run.failed, run.enriched, run.logos].map((n, i) => <td key={i} className={`px-4 py-3 text-right ${i === 1 ? "font-semibold text-slate-900" : "text-slate-600"}`}>{num(n)}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
