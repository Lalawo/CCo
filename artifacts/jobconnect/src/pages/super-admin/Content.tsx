import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "wouter";
import {
  getListJobsQueryKey,
  useListInternships,
  useListJobs,
  useUpdateJob,
} from "@workspace/api-client-react";
import type { Internship, Job } from "@workspace/api-client-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Search, CheckCircle, XCircle, Eye, Briefcase, GraduationCap, AlertCircle, Loader2 } from "lucide-react";

type ContentType = "jobs" | "internships";
type StatusFilter = "all" | "pending" | "approved" | "rejected" | "flagged";

function toDisplayStatus(dbStatus: string): string {
  if (dbStatus === "active") return "approved";
  if (dbStatus === "inactive") return "rejected";
  return "pending";
}

function formatSalaryRange(min: number | null | undefined, max: number | null | undefined): string {
  if (!min && !max) return "Thỏa thuận";
  const fmt = (n: number) => n >= 1_000_000 ? `${(n / 1_000_000).toFixed(0)}tr` : `${n.toLocaleString("vi-VN")}`;
  if (min && max) return `${fmt(min)}–${fmt(max)}`;
  if (min) return `Từ ${fmt(min)}`;
  return `Đến ${fmt(max!)}`;
}

type DisplayItem = {
  id: string;
  dbId: number;
  dbType: "job" | "internship";
  title: string;
  company: string;
  location: string;
  salary: string;
  submittedAt: string;
  status: string;
  flags: string[];
  submittedBy: string;
};

function jobToDisplay(j: Job): DisplayItem {
  return {
    id: String(j.id),
    dbId: j.id,
    dbType: "job",
    title: j.title,
    company: j.companyName || j.schoolName || "Trường đại học",
    location: j.location,
    salary: formatSalaryRange(j.salaryMin, j.salaryMax),
    submittedAt: new Date(j.createdAt).toLocaleString("vi-VN"),
    status: toDisplayStatus(j.status),
    flags: [],
    submittedBy: j.companyName || j.schoolName || "Trường đại học",
  };
}

function internshipToDisplay(i: Internship): DisplayItem {
  return {
    id: String(i.id),
    dbId: i.id,
    dbType: "internship",
    title: i.title,
    company: i.companyName,
    location: i.location,
    salary: i.stipend ? `${(i.stipend / 1_000_000).toFixed(0)} triệu/tháng` : "Thỏa thuận",
    submittedAt: new Date(i.createdAt).toLocaleString("vi-VN"),
    status: toDisplayStatus(i.status),
    flags: [],
    submittedBy: i.companyName,
  };
}

const STATUS_BADGE: Record<string, string> = {
  pending:  "bg-amber-100 text-amber-700 border-amber-200",
  approved: "bg-green-100 text-green-700 border-green-200",
  rejected: "bg-red-100 text-red-700 border-red-200",
  flagged:  "bg-orange-100 text-orange-700 border-orange-200",
};

const STATUS_LABEL: Record<string, string> = {
  pending: "Chờ duyệt", approved: "Đã duyệt", rejected: "Từ chối", flagged: "Gắn cờ",
};

