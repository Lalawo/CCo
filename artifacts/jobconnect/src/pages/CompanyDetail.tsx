import { useGetCompany, getGetCompanyQueryKey, useListJobs, getListJobsQueryKey } from "@workspace/api-client-react";
import { useParams, useLocation, Link } from "wouter";
import { useMemo } from "react";
import PublicLayout from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Building2, MapPin, Users, Briefcase, Globe, ChevronLeft } from "lucide-react";

export default function CompanyDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();

  const companyId = Number(id);
  const { data: company, isLoading: isCompanyLoading, isError: isCompanyError, error: companyError } = useGetCompany(companyId, {
    query: { queryKey: getGetCompanyQueryKey(companyId), enabled: Number.isFinite(companyId) },
  });
  const jobParams = { limit: 100 };
  const { data: recentJobs = [], isLoading: isJobsLoading, isError: isJobsError, error: jobsError } = useListJobs(jobParams, {
    query: { queryKey: getListJobsQueryKey(jobParams) },
  });
  const jobs = useMemo(() => recentJobs.filter(job => job.companyId === companyId), [recentJobs, companyId]);

  if (isCompanyLoading) {
    return <PublicLayout><div className="container mx-auto px-4 py-10"><div className="h-96 bg-slate-100 animate-pulse rounded-2xl" /></div></PublicLayout>;
  }

  if (isCompanyError || !company) {
    return <PublicLayout><div role="alert" className="container mx-auto px-4 py-20 text-center"><p>{isCompanyError ? "Không thể tải thông tin công ty." : "Không tìm thấy công ty."}</p>{isCompanyError && <p className="text-sm text-red-700 mt-2">{companyError instanceof Error ? companyError.message : "Vui lòng thử lại sau."}</p>}<Button asChild variant="outline" className="mt-5"><Link href="/doanh-nghiep">Quay lại danh sách</Link></Button></div></PublicLayout>;
  }

  return (
    <PublicLayout>
      <div className="bg-slate-50 border-b">
        <div className="container mx-auto px-4 py-3">
          <button onClick={() => navigate("/doanh-nghiep")} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary transition-colors">
            <ChevronLeft className="w-4 h-4" /> Quay lại Doanh nghiệp
          </button>
        </div>
      </div>

      {/* Cover */}
      <div className="bg-gradient-to-br from-slate-800 to-slate-900 h-48 relative">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-primary to-transparent" />
        <div className="container mx-auto px-4 h-full flex items-end pb-0">
          <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-lg flex items-center justify-center translate-y-10">
            <Building2 className="w-10 h-10 text-slate-400" />
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 pt-14 pb-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 min-w-0 space-y-6">
            <div className="bg-white rounded-2xl border p-6 shadow-sm">
              <div className="flex items-start justify-between flex-wrap gap-4 mb-4">
                <div>
                  <h1 className="text-2xl font-bold font-display mb-1">{company.name}</h1>
                  <p className="text-slate-500">{company.industry}</p>
                </div>
                {(company.openJobCount ?? 0) > 0 && <Badge className="bg-green-50 text-green-700 border-green-200">Có tin tuyển dụng</Badge>}
              </div>

              <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                <div className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-slate-400" />{company.province}</div>
                {company.size && <div className="flex items-center gap-1.5"><Users className="w-4 h-4 text-slate-400" />{company.size}</div>}
                <div className="flex items-center gap-1.5">
                  <Briefcase className="w-4 h-4 text-slate-400" />
                  <span className="text-primary font-semibold">{company.openJobCount == null ? "—" : company.openJobCount}</span> việc làm
                </div>
                {company.website && (
                  <a href={company.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-primary hover:underline">
                    <Globe className="w-4 h-4" />{company.website}
                  </a>
                )}
              </div>
            </div>

            {company.description && (
              <div className="bg-white rounded-2xl border p-6 shadow-sm">
                <h2 className="text-lg font-bold mb-4">Giới thiệu công ty</h2>
                <p className="text-slate-600 text-sm leading-relaxed">{company.description}</p>
              </div>
            )}

            {/* Jobs at this company */}
            <div className="bg-white rounded-2xl border p-6 shadow-sm">
              {isJobsLoading ? <p className="text-sm text-slate-500">Đang tải việc làm...</p> : isJobsError ? <div role="alert" className="text-sm text-red-700"><p>Không thể tải việc làm của doanh nghiệp.</p><p className="mt-1">{jobsError instanceof Error ? jobsError.message : "Vui lòng thử lại sau."}</p></div> : jobs.length > 0 ? (
                <>
                  <div className="flex items-center justify-between mb-5">
                    <div><h2 className="text-lg font-bold">Tin tuyển dụng gần đây</h2><p className="text-xs text-slate-500 mt-1">Đối chiếu trong tối đa 100 tin mới nhất của API.</p></div>
                  </div>
                  <div className="space-y-4">
                    {jobs.map((job) => (
                      <Link key={job.id} href={`/viec-lam/${job.id}`} className="block group">
                        <div className="border rounded-xl p-4 hover:border-primary/30 hover:bg-slate-50 transition-all">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1">
                              <h3 className="font-semibold text-sm group-hover:text-primary transition-colors mb-1">{job.title}</h3>
                              {job.location && <div className="text-xs text-slate-500 flex items-center gap-1"><MapPin className="w-3 h-3" />{job.location}</div>}
                            </div>
                            <Button size="sm" variant="outline" className="shrink-0 rounded-lg text-xs">Xem chi tiết</Button>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                </>
              ) : <p className="text-sm text-slate-500">Không tìm thấy tin thuộc doanh nghiệp trong tối đa 100 tin mới nhất.</p>}
            </div>
          </div>

          <div className="w-full lg:w-72 shrink-0 space-y-5">
            <div className="bg-white rounded-2xl border p-5 shadow-sm">
              <h3 className="font-bold mb-4 text-sm">Thông tin chung</h3>
              <div className="space-y-3 text-sm">
                {company.size && <div className="flex justify-between py-2 border-b">
                  <span className="text-slate-500">Quy mô</span>
                  <span className="font-medium">{company.size}</span>
                </div>}
                <div className="flex justify-between py-2 border-b">
                  <span className="text-slate-500">Ngành nghề</span>
                  <span className="font-medium text-right max-w-32 leading-snug">{company.industry}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-500">Địa điểm</span>
                  <span className="font-medium">{company.province}</span>
                </div>
              </div>
            </div>
            <Button className="w-full rounded-xl" asChild>
              <Link href="/viec-lam">Xem tất cả việc làm</Link>
            </Button>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
