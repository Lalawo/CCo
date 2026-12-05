import { useGetSchool, getGetSchoolQueryKey, useListInternships, getListInternshipsQueryKey } from "@workspace/api-client-react";
import { useParams, useLocation, Link } from "wouter";
import PublicLayout from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { GraduationCap, MapPin, Users, ChevronLeft, Globe, Clock, DollarSign } from "lucide-react";
import HutechOverview from "@/components/schools/HutechOverview";
import { HUTECH_SCHOOL_ID } from "@/data/hutech-admissions";

export default function SchoolDetail() {
  const { id } = useParams<{ id: string }>();
  const [, navigate] = useLocation();

  const schoolId = Number(id);
  const { data: school, isLoading } = useGetSchool(schoolId, { query: { queryKey: getGetSchoolQueryKey(schoolId) } });
  const { data: availableInternships } = useListInternships({ limit: 100 }, { query: { queryKey: getListInternshipsQueryKey({ limit: 100 }) } });
  const internships = availableInternships?.filter(internship => internship.schoolId === schoolId);

  if (isLoading) {
    return <PublicLayout><div className="container mx-auto px-4 py-10"><div className="h-96 bg-slate-100 animate-pulse rounded-2xl"/></div></PublicLayout>;
  }

  if (!school) {
    return <PublicLayout><div className="container mx-auto px-4 py-20 text-center"><p>Không tìm thấy trường.</p></div></PublicLayout>;
  }

  return (
    <PublicLayout>
      <div className="bg-slate-50 border-b">
        <div className="container mx-auto px-4 py-3">
          <button onClick={() => navigate("/truong-hoc")} className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-primary transition-colors">
            <ChevronLeft className="w-4 h-4" /> Quay lại Trường học
          </button>
        </div>
      </div>

      {/* Cover */}
      <div className="bg-gradient-to-br from-violet-900 to-slate-900 h-40 relative">
        <div className="absolute inset-0 opacity-20 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-violet-500 to-transparent" />
        <div className="container mx-auto px-4 h-full flex items-end pb-0">
          <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-lg flex items-center justify-center translate-y-10">
            <GraduationCap className="w-10 h-10 text-violet-500" />
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 pt-14 pb-8">
        <div className="flex flex-col lg:flex-row gap-8">
          <div className="flex-1 min-w-0 space-y-6">
            <div className="bg-white rounded-2xl border p-6 shadow-sm">
              <h1 className="text-2xl font-bold font-display mb-2">{school.name}</h1>
              <div className="flex flex-wrap gap-4 text-sm text-slate-600">
                <div className="flex items-center gap-1.5"><MapPin className="w-4 h-4 text-slate-400" />{school.province}</div>
                <div className="flex items-center gap-1.5"><Users className="w-4 h-4 text-slate-400" />{Number(id) === HUTECH_SCHOOL_ID ? "Số sinh viên: chưa xác minh" : `${(school.studentCount || 0).toLocaleString()} sinh viên`}</div>
                {school.website && (
                  <a href={school.website} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-primary hover:underline">
                    <Globe className="w-4 h-4" />{school.website}
                  </a>
                )}
              </div>
            </div>

            {school.description && (
              <div className="bg-white rounded-2xl border p-6 shadow-sm">
                <h2 className="text-lg font-bold mb-4">Giới thiệu</h2>
                <p className="text-slate-600 text-sm leading-relaxed">{school.description}</p>
              </div>
            )}

            {Number(id) === HUTECH_SCHOOL_ID && <HutechOverview />}

            {internships && internships.length > 0 && (
              <div className="bg-white rounded-2xl border p-6 shadow-sm">
                <h2 className="text-lg font-bold mb-5">Chương trình thực tập ({internships.length})</h2>
                <div className="space-y-4">
                  {internships.map((internship) => (
                    <Link key={internship.id} href={`/thuc-tap/${internship.id}`} className="block group">
                      <div className="border rounded-xl p-4 hover:border-blue-300/50 hover:bg-slate-50 transition-all">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-semibold text-sm group-hover:text-primary mb-1">{internship.title}</h3>
                            <p className="text-xs text-slate-500 mb-2">{internship.companyName}</p>
                            <div className="flex flex-wrap gap-2">
                              <span className="text-xs text-slate-500 flex items-center gap-1"><Clock className="w-3 h-3" />{internship.duration}</span>
                              {internship.stipend && <span className="text-xs text-green-700 flex items-center gap-1"><DollarSign className="w-3 h-3" />${internship.stipend}/tháng</span>}
                            </div>
                          </div>
                          <Button size="sm" variant="outline" className="shrink-0 rounded-lg text-xs">Ứng tuyển</Button>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="w-full lg:w-72 shrink-0 space-y-5">
            <div className="bg-white rounded-2xl border p-5 shadow-sm">
              <h3 className="font-bold mb-4 text-sm">Thông tin trường</h3>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between py-2 border-b">
                  <span className="text-slate-500">Loại trường</span>
                  <span className="font-medium">Đại học</span>
                </div>
                <div className="flex justify-between py-2 border-b">
                  <span className="text-slate-500">Địa điểm</span>
                  <span className="font-medium">{school.province}</span>
                </div>
                <div className="flex justify-between py-2">
                  <span className="text-slate-500">Số sinh viên</span>
                  <span className="font-medium">{Number(id) === HUTECH_SCHOOL_ID ? "Chưa xác minh" : (school.studentCount || 0).toLocaleString()}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
