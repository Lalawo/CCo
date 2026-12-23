import { useMemo, useState } from "react";
import { Link } from "wouter";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { CalendarDays, CheckCircle, Clock, Download, Edit, Plus, Save, Trash2, X, Newspaper } from "lucide-react";

type MethodStatus = "completed" | "ongoing" | "upcoming";
type SeasonStatus = "draft" | "active" | "completed";
type AdmissionMethod = { method: string; quota: number; enrolled: number; status: MethodStatus };
type Milestone = { date: string; event: string; done: boolean };
type AdmissionSeason = {
  id: number;
  schoolId: number;
  name: string;
  status: SeasonStatus;
  quota: number;
  applied: number;
  passed1: number;
  passed2: number;
  enrolled: number;
  startDate: string;
  endDate: string;
  methods: AdmissionMethod[];
  timeline: Milestone[];
  updatedAt?: string;
};
type SeasonForm = Omit<AdmissionSeason, "id" | "updatedAt">;

const EMPTY_FORM: SeasonForm = {
  schoolId: 0,
  name: `Tuyển sinh ${new Date().getFullYear() + 1}`,
  status: "draft",
  quota: 0,
  applied: 0,
  passed1: 0,
  passed2: 0,
  enrolled: 0,
  startDate: `${new Date().getFullYear() + 1}-03-01`,
  endDate: `${new Date().getFullYear() + 1}-07-31`,
  methods: [],
  timeline: [],
};

const STATUS_BADGE: Record<string, string> = {
  completed: "bg-green-100 text-green-700 border-green-200",
  active: "bg-blue-100 text-blue-700 border-blue-200",
  draft: "bg-slate-100 text-slate-600 border-slate-200",
  ongoing: "bg-amber-100 text-amber-700 border-amber-200",
  upcoming: "bg-slate-100 text-slate-600 border-slate-200",
};
const STATUS_LABEL: Record<string, string> = {
  completed: "Hoàn thành",
  active: "Đang diễn ra",
  draft: "Bản nháp",
  ongoing: "Đang xử lý",
  upcoming: "Sắp mở",
};

function formatDate(value: string) {
  if (!value) return "—";
  const [year, month, day] = value.slice(0, 10).split("-");
  return `${day}/${month}/${year}`;
}

function csvCell(value: unknown) {
  const text = String(value ?? "");
  return `"${text.replaceAll('"', '""')}"`;
}

