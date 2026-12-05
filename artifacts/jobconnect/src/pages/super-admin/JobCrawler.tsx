import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
import { useToast } from "@/hooks/use-toast";
import {
  AlertTriangle, Building2, CheckCircle2, Clock3, Database,
  ExternalLink, Gauge, Loader2, Play, RefreshCw, ShieldCheck, Check, X,
} from "lucide-react";

type CrawlerSource = {
  id: number;
  key: string;
  name: string;
  baseUrl: string;
  enabled: boolean;
  policyStatus: "allowed" | "restricted";
  policyNote: string;
  maxJobs: number;
  approvalMode: "automatic" | "manual";
  lastRunAt: string | null;
};

type CrawlerRun = {
  id: number;
  sourceKey: string;
  status: string;
  batchLimit: number;
  delayMs: number;
  scanned: number;
  imported: number;
  duplicates: number;
  failed: number;
  error: string | null;
  startedAt: string;
  finishedAt: string | null;
};

type CrawlerDashboard = {
  sources: CrawlerSource[];
  runs: CrawlerRun[];
  dataset: { jobs: number; companies: number };
  adaptiveRate: { batchLimit: number; delayMs: number; tier: string };
  pendingItems: Array<{
    id: number; jobId: number; title: string; companyName: string | null;
    sourceKey: string; sourceUrl: string; status: string; importedAt: string;
  }>;
};

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, init);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Không thể thực hiện yêu cầu");
  return data;
}

function formatDate(value: string | null) {
  return value ? new Intl.DateTimeFormat("vi-VN", { dateStyle: "short", timeStyle: "short" }).format(new Date(value)) : "Chưa chạy";
}

