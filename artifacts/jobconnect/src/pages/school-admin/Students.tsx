import { useState } from "react";
import { Link } from "wouter";
import { Search, UserPlus } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { SCHOOL_ADMIN_ROUTES } from "@/components/layout/school-admin-navigation";
import { Button } from "@/components/ui/button";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { useSchoolStudents, type SchoolStudentRow, type StudentState } from "@/recruitment/api";
import { Empty, ErrorNote, PageTitle, Spinner, formatDate, inputClass } from "@/recruitment/shared";

const STATES: { key: StudentState; label: string }[] = [
  { key: "all", label: "Tất cả" },
  { key: "interning", label: "Đang thực tập" },
  { key: "completed", label: "Đã xong thực tập" },
  { key: "hired", label: "Đã trúng tuyển việc làm" },
  { key: "none", label: "Chưa có nơi thực tập" },
];
const INTERNSHIP: Record<NonNullable<SchoolStudentRow["internshipStatus"]>, string> = { pending: "Chờ duyệt", confirmed: "Đang thực tập", grading: "Chờ chấm điểm", completed: "Đã hoàn thành" };

/** Sinh viên của trường: hồ sơ trường khai, nơi thực tập gần nhất và việc làm đã trúng tuyển qua nền tảng. */
export default function SchoolAdminStudents() {
  return <SchoolAdminLayout><Content /></SchoolAdminLayout>;
}

function Content() {
  const { schoolId, isSignedIn, isPending } = useSchoolAdminSchool();
  const [state, setState] = useState<StudentState>("all");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(1);
  const list = useSchoolStudents(schoolId ?? 0, { state, q: q.trim() || undefined, page });

  if (!isSignedIn) return <Empty title="Đăng nhập bằng tài khoản quản trị trường để xem sinh viên" />;
  if (isPending) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" />;
  const pages = Math.ceil((list.data?.total ?? 0) / (list.data?.pageSize ?? 50));

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Sinh viên của trường" subtitle="Hồ sơ trường đã khai, nơi thực tập và việc làm ghi nhận trên hệ thống."
        actions={<>
          <Button asChild size="sm" variant="outline"><Link href={SCHOOL_ADMIN_ROUTES.studentAccounts}>Mời kích hoạt tài khoản</Link></Button>
          <Button asChild size="sm"><Link href={SCHOOL_ADMIN_ROUTES.educationStudents}><UserPlus className="mr-1.5 h-4 w-4" />Thêm sinh viên</Link></Button>
        </>} />
      <div className="mb-4 flex flex-wrap gap-2">
        {STATES.map((s) => (
          <button key={s.key} aria-pressed={state === s.key} onClick={() => { setState(s.key); setPage(1); }}
            className={`rounded-full border px-3 py-1.5 text-sm font-medium ${state === s.key ? "border-[#141d2f] bg-[#141d2f] text-white" : "border-[#e6e8ed] bg-white text-[#475467] hover:border-[#141d2f]"}`}>
            {s.label} ({list.data?.counts?.[s.key] ?? 0})
          </button>
        ))}
      </div>
      <label className="relative mb-4 block max-w-sm">
        <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#98a2b3]" />
        <input aria-label="Tìm sinh viên" className={`${inputClass} pl-9`} placeholder="Tên, MSSV, email hoặc ngành" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} />
      </label>

      {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !list.data?.items.length ? (
        list.data?.counts.all ? <Empty title="Không có sinh viên phù hợp" hint="Thử bỏ bớt điều kiện lọc hoặc từ khóa." />
          : <Empty title="Trường chưa khai sinh viên nào" hint="Thêm từng sinh viên hoặc nhập từ tệp, rồi mời kích hoạt tài khoản."
              action={<Button asChild size="sm"><Link href={SCHOOL_ADMIN_ROUTES.educationStudents}>Thêm sinh viên</Link></Button>} />
      ) : (
        <ul className="divide-y divide-[#eef0f3] overflow-hidden rounded-2xl border border-[#e6e8ed] bg-white">
          <li aria-hidden className="hidden grid-cols-[1.3fr_1fr_1.3fr_1.3fr] gap-4 bg-[#f8f9fb] px-4 py-2 text-xs font-medium text-[#667085] md:grid"><span>Sinh viên</span><span>Ngành</span><span>Thực tập</span><span>Việc làm</span></li>
          {list.data.items.map((s) => (
            <li key={s.id} className="grid gap-x-4 gap-y-2 px-4 py-3 text-sm md:grid-cols-[1.3fr_1fr_1.3fr_1.3fr]">
              <div className="min-w-0">
                <p className="font-semibold text-[#141d2f]">{s.fullName}</p>
                <p className="truncate text-xs text-[#667085]">{s.studentCode} · {s.email}</p>
                {!s.activated && <p className="text-xs text-amber-700">Chưa kích hoạt tài khoản</p>}
              </div>
              <div className="text-[#475467]">{s.major}<p className="text-xs text-[#667085]">{[s.gpa && `GPA ${s.gpa}`, s.graduationYear && `Tốt nghiệp ${s.graduationYear}`].filter(Boolean).join(" · ")}</p></div>
              <div className="min-w-0">
                {s.internshipCompany && s.internshipStatus ? <>
                  <p className="font-medium text-[#141d2f]">{s.internshipCompany}</p>
                  <p className="text-xs text-[#667085]">{INTERNSHIP[s.internshipStatus]} · {formatDate(s.startDate!)} đến {formatDate(s.endDate!)}</p>
                </> : <p className="text-[#98a2b3]"><span className="md:hidden">Thực tập: </span>Chưa có</p>}
              </div>
              <div className="min-w-0">
                {s.hiredCompany ? <><p className="font-medium text-[#141d2f]">{s.hiredCompany}</p><p className="text-xs text-[#667085]">{s.hiredTitle}</p></>
                  : <p className="text-[#98a2b3]"><span className="md:hidden">Việc làm: </span>Chưa ghi nhận</p>}
              </div>
            </li>
          ))}
        </ul>
      )}
      {pages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3 text-sm">
          <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Trang trước</Button>
          <span>{page}/{pages}</span>
          <Button size="sm" variant="outline" disabled={page >= pages} onClick={() => setPage(page + 1)}>Trang sau</Button>
        </div>
      )}
    </div>
  );
}
