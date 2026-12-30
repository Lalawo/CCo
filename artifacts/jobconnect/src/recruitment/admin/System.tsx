/** Nhật ký thao tác, tình trạng hệ thống và ảnh đã tải lên, đều đọc từ dữ liệu đang chạy (ADM-10, ADM-12). */
import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, CircleAlert, Copy, Download } from "lucide-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { adminApi, toQuery } from "../api";
import { Empty, ErrorNote, PageTitle, Spinner, formatDateTime, inputClass } from "../shared";
import { fileSize } from "../workflows";
import { Pager } from "./Accounts";
import { actionLabel, entityLabel } from "./audit-labels";

type LogRow = { id: string; createdAt: string; action: string; entityType: string; entityId: string; details: Record<string, unknown> | null; schoolName: string | null; actorName: string | null; actorEmail: string | null };
const DETAIL: Record<string, string> = { decision: "Quyết định", action: "Thao tác", status: "Trạng thái", role: "Vai trò", grant: "Cấp quyền", active: "Đang dùng", enabled: "Bật", reason: "Lý do", note: "Ghi chú" };
const VALUE: Record<string, string> = { approved: "duyệt", approve: "duyệt", rejected: "từ chối", reject: "từ chối hoặc gỡ", delete: "xóa", dismiss: "giữ tin", take_down: "gỡ tin", suspended: "khóa", active: "đang hoạt động", paid: "đã thanh toán", pending: "chờ", cancelled: "đã hủy", true: "có", false: "không" };
const shown = (details: LogRow["details"]) => Object.entries(details ?? {}).filter(([k, v]) => DETAIL[k] && v !== null && v !== "").map(([k, v]) => `${DETAIL[k]}: ${VALUE[String(v)] ?? String(v)}`).join(" · ");
const short = (id: string) => (id.length > 12 ? `${id.slice(0, 8)}…` : id);

export function AdminLogs() {
  const [typed, setTyped] = useState("");
  const [q, setQ] = useState("");
  const [type, setType] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [page, setPage] = useState(1);
  useEffect(() => { const t = setTimeout(() => setQ(typed.trim()), 350); return () => clearTimeout(t); }, [typed]);
  useEffect(() => setPage(1), [q, type, from, to]);
  const params = { q: q || undefined, type: type || undefined, from: from || undefined, to: to || undefined };
  const list = useQuery({ queryKey: ["v2", "audit", params, page], queryFn: () => adminApi<{ items: LogRow[]; total: number; pageSize: number; types: string[] }>(`/audit${toQuery({ ...params, page })}`), retry: false, placeholderData: (previous) => previous });
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / 50));
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-6xl">
        <PageTitle title="Nhật ký thao tác" subtitle="Mọi thay đổi do quản trị viên thực hiện, cùng thao tác dữ liệu của cán bộ trường."
          actions={<Button asChild size="sm" variant="outline"><a href={`${import.meta.env.BASE_URL.replace(/\/$/, "")}/api/admin/recruitment/audit/export${toQuery(params)}`} download><Download className="mr-1.5 h-4 w-4" />Tải CSV</a></Button>} />
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <input type="search" className={`${inputClass} max-w-xs`} value={typed} maxLength={100} onChange={(e) => setTyped(e.target.value)} placeholder="Tên, email hoặc mã đối tượng" aria-label="Tìm trong nhật ký" />
          <select className={`${inputClass} !w-auto max-w-[260px]`} value={type} onChange={(e) => setType(e.target.value)} aria-label="Loại thao tác"><option value="">Mọi loại thao tác</option>{list.data?.types.map((t) => <option key={t} value={t}>{entityLabel(t)}</option>)}</select>
          <input type="date" className={`${inputClass} !w-auto`} value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} aria-label="Từ ngày" />
          <input type="date" className={`${inputClass} !w-auto`} value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} aria-label="Đến ngày" />
        </div>
        {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data!.items.length ? <Empty title="Chưa có thao tác nào" hint="Nhật ký bắt đầu ghi từ phiên bản này. Thao tác cũ hơn chỉ có ở phần dữ liệu trường." /> : <>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm">
            {list.data!.items.map((x) => (
              <li key={x.id} className="grid gap-x-4 gap-y-0.5 p-3 sm:grid-cols-[150px_200px_minmax(0,1fr)]">
                <time className="text-slate-500" dateTime={x.createdAt}>{formatDateTime(x.createdAt)}</time>
                <span className="min-w-0"><span className="block truncate font-medium text-slate-900">{x.actorName ?? "Hệ thống hoặc tài khoản đã xóa"}</span>{x.actorEmail && <span className="block truncate text-xs text-slate-500">{x.actorEmail}</span>}</span>
                <span className="min-w-0 break-words"><span className="font-medium text-slate-800">{actionLabel(x.action)} · {entityLabel(x.entityType)}</span>{x.entityId !== "-" && <span className="text-slate-500" title={x.entityId}> #{short(x.entityId)}</span>}{x.schoolName && <span className="text-slate-600"> · {x.schoolName}</span>}
                  {shown(x.details) && <span className="block text-xs text-slate-600">{shown(x.details)}</span>}</span>
              </li>
            ))}
          </ul>
          {pages > 1 && <Pager page={page} pages={pages} onChange={setPage} />}
        </>}
      </div>
    </SuperAdminLayout>
  );
}

