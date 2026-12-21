import {
  useGetDashboardStats,
  getGetDashboardStatsQueryKey,
  useListJobs,
  getListJobsQueryKey,
  useListInternships,
  getListInternshipsQueryKey,
  useListCompanies,
  getListCompaniesQueryKey,
  useListSchools,
  getListSchoolsQueryKey,
  type Job,
  type Internship,
  type Company,
  type School,
} from "@workspace/api-client-react";
import { ArrowUpRight, Building2, BriefcaseBusiness, GraduationCap, MapPin, RefreshCw } from "lucide-react";
import { Link } from "wouter";

function LoadingRows() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {[0, 1].map((item) => (
        <div key={item} className="h-24 animate-pulse rounded-lg border border-[#e6e8ed] bg-[#f1f3f6]" />
      ))}
    </div>
  );
}

function QueryNotice({ error, retry }: { error: boolean; retry: () => void }) {
  return (
    <div className="rounded-lg border border-[#e6e8ed] bg-white p-5 text-sm text-[#596477]">
      <p>{error ? "Chưa tải được danh mục lúc này." : "Chưa có nội dung được trả về trong danh mục này."}</p>
      {error && (
        <button type="button" onClick={retry} className="mt-3 inline-flex items-center gap-2 font-semibold text-[#bd2049] hover:underline" data-testid="button-retry-catalog">
          <RefreshCw className="h-3.5 w-3.5" /> Thử tải lại
        </button>
      )}
    </div>
  );
}

