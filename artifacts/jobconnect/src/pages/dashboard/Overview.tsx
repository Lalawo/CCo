import {
  useGetDashboardStats, getGetDashboardStatsQueryKey,
  useGetApplicationPipeline, getGetApplicationPipelineQueryKey,
  useListJobs, getListJobsQueryKey,
  useListCareerFairs, getListCareerFairsQueryKey,
} from "@workspace/api-client-react";
import { Link } from "wouter";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Briefcase, Building2, GraduationCap, FileText, Users, Calendar, ArrowRight, ChevronRight, MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSiteFeatures } from "@/hooks/use-site-features";

const PIPELINE_STAGES = [
  { key: "applied" as const, label: "Đã nộp", color: "bg-slate-400", text: "text-slate-600", light: "bg-slate-50" },
  { key: "screening" as const, label: "Sàng lọc", color: "bg-blue-500", text: "text-blue-600", light: "bg-blue-50" },
  { key: "interview" as const, label: "Phỏng vấn", color: "bg-indigo-500", text: "text-indigo-600", light: "bg-indigo-50" },
  { key: "offer" as const, label: "Đề nghị", color: "bg-amber-500", text: "text-amber-600", light: "bg-amber-50" },
  { key: "hired" as const, label: "Đã tuyển", color: "bg-emerald-500", text: "text-emerald-600", light: "bg-emerald-50" },
];

function apiErrorMessage(error: unknown) {
  if (!(error instanceof Error)) return "Vui lòng thử lại sau.";
  const status = "status" in error ? (error as Error & { status?: number }).status : undefined;
  if (status === 401) return "Cần đăng nhập để xem dữ liệu này. " + error.message;
  if (status === 403) return "Bạn không có quyền xem dữ liệu này. " + error.message;
  return error.message;
}

