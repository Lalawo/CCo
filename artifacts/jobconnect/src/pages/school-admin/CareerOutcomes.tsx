import { Link, useLocation, useSearch } from "wouter";
import { BadgeCheck, Briefcase, Handshake, Search, Trophy, Users } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import GraduateOutcomes from "@/recruitment/GraduateOutcomes";
import { useCareerOutcomes } from "@/recruitment/api";
import { Empty, ErrorNote, PageTitle, Spinner, STAGE_LABEL } from "@/recruitment/shared";
import { SCHOOL_ADMIN_ROUTES } from "@/components/layout/school-admin-navigation";

/**
 * Kết quả việc làm: the employability funnel of this school's students on CareerConnect,
 * from real applications only. Counts people, not applications, so one student counts once per step.
 */
export default function CareerOutcomesPage() {
  return <SchoolAdminLayout><Page /></SchoolAdminLayout>;
}

/** What happened on C-Co by itself, and what the school finds out about its graduates. */
function Page() {
  const { schoolId } = useSchoolAdminSchool(), [path, navigate] = useLocation(), graduates = new URLSearchParams(useSearch()).get("muc") === "tot-nghiep";
  const tab = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm font-medium ${on ? "border-[#141d2f] bg-[#141d2f] text-white" : "border-slate-300 bg-white text-slate-700"}`;
  return (
    <>
      {!!schoolId && <div className="mx-auto mb-4 flex max-w-6xl flex-wrap gap-2" role="group" aria-label="Loại kết quả">
        <button type="button" aria-pressed={!graduates} className={tab(!graduates)} onClick={() => navigate(path)}>Ứng tuyển trên C-Co</button><button type="button" aria-pressed={graduates} className={tab(graduates)} onClick={() => navigate(`${path}?muc=tot-nghiep`)}>Sau tốt nghiệp</button></div>}
      {graduates && schoolId ? <div className="mx-auto max-w-6xl"><PageTitle title="Kết quả sau tốt nghiệp" /><GraduateOutcomes schoolId={schoolId} /></div> : <Content />}
    </>
  );
}

const pct = (part: number, whole: number) => (whole > 0 ? Math.round((part / whole) * 100) : 0);

function Content() {
  const { schoolId, isSignedIn, isPending } = useSchoolAdminSchool();
  const data = useCareerOutcomes(schoolId);

  if (!isSignedIn) return <Empty title="Đăng nhập bằng tài khoản quản trị trường để xem kết quả việc làm" />;
  if (isPending || data.isLoading) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" />;
  if (data.isError || !data.data) return <ErrorNote error={data.error} onRetry={() => data.refetch()} />;

  const s = data.data.summary;
  const funnel: [string, number, typeof Users][] = [
    ["Sinh viên có hồ sơ", s.students, Users],
    ["Đã ứng tuyển", s.applied, Search],
    ["Được mời phỏng vấn", s.interviewing, Briefcase],
    ["Nhận đề nghị", s.offered, Handshake],
    ["Trúng tuyển", s.hired, Trophy],
  ];
  const maxYear = Math.max(1, ...data.data.byGraduationYear.map((y) => y.students));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageTitle title="Kết quả việc làm của sinh viên"
        subtitle="Số liệu thật từ hoạt động ứng tuyển trên CareerConnect của những người khai báo học tại trường. Mỗi sinh viên chỉ được đếm một lần ở mỗi bước."
        actions={<Button asChild variant="outline" size="sm"><Link href={SCHOOL_ADMIN_ROUTES.educationVerification}>Xác thực học vấn</Link></Button>} />

      {s.students === 0 ? (
        <Empty title="Chưa có sinh viên nào gắn hồ sơ với trường"
          hint="Khi sinh viên chọn trường trong mục Học vấn, họ sẽ xuất hiện tại đây. Hãy gửi đường dẫn đăng ký cho sinh viên năm cuối."
          action={<Button asChild size="sm"><Link href="/sign-up">Đường dẫn đăng ký cho sinh viên</Link></Button>} />
      ) : (
        <>
          <section className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
            <h2 className="mb-4 font-display text-lg font-bold">Phễu việc làm</h2>
            <ol className="grid gap-3 md:grid-cols-5">
              {funnel.map(([label, value, Icon], i) => (
                <li key={label} className="relative rounded-xl bg-[#f5f6f8] p-4">
                  <Icon className="h-5 w-5 text-[#bd1e46]" aria-hidden />
                  <p className="mt-2 font-display text-2xl font-bold">{value}</p>
                  <p className="text-xs text-[#667085]">{label}</p>
                  {i > 0 && <p className="mt-2 text-xs font-semibold text-[#141d2f]">{pct(value, funnel[i - 1]![1])}% từ bước trước</p>}
                  <div className="mt-2 h-1.5 rounded-full bg-white"><div className="h-full rounded-full bg-[#bd1e46]" style={{ width: `${pct(value, s.students)}%` }} /></div>
                </li>
              ))}
            </ol>
            <p className="mt-4 flex flex-wrap gap-x-6 gap-y-1 text-sm text-[#667085]">
              <span className="inline-flex items-center gap-1"><BadgeCheck className="h-4 w-4 text-emerald-600" />{s.verified} hồ sơ đã được trường xác nhận ({pct(s.verified, s.students)}%)</span>
              <span>{s.active_seekers} sinh viên đang tích cực tìm việc</span>
            </p>
          </section>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
              <h2 className="mb-3 font-display text-lg font-bold">Theo năm tốt nghiệp</h2>
              {data.data.byGraduationYear.length === 0 ? <p className="text-sm text-[#667085]">Sinh viên chưa khai năm tốt nghiệp.</p> : (
                <ul className="space-y-3">
                  {data.data.byGraduationYear.map((y) => (
                    <li key={y.year}>
                      <div className="mb-1 flex justify-between text-sm"><span className="font-semibold">Khóa tốt nghiệp {y.year}</span><span className="text-[#667085]">{y.hired}/{y.students} có việc · {pct(y.hired, y.students)}%</span></div>
                      <div className="h-2.5 rounded-full bg-[#f5f6f8]" style={{ width: `${Math.max(8, pct(y.students, maxYear))}%` }}>
                        <div className="h-full rounded-full bg-emerald-500" style={{ width: `${pct(y.hired, y.students)}%` }} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
              <h2 className="mb-3 font-display text-lg font-bold">Doanh nghiệp tuyển sinh viên của trường</h2>
              {data.data.topEmployers.length === 0 ? <p className="text-sm text-[#667085]">Chưa có đơn ứng tuyển vào doanh nghiệp.</p> : (
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-xs text-[#667085]"><th className="pb-2 font-medium">Doanh nghiệp</th><th className="pb-2 text-right font-medium">Đơn</th><th className="pb-2 text-right font-medium">Trúng tuyển</th></tr></thead>
                  <tbody className="divide-y divide-[#eef0f3]">
                    {data.data.topEmployers.map((c) => (
                      <tr key={c.companyId}><td className="py-2"><Link href={`/doanh-nghiep/${c.companyId}`} className="font-medium hover:text-[#bd1e46]">{c.name}</Link></td><td className="py-2 text-right">{c.applications}</td><td className="py-2 text-right font-semibold">{c.hired}</td></tr>
                    ))}
                  </tbody>
                </table>
              )}
              <p className="mt-3 text-xs text-[#667085]">Gợi ý: mời các doanh nghiệp tuyển nhiều sinh viên của trường tham gia ngày hội việc làm hoặc ký thỏa thuận thực tập.</p>
            </section>
          </div>

          <section className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
            <h2 className="mb-3 font-display text-lg font-bold">Trạng thái các đơn ứng tuyển</h2>
            <div className="flex flex-wrap gap-2">
              {Object.entries(data.data.stageCounts).map(([stage, n]) => (
                <span key={stage} className="rounded-full bg-[#f5f6f8] px-3 py-1.5 text-sm"><span className="text-[#667085]">{STAGE_LABEL[stage as keyof typeof STAGE_LABEL] ?? stage}:</span> <strong>{n}</strong></span>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
