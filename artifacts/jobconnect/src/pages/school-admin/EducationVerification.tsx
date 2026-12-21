import { useState } from "react";
import { BadgeCheck, Check, Search, ShieldQuestion, X } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { useEducationVerifications, useVerificationActions, type EducationVerification, type VerificationStatus } from "@/recruitment/api";
import { Empty, ErrorNote, PageTitle, Spinner, formatDate, inputClass } from "@/recruitment/shared";

const TABS: [VerificationStatus, string][] = [["unverified", "Chờ xác nhận"], ["verified", "Đã xác nhận"], ["rejected", "Không xác nhận"]];
const REASONS = [
  "Không tìm thấy sinh viên trong dữ liệu đào tạo",
  "Ngành học không khớp với hồ sơ của trường",
  "Năm nhập học hoặc tốt nghiệp không khớp",
  "Điểm trung bình khai báo không đúng",
];

/**
 * Xác thực học vấn (CAN-14): candidates name this school in their profile; the school confirms or declines.
 * A confirmed row becomes read-only for the candidate and shows "Trường xác nhận" to employers.
 */
export default function EducationVerificationPage() {
  return <SchoolAdminLayout><Content /></SchoolAdminLayout>;
}

function Content() {
  const { schoolId, isSignedIn, isPending } = useSchoolAdminSchool();
  const [status, setStatus] = useState<VerificationStatus>("unverified");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const list = useEducationVerifications(schoolId, { status, q: term || undefined });

  if (!isSignedIn) return <Empty title="Đăng nhập bằng tài khoản quản trị trường để xác thực học vấn" />;
  if (isPending) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" hint="Liên hệ quản trị nền tảng để được cấp quyền quản trị trường." />;

  const counts = list.data?.counts;
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Xác thực học vấn" subtitle="Sinh viên và cựu sinh viên khai báo học tại trường. Xác nhận giúp hồ sơ của họ được nhà tuyển dụng tin cậy hơn." />

      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        {TABS.map(([key, label]) => (
          <button key={key} type="button" onClick={() => setStatus(key)} aria-pressed={status === key}
            className={`rounded-2xl border p-4 text-left transition-colors ${status === key ? "border-[#c51e4b] bg-white shadow-sm ring-2 ring-[#c51e4b]/15" : "border-[#e6e8ed] bg-white hover:border-slate-300"}`}>
            <p className="text-xs font-medium text-[#667085]">{label}</p>
            <p className="mt-1 font-display text-2xl font-bold text-[#141d2f]">{counts ? counts[key] : "–"}</p>
          </button>
        ))}
      </div>

      <form className="mb-4 flex max-w-md gap-2" onSubmit={(e) => { e.preventDefault(); setTerm(q.trim()); }}>
        <label className="relative flex-1">
          <span className="sr-only">Tìm theo tên, email hoặc ngành</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input className={`${inputClass} pl-9`} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tên, email hoặc ngành học" />
        </label>
        <Button type="submit" variant="outline">Tìm</Button>
      </form>

      {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data?.items.length ? (
        <Empty title={status === "unverified" ? "Không có yêu cầu nào đang chờ" : "Chưa có mục nào"} hint={status === "unverified" ? "Yêu cầu xuất hiện khi sinh viên chọn trường trong mục Học vấn của hồ sơ." : undefined} />
      ) : (
        <ul className="space-y-3">
          {list.data.items.map((row) => <Row key={row.id} row={row} schoolId={schoolId} />)}
        </ul>
      )}

      <aside className="mt-6 rounded-2xl border border-[#e6e8ed] bg-white p-4 text-sm text-[#667085]">
        <p className="flex items-center gap-2 font-semibold text-[#141d2f]"><ShieldQuestion className="h-4 w-4" />Nguyên tắc xác thực</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Đối chiếu với dữ liệu ở mục <em>Sinh viên đào tạo</em> trước khi xác nhận. Chỉ xác nhận điều trường chịu trách nhiệm được.</li>
          <li>Khi không xác nhận, ghi rõ lý do để sinh viên sửa hồ sơ; sinh viên nhận thông báo ngay.</li>
          <li>Thông tin đã xác nhận sinh viên không tự sửa được. Muốn đổi, sinh viên liên hệ phòng công tác sinh viên của trường.</li>
        </ul>
      </aside>
    </div>
  );
}

