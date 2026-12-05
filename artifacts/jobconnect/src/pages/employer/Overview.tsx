import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useAuth } from "@/contexts/AuthContext";
import {
  useGetEmployerStats,
  useListEmployerJobs,
  useListEmployerApplications,
} from "@workspace/api-client-react";
import {
  Briefcase, Users, FileText, TrendingUp, TrendingDown,
  Clock, Zap, Plus,
} from "lucide-react";

const STAGE_BADGE: Record<string, string> = {
  applied:   "bg-slate-100 text-slate-600 border-slate-200",
  screening: "bg-blue-100 text-blue-700 border-blue-200",
  interview: "bg-violet-100 text-violet-700 border-violet-200",
  offer:     "bg-amber-100 text-amber-700 border-amber-200",
  hired:     "bg-emerald-100 text-emerald-700 border-emerald-200",
};
const STATUS_VN: Record<string, string> = {
  applied:   "Đã nộp",
  screening: "Sàng lọc",
  interview: "Phỏng vấn",
  offer:     "Offer",
  hired:     "Đã tuyển",
};
const MONTHLY_APPS = [18, 24, 31, 28, 35, 42, 38, 48, 52, 45, 58, 65];
const maxApp = Math.max(...MONTHLY_APPS);
const MONTHS = ["T1","T2","T3","T4","T5","T6","T7","T8","T9","T10","T11","T12"];

