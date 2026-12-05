import { Link } from "wouter";
import { setAdmissionsDemoMode } from "@/lib/admissions-demo-mode";

export default function AdmissionsDemoSummary() {
  return <section className="my-5 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between" aria-label="Bộ minh họa tuyển sinh">
    <div>
      <p className="text-sm font-bold text-amber-950">Bộ minh họa: 50 trường đại học · 50 tin tuyển sinh đầy đủ</p>
      <p className="mt-1 text-xs leading-5 text-amber-900">Đã có ngành, chương trình, phương thức, tổ hợp, chỉ tiêu, điểm, lịch và học bổng giả định. Chưa xác minh; không tính vào hộp thư trường gửi thật và không dùng để duyệt hoặc xuất bản thật.</p>
    </div>
    <Link href="/tin-tuyen-sinh" onClick={() => setAdmissionsDemoMode(true)} className="shrink-0 rounded-xl bg-amber-800 px-4 py-2.5 text-sm font-bold text-white">Xem 50 tin minh họa</Link>
  </section>;
}