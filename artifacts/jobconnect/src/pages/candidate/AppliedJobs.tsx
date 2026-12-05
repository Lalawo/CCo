import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Briefcase, Building2, ChevronRight, CheckCircle2, Clock, XCircle, MessageSquare, Filter, Loader2 } from "lucide-react";
import { useListCandidateApplications } from "@workspace/api-client-react";

type Status = "applied"|"screening"|"interview"|"offer"|"hired"|"rejected";

const PIPELINE: { key:Status; label:string; desc:string; color:string; bg:string }[] = [
  { key:"applied",   label:"Applied",   desc:"Đã nộp",     color:"text-slate-600",  bg:"bg-slate-100" },
  { key:"screening", label:"Screening", desc:"Đang xét",   color:"text-blue-600",   bg:"bg-blue-100" },
  { key:"interview", label:"Interview", desc:"Phỏng vấn",  color:"text-amber-600",  bg:"bg-amber-100" },
  { key:"offer",     label:"Offer",     desc:"Có offer",   color:"text-emerald-600",bg:"bg-emerald-100" },
  { key:"hired",     label:"Hired",     desc:"Đã nhận",    color:"text-green-700",  bg:"bg-green-100" },
  { key:"rejected",  label:"Rejected",  desc:"Từ chối",    color:"text-red-600",    bg:"bg-red-100" },
];

const STATUS_ICON: Record<Status, React.ElementType> = {
  applied:   Clock, screening: Clock, interview: MessageSquare,
  offer:     CheckCircle2, hired: CheckCircle2, rejected: XCircle,
};

const VALID_STATUSES = new Set<string>(["applied","screening","interview","offer","hired","rejected"]);

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" });
  } catch {
    return "—";
  }
}

