import { Link } from "wouter";
import { Building2, ArrowRight, BookOpen, Database } from "lucide-react";
import { hutechAdmission, hutechPrograms, hutechUnits, HUTECH_SCHOOL_ID } from "@/data/hutech-admissions";

export default function HutechOverview() {
  const groups = ["Khoa", "Viện", "Trường"] as const;
  return <section className="space-y-5" aria-label="Cơ cấu đào tạo HUTECH">
    <div className="rounded-2xl border border-violet-100 bg-gradient-to-r from-violet-50 to-white p-6">
      <p className="text-xs font-bold uppercase tracking-widest text-violet-700">HUTECH · dữ liệu theo file cung cấp</p>
      <h2 className="mt-2 text-xl font-bold text-slate-900">Cơ cấu đào tạo & tuyển sinh 2026</h2>
      <p className="mt-2 text-sm leading-6 text-slate-600">Từ trường đến khoa/viện, chương trình và phương thức tuyển sinh. Dữ liệu tổ chức và ngành trong template; quan hệ đơn vị phụ trách chương trình chỉ là tham khảo, chưa được trường xác nhận.</p>
      <div className="mt-5 grid grid-cols-3 gap-2">
        {[[hutechUnits.length, "Đơn vị"], [hutechPrograms.length, "Chương trình"], [hutechAdmission.methods.length, "Phương thức"]].map(([number, label]) =>
          <div key={label} className="rounded-xl border bg-white p-3"><strong className="text-xl text-violet-800">{number}</strong><p className="text-xs text-slate-500">{label}</p></div>)}
      </div>
      <Link href={`/tuyen-sinh/${HUTECH_SCHOOL_ID}`} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-800">
        Xem chương trình & điểm sàn <ArrowRight className="h-4 w-4" />
      </Link>
    </div>
    <div className="rounded-2xl border bg-white p-6 shadow-sm">
      <div className="flex items-center gap-2"><Building2 className="h-5 w-5 text-violet-700" /><h2 className="text-lg font-bold">30 khoa, viện và đơn vị trong template</h2></div>
      <p className="mt-2 text-xs text-slate-500">Danh mục đơn vị không đồng nghĩa mỗi đơn vị trực tiếp quản lý một ngành.</p>
      <div className="mt-5 space-y-5">{groups.map(group => {
        const units = hutechUnits.filter(unit => unit[1] === group);
        return <div key={group}><h3 className="mb-2 text-sm font-semibold text-slate-800">{group} ({units.length})</h3>
          <div className="grid gap-2 sm:grid-cols-2">{units.map(([code,,name]) => <div key={code} className="rounded-lg border border-slate-100 bg-slate-50 px-3 py-2.5 text-sm">
            <span className="mr-2 text-xs font-semibold text-violet-700">{code}</span>{name}
          </div>)}</div></div>;
      })}</div>
    </div>
    <div className="rounded-2xl border bg-white p-5 text-sm text-slate-600">
      <div className="flex items-center gap-2 font-semibold text-slate-900"><Database className="h-4 w-4 text-violet-700" />Cấu trúc dữ liệu</div>
      <p className="mt-2">Trường → Đơn vị → Chương trình → Đợt tuyển sinh → Phương thức & chỉ tiêu → Thí sinh → Nguyện vọng → Kết quả → Nhập học → Sinh viên → Lớp → Học phần → Điểm, học phí và trạng thái.</p>
      <p className="mt-2 text-xs">Thông tin thí sinh, sinh viên, điểm và học phí trong file chỉ là dữ liệu demo; không hiển thị dưới dạng hồ sơ cá nhân thật.</p>
      <Link href={`/tuyen-sinh/${HUTECH_SCHOOL_ID}`} className="mt-3 inline-flex items-center gap-1 font-semibold text-violet-700 hover:underline"><BookOpen className="h-4 w-4" />Tìm hiểu tuyển sinh</Link>
    </div>
  </section>;
}