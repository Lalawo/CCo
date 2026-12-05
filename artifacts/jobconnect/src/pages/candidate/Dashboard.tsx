import CandidateLayout from "@/components/layout/CandidateLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import {
  FileText, Eye, Bookmark, Bell, Briefcase, Calendar, Star,
  Zap, ChevronRight, ArrowRight, Award, DollarSign,
  TrendingUp, CheckCircle2,
} from "lucide-react";
import {
  useGetCandidateStats,
  useListCandidateApplications,
} from "@workspace/api-client-react";

const STATUS_VN: Record<string, string> = {
  applied:   "Đã nộp",
  screening: "Sàng lọc",
  interview: "Phỏng vấn",
  offer:     "Offer",
  hired:     "Đã tuyển",
};
const STATUS_COLOR: Record<string, string> = {
  applied:   "bg-slate-100 text-slate-600 border-slate-200",
  screening: "bg-blue-100 text-blue-700 border-blue-200",
  interview: "bg-violet-100 text-violet-700 border-violet-200",
  offer:     "bg-amber-100 text-amber-700 border-amber-200",
  hired:     "bg-emerald-100 text-emerald-700 border-emerald-200",
};

const ACTIVITY = [
  { icon: "🎤", text: "Grab Vietnam mời phỏng vấn System Design — 18/06 14:00",       time: "2 giờ trước" },
  { icon: "🎉", text: "KMS Technology gửi Offer Letter — React Developer 22tr/tháng", time: "5 giờ trước" },
  { icon: "👁",  text: "FPT Software xem hồ sơ của bạn",                               time: "8 giờ trước" },
  { icon: "👁",  text: "Shopee Vietnam xem CV của bạn",                                 time: "1 ngày trước" },
  { icon: "💡", text: "12 việc làm mới phù hợp với profile của bạn — Match > 88%",     time: "2 ngày trước" },
];

const VIEWERS = [
  { company: "FPT Software",   role: "Technical Recruiter", time: "2 giờ trước",  logo: "FPT" },
  { company: "Grab Vietnam",   role: "HR Manager",          time: "5 giờ trước",  logo: "GRB" },
  { company: "Shopee Vietnam", role: "Engineering Lead",    time: "1 ngày trước", logo: "SHP" },
];

const SUGGEST_JOBS = [
  { company: "Grab Vietnam",   pos: "Senior Frontend Engineer", salary: "30–45tr", match: 97, color: "from-green-500 to-teal-600" },
  { company: "Shopee Vietnam", pos: "Software Engineer",        salary: "25–35tr", match: 93, color: "from-orange-500 to-red-500" },
  { company: "VNPAY",          pos: "Frontend Developer",       salary: "18–25tr", match: 89, color: "from-blue-600 to-blue-800" },
];

