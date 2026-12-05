import { useMemo, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import SchoolAccessGate from "@/components/school-admin/SchoolAccessGate";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { educationJson } from "@/hooks/use-education-catalog";
import { AlertCircle, CheckCircle2, ClipboardList, FilePlus2, RefreshCw, ShieldAlert, Users } from "lucide-react";

type Report = { cycles: number; candidates: number; admitted: number; enrolled: number; students: number; nullQuotas: number };
type Student = { id: number; studentCode: string; fullName: string };
type Tuition = { id: number; academicYear: number; semester: string; amount: string | number; paidAmount: string | number; status: string; dueDate?: string | null };
type Status = { id: number; newStatus: string; reason?: string | null; effectiveAt?: string | null };
type Audit = { entityType: string; entityId: string; action: string; createdAt: string; actorUserId: string };
type Tab = "overview" | "finance" | "audit";

const selectClass = "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100";
const inputClass = "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-100";
const card = "rounded-3xl border border-slate-200 bg-white p-5 shadow-sm";
const label = "mb-1.5 block text-[11px] font-bold uppercase tracking-[.12em] text-slate-500";
function err(e: unknown) { return e instanceof Error ? e.message : "Không thể hoàn tất yêu cầu."; }
function restricted(e: unknown) { return /401|403|đăng nhập|quyền/i.test(err(e)); }
function useEdu<T>(schoolId: number, key: string, path: string, enabled = true) {
  return useQuery({ queryKey: ["education", schoolId, "governance", key], queryFn: () => educationJson<T>(path), enabled: schoolId > 0 && enabled });
}
function useWrite(schoolId: number, path: string) {
  const client = useQueryClient();
  return useMutation({ mutationFn: (body: Record<string, unknown>) => educationJson<unknown>(path, { method: "POST", body: JSON.stringify(body) }), onSuccess: () => client.invalidateQueries({ queryKey: ["education", schoolId] }) });
}
function QueryError({ error, retry }: { error: unknown; retry: () => unknown }) {
  return <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800"><div className="flex gap-2"><AlertCircle className="h-5 w-5 shrink-0" /><div><b>{restricted(error) ? "Bạn chưa được cấp quyền truy cập" : "Không tải được dữ liệu"}</b><p className="mt-1">{err(error)}</p><button className="mt-3 inline-flex items-center gap-1 font-semibold underline" onClick={() => retry()}><RefreshCw className="h-3.5 w-3.5" />Thử lại</button></div></div></div>;
}
function Skeleton() { return <div className="space-y-3"><div className="h-16 animate-pulse rounded-2xl bg-slate-100" /><div className="h-32 animate-pulse rounded-2xl bg-slate-100" /></div>; }

export default function EducationGovernance() {
  const access = useSchoolAdminSchool();
  const schoolId = access.schoolId;
  const [tab, setTab] = useState<Tab>(() => {
    const view = new URLSearchParams(window.location.search).get("view");
    return view === "finance" || view === "audit" ? view : "overview";
  });
  const [studentId, setStudentId] = useState(0);
  const report = useEdu<Report>(schoolId, "report", `/schools/${schoolId}/report`);
  const students = useEdu<Student[]>(schoolId, "students", `/schools/${schoolId}/students`);
  const tuition = useEdu<Tuition[]>(schoolId, "tuition", `/schools/${schoolId}/students/${studentId}/tuition`, !!studentId);
  const statuses = useEdu<Status[]>(schoolId, "statuses", `/schools/${schoolId}/students/${studentId}/status-history`, !!studentId);
  const auditAllowed = access.roles.some(role => ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"].includes(role));
  const audit = useEdu<Audit[]>(schoolId, "audit", `/schools/${schoolId}/audit`, auditAllowed);
  const finance = access.roles.some(role => ["FINANCE_OFFICER", "SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"].includes(role));
  const academic = access.roles.some(role => ["ACADEMIC_OFFICER", "SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"].includes(role));
  const [notice, setNotice] = useState("");
  const [tuitionForm, setTuitionForm] = useState({ academicYear: String(new Date().getFullYear()), semester: "1", amount: "", paidAmount: "0", status: "unpaid", dueDate: "" });
  const [statusForm, setStatusForm] = useState({ newStatus: "", reason: "" });
  const addTuition = useWrite(schoolId, `/schools/${schoolId}/students/${studentId}/tuition`);
  const addStatus = useWrite(schoolId, `/schools/${schoolId}/students/${studentId}/status-history`);
  const selected = useMemo(() => (students.data ?? []).find(s => s.id === studentId), [students.data, studentId]);
  const submitTuition = async (e: FormEvent) => { e.preventDefault(); setNotice(""); const amount = Number(tuitionForm.amount); const paid = Number(tuitionForm.paidAmount); if (!Number.isFinite(amount) || amount < 0 || !Number.isFinite(paid) || paid < 0 || paid > amount) { setNotice("Số tiền phải hợp lệ và đã nộp không được vượt số tiền phải thu."); return; } try { await addTuition.mutateAsync({ academicYear: Number(tuitionForm.academicYear), semester: tuitionForm.semester, amount, paidAmount: paid, status: tuitionForm.status, ...(tuitionForm.dueDate ? { dueDate: tuitionForm.dueDate } : {}) }); setTuitionForm({ ...tuitionForm, amount: "", paidAmount: "0" }); setNotice("Đã ghi nhận khoản học phí."); } catch (e) { setNotice(err(e)); } };
  const submitStatus = async (e: FormEvent) => { e.preventDefault(); if (!statusForm.newStatus.trim()) { setNotice("Vui lòng nhập trạng thái mới."); return; } try { await addStatus.mutateAsync({ newStatus: statusForm.newStatus.trim(), ...(statusForm.reason.trim() ? { reason: statusForm.reason.trim() } : {}) }); setStatusForm({ newStatus: "", reason: "" }); setNotice("Đã ghi nhận thay đổi trạng thái."); } catch (e) { setNotice(err(e)); } };

  if (!schoolId) return <SchoolAdminLayout><div className="py-10"><SchoolAccessGate access={access} /></div></SchoolAdminLayout>;
  return <SchoolAdminLayout><main className="mx-auto max-w-7xl space-y-6">
    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-violet-500">Trường / Điều hành</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Điều hành giáo dục</h1><p className="mt-1 text-sm text-slate-500">Theo dõi tuyển sinh, học phí và thay đổi hồ sơ của trường bạn.</p></div><div className="rounded-xl border border-violet-100 bg-white px-4 py-3 text-sm font-semibold text-violet-800">{access.school?.name}</div></header>
      <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900"><ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" /><p><b>{access.school?.name}</b> · Dữ liệu hiển thị theo quyền <b>{access.roles.join(", ")}</b>. Chỉ số thiếu dữ liệu không phải kết quả đã xác minh.</p></div>
      <nav className="grid grid-cols-1 gap-2 sm:grid-cols-3">{([["overview", "Tổng hợp", ClipboardList], ["finance", "Học phí & trạng thái", Users], ["audit", "Lịch sử", CheckCircle2]] as const).map(([key, text, Icon]) => <button key={key} onClick={() => setTab(key)} className={`flex items-center gap-2 rounded-2xl px-4 py-3 text-left text-sm font-semibold ${tab === key ? "bg-violet-600 text-white shadow-lg shadow-violet-200" : "bg-white text-slate-600 ring-1 ring-slate-200"}`}><Icon className="h-4 w-4" />{text}</button>)}</nav>
      {notice && <div className="rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm text-violet-800">{notice}</div>}
      {tab === "overview" && <Overview report={report} />}
      {tab === "finance" && <Finance students={students} selected={selected} studentId={studentId} setStudentId={setStudentId} tuition={tuition} statuses={statuses} finance={finance} academic={academic} tuitionForm={tuitionForm} setTuitionForm={setTuitionForm} statusForm={statusForm} setStatusForm={setStatusForm} submitTuition={submitTuition} submitStatus={submitStatus} pending={addTuition.isPending || addStatus.isPending} />}
      {tab === "audit" && <AuditPanel query={audit} allowed={auditAllowed} />}
  </main></SchoolAdminLayout>;
}

function Overview({ report }: { report: ReturnType<typeof useEdu<Report>> }) {
  if (report.isLoading) return <Skeleton />; if (report.isError) return <QueryError error={report.error} retry={report.refetch} />; const d = report.data; if (!d) return null;
  const items = [["cycles", "Chu kỳ tuyển sinh"], ["candidates", "Ứng viên"], ["admitted", "Đã trúng tuyển"], ["enrolled", "Đã ghi danh"], ["students", "Sinh viên"], ["nullQuotas", "Chỉ tiêu chưa công bố"]];
  return <section className="space-y-5"><div className="grid grid-cols-2 gap-3 lg:grid-cols-3">{items.map(([key, text]) => <div className={`${card} ${key === "nullQuotas" ? "border-amber-200 bg-amber-50/60" : ""}`} key={key}><p className="text-sm text-slate-500">{text}</p><p className="mt-2 text-3xl font-bold text-slate-900">{d[key as keyof Report]}</p>{key === "nullQuotas" && <p className="mt-1 text-xs text-amber-700">Thiếu hoặc chưa công bố</p>}</div>)}</div><div className="rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-600">Các số liệu là số bản ghi từ báo cáo trường. Không suy diễn chỉ tiêu null thành chỉ tiêu bằng không.</div></section>;
}

function Finance({ students, selected, studentId, setStudentId, tuition, statuses, finance, academic, tuitionForm, setTuitionForm, statusForm, setStatusForm, submitTuition, submitStatus, pending }: any) {
  const [search, setSearch] = useState("");
  const visibleStudents = (students.data ?? []).filter((s: Student) => !search.trim() || `${s.fullName} ${s.studentCode}`.toLowerCase().includes(search.trim().toLowerCase()));
  return <section className="grid gap-5 lg:grid-cols-[280px_1fr]"><div className={card}><div className="flex items-center justify-between"><h2 className="font-bold text-slate-900">Sinh viên</h2><Users className="h-4 w-4 text-violet-500" /></div><input className={`${inputClass} mt-4`} placeholder="Tìm theo mã hoặc tên" value={search} onChange={e => setSearch(e.target.value)} /><div className="mt-3 max-h-[470px] space-y-1 overflow-auto">{students.isLoading ? <Skeleton /> : students.isError ? <QueryError error={students.error} retry={students.refetch} /> : visibleStudents.map((s: Student) => <button key={s.id} onClick={() => setStudentId(s.id)} className={`w-full rounded-xl px-3 py-2 text-left ${studentId === s.id ? "bg-violet-50 text-violet-800" : "hover:bg-slate-50"}`}><b className="block text-sm">{s.fullName}</b><span className="font-mono text-xs text-slate-500">{s.studentCode}</span></button>)}</div></div>
    <div className="space-y-5">{!selected ? <div className={`${card} text-sm text-slate-500`}>Chọn sinh viên để xem học phí và lịch sử trạng thái.</div> : <><div><h2 className="text-xl font-bold text-slate-900">{selected.fullName}</h2><p className="text-sm text-slate-500">{selected.studentCode}</p></div><div className="grid gap-5 xl:grid-cols-2"><div className={card}><h3 className="font-bold">Học phí</h3>{tuition.isError ? <QueryError error={tuition.error} retry={tuition.refetch} /> : <div className="mt-3 space-y-2">{(tuition.data ?? []).map((x: Tuition) => <div key={x.id} className="rounded-xl bg-slate-50 p-3 text-sm"><div className="flex justify-between font-semibold"><span>{x.academicYear} · Học kỳ {x.semester}</span><span>{x.status}</span></div><p className="mt-1 text-slate-500">{Number(x.paidAmount).toLocaleString("vi-VN")} / {Number(x.amount).toLocaleString("vi-VN")} đồng</p></div>)}{!tuition.isLoading && !(tuition.data ?? []).length && <p className="text-sm text-slate-400">Chưa có bản ghi học phí.</p>}</div>}{finance && <form onSubmit={submitTuition} className="mt-4 space-y-3 border-t pt-4"><p className="flex items-center gap-2 text-sm font-semibold"><FilePlus2 className="h-4 w-4 text-violet-500" />Ghi nhận học phí</p><div className="grid grid-cols-2 gap-2"><input className={inputClass} type="number" min="2000" placeholder="Năm học" value={tuitionForm.academicYear} onChange={e => setTuitionForm({ ...tuitionForm, academicYear: e.target.value })} required /><input className={inputClass} placeholder="Học kỳ" value={tuitionForm.semester} onChange={e => setTuitionForm({ ...tuitionForm, semester: e.target.value })} required /><input className={inputClass} type="number" min="0" placeholder="Số tiền" value={tuitionForm.amount} onChange={e => setTuitionForm({ ...tuitionForm, amount: e.target.value })} required /><input className={inputClass} type="number" min="0" placeholder="Đã nộp" value={tuitionForm.paidAmount} onChange={e => setTuitionForm({ ...tuitionForm, paidAmount: e.target.value })} required /></div><select className={selectClass} value={tuitionForm.status} onChange={e => setTuitionForm({ ...tuitionForm, status: e.target.value })}><option value="unpaid">Chưa thanh toán</option><option value="partial">Thanh toán một phần</option><option value="paid">Đã thanh toán</option></select><input className={inputClass} type="date" value={tuitionForm.dueDate} onChange={e => setTuitionForm({ ...tuitionForm, dueDate: e.target.value })} /><button className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" disabled={pending}>Lưu khoản học phí</button></form>}</div>
      <div className={card}><h3 className="font-bold">Trạng thái học tập</h3><div className="mt-3 space-y-2">{(statuses.data ?? []).map((x: Status) => <div key={x.id} className="rounded-xl bg-slate-50 p-3 text-sm"><b>{x.newStatus}</b><p className="text-xs text-slate-500">{x.effectiveAt ? new Date(x.effectiveAt).toLocaleString("vi-VN") : "Chưa có thời điểm"}{x.reason ? ` · ${x.reason}` : ""}</p></div>)}{!statuses.isLoading && !(statuses.data ?? []).length && <p className="text-sm text-slate-400">Chưa có lịch sử trạng thái.</p>}</div>{academic && <form onSubmit={submitStatus} className="mt-4 space-y-3 border-t pt-4"><input className={inputClass} placeholder="Trạng thái mới" value={statusForm.newStatus} onChange={e => setStatusForm({ ...statusForm, newStatus: e.target.value })} required /><textarea className="min-h-20 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-violet-400" placeholder="Lý do (không bắt buộc)" value={statusForm.reason} onChange={e => setStatusForm({ ...statusForm, reason: e.target.value })} /><button className="rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50" disabled={pending}>Lưu trạng thái</button></form>}</div></div></>}</div></section>;
}

function AuditPanel({ query, allowed }: { query: ReturnType<typeof useEdu<Audit[]>>; allowed: boolean }) {
  if (!allowed) return <div className={`${card} flex items-center gap-3 text-sm text-slate-600`}><ShieldAlert className="text-amber-500" />Lịch sử chỉ dành cho SCHOOL_ADMIN, SYSTEM_ADMIN hoặc SUPER_ADMIN.</div>;
  if (query.isLoading) return <Skeleton />; if (query.isError) return <QueryError error={query.error} retry={query.refetch} />;
  return <div className={`${card} overflow-x-auto`}><h2 className="font-bold">Nhật ký thay đổi</h2><table className="mt-4 w-full min-w-[700px] text-left text-sm"><thead className="border-b text-xs uppercase tracking-wide text-slate-400"><tr><th className="pb-3">Thời điểm</th><th className="pb-3">Đối tượng</th><th className="pb-3">Hành động</th><th className="pb-3">Người thực hiện</th></tr></thead><tbody className="divide-y">{(query.data ?? []).map((x, i) => <tr key={`${x.entityId}-${i}`}><td className="py-3 text-slate-500">{new Date(x.createdAt).toLocaleString("vi-VN")}</td><td className="py-3">{x.entityType} · {x.entityId}</td><td className="py-3 font-medium text-violet-700">{x.action}</td><td className="py-3 font-mono text-xs text-slate-500">{x.actorUserId}</td></tr>)}</tbody></table>{!(query.data ?? []).length && <p className="py-8 text-center text-sm text-slate-400">Chưa có bản ghi lịch sử.</p>}</div>;
}