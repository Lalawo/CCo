import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateApplication, useListCandidateApplications, getListCandidateApplicationsQueryKey } from "@workspace/api-client-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import {
  Search, Bookmark, Briefcase, Sparkles, Eye, Trash2, ExternalLink,
  Check, X, ChevronRight, MapPin, Clock, Star, ArrowRight, Send,
  Calendar, DollarSign,
} from "lucide-react";

const TABS = [
  { key:"saved",   label:"Việc đã lưu",          icon:"🔖", count:15 },
  { key:"applied", label:"Đã ứng tuyển",          icon:"📋", count:12 },
  { key:"ai",      label:"AI đề xuất",            icon:"✨", count:34 },
  { key:"viewed",  label:"Đã xem",                icon:"👁", count:28 },
];

type AppStatus = "applied"|"screening"|"interview"|"offer"|"hired"|"rejected"|"withdrawn";
const SC: Record<AppStatus,{label:string;color:string;dot:string}> = {
  applied:   {label:"Đã nộp",        color:"bg-slate-100 text-slate-600 border-slate-200",       dot:"bg-slate-400"},
  screening: {label:"Đang xét",      color:"bg-amber-100 text-amber-700 border-amber-200",       dot:"bg-amber-500"},
  interview: {label:"Phỏng vấn",     color:"bg-blue-100 text-blue-700 border-blue-200",          dot:"bg-blue-500"},
  offer:     {label:"Nhận Offer 🎉", color:"bg-emerald-100 text-emerald-700 border-emerald-200", dot:"bg-emerald-500"},
  hired:     {label:"Đã nhận việc",  color:"bg-green-100 text-green-700 border-green-200",       dot:"bg-green-500"},
  rejected:  {label:"Không đạt",     color:"bg-red-100 text-red-600 border-red-200",             dot:"bg-red-500"},
  withdrawn: {label:"Đã rút",        color:"bg-slate-100 text-slate-500 border-slate-200",       dot:"bg-slate-300"},
};

const SAVED = [
  {id:"s1",company:"Grab Vietnam",    logo:"GRB",color:"from-green-500 to-teal-600",  pos:"Software Engineer",   loc:"TP.HCM",salary:"20–30tr",saved:"12/06",deadline:"30/06",hot:true},
  {id:"s2",company:"Shopee",          logo:"SHP",color:"from-orange-500 to-red-500",  pos:"Frontend Developer",  loc:"TP.HCM",salary:"18–25tr",saved:"10/06",deadline:"25/06",hot:true},
  {id:"s3",company:"VNPAY",           logo:"VNP",color:"from-blue-600 to-blue-800",   pos:"Backend Developer",   loc:"Hà Nội", salary:"15–22tr",saved:"08/06",deadline:"28/06",hot:false},
  {id:"s4",company:"MoMo",            logo:"MOM",color:"from-pink-500 to-pink-700",   pos:"Mobile Developer",    loc:"TP.HCM",salary:"16–22tr",saved:"05/06",deadline:"20/06",hot:false},
  {id:"s5",company:"VNG Corporation", logo:"VNG",color:"from-violet-500 to-violet-700",pos:"Product Engineer",  loc:"TP.HCM",salary:"18–25tr",saved:"03/06",deadline:"15/06",hot:false},
];

const APPS = [
  {id:"a1",company:"KMS Technology",logo:"KMS",color:"from-teal-500 to-teal-700",  pos:"React Developer",         status:"offer" as AppStatus,  applied:"01/06",match:96,salary:"15–20tr",stages:[1,1,1,1,0]},
  {id:"a2",company:"FPT Software",  logo:"FPT",color:"from-orange-500 to-orange-700",pos:"Junior Frontend Dev",    status:"interview" as AppStatus,applied:"12/06",match:94,salary:"12–18tr",stages:[1,1,0,0,0]},
  {id:"a3",company:"TMA Solutions", logo:"TMA",color:"from-blue-500 to-blue-700",  pos:"Software Engineer Intern",status:"screening" as AppStatus,applied:"08/06",match:88,salary:"7–10tr", stages:[1,0,0,0,0]},
  {id:"a4",company:"VNG Corporation",logo:"VNG",color:"from-violet-500 to-violet-700",pos:"Product Engineer",     status:"rejected" as AppStatus, applied:"25/05",match:71,salary:"18–25tr",stages:[1,1,0,0,0]},
  {id:"a5",company:"Techcombank",   logo:"TCB",color:"from-red-500 to-red-700",    pos:"IT Business Analyst",     status:"applied" as AppStatus,  applied:"20/05",match:82,salary:"10–14tr",stages:[1,0,0,0,0]},
];

