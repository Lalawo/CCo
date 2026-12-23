import { setAdmissionsDemoMode, useAdmissionsDemoMode } from "@/lib/admissions-demo-mode";
import { useLocation } from "wouter";

export default function AdmissionsDataMode() {
  const [location, navigate] = useLocation();
  const demo = useAdmissionsDemoMode(location);
  const showServerData = () => {
    if (location.includes("/demo-")) {
      navigate(location.startsWith("/truong-hoc/") ? "/truong-hoc" : location.startsWith("/tin-tuyen-sinh/") ? "/tin-tuyen-sinh" : "/tuyen-sinh");
    } else if (location === "/so-sanh/diem-chuan") {
      navigate("/diem-chuan");
    }
    setAdmissionsDemoMode(false);
  };
  return <section aria-label="Chọn nguồn dữ liệu tuyển sinh" className="border-b border-amber-200 bg-amber-50">
    <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-2.5 sm:flex-row sm:gap-3 sm:py-3 sm:items-center sm:justify-between sm:px-8">
      <div className="text-sm">
        <p className="font-bold text-amber-950">{demo ? "MINH HỌA · 50 trường, 50 tin tuyển sinh giả định" : "Dữ liệu tuyển sinh từ máy chủ"}</p>
        <p className="mt-0.5 text-xs leading-[1.45] sm:leading-5 text-amber-900">{demo
          ? "Chưa xác minh. Số liệu không phải công bố thật của các trường; không dùng để quyết định hoặc nộp hồ sơ tuyển sinh."
          : "Bộ minh họa đã tắt. Trang chỉ hiển thị dữ liệu từ hệ thống, không tự thay bằng số liệu giả định khi thiếu dữ liệu."}</p>
      </div>
      <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex">
        <button type="button" aria-pressed={demo} data-testid="button-admissions-mode-demo" onClick={() => setAdmissionsDemoMode(true)} className={`rounded-lg border px-3 py-2 text-xs font-bold ${demo ? "border-amber-800 bg-amber-800 text-white" : "border-amber-300 bg-white text-amber-950"}`}>50 trường minh họa</button>
        <button type="button" aria-pressed={!demo} data-testid="button-admissions-mode-server" onClick={showServerData} className={`rounded-lg border px-3 py-2 text-xs font-bold ${!demo ? "border-slate-800 bg-slate-800 text-white" : "border-amber-300 bg-white text-amber-950"}`}>Dữ liệu từ máy chủ</button>
      </div>
    </div>
  </section>;
}