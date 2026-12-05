import { useState } from "react";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import PublicLayout from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Calendar, CheckCircle, ChevronLeft, Globe, GraduationCap, MapPin, MessageSquare, Phone, Users } from "lucide-react";
import HutechAdmissionDetail from "./HutechAdmissionDetail";
import { HUTECH_SCHOOL_ID } from "@/data/hutech-admissions";

type Method = { method: string; quota: number; enrolled: number; status: string };
type Milestone = { date: string; event: string; done: boolean };
type Admission = {
  id: number; schoolId: number; schoolName: string; schoolCode: string | null;
  province: string; address: string | null; website: string | null; description: string;
  studentCount: number | null; contactName: string | null; contactPhone: string | null;
  seasonName: string; quota: number; applied: number; passed1: number; passed2: number;
  enrolled: number; startDate: string; endDate: string; methods: Method[]; timeline: Milestone[];
};

function formatDate(value: string) {
  return new Date(`${value}T00:00:00`).toLocaleDateString("vi-VN");
}

function DefaultAdmissionDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const schoolId = Number(id);
  const [form, setForm] = useState({ name: "", phone: "", email: "", interest: "", note: "" });
  const [submitted, setSubmitted] = useState(false);
  const { data, isLoading, isError } = useQuery<Admission>({
    queryKey: ["public-admission", schoolId],
    queryFn: async () => {
      const response = await fetch(`/api/admissions/${schoolId}`);
      if (!response.ok) throw new Error("Không tìm thấy thông tin tuyển sinh");
      return response.json();
    },
    enabled: Number.isInteger(schoolId) && schoolId > 0,
  });
  const submit = useMutation({
    mutationFn: async () => {
      const response = await fetch(`/api/admissions/${schoolId}/inquiries`, {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      if (!response.ok) throw new Error((await response.json().catch(() => ({}))).error || "Không thể gửi đăng ký");
      return response.json();
    },
    onSuccess: () => { setSubmitted(true); toast({ title: "Đăng ký tư vấn thành công", description: "Thông tin đã được lưu và chuyển đến trường." }); },
    onError: error => toast({ title: "Không thể gửi đăng ký", description: error.message, variant: "destructive" }),
  });

  if (isLoading) return <PublicLayout><div className="container mx-auto px-4 py-12"><div className="h-96 rounded-2xl bg-slate-100 animate-pulse" /></div></PublicLayout>;
  if (isError || !data) return <PublicLayout><div className="py-24 text-center"><p className="text-slate-500 mb-4">Không tìm thấy thông tin tuyển sinh.</p><Button onClick={() => navigate("/tuyen-sinh")}>Quay lại</Button></div></PublicLayout>;

  const sendInquiry = (event: React.FormEvent) => {
    event.preventDefault();
    if (!form.name.trim() || !form.phone.trim()) { toast({ title: "Vui lòng nhập họ tên và số điện thoại", variant: "destructive" }); return; }
    submit.mutate();
  };

  return <PublicLayout>
    <section className="bg-gradient-to-br from-violet-950 to-indigo-900 text-white py-10">
      <div className="container mx-auto px-4">
        <button onClick={() => navigate("/tuyen-sinh")} className="flex items-center gap-1 text-violet-200 mb-6"><ChevronLeft className="w-4 h-4" />Danh sách tuyển sinh</button>
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center"><GraduationCap className="w-8 h-8 text-violet-300" /></div>
          <div><div className="flex gap-2 mb-2"><Badge className="bg-amber-400/15 text-amber-200 border-amber-300/30">Thông tin mô phỏng</Badge><Badge className="bg-green-400/15 text-green-200 border-green-300/30">Đang tuyển sinh</Badge></div><h1 className="text-3xl font-bold">{data.schoolName}</h1><p className="text-violet-200 mt-2 flex items-center gap-1"><MapPin className="w-4 h-4" />{data.address || data.province}</p></div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-8">
          {[[data.quota, "Chỉ tiêu"], [data.applied, "Hồ sơ"], [data.passed2, "Trúng tuyển"], [data.enrolled, "Đã nhập học"]].map(([value, label]) => <div key={String(label)} className="bg-white/10 border border-white/15 rounded-xl p-4"><p className="text-2xl font-bold">{Number(value).toLocaleString("vi-VN")}</p><p className="text-xs text-violet-200">{label}</p></div>)}
        </div>
      </div>
    </section>
    <main className="container mx-auto px-4 py-8 grid lg:grid-cols-3 gap-7">
      <div className="lg:col-span-2 space-y-6">
        <section className="bg-white border rounded-2xl p-6"><h2 className="font-bold text-lg mb-3">Thông tin mùa tuyển sinh</h2><p className="text-slate-600 text-sm leading-relaxed">{data.description}</p><div className="grid sm:grid-cols-2 gap-3 mt-5"><div className="bg-slate-50 rounded-xl p-3 text-sm"><span className="text-slate-500">Mùa:</span> <strong>{data.seasonName}</strong></div><div className="bg-slate-50 rounded-xl p-3 text-sm"><span className="text-slate-500">Thời gian:</span> <strong>{formatDate(data.startDate)} – {formatDate(data.endDate)}</strong></div></div></section>
        <section className="bg-white border rounded-2xl p-6"><h2 className="font-bold text-lg mb-4 flex items-center gap-2"><BookOpen className="w-5 h-5 text-violet-600" />Phương thức tuyển sinh</h2><div className="space-y-3">{data.methods.map(row => <div key={row.method} className="border rounded-xl p-4 flex justify-between items-center"><div><h3 className="font-semibold">{row.method}</h3><p className="text-xs text-slate-500 mt-1">Đã ghi nhận: {row.enrolled.toLocaleString("vi-VN")}</p></div><div className="text-right"><p className="font-bold text-violet-700">{row.quota.toLocaleString("vi-VN")}</p><p className="text-xs text-slate-400">chỉ tiêu</p></div></div>)}</div></section>
        <section className="bg-white border rounded-2xl p-6"><h2 className="font-bold text-lg mb-4 flex items-center gap-2"><Calendar className="w-5 h-5 text-violet-600" />Lịch tuyển sinh</h2><div className="space-y-4">{data.timeline.map((row, index) => <div key={`${row.date}-${row.event}`} className="flex gap-3"><div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${row.done ? "bg-green-100 text-green-600" : "bg-violet-100 text-violet-600"}`}>{row.done ? <CheckCircle className="w-4 h-4" /> : index + 1}</div><div><p className="font-medium text-sm">{row.event}</p><p className="text-xs text-slate-500">{formatDate(row.date)}</p></div></div>)}</div></section>
      </div>
      <aside>
        <form onSubmit={sendInquiry} className="bg-white border border-violet-200 rounded-2xl p-6 sticky top-20 shadow-sm">
          <h2 className="font-bold flex items-center gap-2"><MessageSquare className="w-5 h-5 text-violet-600" />Đăng ký tư vấn</h2><p className="text-xs text-slate-500 mt-1 mb-5">Thông tin sẽ được lưu cho trường xử lý.</p>
          {submitted ? <div className="text-center py-8"><CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" /><p className="font-semibold">Đã nhận đăng ký</p><p className="text-sm text-slate-500 mt-1">Nhà trường sẽ liên hệ với bạn.</p></div> : <div className="space-y-4">
            <div><Label>Họ và tên *</Label><Input className="mt-1" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></div>
            <div><Label>Số điện thoại *</Label><Input className="mt-1" value={form.phone} onChange={e => setForm({ ...form, phone: e.target.value })} /></div>
            <div><Label>Email</Label><Input className="mt-1" type="email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} /></div>
            <div><Label>Phương thức quan tâm</Label><select className="mt-1 w-full h-10 border rounded-md px-3 bg-white" value={form.interest} onChange={e => setForm({ ...form, interest: e.target.value })}><option value="">Chọn phương thức</option>{data.methods.map(row => <option key={row.method}>{row.method}</option>)}</select></div>
            <div><Label>Ghi chú</Label><Textarea className="mt-1" value={form.note} onChange={e => setForm({ ...form, note: e.target.value })} /></div>
            <Button className="w-full bg-violet-600 hover:bg-violet-500" disabled={submit.isPending}>{submit.isPending ? "Đang gửi..." : "Gửi đăng ký tư vấn"}</Button>
          </div>}
          <div className="border-t mt-5 pt-4 space-y-2 text-xs text-slate-500">{data.contactPhone && <p className="flex gap-2"><Phone className="w-4 h-4" />{data.contactPhone}</p>}{data.website && <a href={data.website} target="_blank" rel="noreferrer" className="flex gap-2 text-violet-700"><Globe className="w-4 h-4" />Website trường</a>}<p className="flex gap-2"><Users className="w-4 h-4" />{(data.studentCount || 0).toLocaleString("vi-VN")} sinh viên</p></div>
        </form>
      </aside>
    </main>
  </PublicLayout>;
}

export default function AdmissionDetail() {
  const { id } = useParams<{ id: string }>();
  return Number(id) === HUTECH_SCHOOL_ID ? <HutechAdmissionDetail /> : <DefaultAdmissionDetail />;
}