type SystemState = {
  database: { latencyMs: number; bytes: number; version: string; migration: string | null }; files: { images: number; imageBytes: number; cvs: number; cvBytes: number };
  work: { matchQueue: number; notifications1d: number; emailed1d: number }; server: { startedAt: string; memoryBytes: number; node: string };
  settings: Record<"mail" | "publicUrl" | "clerk" | "cors" | "superAdmin" | "superAdminPasswordLeft" | "worker", boolean>;
};
const num = (n: number) => n.toLocaleString("vi-VN");
export function AdminSystem() {
  const state = useQuery({ queryKey: ["v2", "system"], queryFn: () => adminApi<SystemState>("/system"), retry: false, refetchInterval: 60_000 });
  const d = state.data;
  const group = (title: string, rows: [string, string][]) => <section className="rounded-2xl border border-slate-200 bg-white p-4"><h2 className="mb-1 font-bold text-slate-900">{title}</h2><dl className="text-sm">{rows.map(([label, value]) => <div key={label} className="flex justify-between gap-4 border-b border-slate-100 py-1.5 last:border-0"><dt className="text-slate-500">{label}</dt><dd className="min-w-0 break-all text-right font-medium text-slate-900">{value}</dd></div>)}</dl></section>;
  const check = (ok: boolean, title: string, good: string, bad: string) => <li key={title} className="flex gap-3 py-2.5">{ok ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-label="Đã sẵn sàng" /> : <CircleAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-label="Cần làm" />}<span><span className="block font-semibold text-slate-900">{title}</span><span className="text-slate-600">{ok ? good : bad}</span></span></li>;
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-5xl">
        <PageTitle title="Hệ thống" subtitle="Tình trạng máy chủ và các phần cần cấu hình trên nơi chạy web." actions={<Button size="sm" variant="outline" disabled={state.isFetching} onClick={() => state.refetch()}>Kiểm tra lại</Button>} />
        {state.isLoading ? <Spinner /> : state.isError ? <ErrorNote error={state.error} onRetry={() => state.refetch()} /> : d && <>
          <section className="mb-4 rounded-2xl border border-slate-200 bg-white p-4"><h2 className="font-bold text-slate-900">Cấu hình</h2><ul className="divide-y divide-slate-100 text-sm">
            {check(d.settings.mail, "Gửi email", "Máy chủ gửi thư đã được khai báo.", "Chưa khai báo SMTP nên chưa có email nào được gửi. Thêm SMTP_HOST, SMTP_PORT, SMTP_FROM_EMAIL, SMTP_USER và SMTP_PASSWORD rồi khởi động lại.")}
            {check(d.settings.publicUrl, "Địa chỉ trang web", "Liên kết trong email trỏ về đúng địa chỉ đã khai báo.", "Chưa khai báo PUBLIC_APP_URL. Email báo việc quan trọng chỉ gửi khi có địa chỉ này, để liên kết không trỏ nhầm trang.")}
            {check(d.settings.clerk, "Đăng nhập", "Khóa Clerk đã được khai báo.", "Thiếu CLERK_SECRET_KEY hoặc CLERK_PUBLISHABLE_KEY.")}
            {check(d.settings.cors, "Giới hạn nguồn gọi API", "Chỉ các địa chỉ đã khai báo được gọi API kèm phiên đăng nhập.", "Chưa khai báo CORS_ALLOWED_ORIGINS. Nên đặt bằng đúng địa chỉ trang web.")}
            {check(d.settings.worker, "Tác vụ nền", "Thông báo việc làm, gợi ý và nhắc lịch đang chạy mỗi 5 phút.", "Tác vụ nền đang tắt trên máy chủ này (JOB_ALERT_WORKER=off).")}
            {d.settings.superAdminPasswordLeft && check(false, "Mật khẩu quản trị khởi tạo", "", "Biến SUPER_ADMIN_PASSWORD vẫn còn trong cấu hình. Đã tạo xong tài khoản thì nên xóa biến này.")}
          </ul></section>
          <div className="grid gap-4 md:grid-cols-2">
            {group("Cơ sở dữ liệu", [["Dung lượng", fileSize(d.database.bytes)], ["Thời gian trả lời", `${num(d.database.latencyMs)} ms`], ["Phiên bản PostgreSQL", d.database.version], ["Bản nâng cấp gần nhất", d.database.migration ?? "Không rõ"]])}
            {group("Máy chủ", [["Chạy liên tục từ", formatDateTime(d.server.startedAt)], ["Bộ nhớ đang dùng", fileSize(d.server.memoryBytes)], ["Phiên bản Node.js", d.server.node]])}
            {group("Tệp đã lưu", [["Ảnh", `${num(d.files.images)} ảnh · ${fileSize(d.files.imageBytes)}`], ["CV ứng viên tải lên", `${num(d.files.cvs)} tệp · ${fileSize(d.files.cvBytes)}`]])}
            {group("Trong 24 giờ qua", [["Thông báo đã tạo", num(d.work.notifications1d)], ["Thông báo đã gửi thêm qua email", num(d.work.emailed1d)], ["Gợi ý đang chờ xử lý", num(d.work.matchQueue)]])}
          </div>
        </>}
      </div>
    </SuperAdminLayout>
  );
}

