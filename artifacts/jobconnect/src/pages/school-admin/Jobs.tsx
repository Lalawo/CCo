import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { Briefcase, Edit, Eye, Pause, Play, Plus, Trash2, X } from "lucide-react";

type SchoolJob = {
  id: number; title: string; location: string; province: string; industry: string;
  jobType: string; salaryMin: number | null; salaryMax: number | null;
  description: string; requirements: string; status: string;
  applicationCount: number; createdAt: string;
};
type JobForm = Omit<SchoolJob, "id" | "applicationCount" | "createdAt">;

const EMPTY: JobForm = {
  title: "", location: "", province: "Hà Nội", industry: "Giáo dục",
  jobType: "full-time", salaryMin: null, salaryMax: null,
  description: "", requirements: "", status: "draft",
};
const STATUS: Record<string, { label: string; className: string }> = {
  active: { label: "Đang tuyển", className: "bg-green-100 text-green-700 border-green-200" },
  draft: { label: "Bản nháp", className: "bg-slate-100 text-slate-600 border-slate-200" },
  inactive: { label: "Tạm dừng", className: "bg-amber-100 text-amber-700 border-amber-200" },
};

export default function SchoolAdminJobs() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { schoolId } = useSchoolAdminSchool();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState<JobForm>(EMPTY);
  const [search, setSearch] = useState("");

  const query = useQuery<SchoolJob[]>({
    queryKey: ["school-jobs", schoolId],
    enabled: schoolId > 0,
    queryFn: async () => {
      const response = await fetch(`/api/school/jobs?schoolId=${schoolId}`);
      if (!response.ok) throw new Error("Không thể tải tin tuyển dụng");
      return response.json();
    },
  });
  const jobs = query.data ?? [];
  const filtered = jobs.filter(job => !search || job.title.toLowerCase().includes(search.toLowerCase()) || job.industry.toLowerCase().includes(search.toLowerCase()));

  const save = useMutation({
    mutationFn: async () => {
      const response = await fetch(editingId ? `/api/school/jobs/${editingId}` : "/api/school/jobs", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, schoolId }),
      });
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || "Không thể lưu tin");
      return response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["school-jobs", schoolId] });
      await queryClient.invalidateQueries({ queryKey: ["/api/jobs"] });
      setShowForm(false);
      toast({ title: editingId ? "Đã cập nhật tin tuyển dụng" : "Đã tạo tin tuyển dụng", description: form.status === "active" ? "Tin đang hiển thị công khai." : "Tin đã được lưu trong danh sách quản lý." });
    },
    onError: error => toast({ title: "Không thể lưu", description: error.message, variant: "destructive" }),
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: number; status: string }) => {
      const response = await fetch(`/api/school/jobs/${id}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, schoolId }) });
      if (!response.ok) throw new Error("Không thể đổi trạng thái");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["school-jobs", schoolId] });
      toast({ title: "Đã cập nhật trạng thái" });
    },
  });

  const remove = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch(`/api/school/jobs/${id}?schoolId=${schoolId}`, { method: "DELETE" });
      if (!response.ok) throw new Error("Không thể xóa tin");
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["school-jobs", schoolId] });
      toast({ title: "Đã xóa tin tuyển dụng" });
    },
  });

  const openCreate = () => { setEditingId(null); setForm({ ...EMPTY }); setShowForm(true); };
  const openEdit = (job: SchoolJob) => {
    setEditingId(job.id);
    setForm({ title: job.title, location: job.location, province: job.province, industry: job.industry, jobType: job.jobType, salaryMin: job.salaryMin, salaryMax: job.salaryMax, description: job.description, requirements: job.requirements, status: job.status });
    setShowForm(true);
  };
  const submit = () => {
    if (!form.title.trim() || !form.location.trim() || !form.description.trim() || !form.requirements.trim()) {
      toast({ title: "Vui lòng nhập đủ các trường bắt buộc", variant: "destructive" }); return;
    }
    if (form.salaryMin != null && form.salaryMax != null && form.salaryMax < form.salaryMin) {
      toast({ title: "Mức lương tối đa phải lớn hơn mức tối thiểu", variant: "destructive" }); return;
    }
    save.mutate();
  };

  return (
    <SchoolAdminLayout>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-start justify-between gap-3 mb-6">
          <div><h1 className="text-2xl font-bold text-slate-800">Tin tuyển dụng của trường</h1><p className="text-sm text-slate-500 mt-1">Đăng tuyển giảng viên, chuyên viên và nhân sự cho trường</p></div>
          <Button className="bg-violet-600 hover:bg-violet-500" onClick={openCreate}><Plus className="w-4 h-4 mr-1.5" />Đăng tin tuyển dụng</Button>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-5">
          {[["Tổng tin", jobs.length], ["Đang tuyển", jobs.filter(j => j.status === "active").length], ["Bản nháp", jobs.filter(j => j.status === "draft").length], ["Ứng viên", jobs.reduce((sum, job) => sum + job.applicationCount, 0)]].map(([label, value]) => <div key={label} className="bg-white border rounded-2xl p-4"><div className="text-2xl font-bold text-slate-800">{value}</div><div className="text-xs text-slate-500">{label}</div></div>)}
        </div>
        <div className="bg-white border rounded-2xl shadow-sm">
          <div className="p-4 border-b"><Input placeholder="Tìm theo chức danh hoặc ngành..." value={search} onChange={e => setSearch(e.target.value)} /></div>
          {query.isLoading ? <div className="py-16 text-center text-slate-400">Đang tải...</div> : filtered.length === 0 ? <div className="py-16 text-center text-slate-400"><Briefcase className="w-10 h-10 mx-auto mb-2 opacity-40" /><p>Chưa có tin tuyển dụng</p></div> : (
            <div className="divide-y">{filtered.map(job => {
              const cfg = STATUS[job.status] ?? STATUS.draft;
              return <div key={job.id} className="p-5 flex items-center gap-4 hover:bg-slate-50">
                <div className="w-11 h-11 bg-violet-100 rounded-xl flex items-center justify-center"><Briefcase className="w-5 h-5 text-violet-600" /></div>
                <div className="flex-1 min-w-0"><div className="flex items-center gap-2"><h3 className="font-bold text-slate-800 truncate">{job.title}</h3><Badge className={cfg.className}>{cfg.label}</Badge></div><p className="text-sm text-slate-500 mt-1">{job.location} · {job.jobType} · {job.industry}</p><p className="text-xs text-slate-400 mt-1">{job.applicationCount} ứng viên · Đăng {new Date(job.createdAt).toLocaleDateString("vi-VN")}</p></div>
                <div className="flex gap-1">
                  {job.status === "active" && <Button variant="ghost" size="sm" asChild><a href={`/viec-lam/${job.id}`} target="_blank" rel="noreferrer"><Eye className="w-4 h-4" /></a></Button>}
                  <Button variant="ghost" size="sm" onClick={() => openEdit(job)}><Edit className="w-4 h-4" /></Button>
                  <Button variant="ghost" size="sm" onClick={() => updateStatus.mutate({ id: job.id, status: job.status === "active" ? "inactive" : "active" })}>{job.status === "active" ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}</Button>
                  <Button variant="ghost" size="sm" className="text-red-500" onClick={() => { if (window.confirm(`Xóa vĩnh viễn tin “${job.title}”? Thao tác này không thể hoàn tác.`)) remove.mutate(job.id); }}><Trash2 className="w-4 h-4" /></Button>
                </div>
              </div>;
            })}</div>
          )}
        </div>
      </div>

      {showForm && <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => setShowForm(false)}>
        <div className="bg-white rounded-3xl w-full max-w-3xl max-h-[92vh] overflow-y-auto shadow-2xl" onClick={e => e.stopPropagation()}>
          <div className="px-6 py-4 border-b flex justify-between"><div><h2 className="text-xl font-bold">{editingId ? "Chỉnh sửa tin tuyển dụng" : "Đăng tin tuyển dụng"}</h2><p className="text-sm text-slate-500">Tin xuất bản sẽ hiển thị tại trang Việc làm</p></div><button onClick={() => setShowForm(false)}><X className="w-5 h-5" /></button></div>
          <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <label className="md:col-span-2 text-sm font-medium">Chức danh *<Input className="mt-1" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })} placeholder="Ví dụ: Giảng viên Công nghệ thông tin" /></label>
            <label className="text-sm font-medium">Địa điểm làm việc *<Input className="mt-1" value={form.location} onChange={e => setForm({ ...form, location: e.target.value })} /></label>
            <label className="text-sm font-medium">Tỉnh/Thành phố<Input className="mt-1" value={form.province} onChange={e => setForm({ ...form, province: e.target.value })} /></label>
            <label className="text-sm font-medium">Lĩnh vực<Input className="mt-1" value={form.industry} onChange={e => setForm({ ...form, industry: e.target.value })} /></label>
            <label className="text-sm font-medium">Hình thức<select className="mt-1 w-full h-10 border rounded-md px-3 bg-white" value={form.jobType} onChange={e => setForm({ ...form, jobType: e.target.value })}><option value="full-time">Toàn thời gian</option><option value="part-time">Bán thời gian</option><option value="contract">Hợp đồng</option></select></label>
            <label className="text-sm font-medium">Lương tối thiểu (triệu)<Input className="mt-1" type="number" min={0} value={form.salaryMin ?? ""} onChange={e => setForm({ ...form, salaryMin: e.target.value ? Number(e.target.value) : null })} /></label>
            <label className="text-sm font-medium">Lương tối đa (triệu)<Input className="mt-1" type="number" min={0} value={form.salaryMax ?? ""} onChange={e => setForm({ ...form, salaryMax: e.target.value ? Number(e.target.value) : null })} /></label>
            <label className="md:col-span-2 text-sm font-medium">Mô tả công việc *<textarea className="mt-1 w-full border rounded-xl p-3 min-h-28" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} /></label>
            <label className="md:col-span-2 text-sm font-medium">Yêu cầu ứng viên *<textarea className="mt-1 w-full border rounded-xl p-3 min-h-28" value={form.requirements} onChange={e => setForm({ ...form, requirements: e.target.value })} /></label>
            <label className="text-sm font-medium">Trạng thái<select className="mt-1 w-full h-10 border rounded-md px-3 bg-white" value={form.status} onChange={e => setForm({ ...form, status: e.target.value })}><option value="draft">Lưu bản nháp</option><option value="active">Xuất bản công khai</option><option value="inactive">Tạm dừng</option></select></label>
          </div>
          <div className="px-6 py-4 border-t flex justify-end gap-2"><Button variant="outline" onClick={() => setShowForm(false)}>Hủy</Button><Button className="bg-violet-600 hover:bg-violet-500" disabled={save.isPending} onClick={submit}>{save.isPending ? "Đang lưu..." : editingId ? "Lưu thay đổi" : "Đăng tin"}</Button></div>
        </div>
      </div>}
    </SchoolAdminLayout>
  );
}