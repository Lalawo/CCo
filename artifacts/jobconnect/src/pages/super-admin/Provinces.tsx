import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { REGIONS, type Province } from "@/data/provinces";
import {
  Search, Download, Upload, RefreshCw, MapPin, Building2, School, Briefcase,
  GraduationCap, Camera, Star, X, ChevronRight, ExternalLink, Users,
} from "lucide-react";

function StatCard({ icon: Icon, label, value, color }: { icon: React.FC<{ className?: string }>; label: string; value: number; color: string }) {
  return (
    <div className={`rounded-2xl p-4 flex items-center gap-3 ${color}`}>
      <Icon className="w-5 h-5 shrink-0 opacity-70" />
      <div>
        <div className="text-xl font-extrabold">{value.toLocaleString("vi-VN")}</div>
        <div className="text-xs opacity-70 mt-0.5 font-medium">{label}</div>
      </div>
    </div>
  );
}

export default function SuperAdminProvinces() {
  const [search, setSearch] = useState("");
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const { toast } = useToast();

  const { data, isLoading, isFetching, refetch } = useQuery<{
    data: Province[];
    summary: {
      totals: Record<"companies"|"schools"|"students"|"candidates"|"jobs"|"internships", number>;
      classified: Record<"companies"|"schools"|"students"|"candidates"|"jobs"|"internships", number>;
      unclassified: Record<"companies"|"schools"|"students"|"candidates"|"jobs"|"internships", number>;
    };
    updatedAt: string;
    refreshIntervalMs: number;
  }>({
    queryKey: ["admin-province-stats"],
    queryFn: async () => {
      const response = await fetch("/api/admin/province-stats");
      if (!response.ok) throw new Error("Không thể tải thống kê tỉnh thành");
      return response.json();
    },
    refetchInterval: 10_000,
    refetchIntervalInBackground: true,
  });
  const provinces = data?.data ?? [];
  const selected = provinces.find(province => province.id === selectedId) ?? null;
  const filtered = provinces.filter(p => !search || p.name.toLowerCase().includes(search.toLowerCase()));

  const totals = provinces.reduce((acc, p) => ({
    companies: acc.companies + p.stats.companies,
    schools: acc.schools + p.stats.schools,
    jobs: acc.jobs + p.stats.jobs,
    internships: acc.internships + p.stats.internships,
  }), { companies: 0, schools: 0, jobs: 0, internships: 0 });
  const summary = data?.summary;

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Quản lý Tỉnh Thành</h1>
            <p className="text-slate-500 text-sm mt-0.5">
              {isLoading ? "Đang tải dữ liệu..." : `${provinces.length} tỉnh/thành · cập nhật realtime mỗi 10 giây`}
              {data?.updatedAt && ` · ${new Date(data.updatedAt).toLocaleTimeString("vi-VN")}`}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" disabled={isFetching} className="gap-1.5 rounded-xl" onClick={() => refetch()}>
              <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />Cập nhật
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={() => toast({ title: "Export danh sách tỉnh thành" })}><Download className="w-4 h-4" />Export</Button>
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={() => toast({ title: "Import danh sách tỉnh thành" })}><Upload className="w-4 h-4" />Import</Button>
          </div>
        </div>

        {/* Summary stats */}
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-3">
          <StatCard icon={Building2} label="Doanh nghiệp" value={summary?.totals.companies ?? totals.companies} color="bg-blue-50 text-blue-800 border border-blue-100" />
          <StatCard icon={School} label="Trường học" value={summary?.totals.schools ?? totals.schools} color="bg-indigo-50 text-indigo-800 border border-indigo-100" />
          <StatCard icon={GraduationCap} label="Sinh viên" value={summary?.totals.students ?? 0} color="bg-cyan-50 text-cyan-800 border border-cyan-100" />
          <StatCard icon={Users} label="Ứng viên" value={summary?.totals.candidates ?? 0} color="bg-violet-50 text-violet-800 border border-violet-100" />
          <StatCard icon={Briefcase} label="Việc làm đang tuyển" value={summary?.totals.jobs ?? totals.jobs} color="bg-emerald-50 text-emerald-800 border border-emerald-100" />
          <StatCard icon={Camera} label="Thực tập" value={summary?.totals.internships ?? totals.internships} color="bg-amber-50 text-amber-800 border border-amber-100" />
        </div>
        {summary && (
          <div className="mb-5 rounded-xl border border-amber-100 bg-amber-50/60 px-4 py-2.5 text-xs text-slate-600">
            <span className="font-semibold text-slate-700">Đối soát phân bổ:</span>{" "}
            {([
              ["Doanh nghiệp", "companies"], ["Trường học", "schools"], ["Sinh viên", "students"],
              ["Ứng viên", "candidates"], ["Việc làm", "jobs"], ["Thực tập", "internships"],
            ] as const).map(([label, key], index) => (
              <span key={key}>
                {index > 0 && " · "}
                {label}: {summary.classified[key].toLocaleString("vi-VN")} đã phân tỉnh
                {summary.unclassified[key] > 0 && <strong className="text-amber-700"> / {summary.unclassified[key].toLocaleString("vi-VN")} chưa xác định</strong>}
              </span>
            ))}
          </div>
        )}

        <div className="flex flex-col gap-5 lg:flex-row">
          {/* Left: Province grid */}
          <div className="flex-1 min-w-0">
            {/* Search */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3 mb-4">
              <div className="relative">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input value={search} onChange={e => setSearch(e.target.value)} className="pl-9 rounded-xl" placeholder="Tìm kiếm tỉnh thành..." />
                {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-4 h-4 text-slate-400" /></button>}
              </div>
            </div>

            {/* Provinces grouped by region */}
            {search ? (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <div className="p-3 grid grid-cols-2 md:grid-cols-3 gap-2">
                  {filtered.map(p => {
                    const region = REGIONS.find(r => r.id === p.region)!;
                    return (
                      <ProvinceCard key={p.id} province={p} region={region} selected={selected?.id === p.id}
                        onSelect={() => setSelectedId(selected?.id === p.id ? null : p.id)} />
                    );
                  })}
                  {filtered.length === 0 && <p className="col-span-3 text-center py-8 text-slate-400 text-sm">Không tìm thấy tỉnh thành nào</p>}
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {REGIONS.map(region => {
                  const regionProvs = provinces.filter(p => p.region === region.id);
                  return (
                    <div key={region.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                      <div className={`flex items-center gap-3 px-5 py-3 border-b ${region.bg}`}>
                        <MapPin className={`w-4 h-4 ${region.color}`} />
                        <span className={`font-bold text-sm ${region.color}`}>{region.label}</span>
                        <Badge className={`${region.bg} ${region.color} border-0 text-xs font-bold`}>{regionProvs.length} tỉnh</Badge>
                      </div>
                      <div className="p-3 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-2">
                        {regionProvs.map(p => (
                          <ProvinceCard key={p.id} province={p} region={region} selected={selected?.id === p.id}
                            onSelect={() => setSelectedId(selected?.id === p.id ? null : p.id)} />
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Right: Detail panel */}
          {selected && (
            <div className="w-full shrink-0 lg:w-72">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden sticky top-20">
                <div className="bg-gradient-to-br from-slate-800 to-slate-900 p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="text-white font-extrabold text-xl">{selected.name}</div>
                      <div className="text-slate-400 text-xs mt-0.5 font-mono">{selected.code} · {REGIONS.find(r => r.id === selected.region)?.label}</div>
                    </div>
                    <button onClick={() => setSelectedId(null)} className="p-1.5 hover:bg-white/10 rounded-lg transition-colors"><X className="w-4 h-4 text-slate-400" /></button>
                  </div>
                  <div className={`mt-3 inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${selected.status === "active" ? "bg-emerald-500/20 text-emerald-400" : "bg-slate-600 text-slate-400"}`}>
                    {selected.status === "active" ? "● Đang hoạt động" : "● Đã vô hiệu hoá"}
                  </div>
                </div>

                <div className="p-4 space-y-2.5">
                  <p className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-3">Thống kê</p>
                  {[
                    [Building2, "Doanh nghiệp", selected.stats.companies, "text-blue-600", `/super-admin/companies?province=${encodeURIComponent(selected.name)}`],
                    [School, "Trường học", selected.stats.schools, "text-indigo-600", `/super-admin/schools?province=${encodeURIComponent(selected.name)}`],
                    [GraduationCap, "Sinh viên", selected.stats.students ?? 0, "text-cyan-600", `/super-admin/users?role=STUDENT&province=${encodeURIComponent(selected.name)}`],
                    [Users, "Ứng viên", selected.stats.candidates ?? 0, "text-violet-600", `/super-admin/users?role=CANDIDATE&province=${encodeURIComponent(selected.name)}`],
                    [Briefcase, "Việc làm", selected.stats.jobs, "text-emerald-600", `/viec-lam?province=${encodeURIComponent(selected.name)}`],
                    [GraduationCap, "Thực tập", selected.stats.internships, "text-amber-600", `/super-admin/internship-exchange?province=${encodeURIComponent(selected.name)}`],
                    [Camera, "Company Tour", selected.stats.companyTours, "text-violet-600", `/student/company-tour?province=${encodeURIComponent(selected.name)}`],
                    [Star, "Career Fair", selected.stats.careerFairs, "text-rose-600", `/career-fair?province=${encodeURIComponent(selected.name)}`],
                  ].map(([Icon, label, value, color, href]) => (
                    <Link key={label as string} href={href as string} className="flex items-center gap-3 py-1.5 border-b border-slate-50 last:border-0 hover:bg-slate-50 rounded-lg px-1 transition-colors">
                      <div className={`w-7 h-7 rounded-xl flex items-center justify-center bg-slate-50 ${color}`}>
                        {(() => { const I = Icon as React.FC<{ className?: string }>; return <I className="w-3.5 h-3.5" />; })()}
                      </div>
                      <span className="flex-1 text-sm text-slate-600">{label as string}</span>
                      <span className="text-sm font-extrabold text-slate-800">{(value as number).toLocaleString("vi-VN")}</span>
                      <ExternalLink className="w-3 h-3 text-slate-300" />
                    </Link>
                  ))}
                </div>

                <div className="p-4 border-t border-slate-100 space-y-2">
                  <p className="text-xs text-slate-500 text-center">Nhấn từng chỉ số để xem đúng danh sách liên quan.</p>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </SuperAdminLayout>
  );
}

function ProvinceCard({ province, region, selected, onSelect }: {
  province: Province;
  region: typeof REGIONS[0];
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button onClick={onSelect}
      className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-left transition-all ${
        selected
          ? "bg-slate-800 text-white border-slate-700 shadow-md"
          : province.status === "inactive"
            ? "bg-slate-50 border-slate-100 opacity-50"
            : `${region.bg} hover:shadow-sm`
      }`}>
      <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-xs font-extrabold shrink-0 ${selected ? "bg-white/20 text-white" : `${region.color} bg-white/60`}`}>
        {province.code.slice(0, 2)}
      </div>
      <div className="flex-1 min-w-0">
        <div className={`text-sm font-semibold truncate ${selected ? "text-white" : "text-slate-800"}`}>{province.name}</div>
        <div className={`text-xs truncate ${selected ? "text-slate-300" : "text-slate-400"}`}>{province.stats.jobs.toLocaleString("vi-VN")} việc làm</div>
      </div>
      <ChevronRight className={`w-3.5 h-3.5 shrink-0 ${selected ? "text-slate-300" : "text-slate-300"}`} />
    </button>
  );
}
