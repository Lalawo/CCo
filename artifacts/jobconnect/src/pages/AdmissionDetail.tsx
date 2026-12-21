import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, useLocation } from "wouter";
import PublicLayout from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { BookOpen, Calendar, CheckCircle, ChevronLeft, Globe, GraduationCap, MapPin, Phone, Users } from "lucide-react";
import AdmissionInquiryForm from "@/recruitment/AdmissionInquiryForm";
import { useSchoolAdmissions, type PublicCycle, type PublicScore } from "@/recruitment/admissions";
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
  const schoolId = Number(id);
  const valid = Number.isInteger(schoolId) && schoolId > 0;
  // Legacy season (read-only, ADS-11) and the canonical cycles/scores (ADS-11/12) load side by side.
  const legacy = useQuery<Admission | null>({
    queryKey: ["public-admission", schoolId],
    queryFn: async () => {
      const response = await fetch(`/api/admissions/${schoolId}`);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error("Không tải được mùa tuyển sinh");
      return response.json();
    },
    enabled: valid,
  });
  const overview = useSchoolAdmissions(valid ? schoolId : null);

  if (legacy.isLoading || overview.isLoading) return <PublicLayout><div className="container mx-auto px-4 py-12"><div className="h-96 rounded-2xl bg-slate-100 animate-pulse" /></div></PublicLayout>;
  const school = overview.data?.school;
  const data = legacy.data ?? null;
  if (!school && !data) return <PublicLayout><div className="py-24 text-center"><p className="text-slate-500 mb-4">Không tìm thấy thông tin tuyển sinh.</p><Button onClick={() => navigate("/tuyen-sinh")}>Quay lại</Button></div></PublicLayout>;

  const cycles = overview.data?.cycles ?? [];
  const scores = overview.data?.scores ?? [];
  const methods = cycles.length ? [...new Map(cycles.flatMap((c) => c.methods).map((m) => [m.code, { code: m.code, name: m.name }])).values()] : [];
  const current = cycles[0];
  const quota = current ? current.totalQuota : data?.quota ?? 0;
  const contactPhone = school?.contactPhone ?? data?.contactPhone ?? null;
  const website = school?.website ?? data?.website ?? null;

  return <PublicLayout>
    <section className="bg-gradient-to-br from-violet-950 to-indigo-900 text-white py-10">
      <div className="container mx-auto px-4">
        <button onClick={() => navigate("/tuyen-sinh")} className="flex items-center gap-1 text-violet-200 mb-6"><ChevronLeft className="w-4 h-4" />Danh sách tuyển sinh</button>
        <div className="flex items-start gap-4">
          <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center overflow-hidden">{school?.logo ? <img src={school.logo} alt="" className="h-full w-full object-contain bg-white" /> : <GraduationCap className="w-8 h-8 text-violet-300" />}</div>
          <div><div className="flex gap-2 mb-2">{current ? <Badge className="bg-green-400/15 text-green-200 border-green-300/30">{current.cycleName}</Badge> : <Badge className="bg-amber-400/15 text-amber-200 border-amber-300/30">Trường tự khai, chưa xác minh</Badge>}</div><h1 className="text-3xl font-bold">{school?.name ?? data?.schoolName}</h1><p className="text-violet-200 mt-2 flex items-center gap-1"><MapPin className="w-4 h-4" />{data?.address || school?.province || data?.province}</p></div>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-8">
          {(current
            ? [[quota, "Chỉ tiêu"], [current.methods.length, "Phương thức"], [new Set(current.quotas.map((q) => q.programId)).size, "Ngành tuyển"], [scores.length ? Math.max(...scores.map((s) => s.admissionYear)) : "—", "Năm điểm chuẩn gần nhất"]]
            : [[data?.quota ?? 0, "Chỉ tiêu"], [data?.applied ?? 0, "Hồ sơ"], [data?.passed2 ?? 0, "Trúng tuyển"], [data?.enrolled ?? 0, "Đã nhập học"]]
          ).map(([value, label]) => <div key={String(label)} className="bg-white/10 border border-white/15 rounded-xl p-4"><p className="text-2xl font-bold">{typeof value === "number" ? value.toLocaleString("vi-VN") : value}</p><p className="text-xs text-violet-200">{label}</p></div>)}
        </div>
      </div>
    </section>
    <main className="container mx-auto px-4 py-8 grid lg:grid-cols-3 gap-7">
      <div className="lg:col-span-2 space-y-6">
        {cycles.map((cycle) => <CycleSection key={cycle.id} cycle={cycle} />)}
        {scores.length > 0 && <ScoresSection scores={scores} />}
        {data && <>
          <section className="bg-white border rounded-2xl p-6"><h2 className="font-bold text-lg mb-3">Thông tin mùa tuyển sinh</h2><p className="text-slate-600 text-sm leading-relaxed">{data.description}</p><div className="grid sm:grid-cols-2 gap-3 mt-5"><div className="bg-slate-50 rounded-xl p-3 text-sm"><span className="text-slate-500">Mùa:</span> <strong>{data.seasonName}</strong></div><div className="bg-slate-50 rounded-xl p-3 text-sm"><span className="text-slate-500">Thời gian:</span> <strong>{formatDate(data.startDate)} – {formatDate(data.endDate)}</strong></div></div></section>
          {!cycles.length && <section className="bg-white border rounded-2xl p-6"><h2 className="font-bold text-lg mb-4 flex items-center gap-2"><BookOpen className="w-5 h-5 text-violet-600" />Phương thức tuyển sinh</h2><div className="space-y-3">{data.methods.map(row => <div key={row.method} className="border rounded-xl p-4 flex justify-between items-center"><div><h3 className="font-semibold">{row.method}</h3><p className="text-xs text-slate-500 mt-1">Đã ghi nhận: {row.enrolled.toLocaleString("vi-VN")}</p></div><div className="text-right"><p className="font-bold text-violet-700">{row.quota.toLocaleString("vi-VN")}</p><p className="text-xs text-slate-400">chỉ tiêu</p></div></div>)}</div></section>}
          {data.timeline.length > 0 && <section className="bg-white border rounded-2xl p-6"><h2 className="font-bold text-lg mb-4 flex items-center gap-2"><Calendar className="w-5 h-5 text-violet-600" />Lịch tuyển sinh</h2><div className="space-y-4">{data.timeline.map((row, index) => <div key={`${row.date}-${row.event}`} className="flex gap-3"><div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 ${row.done ? "bg-green-100 text-green-600" : "bg-violet-100 text-violet-600"}`}>{row.done ? <CheckCircle className="w-4 h-4" /> : index + 1}</div><div><p className="font-medium text-sm">{row.event}</p><p className="text-xs text-slate-500">{formatDate(row.date)}</p></div></div>)}</div></section>}
        </>}
        {!cycles.length && !data && <section className="bg-white border rounded-2xl p-6 text-sm text-slate-600">Trường chưa công bố đợt tuyển sinh. Bạn vẫn có thể gửi câu hỏi cho phòng tuyển sinh.</section>}
      </div>
      <aside className="space-y-4">
        <div className="sticky top-20 space-y-4">
          <AdmissionInquiryForm schoolId={schoolId} programs={overview.data?.programs ?? []} methods={methods} />
          <div className="rounded-2xl border bg-white p-4 space-y-2 text-xs text-slate-500">{contactPhone && <p className="flex gap-2"><Phone className="w-4 h-4" />{contactPhone}</p>}{website && <a href={website} target="_blank" rel="noreferrer" className="flex gap-2 text-violet-700"><Globe className="w-4 h-4" />Website trường</a>}{data?.studentCount ? <p className="flex gap-2"><Users className="w-4 h-4" />{data.studentCount.toLocaleString("vi-VN")} sinh viên</p> : null}</div>
        </div>
      </aside>
    </main>
  </PublicLayout>;
}

function CycleSection({ cycle }: { cycle: PublicCycle }) {
  const money = (n: number | null) => (n == null ? "—" : `${n.toLocaleString("vi-VN")} đ`);
  return (
    <section className="bg-white border rounded-2xl p-6" data-testid={`cycle-${cycle.id}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <h2 className="font-bold text-lg flex items-center gap-2"><BookOpen className="w-5 h-5 text-violet-600" />{cycle.cycleName} · {cycle.admissionYear}</h2>
        {cycle.sourceUrl && <a href={cycle.sourceUrl} target="_blank" rel="noreferrer" className="text-xs text-violet-700 hover:underline">Nguồn công bố của trường</a>}
      </div>
      {cycle.methods.length > 0 && <div className="mb-4 flex flex-wrap gap-2">{cycle.methods.map((m) => <span key={m.id} className="rounded-full bg-violet-50 px-3 py-1 text-xs font-medium text-violet-800" title={m.description ?? undefined}>{m.code} · {m.name}</span>)}</div>}
      {cycle.quotas.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead><tr className="border-b text-left text-xs text-slate-500"><th className="py-2">Ngành</th><th>Phương thức</th><th>Tổ hợp</th><th className="text-right">Chỉ tiêu</th><th className="text-right">Học phí</th></tr></thead>
            <tbody>{cycle.quotas.map((q, i) => (
              <tr key={`${q.programId}-${q.methodId}-${q.combinationCode ?? i}`} className="border-b last:border-0">
                <td className="py-2"><p className="font-medium text-slate-800">{q.programName}</p><p className="text-xs text-slate-500">{q.programCode}</p></td>
                <td className="text-slate-600">{cycle.methods.find((m) => m.id === q.methodId)?.code ?? "—"}</td>
                <td className="text-slate-600">{q.combinationCode ?? "—"}</td>
                <td className="text-right font-semibold text-violet-700">{q.quota?.toLocaleString("vi-VN") ?? "—"}</td>
                <td className="text-right text-slate-600">{money(q.tuitionAmount)}{q.tuitionPeriod ? <span className="text-xs text-slate-400"> /{q.tuitionPeriod}</span> : null}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      ) : <p className="text-sm text-slate-500">Trường chưa công bố chỉ tiêu theo ngành cho đợt này.</p>}
    </section>
  );
}

function ScoresSection({ scores }: { scores: PublicScore[] }) {
  const years = [...new Set(scores.map((s) => s.admissionYear))].sort((a, b) => b - a);
  const [year, setYear] = useState(years[0]);
  const rows = scores.filter((s) => s.admissionYear === year);
  return (
    <section className="bg-white border rounded-2xl p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-lg">Điểm chuẩn và điểm sàn đã công bố</h2>
        <div className="flex gap-1">{years.map((y) => <button key={y} type="button" onClick={() => setYear(y)} className={`rounded-full px-3 py-1 text-xs font-semibold ${y === year ? "bg-violet-600 text-white" : "bg-slate-100 text-slate-600"}`}>{y}</button>)}</div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead><tr className="border-b text-left text-xs text-slate-500"><th className="py-2">Ngành</th><th>Loại</th><th>Phương thức</th><th>Tổ hợp</th><th className="text-right">Điểm</th></tr></thead>
          <tbody>{rows.map((s, i) => (
            <tr key={`${s.programId}-${s.methodCode}-${s.scoreType}-${s.combinationCode ?? i}`} className="border-b last:border-0">
              <td className="py-2 font-medium text-slate-800">{s.programName}</td>
              <td className="text-slate-600">{s.scoreType === "CUTOFF" ? "Điểm chuẩn" : "Điểm sàn"}</td>
              <td className="text-slate-600">{s.methodLabel}</td>
              <td className="text-slate-600">{s.combinationCode ?? "—"}</td>
              <td className="text-right font-semibold text-violet-700">{s.score == null ? "—" : `${s.score}/${s.scaleMaximum}`}{s.sourceUrl && <a href={s.sourceUrl} target="_blank" rel="noreferrer" className="ml-1 text-[10px] font-normal text-violet-600 hover:underline">nguồn</a>}</td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </section>
  );
}

export default function AdmissionDetail() {
  const { id } = useParams<{ id: string }>();
  return Number(id) === HUTECH_SCHOOL_ID ? <HutechAdmissionDetail /> : <DefaultAdmissionDetail />;
}