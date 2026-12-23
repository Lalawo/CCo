import type { ComponentType, ReactNode } from "react";
import { Link } from "wouter";
import {
  BadgeCheck, BriefcaseBusiness, CalendarPlus, CheckCircle2, ChevronRight, ClipboardCheck, ClipboardList, ExternalLink, GraduationCap, Handshake, MessageCircleQuestion, Newspaper, PlusCircle, Target, UserCheck, Users,
} from "lucide-react";
import { useListSchoolStudents, getListSchoolStudentsQueryKey } from "@workspace/api-client-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { SCHOOL_ADMIN_ROUTES as R } from "@/components/layout/school-admin-navigation";
import { viDate } from "@/components/admissions/AdmissionCycleView";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { ErrorNote, initials, Spinner } from "@/recruitment/shared";
import { useEducationVerifications } from "@/recruitment/api";
import { useSchoolCycles, useSchoolInquiries, useStudentAccounts, type SchoolCycle } from "@/recruitment/admissions";
import { useSchoolPlacements, useSchoolRegistrations, useSchoolTerms } from "@/recruitment/internships";
import { canQuerySchoolDashboard } from "./school-admin-dashboard-policy";

type Icon = ComponentType<{ className?: string }>;
const vn = (n: number) => n.toLocaleString("vi-VN");
const isPublic = (c: SchoolCycle) => !!c.publishedAt || ["open", "published", "active"].includes(c.status);

