import { useGetInternship, getGetInternshipQueryKey, getListCandidateApplicationsQueryKey, useCreateApplication } from "@workspace/api-client-react";
import { useParams, useLocation, Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import PublicLayout from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Building2, MapPin, Clock, DollarSign, ChevronLeft, Bookmark, CheckCircle, GraduationCap } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";

function queryErrorMessage(error: unknown) {
  if (error instanceof Error) {
    const status = "status" in error ? (error as Error & { status?: number }).status : undefined;
    if (status === 401) return "Cần đăng nhập để xem thông tin này. " + error.message;
    if (status === 403) return "Bạn không có quyền xem thông tin này. " + error.message;
    return error.message;
  }
  return "Vui lòng thử lại sau.";
}

export default function InternshipDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();
  const [applied, setApplied] = useState(false);
  const { toast } = useToast();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const candidateId = user?.profileType === "candidate" ? user.profileId : undefined;

  const internshipId = Number(id);
  const { data: internship, isLoading, isError, error } = useGetInternship(internshipId, {
    query: { queryKey: getGetInternshipQueryKey(internshipId) },
  });
  const { mutate: createApplication, isPending } = useCreateApplication({
    mutation: {
      onSuccess: () => {
        setApplied(true);
        void queryClient.invalidateQueries({ queryKey: getListCandidateApplicationsQueryKey() });
        toast({ title: "Ứng tuyển thực tập thành công!", description: "Hồ sơ đã được API xác nhận." });
      },
      onError: error => toast({ title: "Không thể gửi hồ sơ", description: queryErrorMessage(error), variant: "destructive" }),
    },
  });

  function handleApply() {
    if (!candidateId) {
      toast({
        title: "Chưa có hồ sơ ứng viên liên kết",
        description: "Hãy đăng nhập bằng tài khoản có hồ sơ ứng viên để gửi hồ sơ; luồng sinh viên vẫn ở cổng riêng.",
        variant: "destructive",
      });
      return;
    }
    createApplication(
      { data: { candidateId, jobId: internshipId, type: "internship" } },
    );
  }

  if (isLoading) {
    return <PublicLayout><div className="container mx-auto px-4 py-10"><div className="h-96 bg-slate-100 animate-pulse rounded-2xl" /></div></PublicLayout>;
  }

  if (isError || !internship) {
    return <PublicLayout><div role="alert" className="container mx-auto px-4 py-20 text-center"><p>{isError ? "Không thể tải vị trí thực tập." : "Không tìm thấy vị trí thực tập."}</p>{isError && <p className="text-sm text-red-700 mt-2">{queryErrorMessage(error)}</p>}<Button asChild variant="outline" className="mt-5"><Link href="/thuc-tap">Quay lại danh sách</Link></Button></div></PublicLayout>;
  }

  return (
    <PublicLayout>
      <div className="bg-slate-50 border-b">
        <div className="container mx-auto px-4 py-3">
          <button onClick={() => navigate("/thuc-tap")} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary transition-colors">
            <ChevronLeft className="w-4 h-4" /> Quay lại Thực tập
          </button>
        </div>
      </div>

      <div className="container mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 min-w-0 space-y-6">
            <div className="bg-white rounded-2xl border p-6 shadow-sm">
              <div className="flex items-start gap-4 mb-5">
                <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-100 to-indigo-100 border flex items-center justify-center shrink-0">
                  <GraduationCap className="w-8 h-8 text-blue-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-start gap-2 flex-wrap mb-1">
                    <h1 className="text-2xl font-bold font-display">{internship.title}</h1>
                    {internship.status === "active" && <Badge className="bg-blue-50 text-blue-700 border-blue-200">Đang tuyển</Badge>}
                  </div>
                  <p className="text-slate-600 font-medium">{internship.companyName}</p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 mb-5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border rounded-xl text-sm text-slate-600">
                  <MapPin className="w-4 h-4 text-slate-400" />{internship.location}
                </span>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border rounded-xl text-sm text-slate-600">
                  <Clock className="w-4 h-4 text-slate-400" />{internship.duration}
                </span>
                {internship.stipend != null && (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-50 border border-green-200 rounded-xl text-sm text-green-700 font-medium">
                    <DollarSign className="w-4 h-4" />Có trợ cấp
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-50 border rounded-xl text-sm text-slate-600">
                  {internship.industry}
                </span>
              </div>

              <div className="flex gap-3">
                {applied ? (
                  <Button disabled className="rounded-xl gap-2 bg-green-600">
                    <CheckCircle className="w-4 h-4" /> Đã ứng tuyển
                  </Button>
                ) : (
                  <Button onClick={handleApply} disabled={isPending} size="lg" className="rounded-xl px-8 bg-blue-600 hover:bg-blue-700">
                    {isPending ? "Đang gửi..." : "Ứng tuyển ngay"}
                  </Button>
                )}
                {!candidateId && !applied && <p className="text-xs text-slate-500 self-center">Cần hồ sơ ứng viên liên kết để gửi hồ sơ.</p>}
              </div>
            </div>

            {internship.description && (
              <div className="bg-white rounded-2xl border p-6 shadow-sm">
                <h2 className="text-lg font-bold mb-4">Mô tả chương trình thực tập</h2>
                <p className="text-slate-600 text-sm leading-relaxed">{internship.description}</p>
              </div>
            )}

            {internship.requirements && (
              <div className="bg-white rounded-2xl border p-6 shadow-sm">
                <h2 className="text-lg font-bold mb-4">Yêu cầu</h2>
                <div className="space-y-3">
                  {internship.requirements.split(".").filter(r => r.trim()).map((req, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <CheckCircle className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                      <span className="text-slate-600 text-sm">{req.trim()}.</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="w-full lg:w-80 shrink-0 space-y-5">
            <div className="bg-white rounded-2xl border p-5 shadow-sm">
              <h3 className="font-bold mb-4">Thông tin thực tập</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between py-2 border-b">
                  <span className="text-slate-500">Công ty</span>
                  <span className="font-medium">{internship.companyName}</span>
                </div>
                {internship.duration && <div className="flex justify-between py-2 border-b">
                  <span className="text-slate-500">Thời gian</span>
                  <span className="font-medium">{internship.duration}</span>
                </div>}
                <div className="flex justify-between py-2 border-b">
                  <span className="text-slate-500">Địa điểm</span>
                  <span className="font-medium">{internship.province}</span>
                </div>
                {internship.stipend && (
                  <div className="flex justify-between py-2">
                    <span className="text-slate-500">Trợ cấp</span>
                    <span className="font-medium text-green-600">Có trợ cấp</span>
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
