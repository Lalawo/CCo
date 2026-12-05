import { useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { useListEmployerJobs, useUpdateJob, getListEmployerJobsQueryKey } from "@workspace/api-client-react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Briefcase, Search, Plus, Edit2, Eye, Trash2, Users, Calendar,
  Copy, Pause, Play, BarChart3, Download, Upload, MapPin, Clock,
  ArrowLeft, ChevronRight, TrendingUp, FileText, GitBranch, Zap,
  CheckCircle, AlertCircle, Archive, X, MoreVertical,
} from "lucide-react";

// ─── Mock data ────────────────────────────────────────────────────────────────

type JobStatus = "published" | "draft" | "paused" | "expired" | "archived";

type Job = {
  id: string; title: string; code: string; dept: string; type: string; workMode: string;
  level: string; location: string; headcount: number; salary: string;
  status: JobStatus; apps: number; newApps: number; views: number; cvPassed: number;
  interviewed: number; offered: number; hired: number;
  posted: string; deadline: string; urgent: boolean;
  recruiter: string; industry: string;
  skills: string[]; benefits: string[];
};

const JOBS: Job[] = [
  { id:"J-001", title:"Senior Frontend Engineer", code:"ENG-2026-001", dept:"Engineering", type:"Full-time", workMode:"Hybrid", level:"Senior", location:"Hà Nội", headcount:2, salary:"$2,000–$3,500", status:"published", apps:24, newApps:5, views:480, cvPassed:8, interviewed:4, offered:2, hired:1, posted:"01/06/2026", deadline:"30/06/2026", urgent:true, recruiter:"Võ Thị Thu Hà", industry:"Công nghệ thông tin", skills:["React","TypeScript","Node.js"], benefits:["Bảo hiểm sức khỏe","Laptop","Thưởng KPI"] },
  { id:"J-002", title:"AI/ML Research Engineer", code:"RD-2026-005", dept:"R&D", type:"Full-time", workMode:"On-site", level:"Senior", location:"Hà Nội", headcount:1, salary:"$3,000–$5,000", status:"published", apps:18, newApps:3, views:320, cvPassed:5, interviewed:3, offered:1, hired:0, posted:"05/06/2026", deadline:"15/07/2026", urgent:false, recruiter:"Võ Thị Thu Hà", industry:"Công nghệ thông tin", skills:["Python","PyTorch","ML"], benefits:["ESOP","Bảo hiểm sức khỏe"] },
  { id:"J-003", title:"Product Manager – Fintech", code:"PM-2026-003", dept:"Product", type:"Full-time", workMode:"Hybrid", level:"Mid", location:"TP.HCM", headcount:1, salary:"$1,800–$2,800", status:"published", apps:31, newApps:8, views:610, cvPassed:12, interviewed:6, offered:3, hired:2, posted:"03/06/2026", deadline:"20/06/2026", urgent:true, recruiter:"Nguyễn Văn Đức", industry:"Ngân hàng - Tài chính", skills:["Product","Agile","Fintech"], benefits:["Thưởng KPI","Remote","Đào tạo"] },
  { id:"J-004", title:"DevOps / Cloud Engineer", code:"OPS-2026-002", dept:"Infrastructure", type:"Full-time", workMode:"Remote", level:"Mid", location:"Toàn quốc", headcount:2, salary:"$2,500–$4,000", status:"published", apps:12, newApps:2, views:215, cvPassed:4, interviewed:2, offered:1, hired:0, posted:"08/06/2026", deadline:"31/07/2026", urgent:false, recruiter:"Võ Thị Thu Hà", industry:"Công nghệ thông tin", skills:["Kubernetes","AWS","Terraform"], benefits:["Remote","Laptop","Bảo hiểm"] },
  { id:"J-005", title:"Business Analyst – Banking", code:"BA-2026-001", dept:"Business", type:"Full-time", workMode:"On-site", level:"Junior", location:"Hà Nội", headcount:3, salary:"28–35 triệu", status:"paused", apps:8, newApps:0, views:142, cvPassed:2, interviewed:1, offered:0, hired:0, posted:"20/05/2026", deadline:"30/06/2026", urgent:false, recruiter:"Nguyễn Văn Đức", industry:"Ngân hàng - Tài chính", skills:["SQL","Excel","Requirements"], benefits:["Thưởng 13","Xe đưa đón"] },
  { id:"J-006", title:"UX/UI Designer", code:"DES-2026-001", dept:"Design", type:"Full-time", workMode:"Hybrid", level:"Mid", location:"TP.HCM", headcount:1, salary:"25–40 triệu", status:"expired", apps:45, newApps:0, views:890, cvPassed:15, interviewed:8, offered:2, hired:2, posted:"01/05/2026", deadline:"01/06/2026", urgent:false, recruiter:"Võ Thị Thu Hà", industry:"Công nghệ thông tin", skills:["Figma","Design System","UX Research"], benefits:["ESOP","Team building"] },
  { id:"J-007", title:"Data Engineer – Big Data", code:"DE-2026-003", dept:"Data", type:"Full-time", workMode:"Hybrid", level:"Senior", location:"Hà Nội", headcount:2, salary:"Thỏa thuận", status:"draft", apps:0, newApps:0, views:0, cvPassed:0, interviewed:0, offered:0, hired:0, posted:"—", deadline:"—", urgent:false, recruiter:"Nguyễn Văn Đức", industry:"Công nghệ thông tin", skills:["Spark","Kafka","Python"], benefits:[] },
  { id:"J-008", title:"Nhân viên Kinh doanh B2B", code:"SALE-2026-002", dept:"Sales", type:"Full-time", workMode:"Field", level:"Junior", location:"TP.HCM · Đồng Nai · Bình Dương", headcount:5, salary:"12–18 triệu + hoa hồng", status:"published", apps:62, newApps:14, views:1240, cvPassed:22, interviewed:12, offered:6, hired:4, posted:"10/06/2026", deadline:"10/07/2026", urgent:true, recruiter:"Trần Minh Khoa", industry:"Bán lẻ & Tiêu dùng", skills:["Sales","B2B","CRM","Negotiation"], benefits:["Thưởng KPI","Xe đưa đón","Đào tạo"] },
];