function JobCard({ job }: { job: Job }) {
  const salary = job.salaryMin != null || job.salaryMax != null
    ? `${job.salaryMin?.toLocaleString("vi-VN") ?? "Thỏa thuận"}${job.salaryMax != null ? ` – ${job.salaryMax.toLocaleString("vi-VN")}` : ""} đ`
    : "Mức lương chưa cập nhật";
  return (
    <Link href={`/viec-lam/${job.id}`} className="group flex min-w-0 items-start justify-between gap-4 rounded-lg border border-[#e5e7ec] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#d796a7] hover:shadow-[0_12px_30px_-22px_rgba(32,42,62,.2)]" data-testid={`link-job-${job.id}`}>
      <div className="min-w-0">
        <p className="line-clamp-1 font-semibold text-[#202b40] group-hover:text-[#bd2049]">{job.title}</p>
        <p className="mt-1 line-clamp-1 text-sm text-[#697487]">{job.companyName || job.schoolName || "Đơn vị đăng tuyển chưa nêu tên"}</p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-[#858d9a]"><MapPin className="h-3.5 w-3.5" />{job.province || job.location}</p>
      </div>
      <span className="shrink-0 text-right text-xs font-medium text-[#596477]">{salary}</span>
    </Link>
  );
}

function InternshipCard({ item }: { item: Internship }) {
  return (
    <Link href={`/thuc-tap/${item.id}`} className="group flex min-w-0 items-start justify-between gap-4 rounded-lg border border-[#e5e7ec] bg-white p-4 transition hover:-translate-y-0.5 hover:border-[#d796a7] hover:shadow-[0_12px_30px_-22px_rgba(32,42,62,.2)]" data-testid={`link-internship-${item.id}`}>
      <div className="min-w-0">
        <p className="line-clamp-1 font-semibold text-[#202b40] group-hover:text-[#bd2049]">{item.title}</p>
        <p className="mt-1 line-clamp-1 text-sm text-[#697487]">{item.companyName || "Đơn vị đăng tuyển chưa nêu tên"}</p>
        <p className="mt-2 flex items-center gap-1.5 text-xs text-[#858d9a]"><MapPin className="h-3.5 w-3.5" />{item.province || item.location}</p>
      </div>
      <span className="shrink-0 text-right text-xs font-medium text-[#596477]">{item.duration || "Thời hạn chưa cập nhật"}</span>
    </Link>
  );
}

function DirectoryCard({ href, name, meta, id, testId }: { href: string; name: string; meta: string; id: number; testId: string }) {
  return (
    <Link href={href} className="group flex items-center gap-3 rounded-lg border border-[#e5e7ec] bg-white p-4 transition hover:border-[#d796a7] hover:bg-white" data-testid={`${testId}-${id}`}>
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#f9edf0] text-[#bd2049]">
        {testId.startsWith("link-company") ? <Building2 className="h-5 w-5" /> : <GraduationCap className="h-5 w-5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-semibold text-[#202b40] group-hover:text-[#bd2049]">{name}</span>
        <span className="mt-1 block truncate text-xs text-[#7b8494]">{meta}</span>
      </span>
      <ArrowUpRight className="h-4 w-4 shrink-0 text-[#9ba2ae] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#bd2049]" />
    </Link>
  );
}

export default function CatalogHighlights() {
  const stats = useGetDashboardStats({ query: { queryKey: getGetDashboardStatsQueryKey() } });
  const jobs = useListJobs({ limit: 4 }, { query: { queryKey: getListJobsQueryKey({ limit: 4 }) } });
  const internships = useListInternships({ limit: 4 }, { query: { queryKey: getListInternshipsQueryKey({ limit: 4 }) } });
  const companies = useListCompanies({ limit: 4 }, { query: { queryKey: getListCompaniesQueryKey({ limit: 4 }) } });
  const schools = useListSchools({}, { query: { queryKey: getListSchoolsQueryKey({}) } });

  const counts = [
    { label: "Việc làm", count: stats.data?.totalJobs, icon: BriefcaseBusiness },
    { label: "Thực tập", count: stats.data?.totalInternships, icon: GraduationCap },
    { label: "Doanh nghiệp", count: stats.data?.totalCompanies, icon: Building2 },
    { label: "Trường học", count: stats.data?.totalSchools, icon: GraduationCap },
  ];

  return (
    <section className="bg-[#f7f8fa] py-14 sm:py-16" aria-labelledby="catalog-heading">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div className="flex flex-col justify-between gap-6 border-b border-[#e3e6ec] pb-8 md:flex-row md:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[.2em] text-[#bd2049]">Cơ hội mới nhất</p>
            <h2 id="catalog-heading" className="mt-3 font-display text-3xl font-bold tracking-tight text-[#172235] sm:text-4xl">Khám phá cơ hội nghề nghiệp</h2>
            <p className="mt-3 max-w-xl text-sm leading-6 text-[#6f7889]">Việc làm, thực tập, doanh nghiệp và trường học từ dữ liệu hiện có trên hệ thống.</p>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-3">
            {counts.map(({ label, count, icon: Icon }) => (
              <div key={label} className="flex items-center gap-2.5" data-testid={`stat-catalog-${label}`}>
                <Icon className="h-4 w-4 text-[#bd2049]" />
                <span className="text-sm text-[#697487]">
                  <strong className="mr-1 font-semibold text-[#26334a]">{stats.isLoading ? "…" : count?.toLocaleString("vi-VN") ?? "—"}</strong>{label}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-9 grid gap-8 lg:grid-cols-2">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#202b40]">Việc làm</h3>
              <Link href="/viec-lam" className="text-xs font-semibold text-[#bd2049] hover:underline">Xem danh mục</Link>
            </div>
            {jobs.isLoading ? <LoadingRows /> : jobs.isError || !jobs.data?.length ? <QueryNotice error={jobs.isError} retry={() => void jobs.refetch()} /> : <div className="grid gap-3">{jobs.data.slice(0, 4).map((job) => <JobCard key={job.id} job={job} />)}</div>}
          </div>
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#202b40]">Thực tập</h3>
              <Link href="/thuc-tap" className="text-xs font-semibold text-[#bd2049] hover:underline">Xem danh mục</Link>
            </div>
            {internships.isLoading ? <LoadingRows /> : internships.isError || !internships.data?.length ? <QueryNotice error={internships.isError} retry={() => void internships.refetch()} /> : <div className="grid gap-3">{internships.data.slice(0, 4).map((item) => <InternshipCard key={item.id} item={item} />)}</div>}
          </div>
        </div>

        <div className="mt-12 grid gap-8 border-t border-[#e3e6ec] pt-9 lg:grid-cols-2">
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#202b40]">Doanh nghiệp</h3>
              <Link href="/doanh-nghiep" className="text-xs font-semibold text-[#bd2049] hover:underline">Mở danh bạ</Link>
            </div>
            {companies.isLoading ? <LoadingRows /> : companies.isError || !companies.data?.length ? <QueryNotice error={companies.isError} retry={() => void companies.refetch()} /> : <div className="grid gap-3 sm:grid-cols-2">{companies.data.slice(0, 4).map((company: Company) => <DirectoryCard key={company.id} id={company.id} testId="link-company" href={`/doanh-nghiep/${company.id}`} name={company.name} meta={[company.industry, company.province].filter(Boolean).join(" · ")} />)}</div>}
          </div>
          <div>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="font-display text-xl font-bold text-[#202b40]">Trường học</h3>
              <Link href="/truong-hoc" className="text-xs font-semibold text-[#bd2049] hover:underline">Mở danh bạ</Link>
            </div>
            {schools.isLoading ? <LoadingRows /> : schools.isError || !schools.data?.length ? <QueryNotice error={schools.isError} retry={() => void schools.refetch()} /> : <div className="grid gap-3 sm:grid-cols-2">{schools.data.slice(0, 4).map((school: School) => <DirectoryCard key={school.id} id={school.id} testId="link-school" href={`/truong-hoc/${school.id}`} name={school.name} meta={[school.type, school.province].filter(Boolean).join(" · ")} />)}</div>}
          </div>
        </div>
        <p className="mt-8 max-w-4xl border-l-2 border-[#d796a7] pl-4 text-xs leading-5 text-[#788294]">
          Số liệu là bản ghi danh mục do API trả về; không đồng nghĩa người dùng đã xác minh, và không phải chỉ báo về mức độ phổ biến.
        </p>
      </div>
    </section>
  );
}