export default function Overview() {
  const { data: stats, isLoading: isStatsLoading, isError: isStatsError, error: statsError } = useGetDashboardStats({ query: { queryKey: getGetDashboardStatsQueryKey() } });
  const { data: pipeline, isLoading: isPipelineLoading, isError: isPipelineError, error: pipelineError } = useGetApplicationPipeline({ query: { queryKey: getGetApplicationPipelineQueryKey() } });
  const { data: recentJobs, isLoading: isJobsLoading, isError: isJobsError, error: jobsError } = useListJobs({ limit: 4 }, { query: { queryKey: getListJobsQueryKey({ limit: 4 }) } });
  const { data: upcomingFairs, isLoading: isFairsLoading, isError: isFairsError, error: fairsError } = useListCareerFairs({
    query: { queryKey: getListCareerFairsQueryKey() },
  });
  const { data: siteFeatures } = useSiteFeatures();
  const careerFairVisible = siteFeatures?.careerFairVisible === true;

  const totalPipeline = pipeline ? Object.values(pipeline).reduce((a, b) => a + (b as number), 0) : 0;

  const statCards = [
    { label: "Việc làm đang tuyển", value: stats?.totalJobs, icon: Briefcase, bg: "bg-blue-50", text: "text-blue-600" },
    { label: "Doanh nghiệp", value: stats?.totalCompanies, icon: Building2, bg: "bg-emerald-50", text: "text-emerald-600" },
    { label: "Trường đại học", value: stats?.totalSchools, icon: GraduationCap, bg: "bg-violet-50", text: "text-violet-600" },
    { label: "Tổng ứng viên", value: stats?.totalCandidates, icon: Users, bg: "bg-orange-50", text: "text-orange-600" },
    { label: "Lượt ứng tuyển", value: stats?.totalApplications, icon: FileText, bg: "bg-red-50", text: "text-red-600" },
    { label: "Sự kiện đang hoạt động", value: stats?.activeCareerFairs, icon: Calendar, bg: "bg-amber-50", text: "text-amber-600" },
  ].filter(card => card.label !== "Sự kiện đang hoạt động" || careerFairVisible);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-2xl font-bold font-display">Tổng quan hệ thống</h2>
            <p className="text-slate-500 text-sm mt-0.5">Xin chào! Đây là tình hình tuyển dụng của bạn hôm nay.</p>
          </div>
          <Button asChild>
            <Link href="/dang-tin" className="gap-2">
              <Briefcase className="w-4 h-4" /> Đăng tin mới
            </Link>
          </Button>
        </div>

        {isStatsError && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Không thể tải thống kê: {apiErrorMessage(statsError)}</div>}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
          {statCards.map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="bg-white rounded-2xl p-5 border shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-11 h-11 rounded-xl ${stat.bg} flex items-center justify-center`}>
                    <Icon className={`w-5 h-5 ${stat.text}`} />
                  </div>
                  <span className="text-xs text-slate-400 text-right leading-snug max-w-20">API</span>
                </div>
                <p className="text-3xl font-bold text-slate-900 mb-1">{isStatsLoading ? "…" : isStatsError ? "—" : stat.value ?? 0}</p>
                <p className="text-sm text-slate-500">{stat.label}</p>
              </div>
            );
          })}
        </div>

        {/* Pipeline & Quick actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Pipeline */}
          <div className="lg:col-span-2 bg-white rounded-2xl border shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="font-bold text-lg">Pipeline ứng tuyển</h3>
                <p className="text-slate-500 text-sm">Tổng: {totalPipeline} ứng viên</p>
              </div>
              <Button variant="outline" size="sm" asChild>
                <Link href="/ung-tuyen">Xem chi tiết <ChevronRight className="w-3.5 h-3.5 ml-1" /></Link>
              </Button>
            </div>

            {isPipelineError ? (
              <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">Không thể tải pipeline: {apiErrorMessage(pipelineError)}</div>
            ) : isPipelineLoading ? (
              <div className="h-32 bg-slate-100 animate-pulse rounded-xl" />
            ) : pipeline ? (
              <div className="space-y-4">
                {/* Progress bar */}
                <div className="flex h-3 rounded-full overflow-hidden gap-px">
                  {PIPELINE_STAGES.map((stage) => {
                    const val = pipeline[stage.key] as number ?? 0;
                    const pct = totalPipeline > 0 ? (val / totalPipeline) * 100 : 0;
                    return pct > 0 ? (
                      <div key={stage.key} className={`${stage.color} transition-all`} style={{ width: `${pct}%` }} title={`${stage.label}: ${val}`} />
                    ) : null;
                  })}
                </div>

                {/* Stage cards */}
                <div className="grid grid-cols-5 gap-3 mt-4">
                  {PIPELINE_STAGES.map((stage) => {
                    const val = pipeline[stage.key] as number ?? 0;
                    return (
                      <div key={stage.key} className={`${stage.light} rounded-xl p-3 text-center border`}>
                        <p className={`text-2xl font-bold ${stage.text}`}>{val}</p>
                        <p className="text-xs text-slate-500 mt-0.5 leading-tight">{stage.label}</p>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Chưa có dữ liệu pipeline.</p>
            )}
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl border shadow-sm p-6">
            <h3 className="font-bold mb-5">Thao tác nhanh</h3>
            <div className="space-y-2.5">
              {[
                { label: "Đăng tin tuyển dụng", icon: Briefcase, href: "/dang-tin", color: "bg-primary/10 text-primary" },
                { label: "Tìm ứng viên", icon: Users, href: "/ung-vien", color: "bg-blue-50 text-blue-600" },
                { label: "Quản lý ứng tuyển", icon: FileText, href: "/ung-tuyen", color: "bg-emerald-50 text-emerald-600" },
                { label: "Xem sự kiện", icon: Calendar, href: "/career-fair", color: "bg-amber-50 text-amber-600" },
              ].filter(action => action.href !== "/career-fair" || careerFairVisible).map((action) => {
                const Icon = action.icon;
                return (
                  <Link key={action.label} href={action.href} className="flex items-center justify-between p-3 rounded-xl border hover:border-primary/30 hover:bg-slate-50 transition-all group">
                    <div className="flex items-center gap-3">
                      <div className={`w-8 h-8 rounded-lg ${action.color} flex items-center justify-center shrink-0`}>
                        <Icon className="w-4 h-4" />
                      </div>
                      <span className="text-sm font-medium text-slate-700 group-hover:text-primary transition-colors">{action.label}</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-primary transition-colors" />
                  </Link>
                );
              })}
            </div>
          </div>
        </div>

        {/* Recent Jobs & Upcoming Fairs */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Jobs */}
          <div className="bg-white rounded-2xl border shadow-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold">Việc làm mới đăng</h3>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/viec-lam">Xem tất cả</Link>
              </Button>
            </div>
            <div className="space-y-3">
              {isJobsError && <div role="alert" className="text-sm text-red-700">Không thể tải tin tuyển dụng: {apiErrorMessage(jobsError)}</div>}
              {isJobsLoading && <p className="text-sm text-slate-500">Đang tải tin tuyển dụng...</p>}
              {recentJobs?.slice(0, 4).map((job) => (
                <div key={job.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 border flex items-center justify-center shrink-0">
                    <Briefcase className="w-5 h-5 text-slate-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{job.title}</p>
                    <p className="text-xs text-slate-500 truncate">{job.companyName || job.schoolName || "Doanh nghiệp chưa cập nhật"} · {job.location}</p>
                  </div>
                </div>
              ))}
              {!isJobsLoading && !isJobsError && !recentJobs?.length && <p className="text-sm text-slate-400 text-center py-4">Chưa có dữ liệu</p>}
            </div>
          </div>

          {/* Upcoming Career Fairs */}
          {careerFairVisible && <div className="bg-white rounded-2xl border shadow-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-bold">Sự kiện</h3>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/career-fair">Xem tất cả</Link>
              </Button>
            </div>
            <div className="space-y-3">
              {isFairsError && <div role="alert" className="text-sm text-red-700">Không thể tải sự kiện: {apiErrorMessage(fairsError)}</div>}
              {isFairsLoading && <p className="text-sm text-slate-500">Đang tải sự kiện...</p>}
              {upcomingFairs?.slice(0, 3).map((fair, i) => (
                <div key={fair.id} className="flex items-start gap-3 p-3 rounded-xl hover:bg-slate-50 transition-colors">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${i === 0 ? "bg-primary/10" : i === 1 ? "bg-blue-50" : "bg-emerald-50"}`}>
                    <Calendar className={`w-5 h-5 ${i === 0 ? "text-primary" : i === 1 ? "text-blue-600" : "text-emerald-600"}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm line-clamp-1">{fair.name}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3" />{fair.location}
                    </p>
                  </div>
                  <Badge className={`shrink-0 text-xs ${fair.status === "active" ? "bg-green-50 text-green-700 border-green-200" : "bg-blue-50 text-blue-700 border-blue-200"}`}>
                    {fair.status === "active" ? "Đang diễn ra" : fair.status === "upcoming" ? "Sắp diễn ra" : fair.status}
                  </Badge>
                </div>
              ))}
              {!isFairsLoading && !isFairsError && !upcomingFairs?.length && <p className="text-sm text-slate-400 text-center py-4">Chưa có sự kiện</p>}
            </div>
          </div>}
        </div>
      </div>
    </DashboardLayout>
  );
}
