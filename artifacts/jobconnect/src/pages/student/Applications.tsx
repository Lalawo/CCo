import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import {
  Search, Briefcase, MapPin, Clock, Star, ChevronRight, X, Eye,
  Send, Check, FileText, AlertCircle, BarChart3, Download,
  ArrowRight, Building2, Calendar, MessageSquare, ExternalLink,
} from "lucide-react";

type AppStatus = "applied"|"screening"|"interview"|"offer"|"hired"|"rejected"|"withdrawn";

type Application = {
  id: string; company: string; logo: string; logoColor: string;
  position: string; dept: string; location: string; type: string;
  salary: string; appliedAt: string; updatedAt: string;
  status: AppStatus; matchScore: number; note?: string;
  cvVersion: string; stages: {name:string;done:boolean;date?:string}[];
};

const APPLICATIONS: Application[] = [
  {
    id:"ja-001", company:"KMS Technology", logo:"KMS", logoColor:"from-teal-500 to-teal-700",
    position:"React Developer", dept:"Engineering", location:"TP.HCM — Remote hybrid",
    type:"Fulltime", salary:"15–20 triệu/tháng",
    appliedAt:"01/06/2026", updatedAt:"14/06/2026",
    status:"offer", matchScore:96, note:"Nhà tuyển dụng đã liên hệ để thảo luận offer",
    cvVersion:"CV-2026-v3.pdf",
    stages:[{name:"Nộp đơn",done:true,date:"01/06"},{name:"Xét hồ sơ",done:true,date:"05/06"},{name:"Phỏng vấn",done:true,date:"12/06"},{name:"Offer",done:true,date:"14/06"},{name:"Onboarding",done:false}],
  },
  {
    id:"ja-002", company:"FPT Software", logo:"FPT", logoColor:"from-orange-500 to-orange-700",
    position:"Junior Frontend Developer", dept:"Product", location:"Hà Nội",
    type:"Fulltime", salary:"12–18 triệu/tháng",
    appliedAt:"12/06/2026", updatedAt:"15/06/2026",
    status:"interview", matchScore:94, note:"Phỏng vấn round 2 — kỹ thuật",
    cvVersion:"CV-2026-v3.pdf",
    stages:[{name:"Nộp đơn",done:true,date:"12/06"},{name:"Xét hồ sơ",done:true,date:"13/06"},{name:"Phỏng vấn",done:false},{name:"Offer",done:false},{name:"Onboarding",done:false}],
  },
  {
    id:"ja-003", company:"TMA Solutions", logo:"TMA", logoColor:"from-blue-500 to-blue-700",
    position:"Software Engineer Intern", dept:"R&D", location:"TP.HCM",
    type:"Internship", salary:"7–10 triệu/tháng",
    appliedAt:"08/06/2026", updatedAt:"10/06/2026",
    status:"screening", matchScore:88,
    cvVersion:"CV-2026-v3.pdf",
    stages:[{name:"Nộp đơn",done:true,date:"08/06"},{name:"Xét hồ sơ",done:false},{name:"Phỏng vấn",done:false},{name:"Offer",done:false},{name:"Onboarding",done:false}],
  },
  {
    id:"ja-004", company:"VNG Corporation", logo:"VNG", logoColor:"from-violet-500 to-violet-700",
    position:"Product Engineer", dept:"Infrastructure", location:"TP.HCM",
    type:"Fulltime", salary:"18–25 triệu/tháng",
    appliedAt:"25/05/2026", updatedAt:"05/06/2026",
    status:"rejected", matchScore:71, note:"Chưa đáp ứng yêu cầu về kinh nghiệm tối thiểu 1 năm",
    cvVersion:"CV-2026-v2.pdf",
    stages:[{name:"Nộp đơn",done:true,date:"25/05"},{name:"Xét hồ sơ",done:true,date:"05/06"},{name:"Phỏng vấn",done:false},{name:"Offer",done:false},{name:"Onboarding",done:false}],
  },
  {
    id:"ja-005", company:"Techcombank", logo:"TCB", logoColor:"from-red-500 to-red-700",
    position:"IT Business Analyst", dept:"Digital Banking", location:"Hà Nội",
    type:"Fulltime", salary:"10–14 triệu/tháng",
    appliedAt:"20/05/2026", updatedAt:"20/05/2026",
    status:"applied", matchScore:82,
    cvVersion:"CV-2026-v2.pdf",
    stages:[{name:"Nộp đơn",done:true,date:"20/05"},{name:"Xét hồ sơ",done:false},{name:"Phỏng vấn",done:false},{name:"Offer",done:false},{name:"Onboarding",done:false}],
  },
  {
    id:"ja-006", company:"Momo",    logo:"MOM", logoColor:"from-pink-500 to-pink-700",
    position:"Mobile Developer",   dept:"App Team", location:"TP.HCM",
    type:"Fulltime", salary:"16–22 triệu/tháng",
    appliedAt:"15/05/2026", updatedAt:"28/05/2026",
    status:"withdrawn", matchScore:85, note:"Đã tự rút đơn",
    cvVersion:"CV-2026-v2.pdf",
    stages:[{name:"Nộp đơn",done:true,date:"15/05"},{name:"Xét hồ sơ",done:true,date:"20/05"},{name:"Phỏng vấn",done:false},{name:"Offer",done:false},{name:"Onboarding",done:false}],
  },
];

