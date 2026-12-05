import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bookmark, Building2, MapPin, DollarSign, Clock, Zap, Search, Trash2, Send } from "lucide-react";
import { useCreateApplication, getListCandidateApplicationsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";

const SAVED = [
  { id:1, title:"Senior Frontend Engineer",  company:"Grab Vietnam",     location:"Hà Nội",      salary:"30–45tr",  match:97, saved:"13/06", deadline:"30/06", tags:["React","TypeScript","System Design"],  hot:true  },
  { id:2, title:"React Developer",           company:"Shopee Vietnam",    location:"HCM",         salary:"25–35tr",  match:93, saved:"12/06", deadline:"25/06", tags:["React","Redux","GraphQL"],             hot:true  },
  { id:3, title:"Software Engineer L4",      company:"VNG Corporation",   location:"HCM",         salary:"28–40tr",  match:89, saved:"10/06", deadline:"20/06", tags:["Node.js","Kubernetes","AWS"],          hot:false },
  { id:4, title:"Tech Lead (Frontend)",      company:"FPT Software",      location:"Hà Nội",      salary:"40–60tr",  match:85, saved:"09/06", deadline:"05/07", tags:["React","Leadership","Architecture"],  hot:false },
  { id:5, title:"Product Engineer",          company:"VNPAY",             location:"Hà Nội",      salary:"22–30tr",  match:82, saved:"08/06", deadline:"28/06", tags:["React","Java","Microservices"],       hot:false },
  { id:6, title:"Frontend Developer",        company:"KMS Technology",    location:"Đà Nẵng",     salary:"18–25tr",  match:79, saved:"07/06", deadline:"22/06", tags:["React","TypeScript","CI/CD"],         hot:false },
];

export default function CandidateSavedJobs() {
  const [jobs, setJobs] = useState(SAVED);
  const [keyword, setKeyword] = useState("");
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

  function handleApply(jobId: number) {
    if (appliedIds.has(jobId) || createApp.isPending) return;
    createApp.mutate({ data: { candidateId: 1, jobId, type: "job" } });
  }

  const filtered = jobs.filter(j =>
    !keyword || j.title.toLowerCase().includes(keyword.toLowerCase()) || j.company.toLowerCase().includes(keyword.toLowerCase())
  );

  function unsave(id: number) { setJobs(p => p.filter(j => j.id !== id)); }

  return (
    <CandidateLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-blue-600 rounded-2xl p-6 text-white">
          <h1 className="text-xl font-extrabold mb-1 flex items-center gap-2"><Bookmark className="w-6 h-6" />Việc làm đã lưu</h1>
          <p className="text-violet-200 text-sm">Theo dõi các vị trí bạn quan tâm và apply khi sẵn sàng</p>
          <div className="flex items-center gap-2 mt-4 bg-white rounded-xl p-1.5">
            <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-slate-50 rounded-lg">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input value={keyword} onChange={e => setKeyword(e.target.value)} placeholder="Tìm trong danh sách đã lưu..."
                className="w-full text-sm bg-transparent text-slate-800 outline-none placeholder:text-slate-400" />
            </div>
          </div>
        </div>

        {/* Count */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-slate-600 font-medium">{filtered.length} việc làm đã lưu</p>
          <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1.5 text-red-500 hover:text-red-600 hover:border-red-300" onClick={() => setJobs([])}>
            <Trash2 className="w-3.5 h-3.5" />Xóa tất cả
          </Button>
        </div>

        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border p-16 text-center">
            <Bookmark className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="font-bold text-slate-600 mb-1">Chưa có việc làm đã lưu</p>
            <p className="text-sm text-slate-400">Lưu các vị trí yêu thích để theo dõi và apply sau</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(job => {
              const isApplied = appliedIds.has(job.id);
              const isApplying = createApp.isPending && !isApplied;
              return (
                <div key={job.id} className="bg-white border border-slate-100 rounded-2xl p-5 hover:shadow-md hover:border-violet-200 transition-all">
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-violet-100 to-blue-100 border border-violet-200/50 flex items-center justify-center shrink-0">
                      <Building2 className="w-6 h-6 text-violet-600" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap mb-1">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-extrabold text-slate-800 hover:text-violet-600 cursor-pointer">{job.title}</h3>
                            {job.hot && <Badge className="bg-red-50 text-red-600 border-red-200 text-xs font-bold">Hot</Badge>}
                          </div>
                          <p className="text-sm text-slate-600 font-medium">{job.company}</p>
                        </div>
                        <span className="text-xs font-bold text-violet-600 bg-violet-50 border border-violet-200 px-2.5 py-1 rounded-full flex items-center gap-1 shrink-0">
                          <Zap className="w-3 h-3" />{job.match}% phù hợp
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 mb-2.5 text-xs text-slate-500">
                        <span className="flex items-center gap-1 bg-slate-50 border px-2 py-0.5 rounded-lg"><MapPin className="w-3 h-3" />{job.location}</span>
                        <span className="flex items-center gap-1 bg-emerald-50 border border-emerald-100 text-emerald-700 px-2 py-0.5 rounded-lg font-semibold"><DollarSign className="w-3 h-3" />{job.salary}</span>
                        <span className="flex items-center gap-1 bg-slate-50 border px-2 py-0.5 rounded-lg"><Clock className="w-3 h-3" />HĐ {job.deadline}</span>
                        <span className="flex items-center gap-1 text-slate-400"><Bookmark className="w-3 h-3" />Lưu {job.saved}</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {job.tags.map(t => <span key={t} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{t}</span>)}
                      </div>
                      <div className="flex gap-2">
                        {isApplied ? (
                          <Button size="sm" disabled className="rounded-xl gap-1.5 text-xs bg-emerald-100 text-emerald-700 border border-emerald-200 cursor-default">
                            ✓ Đã ứng tuyển
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            className="rounded-xl gap-1.5 text-xs bg-violet-600 hover:bg-violet-700"
                            onClick={() => handleApply(job.id)}
                            disabled={isApplying}
                          >
                            <Send className="w-3.5 h-3.5" />{isApplying ? "Đang gửi..." : "Ứng tuyển ngay"}
                          </Button>
                        )}
                        <Button size="sm" variant="outline" className="rounded-xl text-xs">Xem chi tiết</Button>
                        <Button size="sm" variant="outline" onClick={() => unsave(job.id)} className="rounded-xl text-xs text-red-400 hover:text-red-600 hover:border-red-300 ml-auto gap-1.5">
                          <Trash2 className="w-3.5 h-3.5" />Bỏ lưu
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </CandidateLayout>
  );
}