export default function EmployerOverview() {
  const { user } = useAuth();

  const COMPANY_ID = 1;

  const { data: stats } = useGetEmployerStats({ companyId: COMPANY_ID });
  const { data: jobs = [] } = useListEmployerJobs({ companyId: COMPANY_ID });
  const { data: recentApps = [] } = useListEmployerApplications({ companyId: COMPANY_ID, limit: 5 });

  const pipeline = [
    { stage: "Đã nộp",    count: stats?.totalApplications ?? 0, color: "bg-slate-400",  text: "text-slate-700" },
    { stage: "Sàng lọc",  count: stats?.screeningCount ?? 0,    color: "bg-blue-500",   text: "text-blue-700" },
    { stage: "Phỏng vấn", count: stats?.interviewCount ?? 0,    color: "bg-violet-500", text: "text-violet-700" },
    { stage: "Offer",     count: stats?.offerCount ?? 0,        color: "bg-amber-500",  text: "text-amber-700" },
    { stage: "Đã tuyển",  count: stats?.hiredCount ?? 0,        color: "bg-emerald-500",text: "text-emerald-700" },
  ];
  const pipelineTotal = Math.max(stats?.totalApplications ?? 1, 1);

  const kpis = [
    { label: "Tin tuyển dụng đang mở", value: String(stats?.openJobs ?? "—"),         change: "+3",    up: true,  icon: Briefcase, color: "text-blue-600 bg-blue-50 border-blue-100" },
    { label: "Tổng ứng viên",          value: String(stats?.totalApplications ?? "—"), change: "+18.3%",up: true,  icon: Users,     color: "text-violet-600 bg-violet-50 border-violet-100" },
    { label: "Đang phỏng vấn",         value: String(stats?.interviewCount ?? "—"),    change: "+2",    up: true,  icon: FileText,  color: "text-emerald-600 bg-emerald-50 border-emerald-100" },
    { label: "Thời gian tuyển TB",     value: "18 ngày",                               change: "-3",    up: true,  icon: Clock,     color: "text-orange-600 bg-orange-50 border-orange-100" },
  ];

  return (
    <EmployerAdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Tổng quan Tuyển dụng</h1>
            <p className="text-slate-500 text-sm mt-0.5">{user?.tenantName} · Tháng 6/2026</p>
          </div>
          <div className="flex gap-2">
            <Link href="/employer/jobs">
              <Button size="sm" className="bg-blue-600 hover:bg-blue-500 gap-1.5">
                <Plus className="w-4 h-4" />Đăng tin mới
              </Button>
            </Link>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className={`bg-white rounded-2xl border p-4 ${k.color.split(" ").slice(2).join(" ")}`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${k.color.split(" ").slice(0, 2).join(" ")}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="text-xl font-bold text-slate-800">{k.value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{k.label}</div>
                <div className={`flex items-center gap-1 text-xs font-medium mt-1.5 ${k.up ? "text-green-600" : "text-red-600"}`}>
                  {k.up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {k.change} so với tháng trước
                </div>
              </div>
            );
          })}
        </div>

        {/* Pipeline + Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
          {/* ATS Pipeline */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800">Pipeline ứng tuyển</h3>
              <Link href="/employer/applications">
                <Button variant="ghost" size="sm" className="text-blue-600 text-xs">Chi tiết →</Button>
              </Link>
            </div>
            <div className="space-y-3">
              {pipeline.map((p) => (
                <div key={p.stage}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <div className="flex items-center gap-2">
                      <div className={`w-2 h-2 rounded-full ${p.color}`} />
                      <span className="text-slate-700">{p.stage}</span>
                    </div>
                    <span className={`font-bold ${p.text}`}>{p.count}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full">
                    <div className={`h-full rounded-full ${p.color}`} style={{ width: `${(p.count / pipelineTotal) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
              <span>Tổng ứng viên</span>
              <span className="font-bold text-emerald-600">{pipelineTotal}</span>
            </div>
          </div>

          {/* Applications chart */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800">Lượt ứng tuyển theo tháng</h3>
              <Badge variant="secondary">2026</Badge>
            </div>
            <div className="flex items-end gap-1.5 h-32">
              {MONTHLY_APPS.map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div
                    className={`w-full rounded-t-md transition-all cursor-default ${i === 5 ? "bg-blue-600" : "bg-blue-200 hover:bg-blue-400"}`}
                    style={{ height: `${(v / maxApp) * 100}%` }}
                    title={`${v} ứng viên`}
                  />
                  <span className="text-xs text-slate-400">{MONTHS[i]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Open jobs + recent applications */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
          {/* Open jobs */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800">Tin đang tuyển ({jobs.length})</h3>
              <Link href="/employer/jobs">
                <Button variant="ghost" size="sm" className="text-blue-600 text-xs">Xem tất cả →</Button>
              </Link>
            </div>
            {jobs.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">Chưa có tin tuyển dụng nào</p>
            ) : (
              <div className="space-y-3">
                {jobs.slice(0, 5).map((job) => (
                  <div key={job.id} className="flex items-start justify-between gap-3 py-2.5 border-b border-slate-50 last:border-0">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="text-sm font-semibold text-slate-800 truncate">{job.title}</p>
                        {job.status === "active" && (
                          <Badge className="bg-green-100 text-green-700 border-green-200 text-xs px-1.5 py-0">Đang mở</Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{job.location ?? job.province}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-bold text-slate-800">{(job as any).applicationCount ?? 0}</p>
                      <p className="text-xs text-slate-400">ứng viên</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Recent applications */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800">Ứng viên mới nhất</h3>
              <Link href="/employer/applications">
                <Button variant="ghost" size="sm" className="text-blue-600 text-xs">Xem tất cả →</Button>
              </Link>
            </div>
            {recentApps.length === 0 ? (
              <p className="text-sm text-slate-400 text-center py-6">Chưa có ứng viên nào</p>
            ) : (
              <div className="space-y-2">
                {recentApps.map((app) => {
                  const name = (app as any).candidateName ?? "Ứng viên";
                  return (
                    <div key={app.id} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                      <div className="w-9 h-9 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                        {name[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800">{name}</p>
                        <p className="text-xs text-slate-400 truncate">{(app as any).jobTitle}</p>
                      </div>
                      <div className="text-center shrink-0">
                        <div className="flex items-center gap-1 text-xs">
                          <Zap className="w-3 h-3 text-amber-500" />
                          <span className="font-bold text-slate-700">—%</span>
                        </div>
                        <span className="text-xs text-slate-400">AI match</span>
                      </div>
                      <Badge className={`${STAGE_BADGE[app.status ?? "applied"]} text-xs shrink-0`}>
                        {STATUS_VN[app.status ?? "applied"]}
                      </Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </EmployerAdminLayout>
  );
}