const STATUS_CFG: Record<AppStatus,{label:string;color:string;dot:string}> = {
  applied:   { label:"Đã nộp",        color:"bg-slate-100 text-slate-600 border-slate-200",       dot:"bg-slate-400" },
  screening: { label:"Đang xét hồ sơ",color:"bg-amber-100 text-amber-700 border-amber-200",       dot:"bg-amber-500" },
  interview: { label:"Phỏng vấn",     color:"bg-blue-100 text-blue-700 border-blue-200",          dot:"bg-blue-500" },
  offer:     { label:"Nhận Offer 🎉",  color:"bg-emerald-100 text-emerald-700 border-emerald-200", dot:"bg-emerald-500" },
  hired:     { label:"Đã nhận việc",   color:"bg-green-100 text-green-700 border-green-200",       dot:"bg-green-500" },
  rejected:  { label:"Không phù hợp", color:"bg-red-100 text-red-600 border-red-200",             dot:"bg-red-500" },
  withdrawn: { label:"Đã rút đơn",    color:"bg-slate-100 text-slate-500 border-slate-200",       dot:"bg-slate-300" },
};

const FILTER_TABS: {key:string;label:string}[] = [
  {key:"all",       label:"Tất cả"},
  {key:"active",    label:"Đang xét"},
  {key:"offer",     label:"Có Offer"},
  {key:"interview", label:"Phỏng vấn"},
  {key:"rejected",  label:"Không đạt"},
];