export default function CandidateAppliedJobs() {
  const [filter, setFilter] = useState<Status|"all">("all");
  const [expanded, setExpanded] = useState<number|null>(null);

  const { data: applications = [], isLoading } = useListCandidateApplications({ candidateId: 1 });

  const jobs = applications
    .filter(a => VALID_STATUSES.has(a.status))
    .map(a => ({
      id: a.id,
      title: a.jobTitle,
      company: a.companyName,
      type: a.type,
      status: a.status as Status,
      appliedDate: formatDate(a.appliedAt),
      lastUpdate: a.updatedAt ? formatDate(a.updatedAt) : "—",
      notes: a.note ?? "Không có ghi chú",
    }));

  const filtered = filter === "all" ? jobs : jobs.filter(j => j.status === filter);

  if (isLoading) {
    return (
      <CandidateLayout>
        <div className="flex items-center justify-center h-64">
          <Loader2 className="w-6 h-6 animate-spin text-violet-500" />
        </div>
      </CandidateLayout>
    );
  }

  return (
    <CandidateLayout>
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-blue-600 rounded-2xl p-6 text-white">
          <h1 className="text-xl font-extrabold mb-1 flex items-center gap-2"><Briefcase className="w-6 h-6" />Việc làm đã ứng tuyển</h1>
          <p className="text-violet-200 text-sm">Theo dõi toàn bộ pipeline ứng tuyển của bạn</p>
        </div>

        {/* Pipeline overview */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <h2 className="font-extrabold text-slate-800 mb-4">Pipeline tổng quan</h2>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {PIPELINE.map(p => {
              const count = jobs.filter(j => j.status === p.key).length;
              return (
                <button key={p.key} onClick={() => setFilter(filter===p.key ? "all" : p.key)}
                  className={`rounded-2xl p-3 text-center transition-all border-2 ${filter===p.key ? `border-current ${p.bg} ${p.color}` : "border-transparent bg-slate-50 hover:bg-slate-100"}`}>
                  <p className={`text-2xl font-extrabold ${filter===p.key ? p.color : "text-slate-700"}`}>{count}</p>
                  <p className={`text-xs font-bold mt-0.5 ${filter===p.key ? p.color : "text-slate-500"}`}>{p.label}</p>
                  <p className="text-xs text-slate-400">{p.desc}</p>
                </button>
              );
            })}
          </div>
          {/* Pipeline bar */}
          {jobs.length > 0 && (
            <div className="mt-4 flex gap-1 h-2">
              {PIPELINE.map(p => {
                const count = jobs.filter(j => j.status === p.key).length;
                return count > 0 ? <div key={p.key} className={`${p.bg} rounded-full`} style={{flex:count}} title={`${p.label}: ${count}`} /> : null;
              })}
            </div>
          )}
        </div>

        {/* Filter */}
        <div className="flex items-center gap-2 flex-wrap">
          <Filter className="w-4 h-4 text-slate-400" />
          <span className="text-sm text-slate-500 font-medium">Lọc:</span>
          <button onClick={() => setFilter("all")} className={`px-3 py-1.5 rounded-xl text-sm font-semibold border transition-all ${filter==="all" ? "bg-violet-600 text-white border-violet-600" : "border-slate-200 text-slate-600 hover:border-violet-300"}`}>Tất cả ({jobs.length})</button>
          {PIPELINE.map(p => {
            const count = jobs.filter(j => j.status === p.key).length;
            return count > 0 ? (
              <button key={p.key} onClick={() => setFilter(filter===p.key ? "all" : p.key)}
                className={`px-3 py-1.5 rounded-xl text-sm font-semibold border transition-all ${filter===p.key ? `${p.bg} ${p.color} border-current` : "border-slate-200 text-slate-600 hover:border-violet-300"}`}>
                {p.label} ({count})
              </button>
            ) : null;
          })}
        </div>

        {/* Job list */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border p-16 text-center">
            <Briefcase className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="font-bold text-slate-600 mb-1">Chưa có đơn ứng tuyển nào</p>
            <p className="text-sm text-slate-400">Ứng tuyển vào các vị trí yêu thích để theo dõi pipeline tại đây</p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map(job => {
              const pipelineItem = PIPELINE.find(p => p.key === job.status)!;
              const Icon = STATUS_ICON[job.status];
              const isExpanded = expanded === job.id;
              return (
                <div key={job.id} className={`bg-white border rounded-2xl transition-all ${job.status === "offer" ? "border-emerald-300 shadow-sm shadow-emerald-100" : job.status === "rejected" ? "border-slate-200 opacity-75" : "border-slate-100 hover:shadow-md hover:border-violet-200"}`}>
                  <div className="p-5 cursor-pointer" onClick={() => setExpanded(isExpanded ? null : job.id)}>
                    <div className="flex items-start gap-3">
                      <div className="w-11 h-11 rounded-xl bg-slate-100 border flex items-center justify-center shrink-0">
                        <Building2 className="w-5 h-5 text-slate-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap mb-0.5">
                          <h3 className="font-extrabold text-slate-800 text-sm">{job.title}</h3>
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${pipelineItem.bg} ${pipelineItem.color}`}>
                            <Icon className="w-3.5 h-3.5" />{pipelineItem.label}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500 font-medium mb-1.5">{job.company}</p>
                        <div className="flex flex-wrap gap-2 text-xs text-slate-400">
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />Nộp {job.appliedDate}</span>
                          <span>· Cập nhật {job.lastUpdate}</span>
                          {job.type && <span className="bg-slate-100 text-slate-600 px-1.5 py-0.5 rounded capitalize">{job.type}</span>}
                        </div>
                      </div>
                      <ChevronRight className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                    </div>
                  </div>

                  {/* Expanded detail */}
                  {isExpanded && (
                    <div className="px-5 pb-5 pt-0 border-t border-slate-100">
                      <div className="mt-4 bg-slate-50 rounded-xl p-3">
                        <p className="text-xs font-bold text-slate-400 mb-1 flex items-center gap-1"><MessageSquare className="w-3.5 h-3.5" />Ghi chú</p>
                        <p className="text-sm font-semibold text-slate-700">{job.notes}</p>
                      </div>
                      <div className="flex gap-2 mt-4">
                        <Button size="sm" variant="outline" className="rounded-xl text-xs">Xem chi tiết công việc</Button>
                        <Button size="sm" variant="outline" className="rounded-xl text-xs">Liên hệ HR</Button>
                        {job.status === "offer" && <Button size="sm" className="rounded-xl text-xs bg-emerald-600 hover:bg-emerald-700 gap-1.5"><CheckCircle2 className="w-3.5 h-3.5" />Phản hồi Offer</Button>}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </CandidateLayout>
  );
}