export default function LegacyAdmissionSeasons() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { schoolId } = useSchoolAdminSchool();
  const [editingId, setEditingId] = useState<number | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [form, setForm] = useState<SeasonForm>(EMPTY_FORM);

  const seasonsQuery = useQuery<AdmissionSeason[]>({
    queryKey: ["school-admissions", schoolId],
    enabled: schoolId > 0,
    queryFn: async () => {
      const response = await fetch(`/api/school/admissions?schoolId=${schoolId}`);
      if (!response.ok) throw new Error("Không thể tải dữ liệu tuyển sinh");
      return response.json();
    },
  });
  const seasons = seasonsQuery.data ?? [];
  const activeSeason = useMemo(
    () => seasons.find(season => season.status === "active") ?? seasons[0],
    [seasons],
  );

  const saveSeason = useMutation({
    mutationFn: async () => {
      const response = await fetch(editingId ? `/api/school/admissions/${editingId}` : "/api/school/admissions", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.error || "Không thể lưu mùa tuyển sinh");
      }
      return response.json();
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["school-admissions", schoolId] });
      setShowEditor(false);
      toast({ title: editingId ? "Đã cập nhật mùa tuyển sinh" : "Đã tạo mùa tuyển sinh", description: "Dữ liệu đã được lưu vào hệ thống." });
    },
    onError: error => toast({ title: "Không thể lưu", description: error.message, variant: "destructive" }),
  });

  const openEdit = (season: AdmissionSeason) => {
    setEditingId(season.id);
    setForm({
      schoolId: season.schoolId,
      name: season.name,
      status: season.status,
      quota: season.quota,
      applied: season.applied,
      passed1: season.passed1,
      passed2: season.passed2,
      enrolled: season.enrolled,
      startDate: season.startDate.slice(0, 10),
      endDate: season.endDate.slice(0, 10),
      methods: season.methods.map(method => ({ ...method })),
      timeline: season.timeline.map(item => ({ ...item, date: item.date.slice(0, 10) })),
    });
    setShowEditor(true);
  };

  const openCreate = () => {
    setEditingId(null);
    setForm({ ...EMPTY_FORM, schoolId, methods: [], timeline: [] });
    setShowEditor(true);
  };

  const submit = () => {
    if (!form.name.trim()) { toast({ title: "Vui lòng nhập tên mùa tuyển sinh", variant: "destructive" }); return; }
    if (form.endDate < form.startDate) { toast({ title: "Ngày kết thúc phải sau ngày bắt đầu", variant: "destructive" }); return; }
    if (form.methods.some(method => !method.method.trim())) { toast({ title: "Tên phương thức không được để trống", variant: "destructive" }); return; }
    if (form.timeline.some(item => !item.event.trim() || !item.date)) { toast({ title: "Lịch trình cần đủ ngày và nội dung", variant: "destructive" }); return; }
    saveSeason.mutate();
  };

  const exportReport = () => {
    const headers = ["Mùa tuyển sinh", "Trạng thái", "Bắt đầu", "Kết thúc", "Chỉ tiêu", "Hồ sơ", "Qua vòng 1", "Trúng tuyển", "Nhập học"];
    const rows = seasons.map(season => [
      season.name, STATUS_LABEL[season.status], season.startDate, season.endDate, season.quota,
      season.applied, season.passed1, season.passed2, season.enrolled,
    ]);
    const csv = "\uFEFF" + [headers, ...rows].map(row => row.map(csvCell).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `bao-cao-tuyen-sinh-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast({ title: "Đã xuất báo cáo", description: `${seasons.length} mùa tuyển sinh đã được tải xuống.` });
  };

  if (seasonsQuery.isLoading) {
    return <SchoolAdminLayout><div className="max-w-6xl mx-auto py-20 text-center text-slate-500">Đang tải dữ liệu tuyển sinh...</div></SchoolAdminLayout>;
  }
  if (seasonsQuery.isError) {
    return <SchoolAdminLayout><div className="max-w-6xl mx-auto py-20 text-center"><p className="text-red-600 mb-3">Không thể tải dữ liệu tuyển sinh.</p><Button onClick={() => seasonsQuery.refetch()}>Thử lại</Button></div></SchoolAdminLayout>;
  }

  return (
    <SchoolAdminLayout>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-start justify-between mb-6 gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Quản lý Tuyển sinh</h1>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý chỉ tiêu, hồ sơ, phương thức và lịch tuyển sinh</p>
          </div>
          <div className="flex gap-2">
            <Link href="/school-admin/education/catalog" data-testid="link-manage-admission-cycles" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#efb8c5] bg-[#fdf3f5] px-3 text-sm font-medium text-[#a3193c] hover:bg-[#fbe3e9]"><CalendarDays className="h-4 w-4" />Chương trình & đợt</Link>
            <Link href="/school-admin/admission-news" data-testid="link-manage-admission-news" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-700 hover:bg-slate-50"><Newspaper className="h-4 w-4" />Tin tuyển sinh</Link>
            <Button variant="outline" size="sm" className="gap-1.5" disabled={!seasons.length} onClick={exportReport}><Download className="w-4 h-4" />Xuất báo cáo</Button>
            <Button size="sm" className="bg-[#bd1e46] hover:bg-[#a3193c] gap-1.5" onClick={openCreate}><Plus className="w-4 h-4" />Thêm mùa tuyển sinh</Button>
          </div>
        </div>
      <p role="note" className="mb-5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">Đây là dữ liệu mùa cũ, chỉ hiện ra ngoài khi trường chưa công bố đợt nào. Từ nay hãy khai ở <Link href="/school-admin/admissions" className="font-semibold underline">Các đợt tuyển sinh</Link>.</p>

        {!activeSeason ? (
          <div className="bg-white border border-dashed rounded-3xl p-14 text-center">
            <CalendarDays className="w-12 h-12 mx-auto text-[#efb8c5] mb-3" />
            <h2 className="font-bold text-slate-800">Chưa có mùa tuyển sinh</h2>
            <p className="text-sm text-slate-500 mt-1 mb-4">Tạo mùa đầu tiên để bắt đầu theo dõi tuyển sinh.</p>
            <Button onClick={openCreate}>Tạo mùa tuyển sinh</Button>
          </div>
        ) : (
          <>
            <div className="bg-gradient-to-r from-[#bd1e46] to-[#a3193c] text-white rounded-3xl p-6 mb-6 shadow-lg">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 mb-2"><span className="text-white/70 text-sm">Mùa đang theo dõi</span><Badge className="bg-white/20 text-white border-0">{STATUS_LABEL[activeSeason.status]}</Badge></div>
                  <h2 className="text-2xl font-bold mb-1">{activeSeason.name}</h2>
                  <p className="text-[#efb8c5] text-sm">{formatDate(activeSeason.startDate)} – {formatDate(activeSeason.endDate)}</p>
                </div>
                <Button size="sm" className="bg-white/20 hover:bg-white/30 text-white" onClick={() => openEdit(activeSeason)}><Edit className="w-4 h-4 mr-1.5" />Chỉnh sửa</Button>
              </div>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mt-5 pt-5 border-t border-white/20">
                {[["Chỉ tiêu", activeSeason.quota], ["Hồ sơ nộp", activeSeason.applied], ["Qua vòng 1", activeSeason.passed1], ["Trúng tuyển", activeSeason.passed2], ["Đã nhập học", activeSeason.enrolled]].map(([label, value]) => (
                  <div key={label}><div className="text-2xl font-bold">{Number(value).toLocaleString("vi-VN")}</div><div className="text-[#efb8c5] text-xs mt-0.5">{label}</div></div>
                ))}
              </div>
              <div className="mt-4">
                <div className="flex justify-between text-sm text-[#efb8c5] mb-1"><span>Tiến độ nhập học theo chỉ tiêu</span><span>{activeSeason.quota ? Math.round(activeSeason.enrolled / activeSeason.quota * 100) : 0}%</span></div>
                <div className="h-2 bg-white/20 rounded-full"><div className="h-full bg-white rounded-full" style={{ width: `${activeSeason.quota ? Math.min(100, activeSeason.enrolled / activeSeason.quota * 100) : 0}%` }} /></div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-center justify-between mb-4"><h3 className="font-bold text-slate-800">Phương thức tuyển sinh</h3><Button variant="ghost" size="sm" className="text-[#bd1e46] text-xs" onClick={() => openEdit(activeSeason)}>Chỉnh sửa →</Button></div>
                <div className="space-y-3">
                  {activeSeason.methods.length ? activeSeason.methods.map(method => (
                    <div key={method.method} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                      <div className="flex-1"><p className="text-sm font-medium text-slate-700">{method.method}</p><p className="text-xs text-slate-400">Chỉ tiêu: {method.quota.toLocaleString("vi-VN")} · Đã nhập: {method.enrolled.toLocaleString("vi-VN")}</p></div>
                      <Badge className={STATUS_BADGE[method.status]}>{STATUS_LABEL[method.status]}</Badge>
                    </div>
                  )) : <p className="text-sm text-slate-400 py-6 text-center">Chưa có phương thức tuyển sinh</p>}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-center justify-between mb-4"><h3 className="font-bold text-slate-800">Lịch trình tuyển sinh</h3><Button variant="ghost" size="sm" className="text-[#bd1e46] text-xs" onClick={() => openEdit(activeSeason)}>Chỉnh sửa →</Button></div>
                <div className="space-y-3">
                  {activeSeason.timeline.length ? activeSeason.timeline.map((item, index) => (
                    <div key={`${item.date}-${index}`} className="flex items-start gap-3">
                      <div className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${item.done ? "bg-green-500" : "bg-slate-200"}`}>{item.done ? <CheckCircle className="w-3.5 h-3.5 text-white" /> : <Clock className="w-3.5 h-3.5 text-slate-400" />}</div>
                      <div><p className="text-sm font-medium text-slate-700">{item.event}</p><p className="text-xs text-slate-400">{formatDate(item.date)}</p></div>
                    </div>
                  )) : <p className="text-sm text-slate-400 py-6 text-center">Chưa có lịch trình tuyển sinh</p>}
                </div>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-4">Lịch sử tuyển sinh</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="bg-slate-50/60 border-b"><th className="text-left px-4 py-3">Mùa</th><th className="text-left px-4 py-3">Chỉ tiêu</th><th className="text-left px-4 py-3">Hồ sơ</th><th className="text-left px-4 py-3">Trúng tuyển</th><th className="text-left px-4 py-3">Nhập học</th><th className="text-left px-4 py-3">Trạng thái</th><th className="text-right px-4 py-3">Thao tác</th></tr></thead>
                  <tbody className="divide-y">
                    {seasons.map(season => <tr key={season.id} className="hover:bg-slate-50"><td className="px-4 py-3 font-medium">{season.name}</td><td className="px-4 py-3">{season.quota.toLocaleString("vi-VN")}</td><td className="px-4 py-3">{season.applied.toLocaleString("vi-VN")}</td><td className="px-4 py-3">{season.passed2.toLocaleString("vi-VN")}</td><td className="px-4 py-3 font-semibold">{season.enrolled.toLocaleString("vi-VN")}</td><td className="px-4 py-3"><Badge className={STATUS_BADGE[season.status]}>{STATUS_LABEL[season.status]}</Badge></td><td className="px-4 py-3 text-right"><Button variant="ghost" size="sm" onClick={() => openEdit(season)}><Edit className="w-4 h-4 mr-1" />Sửa</Button></td></tr>)}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )}
      </div>

      {showEditor && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={() => !saveSeason.isPending && setShowEditor(false)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-4xl max-h-[92vh] overflow-y-auto" onClick={event => event.stopPropagation()}>
            <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b flex items-center justify-between">
              <div><h2 className="text-xl font-bold text-slate-800">{editingId ? "Chỉnh sửa mùa tuyển sinh" : "Thêm mùa tuyển sinh"}</h2><p className="text-sm text-slate-500">Thông tin được lưu trực tiếp vào hệ thống</p></div>
              <button onClick={() => setShowEditor(false)} className="p-2 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5" /></button>
            </div>
            <div className="p-6 space-y-7">
              <section>
                <h3 className="font-bold text-slate-800 mb-3">Thông tin chung và kết quả</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <label className="md:col-span-2 text-sm font-medium text-slate-600">Tên mùa<Input className="mt-1" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
                  <label className="text-sm font-medium text-slate-600">Trạng thái<select className="mt-1 h-10 w-full rounded-md border px-3 bg-white" value={form.status} onChange={e => setForm({ ...form, status: e.target.value as SeasonStatus })}><option value="draft">Bản nháp</option><option value="active">Đang diễn ra</option><option value="completed">Hoàn thành</option></select></label>
                  <label className="text-sm font-medium text-slate-600">Ngày bắt đầu<Input className="mt-1" type="date" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} /></label>
                  <label className="text-sm font-medium text-slate-600">Ngày kết thúc<Input className="mt-1" type="date" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} /></label>
                  {(["quota", "applied", "passed1", "passed2", "enrolled"] as const).map((key, index) => <label key={key} className="text-sm font-medium text-slate-600">{["Chỉ tiêu", "Hồ sơ nộp", "Qua vòng 1", "Trúng tuyển", "Đã nhập học"][index]}<Input className="mt-1" type="number" min={0} value={form[key]} onChange={e => setForm({ ...form, [key]: Math.max(0, Number(e.target.value)) })} /></label>)}
                </div>
              </section>

              <section>
                <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-slate-800">Phương thức tuyển sinh</h3><Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, methods: [...form.methods, { method: "", quota: 0, enrolled: 0, status: "upcoming" }] })}><Plus className="w-4 h-4 mr-1" />Thêm phương thức</Button></div>
                <div className="space-y-2">{form.methods.map((method, index) => <div key={index} className="grid grid-cols-1 md:grid-cols-[2fr_1fr_1fr_1.2fr_auto] gap-2 p-3 bg-slate-50 rounded-xl"><Input placeholder="Tên phương thức" value={method.method} onChange={e => setForm({ ...form, methods: form.methods.map((item, i) => i === index ? { ...item, method: e.target.value } : item) })} /><Input type="number" min={0} placeholder="Chỉ tiêu" value={method.quota} onChange={e => setForm({ ...form, methods: form.methods.map((item, i) => i === index ? { ...item, quota: Number(e.target.value) } : item) })} /><Input type="number" min={0} placeholder="Đã nhập" value={method.enrolled} onChange={e => setForm({ ...form, methods: form.methods.map((item, i) => i === index ? { ...item, enrolled: Number(e.target.value) } : item) })} /><select className="h-10 rounded-md border px-2 bg-white text-sm" value={method.status} onChange={e => setForm({ ...form, methods: form.methods.map((item, i) => i === index ? { ...item, status: e.target.value as MethodStatus } : item) })}><option value="upcoming">Sắp mở</option><option value="ongoing">Đang xử lý</option><option value="completed">Hoàn thành</option></select><button aria-label="Xóa phương thức" onClick={() => setForm({ ...form, methods: form.methods.filter((_, i) => i !== index) })} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button></div>)}</div>
              </section>

              <section>
                <div className="flex items-center justify-between mb-3"><h3 className="font-bold text-slate-800">Lịch trình tuyển sinh</h3><Button type="button" variant="outline" size="sm" onClick={() => setForm({ ...form, timeline: [...form.timeline, { date: form.startDate, event: "", done: false }] })}><Plus className="w-4 h-4 mr-1" />Thêm mốc</Button></div>
                <div className="space-y-2">{form.timeline.map((item, index) => <div key={index} className="grid grid-cols-1 md:grid-cols-[160px_1fr_auto_auto] gap-2 p-3 bg-slate-50 rounded-xl"><Input type="date" value={item.date} onChange={e => setForm({ ...form, timeline: form.timeline.map((row, i) => i === index ? { ...row, date: e.target.value } : row) })} /><Input placeholder="Nội dung mốc tuyển sinh" value={item.event} onChange={e => setForm({ ...form, timeline: form.timeline.map((row, i) => i === index ? { ...row, event: e.target.value } : row) })} /><label className="flex items-center gap-2 text-sm px-2"><input type="checkbox" checked={item.done} onChange={e => setForm({ ...form, timeline: form.timeline.map((row, i) => i === index ? { ...row, done: e.target.checked } : row) })} />Hoàn thành</label><button aria-label="Xóa mốc" onClick={() => setForm({ ...form, timeline: form.timeline.filter((_, i) => i !== index) })} className="p-2 text-red-500 hover:bg-red-50 rounded-lg"><Trash2 className="w-4 h-4" /></button></div>)}</div>
              </section>
            </div>
            <div className="sticky bottom-0 bg-white px-6 py-4 border-t flex justify-end gap-2"><Button variant="outline" onClick={() => setShowEditor(false)}>Hủy</Button><Button className="bg-[#bd1e46] hover:bg-[#a3193c]" disabled={saveSeason.isPending} onClick={submit}><Save className="w-4 h-4 mr-1.5" />{saveSeason.isPending ? "Đang lưu..." : "Lưu thay đổi"}</Button></div>
          </div>
        </div>
      )}
    </SchoolAdminLayout>
  );
}