// ─── Status config ────────────────────────────────────────────────────────────

const STATUS_CFG: Record<JobStatus, { label: string; badge: string; dot: string }> = {
  published: { label: "Đang tuyển",  badge: "bg-emerald-100 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
  draft:     { label: "Nháp",        badge: "bg-blue-100 text-blue-700 border-blue-200",           dot: "bg-blue-400" },
  paused:    { label: "Tạm dừng",    badge: "bg-amber-100 text-amber-700 border-amber-200",        dot: "bg-amber-400" },
  expired:   { label: "Hết hạn",     badge: "bg-slate-100 text-slate-500 border-slate-200",        dot: "bg-slate-300" },
  archived:  { label: "Lưu trữ",     badge: "bg-gray-100 text-gray-500 border-gray-200",           dot: "bg-gray-300" },
};

const WORK_MODE_BADGE: Record<string, string> = {
  "Remote":  "bg-purple-100 text-purple-700",
  "Hybrid":  "bg-teal-100 text-teal-700",
  "On-site": "bg-slate-100 text-slate-600",
  "Field":   "bg-orange-100 text-orange-700",
};

// ─── Job Detail View ──────────────────────────────────────────────────────────

function JobDetail({ job, onBack, onTogglePause }: { job: Job; onBack: () => void; onTogglePause: (id: string) => void }) {
  const [tab, setTab] = useState<"overview"|"pipeline"|"analytics">("overview");
  const { toast } = useToast();
  const cfg = STATUS_CFG[job.status];

  const PIPELINE = [
    { stage: "Applied",    count: job.apps,        pct: 100 },
    { stage: "Screening",  count: job.cvPassed + 4, pct: Math.round((job.cvPassed + 4) / Math.max(job.apps, 1) * 100) },
    { stage: "CV Pass",    count: job.cvPassed,    pct: Math.round(job.cvPassed / Math.max(job.apps, 1) * 100) },
    { stage: "Interview",  count: job.interviewed,  pct: Math.round(job.interviewed / Math.max(job.apps, 1) * 100) },
    { stage: "Offer",      count: job.offered,      pct: Math.round(job.offered / Math.max(job.apps, 1) * 100) },
    { stage: "Hired",      count: job.hired,        pct: Math.round(job.hired / Math.max(job.apps, 1) * 100) },
  ];

  return (
    <div className="max-w-5xl mx-auto">
      <button onClick={onBack} className="flex items-center gap-1.5 text-slate-500 hover:text-slate-800 text-sm mb-4 transition-colors">
        <ArrowLeft className="w-4 h-4" />Quay lại danh sách
      </button>

      {/* Header card */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-4">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <div className="flex items-center gap-2 flex-wrap mb-1">
              <h2 className="text-xl font-extrabold text-slate-800">{job.title}</h2>
              <Badge className={cfg.badge}><span className={`w-1.5 h-1.5 rounded-full ${cfg.dot} inline-block mr-1.5`} />{cfg.label}</Badge>
              {job.urgent && <Badge className="bg-red-100 text-red-700 border-red-200">🔥 Cần gấp</Badge>}
            </div>
            <div className="flex items-center gap-3 text-sm text-slate-500 flex-wrap">
              <span className="font-mono text-xs bg-slate-100 px-2 py-0.5 rounded">{job.code}</span>
              <span>{job.dept}</span>
              <span>·</span><span>{job.level}</span>
              <span>·</span><span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{job.location}</span>
              <span>·</span><span className={`text-xs px-2 py-0.5 rounded-full font-medium ${WORK_MODE_BADGE[job.workMode] ?? "bg-slate-100 text-slate-600"}`}>{job.workMode}</span>
            </div>
            <p className="text-slate-600 text-sm mt-1.5 font-semibold">{job.salary}</p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" className="rounded-xl gap-1.5"
              onClick={() => toast({ title: "Sao chép tin tuyển dụng" })}><Copy className="w-3.5 h-3.5" />Sao chép</Button>
            <Button variant="outline" size="sm" className="rounded-xl gap-1.5"
              onClick={() => toast({ title: "Chỉnh sửa" })}><Edit2 className="w-3.5 h-3.5" />Sửa</Button>
            <Button variant="outline" size="sm" className="rounded-xl gap-1.5"
              onClick={() => { onTogglePause(job.id); toast({ title: job.status === "published" ? "Đã tạm dừng" : "Đã tiếp tục tuyển dụng" }); }}>
              {job.status === "published" ? <><Pause className="w-3.5 h-3.5" />Tạm dừng</> : <><Play className="w-3.5 h-3.5" />Tiếp tục</>}
            </Button>
            <Button size="sm" className="bg-blue-600 hover:bg-blue-500 rounded-xl gap-1.5"
              onClick={() => toast({ title: `Xem ${job.apps} ứng viên` })}>
              <Users className="w-3.5 h-3.5" />Ứng viên ({job.apps})
            </Button>
          </div>
        </div>

        {/* KPI row */}
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-3 mt-4 pt-4 border-t border-slate-100">
          {[
            { label: "Lượt xem", value: job.views.toLocaleString("vi-VN"), icon: Eye },
            { label: "Ứng tuyển", value: job.apps, icon: Users },
            { label: "CV đạt", value: job.cvPassed, icon: CheckCircle },
            { label: "Phỏng vấn", value: job.interviewed, icon: Calendar },
            { label: "Offer", value: job.offered, icon: FileText },
            { label: "Hired", value: job.hired, icon: Users },
            { label: "Conversion", value: job.apps > 0 ? `${((job.hired/job.apps)*100).toFixed(1)}%` : "—", icon: TrendingUp },
          ].map(({ label, value, icon: Icon }) => (
            <div key={label} className="text-center">
              <Icon className="w-4 h-4 mx-auto mb-1 text-slate-400" />
              <div className="text-lg font-extrabold text-slate-800">{value}</div>
              <div className="text-xs text-slate-400">{label}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mb-4 bg-slate-100 rounded-xl p-1 w-fit">
        {(["overview","pipeline","analytics"] as const).map(t => (
          <button key={t} onClick={() => setTab(t)}
            className={`px-4 py-1.5 rounded-lg text-sm font-semibold transition-all ${tab === t ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}>
            {t === "overview" ? "📋 Tổng quan" : t === "pipeline" ? "🔄 Pipeline" : "📊 Analytics"}
          </button>
        ))}
      </div>

      {tab === "overview" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 mb-4">Chi tiết tin đăng</h3>
            <div className="space-y-3">
              {[
                ["Phòng ban", job.dept],["Cấp bậc", job.level],["Hình thức", job.type],
                ["Hình thức làm việc", job.workMode],["Địa điểm", job.location],
                ["Số lượng tuyển", `${job.headcount} người`],["Lương", job.salary],
                ["Ngành nghề", job.industry],["Ngày đăng", job.posted],["Hết hạn", job.deadline],
                ["Recruiter", job.recruiter],
              ].map(([k, v]) => (
                <div key={k} className="flex justify-between text-sm border-b border-slate-50 pb-2 last:border-0 last:pb-0">
                  <span className="text-slate-400">{k}</span>
                  <span className="font-semibold text-slate-700 text-right">{v}</span>
                </div>
              ))}
            </div>
          </div>
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-3">Kỹ năng yêu cầu</h3>
              <div className="flex flex-wrap gap-2">
                {job.skills.map(s => <span key={s} className="bg-blue-50 border border-blue-200 text-blue-700 text-xs px-3 py-1.5 rounded-full font-medium">{s}</span>)}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-3">Phúc lợi</h3>
              <div className="flex flex-wrap gap-2">
                {job.benefits.length > 0 ? job.benefits.map(b => <span key={b} className="bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs px-3 py-1.5 rounded-full font-medium">{b}</span>) : <p className="text-slate-400 text-sm">Chưa cập nhật</p>}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-3">Thao tác nhanh</h3>
              <div className="space-y-2">
                <Button className="w-full bg-blue-600 hover:bg-blue-500 rounded-xl gap-1.5"
                  onClick={() => toast({ title: "Xem danh sách ứng viên" })}>
                  <Users className="w-4 h-4" />Xem {job.apps} ứng viên
                </Button>
                <Button variant="outline" className="w-full rounded-xl gap-1.5"
                  onClick={() => toast({ title: "Đặt lịch phỏng vấn hàng loạt" })}>
                  <Calendar className="w-4 h-4" />Đặt lịch phỏng vấn
                </Button>
                <Button variant="outline" className="w-full rounded-xl gap-1.5"
                  onClick={() => toast({ title: "Xuất báo cáo" })}>
                  <BarChart3 className="w-4 h-4" />Xuất báo cáo tuyển dụng
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "pipeline" && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-bold text-slate-800 mb-5">ATS Pipeline — {job.title}</h3>
          <div className="space-y-3">
            {PIPELINE.map((stage, i) => (
              <div key={stage.stage} className="flex items-center gap-4">
                <div className="w-24 text-xs font-semibold text-slate-600 text-right">{stage.stage}</div>
                <div className="flex-1 bg-slate-100 rounded-full h-7 relative overflow-hidden">
                  <div className="h-full rounded-full flex items-center transition-all"
                    style={{ width: `${Math.max(stage.pct, 3)}%`, background: `hsl(${220 - i * 30}, 70%, ${50 + i * 5}%)` }}>
                    <span className="text-white text-xs font-bold px-2">{stage.count}</span>
                  </div>
                </div>
                <div className="w-10 text-xs text-slate-400 text-right">{stage.pct}%</div>
              </div>
            ))}
          </div>
          <div className="mt-5 p-4 bg-slate-50 rounded-xl">
            <p className="text-xs text-slate-500">Conversion rate: <strong>{job.apps > 0 ? ((job.hired / job.apps) * 100).toFixed(2) : 0}%</strong> từ Apply → Hired · Trung bình ngành IT: 2.1%</p>
          </div>
        </div>
      )}

      {tab === "analytics" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 mb-4">Lượt xem theo ngày</h3>
            <div className="flex items-end gap-1.5 h-28">
              {[12,28,45,38,62,55,48,71,80,65,42,38,90,95].map((v, i) => (
                <div key={i} className="flex-1 bg-blue-500 rounded-t-sm opacity-70 hover:opacity-100 transition-opacity"
                  style={{ height: `${(v / 95) * 100}%` }} title={`${v} lượt xem`} />
              ))}
            </div>
            <div className="flex justify-between text-xs text-slate-400 mt-2">
              <span>28/05</span><span>Hôm nay</span>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 mb-4">Nguồn ứng tuyển</h3>
            <div className="space-y-2.5">
              {[["CareerConnect.vn", 58], ["LinkedIn", 22], ["Facebook", 12], ["Tự nộp / Referral", 8]].map(([src, pct]) => (
                <div key={src as string} className="flex items-center gap-3">
                  <span className="text-xs text-slate-600 w-32">{src}</span>
                  <div className="flex-1 bg-slate-100 rounded-full h-2">
                    <div className="h-2 bg-blue-500 rounded-full" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="text-xs font-bold text-slate-600 w-8 text-right">{pct}%</span>
                </div>
              ))}
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 mb-4">AI Matching Score</h3>
            <div className="flex items-center gap-3">
              <div className="w-16 h-16 rounded-full border-4 border-blue-600 flex items-center justify-center">
                <span className="text-lg font-extrabold text-blue-600">82%</span>
              </div>
              <div>
                <p className="text-sm font-semibold text-slate-700">Điểm phù hợp trung bình</p>
                <p className="text-xs text-slate-400 mt-0.5">Dựa trên {job.apps} ứng viên đã nộp hồ sơ</p>
                <p className="text-xs text-emerald-600 mt-0.5 font-medium">↑ Cao hơn 12% so với trung bình ngành</p>
              </div>
            </div>
          </div>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 mb-4">Thời gian tuyển dụng</h3>
            <div className="space-y-2">
              {[["Time to Apply", "2.4 ngày"],["Time to Screen", "4.1 ngày"],["Time to Interview", "8.6 ngày"],["Time to Offer", "18.2 ngày"]].map(([k,v]) => (
                <div key={k} className="flex justify-between text-sm">
                  <span className="text-slate-500">{k}</span>
                  <span className="font-bold text-slate-700">{v}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Main List View ───────────────────────────────────────────────────────────

const mapDbStatusToUi = (s: string): JobStatus => {
  if (s === "active")   return "published";
  if (s === "draft")    return "draft";
  if (s === "inactive") return "paused";
  if (s === "expired")  return "expired";
  return "archived";
};

export default function EmployerJobs() {
  const [, navigate] = useLocation();
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<JobStatus | "all">("all");
  const [deptFilter, setDeptFilter] = useState("Tất cả");
  const [selected, setSelected] = useState<Job | null>(null);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const qParams = { companyId: 1 };
  const { data: rawJobs = [], isLoading } = useListEmployerJobs(qParams);
  const updateJobMutation = useUpdateJob({
    mutation: {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: getListEmployerJobsQueryKey(qParams) }),
      onError:   () => toast({ title: "❌ Lỗi cập nhật", variant: "destructive" }),
    },
  });

  const jobs: Job[] = rawJobs.map((j) => {
    const appCount = (j as any).applicationCount ?? 0;
    const sal = j.salaryMin
      ? `${Math.round(j.salaryMin / 1e6)}–${Math.round((j.salaryMax || j.salaryMin) / 1e6)} tr/tháng`
      : "Thỏa thuận";
    return {
      id: j.id.toString(),
      title: j.title,
      code: `JOB-${j.id}`,
      dept: j.industry || "—",
      type: j.jobType,
      workMode: j.jobType === "Remote" ? "remote" : j.jobType === "Hybrid" ? "hybrid" : "office",
      level: "—",
      location: j.location,
      headcount: 1,
      salary: sal,
      status: mapDbStatusToUi(j.status),
      apps: appCount,
      newApps: 0,
      views: 0,
      cvPassed: 0,
      interviewed: 0,
      offered: 0,
      hired: 0,
      posted: new Date(j.createdAt).toLocaleDateString("vi-VN"),
      deadline: "—",
      urgent: false,
      recruiter: "—",
      industry: j.industry || "—",
      skills: [],
      benefits: [],
    };
  });

  const filtered = jobs.filter(j => {
    const ms = !search || j.title.toLowerCase().includes(search.toLowerCase()) ||
      j.code.toLowerCase().includes(search.toLowerCase()) || j.dept.toLowerCase().includes(search.toLowerCase());
    const mStatus = statusFilter === "all" || j.status === statusFilter;
    const mDept = deptFilter === "Tất cả" || j.dept === deptFilter;
    return ms && mStatus && mDept;
  });

  const togglePause = (id: string) => {
    const job = jobs.find(j => j.id === id);
    if (!job) return;
    const newDbStatus = job.status === "published" ? "inactive" : "active";
    updateJobMutation.mutate(
      { id: parseInt(id, 10), data: { status: newDbStatus } },
      { onSuccess: () => toast({ title: `✅ ${newDbStatus === "inactive" ? "Đã tạm dừng" : "Đã kích hoạt"} tin tuyển dụng` }) }
    );
  };

  const handleBulkArchive = () => {
    const ids = Array.from(checked);
    ids.forEach(id => updateJobMutation.mutate({ id: parseInt(id, 10), data: { status: "inactive" } }));
    toast({ title: `Đã lưu trữ ${ids.length} tin` });
    setChecked(new Set());
  };

  const handleBulkDelete = () => {
    toast({ title: `Đã xóa ${checked.size} tin (demo)` });
    setChecked(new Set());
  };

  if (selected) {
    return (
      <EmployerAdminLayout>
        <JobDetail job={selected} onBack={() => setSelected(null)}
          onTogglePause={(id) => {
            togglePause(id);
            setSelected(j => j ? { ...j, status: (j.status === "published" ? "paused" : "published") as JobStatus } : null);
          }} />
      </EmployerAdminLayout>
    );
  }

  if (isLoading) {
    return (
      <EmployerAdminLayout>
        <div className="flex items-center justify-center h-64 text-slate-400">Đang tải danh sách tin...</div>
      </EmployerAdminLayout>
    );
  }

  const DEPT_OPTIONS = ["Tất cả", ...Array.from(new Set(jobs.map(j => j.dept)))];

  const totalApps = jobs.filter(j => j.status === "published").reduce((s, j) => s + j.apps, 0);

  return (
    <EmployerAdminLayout>
      <div className="max-w-7xl mx-auto">
        {/* Page header */}
        <div className="flex items-start justify-between mb-5 gap-4 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">Tin tuyển dụng</h1>
            <p className="text-slate-500 text-sm mt-0.5">
              {jobs.filter(j => j.status === "published").length} đang tuyển ·{" "}
              {jobs.filter(j => j.status === "draft").length} nháp ·{" "}
              {totalApps.toLocaleString("vi-VN")} tổng ứng viên
            </p>
          </div>
          <div className="flex gap-2 flex-wrap">
            <Button variant="outline" size="sm" className="rounded-xl gap-1.5"
              onClick={() => toast({ title: "Import danh sách tin" })}>
              <Upload className="w-4 h-4" />Import
            </Button>
            <Button variant="outline" size="sm" className="rounded-xl gap-1.5"
              onClick={() => toast({ title: "Xuất danh sách tin" })}>
              <Download className="w-4 h-4" />Export
            </Button>
            <Button size="sm" className="bg-blue-600 hover:bg-blue-500 rounded-xl gap-1.5"
              onClick={() => navigate("/employer/jobs/create")}>
              <Plus className="w-4 h-4" />Đăng tin tuyển dụng
            </Button>
          </div>
        </div>

        {/* Status KPI cards */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
          {(["all","published","draft","paused","expired"] as const).map(s => {
            const count = s === "all" ? jobs.length : jobs.filter(j => j.status === s).length;
            const cfg = s === "all"
              ? { label: "Tất cả", badge: "bg-slate-100 text-slate-700", dot: "bg-slate-400" }
              : STATUS_CFG[s];
            return (
              <button key={s} onClick={() => setStatusFilter(statusFilter === s ? "all" : s)}
                className={`rounded-2xl border p-3.5 text-left transition-all hover:shadow-md ${statusFilter === s ? "ring-2 ring-blue-400 ring-offset-1 shadow-md " + cfg.badge : "bg-white border-slate-100 hover:border-slate-200"}`}>
                <div className="text-2xl font-extrabold text-slate-800">{count}</div>
                <div className="flex items-center gap-1.5 mt-1">
                  <span className={`w-2 h-2 rounded-full ${cfg.dot}`} />
                  <span className="text-xs font-medium text-slate-600">{cfg.label}</span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Search + filters */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3 mb-4 flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input className="pl-9 rounded-xl h-9 text-sm" placeholder="Tìm tên, mã tin, phòng ban..."
              value={search} onChange={e => setSearch(e.target.value)} />
            {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-3.5 h-3.5 text-slate-400" /></button>}
          </div>
          <select className="border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white text-slate-700 outline-none"
            value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
            {DEPT_OPTIONS.map(d => <option key={d}>{d}</option>)}
          </select>

          {/* Bulk actions bar */}
          {checked.size > 0 && (
            <div className="flex items-center gap-2 bg-slate-800 text-white rounded-xl px-3 py-1.5">
              <span className="text-sm font-semibold">✓ {checked.size} tin</span>
              <div className="w-px h-4 bg-white/20 mx-1" />
              <button onClick={() => { Array.from(checked).forEach(id => updateJobMutation.mutate({ id: parseInt(id,10), data: { status: "active" } })); setChecked(new Set()); toast({ title: `Đã xuất bản ${checked.size} tin` }); }} className="text-xs hover:bg-emerald-500/40 px-2 py-1 rounded-lg font-medium flex items-center gap-1"><Play className="w-3 h-3" />Xuất bản</button>
              <button onClick={() => { Array.from(checked).forEach(id => updateJobMutation.mutate({ id: parseInt(id,10), data: { status: "inactive" } })); setChecked(new Set()); toast({ title: `Đã tạm dừng ${checked.size} tin` }); }} className="text-xs hover:bg-amber-500/40 px-2 py-1 rounded-lg font-medium flex items-center gap-1"><Pause className="w-3 h-3" />Dừng</button>
              <button onClick={handleBulkArchive} className="text-xs hover:bg-blue-500/40 px-2 py-1 rounded-lg font-medium flex items-center gap-1"><Archive className="w-3 h-3" />Lưu trữ</button>
              <button onClick={handleBulkDelete} className="text-xs hover:bg-red-500/40 px-2 py-1 rounded-lg font-medium flex items-center gap-1"><Trash2 className="w-3 h-3" />Xóa</button>
              <button onClick={() => setChecked(new Set())} className="opacity-60 hover:opacity-100 ml-1"><X className="w-4 h-4" /></button>
            </div>
          )}
        </div>

        {/* Jobs table */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs text-slate-500">
                <th className="px-4 py-3 w-8">
                  <input type="checkbox" className="w-4 h-4 accent-slate-800 cursor-pointer"
                    checked={filtered.length > 0 && filtered.every(j => checked.has(j.id))}
                    onChange={() => {
                      const allChecked = filtered.every(j => checked.has(j.id));
                      setChecked(allChecked ? new Set() : new Set(filtered.map(j => j.id)));
                    }} />
                </th>
                <th className="text-left px-4 py-3 font-semibold">Tin tuyển dụng</th>
                <th className="text-left px-3 py-3 font-semibold hidden md:table-cell">Địa điểm / Hình thức</th>
                <th className="text-center px-3 py-3 font-semibold hidden sm:table-cell">Số lượng</th>
                <th className="text-center px-3 py-3 font-semibold">Hồ sơ</th>
                <th className="text-left px-3 py-3 font-semibold">Trạng thái</th>
                <th className="text-left px-3 py-3 font-semibold hidden lg:table-cell">Ngày đăng</th>
                <th className="text-left px-3 py-3 font-semibold hidden lg:table-cell">Hết hạn</th>
                <th className="text-right px-4 py-3 font-semibold">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map(job => {
                const cfg = STATUS_CFG[job.status];
                return (
                  <tr key={job.id}
                    className={`transition-colors cursor-pointer hover:bg-slate-50/60 ${checked.has(job.id) ? "bg-blue-50/40" : ""} ${job.status === "archived" || job.status === "expired" ? "opacity-60" : ""}`}
                    onClick={() => setSelected(job)}>
                    <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" className="w-4 h-4 accent-slate-800 cursor-pointer"
                        checked={checked.has(job.id)} onChange={() => {
                          const n = new Set(checked);
                          n.has(job.id) ? n.delete(job.id) : n.add(job.id);
                          setChecked(n);
                        }} />
                    </td>

                    {/* Title */}
                    <td className="px-4 py-3">
                      <div className="flex items-start gap-2">
                        <div>
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-slate-800 hover:text-blue-600 transition-colors">{job.title}</span>
                            {job.urgent && <Badge className="bg-red-100 text-red-700 border-red-200 text-xs px-1.5 py-0">🔥</Badge>}
                          </div>
                          <div className="flex items-center gap-2 mt-0.5">
                            <span className="text-xs font-mono text-slate-400">{job.code}</span>
                            <span className="text-slate-200">·</span>
                            <span className="text-xs text-slate-400">{job.dept}</span>
                            <span className="text-slate-200">·</span>
                            <span className="text-xs text-slate-400">{job.level}</span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5 font-medium">{job.salary}</p>
                        </div>
                      </div>
                    </td>

                    {/* Location */}
                    <td className="px-3 py-3 hidden md:table-cell">
                      <div className="flex items-center gap-1 text-xs text-slate-600 mb-1">
                        <MapPin className="w-3 h-3 text-slate-400" />{job.location}
                      </div>
                      <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${WORK_MODE_BADGE[job.workMode] ?? "bg-slate-100 text-slate-600"}`}>{job.workMode}</span>
                    </td>

                    {/* Headcount */}
                    <td className="px-3 py-3 text-center hidden sm:table-cell">
                      <span className="font-bold text-slate-700">{job.headcount}</span>
                      <span className="text-xs text-slate-400 block">chỉ tiêu</span>
                    </td>

                    {/* Apps */}
                    <td className="px-3 py-3 text-center">
                      <span className={`font-extrabold text-lg ${job.apps > 0 ? "text-blue-600" : "text-slate-300"}`}>{job.apps}</span>
                      {job.newApps > 0 && <span className="text-xs font-bold text-emerald-600 block">+{job.newApps} mới</span>}
                    </td>

                    {/* Status */}
                    <td className="px-3 py-3">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${cfg.badge}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`} />{cfg.label}
                      </span>
                    </td>

                    {/* Posted */}
                    <td className="px-3 py-3 text-xs text-slate-500 hidden lg:table-cell">{job.posted}</td>

                    {/* Deadline */}
                    <td className="px-3 py-3 hidden lg:table-cell">
                      <span className={`text-xs font-medium ${job.deadline === "—" ? "text-slate-300" : job.status === "expired" ? "text-red-500" : "text-slate-600"}`}>
                        {job.deadline}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                      <div className="flex items-center justify-end gap-0.5">
                        <button title="Xem chi tiết" onClick={() => setSelected(job)} className="p-1.5 hover:bg-blue-100 rounded-lg transition-colors group">
                          <Eye className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
                        </button>
                        <button title="Chỉnh sửa" onClick={() => navigate("/employer/jobs/create")} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors group">
                          <Edit2 className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700" />
                        </button>
                        <button title="Sao chép" onClick={() => toast({ title: "Đã sao chép tin (demo)" })} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors group">
                          <Copy className="w-3.5 h-3.5 text-slate-400 group-hover:text-slate-700" />
                        </button>
                        <button title={job.status === "published" ? "Tạm dừng" : "Tiếp tục"}
                          onClick={() => { togglePause(job.id); toast({ title: job.status === "published" ? "Đã tạm dừng" : "Đã tiếp tục tuyển dụng" }); }}
                          className="p-1.5 hover:bg-amber-100 rounded-lg transition-colors group">
                          {job.status === "published" ? <Pause className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-600" /> : <Play className="w-3.5 h-3.5 text-slate-400 group-hover:text-emerald-600" />}
                        </button>
                        <button title="Xóa" onClick={() => { updateJobMutation.mutate({ id: parseInt(job.id,10), data: { status: "inactive" } }); toast({ title: "Đã xóa tin tuyển dụng" }); }}
                          className="p-1.5 hover:bg-red-100 rounded-lg transition-colors group">
                          <Trash2 className="w-3.5 h-3.5 text-slate-400 group-hover:text-red-500" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filtered.length === 0 && (
            <div className="text-center py-14 text-slate-400">
              <Briefcase className="w-10 h-10 mx-auto mb-3 opacity-20" />
              <p className="font-medium text-slate-500">Không tìm thấy tin tuyển dụng</p>
              <p className="text-sm mt-1 mb-4">Thử thay đổi bộ lọc hoặc tạo tin mới</p>
              <Button size="sm" className="bg-blue-600 hover:bg-blue-500 rounded-xl gap-1.5"
                onClick={() => navigate("/employer/jobs/create")}>
                <Plus className="w-4 h-4" />Đăng tin mới
              </Button>
            </div>
          )}

          <div className="px-5 py-3 border-t border-slate-100 bg-slate-50/60 flex items-center justify-between text-xs text-slate-400">
            <span>Hiển thị <strong className="text-slate-600">{filtered.length}</strong> / {jobs.length} tin</span>
            <span>{filtered.reduce((s, j) => s + j.apps, 0).toLocaleString("vi-VN")} tổng ứng viên trong kết quả lọc</span>
          </div>
        </div>
      </div>
    </EmployerAdminLayout>
  );
}