function Row({ row, schoolId }: { row: EducationVerification; schoolId: number }) {
  const decide = useVerificationActions(schoolId);
  const { toast } = useToast();
  const [declining, setDeclining] = useState(false);
  const [note, setNote] = useState("");
  const submit = (decision: "verified" | "rejected") =>
    decide.mutate({ id: row.id, decision, note: decision === "rejected" ? note.trim() : undefined }, {
      onSuccess: () => toast({ title: decision === "verified" ? "Đã xác nhận học vấn" : "Đã gửi lý do cho sinh viên", description: row.candidateName }),
      onError: (e) => toast({ title: "Chưa lưu được", description: e instanceof Error ? e.message : undefined, variant: "destructive" }),
    });

  return (
    <li className="rounded-2xl border border-[#e6e8ed] bg-white p-4">
      <div className="flex flex-wrap items-start gap-4">
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-[#141d2f]">{row.candidateName}</p>
          <p className="truncate text-xs text-[#667085]">{row.candidateEmail}{row.headline ? ` · ${row.headline}` : ""}</p>
          <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 text-sm sm:grid-cols-4">
            <div><dt className="text-xs text-[#667085]">Ngành</dt><dd className="font-medium">{row.major ?? "—"}</dd></div>
            <div><dt className="text-xs text-[#667085]">Bằng cấp</dt><dd className="font-medium">{row.degree ?? "—"}</dd></div>
            <div><dt className="text-xs text-[#667085]">Niên khóa</dt><dd className="font-medium">{row.startYear ?? "?"} – {row.endYear ?? "?"}</dd></div>
            <div><dt className="text-xs text-[#667085]">GPA khai báo</dt><dd className="font-medium">{row.gpa != null ? `${row.gpa}/${row.gpaScale ?? 4}` : "—"}</dd></div>
          </dl>
          {row.status === "rejected" && row.note && <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">Lý do: {row.note}</p>}
          {row.decidedAt && <p className="mt-2 text-xs text-[#667085]">Quyết định ngày {formatDate(row.decidedAt)}</p>}
        </div>
        {row.status === "unverified" && !declining && (
          <div className="flex gap-2">
            <Button size="sm" variant="outline" className="text-red-600" onClick={() => setDeclining(true)}><X className="mr-1 h-4 w-4" />Không xác nhận</Button>
            <Button size="sm" disabled={decide.isPending} onClick={() => submit("verified")}><Check className="mr-1 h-4 w-4" />Xác nhận</Button>
          </div>
        )}
        {row.status === "verified" && <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700"><BadgeCheck className="h-4 w-4" />Trường xác nhận</span>}
      </div>
      {declining && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50/40 p-3">
          <p className="mb-2 text-sm font-semibold text-[#141d2f]">Lý do không xác nhận (sinh viên sẽ thấy)</p>
          <div className="mb-2 flex flex-wrap gap-1.5">{REASONS.map((r) => <button key={r} type="button" onClick={() => setNote(r)} className="rounded-full border border-slate-300 bg-white px-2.5 py-1 text-xs hover:border-[#c51e4b]">{r}</button>)}</div>
          <textarea rows={2} maxLength={500} className={inputClass} value={note} onChange={(e) => setNote(e.target.value)} aria-label="Lý do" />
          <div className="mt-2 flex justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={() => setDeclining(false)}>Hủy</Button>
            <Button size="sm" variant="destructive" disabled={!note.trim() || decide.isPending} onClick={() => submit("rejected")}>Gửi lý do</Button>
          </div>
        </div>
      )}
    </li>
  );
}