export default function CandidateDashboard() {
  const CANDIDATE_ID = 1;

  const { data: stats } = useGetCandidateStats({ candidateId: CANDIDATE_ID });
  const { data: applications = [] } = useListCandidateApplications({ candidateId: CANDIDATE_ID });

  const pipelineSummary = [
    { label: "Applied",   count: stats?.appliedCount   ?? 0, color: "bg-slate-400" },
    { label: "Screening", count: stats?.screeningCount ?? 0, color: "bg-blue-500"  },
    { label: "Interview", count: stats?.interviewCount ?? 0, color: "bg-amber-500" },
    { label: "Offer",     count: stats?.offerCount     ?? 0, color: "bg-emerald-500" },
  ];
  const totalPipeline = stats?.totalApplications ?? 0;

  const kpis = [
    { label: "Hồ sơ hoàn thiện",  value: "82%",                                icon: Award,    color: "from-violet-500 to-blue-600",   href: "/candidate/profile" },
    { label: "Lượt xem hồ sơ",    value: 234,                                  icon: Eye,      color: "from-blue-500 to-cyan-500",     href: "/candidate/profile-views" },
    { label: "CV đã tạo",          value: 3,                                   icon: FileText, color: "from-indigo-500 to-violet-600", href: "/candidate/cv" },
    { label: "Việc đã lưu",        value: 6,                                   icon: Bookmark, color: "from-amber-500 to-orange-500",  href: "/candidate/saved-jobs" },
    { label: "Đã ứng tuyển",       value: stats?.totalApplications ?? 0,       icon: Briefcase,color: "from-teal-500 to-emerald-500",  href: "/candidate/applied-jobs" },
    { label: "Lịch phỏng vấn",     value: stats?.interviewCount ?? 0,          icon: Calendar, color: "from-rose-500 to-pink-500",     href: "/candidate/interviews" },
    { label: "Offer nhận được",    value: stats?.offerCount ?? 0,              icon: Star,     color: "from-emerald-500 to-green-600", href: "/candidate/offers" },
    { label: "Thông báo mới",      value: 5,                                   icon: Bell,     color: "from-red-500 to-rose-600",      href: "/candidate/notifications" },
  ];

  return (
    <CandidateLayout>
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Welcome banner */}
        <div className="bg-gradient-to-r from-violet-600 via-blue-600 to-indigo-600 rounded-2xl p-6 text-white relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-40 h-40 bg-white/5 rounded-full" />
          <div className="absolute -right-4 -bottom-10 w-60 h-60 bg-white/5 rounded-full" />
          <div className="relative flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-violet-200 text-sm font-semibold mb-1">💼 Candidate Portal</p>
              <h1 className="text-2xl font-extrabold mb-1">Xin chào! 👋</h1>
              <p className="text-white/80 text-sm mb-3">
                Hồ sơ của bạn được <strong>47 nhà tuyển dụng</strong> xem tuần này — Top 12% ứng viên Frontend tại Hà Nội
              </p>
              <div className="flex gap-3 flex-wrap">
                <div className="bg-white/15 backdrop-blur rounded-xl px-3 py-2">
                  <p className="text-xs text-white/60 mb-1">Hoàn thiện hồ sơ</p>
                  <div className="flex items-center gap-2">
                    <div className="w-24 h-1.5 bg-white/20 rounded-full"><div className="h-full bg-white rounded-full" style={{ width: "82%" }} /></div>
                    <span className="text-sm font-bold">82%</span>
                  </div>
                </div>
                <div className="bg-white/15 backdrop-blur rounded-xl px-3 py-2">
                  <p className="text-xs text-white/60 mb-1">Kinh nghiệm</p>
                  <p className="text-sm font-bold">3 năm <span className="text-white/60 font-normal">· Frontend</span></p>
                </div>
                <div className="bg-white/15 backdrop-blur rounded-xl px-3 py-2">
                  <p className="text-xs text-white/60 mb-1">AI Match Score</p>
                  <p className="text-sm font-bold flex items-center gap-1.5"><Zap className="w-3.5 h-3.5" />Top 12%</p>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Link href="/candidate/cv"><Button size="sm" className="bg-white text-violet-700 hover:bg-violet-50 font-bold rounded-xl gap-2"><FileText className="w-4 h-4" />CV</Button></Link>
              <Link href="/viec-lam"><Button size="sm" variant="outline" className="border-white/30 text-white hover:bg-white/10 rounded-xl gap-2"><ArrowRight className="w-4 h-4" />Tìm việc</Button></Link>
            </div>
          </div>
        </div>

        {/* KPI */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {kpis.map(k => {
            const Icon = k.icon;
            return (
              <Link key={k.label} href={k.href} className="bg-white rounded-2xl border border-slate-100 p-4 hover:shadow-md hover:border-violet-200 transition-all block">
                  <div className={`w-9 h-9 rounded-xl bg-gradient-to-br ${k.color} flex items-center justify-center mb-3`}>
                    <Icon className="w-5 h-5 text-white" />
                  </div>
                  <p className="text-2xl font-extrabold text-slate-800 leading-none mb-1">{k.value}</p>
                  <p className="text-xs text-slate-500 font-medium">{k.label}</p>
              </Link>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Pipeline + Applications */}
          <div className="lg:col-span-2 space-y-5">
            {/* ATS pipeline summary */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-extrabold text-slate-800 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-violet-600" />Pipeline ứng tuyển</h2>
                <Link href="/candidate/applied-jobs"><a className="text-xs text-violet-600 hover:underline flex items-center gap-1">Chi tiết<ChevronRight className="w-3.5 h-3.5" /></a></Link>
              </div>
              <div className="flex gap-4 mb-3">
                {pipelineSummary.map(p => (
                  <div key={p.label} className="flex-1 text-center">
                    <div className={`text-2xl font-extrabold ${p.label === "Offer" ? "text-emerald-600" : "text-slate-700"}`}>{p.count}</div>
                    <div className="text-xs text-slate-400 font-medium mt-0.5">{p.label}</div>
                  </div>
                ))}
              </div>
              <div className="h-2.5 rounded-full overflow-hidden flex gap-0.5">
                {pipelineSummary.map(p => (
                  <div key={p.label} className={`${p.color} rounded-full`} style={{ flex: Math.max(p.count, 0.01) }} title={`${p.label}: ${p.count}`} />
                ))}
              </div>
              <p className="text-xs text-slate-400 mt-2">{totalPipeline} đơn ứng tuyển tổng cộng</p>
            </div>

            {/* Recent Applications */}
            {applications.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-100 p-5">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-extrabold text-slate-800 flex items-center gap-2">
                    <Briefcase className="w-5 h-5 text-violet-600" />Đơn ứng tuyển gần đây
                  </h2>
                  <Link href="/candidate/applied-jobs"><a className="text-xs text-violet-600 hover:underline flex items-center gap-1">Xem tất cả<ChevronRight className="w-3.5 h-3.5" /></a></Link>
                </div>
                <div className="space-y-2">
                  {applications.slice(0, 4).map((app) => (
                    <div key={app.id} className="flex items-center gap-3 p-3 bg-slate-50 border border-slate-100 rounded-xl hover:border-violet-200 transition-colors">
                      <div className="w-10 h-10 bg-gradient-to-br from-violet-500 to-blue-600 rounded-xl flex items-center justify-center text-white font-extrabold text-xs shrink-0">
                        {((app as any).companyName ?? "?")[0]}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-slate-800 truncate">{(app as any).jobTitle ?? "—"}</p>
                        <p className="text-xs text-slate-500">{(app as any).companyName ?? "—"}</p>
                      </div>
                      <Badge className={`text-xs ${STATUS_COLOR[app.status ?? "applied"]} shrink-0`}>
                        {STATUS_VN[app.status ?? "applied"]}
                      </Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Offer pending */}
            {(stats?.offerCount ?? 0) > 0 && (
              <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-5">
                <div className="flex items-center justify-between mb-3">
                  <h2 className="font-extrabold text-slate-800 flex items-center gap-2"><Star className="w-5 h-5 text-emerald-600" />Offer đang chờ phản hồi</h2>
                  <Link href="/candidate/offers"><a className="text-xs text-emerald-600 hover:underline flex items-center gap-1">Xem tất cả<ChevronRight className="w-3.5 h-3.5" /></a></Link>
                </div>
                {applications.filter(a => a.status === "offer").map((app) => (
                  <div key={app.id} className="flex items-center gap-4 p-3 bg-white border border-emerald-200 rounded-xl mb-2">
                    <div className="w-11 h-11 bg-gradient-to-br from-emerald-100 to-teal-100 rounded-xl flex items-center justify-center text-emerald-700 font-extrabold text-sm shrink-0">
                      {((app as any).companyName ?? "?").slice(0, 3)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-extrabold text-slate-800 text-sm">{(app as any).companyName}</p>
                      <p className="text-xs text-slate-600">{(app as any).jobTitle}</p>
                    </div>
                    <Link href="/candidate/offers">
                      <Button size="sm" className="mt-1 rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Phản hồi</Button>
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Activity + Profile viewers */}
          <div className="space-y-5">
            {/* Who viewed */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-extrabold text-slate-800 flex items-center gap-2"><Eye className="w-5 h-5 text-blue-600" />NTD xem hồ sơ</h2>
                <Link href="/candidate/profile-views"><a className="text-xs text-violet-600 hover:underline">Xem tất cả</a></Link>
              </div>
              <div className="space-y-3">
                {VIEWERS.map((v, i) => (
                  <div key={i} className="flex items-center gap-3 p-2.5 rounded-xl hover:bg-slate-50 transition-colors">
                    <div className="w-9 h-9 bg-gradient-to-br from-blue-100 to-violet-100 rounded-lg flex items-center justify-center text-blue-700 font-extrabold text-xs shrink-0">{v.logo}</div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-bold text-slate-800 truncate">{v.company}</p>
                      <p className="text-xs text-slate-400">{v.role} · {v.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Activity */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-extrabold text-slate-800">Hoạt động</h2>
                <Link href="/candidate/notifications"><a className="text-xs text-violet-600 hover:underline">Tất cả</a></Link>
              </div>
              <div className="space-y-3">
                {ACTIVITY.map((a, i) => (
                  <div key={i} className="flex items-start gap-3 pb-3 border-b border-slate-50 last:border-0 last:pb-0">
                    <span className="text-xl leading-none mt-0.5">{a.icon}</span>
                    <div>
                      <p className="text-xs text-slate-700 leading-relaxed">{a.text}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{a.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Suggested jobs */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-extrabold text-slate-800 flex items-center gap-2">
              <Zap className="w-5 h-5 text-violet-600" />Việc làm phù hợp nhất
              <Badge className="bg-gradient-to-r from-violet-500 to-blue-500 text-white border-0 text-xs">AI gợi ý</Badge>
            </h2>
            <Link href="/viec-lam"><a className="text-xs text-violet-600 hover:underline flex items-center gap-1">Tìm thêm<ArrowRight className="w-3.5 h-3.5" /></a></Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SUGGEST_JOBS.map((j, i) => (
              <div key={i} className="border border-slate-100 rounded-2xl p-4 hover:shadow-md hover:border-violet-200 transition-all cursor-pointer group">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${j.color} flex items-center justify-center text-white font-bold text-sm mb-3`}>
                  {j.company.split(" ").map(w => w[0]).join("").slice(0, 2)}
                </div>
                <p className="font-bold text-slate-800 text-sm mb-0.5 group-hover:text-violet-600 transition-colors">{j.pos}</p>
                <p className="text-xs text-slate-500 mb-2">{j.company}</p>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-lg flex items-center gap-1"><DollarSign className="w-3 h-3" />{j.salary}</span>
                  <span className="text-xs font-bold text-violet-600 flex items-center gap-1"><Zap className="w-3 h-3" />{j.match}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </CandidateLayout>
  );
}
