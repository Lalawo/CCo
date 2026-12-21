import { useState } from "react";
import { Search, Send } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { Empty, ErrorNote, PageTitle, Spinner, formatDate, inputClass } from "@/recruitment/shared";
import { useSchoolAdmissionActions, useStudentAccounts, type StudentAccountStatus } from "@/recruitment/admissions";

const TABS: { key: StudentAccountStatus; label: string; count: "total" | "notInvited" | "invited" | "activated" }[] = [
  { key: "all", label: "Tất cả", count: "total" },
  { key: "not_invited", label: "Chưa mời", count: "notInvited" },
  { key: "invited", label: "Đã mời, chưa kích hoạt", count: "invited" },
  { key: "activated", label: "Đã kích hoạt", count: "activated" },
];

/**
 * ADS-14: sinh viên trường đã tạo (nhập tay, nhập file hoặc từ nhập học) được mời kích hoạt tài khoản bằng email trường khai.
 * Đăng nhập bằng đúng email đó thì hồ sơ tự nối và học vấn được xác nhận sẵn, dùng ngay cho đăng ký thực tập.
 */
export default function StudentAccountsPage() {
  return <SchoolAdminLayout><Content /></SchoolAdminLayout>;
}

function Content() {
  const { schoolId, isSignedIn, isPending } = useSchoolAdminSchool();
  const [status, setStatus] = useState<StudentAccountStatus>("not_invited");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<number[]>([]);
  const accounts = useStudentAccounts(schoolId ?? null, { status, q: q.trim() || undefined, page });
  const { invite } = useSchoolAdmissionActions(schoolId ?? null);
  const { toast } = useToast();

  if (!isSignedIn) return <Empty title="Đăng nhập bằng tài khoản quản trị trường để quản lý tài khoản sinh viên" />;
  if (isPending) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" />;
  const counts = accounts.data?.counts;
  const send = (body: { studentIds?: number[]; allNotInvited?: boolean }) => invite.mutate(body, {
    onSuccess: (r) => {
      setSelected([]);
      const mail = r.delivery.sent ? `${r.delivery.sent} email đã gửi.` : r.delivery.not_configured ? "Máy chủ chưa cấu hình gửi email; lời mời được ghi nhận, sinh viên vẫn kích hoạt được khi đăng ký bằng email trường." : "";
      toast({ title: `Đã mời ${r.invited} sinh viên`, description: [mail, r.skippedRecent ? `${r.skippedRecent} sinh viên vừa được mời trong 3 ngày nên bỏ qua.` : ""].filter(Boolean).join(" ") || undefined });
    },
    onError: (e) => toast({ title: "Không gửi được lời mời", description: (e as Error).message, variant: "destructive" }),
  });

  return (
    <div className="mx-auto max-w-5xl">
      <PageTitle title="Kích hoạt tài khoản sinh viên" subtitle="Mời sinh viên đăng ký bằng email trường đã khai. Khi đăng ký, hồ sơ tự nối với trường và học vấn được xác nhận sẵn."
        actions={<Button size="sm" disabled={!counts?.notInvited || invite.isPending} onClick={() => send({ allNotInvited: true })}><Send className="mr-1.5 h-4 w-4" />Mời tất cả sinh viên chưa mời ({counts?.notInvited ?? 0})</Button>} />
      {counts && counts.total > 0 && (
        <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex justify-between text-sm"><span className="font-medium text-slate-700">Đã kích hoạt {counts.activated}/{counts.total}</span><span className="text-slate-500">{Math.round((counts.activated / counts.total) * 100)}%</span></div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full bg-emerald-500" style={{ width: `${(counts.activated / counts.total) * 100}%` }} /></div>
        </div>
      )}
      <div role="tablist" className="mb-4 flex flex-wrap gap-1 border-b border-[#e6e8ed]">
        {TABS.map((t) => (
          <button key={t.key} role="tab" aria-selected={status === t.key} onClick={() => { setStatus(t.key); setPage(1); setSelected([]); }}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-semibold ${status === t.key ? "border-[#bd1e46] text-[#bd1e46]" : "border-transparent text-[#667085] hover:text-[#141d2f]"}`}>
            {t.label}<span className="ml-1.5 rounded-full bg-slate-100 px-1.5 py-0.5 text-[11px] text-slate-600">{counts?.[t.count] ?? 0}</span>
          </button>
        ))}
      </div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <label className="relative block w-full max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input aria-label="Tìm sinh viên" className={`${inputClass} pl-9`} placeholder="Tìm theo tên, MSSV, email" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
        </label>
        {selected.length > 0 && <Button size="sm" variant="outline" disabled={invite.isPending} onClick={() => send({ studentIds: selected })}><Send className="mr-1.5 h-4 w-4" />Mời {selected.length} sinh viên đã chọn</Button>}
      </div>
      {accounts.isLoading ? <Spinner /> : accounts.isError ? <ErrorNote error={accounts.error} onRetry={() => accounts.refetch()} /> : !accounts.data?.items.length ? (
        <Empty title="Không có sinh viên nào" hint="Sinh viên tạo ở “Sinh viên đào tạo” hoặc từ nhập học sẽ hiện ở đây." />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full min-w-[680px] text-sm">
            <thead><tr className="border-b bg-slate-50 text-left text-xs text-slate-500">
              <th className="w-10 px-3 py-2"><input type="checkbox" aria-label="Chọn tất cả" checked={accounts.data.items.filter((s) => !s.activated).every((s) => selected.includes(s.id)) && selected.length > 0}
                onChange={(e) => setSelected(e.target.checked ? accounts.data!.items.filter((s) => !s.activated).map((s) => s.id) : [])} /></th>
              <th className="py-2">MSSV</th><th>Họ tên</th><th>Email trường khai</th><th>Ngành</th><th>Trạng thái</th>
            </tr></thead>
            <tbody>
              {accounts.data.items.map((s) => (
                <tr key={s.id} className="border-b last:border-0">
                  <td className="px-3 py-2">{!s.activated && <input type="checkbox" aria-label={`Chọn ${s.fullName}`} checked={selected.includes(s.id)} onChange={(e) => setSelected(e.target.checked ? [...selected, s.id] : selected.filter((id) => id !== s.id))} />}</td>
                  <td className="py-2 font-mono text-xs">{s.studentCode}</td>
                  <td className="font-medium text-slate-800">{s.fullName}</td>
                  <td className="text-slate-600">{s.email}</td>
                  <td className="text-slate-600">{s.major}</td>
                  <td>{s.activated ? <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-xs text-emerald-700">Đã kích hoạt</span>
                    : s.inviteSentAt ? <span className="rounded-full bg-amber-50 px-2 py-0.5 text-xs text-amber-700">Đã mời {formatDate(s.inviteSentAt)}</span>
                    : <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">Chưa mời</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {accounts.data && (accounts.data.items.length === accounts.data.pageSize || page > 1) && (
        <div className="mt-4 flex justify-center gap-2">
          <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Trang trước</Button>
          <Button size="sm" variant="outline" disabled={accounts.data.items.length < accounts.data.pageSize} onClick={() => setPage(page + 1)}>Trang sau</Button>
        </div>
      )}
    </div>
  );
}
