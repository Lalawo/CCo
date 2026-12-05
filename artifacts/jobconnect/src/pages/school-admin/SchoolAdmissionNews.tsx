import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useAuth as useClerkAuth } from "@clerk/react";
import { Link } from "wouter";
import { useEducationAccessGrants, useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { isSchoolNewsAuthFailure, useSchoolAdmissionNews, type SchoolAdmissionNews, type SchoolAdmissionNewsInput } from "@/hooks/use-school-admission-news";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertCircle, ArrowUpRight, CalendarDays, Check, Clock3, FileText, Link2, LockKeyhole, Newspaper, Plus, RefreshCw, Send, ShieldCheck, Trash2, X } from "lucide-react";

type NewsForm = { title: string; summary: string; body: string; year: string; sourceUrl: string; sourceDate: string };
type Filter = "all" | "pending" | "published" | "attention";
const blankForm = (): NewsForm => ({ title: "", summary: "", body: "", year: "", sourceUrl: "", sourceDate: "" });
const field = "mt-1.5 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-violet-400 focus:ring-4 focus:ring-violet-100";

function getStatus(error: unknown) {
  return (error as { status?: number } | null)?.status;
}

function dateLabel(value?: string | null) {
  if (!value) return "Chưa ghi nhận";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}

function authorForm(record?: SchoolAdmissionNews): NewsForm {
  return record ? {
    title: record.title,
    summary: record.summary,
    body: record.body,
    year: record.year == null ? "" : String(record.year),
    sourceUrl: record.sourceUrl,
    sourceDate: record.sourceDate?.slice(0, 10) ?? "",
  } : blankForm();
}