export default function StudentApplications() {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [apps, setApps] = useState(APPLICATIONS);
  const { toast } = useToast();

  const filtered = apps.filter(a => {
    const matchQ = !search || a.company.toLowerCase().includes(search.toLowerCase()) || a.position.toLowerCase().includes(search.toLowerCase());
    const matchF = filter === "all" ? true
      : filter === "active" ? ["applied","screening","interview"].includes(a.status)
      : filter === "offer" ? a.status === "offer"
      : filter === "interview" ? a.status === "interview"
      : filter === "rejected" ? a.status === "rejected"
      : true;
    return matchQ && matchF;
  });

  const detail = apps.find(a => a.id === selected);

  const withdraw = (id: string) => {
    setApps(p => p.map(a => a.id === id ? {...a, status:"withdrawn" as AppStatus, note:"Đã tự rút đơn"} : a));
    setSelected(null);
    toast({ title: "Đã rút đơn ứng tuyển" });
  };

  return (
    <CandidateLayout>
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-start justify-between mb-6 gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">Đơn ứng tuyển</h1>
            <p className="text-slate-500 text-sm mt-0.5">Theo dõi tất cả đơn ứng tuyển và tiến trình tuyển dụng</p>
          </div>
          <Link href="/viec-lam">
            <a>
              <Button className="bg-blue-600 hover:bg-blue-500 rounded-xl gap-1.5">
                <Search className="w-4 h-4" />Tìm việc mới
              </Button>
            </a>
          </Link>
        </div>

        {/* KPI strip */}
        <div className="grid grid-cols-4 gap-3 mb-5">
          {[
            ["Tổng đơn", apps.length, "text-slate-700", "bg-slate-50 border-slate-100"],
            ["Đang xét", apps.filter(a=>["applied","screening","interview"].includes(a.status)).length, "text-blue-700", "bg-blue-50 border-blue-100"],
            ["Có Offer",  apps.filter(a=>a.status==="offer").length, "text-emerald-700","bg-emerald-50 border-emerald-100"],
            ["Phỏng vấn",apps.filter(a=>a.status==="interview").length, "text-violet-700","bg-violet-50 border-violet-100"],
          ].map(([l,v,t,bg]) => (
            <div key={l as string} className={`rounded-2xl border p-4 ${bg}`}>
              <div className={`text-2xl font-extrabold ${t}`}>{v}</div>
              <div className="text-sm font-medium text-slate-600 mt-0.5">{l}</div>
            </div>
          ))}
        </div>

        <div className={`flex gap-5 ${detail ? "lg:flex-row flex-col" : ""}`}>
          {/* List */}
          <div className={detail ? "flex-1 min-w-0" : "w-full"}>
            {/* Filter + search */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col gap-3 mb-4">
              <div className="flex gap-1 overflow-x-auto">
                {FILTER_TABS.map(ft => (
                  <button key={ft.key} onClick={() => setFilter(ft.key)}
                    className={`px-3 py-1.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${filter === ft.key ? "bg-blue-600 text-white" : "text-slate-500 hover:bg-slate-50"}`}>
                    {ft.label}
                    <span className={`ml-1.5 text-xs ${filter === ft.key ? "text-blue-200" : "text-slate-400"}`}>
                      {ft.key === "all" ? apps.length
                        : ft.key === "active" ? apps.filter(a=>["applied","screening","interview"].includes(a.status)).length
                        : apps.filter(a=>a.status===ft.key).length}
                    </span>
                  </button>
                ))}
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input value={search} onChange={e => setSearch(e.target.value)} placeholder="Tìm công ty, vị trí..." className="pl-9 rounded-xl" />
              </div>
            </div>

            <div className="space-y-3">
              {filtered.length === 0 && (
                <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center text-slate-400">Không có đơn nào phù hợp</div>
              )}
              {filtered.map(app => {
                const sc = STATUS_CFG[app.status];
                const isSelected = selected === app.id;
                return (
                  <div key={app.id} onClick={() => setSelected(isSelected ? null : app.id)}
                    className={`bg-white rounded-2xl border shadow-sm p-4 cursor-pointer transition-all hover:shadow-md ${isSelected ? "border-blue-400 ring-2 ring-blue-100" : "border-slate-100"}`}>
                    <div className="flex items-start gap-3">
                      <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${app.logoColor} flex items-center justify-center text-white text-xs font-extrabold shrink-0`}>
                        {app.logo.slice(0,2)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap">
                          <div>
                            <p className="font-extrabold text-slate-800 text-sm">{app.position}</p>
                            <p className="text-xs text-slate-500">{app.company} · {app.dept} · {app.location}</p>
                          </div>
                          <div className="text-right shrink-0">
                            <div className={`inline-flex items-center gap-1 text-xs px-2 py-1 rounded-full font-semibold border ${sc.color}`}>
                              <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />{sc.label}
                            </div>
                            <p className="text-xs text-slate-400 mt-1">{app.updatedAt}</p>
                          </div>
                        </div>

                        {/* Progress bar */}
                        <div className="flex items-center gap-0.5 mt-2.5">
                          {app.stages.map((stage, i) => (
                            <div key={i} className="flex items-center flex-1 last:flex-none">
                              <div className={`w-4 h-4 rounded-full flex items-center justify-center text-xs transition-colors shrink-0 ${
                                stage.done
                                  ? app.status === "rejected" && i > 0 ? "bg-red-200 text-red-600" : "bg-blue-500 text-white"
                                  : "bg-slate-100 text-slate-300"
                              }`}>
                                {stage.done ? <Check className="w-2.5 h-2.5" /> : <span className="text-xs">{i+1}</span>}
                              </div>
                              {i < app.stages.length - 1 && (
                                <div className={`h-0.5 flex-1 mx-0.5 ${stage.done && app.stages[i+1]?.done ? "bg-blue-400" : "bg-slate-100"}`} />
                              )}
                            </div>
                          ))}
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <div className="flex gap-2">
                            <span className="text-xs text-slate-400">{app.salary}</span>
                            <span className="text-xs text-emerald-600 font-semibold">Match {app.matchScore}%</span>
                          </div>
                          {app.note && <p className="text-xs text-slate-500 italic truncate max-w-48">💬 {app.note}</p>}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Detail panel */}
          {detail && (
            <div className="lg:w-80 shrink-0">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm sticky top-6">
                <div className="flex items-center justify-between p-4 border-b border-slate-100">
                  <h3 className="font-extrabold text-slate-800">Chi tiết đơn</h3>
                  <button onClick={() => setSelected(null)}><X className="w-4 h-4 text-slate-400" /></button>
                </div>
                <div className="p-4 space-y-4">
                  {/* Company */}
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${detail.logoColor} flex items-center justify-center text-white font-extrabold`}>
                      {detail.logo.slice(0,2)}
                    </div>
                    <div>
                      <p className="font-extrabold text-slate-800">{detail.position}</p>
                      <p className="text-sm text-slate-500">{detail.company}</p>
                    </div>
                  </div>

                  {/* Status */}
                  <div className={`px-3 py-2.5 rounded-xl border flex items-center gap-2 ${STATUS_CFG[detail.status].color}`}>
                    <div className={`w-2 h-2 rounded-full ${STATUS_CFG[detail.status].dot}`} />
                    <span className="font-bold text-sm">{STATUS_CFG[detail.status].label}</span>
                  </div>

                  {/* Info grid */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {[
                      ["📍 Địa điểm", detail.location],
                      ["💰 Lương", detail.salary],
                      ["📅 Nộp ngày", detail.appliedAt],
                      ["🔄 Cập nhật", detail.updatedAt],
                      ["🤖 Match", detail.matchScore+"%"],
                      ["📄 CV gửi", detail.cvVersion],
                    ].map(([l, v]) => (
                      <div key={l as string} className="bg-slate-50 rounded-lg p-2">
                        <p className="text-slate-400 text-xs">{l}</p>
                        <p className="font-semibold text-slate-700 truncate">{v}</p>
                      </div>
                    ))}
                  </div>

                  {/* Pipeline */}
                  <div>
                    <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Quy trình tuyển dụng</p>
                    <div className="space-y-2">
                      {detail.stages.map((s, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                            s.done ? detail.status === "rejected" && i > 0 ? "bg-red-100 text-red-500" : "bg-blue-100 text-blue-600" : "bg-slate-100 text-slate-400"
                          }`}>
                            {s.done ? <Check className="w-3 h-3" /> : <span className="text-xs">{i+1}</span>}
                          </div>
                          <span className={`text-sm flex-1 ${s.done ? "text-slate-700 font-semibold" : "text-slate-400"}`}>{s.name}</span>
                          {s.date && <span className="text-xs text-slate-400">{s.date}</span>}
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Note */}
                  {detail.note && (
                    <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
                      <p className="text-xs font-bold text-amber-800 mb-1">Ghi chú từ nhà tuyển dụng</p>
                      <p className="text-xs text-amber-700">{detail.note}</p>
                    </div>
                  )}

                  {/* Actions */}
                  <div className="space-y-2 pt-1">
                    {detail.status === "offer" && (
                      <Button className="w-full bg-emerald-600 hover:bg-emerald-500 rounded-xl gap-2" onClick={() => toast({ title:"🎉 Đã xác nhận nhận Offer!", description:"Nhà tuyển dụng sẽ liên hệ bạn trong 1–2 ngày tới." })}>
                        <Check className="w-4 h-4" />Xác nhận nhận Offer
                      </Button>
                    )}
                    {detail.status === "interview" && (
                      <Button className="w-full bg-blue-600 hover:bg-blue-500 rounded-xl gap-2" onClick={() => toast({ title:"📅 Đã xác nhận tham gia phỏng vấn" })}>
                        <Calendar className="w-4 h-4" />Xác nhận tham gia PV
                      </Button>
                    )}
                    <Button variant="outline" className="w-full rounded-xl gap-2" onClick={() => toast({ title: "Đang mở tin tuyển dụng..." })}>
                      <ExternalLink className="w-4 h-4" />Xem tin tuyển dụng
                    </Button>
                    {!["rejected","withdrawn","hired"].includes(detail.status) && (
                      <Button variant="outline" className="w-full rounded-xl gap-2 text-red-600 border-red-200 hover:bg-red-50"
                        onClick={() => withdraw(detail.id)}>
                        <X className="w-4 h-4" />Rút đơn ứng tuyển
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </CandidateLayout>
  );
}
