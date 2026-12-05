import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Link } from "wouter";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { useSiteFeatures } from "@/hooks/use-site-features";
import {
  isSchoolAdminFeatureVisible,
  SCHOOL_ADMIN_ROUTES,
} from "@/components/layout/school-admin-navigation";
import { canQuerySchoolDashboard } from "./school-admin-dashboard-policy";
import {
  getGetSchoolStatsQueryKey,
  getListSchoolInternshipsQueryKey,
  getListSchoolStudentsQueryKey,
  useGetSchoolStats,
  useListSchoolInternships,
  useListSchoolStudents,
} from "@workspace/api-client-react";
import {
  Activity,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CircleAlert,
  FileText,
  GraduationCap,
  RefreshCw,
  Settings2,
  Users,
} from "lucide-react";

const areas = [
  {
    name: "Hồ sơ trường",
    description: "Thông tin tổ chức, liên hệ và cơ sở đào tạo.",
    status: "Chưa triển khai",
    icon: Building2,
    links: [],
  },
  {
    name: "Đào tạo",
    description: "Quản lý đơn vị, chương trình, khóa, lớp và sinh viên.",
    status: "Một phần",
    icon: BookOpen,
    links: [
      { label: "Khoa / Viện", href: SCHOOL_ADMIN_ROUTES.educationUnits },
      { label: "Chương trình & đợt tuyển sinh", href: SCHOOL_ADMIN_ROUTES.educationPrograms },
      { label: "Khóa tuyển sinh", href: SCHOOL_ADMIN_ROUTES.educationCohorts },
      { label: "Lớp", href: SCHOOL_ADMIN_ROUTES.educationClasses },
      { label: "Sinh viên đào tạo", href: SCHOOL_ADMIN_ROUTES.educationStudents },
    ],
  },
  {
    name: "Tuyển sinh",
    description: "Quản lý tuyển sinh, tin tuyển sinh và điểm tuyển sinh.",
    status: "Một phần",
    icon: GraduationCap,
    links: [
      { label: "Quản lý tuyển sinh", href: SCHOOL_ADMIN_ROUTES.admissions },
      { label: "Tin tuyển sinh", href: SCHOOL_ADMIN_ROUTES.admissionNews },
      { label: "Điểm tuyển sinh", href: SCHOOL_ADMIN_ROUTES.admissionScores },
    ],
  },
  {
    name: "Nghề nghiệp & Hợp tác",
    description: "Kết nối doanh nghiệp, thực tập và tin tuyển dụng.",
    status: "Một phần",
    icon: BriefcaseBusiness,
    links: [
      { label: "Doanh nghiệp", href: SCHOOL_ADMIN_ROUTES.companies },
      { label: "Thực tập", href: SCHOOL_ADMIN_ROUTES.internships },
      { label: "Tin tuyển dụng", href: SCHOOL_ADMIN_ROUTES.jobs },
    ],
  },
  {
    name: "Nội dung & Tài liệu",
    description: "Quản lý nội dung tuyển sinh đã có trong cổng trường.",
    status: "Một phần",
    icon: FileText,
    links: [{ label: "Tin tuyển sinh", href: SCHOOL_ADMIN_ROUTES.admissionNews }],
  },
  {
    name: "Báo cáo & Kết quả",
    description: "Chưa công bố kết quả việc làm, thu nhập thực tế hoặc hợp tác xác minh: kỳ, nguồn và phương pháp chưa được kiểm chứng.",
    status: "Chưa công bố",
    icon: Activity,
    links: [{ label: "Mở báo cáo", href: SCHOOL_ADMIN_ROUTES.reports }],
  },
  {
    name: "Cài đặt",
    description: "Có giao diện cài đặt; lưu thông tin thật và phân quyền chưa hoàn thiện.",
    status: "Một phần",
    icon: Settings2,
    links: [{ label: "Cài đặt trường", href: SCHOOL_ADMIN_ROUTES.settings }],
  },
];