function StatusTag({ record }: { record: SchoolAdmissionNews }) {
  const status = record.status === "published"
    ? { label: "Đang công khai", cls: "bg-emerald-50 text-emerald-700 ring-emerald-100" }
    : record.reviewStatus === "rejected"
      ? { label: "Cần chỉnh sửa", cls: "bg-rose-50 text-rose-700 ring-rose-100" }
      : record.reviewStatus === "approved"
        ? { label: "Đã duyệt · bản nháp", cls: "bg-sky-50 text-sky-700 ring-sky-100" }
        : { label: "Chờ duyệt", cls: "bg-amber-50 text-amber-800 ring-amber-100" };
  return <span data-testid={`status-news-${record.id}`} className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${status.cls}`}><span className="h-1.5 w-1.5 rounded-full bg-current" />{status.label}</span>;
}

export default function SchoolAdmissionNews() {
  const { userId, isLoaded, isSignedIn } = useClerkAuth();
  const access = useSchoolAdminSchool();
  const grants = useEducationAccessGrants();
  const membershipRoles = [...access.roles, ...(grants.data ?? []).filter(grant => grant.schoolId === access.schoolId).map(grant => grant.role)];
  const allowedRole = membershipRoles.some(role => ["SCHOOL_ADMIN", "ADMISSION_OFFICER"].includes(role));
  const actualPrincipal = !!userId && userId.startsWith("user_");
  const accessFailed = [access.error, grants.error].some(error => getStatus(error) === 401 || getStatus(error) === 403 || isSchoolNewsAuthFailure(error));
  const authorizedSchool = isLoaded && !!isSignedIn && actualPrincipal && access.isSuccess && grants.isSuccess && !accessFailed && allowedRole && access.schoolId > 0;
  const schoolId = authorizedSchool ? access.schoolId : 0;
  const { list, create, update, remove, terminalDenied, resumeAfterAccessCheck } = useSchoolAdmissionNews(schoolId, authorizedSchool);
  const [form, setForm] = useState<NewsForm | null>(null);
  const [editing, setEditing] = useState<SchoolAdmissionNews | null>(null);
  const [deleting, setDeleting] = useState<SchoolAdmissionNews | null>(null);
  const [filter, setFilter] = useState<Filter>("all");
  const [formError, setFormError] = useState("");
  const [notice, setNotice] = useState("");
  const [conflict, setConflict] = useState<SchoolAdmissionNews | null>(null);
  const [conflictMessage, setConflictMessage] = useState("");
  const scopeRef = useRef(`${userId ?? "guest"}:${schoolId}`);
  const scopeKey = `${userId ?? "guest"}:${schoolId}`;

  useLayoutEffect(() => {
    if (scopeRef.current !== scopeKey) {
      scopeRef.current = scopeKey;
      setForm(null);
      setEditing(null);
      setDeleting(null);
      setConflict(null);
      setConflictMessage("");
      setFormError("");
      setNotice("");
    }
  }, [scopeKey]);

  useLayoutEffect(() => {
    if (terminalDenied) {
      setForm(null);
      setEditing(null);
      setDeleting(null);
      setConflict(null);
      setConflictMessage("");
      setFormError("");
    }
  }, [terminalDenied]);

  const safeToRender = authorizedSchool && !terminalDenied && scopeRef.current === scopeKey && !isSchoolNewsAuthFailure(list.error);
  const records = safeToRender ? (list.data?.records ?? []) : [];
  const counts = useMemo(() => ({
    total: records.length,
    review: records.filter(record => record.reviewStatus === "pending").length,
    live: records.filter(record => record.status === "published").length,
  }), [records]);
  const visibleRecords = useMemo(() => records.filter(record => {
    if (filter === "pending") return record.reviewStatus === "pending";
    if (filter === "published") return record.status === "published";
    if (filter === "attention") return record.reviewStatus === "rejected" || record.autoReviewReport?.outcome === "manual_required";
    return true;
  }), [filter, records]);
  const busy = create.isPending || update.isPending;

  const openForm = (record?: SchoolAdmissionNews) => {
    setNotice("");
    setFormError("");
    setConflict(null);
    setConflictMessage("");
    setEditing(record ?? null);
    setForm(authorForm(record));
  };
  const closeForm = () => {
    if (busy) return;
    setForm(null);
    setEditing(null);
    setConflict(null);
    setConflictMessage("");
  };
  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!form || !authorizedSchool || !safeToRender) return;
    const title = form.title.trim();
    const summary = form.summary.trim();
    const body = form.body.trim();
    const sourceUrl = form.sourceUrl.trim();
    const sourceDate = form.sourceDate;
    if (!title || !summary || !body || !sourceUrl || !sourceDate) {
      setFormError("Cần điền đủ tiêu đề, tóm tắt, nội dung và thông tin nguồn.");
      return;
    }
    let parsedUrl: URL;
    try { parsedUrl = new URL(sourceUrl); } catch {
      setFormError("Đường dẫn nguồn chưa hợp lệ.");
      return;
    }
    if (!["https:", "http:"].includes(parsedUrl.protocol)) {
      setFormError("Nguồn phải là đường dẫn HTTPS hoặc HTTP.");
      return;
    }
    const year = form.year.trim() ? Number(form.year) : null;
    if (year !== null && (!Number.isInteger(year) || year < 2000 || year > 2100)) {
      setFormError("Năm tuyển sinh cần nằm trong khoảng 2000–2100.");
      return;
    }
    const input: SchoolAdmissionNewsInput = { title, summary, body, year, sourceUrl, sourceDate };
    setFormError("");
    setNotice("");
    const currentScope = scopeKey;
    try {
      if (editing) await update.mutateAsync({ id: editing.id, input, expectedVersion: editing.version });
      else await create.mutateAsync(input);
      if (scopeRef.current !== currentScope) return;
      setForm(null);
      setEditing(null);
      setConflict(null);
      setNotice(editing
        ? "Đã gửi bản cập nhật. Thay đổi sẽ được rà soát trước khi hiển thị."
        : "Đã gửi tin tuyển sinh. Hệ thống đang kiểm tra nguồn và chuyển nội dung đến bước duyệt.");
    } catch (error) {
      if (scopeRef.current !== currentScope) return;
      if ((error as { status?: number } | null)?.status === 409) {
        setConflictMessage(error instanceof Error ? error.message : "Nội dung đã đổi ở phiên khác.");
        const latest = await list.refetch();
        if (latest.data && scopeRef.current === currentScope) {
          const record = latest.data.records.find(item => item.id === editing?.id);
          setConflict(record ?? null);
        }
        setFormError("Bản tin đã được thay đổi ở nơi khác. Hãy tải phiên bản mới nhất bên dưới trước khi lưu tiếp.");
      } else {
        setFormError(error instanceof Error ? error.message : "Không thể lưu tin. Vui lòng thử lại.");
      }
    }
  };
  const confirmDelete = async () => {
    if (!deleting || !safeToRender) return;
    const target = deleting;
    const currentScope = scopeKey;
    try {
      await remove.mutateAsync({ id: target.id, expectedVersion: target.version });
      if (scopeRef.current !== currentScope) return;
      setDeleting(null);
      setNotice("Đã xóa bản tin khỏi danh sách của trường.");
    } catch (error) {
      if (scopeRef.current === currentScope) {
        setDeleting(null);
        setNotice(error instanceof Error ? error.message : "Không thể xóa tin tuyển sinh.");
      }
    }
  };

  const checkingAccess = !isLoaded || (isSignedIn && (!access.isSuccess && !access.isError || !grants.isSuccess && !grants.isError));
  const preview = !isSignedIn || !actualPrincipal;
  const schoolName = authorizedSchool ? access.school?.name : undefined;
  const retryAccess = async () => {
    const principal = userId;
    if (!principal || !actualPrincipal) return;
    const [schoolResult, grantsResult] = await Promise.all([access.refetch(), grants.refetch()]);
    if (userId !== principal || !schoolResult.isSuccess || !grantsResult.isSuccess) return;
    const school = schoolResult.data;
    const roles = [
      ...school.roles,
      ...grantsResult.data.filter(grant => grant.schoolId === school.schoolId).map(grant => grant.role),
    ];
    if (school.schoolId > 0 && roles.some(role => ["SCHOOL_ADMIN", "ADMISSION_OFFICER"].includes(role))) resumeAfterAccessCheck();
  };

  return (
    <SchoolAdminLayout>
      <div className="mx-auto max-w-6xl space-y-6 pb-10">
        <header className="relative overflow-hidden rounded-[1.75rem] bg-gradient-to-br from-[#221b48] via-[#352568] to-[#534184] px-6 py-7 text-white shadow-[0_20px_55px_-32px_rgba(49,37,98,.65)] sm:px-8 sm:py-9">
          <div className="pointer-events-none absolute -right-12 -top-24 h-72 w-72 rounded-full border border-white/10" />
          <div className="pointer-events-none absolute -right-2 -top-16 h-56 w-56 rounded-full border border-white/10" />
          <div className="relative flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
            <div className="max-w-2xl">
              <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.22em] text-violet-200"><span className="h-px w-7 bg-violet-200/70" />Cổng thông tin trường</p>
              <h1 className="mt-3 font-display text-3xl font-bold tracking-tight sm:text-[2.5rem]" data-testid="text-page-title">Tin tuyển sinh</h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-violet-100/80">Gửi thông báo chính thức từ trường. Mỗi tin đều đi kèm nguồn và ngày công bố để đội ngũ CareerConnect kiểm tra trước khi phát hành.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {authorizedSchool && <div className="rounded-xl border border-white/15 bg-white/10 px-3.5 py-2 text-xs font-semibold text-white/90">{schoolName || "Trường đã xác thực"}</div>}
              <Button onClick={() => openForm()} disabled={!authorizedSchool || !safeToRender} className="h-11 gap-2 rounded-xl bg-white px-4 font-semibold text-violet-950 shadow-sm hover:bg-violet-50 disabled:opacity-50" data-testid="button-new-news"><Plus className="h-4 w-4" />Soạn tin mới</Button>
            </div>
          </div>
          <div className="relative mt-7 grid grid-cols-3 gap-3 border-t border-white/15 pt-5 sm:max-w-lg sm:gap-8">
            {[{ label: "Tổng số tin", value: safeToRender ? counts.total : "—", icon: FileText }, { label: "Đang chờ duyệt", value: safeToRender ? counts.review : "—", icon: Clock3 }, { label: "Đang công khai", value: safeToRender ? counts.live : "—", icon: ShieldCheck }].map(({ label, value, icon: Icon }) => (
              <div key={label} data-testid={`metric-${label}`} className="flex items-center gap-2.5"><Icon className="hidden h-4 w-4 text-violet-200 sm:block" /><div><p className="text-xl font-bold leading-none">{value}</p><p className="mt-1.5 text-[10px] text-violet-100/70 sm:text-xs">{label}</p></div></div>
            ))}
          </div>
        </header>

        {checkingAccess && <div className="rounded-2xl border border-violet-100 bg-white p-5" data-testid="loading-school-access"><div className="h-4 w-52 animate-pulse rounded bg-violet-100" /><div className="mt-3 h-3 w-72 animate-pulse rounded bg-slate-100" /><p className="mt-4 text-xs text-slate-500">Đang xác nhận phiên Clerk và membership của trường…</p></div>}

        {!checkingAccess && preview && <section className="flex gap-4 rounded-2xl border border-violet-100 bg-[#f8f6ff] p-5 sm:p-6" data-testid="notice-guest-preview"><div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700"><LockKeyhole className="h-5 w-5" /></div><div><h2 className="font-bold text-slate-900">Bản xem trước của cổng trường</h2><p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">Đăng nhập bằng tài khoản Clerk đã được trường cấp quyền để tải danh sách tin riêng và gửi thông báo. Bản xem trước này không tạo hồ sơ mẫu, không đọc bản nháp và không cho phép gửi.</p><Link href="/sign-in" className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-violet-700 hover:text-violet-900" data-testid="link-sign-in-news">Đăng nhập tài khoản trường<ArrowUpRight className="h-4 w-4" /></Link></div></section>}

        {!checkingAccess && isSignedIn && actualPrincipal && !authorizedSchool && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5" data-testid="notice-school-access">
            <div className="flex gap-3"><AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" /><div className="min-w-0"><h2 className="font-bold text-amber-950">{accessFailed ? "Quyền truy cập không còn hợp lệ" : access.isError || grants.isError ? "Không xác định được trường của tài khoản" : "Chưa có membership tuyển sinh cho phiên này"}</h2><p className="mt-1 text-sm leading-6 text-amber-900/80">{accessFailed ? "Máy chủ từ chối phiên đăng nhập. Danh sách và bản nháp riêng đã bị ẩn; hãy đăng nhập lại hoặc thử tải quyền truy cập lần nữa." : "Chỉ tài khoản có membership được máy chủ xác nhận cho trường mới được xem và gửi tin tuyển sinh."}</p><Button variant="outline" size="sm" className="mt-3 border-amber-300 bg-white" onClick={() => void retryAccess()} data-testid="button-retry-school-access"><RefreshCw className="mr-1.5 h-3.5 w-3.5" />Thử xác nhận lại</Button></div></div>
          </section>
        )}
        {!checkingAccess && authorizedSchool && (terminalDenied || isSchoolNewsAuthFailure(list.error)) && <section className="rounded-2xl border border-rose-200 bg-rose-50 p-5" role="alert" data-testid="notice-news-access-denied"><div className="flex gap-3"><LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-rose-700" /><div><h2 className="font-bold text-rose-950">Quyền tin tuyển sinh cần được xác nhận lại</h2><p className="mt-1 text-sm leading-6 text-rose-900/80">Máy chủ từ chối một thao tác của phiên hiện tại. Danh sách riêng và biểu mẫu đã được ẩn ngay lập tức. Xác nhận lại quyền trường để tiếp tục.</p><Button variant="outline" size="sm" className="mt-3 border-rose-200 bg-white" onClick={() => void retryAccess()} data-testid="button-retry-news-access"><RefreshCw className="mr-1.5 h-3.5 w-3.5" />Xác nhận quyền rồi thử lại</Button></div></div></section>}

        {notice && <div className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50 px-4 py-3 text-sm text-emerald-800" role="status" data-testid="status-news-notice"><Check className="mt-0.5 h-4 w-4 shrink-0" />{notice}</div>}

        {form && safeToRender && (
          <form onSubmit={submit} className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm" data-testid="form-admission-news">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-5 sm:px-7">
              <div><p className="text-[10px] font-bold uppercase tracking-[.2em] text-violet-600">{editing ? "Cập nhật nội dung" : "Bản tin mới"}</p><h2 className="mt-1 font-display text-xl font-bold text-slate-900">{editing ? "Chỉnh sửa tin tuyển sinh" : "Soạn thông báo tuyển sinh"}</h2><p className="mt-1 text-xs text-slate-500">Nội dung được lưu riêng cho trường và gửi qua quy trình kiểm duyệt.</p></div>
              <button type="button" aria-label="Đóng biểu mẫu" onClick={closeForm} disabled={busy} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40" data-testid="button-close-news-form"><X className="h-5 w-5" /></button>
            </div>
            {editing?.status === "published" && <div className="mx-5 mt-5 flex gap-2.5 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-900 sm:mx-7"><AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /><p><strong>Tin này đang công khai.</strong> Bản sửa sẽ rút nội dung khỏi trạng thái hiện tại và cần được rà soát lại trước khi phát hành.</p></div>}
            {conflictMessage && <div className="mx-5 mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-950 sm:mx-7" role="alert" data-testid="status-version-conflict"><p className="font-bold">Xung đột phiên bản</p><p className="mt-1">{conflictMessage}</p>{conflict && <div className="mt-2 flex flex-wrap items-center gap-3"><span>Phiên mới nhất · phiên bản {conflict.version} · {dateLabel(conflict.updatedAt)}</span><button type="button" className="font-bold underline" onClick={() => { setEditing(conflict); setForm(authorForm(conflict)); setConflict(null); setConflictMessage(""); setFormError(""); }} data-testid="button-reload-latest-news">Tải phiên bản mới nhất vào biểu mẫu</button></div>}</div>}
            <div className="grid gap-5 p-5 sm:grid-cols-2 sm:p-7">
              <div className="rounded-xl border border-violet-100 bg-violet-50/70 px-3.5 py-3 text-xs leading-5 text-violet-950 sm:col-span-2"><p className="font-bold">Để hệ thống kiểm tra tự động, hãy gửi nguyên bản thông báo chính thức.</p><p className="mt-1 text-violet-900/80">Dùng tiêu đề gốc của nguồn, chọn đúng ngày đăng và dán toàn bộ nội dung gốc vào phần nội dung bên dưới. Nguồn cần nằm trên host chính thức đã được duyệt. PDF, bảng biểu, nội dung trích một phần hoặc host chưa được duyệt sẽ chuyển sang rà soát thủ công.</p></div>
              <label className="text-xs font-bold text-slate-700 sm:col-span-2">Tiêu đề nguồn / thông báo <span className="text-rose-600">*</span><Input required maxLength={200} className="mt-1.5 rounded-xl border-slate-200 px-3.5" value={form.title} onChange={event => setForm({ ...form, title: event.target.value })} placeholder="Dùng nguyên tiêu đề đăng trên trang chính thức" data-testid="input-news-title" /></label>
              <label className="text-xs font-bold text-slate-700 sm:col-span-2">Tóm tắt <span className="text-rose-600">*</span><textarea required maxLength={1000} rows={2} className={field} value={form.summary} onChange={event => setForm({ ...form, summary: event.target.value })} placeholder="Tóm tắt ngắn, bám sát nội dung thông báo." data-testid="input-news-summary" /><span className="mt-1 block text-[11px] font-normal text-slate-400">{form.summary.length}/1.000 ký tự</span></label>
              <label className="text-xs font-bold text-slate-700 sm:col-span-2">Toàn bộ nội dung gốc từ nguồn <span className="text-rose-600">*</span><textarea required maxLength={20000} rows={7} className={`${field} leading-6`} value={form.body} onChange={event => setForm({ ...form, body: event.target.value })} placeholder="Dán nguyên văn toàn bộ bài thông báo tuyển sinh từ trang trường. Không rút gọn, không chỉ dán đoạn trích." data-testid="input-news-body" /><span className="mt-1 block text-[11px] font-normal text-slate-400">Văn bản thuần · {form.body.length}/20.000 ký tự · Nội dung đầy đủ giúp kiểm tra nguồn tự động</span></label>
              <label className="text-xs font-bold text-slate-700">Năm tuyển sinh<input type="number" min={2000} max={2100} className={field} value={form.year} onChange={event => setForm({ ...form, year: event.target.value })} placeholder="Không bắt buộc" data-testid="input-news-year" /></label>
              <label className="text-xs font-bold text-slate-700">Ngày đăng nguồn <span className="text-rose-600">*</span><input required type="date" className={field} value={form.sourceDate} onChange={event => setForm({ ...form, sourceDate: event.target.value })} data-testid="input-news-source-date" /></label>
              <label className="text-xs font-bold text-slate-700 sm:col-span-2">Đường dẫn nguồn chính thức <span className="text-rose-600">*</span><div className="relative"><Link2 className="absolute left-3 top-3 h-4 w-4 text-slate-400" /><input required type="url" className={`${field} pl-9`} value={form.sourceUrl} onChange={event => setForm({ ...form, sourceUrl: event.target.value })} placeholder="https://tuyensinh.ten-truong.edu.vn/thong-bao" data-testid="input-news-source-url" /></div><span className="mt-1 block text-[11px] font-normal text-slate-400">Ưu tiên trang thông báo thuộc website chính thức của trường.</span></label>
              {formError && <div className="flex gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-xs text-rose-800 sm:col-span-2" role="alert" data-testid="status-news-form-error"><AlertCircle className="h-4 w-4 shrink-0" />{formError}</div>}
              <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:col-span-2 sm:flex-row sm:justify-end"><Button type="button" variant="outline" onClick={closeForm} disabled={busy} className="rounded-xl" data-testid="button-cancel-news">Hủy</Button><Button type="submit" disabled={busy || !safeToRender} className="gap-2 rounded-xl bg-violet-700 text-white hover:bg-violet-800" data-testid="button-submit-news"><Send className="h-4 w-4" />{busy ? "Đang gửi…" : editing ? "Gửi bản cập nhật duyệt" : "Gửi để kiểm duyệt"}</Button></div>
            </div>
          </form>
        )}

        {safeToRender && (
          <section className="rounded-3xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-4 border-b border-slate-100 px-5 py-5 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <div><div className="flex items-center gap-2"><Newspaper className="h-4 w-4 text-violet-600" /><h2 className="font-display text-lg font-bold text-slate-900">Tin của trường</h2></div><p className="mt-1 text-xs text-slate-500">{list.data?.records.length ?? 0} bản ghi · tự đồng bộ mỗi 5 giây</p></div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex rounded-xl bg-slate-100 p-1" aria-label="Lọc tin tuyển sinh">{([{ id: "all", label: "Tất cả" }, { id: "pending", label: "Chờ duyệt" }, { id: "published", label: "Đang công khai" }, { id: "attention", label: "Cần xử lý" }] as const).map(item => <button key={item.id} type="button" onClick={() => setFilter(item.id)} className={`rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition-colors ${filter === item.id ? "bg-white text-violet-800 shadow-sm" : "text-slate-500 hover:text-slate-800"}`} data-testid={`filter-news-${item.id}`}>{item.label}</button>)}</div>
                <Button variant="outline" size="sm" className="h-9 rounded-xl" onClick={() => list.refetch()} disabled={list.isFetching} data-testid="button-refresh-news"><RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${list.isFetching ? "animate-spin" : ""}`} />Làm mới</Button>
              </div>
            </div>
            <div className="p-4 sm:p-6">
              {list.isLoading && <div className="space-y-3" data-testid="loading-news-list">{[1, 2, 3].map(item => <div key={item} className="animate-pulse rounded-2xl border border-slate-100 p-4"><div className="h-4 w-1/2 rounded bg-slate-100" /><div className="mt-3 h-3 w-4/5 rounded bg-slate-100" /><div className="mt-4 h-3 w-1/3 rounded bg-slate-50" /></div>)}</div>}
              {list.isError && <div className="rounded-2xl border border-rose-100 bg-rose-50 p-5" role="alert" data-testid="error-news-list"><div className="flex gap-3"><AlertCircle className="h-5 w-5 shrink-0 text-rose-600" /><div><h3 className="font-bold text-rose-900">{isSchoolNewsAuthFailure(list.error) ? "Phiên này không còn quyền truy cập" : "Không tải được tin tuyển sinh"}</h3><p className="mt-1 text-sm text-rose-800">{isSchoolNewsAuthFailure(list.error) ? "Tin riêng đã được ẩn. Xác nhận lại membership hoặc đăng nhập lại để tiếp tục." : list.error instanceof Error ? list.error.message : "Vui lòng thử lại."}</p><Button variant="outline" size="sm" className="mt-3 border-rose-200 bg-white" onClick={() => list.refetch()} data-testid="button-retry-news"><RefreshCw className="mr-1.5 h-3.5 w-3.5" />Thử lại</Button></div></div></div>}
              {!list.isLoading && !list.isError && visibleRecords.length === 0 && <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/60 px-6 py-12 text-center" data-testid="empty-news-list"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700"><CalendarDays className="h-5 w-5" /></span><h3 className="mt-4 font-bold text-slate-800">{records.length ? "Không có tin phù hợp bộ lọc" : "Chưa có tin tuyển sinh nào"}</h3><p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">{records.length ? "Chọn một trạng thái khác để xem các tin còn lại." : "Bắt đầu bằng một thông báo có nguồn chính thức. Mọi bản gửi mới đều xuất hiện ở đây cùng trạng thái kiểm duyệt."}</p>{!records.length && <Button onClick={() => openForm()} className="mt-4 gap-2 rounded-xl bg-violet-700" data-testid="button-empty-new-news"><Plus className="h-4 w-4" />Soạn tin đầu tiên</Button>}</div>}
              {!list.isLoading && !list.isError && visibleRecords.length > 0 && <div className="space-y-3">{visibleRecords.map(record => (
                <article key={record.id} className="rounded-2xl border border-slate-200 p-4 transition-colors hover:border-violet-200 sm:p-5" data-testid={`card-news-${record.id}`}>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2"><StatusTag record={record} /><span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${record.verificationStatus === "verified" ? "bg-teal-50 text-teal-700" : "bg-slate-100 text-slate-600"}`}>{record.verificationStatus === "verified" ? "Đã xác minh" : "Chưa xác minh"}</span><span className="text-[11px] text-slate-400">{record.year ? `Mùa ${record.year} · ` : ""}Phiên bản {record.version}</span></div>
                      <h3 className="mt-3 font-display text-base font-bold leading-6 text-slate-900" data-testid={`text-news-title-${record.id}`}>{record.title}</h3>
                      <p className="mt-1.5 max-w-3xl whitespace-pre-line text-sm leading-6 text-slate-600">{record.summary}</p>
                      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px] text-slate-500"><span className="inline-flex items-center gap-1.5"><CalendarDays className="h-3.5 w-3.5" />Nguồn đăng {dateLabel(record.sourceDate)}</span><span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5" />Gửi lúc {dateLabel(record.submittedAt)}</span>{record.reviewMethod && <span>{record.reviewMethod === "automatic" ? "Rà soát tự động" : "Rà soát thủ công"}</span>}</div>
                      {record.autoReviewReport && <div className={`mt-3 rounded-xl px-3 py-2.5 text-xs leading-5 ${record.autoReviewReport.outcome === "approved" ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-900"}`} data-testid={`status-auto-review-${record.id}`}><strong>{record.autoReviewReport.outcome === "approved" ? "Kiểm tra tự động hoàn tất" : "Cần đội ngũ rà soát thủ công"}</strong><p className="mt-0.5">{record.autoReviewReport.message}</p><p className="mt-1 text-[10px] opacity-75">Đã kiểm tra {dateLabel(record.autoReviewReport.checkedAt)}</p>{record.autoReviewReport.reasonCodes.length > 0 && <p className="mt-1 font-medium">Lý do: {record.autoReviewReport.reasonCodes.join(" · ")}</p>}</div>}
                      {record.reviewStatus === "rejected" && <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs leading-5 text-rose-800">Tin cần chỉnh sửa theo kết quả rà soát. Cập nhật nội dung và gửi lại để được xem xét.</p>}
                    </div>
                    <div className="flex shrink-0 items-center gap-2 sm:pt-1"><a href={record.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:border-violet-200 hover:text-violet-800" data-testid={`link-news-source-${record.id}`}>Nguồn <ArrowUpRight className="h-3.5 w-3.5" /></a><Button variant="outline" size="sm" onClick={() => openForm(record)} disabled={!safeToRender} className="h-9 rounded-xl" data-testid={`button-edit-news-${record.id}`}>Chỉnh sửa</Button><Button variant="ghost" size="icon" onClick={() => setDeleting(record)} disabled={!safeToRender} className="h-9 w-9 rounded-xl text-slate-400 hover:bg-rose-50 hover:text-rose-700" aria-label={`Xóa ${record.title}`} data-testid={`button-delete-news-${record.id}`}><Trash2 className="h-4 w-4" /></Button></div>
                  </div>
                </article>
              ))}</div>}
            </div>
          </section>
        )}
      </div>

      {deleting && safeToRender && <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/45 p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !remove.isPending) setDeleting(null); }}><section role="alertdialog" aria-modal="true" aria-labelledby="delete-news-title" className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl" data-testid="dialog-delete-news"><div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-rose-50 text-rose-700"><Trash2 className="h-5 w-5" /></div><h2 id="delete-news-title" className="mt-4 text-lg font-bold text-slate-900">Xóa tin tuyển sinh?</h2><p className="mt-2 text-sm leading-6 text-slate-600">“{deleting.title}” sẽ bị xóa khỏi danh sách của trường. {deleting.status === "published" ? "Nội dung này đang công khai và sẽ không còn được trường quản lý tại đây." : "Thao tác này không thể hoàn tác."}</p><div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><Button variant="outline" disabled={remove.isPending} onClick={() => setDeleting(null)} className="rounded-xl" data-testid="button-cancel-delete-news">Giữ lại</Button><Button disabled={remove.isPending || !safeToRender} onClick={() => void confirmDelete()} className="gap-2 rounded-xl bg-rose-700 text-white hover:bg-rose-800" data-testid="button-confirm-delete-news"><Trash2 className="h-4 w-4" />{remove.isPending ? "Đang xóa…" : "Xóa tin"}</Button></div></section></div>}
    </SchoolAdminLayout>
  );
}