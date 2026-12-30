/** Tài khoản thật trên nền tảng: tìm, xem, khóa và mở khóa; quyền quản trị nền tảng (ADM-08, ADM-09). */
import { useEffect, useState } from "react";
import { Link } from "wouter";
import { Lock, LockOpen, ShieldCheck } from "lucide-react";
import { useMutation, useQuery } from "@tanstack/react-query";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import { adminApi, toQuery, useInvalidate } from "../api";
import { Empty, ErrorNote, Field, PageTitle, Spinner, formatDate, formatDateTime, inputClass } from "../shared";

type PlatformRole = "SYSTEM_ADMIN" | "SUPER_ADMIN";
type Account = {
  publicId: string; fullName: string; email: string; accountType: string | null; status: "active" | "suspended"; createdAt: string; lastLoginAt: string | null; lastActiveOn: string | null;
  joined: boolean; platformRoles: PlatformRole[]; organizations: string[];
};
type AccountList = { items: Account[]; total: number; page: number; pageSize: number; viewerRoles: PlatformRole[]; summary: Record<"total" | "suspended" | "seekers" | "employers" | "schools" | "new7d", number> };
type AccountDetail = Omit<Account, "organizations"> & {
  phone: string | null; suspendedReason: string | null; companies: { id: number; name: string; role: string }[]; schools: { id: number; name: string; role: string }[];
  activity: { completeness: number | null; applications: number; postings: number; reports_sent: number };
};
const TYPE: Record<string, string> = { student: "Sinh viên", candidate: "Ứng viên", employer: "Nhà tuyển dụng", school: "Nhà trường", platform: "Nền tảng" };
const PLATFORM: Record<PlatformRole, [string, string]> = {
  SUPER_ADMIN: ["Quản trị cấp cao nhất", "Mọi quyền của quản trị nền tảng, cộng thêm cấp và thu hồi quyền quản trị, khóa tài khoản quản trị, nội dung khám phá hướng nghiệp."],
  SYSTEM_ADMIN: ["Quản trị nền tảng", "Kiểm duyệt, doanh nghiệp, trường, người dùng, thống kê, đơn hàng, nội dung website. Không cấp được quyền quản trị."],
};
const ORG_ROLE: Record<string, string> = { OWNER: "Chủ sở hữu", ADMIN: "Quản trị", RECRUITER: "Tuyển dụng", HIRING_MANAGER: "Phụ trách chuyên môn", VIEWER: "Người xem", SCHOOL_ADMIN: "Quản trị trường", ADMISSION_OFFICER: "Cán bộ tuyển sinh", ACADEMIC_OFFICER: "Cán bộ đào tạo", FINANCE_OFFICER: "Cán bộ tài chính" };
const useAccounts = (params: { q?: string; type?: string; status?: string; platform?: string; page: number }) =>
  useQuery({ queryKey: ["v2", "accounts", params], queryFn: () => adminApi<AccountList>(`/accounts${toQuery(params)}`), retry: false, placeholderData: (previous) => previous });
const num = (n: number) => n.toLocaleString("vi-VN");