function StatusPill({ status }: { status: string }) {
  const styles = status === "Đã triển khai"
    ? "border-[#d8e5bf] bg-[#f0f5e8] text-[#5d7041]"
    : status === "Một phần"
      ? "border-[#e2d9e9] bg-[#f5f0f7] text-[#776284]"
      : "border-[#e8dfce] bg-[#faf5e9] text-[#806b45]";
  return <span className={`inline-flex rounded-full border px-2.5 py-1 text-[10px] font-semibold ${styles}`}>{status}</span>;
}

function QueryError({ onRetry, label }: { onRetry: () => void; label: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#edd4cf] bg-[#fff7f4] px-4 py-3" role="alert" data-testid={`status-${label}-error`}>
      <div className="flex items-start gap-2.5">
        <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#a45d4d]" aria-hidden="true" />
        <p className="text-xs leading-5 text-[#704b43]">Không tải được {label}. Hãy thử tải lại.</p>
      </div>
      <button type="button" onClick={onRetry} className="inline-flex items-center gap-1.5 rounded-lg border border-[#e8d3cd] bg-white px-3 py-2 text-xs font-medium text-[#744f47] hover:bg-[#fffaf8]" data-testid={`button-retry-${label}`}>
        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Thử lại
      </button>
    </div>
  );
}

