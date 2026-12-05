import { useState } from "react";
import { useListCandidates, getListCandidatesQueryKey } from "@workspace/api-client-react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Search, GraduationCap, Briefcase, Users, Star, MapPin, Filter, Download, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

const EXPERIENCE_FILTERS = ["Tất cả", "Sinh viên", "0 - 1 năm", "1 - 3 năm", "3 - 5 năm", "5+ năm"];
const SKILL_FILTERS = ["Tất cả", "JavaScript", "Python", "Java", "Marketing", "Finance", "Design"];

export default function TalentPool() {
  const [search, setSearch] = useState("");
  const [expFilter, setExpFilter] = useState("Tất cả");

  const { data: candidates, isLoading } = useListCandidates({}, { query: { queryKey: getListCandidatesQueryKey({}) } });

  const filtered = candidates?.filter(c => {
    if (!search) return true;
    return (
      c.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      c.skills?.toLowerCase().includes(search.toLowerCase()) ||
      c.major?.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-start justify-between flex-wrap gap-3">
          <div>
            <h2 className="text-2xl font-bold font-display">Talent Pool</h2>
            <p className="text-slate-500 text-sm mt-0.5">Tìm kiếm và quản lý ứng viên tiềm năng.</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-2">
              <Download className="w-4 h-4" /> Xuất Excel
            </Button>
            <Button size="sm" className="gap-2">
              <UserPlus className="w-4 h-4" /> Thêm ứng viên
            </Button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="bg-white rounded-2xl border shadow-sm p-5">
          <div className="flex flex-col sm:flex-row gap-3 mb-4">
            <div className="flex-1 flex items-center gap-2 bg-slate-50 border rounded-xl px-3 py-2.5">
              <Search className="w-4 h-4 text-slate-400 shrink-0" />
              <input
                type="text"
                placeholder="Tìm theo tên, kỹ năng, ngành học..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full outline-none bg-transparent text-sm text-slate-800 placeholder:text-slate-400"
              />
            </div>
            <Button variant="outline" className="gap-2 shrink-0">
              <Filter className="w-4 h-4" /> Bộ lọc nâng cao
            </Button>
          </div>
          <div className="flex gap-2 flex-wrap">
            <span className="text-xs text-slate-500 self-center">Kinh nghiệm:</span>
            {EXPERIENCE_FILTERS.map(f => (
              <button
                key={f}
                onClick={() => setExpFilter(f)}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${expFilter === f ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        {/* Stats bar */}
        <div className="grid grid-cols-3 gap-4">
          {[
            { icon: Users, label: "Tổng ứng viên", value: candidates?.length ?? 0, color: "text-blue-600 bg-blue-50" },
            { icon: GraduationCap, label: "Sinh viên", value: candidates?.filter(c => (c.experienceYears ?? 0) === 0).length ?? 0, color: "text-violet-600 bg-violet-50" },
            { icon: Briefcase, label: "Đã có việc", value: candidates?.filter(c => (c.experienceYears ?? 0) > 0).length ?? 0, color: "text-emerald-600 bg-emerald-50" },
          ].map((stat, i) => {
            const Icon = stat.icon;
            return (
              <div key={i} className="bg-white rounded-2xl border p-4 flex items-center gap-3 shadow-sm">
                <div className={`w-10 h-10 rounded-xl ${stat.color} flex items-center justify-center shrink-0`}>
                  <Icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-xl font-bold">{stat.value}</p>
                  <p className="text-xs text-slate-500">{stat.label}</p>
                </div>
              </div>
            );
          })}
        </div>

        {/* Candidate grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[1,2,3,4].map(i => <div key={i} className="h-48 bg-slate-100 animate-pulse rounded-2xl" />)}
          </div>
        ) : (
          <>
            <p className="text-sm text-slate-500">
              Hiển thị <span className="font-semibold text-slate-800">{filtered?.length ?? 0}</span> ứng viên
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {filtered?.map((candidate) => (
                <div key={candidate.id} className="bg-white rounded-2xl border shadow-sm p-5 hover:shadow-md transition-shadow group">
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary/20 to-rose-100 flex items-center justify-center shrink-0 text-primary font-bold text-lg">
                      {candidate.fullName?.[0] ?? "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-slate-800 group-hover:text-primary transition-colors">{candidate.fullName}</h3>
                      <p className="text-slate-500 text-sm truncate">{candidate.currentTitle ?? candidate.major}</p>
                    </div>
                    <button className="p-1.5 rounded-lg hover:bg-amber-50 transition-colors">
                      <Star className="w-4 h-4 text-slate-300 hover:text-amber-400 transition-colors" />
                    </button>
                  </div>

                  <div className="space-y-2 mb-4">
                    {candidate.major && (
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <GraduationCap className="w-3.5 h-3.5 text-slate-400" />
                        {candidate.major} {candidate.gpa && `· GPA ${candidate.gpa}`}
                      </div>
                    )}
                    <div className="flex items-center gap-2 text-xs text-slate-600">
                      <Briefcase className="w-3.5 h-3.5 text-slate-400" />
                      {candidate.experienceYears === 0 ? "Sinh viên / Fresher" : `${candidate.experienceYears} năm kinh nghiệm`}
                    </div>
                    {candidate.salaryExpectation && (
                      <div className="flex items-center gap-2 text-xs text-slate-600">
                        <span className="text-slate-400 text-sm font-medium">$</span>
                        Mong muốn: ${candidate.salaryExpectation}/tháng
                      </div>
                    )}
                  </div>

                  {candidate.skills && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {candidate.skills.split(",").slice(0, 4).map((skill, i) => (
                        <Badge key={i} variant="secondary" className="text-xs bg-slate-50 text-slate-600 border">{skill.trim()}</Badge>
                      ))}
                    </div>
                  )}

                  <div className="flex gap-2 border-t pt-4">
                    <Button size="sm" className="flex-1 rounded-xl">Liên hệ</Button>
                    <Button size="sm" variant="outline" className="flex-1 rounded-xl">Xem hồ sơ</Button>
                  </div>
                </div>
              ))}
            </div>

            {filtered?.length === 0 && (
              <div className="text-center py-16 bg-white rounded-2xl border">
                <Users className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h3 className="font-semibold text-slate-600 mb-1">Không tìm thấy ứng viên</h3>
                <p className="text-slate-400 text-sm">Thử thay đổi từ khóa tìm kiếm.</p>
              </div>
            )}
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