export default function AdminAccounts() {
  const [typed, setTyped] = useState(() => new URLSearchParams(window.location.search).get("q") ?? "");
  const [q, setQ] = useState(typed);
  const [type, setType] = useState(() => { const wanted = new URLSearchParams(window.location.search).get("type") ?? ""; return wanted in TYPE ? wanted : ""; });
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [openId, setOpenId] = useState<string | null>(null);
  useEffect(() => { const t = setTimeout(() => setQ(typed.trim()), 350); return () => clearTimeout(t); }, [typed]);
  useEffect(() => setPage(1), [q, type, status]);
  const list = useAccounts({ q: q || undefined, type: type || undefined, status: status || undefined, page });
  const pages = Math.max(1, Math.ceil((list.data?.total ?? 0) / (list.data?.pageSize ?? 30)));
  const s = list.data?.summary;
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-6xl">
        <PageTitle title="Người dùng" subtitle="Mọi tài khoản đã đăng ký hoặc được mời vào C-Co." actions={<Button asChild size="sm" variant="outline"><Link href="/super-admin/permissions"><ShieldCheck className="mr-1.5 h-4 w-4" />Quyền quản trị nền tảng</Link></Button>} />
        {s && <dl className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {([["Tất cả", s.total], ["Ứng viên, sinh viên", s.seekers], ["Nhà tuyển dụng", s.employers], ["Nhà trường", s.schools], ["Mới trong 7 ngày", s.new7d], ["Đang bị khóa", s.suspended]] as const).map(([label, value]) =>
            <div key={label} className="rounded-xl border border-slate-200 bg-white p-3"><dt className="text-xs text-slate-500">{label}</dt><dd className="text-xl font-bold tabular-nums text-slate-900">{num(value)}</dd></div>)}
        </dl>}
        <div className="mb-3 flex flex-wrap gap-2">
          <input type="search" className={`${inputClass} max-w-sm`} value={typed} maxLength={100} onChange={(e) => setTyped(e.target.value)} placeholder="Tìm theo tên hoặc email" aria-label="Tìm tài khoản" />
          <select className={`${inputClass} !w-auto`} value={type} onChange={(e) => setType(e.target.value)} aria-label="Loại tài khoản"><option value="">Mọi loại tài khoản</option>{Object.entries(TYPE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}<option value="none">Chưa chọn loại</option></select>
          <select className={`${inputClass} !w-auto`} value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Trạng thái"><option value="">Mọi trạng thái</option><option value="active">Đang hoạt động</option><option value="suspended">Đang bị khóa</option></select>
        </div>
        {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data!.items.length ? <Empty title="Không có tài khoản nào khớp" /> : <>
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {list.data!.items.map((a) => (
              <li key={a.publicId}><button type="button" onClick={() => setOpenId(a.publicId)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 p-3.5 text-left hover:bg-slate-50">
                <span className="min-w-0 flex-1 basis-56"><span className="block truncate font-semibold text-slate-900">{a.fullName}</span><span className="block truncate text-sm text-slate-600">{a.email}</span></span>
                <span className="min-w-0 basis-52 text-sm text-slate-600"><span className="block">{a.accountType ? TYPE[a.accountType] : "Chưa chọn loại"}</span>{a.organizations.length > 0 && <span className="block truncate text-xs text-slate-500">{a.organizations.join(", ")}</span>}</span>
                <span className="flex flex-wrap items-center gap-1.5">
                  {a.platformRoles.length > 0 && <Badge className="border-0 bg-violet-100 text-violet-800">Quản trị nền tảng</Badge>}
                  {a.status === "suspended" ? <Badge className="border-0 bg-red-100 text-red-800">Đang bị khóa</Badge> : !a.joined && <Badge variant="outline">Chưa đăng nhập lần nào</Badge>}
                </span>
                <span className="text-xs text-slate-500">Tham gia {formatDate(a.createdAt)}</span>
              </button></li>
            ))}
          </ul>
          {pages > 1 && <Pager page={page} pages={pages} onChange={setPage} />}
        </>}
      </div>
      <AccountSheet publicId={openId} canGrant={list.data?.viewerRoles.includes("SUPER_ADMIN") ?? false} onClose={() => setOpenId(null)} />
    </SuperAdminLayout>
  );
}

export const Pager = ({ page, pages, onChange }: { page: number; pages: number; onChange: (page: number) => void }) => (
  <nav className="mt-4 flex items-center justify-center gap-3 text-sm" aria-label="Phân trang">
    <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => onChange(page - 1)}>Trang trước</Button><span>Trang {num(page)} / {num(pages)}</span><Button size="sm" variant="outline" disabled={page >= pages} onClick={() => onChange(page + 1)}>Trang sau</Button>
  </nav>
);

