import { useMemo, useState } from "react";
import { Link } from "wouter";
import PublicLayout from "@/components/layout/PublicLayout";
import { Input } from "@/components/ui/input";
import { hutechAdmission as info, hutechPrograms, hutechUnits } from "@/data/hutech-admissions";
import { ArrowLeft, BookOpen, ExternalLink, GraduationCap, Mail, MapPin, Phone, Search } from "lucide-react";

export default function HutechAdmissionDetail() {
  const [query, setQuery] = useState("");
  const [field, setField] = useState("Tất cả");
  const fields = useMemo(() => ["Tất cả", ...new Set(hutechPrograms.map(program => program.field))], []);
  const programs = useMemo(() => hutechPrograms.filter(program => {
    const keyword = query.trim().toLocaleLowerCase("vi");
    return (field === "Tất cả" || program.field === field) &&
      (!keyword || `${program.name} ${program.code} ${program.combinations.join(" ")}`.toLocaleLowerCase("vi").includes(keyword));
  }), [query, field]);

  return <PublicLayout>
    <section className="bg-gradient-to-br from-violet-950 to-indigo-900 py-12 text-white">
      <div className="container mx-auto px-4">
        <Link href="/tuyen-sinh" className="mb-6 inline-flex items-center gap-2 text-sm text-violet-200 hover:text-white"><ArrowLeft className="h-4 w-4" />Danh sách tuyển sinh</Link>
        <div className="flex items-start gap-4">
          <div className="rounded-2xl bg-white/10 p-4"><GraduationCap className="h-8 w-8 text-violet-200" /></div>
          <div>
            <p className="mb-2 text-sm font-semibold text-amber-200">Tuyển sinh {info.year} · Dữ liệu từ file được cung cấp</p>
            <h1 className="text-3xl font-bold md:text-4xl">{info.schoolName}</h1>
            <p className="mt-3 flex items-start gap-2 text-sm text-violet-200"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{info.address}</p>
          </div>
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <div className="rounded-xl border border-white/15 bg-white/10 px-5 py-3"><strong className="text-2xl">{info.quota.toLocaleString("vi-VN")}</strong><p className="text-xs text-violet-200">Chỉ tiêu dự kiến theo file</p></div>
          <div className="rounded-xl border border-white/15 bg-white/10 px-5 py-3"><strong className="text-2xl">{hutechPrograms.length}</strong><p className="text-xs text-violet-200">Chương trình liệt kê trong file</p></div>
          <div className="rounded-xl border border-white/15 bg-white/10 px-5 py-3"><strong className="text-2xl">{info.methods.length}</strong><p className="text-xs text-violet-200">Phương thức xét tuyển</p></div>
        </div>
      </div>
    </section>
    <main className="container mx-auto grid gap-7 px-4 py-9 lg:grid-cols-[minmax(0,1fr)_300px]">
      <div className="min-w-0 space-y-7">
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900">
          Nội dung được trích từ hai file Excel do người dùng cung cấp, chưa được CareerConnect đối chiếu độc lập với website trường. File mới liệt kê đủ {hutechPrograms.length} chương trình và {hutechUnits.length} đơn vị; thông tin đơn vị phụ trách ngành chỉ là mapping tham khảo. Các sheet thí sinh, sinh viên, điểm và học phí là dữ liệu demo, không được công bố như dữ liệu thật. File không cung cấp hạn nộp hồ sơ hoặc số liệu trúng tuyển đã xác minh.
        </div>
        <section className="rounded-2xl border bg-white p-5 sm:p-6">
          <h2 className="mb-4 flex items-center gap-2 text-xl font-bold"><BookOpen className="h-5 w-5 text-violet-600" />Phương thức xét tuyển</h2>
          <div className="space-y-3">{info.methods.map(method => <article key={method.code} className="rounded-xl border p-4">
            <div className="flex items-start gap-3"><span className="rounded-lg bg-violet-100 px-2 py-1 text-xs font-bold text-violet-700">{method.code}</span><h3 className="font-semibold">{method.name}</h3></div>
            <p className="mt-2 text-sm text-slate-600">{method.condition}</p>
            <p className="mt-1 text-sm text-slate-700"><strong>Ngưỡng/ghi chú:</strong> {method.threshold}</p>
          </article>)}</div>
        </section>
        <section className="rounded-2xl border bg-white p-5 sm:p-6">
          <div className="mb-4"><h2 className="text-xl font-bold">Chương trình đào tạo & tổ hợp xét tuyển</h2><p className="mt-1 text-sm text-slate-500">Mã, thời gian, tín chỉ, văn bằng và tổ hợp theo bảng Excel.</p></div>
          <div className="relative mb-3"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><Input aria-label="Tìm chương trình" className="pl-9" placeholder="Tìm ngành, mã xét tuyển hoặc tổ hợp..." value={query} onChange={event => setQuery(event.target.value)} /></div>
          <div className="mb-4 flex gap-2 overflow-x-auto pb-2">{fields.map(item => <button key={item} onClick={() => setField(item)} className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-medium ${field === item ? "border-violet-600 bg-violet-600 text-white" : "text-slate-600 hover:border-violet-300"}`}>{item}</button>)}</div>
          <p className="mb-3 text-xs text-slate-500">Hiển thị {programs.length}/{hutechPrograms.length} chương trình</p>
          <div className="space-y-3">{programs.map(program => <article key={program.code} className="rounded-xl border p-4">
            <p className="text-xs font-semibold text-violet-700">{program.field}</p>
            <h3 className="mt-1 font-semibold text-slate-900">{program.name} <span className="font-normal text-slate-500">({program.code})</span></h3>
            <p className="mt-1 text-xs text-slate-600">{program.years === null ? "Thời gian chưa có trong file" : `${program.years} năm`} · {program.credits === null ? "Tín chỉ chưa có trong file" : `${program.credits} tín chỉ`} · {program.degree}</p>
            <p className="mt-2 text-xs leading-5 text-slate-600"><strong>Điểm sàn theo template (THPT / Học bạ / ĐGNL / V-SAT):</strong> {program.thresholds.join(" / ")}</p>
            <p className="mt-1 text-xs leading-5 text-slate-600"><strong>Đơn vị tham khảo:</strong> {hutechUnits.find(unit => unit[0] === program.unitCode)?.[2] ?? "Chưa có"}</p>
            <p className="mt-1 text-xs leading-5 text-slate-600"><strong>Tổ hợp:</strong> {program.combinations.length ? program.combinations.join(", ") : "Chưa có trong file mới"}</p>
          </article>)}{programs.length === 0 && <p className="py-8 text-center text-sm text-slate-500">Không tìm thấy chương trình phù hợp.</p>}</div>
          <p className="mt-4 text-xs text-slate-500">Chỉ tiêu theo từng ngành/phương thức và điểm chuẩn để trống trong template. Điểm sàn có thang điểm khác nhau giữa các phương thức. Một số tổ hợp của file trước được chuẩn hóa theo nhóm; vui lòng đối chiếu với thông báo chính thức trước khi đăng ký.</p>
        </section>
      </div>
      <aside className="h-fit space-y-5 lg:sticky lg:top-24">
        <section className="rounded-2xl border bg-white p-5 shadow-sm">
          <h2 className="font-bold">Liên hệ tuyển sinh HUTECH</h2>
          <div className="mt-4 space-y-3 text-sm">
            <a className="flex items-start gap-2 text-violet-700 hover:underline" href={`mailto:${info.email}`}><Mail className="mt-0.5 h-4 w-4 shrink-0" />{info.email}</a>
            <p className="flex items-start gap-2 text-slate-700"><Phone className="mt-0.5 h-4 w-4 shrink-0" />{info.hotline}</p>
            <a className="flex items-start gap-2 text-violet-700 hover:underline" href={info.website} target="_blank" rel="noopener noreferrer"><ExternalLink className="mt-0.5 h-4 w-4 shrink-0" />Website tuyển sinh</a>
          </div>
        </section>
        <section className="rounded-2xl border bg-white p-5">
          <h2 className="font-bold">Nguồn được ghi trong file</h2>
          <ul className="mt-3 space-y-3">{info.sources.map(source => <li key={source.url}><a href={source.url} target="_blank" rel="noopener noreferrer" className="text-sm text-violet-700 hover:underline">{source.title} ↗</a></li>)}</ul>
          <p className="mt-3 text-xs text-slate-500">Các liên kết do file cung cấp; chưa xác minh khả năng truy cập và nội dung hiện tại.</p>
        </section>
      </aside>
    </main>
  </PublicLayout>;
}