export default function JobCrawler() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [maxJobs, setMaxJobs] = useState(10000);
  const [approvalMode, setApprovalMode] = useState<"automatic" | "manual">("automatic");
  const { data, isLoading, isFetching, refetch } = useQuery<CrawlerDashboard>({
    queryKey: ["job-crawler"],
    queryFn: () => requestJson("/api/admin/job-crawler"),
    refetchInterval: 30_000,
  });
  const activeSource = data?.sources.find(source => source.policyStatus === "allowed");
  useEffect(() => {
    if (activeSource) {
      setMaxJobs(activeSource.maxJobs);
      setApprovalMode(activeSource.approvalMode);
    }
  }, [activeSource?.key, activeSource?.maxJobs, activeSource?.approvalMode]);

  const toggleSource = useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) => requestJson<CrawlerSource>(`/api/admin/job-crawler/sources/${key}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    }),
    onSuccess: source => {
      queryClient.invalidateQueries({ queryKey: ["job-crawler"] });
      toast({ title: source.enabled ? `Đã bật ${source.name}` : `Đã tắt ${source.name}` });
    },
    onError: (error: Error) => toast({ title: "Không thể cập nhật nguồn", description: error.message, variant: "destructive" }),
  });

  const runCrawler = useMutation({
    mutationFn: (sourceKey: string) => requestJson<{ runId: number; target: number }>("/api/admin/job-crawler/run", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sourceKey }),
    }),
    onSuccess: result => {
      queryClient.invalidateQueries({ queryKey: ["job-crawler"] });
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      toast({ title: `Đã bắt đầu crawl ${result.target.toLocaleString("vi-VN")} tin`, description: "Hệ thống sẽ tự chạy nền và đăng tin lên website." });
    },
    onError: (error: Error) => toast({ title: "Lượt crawl thất bại", description: error.message, variant: "destructive" }),
  });

  const saveSettings = useMutation({
    mutationFn: () => requestJson<CrawlerSource>(`/api/admin/job-crawler/sources/${activeSource?.key}/settings`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ maxJobs, approvalMode }),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["job-crawler"] });
      toast({ title: "Đã lưu thiết lập crawler" });
    },
    onError: (error: Error) => toast({ title: "Không thể lưu thiết lập", description: error.message, variant: "destructive" }),
  });

  const reviewJob = useMutation({
    mutationFn: ({ jobId, decision }: { jobId: number; decision: "approve" | "reject" }) =>
      requestJson(`/api/admin/job-crawler/jobs/${jobId}/review`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ decision }),
      }),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({ queryKey: ["job-crawler"] });
      queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      toast({ title: variables.decision === "approve" ? "Đã duyệt và đăng tin" : "Đã từ chối tin" });
    },
    onError: (error: Error) => toast({ title: "Không thể duyệt tin", description: error.message, variant: "destructive" }),
  });

  const cards = [
    { label: "Tin tuyển dụng hiện có", value: data?.dataset.jobs ?? 0, icon: Database, color: "text-blue-600 bg-blue-50" },
    { label: "Doanh nghiệp hiện có", value: data?.dataset.companies ?? 0, icon: Building2, color: "text-violet-600 bg-violet-50" },
    { label: "Số tin mỗi lượt", value: data?.adaptiveRate.batchLimit ?? 0, icon: Gauge, color: "text-amber-600 bg-amber-50" },
    { label: "Nghỉ giữa yêu cầu", value: `${((data?.adaptiveRate.delayMs ?? 0) / 1000).toFixed(1)} giây`, icon: Clock3, color: "text-emerald-600 bg-emerald-50" },
  ];

  return (
    <SuperAdminLayout>
      <div className="p-5 md:p-7 max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h1 className="text-2xl font-extrabold text-slate-900">Job Crawler</h1>
              <Badge className="bg-blue-100 text-blue-700 border-0">Adaptive</Badge>
            </div>
            <p className="text-sm text-slate-500">Nhập tin công khai, chống trùng và tự điều chỉnh tốc độ theo dữ liệu hiện có.</p>
          </div>
          <Button variant="outline" className="gap-2 rounded-xl" onClick={() => refetch()} disabled={isFetching}>
            <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />Làm mới
          </Button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          {cards.map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${color}`}><Icon className="w-4.5 h-4.5" /></div>
              <div className="text-2xl font-extrabold text-slate-900">{value}</div>
              <div className="text-xs text-slate-500 mt-1">{label}</div>
            </div>
          ))}
        </div>

        <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4 mb-6 flex gap-3">
          <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold text-blue-900 text-sm">Tốc độ hiện tại: {data?.adaptiveRate.tier ?? "đang tính"}</p>
            <p className="text-xs text-blue-700 mt-1">
              Hệ thống dùng quy mô dữ liệu để điều chỉnh thời gian nghỉ giữa các yêu cầu.
              {approvalMode === "automatic" ? " Tin mới được tự động đăng lên website." : " Tin mới được đưa vào hàng chờ duyệt thủ công."}
            </p>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-end gap-5">
            <div className="flex-1">
              <h2 className="font-bold text-slate-900">Thiết lập tiếp nhận</h2>
              <p className="text-xs text-slate-500 mt-1">Mỗi lần bấm Chạy, crawler lấy đủ số tin đã đặt rồi tự tắt. Admin có thể tắt nguồn để dừng sớm.</p>
            </div>
            <div className="w-full lg:w-60">
              <label className="text-xs font-semibold text-slate-600">Số tin tối đa mỗi lượt (0–10.000)</label>
              <Input
                type="number" min={0} max={10000} step={1}
                value={maxJobs}
                onChange={event => setMaxJobs(Math.max(0, Math.min(10000, Number(event.target.value))))}
                className="mt-1 rounded-xl"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-slate-600">Duyệt trước khi đăng</label>
              <div className="flex gap-2 mt-1">
                <Button type="button" variant={approvalMode === "automatic" ? "default" : "outline"} className="rounded-xl" onClick={() => setApprovalMode("automatic")}>Tự động</Button>
                <Button type="button" variant={approvalMode === "manual" ? "default" : "outline"} className="rounded-xl" onClick={() => setApprovalMode("manual")}>Bằng tay</Button>
              </div>
            </div>
            <Button className="rounded-xl" onClick={() => saveSettings.mutate()} disabled={!activeSource || saveSettings.isPending}>
              {saveSettings.isPending ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}Lưu thiết lập
            </Button>
          </div>
          <div className="mt-4 h-2 rounded-full bg-slate-100 overflow-hidden">
            <div className="h-full bg-blue-600 rounded-full" style={{ width: `${Math.min(100, (((data?.runs.find(run => run.status === "running")?.imported ?? 0) / Math.max(maxJobs, 1)) * 100))}%` }} />
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {data?.runs.find(run => run.status === "running")
              ? `Đang chạy: ${data.runs.find(run => run.status === "running")?.imported.toLocaleString("vi-VN")} / ${maxJobs.toLocaleString("vi-VN")} tin mới.`
              : `Lượt tiếp theo sẽ lấy tối đa ${maxJobs.toLocaleString("vi-VN")} tin mới và tự đăng lên website.`}
          </p>
        </div>

        <div className="grid lg:grid-cols-2 gap-4 mb-6">
          {(data?.sources ?? []).map(source => {
            const restricted = source.policyStatus !== "allowed";
            const activeRun = data?.runs.find(run => run.sourceKey === source.key && run.status === "running");
            const running = Boolean(activeRun);
            return (
              <div key={source.key} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <h2 className="font-bold text-slate-900">{source.name}</h2>
                      <Badge className={restricted ? "bg-amber-100 text-amber-700 border-0" : "bg-emerald-100 text-emerald-700 border-0"}>
                        {restricted ? "Tạm khóa chính sách" : "Có thể crawl"}
                      </Badge>
                    </div>
                    <a href={source.baseUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline inline-flex items-center gap-1 mt-1">
                      {source.baseUrl}<ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                  <Switch
                    checked={source.enabled}
                    disabled={restricted || toggleSource.isPending}
                    onCheckedChange={enabled => toggleSource.mutate({ key: source.key, enabled })}
                  />
                </div>
                <div className={`rounded-xl p-3 mt-4 text-xs leading-relaxed ${restricted ? "bg-amber-50 text-amber-800" : "bg-slate-50 text-slate-600"}`}>
                  <div className="flex gap-2">
                    {restricted ? <AlertTriangle className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />}
                    <span>{source.policyNote}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between mt-4">
                  <span className="text-xs text-slate-400">Lần cuối: {formatDate(source.lastRunAt)}</span>
                  <Button
                    size="sm"
                    className="rounded-xl gap-2"
                    disabled={restricted || runCrawler.isPending || running}
                    onClick={() => runCrawler.mutate(source.key)}
                  >
                    {running ? <Loader2 className="w-4 h-4 animate-spin" /> : <Play className="w-4 h-4" />}
                    {running ? `${activeRun?.imported}/${activeRun?.batchLimit}` : "Chạy"}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mb-6">
          <div className="p-5 border-b border-slate-100">
            <h2 className="font-bold text-slate-900">Tin chờ duyệt thủ công</h2>
            <p className="text-xs text-slate-500 mt-1">Tin được duyệt sẽ chuyển sang trạng thái hoạt động và xuất hiện trên các portal việc làm liên quan.</p>
          </div>
          {!data?.pendingItems.length ? (
            <div className="p-8 text-center text-sm text-slate-400">Không có tin crawler nào đang chờ duyệt.</div>
          ) : (
            <div className="divide-y divide-slate-100">
              {data.pendingItems.map(item => (
                <div key={item.id} className="p-4 flex flex-col md:flex-row md:items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-sm text-slate-800 truncate">{item.title}</p>
                    <p className="text-xs text-slate-500 mt-1">{item.companyName || "Chưa xác định"} · {item.sourceKey} · {formatDate(item.importedAt)}</p>
                  </div>
                  <a href={item.sourceUrl} target="_blank" rel="noreferrer" className="text-xs text-blue-600 hover:underline">Xem nguồn</a>
                  <div className="flex gap-2">
                    <Button size="sm" variant="outline" className="rounded-xl text-red-600" disabled={reviewJob.isPending} onClick={() => reviewJob.mutate({ jobId: item.jobId, decision: "reject" })}><X className="w-4 h-4 mr-1" />Từ chối</Button>
                    <Button size="sm" className="rounded-xl" disabled={reviewJob.isPending} onClick={() => reviewJob.mutate({ jobId: item.jobId, decision: "approve" })}><Check className="w-4 h-4 mr-1" />Duyệt & đăng</Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100">
            <h2 className="font-bold text-slate-900">Lịch sử chạy</h2>
            <p className="text-xs text-slate-500 mt-1">20 lượt gần nhất và cấu hình tốc độ được áp dụng.</p>
          </div>
          {isLoading ? (
            <div className="p-10 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>
          ) : !data?.runs.length ? (
            <div className="p-10 text-center text-sm text-slate-400">Chưa có lượt crawl nào.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-500 text-xs">
                  <tr><th className="text-left px-5 py-3">Nguồn / Thời gian</th><th className="text-left px-4 py-3">Trạng thái</th><th className="text-right px-4 py-3">Quét</th><th className="text-right px-4 py-3">Tin mới</th><th className="text-right px-4 py-3">Trùng</th><th className="text-right px-5 py-3">Tốc độ</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.runs.map(run => (
                    <tr key={run.id}>
                      <td className="px-5 py-3"><p className="font-semibold text-slate-700">{run.sourceKey}</p><p className="text-xs text-slate-400">{formatDate(run.startedAt)}</p></td>
                      <td className="px-4 py-3"><Badge className={run.status === "completed" ? "bg-emerald-100 text-emerald-700 border-0" : run.status === "failed" ? "bg-red-100 text-red-700 border-0" : "bg-blue-100 text-blue-700 border-0"}>{run.status}</Badge>{run.error && <p className="text-xs text-red-500 mt-1 max-w-xs">{run.error}</p>}</td>
                      <td className="px-4 py-3 text-right">{run.scanned}</td>
                      <td className="px-4 py-3 text-right font-bold text-emerald-600">{run.imported}</td>
                      <td className="px-4 py-3 text-right text-slate-500">{run.duplicates}</td>
                      <td className="px-5 py-3 text-right text-xs text-slate-500">{run.batchLimit} tin · {(run.delayMs / 1000).toFixed(1)}s</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </SuperAdminLayout>
  );
}