function AccountSheet({ publicId, canGrant, onClose }: { publicId: string | null; canGrant: boolean; onClose: () => void }) {
  const detail = useQuery({ queryKey: ["v2", "accounts", "detail", publicId], queryFn: () => adminApi<AccountDetail>(`/accounts/${publicId}`), enabled: !!publicId, retry: false });
  const invalidate = useInvalidate();
  const { toast } = useToast();
  const [reason, setReason] = useState<string | null>(null);
  useEffect(() => setReason(null), [publicId]);
  const act = useMutation({ mutationFn: (v: { path: string; body: unknown }) => adminApi(`/accounts/${publicId}/${v.path}`, v.body), onSuccess: () => invalidate("accounts") });
  const run = (path: string, body: unknown, done: string) => act.mutate({ path, body }, { onSuccess: () => { setReason(null); toast({ title: done }); }, onError: (e) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }) });
  const d = detail.data;
  const line = (label: string, value: string) => <div className="flex justify-between gap-4 border-b border-slate-100 py-1.5"><dt className="text-slate-500">{label}</dt><dd className="min-w-0 break-words text-right font-medium text-slate-900">{value}</dd></div>;
  return (
    <Sheet open={!!publicId} onOpenChange={(open) => !open && onClose()}>
      <SheetContent className="w-full overflow-y-auto sm:max-w-lg">
        <SheetHeader><SheetTitle>{d?.fullName ?? "Tài khoản"}</SheetTitle><SheetDescription className="break-all">{d?.email ?? "Đang tải…"}</SheetDescription></SheetHeader>
        {detail.isLoading ? <Spinner /> : detail.isError ? <div className="p-4"><ErrorNote error={detail.error} /></div> : d && (
          <div className="space-y-5 px-4 pb-8 pt-2 text-sm">
            {d.status === "suspended" && <p role="note" className="rounded-xl border border-red-200 bg-red-50 p-3 text-red-900"><strong>Tài khoản đang bị khóa.</strong> {d.suspendedReason}</p>}
            <dl>
              {line("Loại tài khoản", d.accountType ? TYPE[d.accountType]! : "Chưa chọn")}{line("Điện thoại", d.phone ?? "Chưa có")}{line("Tham gia", formatDateTime(d.createdAt))}
              {line("Hoạt động gần nhất", d.lastActiveOn ? formatDate(d.lastActiveOn) : d.joined ? "Chưa ghi nhận" : "Chưa đăng nhập lần nào")}
              {d.activity.completeness != null && line("Hồ sơ hoàn thiện", `${d.activity.completeness}%`)}{line("Đơn đã nộp", num(d.activity.applications))}{line("Tin đã tạo", num(d.activity.postings))}{d.activity.reports_sent > 0 && line("Báo cáo đã gửi", num(d.activity.reports_sent))}
            </dl>
            {(d.companies.length > 0 || d.schools.length > 0) && <section><h3 className="mb-1.5 font-bold text-slate-900">Đơn vị và vai trò</h3><ul className="space-y-1.5">
              {d.companies.map((c) => <li key={`c${c.id}`} className="rounded-lg bg-slate-50 p-2"><Link href={`/doanh-nghiep/${c.id}`} className="font-medium text-slate-900 hover:underline">{c.name}</Link> · {ORG_ROLE[c.role] ?? c.role}</li>)}
              {d.schools.map((x) => <li key={`s${x.id}${x.role}`} className="rounded-lg bg-slate-50 p-2"><Link href={`/truong-hoc/${x.id}`} className="font-medium text-slate-900 hover:underline">{x.name}</Link> · {ORG_ROLE[x.role] ?? x.role}</li>)}
            </ul></section>}
            <section>
              <h3 className="mb-1.5 font-bold text-slate-900">Quyền quản trị nền tảng</h3>
              {!canGrant && <p className="mb-2 text-slate-600">Chỉ quản trị viên cấp cao nhất thay đổi được phần này.</p>}
              <ul className="space-y-2">{(Object.keys(PLATFORM) as PlatformRole[]).map((role) => { const has = d.platformRoles.includes(role); return (
                <li key={role} className="rounded-xl border border-slate-200 p-3"><div className="flex items-center justify-between gap-2"><p className="font-semibold text-slate-900">{PLATFORM[role][0]}{has && <Badge className="ml-2 border-0 bg-violet-100 text-violet-800">Đang có</Badge>}</p>
                  {canGrant && <Button size="sm" variant="outline" className={has ? "text-red-600" : ""} disabled={act.isPending || (!has && (!d.joined || d.status !== "active"))} onClick={() => window.confirm(has ? `Thu hồi quyền “${PLATFORM[role][0]}” của ${d.fullName}?` : `Cấp quyền “${PLATFORM[role][0]}” cho ${d.fullName} (${d.email})? Người này sẽ xem và sửa được dữ liệu của toàn hệ thống.`) && run("platform-role", { role, grant: !has }, has ? "Đã thu hồi quyền" : "Đã cấp quyền")}>{has ? "Thu hồi" : "Cấp quyền"}</Button>}
                </div><p className="mt-1 text-xs text-slate-600">{PLATFORM[role][1]}</p></li>); })}</ul>
              {!d.joined && canGrant && <p className="mt-1 text-xs text-slate-500">Người này cần đăng nhập một lần trước khi được cấp quyền.</p>}
            </section>
            <section className="border-t border-slate-200 pt-4">
              {d.status === "suspended" ? <Button size="sm" disabled={act.isPending} onClick={() => run("status", { status: "active" }, "Đã mở khóa tài khoản")}><LockOpen className="mr-1.5 h-4 w-4" />Mở khóa tài khoản</Button>
                : reason === null ? <Button size="sm" variant="outline" className="text-red-600" onClick={() => setReason("")}><Lock className="mr-1.5 h-4 w-4" />Khóa tài khoản</Button>
                : <form className="space-y-2" onSubmit={(e) => { e.preventDefault(); run("status", { status: "suspended", reason: reason.trim() }, "Đã khóa tài khoản"); }}>
                  <Field label="Lý do khóa" required hint="Người dùng đọc được lý do này khi đăng nhập. Tin đăng và đơn ứng tuyển của họ vẫn được giữ."><textarea rows={2} minLength={5} maxLength={500} required className={inputClass} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
                  <div className="flex gap-2"><Button type="submit" size="sm" variant="destructive" disabled={act.isPending || reason.trim().length < 5}>Xác nhận khóa</Button><Button type="button" size="sm" variant="ghost" onClick={() => setReason(null)}>Bỏ qua</Button></div>
                </form>}
            </section>
          </div>
        )}
      </SheetContent>
    </Sheet>
  );
}

