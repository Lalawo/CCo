import { useState } from "react";
import { UserPlus } from "lucide-react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useDepartments, useEmployerActions, useMembers, type Member } from "../api";
import { ErrorNote, Field, PageTitle, Spinner, formatDate, initials, inputClass } from "../shared";
import { ROLE_LABEL, canAdmin, useCompany } from "./company";
import { ImportantEmailSetting } from "../workflows";
import { NotificationList } from "../candidate/Notifications";

const ROLE_HINT: Record<string, string> = { ADMIN: "Toàn quyền, trừ chuyển quyền sở hữu", RECRUITER: "Tạo, sửa tin và xử lý hồ sơ", HIRING_MANAGER: "Xem, đánh giá, chuyển bước hồ sơ", VIEWER: "Chỉ xem tin và hồ sơ" };

export function EmployerNotifications() {
  return <EmployerAdminLayout><NotificationList /><ImportantEmailSetting audience="owner" /></EmployerAdminLayout>;
}

export default function EmployerTeam() {
  return <EmployerAdminLayout><Content /></EmployerAdminLayout>;
}

function Content() {
  const company = useCompany();
  const members = useMembers(company.companyId);
  const actions = useEmployerActions(company.companyId);
  const { toast } = useToast();
  const [form, setForm] = useState({ email: "", fullName: "", role: "RECRUITER" });
  const admin = canAdmin(company.role);

  function invite(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email) || form.fullName.trim().length < 2) { toast({ title: "Nhập họ tên và email hợp lệ", variant: "destructive" }); return; }
    actions.invite.mutate(form, {
      onSuccess: () => { setForm({ email: "", fullName: "", role: "RECRUITER" }); toast({ title: "Đã thêm thành viên", description: "Người được mời đăng nhập bằng đúng email này (đã xác minh) để truy cập." }); },
      onError: (err) => toast({ title: "Không thêm được thành viên", description: err.message, variant: "destructive" }),
    });
  }

  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title="Nhóm tuyển dụng" subtitle="Mỗi thành viên chỉ làm được những việc đúng với vai trò của mình." />
      {admin && (
        <form onSubmit={invite} className="mb-5 grid gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:grid-cols-[1fr_1fr_220px_auto]">
          <Field label="Họ tên" required><input className={inputClass} value={form.fullName} maxLength={120} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></Field>
          <Field label="Email đăng nhập" required><input type="email" className={inputClass} value={form.email} maxLength={200} onChange={(e) => setForm({ ...form, email: e.target.value })} /></Field>
          <Field label="Vai trò" hint={ROLE_HINT[form.role]}><select className={inputClass} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{Object.keys(ROLE_HINT).map((r) => <option key={r} value={r}>{ROLE_LABEL[r]}</option>)}</select></Field>
          <div className="flex items-start pt-6"><Button type="submit" disabled={actions.invite.isPending}><UserPlus className="mr-1.5 h-4 w-4" />Thêm</Button></div>
        </form>
      )}
      {members.isLoading ? <Spinner /> : members.isError ? <ErrorNote error={members.error} onRetry={() => members.refetch()} /> : (
        <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {members.data?.map((m) => (
            <li key={m.id} className="flex flex-wrap items-center gap-3 p-4">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-[#fdf0f3] text-sm font-bold text-[#bd1e46]">{initials(m.fullName)}</span>
              <div className="min-w-0 flex-1"><p className="font-semibold text-slate-900">{m.fullName}</p><p className="truncate text-sm text-slate-500">{m.email} · thêm ngày {formatDate(m.createdAt)}</p></div>
              {!m.joined && <Badge variant="outline">Chưa đăng nhập lần đầu</Badge>}
              <Badge variant="secondary">{ROLE_LABEL[m.role] ?? m.role}</Badge>
              {admin && m.role !== "OWNER" && <Button variant="ghost" size="sm" className="text-red-600" onClick={() => window.confirm(`Gỡ ${m.fullName} khỏi nhóm tuyển dụng?`) && actions.removeMember.mutate(m.id, { onError: (e) => toast({ title: "Không gỡ được thành viên", description: e.message, variant: "destructive" }) })}>Gỡ</Button>}
              {m.role === "HIRING_MANAGER" && <DepartmentLimit member={m} companyId={company.companyId} editable={admin} />}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Which departments' figures a hiring manager sees in the reports. Nothing ticked means the whole company. */
function DepartmentLimit({ member, companyId, editable }: { member: Member; companyId: number; editable: boolean }) {
  const departments = useDepartments(companyId);
  const actions = useEmployerActions(companyId);
  const { toast } = useToast();
  const [draft, setDraft] = useState<number[] | null>(null);
  const names = departments.data?.filter((d) => member.departmentIds.includes(d.id)).map((d) => d.name).join(", ");
  const save = () => actions.setMemberDepartments.mutate({ id: member.id, departmentIds: draft! }, {
    onSuccess: () => { setDraft(null); toast({ title: "Đã lưu phạm vi xem thống kê" }); }, onError: (e) => toast({ title: "Không lưu được", description: e.message, variant: "destructive" }),
  });
  return (
    <div className="w-full text-sm text-slate-600 sm:pl-[52px]">
      <span>Xem thống kê của: <b className="font-semibold text-slate-800">{member.departmentIds.length ? names || "phòng ban được chọn" : "cả doanh nghiệp"}</b></span>
      {editable && !draft && !!departments.data?.length && <button type="button" className="ml-2 font-semibold text-[#bd1e46] hover:underline" onClick={() => setDraft(member.departmentIds)}>Đổi phạm vi</button>}
      {editable && !departments.data?.length && <span className="block text-xs text-slate-500">Nhập phòng ban khi đăng tin để giới hạn theo phòng ban.</span>}
      {draft && (
        <fieldset className="mt-2 rounded-xl bg-slate-50 p-3"><legend className="sr-only">Phòng ban {member.fullName} được xem thống kê</legend>
          <div className="flex flex-wrap gap-x-4 gap-y-2">{departments.data?.map((d) => <label key={d.id} className="inline-flex items-center gap-2 text-slate-800"><input type="checkbox" checked={draft.includes(d.id)} onChange={(e) => setDraft(e.target.checked ? [...draft, d.id] : draft.filter((id) => id !== d.id))} />{d.name}</label>)}</div>
          <p className="mt-2 text-xs text-slate-500">Không chọn phòng ban nào thì xem được cả doanh nghiệp. Chỉ áp dụng cho trang thống kê.</p>
          <div className="mt-2 flex gap-2"><Button type="button" size="sm" disabled={actions.setMemberDepartments.isPending} onClick={save}>Lưu</Button><Button type="button" size="sm" variant="ghost" onClick={() => setDraft(null)}>Hủy</Button></div>
        </fieldset>
      )}
    </div>
  );
}
