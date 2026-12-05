import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  useListEmployerApplications,
  useUpdateApplication,
  getListEmployerApplicationsQueryKey,
} from "@workspace/api-client-react";
import {
  Search, ChevronRight, Star, Phone, Mail,
  FileText, Calendar, ArrowRight,
} from "lucide-react";

type Stage = "applied" | "screening" | "interview" | "offer" | "hired" | "rejected";

const STAGES: { id: Stage; label: string; color: string; bg: string; border: string }[] = [
  { id: "applied",   label: "Đã nộp",    color: "text-slate-700",   bg: "bg-slate-100",  border: "border-slate-200" },
  { id: "screening", label: "Sàng lọc",  color: "text-blue-700",    bg: "bg-blue-50",    border: "border-blue-200" },
  { id: "interview", label: "Phỏng vấn", color: "text-violet-700",  bg: "bg-violet-50",  border: "border-violet-200" },
  { id: "offer",     label: "Offer",     color: "text-amber-700",   bg: "bg-amber-50",   border: "border-amber-200" },
  { id: "hired",     label: "Đã tuyển",  color: "text-emerald-700", bg: "bg-emerald-50", border: "border-emerald-200" },
];

interface AppEntry {
  id: number;
  name: string;
  pos: string;
  stage: Stage;
  applied: string;
  note: string;
  source: string;
  jobId: number;
}

const COMPANY_ID = 1;