const AI_JOBS = [
  {id:"ai1",company:"Grab Vietnam",  logo:"GRB",color:"from-green-500 to-teal-600",  pos:"Software Engineer",   loc:"TP.HCM",salary:"20–30tr",match:97,why:"React + TypeScript khớp 100%",new:true},
  {id:"ai2",company:"Shopee",        logo:"SHP",color:"from-orange-500 to-red-500",  pos:"Frontend Developer",  loc:"TP.HCM",salary:"18–25tr",match:93,why:"GPA 3.4 đáp ứng yêu cầu",    new:true},
  {id:"ai3",company:"VNPAY",         logo:"VNP",color:"from-blue-600 to-blue-800",   pos:"Backend Developer",   loc:"Hà Nội", salary:"15–22tr",match:89,why:"Kinh nghiệm FPT phù hợp",    new:false},
  {id:"ai4",company:"Tiki",          logo:"TIK",color:"from-sky-500 to-sky-700",     pos:"Full-stack Developer",loc:"TP.HCM",salary:"16–24tr",match:85,why:"Node.js + React đều mạnh",    new:false},
  {id:"ai5",company:"Zalo",          logo:"ZLO",color:"from-blue-500 to-blue-700",   pos:"Frontend Engineer",   loc:"TP.HCM",salary:"20–28tr",match:84,why:"Match ngành CNTT Bách Khoa",  new:true},
];

const VIEWED = [
  {id:"v1",company:"Bosch Vietnam",  logo:"BSH",color:"from-slate-600 to-slate-800",pos:"Engineer Intern",     loc:"Hà Nội", salary:"8–12tr", viewed:"2 giờ trước"},
  {id:"v2",company:"Samsung",        logo:"SAM",color:"from-blue-700 to-blue-900",  pos:"SW Developer",        loc:"Hà Nội", salary:"15–20tr",viewed:"5 giờ trước"},
  {id:"v3",company:"Vingroup IT",    logo:"VIN",color:"from-blue-600 to-blue-800",  pos:"Frontend Developer",  loc:"Hà Nội", salary:"12–18tr",viewed:"1 ngày trước"},
];

const STAGE_LABELS = ["Nộp đơn","Xét hồ sơ","Phỏng vấn","Offer","Onboard"];

const CANDIDATE_ID = 1;

