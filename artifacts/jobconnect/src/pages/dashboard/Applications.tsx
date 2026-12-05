import { useState } from "react";
import { useListApplications, getListApplicationsQueryKey, useUpdateApplication } from "@workspace/api-client-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Search, FileText, User, ChevronDown, Filter } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

type Stage = "applied" | "screening" | "interview" | "offer" | "hired";

const STAGES: { value: Stage; label: string; color: string; dot: string }[] = [
  { value: "applied",   label: "Đã nộp",     color: "bg-slate-100 text-slate-700 border-slate-200",   dot: "bg-slate-400" },
  { value: "screening", label: "Sàng lọc",   color: "bg-blue-50 text-blue-700 border-blue-200",      dot: "bg-blue-500" },
  { value: "interview", label: "Phỏng vấn",  color: "bg-indigo-50 text-indigo-700 border-indigo-200", dot: "bg-indigo-500" },
  { value: "offer",     label: "Đề nghị",    color: "bg-amber-50 text-amber-700 border-amber-200",    dot: "bg-amber-500" },
  { value: "hired",     label: "Đã tuyển",   color: "bg-emerald-50 text-emerald-700 border-emerald-200", dot: "bg-emerald-500" },
];

function stageMeta(value: string) {
  return STAGES.find(s => s.value === value) ?? STAGES[0];
}

export default function Applications() {
  const [search, setSearch] = useState("");
  const [filterStage, setFilterStage] = useState<string>("all");
  const { toast } = useToast();

  const { data: applications, isLoading, refetch } = useListApplications({}, { query: { queryKey: getListApplicationsQueryKey({}) } });
  const { mutate: updateApplication } = useUpdateApplication();

  function handleStageChange(id: number, newStatus: Stage) {
    updateApplication(
      { id, data: { status: newStatus } },
      {
        onSuccess: () => {
          refetch();
          toast({ title: "Cập nhật thành công", description: `Đã chuyển sang giai đoạn "${stageMeta(newStatus).label}".` });
        },
      }
    );
  }

  const filtered = applications?.filter(app => {
    const matchSearch = !search || app.candidateName?.toLowerCase().includes(search.toLowerCase());
    const matchStage = filterStage === "all" || app.status === filterStage;
    return matchSearch && matchStage;
  });

  const stageCounts = STAGES.reduce<Record<string, number>>((acc, s) => {
    acc[s.value] = applications?.filter(a => a.status === s.value).length ?? 0;
    return acc;
  }, {});

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h2 className="text-2xl font-bold font-display">Quản lý ứng tuyển (ATS)</h2>
          <p className="text-slate-500 text-sm mt-0.5">Theo dõi và quản lý toàn bộ pipeline tuyển dụng.</p>
        </div>

        {/* Pipeline summary */}
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {STAGES.map((stage) => (
            <button
              key={stage.value}
              onClick={() => setFilterStage(filterStage === stage.value ? "all" : stage.value)}
              className={`rounded-2xl border p-4 text-left transition-all hover:shadow-md ${filterStage === stage.value ? "ring-2 ring-primary shadow-md" : ""} bg-white`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className={`w-2 h-2 rounded-full ${stage.dot}`} />
                <span className="text-xs text-slate-500">{stage.label}</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{stageCounts[stage.value] ?? 0}</p>
            </button>
          ))}
        </div>

        {/* Table */}
        <div className="bg-white rounded-2xl border shadow-sm">
          {/* Toolbar */}
          <div className="flex items-center gap-3 p-4 border-b flex-wrap">
            <div className="flex-1 flex items-center gap-2 bg-slate-50 border rounded-xl px-3 py-2.5 min-w-48">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Tìm tên ứng viên..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full outline-none bg-transparent text-sm text-slate-800 placeholder:text-slate-400"
              />
            </div>
            <div className="flex gap-1.5">
              <button
                onClick={() => setFilterStage("all")}
                className={`px-3 py-2 rounded-xl text-xs font-medium transition-colors ${filterStage === "all" ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
              >
                Tất cả ({applications?.length ?? 0})
              </button>
            </div>
          </div>

          {isLoading ? (
            <div className="p-8 space-y-3">
              {[1,2,3,4,5].map(i => <div key={i} className="h-14 bg-slate-100 animate-pulse rounded-xl" />)}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-slate-50/50">
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Ứng viên</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide hidden md:table-cell">Vị trí</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide hidden lg:table-cell">Loại</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Trạng thái</th>
                    <th className="text-left px-5 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filtered?.map((app) => {
                    const meta = stageMeta(app.status ?? "applied");
                    return (
                      <tr key={app.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary/20 to-rose-100 flex items-center justify-center shrink-0">
                              <User className="w-4 h-4 text-primary" />
                            </div>
                            <div>
                              <p className="font-semibold text-slate-800">{app.candidateName ?? "Ứng viên"}</p>
                              <p className="text-xs text-slate-500">{(app as any).candidateEmail ?? ""}</p>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 hidden md:table-cell">
                          <p className="text-slate-700 font-medium">{app.jobTitle ?? `Vị trí #${app.jobId}`}</p>
                        </td>
                        <td className="px-5 py-4 hidden lg:table-cell">
                          <Badge variant="outline" className="text-xs">
                            {app.type === "job" ? "Việc làm" : "Thực tập"}
                          </Badge>
                        </td>
                        <td className="px-5 py-4">
                          <Badge className={`${meta.color} text-xs gap-1.5`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${meta.dot}`} />
                            {meta.label}
                          </Badge>
                        </td>
                        <td className="px-5 py-4">
                          <select
                            value={app.status ?? "applied"}
                            onChange={e => handleStageChange(app.id!, e.target.value as Stage)}
                            className="text-xs border border-slate-200 rounded-lg px-2.5 py-1.5 bg-white text-slate-700 cursor-pointer hover:border-primary/40 transition-colors outline-none focus:ring-1 focus:ring-primary/30"
                          >
                            {STAGES.map(s => (
                              <option key={s.value} value={s.value}>{s.label}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {filtered?.length === 0 && (
                <div className="py-20 text-center">
                  <FileText className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <h3 className="font-semibold text-slate-600 mb-1">Không có ứng viên</h3>
                  <p className="text-slate-400 text-sm">Không tìm thấy kết quả phù hợp với bộ lọc hiện tại.</p>
                </div>
              )}
            </div>
          )}

          {filtered && filtered.length > 0 && (
            <div className="border-t px-5 py-3 flex items-center justify-between text-sm text-slate-500">
              <span>Hiển thị {filtered.length} / {applications?.length} ứng viên</span>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
