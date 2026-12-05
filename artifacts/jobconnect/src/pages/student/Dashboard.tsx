import StudentLayout from "@/components/layout/StudentLayout";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Award, FileText, Eye, GraduationCap, Camera, CalendarDays, Briefcase,
  Bell, TrendingUp, Bot, ChevronRight, ArrowRight, BookOpen,
  Zap, CheckCircle2, AlertCircle,
} from "lucide-react";
import { useGetCandidateStats } from "@workspace/api-client-react";
import { useSiteFeatures } from "@/hooks/use-site-features";

const ACTIVITY = [
  { icon:"🎓", text:"Hoàn thành báo cáo tuần 2 thực tập tại FPT Software",          time:"1 giờ trước" },
  { icon:"📅", text:"Đăng ký Company Tour Bosch Vietnam thành công — 21/06",         time:"3 giờ trước" },
  { icon:"📨", text:"FPT Software duyệt đơn thực tập tuyển dụng",                    time:"5 giờ trước" },
  { icon:"🤖", text:'AI Coach: Thêm TOEIC để tăng 23% cơ hội ứng tuyển',            time:"1 ngày trước" },
  { icon:"🎪", text:"Career Fair HUST 2026 — Đăng ký trước 22/06",                   time:"2 ngày trước" },
  { icon:"📚", text:"Hoàn thành khóa React Advanced — Nhận chứng chỉ",              time:"3 ngày trước" },
];

const UPCOMING = [
  { icon:"📝", title:"Nộp báo cáo tuần 3",           date:"20/06", time:"23:59", mode:"Online",  color:"amber" },
  { icon:"🏭", title:"Company Tour Bosch Vietnam",    date:"21/06", time:"08:30", mode:"Offline", color:"indigo" },
  { icon:"🎪", title:"Career Fair HUST 2026",         date:"25/06", time:"08:00", mode:"Offline", color:"rose" },
  { icon:"🎤", title:"Phỏng vấn thực tập TMA",        date:"26/06", time:"14:00", mode:"Online",  color:"blue" },
];

const SUGGEST = [
  { company:"FPT Software",    pos:"React Intern",         type:"Internship", match:96, grad:"from-blue-500 to-cyan-600" },
  { company:"Grab Vietnam",    pos:"Campus Ambassador",    type:"Part-time",  match:91, grad:"from-green-500 to-emerald-600" },
  { company:"VNG Corporation", pos:"Frontend Fresher",     type:"Fresher",    match:87, grad:"from-orange-500 to-red-500" },
];

const INTERN = { company:"FPT Software", role:"Frontend Developer Intern", week:3, totalWeeks:12,
  mentor:"Nguyễn Văn Bình · Senior Dev", supervisor:"PGS.TS Lê Hoài Nam",
  start:"02/06/2026", end:"29/08/2026", reportsDone:2, reportsTotal:5 };

const COURSES = [
  { name:"React & TypeScript Advanced",   prog:72, color:"emerald" },
  { name:"Data Structures & Algorithms",  prog:45, color:"blue" },
  { name:"English for IT Professionals",  prog:88, color:"amber" },
];

const BADGES = [
  { icon:"🎓", name:"Intern Starter",  unlocked:true  },
  { icon:"🏆", name:"Top Applicant",  unlocked:true  },
  { icon:"📚", name:"Quick Learner",  unlocked:false },
  { icon:"🌟", name:"Star Student",   unlocked:false },
  { icon:"🎤", name:"Speaker",        unlocked:false },
  { icon:"💼", name:"First Job",      unlocked:false },
];