export default function EmployerApplications() {
  const [selected, setSelected] = useState<AppEntry | null>(null);
  const [search, setSearch]     = useState("");
  const [jobFilter, setJobFilter] = useState("Tất cả");
  const [noteText, setNoteText]   = useState("");
  const { toast }   = useToast();
  const queryClient = useQueryClient();

  const qParams = { companyId: COMPANY_ID, limit: 100 };
  const { data: rawApps = [], isLoading } = useListEmployerApplications(qParams);

  const updateApp = useUpdateApplication({
    mutation: {
      onSuccess: (updated) => {
        queryClient.invalidateQueries({
          queryKey: getListEmployerApplicationsQueryKey(qParams),
        });
        if (selected && selected.id === (updated as any).id) {
          setSelected((prev) => prev ? { ...prev, stage: (updated as any).status as Stage } : null);
        }
      },
      onError: () => toast({ title: "❌ Lỗi cập nhật trạng thái", variant: "destructive" }),
    },
  });

  const entries: AppEntry[] = rawApps.map((a) => ({
    id:      a.id,
    name:    (a as any).candidateName || "Ứng viên",
    pos:     (a as any).jobTitle      || "—",
    stage:   ((a as any).status as Stage) || "applied",
    applied: a.appliedAt ? new Date(a.appliedAt).toLocaleDateString("vi-VN") : "—",
    note:    a.note || "",
    source:  "CareerConnect",
    jobId:   a.jobId,
  }));

  const jobTitles = ["Tất cả", ...Array.from(new Set(entries.map((e) => e.pos)))];

  const move = (id: number, toStage: Stage) => {
    updateApp.mutate({ id, data: { status: toStage } });
    toast({ title: `Chuyển sang "${STAGES.find((s) => s.id === toStage)?.label}"...` });
  };

  const filtered = entries.filter(
    (c) =>
      (!search || c.name.toLowerCase().includes(search.toLowerCase()) || c.pos.toLowerCase().includes(search.toLowerCase())) &&
      (jobFilter === "Tất cả" || c.pos === jobFilter)
  );

  if (isLoading) {
    return (
      <EmployerAdminLayout>
        <div className="flex items-center justify-center h-64 text-slate-400">Đang tải dữ liệu...</div>
      </EmployerAdminLayout>
    );
  }

  if (selected) {
    const currentIdx = STAGES.findIndex((s) => s.id === selected.stage);
    return (
      <EmployerAdminLayout>
        <div className="max-w-4xl mx-auto">
          <button
            onClick={() => { setSelected(null); setNoteText(""); }}
            className="text-slate-500 hover:text-slate-800 text-sm mb-4 transition-colors"
          >
            ← Quay lại pipeline
          </button>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="text-center mb-4">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white font-bold text-xl mx-auto mb-2">
                  {selected.name[0]}
                </div>
                <h2 className="font-bold text-slate-800">{selected.name}</h2>
                <p className="text-sm text-slate-500">{selected.pos}</p>
              </div>
              <div className="space-y-2.5 text-sm">
                {([["Vị trí", selected.pos, FileText], ["Nguồn", selected.source, ArrowRight], ["Ngày nộp", selected.applied, Calendar]] as const).map(([k, v, Icon]: any) => (
                  <div key={k} className="flex items-center gap-2">
                    <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span className="text-slate-400 flex-1">{k}</span>
                    <span className="font-medium text-slate-700 text-right max-w-36 truncate">{v}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="md:col-span-2 space-y-5">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <h3 className="font-bold text-slate-800 mb-4">Giai đoạn tuyển dụng</h3>
                <div className="flex items-center gap-1 overflow-x-auto pb-2">
                  {STAGES.map((stage, i) => (
                    <div key={stage.id} className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => move(selected.id, stage.id)}
                        disabled={updateApp.isPending}
                        className={`px-3 py-2 rounded-xl text-xs font-semibold border transition-all disabled:opacity-50 ${
                          selected.stage === stage.id
                            ? `${stage.bg} ${stage.color} ${stage.border} ring-2 ring-offset-1 ring-current`
                            : i <= currentIdx
                            ? `${stage.bg} ${stage.color} ${stage.border}`
                            : "bg-white text-slate-400 border-slate-200 hover:border-slate-400"
                        }`}
                      >
                        {stage.label}
                      </button>
                      {i < STAGES.length - 1 && <ChevronRight className="w-3 h-3 text-slate-300 shrink-0" />}
                    </div>
                  ))}
                </div>
                <div className="flex gap-2 mt-4">
                  {selected.stage !== "hired" && selected.stage !== "rejected" && STAGES[currentIdx + 1] && (
                    <Button
                      size="sm"
                      className="bg-blue-600 hover:bg-blue-500 gap-1.5 flex-1"
                      disabled={updateApp.isPending}
                      onClick={() => move(selected.id, STAGES[currentIdx + 1].id)}
                    >
                      <ArrowRight className="w-4 h-4" />
                      {updateApp.isPending ? "Đang lưu..." : `Chuyển sang "${STAGES[currentIdx + 1].label}"`}
                    </Button>
                  )}
                  {selected.stage !== "rejected" && selected.stage !== "hired" && (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-red-600 border-red-200 hover:bg-red-50"
                      disabled={updateApp.isPending}
                      onClick={() => { move(selected.id, "rejected"); setSelected(null); }}
                    >
                      Từ chối
                    </Button>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <h3 className="font-bold text-slate-800 mb-3">Thao tác nhanh</h3>
                <div className="grid grid-cols-3 gap-2">
                  {([["Gửi email", "bg-emerald-50 border-emerald-200 text-emerald-700", Mail], ["Gọi điện", "bg-amber-50 border-amber-200 text-amber-700", Phone], ["Xem CV", "bg-blue-50 border-blue-200 text-blue-700", FileText]] as const).map(([label, cls, Icon]: any) => (
                    <button
                      key={label}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border text-xs font-medium transition-all hover:shadow-sm ${cls}`}
                      onClick={() => toast({ title: label })}
                    >
                      <Icon className="w-3.5 h-3.5" />{label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <h3 className="font-bold text-slate-800 mb-3">Ghi chú Recruiter</h3>
                <textarea
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm h-20 resize-none outline-none focus:ring-2 focus:ring-blue-300"
                  defaultValue={selected.note}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Thêm ghi chú về ứng viên..."
                />
                <Button
                  size="sm"
                  className="mt-2 bg-blue-600 hover:bg-blue-500"
                  disabled={updateApp.isPending}
                  onClick={() =>
                    updateApp.mutate(
                      { id: selected.id, data: { status: selected.stage, note: noteText || selected.note } },
                      { onSuccess: () => toast({ title: "✅ Đã lưu ghi chú" }) }
                    )
                  }
                >
                  {updateApp.isPending ? "Đang lưu..." : "Lưu ghi chú"}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </EmployerAdminLayout>
    );
  }

  return (
    <EmployerAdminLayout>
      <div className="max-w-full">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">ATS Pipeline</h1>
            <p className="text-slate-500 text-sm mt-0.5">{entries.length} ứng viên đang theo dõi</p>
          </div>
          <div className="flex gap-2">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input className="pl-9 h-9 w-56" placeholder="Tìm ứng viên..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <select
              className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm bg-white h-9"
              value={jobFilter}
              onChange={(e) => setJobFilter(e.target.value)}
            >
              {jobTitles.map((j) => <option key={j}>{j}</option>)}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-5 gap-3 overflow-x-auto pb-4">
          {STAGES.map((stage) => {
            const stageCards = filtered.filter((c) => c.stage === stage.id);
            return (
              <div key={stage.id} className="min-w-52">
                <div className={`flex items-center justify-between px-3 py-2 rounded-xl mb-2 border ${stage.bg} ${stage.border}`}>
                  <span className={`text-xs font-bold uppercase tracking-wider ${stage.color}`}>{stage.label}</span>
                  <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${stage.bg} ${stage.color}`}>{stageCards.length}</span>
                </div>
                <div className="space-y-2.5">
                  {stageCards.map((c) => (
                    <div
                      key={c.id}
                      className="bg-white rounded-xl border border-slate-100 shadow-sm p-3 cursor-pointer hover:shadow-md transition-all hover:border-blue-200 group"
                      onClick={() => { setSelected(c); setNoteText(c.note); }}
                    >
                      <div className="flex items-start gap-2 mb-2">
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-blue-400 to-indigo-500 flex items-center justify-center text-white font-bold text-xs shrink-0">
                          {c.name[0]}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 leading-tight truncate">{c.name}</p>
                          <p className="text-xs text-slate-400 truncate">{c.applied}</p>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 truncate">{c.pos}</p>
                      <button
                        className="w-full mt-2 text-xs text-blue-600 border border-blue-200 rounded-lg py-1 opacity-0 group-hover:opacity-100 transition-opacity hover:bg-blue-50"
                        onClick={(e) => {
                          e.stopPropagation();
                          const nextStageIdx = STAGES.findIndex((s) => s.id === c.stage) + 1;
                          if (nextStageIdx < STAGES.length) move(c.id, STAGES[nextStageIdx].id);
                        }}
                      >
                        Chuyển tiếp →
                      </button>
                    </div>
                  ))}
                  {stageCards.length === 0 && (
                    <div className="text-center py-6 text-slate-300 text-xs border-2 border-dashed border-slate-100 rounded-xl">
                      Không có ứng viên
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {entries.length === 0 && !isLoading && (
          <div className="text-center py-16 text-slate-400">
            <Star className="w-10 h-10 mx-auto mb-3 opacity-20" />
            <p className="text-sm">Chưa có ứng viên nào. Đăng tin tuyển dụng để bắt đầu nhận hồ sơ.</p>
          </div>
        )}
      </div>
    </EmployerAdminLayout>
  );
}