export function AdminMedia() {
  const [page, setPage] = useState(1);
  const { toast } = useToast();
  const list = useQuery({ queryKey: ["v2", "admin-images", page], queryFn: () => adminApi<{ items: { id: string; url: string; bytes: number; createdAt: string; uploadedBy: string | null }[]; total: number; pageSize: number }>(`/system/images${toQuery({ page })}`), retry: false, placeholderData: (previous) => previous });
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / 24));
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-6xl">
        <PageTitle title="Thư viện ảnh" subtitle="Logo và ảnh do doanh nghiệp, trường tải lên hoặc được lưu cùng tin thu thập." />
        {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data!.items.length ? <Empty title="Chưa có ảnh nào được tải lên" /> : <>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {list.data!.items.map((i) => (
              <li key={i.id} className="overflow-hidden rounded-xl border border-slate-200 bg-white text-xs">
                <a href={i.url} target="_blank" rel="noopener"><img src={i.url} alt={`Ảnh tải lên ${formatDateTime(i.createdAt)}`} loading="lazy" className="h-28 w-full bg-slate-50 object-contain" /></a>
                <div className="p-2"><p className="truncate font-medium text-slate-800">{i.uploadedBy ?? "Hệ thống"}</p><p className="text-slate-500">{fileSize(i.bytes)} · {formatDateTime(i.createdAt)}</p>
                  <button type="button" className="mt-1 inline-flex items-center gap-1 font-semibold text-[#bd1e46]" onClick={() => navigator.clipboard.writeText(new URL(i.url, window.location.origin).href).then(() => toast({ title: "Đã sao chép địa chỉ ảnh" }), () => toast({ title: "Trình duyệt không cho sao chép", variant: "destructive" }))}><Copy className="h-3 w-3" />Sao chép địa chỉ</button></div>
              </li>
            ))}
          </ul>
          {pages > 1 && <Pager page={page} pages={pages} onChange={setPage} />}
        </>}
      </div>
    </SuperAdminLayout>
  );
}