/** Who holds the keys to the whole platform, and what every role on it may do. */
export function AdminPermissions() {
  const list = useAccounts({ platform: "1", page: 1 });
  const [openId, setOpenId] = useState<string | null>(null);
  const canGrant = list.data?.viewerRoles.includes("SUPER_ADMIN") ?? false;
  const group = (title: string, note: string, rows: [string, string][]) => <section className="rounded-2xl border border-slate-200 bg-white p-4"><h2 className="font-bold text-slate-900">{title}</h2><p className="mb-2 text-xs text-slate-500">{note}</p><dl className="space-y-2 text-sm">{rows.map(([name, can]) => <div key={name}><dt className="font-semibold text-slate-800">{name}</dt><dd className="text-slate-600">{can}</dd></div>)}</dl></section>;
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-5xl">
        <PageTitle title="Phân quyền" subtitle="Người có quyền quản trị nền tảng và việc mỗi vai trò làm được." />
        <section className="mb-5 rounded-2xl border border-slate-200 bg-white p-4">
          <h2 className="font-bold text-slate-900">Quản trị viên nền tảng</h2>
          <p className="mb-3 text-xs text-slate-500">{canGrant ? "Để thêm người, tìm tài khoản của họ ở mục Người dùng rồi bấm Cấp quyền." : "Chỉ quản trị viên cấp cao nhất cấp và thu hồi được quyền này."}</p>
          {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data!.items.length ? <p className="text-sm text-slate-600">Chưa có ai trong danh sách.</p> : <ul className="divide-y divide-slate-100">
            {list.data!.items.map((a) => <li key={a.publicId} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm"><span className="min-w-0"><span className="block font-semibold text-slate-900">{a.fullName}</span><span className="block break-all text-slate-600">{a.email}</span></span>
              <span className="flex flex-wrap items-center gap-2">{a.platformRoles.map((r) => <Badge key={r} className="border-0 bg-violet-100 text-violet-800">{PLATFORM[r][0]}</Badge>)}{a.status === "suspended" && <Badge className="border-0 bg-red-100 text-red-800">Đang bị khóa</Badge>}<Button size="sm" variant="outline" onClick={() => setOpenId(a.publicId)}>Xem</Button></span></li>)}
          </ul>}
          <Button asChild size="sm" className="mt-3"><Link href="/super-admin/users">Mở danh sách người dùng</Link></Button>
        </section>
        <div className="grid gap-4 md:grid-cols-3">
          {group("Nền tảng", "Cấp tại trang này.", Object.values(PLATFORM))}
          {group("Doanh nghiệp", "Doanh nghiệp tự quản lý ở mục Nhóm tuyển dụng.", [["Chủ sở hữu, Quản trị", "Sửa hồ sơ doanh nghiệp, mời và xóa thành viên, cùng mọi việc bên dưới."], ["Tuyển dụng", "Tạo, sửa, đăng tin; xử lý hồ sơ; mời ứng viên."], ["Phụ trách chuyên môn", "Xem và đánh giá hồ sơ, chuyển bước, nhắn tin, đặt lịch phỏng vấn."], ["Người xem", "Chỉ xem tin và hồ sơ."]])}
          {group("Nhà trường", "Trường tự quản lý trong phần Thông tin và cài đặt; người đầu tiên do nền tảng duyệt.", [["Quản trị trường", "Mọi phần của trường, gồm tin đăng, hồ sơ, thực tập và phân quyền cán bộ."], ["Cán bộ tuyển sinh", "Đợt tuyển sinh, điểm, tin tuyển sinh, tư vấn."], ["Cán bộ đào tạo, tài chính", "Phần dữ liệu được giao trong đào tạo hoặc học phí."], ["Người xem", "Chỉ xem."]])}
        </div>
      </div>
      <AccountSheet publicId={openId} canGrant={canGrant} onClose={() => setOpenId(null)} />
    </SuperAdminLayout>
  );
}