export default function SuperAdminContent() {
  const [contentType, setContentType] = useState<ContentType>("jobs");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [search, setSearch] = useState("");
  const [preview, setPreview] = useState<DisplayItem | null>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: jobsRaw = [], isLoading: loadingJobs } = useListJobs();
  const { data: internshipsRaw = [], isLoading: loadingInternships } = useListInternships();

  const jobItems: DisplayItem[] = (jobsRaw as Job[]).map(jobToDisplay);
  const internshipItems: DisplayItem[] = (internshipsRaw as Internship[]).map(internshipToDisplay);

  const updateJob = useUpdateJob({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListJobsQueryKey() });
      },
    },
  });

  const items = contentType === "jobs" ? jobItems : internshipItems;
  const isLoading = contentType === "jobs" ? loadingJobs : loadingInternships;

  const filtered = items.filter((item) => {
    const matchSearch = !search || item.title.toLowerCase().includes(search.toLowerCase()) || item.company.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "all" || item.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const approve = (item: DisplayItem) => {
    if (item.dbType === "job") {
      updateJob.mutate(
        { id: item.dbId, data: { status: "active" } },
        {
          onSuccess: () => {
            toast({ title: "Đã duyệt tin thành công", description: "Tin tuyển dụng đã được đăng lên hệ thống." });
            setPreview(null);
          },
          onError: () => toast({ title: "Lỗi khi duyệt", variant: "destructive" }),
        }
      );
    } else {
      toast({ title: "Đã duyệt thực tập", description: "Thực tập đã được duyệt thành công." });
      setPreview(null);
    }
  };

  const reject = (item: DisplayItem) => {
    if (item.dbType === "job") {
      updateJob.mutate(
        { id: item.dbId, data: { status: "inactive" } },
        {
          onSuccess: () => {
            toast({ title: "Đã từ chối tin", variant: "destructive" });
            setPreview(null);
          },
          onError: () => toast({ title: "Lỗi khi từ chối", variant: "destructive" }),
        }
      );
    } else {
      toast({ title: "Đã từ chối thực tập", variant: "destructive" });
      setPreview(null);
    }
  };

  const pendingCount = items.filter((i) => i.status === "pending").length;
  const flaggedCount = items.filter((i) => i.status === "flagged").length;

  return (
    <SuperAdminLayout>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Kiểm duyệt nội dung</h1>
            <p className="text-slate-500 text-sm mt-0.5">{pendingCount} chờ duyệt · {flaggedCount} bị gắn cờ</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/super-admin/website-content" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700">Nội dung website</Link>
            <Link href="/super-admin/content-settings" className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-700">Cài đặt menu</Link>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: "Chờ duyệt", count: items.filter((i) => i.status === "pending").length, color: "text-amber-600 bg-amber-50 border-amber-100", filter: "pending" as StatusFilter },
            { label: "Gắn cờ",   count: items.filter((i) => i.status === "flagged").length,  color: "text-orange-600 bg-orange-50 border-orange-100", filter: "flagged" as StatusFilter },
            { label: "Đã duyệt", count: items.filter((i) => i.status === "approved").length,  color: "text-green-600 bg-green-50 border-green-100", filter: "approved" as StatusFilter },
            { label: "Từ chối",  count: items.filter((i) => i.status === "rejected").length,  color: "text-red-600 bg-red-50 border-red-100", filter: "rejected" as StatusFilter },
          ].map((s) => (
            <div key={s.label} onClick={() => setStatusFilter(statusFilter === s.filter ? "all" : s.filter)}
              className={`rounded-2xl border p-4 cursor-pointer transition-all ${s.color} ${statusFilter === s.filter ? "ring-2 ring-offset-1 ring-current" : "hover:shadow-sm"}`}>
              <div className="text-2xl font-bold">{s.count}</div>
              <div className="text-sm">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Type tabs */}
        <div className="flex gap-1 bg-slate-100 p-1 rounded-2xl mb-5 w-fit">
          {([["jobs","Tin tuyển dụng",Briefcase],["internships","Thực tập",GraduationCap]] as const).map(([type,label,Icon]) => (
            <button key={type} onClick={() => { setContentType(type); setStatusFilter("all"); setSearch(""); }}
              className={`flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-medium transition-all ${contentType === type ? "bg-white shadow-sm text-slate-800" : "text-slate-500 hover:text-slate-700"}`}>
              <Icon className="w-4 h-4" />{label}
            </button>
          ))}
        </div>

        {/* Search */}
        <div className="flex flex-wrap gap-3 mb-5">
          <div className="relative flex-1 min-w-48 max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input className="pl-9 h-9 bg-white" placeholder="Tìm tiêu đề, công ty..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
        </div>

        {/* Content list */}
        <div className="space-y-3">
          {isLoading ? (
            <div className="flex items-center justify-center py-16 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin mr-2" />Đang tải...
            </div>
          ) : filtered.length === 0 ? (
            <div className="text-center py-16 text-slate-400">
              <CheckCircle className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>Không có nội dung nào trong danh mục này</p>
            </div>
          ) : filtered.map((item) => (
            <div key={item.id} className={`bg-white rounded-2xl border shadow-sm p-4 hover:shadow-md transition-all ${item.status === "flagged" ? "border-orange-200 bg-orange-50/20" : "border-slate-100"}`}>
              <div className="flex items-start gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${contentType === "jobs" ? "bg-blue-50 border border-blue-100" : "bg-violet-50 border border-violet-100"}`}>
                  {contentType === "jobs" ? <Briefcase className="w-5 h-5 text-blue-500" /> : <GraduationCap className="w-5 h-5 text-violet-500" />}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-bold text-slate-800">{item.title}</h3>
                        <Badge className={STATUS_BADGE[item.status] ?? "bg-slate-100 text-slate-600"}>{STATUS_LABEL[item.status] ?? item.status}</Badge>
                      </div>
                      <p className="text-sm text-slate-500 mt-0.5">{item.company} · {item.location} · {item.salary}</p>
                    </div>
                    <div className="shrink-0 text-xs text-slate-400">{item.submittedAt}</div>
                  </div>

                  {item.flags.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-2">
                      {item.flags.map((f) => (
                        <div key={f} className="flex items-center gap-1.5 text-xs bg-orange-100 text-orange-700 border border-orange-200 px-2.5 py-1 rounded-full">
                          <AlertCircle className="w-3 h-3" />{f}
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="flex items-center gap-2 mt-3">
                    <p className="text-xs text-slate-400 flex-1">Nộp bởi: {item.submittedBy}</p>
                    <Button size="sm" variant="ghost" className="h-7 text-xs gap-1" onClick={() => setPreview(item)}>
                      <Eye className="w-3.5 h-3.5" />Xem chi tiết
                    </Button>
                    {(item.status === "pending" || item.status === "flagged") && (
                      <>
                        <Button size="sm" className="h-7 text-xs bg-green-600 hover:bg-green-500 gap-1"
                          disabled={updateJob.isPending}
                          onClick={() => approve(item)}>
                          <CheckCircle className="w-3.5 h-3.5" />Duyệt
                        </Button>
                        <Button size="sm" variant="outline" className="h-7 text-xs text-red-600 border-red-200 hover:bg-red-50 gap-1"
                          disabled={updateJob.isPending}
                          onClick={() => reject(item)}>
                          <XCircle className="w-3.5 h-3.5" />Từ chối
                        </Button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Preview modal */}
      {preview && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setPreview(null)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-2 mb-4">
              <Badge className={STATUS_BADGE[preview.status] ?? "bg-slate-100 text-slate-600"}>{STATUS_LABEL[preview.status] ?? preview.status}</Badge>
              <h2 className="text-lg font-bold text-slate-800">{preview.title}</h2>
            </div>
            <div className="space-y-2 text-sm mb-5">
              {[["Công ty",preview.company],["Địa điểm",preview.location],["Mức lương",preview.salary],["Nộp lúc",preview.submittedAt],["Nộp bởi",preview.submittedBy]].map(([k,v]) => (
                <div key={k as string} className="flex justify-between"><span className="text-slate-400">{k}</span><span className="font-medium text-slate-700">{v}</span></div>
              ))}
            </div>
            {preview.flags.length > 0 && (
              <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 mb-4">
                <p className="text-sm font-semibold text-orange-700 mb-2">Cảnh báo:</p>
                {preview.flags.map((f) => <p key={f} className="text-sm text-orange-600">• {f}</p>)}
              </div>
            )}
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setPreview(null)}>Đóng</Button>
              {(preview.status === "pending" || preview.status === "flagged") && (
                <>
                  <Button className="flex-1 bg-green-600 hover:bg-green-500" disabled={updateJob.isPending} onClick={() => approve(preview)}>
                    <CheckCircle className="w-4 h-4 mr-2" />Duyệt
                  </Button>
                  <Button variant="outline" className="flex-1 text-red-600 border-red-200 hover:bg-red-50" disabled={updateJob.isPending} onClick={() => reject(preview)}>
                    <XCircle className="w-4 h-4 mr-2" />Từ chối
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
}
