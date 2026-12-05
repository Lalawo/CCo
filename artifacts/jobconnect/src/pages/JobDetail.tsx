import { useGetJob, getGetJobQueryKey, getListCandidateApplicationsQueryKey, useCreateApplication } from "@workspace/api-client-react";
import { useParams, useLocation, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import PublicLayout from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Building2, MapPin, Briefcase, Clock, ChevronLeft, Bookmark, Share2, CheckCircle, Camera } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { MOCK_JOBS } from "@/data/mockJobs";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { useAuth } from "@/contexts/AuthContext";
import { useSavedItems } from "@/hooks/use-saved-items";

function queryErrorMessage(error: unknown) {
  if (error instanceof Error) {
    const status = "status" in error ? (error as Error & { status?: number }).status : undefined;
    if (status === 401) return "Cần đăng nhập để xem thông tin này. " + error.message;
    if (status === 403) return "Bạn không có quyền xem thông tin này. " + error.message;
    return error.message;
  }
  return "Vui lòng thử lại sau.";
}

export default function JobDetail() {
  const { data: siteFeatures } = useSiteFeatures();
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [applied, setApplied] = useState(false);
  const { items: savedItems, toggle: toggleSavedItem } = useSavedItems();
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const numId = Number(id);
  const saved = savedItems.some(item => item.kind === "job" && item.id === String(numId));
  const mockJob = MOCK_JOBS.find(j => j.id === numId);
  const candidateId = user?.profileType === "candidate" ? user.profileId : undefined;
  const { data: apiJob, isLoading, isError, error } = useGetJob(
    numId,
    { query: { queryKey: getGetJobQueryKey(numId), enabled: Number.isFinite(numId) && !mockJob } }
  );
  const { mutate: createApplication, isPending } = useCreateApplication({
    mutation: {
      onSuccess: () => {
        setApplied(true);
        void queryClient.invalidateQueries({ queryKey: getListCandidateApplicationsQueryKey() });
        toast({ title: "Ứng tuyển thành công!", description: "Hồ sơ đã được API xác nhận." });
      },
      onError: error => toast({ title: "Không thể gửi hồ sơ", description: queryErrorMessage(error), variant: "destructive" }),
    },
  });
  const job = apiJob || mockJob;
  const authorName = apiJob?.companyName || apiJob?.schoolName || mockJob?.companyName || "Thông tin doanh nghiệp chưa cập nhật";
  const authorHref = apiJob?.schoolId ? `/truong-hoc/${apiJob.schoolId}` : apiJob?.companyId ? `/doanh-nghiep/${apiJob.companyId}` : "/doanh-nghiep";

  function handleApply() {
    if (mockJob && !apiJob) {
      toast({ title: "Tin DEMO", description: "Không thể ứng tuyển vào dữ liệu mẫu.", variant: "destructive" });
      return;
    }
    if (!candidateId) {
      toast({ title: "Chưa có hồ sơ ứng viên liên kết", description: "Hãy đăng nhập bằng tài khoản có hồ sơ ứng viên để gửi hồ sơ.", variant: "destructive" });
      return;
    }
    createApplication(
      { data: { candidateId, jobId: numId, type: "job" } },
    );
  }

  if (isLoading) {
    return (
      <PublicLayout>
        <div className="container mx-auto px-4 py-10">
          <div className="h-96 bg-slate-100 animate-pulse rounded-2xl" />
        </div>
      </PublicLayout>
    );
  }

  if (isError || !job) {
    return (
      <PublicLayout>
        <div role="alert" className="container mx-auto px-4 py-20 text-center">
          <h2 className="text-2xl font-bold mb-4">{isError ? "Không thể tải việc làm" : "Không tìm thấy việc làm"}</h2>
          {isError && <p className="text-sm text-red-700 mb-4">{queryErrorMessage(error)}</p>}
          <Button asChild><Link href="/viec-lam">← Quay lại danh sách</Link></Button>
        </div>
      </PublicLayout>
    );
  }

  const jobTypeDisplay = job.jobType === "full-time" ? "Toàn thời gian"
    : job.jobType === "part-time" ? "Bán thời gian"
    : job.jobType || "Chưa cập nhật";

  return (
    <PublicLayout>
      {/* Breadcrumb */}
      <div className="bg-slate-50 border-b">
        <div className="container mx-auto px-4 py-3">
          <button onClick={() => navigate("/viec-lam")} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary transition-colors">
            <ChevronLeft className="w-4 h-4" /> Quay lại Việc làm
          </button>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">

          {/* ── Main content ── */}
          <div className="flex-1 min-w-0 space-y-5">

            {/* Header card */}
            <div className="bg-white rounded-2xl border p-6 shadow-sm">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-primary/10 to-rose-50 border flex items-center justify-center shrink-0 text-2xl font-extrabold text-primary">
                   {authorName[0]}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start gap-2 flex-wrap mb-1">
                    <h1 className="text-2xl font-bold font-display">{job.title}</h1>
                    {apiJob?.status === "active" && <Badge className="bg-green-50 text-green-700 border-green-200">Đang tuyển</Badge>}
                    {mockJob && <Badge className="bg-amber-100 text-amber-900 border-amber-300">DEMO · tin mẫu, không phải tuyển dụng thật</Badge>}
                  </div>
                   <Link href={authorHref} className="text-primary font-semibold hover:underline">{authorName}</Link>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 mb-6">
                {job.location && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border rounded-xl text-sm text-slate-600">
                    <MapPin className="w-4 h-4 text-slate-400" />{job.location}
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border rounded-xl text-sm text-slate-600">
                  <Briefcase className="w-4 h-4 text-slate-400" />{jobTypeDisplay}
                </span>
                {mockJob?.workMode && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border rounded-xl text-sm text-slate-600">
                    <Clock className="w-4 h-4 text-slate-400" />{mockJob.workMode}
                  </span>
                )}
                {job.industry && (
                  <span className="px-3 py-1.5 bg-violet-50 border border-violet-200 rounded-xl text-sm text-violet-700 font-medium">
                    {job.industry}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap gap-2.5">
                {mockJob && !apiJob ? (
                  <Button disabled className="rounded-xl px-8" variant="outline">DEMO · Không thể ứng tuyển</Button>
                ) : applied ? (
                  <Button disabled className="rounded-xl gap-2 bg-green-600 text-white">
                    <CheckCircle className="w-4 h-4" /> Đã ứng tuyển
                  </Button>
                ) : (
                  <Button onClick={handleApply} disabled={isPending || !candidateId} size="lg" className="rounded-xl px-8">
                    {isPending ? "Đang gửi..." : candidateId ? "Ứng tuyển ngay" : "Cần hồ sơ ứng viên để ứng tuyển"}
                  </Button>
                )}
                <Button variant="outline" size="lg" className="rounded-xl gap-2"
                  data-testid="button-save-job-detail"
                  onClick={() => {
                    toggleSavedItem({
                      id: String(job.id),
                      kind: "job",
                      title: job.title || "Tin tuyển dụng",
                      subtitle: authorName,
                      href: `/viec-lam/${job.id}`,
                    });
                    toast({
                      title: saved ? "Đã bỏ lưu việc làm" : "Đã lưu trên thiết bị này",
                      description: "Danh sách đã lưu không đồng bộ với tài khoản CareerConnect.",
                    });
                  }}>
                  <Bookmark className={`w-4 h-4 ${saved ? "fill-primary text-primary" : ""}`} />
                  {saved ? "Đã lưu" : "Lưu"}
                </Button>
                <Button variant="ghost" size="lg" className="rounded-xl gap-2"
                  onClick={() => { navigator.clipboard?.writeText(window.location.href); toast({ title: "Đã sao chép link!" }); }}>
                  <Share2 className="w-4 h-4" /> Chia sẻ
                </Button>
              </div>
            </div>

            {/* Job description */}
            <div className="bg-white rounded-2xl border p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4">Mô tả công việc</h2>
              <p className="text-slate-600 leading-relaxed mb-4">
                {job.description || "Chưa có mô tả được cung cấp."}
              </p>
            </div>

            {/* Requirements */}
            {apiJob?.requirements && <div className="bg-white rounded-2xl border p-6 shadow-sm">
              <h2 className="text-lg font-bold mb-4">Yêu cầu ứng viên</h2>
              <p className="text-slate-600 leading-relaxed whitespace-pre-wrap">{apiJob.requirements}</p>
            </div>}
          </div>

          {/* ── Sidebar ── */}
          <div className="w-full lg:w-80 space-y-4 shrink-0">

            {/* Company info */}
            <div className="bg-white rounded-2xl border p-5 shadow-sm">
              <h3 className="font-bold mb-4 text-sm">Thông tin công ty</h3>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center text-lg font-bold text-slate-600">
                  {(job.companyName || "?")[0]}
                </div>
                <div>
                  <p className="font-semibold text-sm text-slate-800">{job.companyName}</p>
                  <p className="text-xs text-slate-400">{job.industry}</p>
                </div>
              </div>
                <div className="space-y-2.5 text-sm text-slate-600 mb-4">
                 {job.location && <div className="flex items-center gap-2"><MapPin className="w-4 h-4 text-slate-400 shrink-0" />{job.location}</div>}
              </div>
              <Button variant="outline" className="w-full rounded-xl text-sm" asChild>
                <Link href="/doanh-nghiep">Xem trang công ty</Link>
              </Button>
            </div>

            {/* Company Tour */}
            {siteFeatures?.companyTourVisible === true && <div className="bg-orange-50 border border-orange-200 rounded-2xl p-5">
              <div className="flex items-center gap-2 mb-2">
                <Camera className="w-5 h-5 text-orange-600" />
                <h3 className="font-bold text-sm text-orange-800">Company Tour</h3>
              </div>
              <p className="text-xs text-orange-700 mb-3">Đăng ký tham quan văn phòng trước khi quyết định ứng tuyển!</p>
              <Button size="sm" className="w-full bg-orange-500 hover:bg-orange-600 text-white rounded-xl border-0" asChild>
                <Link href="/tham-quan">Đăng ký Tour</Link>
              </Button>
            </div>}

            {/* Application tips */}
            <div className="bg-gradient-to-br from-primary/5 to-rose-50 rounded-2xl border border-primary/20 p-5">
              <h3 className="font-bold mb-2 text-sm">💡 Mẹo ứng tuyển</h3>
              <ul className="text-xs text-slate-600 space-y-1.5">
                <li>✓ Đọc kỹ mô tả công việc trước khi nộp</li>
                <li>✓ Customize CV phù hợp với vị trí này</li>
                <li>✓ Viết cover letter nêu rõ điểm phù hợp</li>
                <li>✓ Nộp sớm để tăng cơ hội được xem</li>
              </ul>
            </div>

          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
