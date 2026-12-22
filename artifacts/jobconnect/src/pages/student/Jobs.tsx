import { useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Search, MapPin, Building2, Clock, Bookmark, Zap, Bot, DollarSign, CheckCircle2 } from "lucide-react";
import { useCreateApplication, getListCandidateApplicationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const JOB_TYPES = ["Tất cả","Part-time","Internship","Campus Ambassador","Cộng tác viên","Fresher"];

const JOBS = [
  { id:1, title:"Frontend Intern (React)",       company:"FPT Software",     type:"Internship",       location:"Hà Nội",  salary:"Thỏa thuận",   match:96, paid:true,  deadline:"25/06",  tags:["React","TypeScript","Figma"],       hot:true  },
  { id:2, title:"Campus Ambassador",             company:"Grab Vietnam",      type:"Campus Ambassador",location:"Hà Nội",  salary:"3–5tr/tháng",  match:91, paid:true,  deadline:"30/06",  tags:["Marketing","Social Media"],         hot:true  },
  { id:3, title:"Data Analysis Intern",          company:"Shopee Vietnam",    type:"Internship",       location:"HCM",     salary:"5–8tr/tháng",  match:88, paid:true,  deadline:"20/06",  tags:["Python","SQL","Excel"],             hot:false },
  { id:4, title:"Cộng tác viên Tư vấn",         company:"VNG Corporation",   type:"Cộng tác viên",    location:"HCM",     salary:"2–4tr/tháng",  match:82, paid:true,  deadline:"28/06",  tags:["Sales","Communication"],            hot:false },
  { id:5, title:"Backend Fresher (Node.js)",     company:"TMA Solutions",     type:"Fresher",          location:"HCM",     salary:"8–12tr/tháng", match:85, paid:true,  deadline:"15/07",  tags:["Node.js","SQL","Git"],              hot:false },
  { id:6, title:"UI/UX Design Intern",           company:"KMS Technology",    type:"Internship",       location:"HCM",     salary:"4–6tr/tháng",  match:79, paid:true,  deadline:"22/06",  tags:["Figma","Adobe XD","Prototyping"],   hot:false },
  { id:7, title:"Part-time Customer Support",    company:"Tiki",              type:"Part-time",        location:"Hà Nội",  salary:"25k–30k/giờ",  match:74, paid:true,  deadline:"30/06",  tags:["Customer Service","Excel"],         hot:false },
  { id:8, title:"Marketing Intern",              company:"Vingroup",          type:"Internship",       location:"Hà Nội",  salary:"3–5tr/tháng",  match:77, paid:true,  deadline:"18/06",  tags:["Marketing","Content","Canva"],      hot:true  },
];

const APPLIED_MOCK = [
  { id:1, title:"Frontend Intern (React)",    company:"FPT Software",  status:"interview",  date:"12/06" },
  { id:2, title:"Data Analysis Intern",       company:"Shopee",         status:"screening",  date:"10/06" },
  { id:3, title:"Campus Ambassador",          company:"Grab Vietnam",   status:"applied",    date:"08/06" },
];

const STATUS_CFG: Record<string,{label:string;color:string}> = {
  applied:   { label:"Đã nộp",      color:"bg-slate-100 text-slate-600" },
  screening: { label:"Đang xét",    color:"bg-blue-100 text-blue-700" },
  interview: { label:"Phỏng vấn",   color:"bg-amber-100 text-amber-700" },
  offer:     { label:"Offer",        color:"bg-emerald-100 text-emerald-700" },
  rejected:  { label:"Từ chối",     color:"bg-red-100 text-red-600" },
};

const TABS_PAGE = ["Tìm việc","Đã lưu","Đã ứng tuyển","Lịch phỏng vấn"];

export default function StudentJobs() {
  const [activeType, setActiveType] = useState("Tất cả");
  const [keyword, setKeyword] = useState("");
  const [tab, setTab] = useState(0);
  const [saved, setSaved] = useState<number[]>([1]);
  const [appliedIds, setAppliedIds] = useState<Set<number>>(new Set());

  const queryClient = useQueryClient();
  const createApp = useCreateApplication({
    mutation: {
      onSuccess: (_data, vars) => {
        setAppliedIds(prev => new Set([...prev, vars.data.jobId]));
        queryClient.invalidateQueries({ queryKey: getListCandidateApplicationsQueryKey() });
      },
    },
  });

  function handleApply(jobId: number, type: string) {
    if (appliedIds.has(jobId) || createApp.isPending) return;
    const appType = type === "Internship" ? "internship" : "job";
    createApp.mutate({ data: { candidateId: 1, jobId, type: appType } });
  }

  const filtered = JOBS.filter(j => {
    const matchType = activeType === "Tất cả" || j.type === activeType;
    const matchKw   = !keyword || j.title.toLowerCase().includes(keyword.toLowerCase()) || j.company.toLowerCase().includes(keyword.toLowerCase());
    return matchType && matchKw;
  });

  return (
    <StudentLayout>
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-700 to-emerald-600 rounded-2xl p-6 text-white">
          <h1 className="text-xl font-extrabold mb-1">Việc làm sinh viên</h1>
          <p className="text-emerald-100 text-sm mb-4">Part-time · Internship · Campus Ambassador · Cộng tác viên · Fresher</p>
          <div className="flex gap-2 bg-white rounded-xl p-1.5">
            <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg">
              <Search className="w-4 h-4 text-slate-400" />
              <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Tìm kiếm việc làm sinh viên..."
                className="w-full text-sm bg-transparent text-slate-800 outline-none placeholder:text-slate-400" />
            </div>
            <Button className="rounded-lg px-4 bg-emerald-600 hover:bg-emerald-700 shrink-0"><Search className="w-4 h-4" /></Button>
          </div>
        </div>

        {/* Page tabs */}
        <div className="flex gap-1 bg-white rounded-2xl border border-slate-100 p-1.5">
          {TABS_PAGE.map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${tab===i ? "bg-emerald-600 text-white" : "text-slate-500 hover:text-slate-800"}`}>{t}</button>
          ))}
        </div>

        {/* Tìm việc */}
        {tab === 0 && (
          <>
            {/* Job type filter */}
            <div className="flex gap-2 flex-wrap">
              {JOB_TYPES.map(t => (
                <button key={t} onClick={() => setActiveType(t)}
                  className={`px-3.5 py-1.5 rounded-xl text-sm font-semibold border transition-all ${activeType === t ? "bg-emerald-600 text-white border-emerald-600" : "bg-white border-slate-200 text-slate-600 hover:border-emerald-300"}`}>{t}</button>
              ))}
            </div>

            {/* AI badge */}
            <div className="bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-200 rounded-2xl p-3 flex items-center gap-3">
              <div className="w-9 h-9 bg-gradient-to-br from-emerald-700 to-emerald-600 rounded-xl flex items-center justify-center shrink-0">
                <Bot className="w-5 h-5 text-white" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold text-slate-800">AI đề xuất {filtered.filter(j => j.match >= 85).length} việc phù hợp với profile của bạn</p>
                <p className="text-xs text-slate-500">Dựa trên kỹ năng React, TypeScript và GPA 3.45</p>
              </div>
            </div>

            <div className="space-y-3">
              {filtered.map(job => {
                const isSaved = saved.includes(job.id);
                const isApplied = appliedIds.has(job.id);
                const isApplying = createApp.isPending;
                return (
                  <div key={job.id} className="bg-white border border-slate-100 rounded-2xl p-4 hover:shadow-md hover:border-emerald-200 transition-all">
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-slate-100 border flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5 text-slate-400" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap mb-0.5">
                          <span className="font-extrabold text-slate-800 text-sm hover:text-emerald-600 cursor-pointer">{job.title}</span>
                          <div className="flex items-center gap-1.5 shrink-0">
                            {job.hot && <Badge className="bg-red-50 text-red-600 border-red-200 text-xs font-bold">Hot</Badge>}
                            <span className="text-xs font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                              <Zap className="w-3 h-3" />{job.match}%
                            </span>
                          </div>
                        </div>
                        <p className="text-xs text-slate-500 font-medium mb-2">{job.company}</p>
                        <div className="flex flex-wrap gap-1.5 mb-2.5">
                          <span className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-100 px-2 py-0.5 rounded-lg font-semibold">{job.type}</span>
                          <span className="text-xs text-slate-500 flex items-center gap-1 bg-slate-50 border px-2 py-0.5 rounded-lg"><MapPin className="w-3 h-3" />{job.location}</span>
                          <span className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 px-2 py-0.5 rounded-lg flex items-center gap-1 font-semibold">
                            {job.paid ? <><DollarSign className="w-3 h-3" />{job.salary}</> : "Không lương"}
                          </span>
                          <span className="text-xs text-slate-400 flex items-center gap-1"><Clock className="w-3 h-3" />HĐ {job.deadline}</span>
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {job.tags.map(t => <span key={t} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{t}</span>)}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-2 shrink-0">
                        <button onClick={() => setSaved(p => p.includes(job.id) ? p.filter(x => x!==job.id) : [...p, job.id])}
                          className={`p-1.5 rounded-xl border transition-all ${isSaved ? "border-emerald-300 bg-emerald-50 text-emerald-600" : "border-slate-200 text-slate-400 hover:border-emerald-300 hover:text-emerald-600"}`}>
                          <Bookmark className={`w-4 h-4 ${isSaved ? "fill-current" : ""}`} />
                        </button>
                        {isApplied ? (
                          <Button size="sm" disabled className="rounded-xl text-xs bg-emerald-100 text-emerald-700 border border-emerald-200">✓ Đã nộp</Button>
                        ) : (
                          <Button size="sm" className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 px-4"
                            onClick={() => handleApply(job.id, job.type)}
                            disabled={isApplying}>
                            {isApplying ? "..." : "Ứng tuyển"}
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {/* Đã lưu */}
        {tab === 1 && (
          <div className="space-y-3">
            {JOBS.filter(j => saved.includes(j.id)).length === 0
              ? <div className="bg-white rounded-2xl border p-16 text-center"><Bookmark className="w-10 h-10 text-slate-200 mx-auto mb-3" /><p className="text-slate-500">Chưa có việc làm đã lưu</p></div>
              : JOBS.filter(j => saved.includes(j.id)).map(job => {
                const isApplied = appliedIds.has(job.id);
                const isApplying = createApp.isPending;
                return (
                  <div key={job.id} className="bg-white border border-slate-100 rounded-2xl p-4 flex items-center gap-3 hover:shadow-sm transition-all">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 border flex items-center justify-center"><Building2 className="w-5 h-5 text-slate-400" /></div>
                    <div className="flex-1 min-w-0">
                      <p className="font-bold text-slate-800 text-sm">{job.title}</p>
                      <p className="text-xs text-slate-500">{job.company} · {job.type} · {job.location}</p>
                    </div>
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs">{job.match}% match</Badge>
                    {isApplied ? (
                      <Button size="sm" disabled className="rounded-xl text-xs bg-emerald-100 text-emerald-700 border border-emerald-200">✓ Đã nộp</Button>
                    ) : (
                      <Button size="sm" className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700"
                        onClick={() => handleApply(job.id, job.type)}
                        disabled={isApplying}>
                        Ứng tuyển
                      </Button>
                    )}
                  </div>
                );
              })
            }
          </div>
        )}

        {/* Đã ứng tuyển */}
        {tab === 2 && (
          <div className="space-y-3">
            {APPLIED_MOCK.map((a, i) => {
              const cfg = STATUS_CFG[a.status];
              return (
                <div key={i} className="bg-white border border-slate-100 rounded-2xl p-4 flex items-center gap-3 hover:shadow-sm transition-all">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 border flex items-center justify-center"><Building2 className="w-5 h-5 text-slate-400" /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-slate-800 text-sm">{a.title}</p>
                    <p className="text-xs text-slate-500">{a.company} · Nộp ngày {a.date}</p>
                  </div>
                  <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${cfg.color}`}>{cfg.label}</span>
                </div>
              );
            })}
          </div>
        )}

        {/* Lịch phỏng vấn */}
        {tab === 3 && (
          <div className="space-y-3">
            {[{ date:"26/06/2026", time:"14:00", company:"TMA Solutions", pos:"Frontend Intern", mode:"Online (Google Meet)", status:"confirmed" }].map((iv, i) => (
              <div key={i} className="bg-white border border-emerald-200 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <p className="font-extrabold text-slate-800">{iv.company}</p>
                    <p className="text-sm text-slate-600">{iv.pos}</p>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="text-sm text-slate-600 bg-slate-50 border px-2.5 py-1 rounded-lg">📅 {iv.date}</span>
                      <span className="text-sm text-slate-600 bg-slate-50 border px-2.5 py-1 rounded-lg">🕐 {iv.time}</span>
                      <span className="text-sm text-slate-600 bg-slate-50 border px-2.5 py-1 rounded-lg">💻 {iv.mode}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Đã xác nhận</Badge>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