function LoadingRows({ rows = 3 }: { rows?: number }) {
  return (
    <div className="space-y-3" aria-label="Đang tải dữ liệu" data-testid="status-dashboard-loading">
      {Array.from({ length: rows }, (_, index) => (
        <div key={index} className="flex animate-pulse items-center gap-3">
          <div className="h-8 w-8 rounded-lg bg-[#eeeaf1]" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-2/5 rounded bg-[#eeeaf1]" />
            <div className="h-2.5 w-3/5 rounded bg-[#f3f0f5]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function SchoolAdminDashboard() {
  const schoolAccess = useSchoolAdminSchool();
  const { data: siteFeatures } = useSiteFeatures();
  const schoolId = schoolAccess.schoolId;
  const hasSchoolId = canQuerySchoolDashboard(schoolAccess.isSuccess, schoolId);
  const statsParams = { schoolId };
  const studentsParams = { schoolId, limit: 5 };
  const internshipsParams = { schoolId };
  const statsQuery = useGetSchoolStats(statsParams, {
    query: { enabled: hasSchoolId, queryKey: getGetSchoolStatsQueryKey(statsParams) },
  });
  const studentsQuery = useListSchoolStudents(studentsParams, {
    query: { enabled: hasSchoolId, queryKey: getListSchoolStudentsQueryKey(studentsParams) },
  });
  const internshipsQuery = useListSchoolInternships(internshipsParams, {
    query: { enabled: hasSchoolId, queryKey: getListSchoolInternshipsQueryKey(internshipsParams) },
  });
  const stats = statsQuery.data;
  const students = studentsQuery.data ?? [];
  const internships = internshipsQuery.data ?? [];
  const schoolUnavailable = !schoolAccess.isLoading && !schoolAccess.isError && !hasSchoolId;
  const metrics = [
    { label: "Tổng sinh viên", value: stats?.totalStudents, icon: Users, tint: "bg-[#f0eaf5] text-[#725783]" },
    { label: "Đang thực tập", value: stats?.activeInternships, icon: GraduationCap, tint: "bg-[#edf2e5] text-[#637647]" },
    { label: "Doanh nghiệp đối tác", value: stats?.partnerCompanies, icon: Building2, tint: "bg-[#f5ede2] text-[#896b44]" },
    ...(isSchoolAdminFeatureVisible("careerFairVisible", siteFeatures)
      ? [{ label: "Hội chợ sắp tới", value: stats?.upcomingCareerFairs, icon: CalendarDays, tint: "bg-[#f6e9e6] text-[#9a6054]" }]
      : []),
  ];

  return (
    <SchoolAdminLayout>
      <div className="mx-auto max-w-[1440px]">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.19em] text-[#806d8c]">Không gian quản trị trường</p>
            <h1 className="mt-1 text-[28px] font-semibold tracking-[-.035em] text-[#302440] md:text-[34px]" data-testid="text-dashboard-title">Tổng quan</h1>
            <p className="mt-1 text-sm text-[#797284]" data-testid="text-dashboard-school">
              {schoolAccess.school?.name ?? "Quản lý hoạt động của trường trên CareerConnect.vn"}
            </p>
          </div>
          <Link href={SCHOOL_ADMIN_ROUTES.settings} data-testid="link-dashboard-settings" className="inline-flex items-center gap-2 rounded-lg border border-[#e2dce8] bg-white px-3.5 py-2.5 text-xs font-semibold text-[#554762] shadow-[0_1px_2px_rgba(45,34,58,.04)] transition-colors hover:bg-[#f8f6fa]">
            <Settings2 className="h-4 w-4" aria-hidden="true" /> Cài đặt trường
          </Link>
        </div>

        <div className="mb-5 overflow-hidden rounded-2xl border border-[#e6dfeb] bg-white">
          <div className="relative overflow-hidden bg-[#413453] px-5 py-5 text-white sm:px-7 sm:py-6">
            <div className="pointer-events-none absolute -right-12 -top-28 h-64 w-64 rounded-full border border-white/10" aria-hidden="true" />
            <div className="pointer-events-none absolute -right-2 -top-20 h-48 w-48 rounded-full border border-white/10" aria-hidden="true" />
            <div className="relative flex flex-wrap items-start justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#e9d7c7] text-lg font-semibold text-[#604a58]">
                  {schoolAccess.school?.name?.slice(0, 1).toLocaleUpperCase("vi-VN") ?? <Building2 className="h-5 w-5" aria-hidden="true" />}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold tracking-tight" data-testid="text-school-profile-name">
                      {schoolAccess.school?.name ?? (schoolAccess.isLoading ? "Đang tải hồ sơ trường" : "Hồ sơ trường")}
                    </h2>
                    <StatusPill status="Chưa triển khai" />
                  </div>
                  <p className="mt-1 max-w-2xl text-xs leading-5 text-[#d1c8db]">
                    Hồ sơ tổ chức chưa có trang quản lý trong các luồng hiện tại. Thông tin định danh chỉ hiển thị khi được cung cấp bởi tài khoản đã liên kết.
                  </p>
                </div>
              </div>
              <span className="relative rounded-full border border-white/20 bg-white/[.06] px-3 py-1.5 text-[10px] font-medium text-[#e4ddeb]">Hồ sơ tổ chức</span>
            </div>
          </div>
          <div className="grid divide-y divide-[#eeeaf1] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {[
              { label: "Hồ sơ tổ chức", detail: "Trang quản lý hồ sơ chưa có sẵn", icon: Building2, tone: "bg-[#f2e8df] text-[#815e52]" },
              { label: "Hồ sơ đào tạo", detail: "Một số danh mục đã có luồng quản lý", icon: BookOpen, tone: "bg-[#eef2dd] text-[#627340]" },
              { label: "Tuyển sinh", detail: "Có các luồng quản lý tuyển sinh", icon: GraduationCap, tone: "bg-[#f4ecdc] text-[#886934]" },
            ].map(({ label, detail, icon: Icon, tone }) => (
              <div key={label} className="flex items-start gap-2.5 px-4 py-3.5">
                <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon className="h-3.5 w-3.5" aria-hidden="true" /></span>
                <div><p className="text-[11px] font-semibold text-[#443b4f]">{label}</p><p className="mt-1 text-[10px] leading-4 text-[#8a8393]">{detail}</p></div>
              </div>
            ))}
          </div>
        </div>

        {schoolAccess.isLoading && (
          <div className="mb-5 rounded-xl border border-[#e6dfeb] bg-white p-4" role="status" data-testid="status-school-loading">
            <div className="h-3 w-56 animate-pulse rounded bg-[#eeeaf1]" />
            <div className="mt-3 h-3 w-4/5 animate-pulse rounded bg-[#f3f0f5]" />
          </div>
        )}
        {schoolAccess.isError && (
          <div className="mb-5" role="alert" data-testid="status-school-error">
            <QueryError label="liên kết trường" onRetry={() => { void schoolAccess.refetch(); }} />
          </div>
        )}
        {schoolUnavailable && (
          <div className="mb-5 flex items-start gap-3 rounded-xl border border-[#e8dfce] bg-[#fffaf0] p-4" role="status" data-testid="status-school-unavailable">
            <CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#8a7048]" aria-hidden="true" />
            <div>
              <p className="text-sm font-semibold text-[#5f4a2a]">Chưa có trường được liên kết với tài khoản này</p>
              <p className="mt-1 text-xs leading-5 text-[#7b6a4e]">Không thể tải số liệu tổng quan. Các truy vấn dữ liệu trường sẽ chỉ chạy sau khi có mã trường hợp lệ.</p>
            </div>
          </div>
        )}

        <section aria-labelledby="dashboard-metrics-title" className="mb-5">
          <div className="mb-3 flex items-end justify-between gap-3">
            <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#85758f]">Dữ liệu vận hành</p><h2 id="dashboard-metrics-title" className="mt-1 text-base font-semibold text-[#393046]">Tổng quan trường</h2></div>
            <span className="text-[10px] text-[#8b8491]">Số liệu từ hệ thống · không có so sánh kỳ trước</span>
          </div>
          {hasSchoolId && statsQuery.isError && <div className="mb-3"><QueryError label="thống kê trường" onRetry={() => { void statsQuery.refetch(); }} /></div>}
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            {metrics.map(({ label, value, icon: Icon, tint }) => (
              <div key={label} className="rounded-2xl border border-[#e7e1eb] bg-white p-4 sm:p-5" data-testid={`card-metric-${label.replaceAll(" ", "-").toLocaleLowerCase("vi-VN")}`}>
                <span className={`mb-3 flex h-9 w-9 items-center justify-center rounded-xl ${tint}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
                {hasSchoolId && statsQuery.isLoading ? <div className="h-7 w-16 animate-pulse rounded bg-[#eeeaf1]" aria-label="Đang tải" /> : (
                  <p className="text-2xl font-semibold tracking-tight text-[#352b42]" data-testid={`value-metric-${label.replaceAll(" ", "-").toLocaleLowerCase("vi-VN")}`}>
                    {schoolUnavailable || schoolAccess.isError || statsQuery.isError ? "—" : value ?? "—"}
                  </p>
                )}
                <p className="mt-1 text-xs text-[#777080]">{label}</p>
              </div>
            ))}
          </div>
        </section>

        <div className="mb-5 grid gap-5 xl:grid-cols-[minmax(0,1.1fr)_minmax(320px,.9fr)]">
          <section className="rounded-2xl border border-[#e7e1eb] bg-white p-4 sm:p-5" aria-labelledby="internship-list-title">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#85758f]">Nghề nghiệp & Hợp tác</p><h2 id="internship-list-title" className="mt-1 text-base font-semibold text-[#393046]">Vị trí thực tập</h2></div>
              <Link href={SCHOOL_ADMIN_ROUTES.internships} data-testid="link-dashboard-internships" className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#705982] hover:bg-[#f5f1f8]">
                Xem tất cả <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>
            {!hasSchoolId || schoolAccess.isError ? (
              <div className="rounded-xl border border-dashed border-[#e4dce8] bg-[#fbfafc] px-4 py-6 text-center text-xs leading-5 text-[#817989]" data-testid="empty-internships-unavailable">
                Chưa có mã trường hợp lệ để truy vấn dữ liệu thực tập.
              </div>
            ) : internshipsQuery.isLoading ? <LoadingRows /> : internshipsQuery.isError ? (
              <QueryError label="vị trí thực tập" onRetry={() => { void internshipsQuery.refetch(); }} />
            ) : internships.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#e4dce8] bg-[#fbfafc] px-4 py-6 text-center" data-testid="empty-school-internships">
                <BriefcaseBusiness className="mx-auto h-5 w-5 text-[#988ca0]" aria-hidden="true" />
                <p className="mt-2 text-xs font-semibold text-[#554b5f]">Chưa có vị trí thực tập</p>
                <p className="mt-1 text-[11px] text-[#8d8593]">Khi có dữ liệu, các vị trí sẽ xuất hiện tại đây.</p>
              </div>
            ) : (
              <div className="divide-y divide-[#f0edf2]">
                {internships.slice(0, 4).map((internship) => (
                  <div key={internship.id} className="flex items-center justify-between gap-3 py-3" data-testid={`row-school-internship-${internship.id}`}>
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#453b50]">{internship.title}</p>
                      <p className="mt-1 truncate text-xs text-[#817989]">{internship.companyName}</p>
                    </div>
                    <Badge className={internship.status === "active"
                      ? "shrink-0 border border-[#d8e5bf] bg-[#f0f5e8] text-[#5d7041]"
                      : "shrink-0 border border-[#e8e2ec] bg-[#f5f2f7] text-[#766b7f]"}>
                      {internship.status === "active" ? "Đang tuyển" : internship.status}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="rounded-2xl border border-[#e7e1eb] bg-white p-4 sm:p-5" aria-labelledby="dashboard-entry-points-title">
            <div className="mb-4"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#85758f]">Điều hướng</p><h2 id="dashboard-entry-points-title" className="mt-1 text-base font-semibold text-[#393046]">Khu vực quản lý</h2></div>
            <div className="space-y-2">
              {[
                { title: "Sinh viên", detail: "Hồ sơ sinh viên liên kết với trường", href: SCHOOL_ADMIN_ROUTES.students, icon: Users, tone: "bg-[#f0eaf5] text-[#725783]" },
                { title: "Doanh nghiệp đối tác", detail: "Danh mục doanh nghiệp", href: SCHOOL_ADMIN_ROUTES.companies, icon: Building2, tone: "bg-[#f5ede2] text-[#896b44]" },
                { title: "Tuyển sinh", detail: "Kế hoạch và thông tin tuyển sinh", href: SCHOOL_ADMIN_ROUTES.admissions, icon: GraduationCap, tone: "bg-[#f4ecdc] text-[#886934]" },
                { title: "Báo cáo", detail: "Chưa có dữ liệu kết quả được duyệt; xuất báo cáo đang khóa", href: SCHOOL_ADMIN_ROUTES.reports, icon: Activity, tone: "bg-[#f5ede2] text-[#896b44]" },
              ].map(({ title, detail, href, icon: Icon, tone }) => (
                <Link key={href} href={href} data-testid={`link-dashboard-area-${href.split("/").filter(Boolean).at(-1)}`} className="group flex items-center gap-3 rounded-xl border border-[#efecf1] bg-[#fcfbfd] px-3 py-3 transition-colors hover:border-[#d8cde1] hover:bg-[#f8f5fa]">
                  <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone}`}><Icon className="h-4 w-4" aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1"><span className="block text-xs font-semibold text-[#51475b]">{title}</span><span className="mt-0.5 block text-[10px] text-[#928a98]">{detail}</span></span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-[#9c91a5] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </section>
        </div>

        <section aria-labelledby="school-admin-areas-title">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#85758f]">Không gian quản trị</p><h2 id="school-admin-areas-title" className="mt-1 text-base font-semibold text-[#393046]">Các nhóm nghiệp vụ</h2></div>
            <div className="flex flex-wrap gap-2 text-[9px] text-[#797284]" aria-label="Chú giải trạng thái">
              <span className="rounded-full border border-[#d8e5bf] bg-[#f0f5e8] px-2 py-1 text-[#5d7041]">Đã triển khai</span>
              <span className="rounded-full border border-[#e2d9e9] bg-[#f5f0f7] px-2 py-1 text-[#776284]">Một phần</span>
              <span className="rounded-full border border-[#e8dfce] bg-[#faf5e9] px-2 py-1 text-[#806b45]">Chưa triển khai</span>
            </div>
          </div>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {areas.map(({ name, description, status, icon: Icon, links }) => (
              <article key={name} className="flex min-h-[190px] flex-col rounded-2xl border border-[#e7e1eb] bg-white p-4 sm:p-5" data-testid={`card-school-area-${name.replaceAll(" ", "-").toLocaleLowerCase("vi-VN")}`}>
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f2eef5] text-[#715d80]"><Icon className="h-4 w-4" aria-hidden="true" /></span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold text-[#43394e]">{name}</h3>
                    <p className="mt-1 text-[11px] leading-5 text-[#827b8a]">{description}</p>
                  </div>
                </div>
                <div className="mt-3"><StatusPill status={status} /></div>
                {links.length > 0 && (
                  <div className="mt-auto flex flex-wrap gap-x-3 gap-y-2 border-t border-[#f0edf2] pt-3">
                    {links.map((link) => (
                      <Link key={link.href} href={link.href} data-testid={`link-area-${name.replaceAll(" ", "-").toLocaleLowerCase("vi-VN")}-${link.href.split("/").filter(Boolean).at(-1)}`} className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#705982] hover:text-[#473452] hover:underline">
                        {link.label}<ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                )}
                {links.length === 0 && <p className="mt-auto border-t border-[#f0edf2] pt-3 text-[10px] text-[#8b8491]">Chưa có trang quản lý để mở.</p>}
              </article>
            ))}
          </div>
        </section>

        <section className="mt-5 rounded-2xl border border-[#e7e1eb] bg-white" aria-labelledby="recent-students-title">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#eeeaf1] px-4 py-4 sm:px-5">
            <div><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#85758f]">Hồ sơ được liên kết</p><h2 id="recent-students-title" className="mt-1 text-base font-semibold text-[#393046]">Sinh viên gần đây</h2></div>
            <Link href={SCHOOL_ADMIN_ROUTES.students} data-testid="link-dashboard-students" className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-[#705982] hover:bg-[#f5f1f8]">
              Danh sách sinh viên <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
          {!hasSchoolId || schoolAccess.isError ? (
            <p className="px-5 py-6 text-center text-xs text-[#817989]" data-testid="empty-students-unavailable">Chưa có mã trường hợp lệ để truy vấn sinh viên.</p>
          ) : studentsQuery.isLoading ? (
            <div className="p-5"><LoadingRows rows={4} /></div>
          ) : studentsQuery.isError ? (
            <div className="p-4"><QueryError label="danh sách sinh viên" onRetry={() => { void studentsQuery.refetch(); }} /></div>
          ) : students.length === 0 ? (
            <div className="px-5 py-8 text-center" data-testid="empty-school-students">
              <Users className="mx-auto h-5 w-5 text-[#988ca0]" aria-hidden="true" />
              <p className="mt-2 text-xs font-semibold text-[#554b5f]">Chưa có sinh viên được liên kết</p>
              <p className="mt-1 text-[11px] text-[#8d8593]">Khi có hồ sơ, sinh viên gần đây sẽ được liệt kê tại đây.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] text-sm">
                <thead><tr className="bg-[#faf9fb] text-left">
                  <th scope="col" className="px-5 py-3 text-[11px] font-semibold text-[#777080]">Sinh viên</th>
                  <th scope="col" className="px-4 py-3 text-[11px] font-semibold text-[#777080]">Ngành</th>
                  <th scope="col" className="px-4 py-3 text-[11px] font-semibold text-[#777080]">GPA</th>
                  <th scope="col" className="px-4 py-3 text-[11px] font-semibold text-[#777080]">Trạng thái</th>
                </tr></thead>
                <tbody className="divide-y divide-[#f0edf2]">
                  {students.map((student) => (
                    <tr key={student.id} className="transition-colors hover:bg-[#fcfbfd]" data-testid={`row-school-student-${student.id}`}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#eee8f2] text-xs font-semibold text-[#725783]">{student.fullName?.slice(0, 1) ?? "?"}</div>
                          <div><span className="font-medium text-[#453b50]">{student.fullName}</span><p className="text-xs text-[#928a98]">{student.email}</p></div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-[#655d6e]">{student.major ?? "—"}</td>
                      <td className="px-4 py-3 text-xs font-medium text-[#655d6e]">{student.gpa ?? "—"}</td>
                      <td className="px-4 py-3">
                        <Badge className={student.status === "hired"
                          ? "border border-[#d8e5bf] bg-[#f0f5e8] text-[#5d7041]"
                          : student.status === "looking"
                            ? "border border-[#d9e2ec] bg-[#eef3f7] text-[#536c7d]"
                            : "border border-[#e8e2ec] bg-[#f5f2f7] text-[#766b7f]"}>
                          {student.status === "hired" ? "Có việc làm" : student.status === "looking" ? "Đang tìm việc" : student.status ?? "Chưa cập nhật"}
                        </Badge>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] text-[#928a98]">
          <span>CareerConnect.vn · Quản trị trường</span>
          <span>Dữ liệu hiển thị theo trường được liên kết với tài khoản</span>
        </footer>
      </div>
    </SchoolAdminLayout>
  );
}