/** Trang đầu của trường: việc đang chờ, tình hình tuyển sinh và thực tập, lối tắt. Số nào cũng bấm được tới nơi xử lý. */
export default function SchoolAdminDashboard() {
  const access = useSchoolAdminSchool();
  const ready = canQuerySchoolDashboard(access.isSuccess, access.schoolId);
  return (
    <SchoolAdminLayout>
      {access.isLoading ? <Spinner /> : !ready ? <ErrorNote error={access.error ?? new Error("Tài khoản chưa được gắn với trường nào. Hãy liên hệ quản trị CareerConnect để được cấp quyền.")} onRetry={() => void access.refetch()} />
        : <Board schoolId={access.schoolId} name={access.school?.name ?? "Nhà trường"} officerOnly={!access.roles.some((r) => ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"].includes(r))} />}
    </SchoolAdminLayout>
  );
}

function Board({ schoolId, name, officerOnly }: { schoolId: number; name: string; officerOnly: boolean }) {
  // Cán bộ tuyển sinh không có quyền ở phần thực tập và sinh viên, nên không gọi và không hiện phần đó.
  const wide = officerOnly ? 0 : schoolId;
  const cycles = useSchoolCycles(schoolId);
  const inquiries = useSchoolInquiries(schoolId, {});
  const placements = useSchoolPlacements(wide, { view: "queue" });
  const registrations = useSchoolRegistrations(wide, { status: "submitted" });
  const verifications = useEducationVerifications(wide, { status: "unverified" });
  const accounts = useStudentAccounts(wide || null, {});
  const terms = useSchoolTerms(wide);
  const studentParams = { schoolId: wide, limit: 5 };
  const students = useListSchoolStudents(studentParams, { query: { enabled: wide > 0, queryKey: getListSchoolStudentsQueryKey(studentParams) } });

  const rows = cycles.data?.cycles ?? [];
  const current = rows.find(isPublic) ?? rows[0];
  const term = terms.data?.find((t) => t.status === "open") ?? terms.data?.[0];
  const tasks: { n: number; label: string; href: string; icon: Icon }[] = [
    { n: placements.data?.counts.queue ?? 0, label: "nơi thực tập chờ trường duyệt", href: R.internshipQueue, icon: ClipboardCheck },
    { n: registrations.data?.counts.submitted ?? 0, label: "đăng ký thực tập chờ xét điều kiện", href: R.internshipQueue, icon: ClipboardList },
    { n: inquiries.data?.counts.new ?? 0, label: "câu hỏi tuyển sinh chưa trả lời", href: R.admissionInquiries, icon: MessageCircleQuestion },
    { n: verifications.data?.counts.unverified ?? 0, label: "hồ sơ học vấn chờ xác thực", href: R.educationVerification, icon: BadgeCheck },
    { n: accounts.data?.counts.notInvited ?? 0, label: "sinh viên chưa được mời kích hoạt tài khoản", href: R.studentAccounts, icon: UserCheck },
  ].filter((t) => t.n > 0);
  const loading = cycles.isLoading || inquiries.isLoading || (wide > 0 && (placements.isLoading || registrations.isLoading || verifications.isLoading));
  const failed = [cycles, inquiries, ...(wide ? [placements, registrations, verifications] : [])].find((q) => q.isError);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="text-xl font-extrabold text-[#141d2f]" data-testid="text-dashboard-title">{name}</h1><p className="text-sm text-[#667085]">{loading ? "Đang tải việc cần làm…" : tasks.length ? `${vn(tasks.reduce((a, t) => a + t.n, 0))} việc đang chờ trường xử lý` : "Không có việc nào đang chờ"}</p></div>
        <a href={`/truong-hoc/${schoolId}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#bd1e46] hover:underline">Xem trang công khai<ExternalLink className="h-3.5 w-3.5" /></a>
      </div>
      {failed && <ErrorNote error={failed.error} onRetry={() => void failed.refetch()} />}

      <Panel title="Việc cần làm">
        {loading ? <Spinner /> : tasks.length ? (
          <ul className="-my-2 divide-y divide-[#eef0f3]">{tasks.map(({ n, label, href, icon: TaskIcon }) => (
            <li key={label}><Link href={href} className="group flex items-center gap-3 py-3"><TaskIcon className="h-5 w-5 shrink-0 text-[#bd1e46]" /><span className="flex-1 text-[15px] text-[#1d2939]"><strong className="tabular-nums">{vn(n)}</strong> {label}</span><ChevronRight className="h-4 w-4 text-[#98a2b3] group-hover:text-[#bd1e46]" /></Link></li>
          ))}</ul>
        ) : <p className="flex items-center gap-2 text-sm text-[#475467]"><CheckCircle2 className="h-5 w-5 text-emerald-600" />Mọi yêu cầu đã được xử lý.</p>}
      </Panel>

      <div className={`grid gap-5 ${wide ? "xl:grid-cols-2" : ""}`}>
        <Panel title="Tuyển sinh" more={{ href: R.admissions, label: "Các đợt tuyển sinh" }}>
          {cycles.isLoading ? <Spinner /> : current ? <>
            <div className="mb-4 flex flex-wrap items-center gap-2"><Link href={`${R.admissions}?dot=${current.id}`} className="font-semibold text-[#141d2f] hover:text-[#bd1e46]">{current.cycleName}</Link><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${isPublic(current) ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{isPublic(current) ? "Đang công bố" : "Bản nháp"}</span></div>
            <Numbers items={[["Chỉ tiêu", current.quota], ["Hồ sơ", current.applied], ["Trúng tuyển", current.admitted], ["Nhập học", current.enrolled]]} />
            {!isPublic(current) && <Link href={`${R.admissions}?dot=${current.id}&buoc=cong-bo`} className="mt-4 inline-flex h-10 items-center rounded-xl bg-[#bd1e46] px-4 text-sm font-bold text-white hover:bg-[#a3193c]">Hoàn thiện và công bố</Link>}
          </> : <Start text="Tạo đợt từ mẫu có sẵn phương thức, lịch và hồ sơ. Công bố xong, thí sinh xem được chỉ tiêu, học phí và gửi câu hỏi cho trường." href={R.admissions} label="Tạo đợt tuyển sinh" />}
        </Panel>
        {wide > 0 && <Panel title="Thực tập" more={{ href: R.internships, label: "Sinh viên thực tập" }}>
          {terms.isLoading ? <Spinner /> : term ? <>
            <p className="mb-4 text-sm text-[#475467]"><Link href={R.internshipTerms} className="text-base font-semibold text-[#141d2f] hover:text-[#bd1e46]">{term.name}</Link><br />{viDate(term.startDate)} đến {viDate(term.endDate)}</p>
            <Numbers items={[["Đăng ký", term.registrations], ["Chờ xét điều kiện", term.awaitingCheck], ["Chờ duyệt nơi thực tập", term.pendingPlacements], ["Đã có nơi thực tập", term.placed]]} />
          </> : <Start text="Mở đợt thực tập để sinh viên đăng ký, xin doanh nghiệp và gửi nơi thực tập cho trường duyệt." href={R.internshipTerms} label="Mở đợt thực tập" />}
        </Panel>}
      </div>

      <Panel title="Lối tắt">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">{([
          [R.admissions, "Đợt tuyển sinh", CalendarPlus], [R.admissionScores, "Nhập điểm sàn, điểm chuẩn", Target], [R.admissionNews, "Đăng tin tuyển sinh", Newspaper], [R.admissionInquiries, "Trả lời tư vấn", MessageCircleQuestion],
          ...(wide ? [["/school-admin/jobs/create", "Đăng tin cho sinh viên", PlusCircle], [R.companies, "Doanh nghiệp đối tác", Handshake], [R.careerOutcomes, "Kết quả việc làm", BriefcaseBusiness], [R.educationPrograms, "Ngành và chương trình", GraduationCap]] : []),
        ] as [string, string, Icon][]).map(([href, label, LinkIcon]) => <Link key={href} href={href} className="flex items-center gap-2.5 rounded-xl border border-[#e6e8ed] px-3.5 py-3 text-sm font-semibold text-[#1d2939] hover:border-[#bd1e46] hover:text-[#bd1e46]"><LinkIcon className="h-4 w-4 shrink-0 text-[#bd1e46]" />{label}</Link>)}</div>
      </Panel>

      {!!students.data?.length && (
        <Panel title="Sinh viên mới trên nền tảng" more={{ href: R.students, label: "Tất cả sinh viên" }}>
          <ul className="-my-2 divide-y divide-[#eef0f3]">{students.data.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2.5 text-sm"><span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fdf0f3] text-xs font-bold text-[#bd1e46]">{initials(s.fullName ?? "?")}</span><span className="min-w-0 flex-1"><span className="block truncate font-medium text-[#1d2939]">{s.fullName}</span><span className="block truncate text-xs text-[#667085]">{s.major ?? "Chưa khai ngành"}</span></span></li>
          ))}</ul>
        </Panel>
      )}
      {!students.data?.length && wide > 0 && accounts.data?.counts.total === 0 && <Panel title="Sinh viên"><Start text="Đưa danh sách sinh viên lên để mời kích hoạt tài khoản. Sinh viên dùng đúng email trường thì hồ sơ tự nối và học vấn được xác nhận sẵn." href={R.educationStudents} label="Thêm sinh viên" icon={Users} /></Panel>}
    </div>
  );
}

function Panel({ title, more, children }: { title: string; more?: { href: string; label: string }; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-bold text-[#141d2f]">{title}</h2>{more && <Link href={more.href} className="shrink-0 text-sm font-semibold text-[#bd1e46] hover:underline">{more.label}</Link>}</div>
      {children}
    </section>
  );
}
const Numbers = ({ items }: { items: [string, number][] }) => <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">{items.map(([label, n]) => <div key={label} className="flex flex-col-reverse justify-end rounded-xl bg-[#f8f9fb] p-3"><dt className="text-xs text-[#667085]">{label}</dt><dd className="text-xl font-extrabold tabular-nums text-[#141d2f]">{vn(n)}</dd></div>)}</dl>;
const Start = ({ text, href, label, icon: StartIcon = PlusCircle }: { text: string; href: string; label: string; icon?: Icon }) => <div><p className="mb-4 text-sm leading-6 text-[#475467]">{text}</p><Link href={href} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#bd1e46] px-4 text-sm font-bold text-white hover:bg-[#a3193c]"><StartIcon className="h-4 w-4" />{label}</Link></div>;