export default function StudentDashboard() {
  const pct = Math.round((INTERN.week / INTERN.totalWeeks) * 100);
  const { data: candidateStats } = useGetCandidateStats({ candidateId: 1 });
  const { data: siteFeatures } = useSiteFeatures();
  const tourVisible = siteFeatures?.companyTourVisible === true;
  const careerFairVisible = siteFeatures?.careerFairVisible === true;
  const developmentVisible = siteFeatures?.developmentVisible === true;

  const KPI = [
    { label:"Hồ sơ hoàn thiện", value:"68%",                                   icon: Award,         color:"from-emerald-500 to-teal-600",    href:"/student/profile" },
    { label:"Lượt xem hồ sơ",   value:34,                                       icon: Eye,           color:"from-blue-500 to-cyan-500",       href:"/student/profile" },
    { label:"CV đã tạo",         value:2,                                        icon: FileText,      color:"from-violet-500 to-purple-600",   href:"/student/cv" },
    { label:"Kỳ thực tập",       value:1,                                        icon: GraduationCap, color:"from-amber-500 to-orange-500",    href:"/student/internships" },
    { label:"Company Tour",      value:3,                                        icon: Camera,        color:"from-indigo-500 to-blue-600",     href:"/student/company-tour" },
    { label:"Career Fair",       value:2,                                        icon: CalendarDays,  color:"from-rose-500 to-pink-600",       href:"/student/career-fair" },
    { label:"Việc đã ứng tuyển", value: candidateStats?.totalApplications ?? 0, icon: Briefcase,     color:"from-teal-500 to-emerald-600",    href:"/student/jobs" },
    { label:"Thông báo mới",     value:5,                                        icon: Bell,          color:"from-red-500 to-rose-600",        href:"/student/notifications" },
  ].filter(k =>
    (k.href !== "/student/company-tour" || tourVisible) &&
    (k.href !== "/student/career-fair" || careerFairVisible)
  );

  return (
    <StudentLayout>
      <div className="max-w-6xl mx-auto space-y-6">

        {/* Banner */}
        <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 rounded-2xl p-6 text-white relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-40 h-40 bg-white/5 rounded-full" />
          <div className="absolute -right-4 -bottom-10 w-60 h-60 bg-white/5 rounded-full" />
          <div className="relative flex items-start justify-between gap-4 flex-wrap">
            <div>
              <p className="text-emerald-200 text-sm font-semibold mb-1">🎓 Student Portal</p>
              <h1 className="text-2xl font-extrabold mb-1">Xin chào, Vân! 👋</h1>
              <p className="text-white/80 text-sm mb-3">
                Hồ sơ bạn được <strong>34 nhà tuyển dụng</strong> xem tuần này · Đang thực tập FPT Software · Tuần {INTERN.week}/{INTERN.totalWeeks}
              </p>
              <div className="flex flex-wrap gap-3">
                {[
                  { label:"Hoàn thiện hồ sơ", val:"68%", bar:true },
                  { label:"GPA hiện tại",      val:"3.45 / 4.0", bar:false },
                  { label:"AI Match Rank",     val:"Top 18%",    bar:false },
                ].map(s => (
                  <div key={s.label} className="bg-white/15 backdrop-blur rounded-xl px-3 py-2">
                    <p className="text-xs text-white/60 mb-1">{s.label}</p>
                    {s.bar ? (
                      <div className="flex items-center gap-2">
                        <div className="w-24 h-1.5 bg-white/20 rounded-full"><div className="h-full bg-white rounded-full" style={{width:s.val}} /></div>
                        <span className="text-sm font-bold">{s.val}</span>
                      </div>
                    ) : <p className="text-sm font-bold">{s.val}</p>}
                  </div>
                ))}
              </div>
            </div>
            <div className="flex gap-2">
              <Link href="/student/cv"><Button size="sm" className="bg-white text-emerald-700 hover:bg-emerald-50 font-bold rounded-xl gap-1.5"><FileText className="w-4 h-4" />CV</Button></Link>
              {developmentVisible && <Link href="/student/ai-coach"><Button size="sm" variant="outline" className="border-white/30 text-white hover:bg-white/10 rounded-xl gap-1.5"><Bot className="w-4 h-4" />AI Coach</Button></Link>}
            </div>
          </div>
        </div>

        {/* KPI */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {KPI.map(k => {
            const Icon = k.icon;
            return (
              <Link key={k.label} href={k.href} className="bg-white rounded-2xl border border-slate-100 p-4 hover:shadow-md hover:border-emerald-200 transition-all block">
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
          {/* Internship + upcoming */}
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-extrabold text-slate-800 flex items-center gap-2"><GraduationCap className="w-5 h-5 text-amber-500" />Kỳ thực tập hiện tại</h2>
              <Link href="/student/internships"><a className="text-xs text-emerald-600 hover:underline flex items-center gap-1">Chi tiết<ChevronRight className="w-3.5 h-3.5" /></a></Link>
            </div>
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-100 rounded-2xl p-4 mb-4">
              <div className="flex items-start justify-between gap-2 mb-3 flex-wrap">
                <div>
                  <p className="font-extrabold text-slate-800">{INTERN.role}</p>
                  <p className="text-sm text-slate-600 font-medium">{INTERN.company}</p>
                </div>
                <Badge className="bg-amber-500 text-white border-0 font-bold">Đang thực tập</Badge>
              </div>
              <div className="grid grid-cols-2 gap-2 text-sm mb-3">
                <div><p className="text-xs text-slate-400">Người HD tại DN</p><p className="font-semibold text-slate-700 text-xs truncate">{INTERN.mentor}</p></div>
                <div><p className="text-xs text-slate-400">Giảng viên HD</p><p className="font-semibold text-slate-700 text-xs truncate">{INTERN.supervisor}</p></div>
                <div><p className="text-xs text-slate-400">Bắt đầu</p><p className="font-semibold text-slate-700 text-xs">{INTERN.start}</p></div>
                <div><p className="text-xs text-slate-400">Kết thúc</p><p className="font-semibold text-slate-700 text-xs">{INTERN.end}</p></div>
              </div>
              <div className="flex justify-between mb-1"><span className="text-xs font-semibold text-slate-600">Tuần {INTERN.week}/{INTERN.totalWeeks}</span><span className="text-xs font-bold text-amber-600">{pct}%</span></div>
              <div className="h-2 bg-amber-100 rounded-full"><div className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full" style={{width:`${pct}%`}} /></div>
              <div className="flex gap-4 mt-3 pt-3 border-t border-amber-200">
                <span className="text-xs text-slate-500 flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />Báo cáo {INTERN.reportsDone}/{INTERN.reportsTotal}</span>
                <span className="text-xs text-amber-600 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" />Nộp báo cáo tuần 3 trước 20/06</span>
              </div>
            </div>
            <h3 className="font-bold text-sm text-slate-700 mb-3">Lịch sắp tới</h3>
            <div className="space-y-2">
               {UPCOMING.filter(u =>
                 (u.title !== "Company Tour Bosch Vietnam" || tourVisible) &&
                 (u.title !== "Career Fair HUST 2026" || careerFairVisible)
               ).map((u, i) => (
                <div key={i} className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-lg">{u.icon}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-800 truncate">{u.title}</p>
                    <p className="text-xs text-slate-500">{u.date} · {u.time} · {u.mode}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Activity */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-extrabold text-slate-800">Hoạt động</h2>
              <Link href="/student/notifications"><a className="text-xs text-emerald-600 hover:underline">Tất cả</a></Link>
            </div>
            <div className="space-y-3">
               {ACTIVITY.filter(a =>
                 (!a.text.includes("Company Tour") || tourVisible) &&
                 (!a.text.includes("Career Fair") || careerFairVisible) &&
                 (!a.text.includes("AI Coach") || developmentVisible) &&
                 (!a.text.includes("React Advanced") || developmentVisible)
               ).map((a, i) => (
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

        {/* Suggested jobs */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-extrabold text-slate-800 flex items-center gap-2">
              <Bot className="w-5 h-5 text-emerald-600" />Việc làm sinh viên gợi ý
              <Badge className="bg-gradient-to-r from-emerald-500 to-teal-500 text-white border-0 text-xs">AI</Badge>
            </h2>
            <Link href="/student/jobs"><a className="text-xs text-emerald-600 hover:underline flex items-center gap-1">Xem tất cả<ArrowRight className="w-3.5 h-3.5" /></a></Link>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {SUGGEST.map((j, i) => (
              <div key={i} className="border border-slate-100 rounded-2xl p-4 hover:shadow-md hover:border-emerald-200 transition-all cursor-pointer group">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${j.grad} flex items-center justify-center text-white font-bold text-sm mb-3`}>
                  {j.company.split(" ").map(w => w[0]).join("").slice(0,2)}
                </div>
                <p className="font-bold text-slate-800 text-sm mb-0.5 group-hover:text-emerald-600 transition-colors">{j.pos}</p>
                <p className="text-xs text-slate-500 mb-2">{j.company}</p>
                <div className="flex items-center justify-between">
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs">{j.type}</Badge>
                  <span className="text-xs font-bold text-emerald-600 flex items-center gap-1"><Zap className="w-3 h-3" />{j.match}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Learning + badges */}
         {developmentVisible && <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl border border-slate-100 p-5">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-extrabold text-slate-800 flex items-center gap-2"><BookOpen className="w-5 h-5 text-teal-600" />Learning Hub</h2>
              <Link href="/student/learning"><a className="text-xs text-emerald-600 hover:underline">Tất cả</a></Link>
            </div>
            {COURSES.map((c, i) => (
              <div key={i} className="mb-3 last:mb-0">
                <div className="flex justify-between mb-1"><span className="text-xs font-semibold text-slate-700 truncate">{c.name}</span><span className="text-xs font-bold text-slate-500 ml-2">{c.prog}%</span></div>
                <div className="h-1.5 bg-slate-100 rounded-full"><div className={`h-full bg-${c.color}-500 rounded-full`} style={{width:`${c.prog}%`}} /></div>
               </div>
             ))}
           </div>
          <div className="bg-white rounded-2xl border border-slate-100 p-5">
             <div className="flex items-center justify-between mb-4">
               <h2 className="font-extrabold text-slate-800 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-violet-600" />Huy hiệu</h2>
             </div>
            <div className="grid grid-cols-3 gap-3">
              {BADGES.map((b, i) => (
                <div key={i} className={`text-center p-2 rounded-xl border ${b.unlocked ? "border-amber-200 bg-amber-50" : "border-slate-100 bg-slate-50 opacity-50"}`}>
                  <span className="text-2xl">{b.icon}</span>
                  <p className="text-xs font-bold text-slate-700 mt-1 leading-tight">{b.name}</p>
                </div>
              ))}
           </div>
           </div>
         </div>}
      </div>
    </StudentLayout>
  );
}