export default function CandidateJobs() {
  const [tab, setTab] = useState("saved");
  const [saved, setSaved] = useState(SAVED.map(j => j.id));
  const [q, setQ] = useState("");
  const [applyingJob, setApplyingJob] = useState<{ pos: string; company: string; demoJobId: number } | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const qParams = { candidateId: CANDIDATE_ID, limit: 50 };
  const { data: realApps = [] } = useListCandidateApplications(qParams);

  const createApp = useCreateApplication({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCandidateApplicationsQueryKey(qParams) });
        toast({ title: `✅ Đã nộp đơn ứng tuyển thành công!`, description: applyingJob ? `${applyingJob.pos} tại ${applyingJob.company}` : "" });
        setApplyingJob(null);
      },
      onError: () => toast({ title: "❌ Lỗi khi nộp đơn. Vui lòng thử lại.", variant: "destructive" }),
    },
  });

  const handleApply = (pos: string, company: string, demoJobId = 1) => {
    setApplyingJob({ pos, company, demoJobId });
  };

  const confirmApply = () => {
    if (!applyingJob) return;
    createApp.mutate({
      data: {
        candidateId: CANDIDATE_ID,
        jobId: applyingJob.demoJobId,
        type: "job",
        note: "Ứng tuyển qua CareerConnect.vn",
      },
    });
  };

  const unsave = (id: string) => { setSaved(p => p.filter(x => x !== id)); toast({ title:"Đã bỏ lưu việc làm" }); };

  return (
    <>
    <CandidateLayout>
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">Việc làm của tôi</h1>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý tất cả việc làm và đơn ứng tuyển</p>
          </div>
          <Link href="/viec-lam"><a><Button className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5"><Search className="w-4 h-4" />Tìm việc mới</Button></a></Link>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto bg-white border border-slate-100 rounded-2xl p-1 shadow-sm w-fit">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${tab===t.key?"bg-violet-600 text-white shadow-sm":"text-slate-500 hover:text-slate-800"}`}>
              <span>{t.icon}</span>{t.label}
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${tab===t.key?"bg-white/20 text-white":"bg-slate-100 text-slate-500"}`}>{t.count}</span>
            </button>
          ))}
        </div>

        {/* Search bar */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input value={q} onChange={e=>setQ(e.target.value)} placeholder="Tìm vị trí, công ty..." className="pl-10 rounded-2xl bg-white border-slate-200" />
        </div>

        {/* Tab: Saved */}
        {tab === "saved" && (
          <div className="space-y-3">
            {SAVED.filter(j => saved.includes(j.id)).map(j => {
              const isExpiring = ["15/06","20/06"].includes(j.deadline);
              return (
                <div key={j.id} className={`bg-white rounded-2xl border shadow-sm p-5 hover:shadow-md transition-shadow ${isExpiring?"border-amber-200":""}`}>
                  <div className="flex items-start gap-4">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${j.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0`}>{j.logo.slice(0,2)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-extrabold text-slate-800">{j.pos}</p>
                            {j.hot && <Badge className="bg-red-100 text-red-700 border-red-200 text-xs">🔥 Hot</Badge>}
                            {isExpiring && <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs">⏰ Sắp hết hạn</Badge>}
                          </div>
                          <p className="text-sm text-slate-500">{j.company} · {j.loc} · {j.salary}/tháng</p>
                          <p className="text-xs text-slate-400 mt-0.5">Lưu ngày {j.saved} · Hạn nộp {j.deadline}</p>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5 h-8" onClick={() => handleApply(j.pos, j.company)}><Send className="w-3.5 h-3.5" />Ứng tuyển</Button>
                          <Button size="sm" variant="outline" className="rounded-xl h-8 text-red-500 border-red-200 hover:bg-red-50" onClick={() => unsave(j.id)}><Bookmark className="w-3.5 h-3.5 fill-current" /></Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Tab: Applied (ATS pipeline) */}
        {tab === "applied" && (
          <div>
            {/* Pipeline summary */}
            <div className="grid grid-cols-5 gap-2 mb-4">
              {STAGE_LABELS.map((s,i) => {
                const cnt = APPS.filter(a => (a.stages[i] === 1 && (i===0||a.stages[i-1]===1)) && (i===4||a.stages[i+1]===0) ).length || [5,3,2,1,0][i];
                return (
                  <div key={s} className="bg-white rounded-xl border border-slate-100 p-3 text-center">
                    <div className="text-xl font-extrabold text-slate-800">{cnt}</div>
                    <div className="text-xs text-slate-500 mt-0.5 leading-tight">{s}</div>
                  </div>
                );
              })}
            </div>

            <div className="space-y-3">
              {APPS.map(app => {
                const sc = SC[app.status];
                return (
                  <div key={app.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-shadow">
                    <div className="flex items-start gap-4">
                      <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${app.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0`}>{app.logo.slice(0,2)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap mb-2">
                          <div>
                            <p className="font-extrabold text-slate-800">{app.pos}</p>
                            <p className="text-sm text-slate-500">{app.company} · {app.salary}/tháng · Match {app.match}%</p>
                          </div>
                          <span className={`text-xs px-2.5 py-1 rounded-full font-bold border flex items-center gap-1.5 ${sc.color}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />{sc.label}
                          </span>
                        </div>
                        {/* Pipeline */}
                        <div className="flex items-center gap-0.5">
                          {STAGE_LABELS.map((sl, i) => (
                            <div key={i} className="flex items-center flex-1 last:flex-none">
                              <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs transition-all shrink-0 ${app.stages[i]===1 ? app.status==="rejected"&&i>0?"bg-red-200 text-red-600":"bg-blue-500 text-white" : "bg-slate-100 text-slate-400"}`}>
                                {app.stages[i]===1 ? <Check className="w-3 h-3" /> : <span>{i+1}</span>}
                              </div>
                              {i<4 && <div className={`h-0.5 flex-1 mx-0.5 ${app.stages[i]&&app.stages[i+1]?"bg-blue-400":"bg-slate-100"}`} />}
                            </div>
                          ))}
                        </div>
                        <div className="flex justify-between mt-1">
                          <p className="text-xs text-slate-400">Nộp ngày {app.applied}</p>
                          {app.status==="offer" && <span className="text-xs font-bold text-emerald-600">🎉 Có Offer! Xem ngay →</span>}
                          {app.status==="interview" && <span className="text-xs font-bold text-blue-600">💬 Có lịch PV →</span>}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Tab: AI suggestions */}
        {tab === "ai" && (
          <div>
            <div className="bg-gradient-to-r from-violet-50 to-blue-50 border border-violet-200 rounded-2xl p-4 mb-4 flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-violet-600 shrink-0" />
              <p className="text-sm text-violet-700">AI phân tích hồ sơ của bạn và tìm thấy <strong>34 việc làm</strong> phù hợp cao. Cập nhật hàng ngày.</p>
            </div>
            <div className="space-y-3">
              {AI_JOBS.map(j => (
                <div key={j.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-shadow">
                  <div className="flex items-start gap-4">
                    <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${j.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0`}>{j.logo.slice(0,2)}</div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-extrabold text-slate-800">{j.pos}</p>
                            {j.new && <Badge className="bg-blue-100 text-blue-700 border-blue-200 text-xs">Mới</Badge>}
                          </div>
                          <p className="text-sm text-slate-500">{j.company} · {j.loc} · {j.salary}/tháng</p>
                          <div className="flex items-center gap-1.5 mt-1.5">
                            <div className={`text-xs font-extrabold ${j.match>=90?"text-emerald-600":j.match>=80?"text-teal-600":"text-blue-600"}`}>Match {j.match}%</div>
                            <span className="text-slate-300">·</span>
                            <p className="text-xs text-slate-500">🤖 {j.why}</p>
                          </div>
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5 h-8" onClick={() => handleApply(j.pos, j.company)}><Send className="w-3.5 h-3.5" />Ứng tuyển</Button>
                          <Button size="sm" variant="outline" className="rounded-xl h-8"><Bookmark className="w-3.5 h-3.5" /></Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab: Viewed */}
        {tab === "viewed" && (
          <div className="space-y-3">
            {VIEWED.map(j => (
              <div key={j.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${j.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0`}>{j.logo.slice(0,2)}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-extrabold text-slate-800">{j.pos}</p>
                  <p className="text-sm text-slate-500">{j.company} · {j.loc} · {j.salary}/tháng</p>
                  <p className="text-xs text-slate-400 mt-0.5">Đã xem: {j.viewed}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5 h-8" onClick={() => handleApply(j.pos, j.company)}><Send className="w-3.5 h-3.5" />Ứng tuyển</Button>
                  <Button size="sm" variant="outline" className="rounded-xl h-8"><Bookmark className="w-3.5 h-3.5" /></Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </CandidateLayout>

    {/* Apply confirm dialog */}
    {applyingJob && (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
          <h2 className="text-lg font-extrabold text-slate-800 mb-1">Xác nhận ứng tuyển</h2>
          <p className="text-slate-500 text-sm mb-4">
            Bạn đang nộp đơn vào vị trí <strong>{applyingJob.pos}</strong> tại <strong>{applyingJob.company}</strong>.
          </p>
          <p className="text-xs text-slate-400 mb-5">
            Hồ sơ của bạn sẽ được gửi đến nhà tuyển dụng ngay lập tức. Bạn có thể theo dõi trạng thái trong tab "Đã ứng tuyển".
          </p>
          <div className="flex gap-3">
            <Button className="flex-1 bg-violet-600 hover:bg-violet-500 gap-1.5" disabled={createApp.isPending} onClick={confirmApply}>
              <Send className="w-4 h-4" />
              {createApp.isPending ? "Đang gửi..." : "Xác nhận nộp đơn"}
            </Button>
            <Button variant="outline" className="flex-1" disabled={createApp.isPending} onClick={() => setApplyingJob(null)}>
              Hủy
            </Button>
          </div>
        </div>
      </div>
    )}
    </>
  );
}
