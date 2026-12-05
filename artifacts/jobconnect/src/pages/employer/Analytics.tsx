import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, TrendingDown, Clock, Users, Briefcase, Download, Target, Zap } from "lucide-react";

const SOURCE_DATA = [
  { source: "CareerConnect.vn", apps: 248, hired: 8, rate: 3.2, color: "bg-blue-500" },
  { source: "LinkedIn", apps: 86, hired: 4, rate: 4.7, color: "bg-indigo-500" },
  { source: "Referral", apps: 42, hired: 5, rate: 11.9, color: "bg-emerald-500" },
  { source: "Website công ty", apps: 35, hired: 2, rate: 5.7, color: "bg-violet-500" },
  { source: "Khác", apps: 22, hired: 1, rate: 4.5, color: "bg-slate-400" },
];
const totalApps = SOURCE_DATA.reduce((s, d) => s + d.apps, 0);

const FUNNEL = [
  { stage: "Ứng viên tiếp cận", count: 4820, pct: 100 },
  { stage: "Xem JD", count: 1240, pct: 25.7 },
  { stage: "Đã nộp", count: 433, pct: 9.0 },
  { stage: "Sàng lọc CV", count: 180, pct: 3.7 },
  { stage: "Phỏng vấn", count: 72, pct: 1.5 },
  { stage: "Offer", count: 24, pct: 0.5 },
  { stage: "Đã tuyển", count: 20, pct: 0.4 },
];

const MONTHLY_HIRE = [2,3,1,4,2,5,3,2,4,3,5,4];
const MONTHLY_APPS = [18,24,31,28,35,42,38,48,52,45,58,65];
const maxHire = Math.max(...MONTHLY_HIRE);
const maxApps = Math.max(...MONTHLY_APPS);
const MONTHS = ["T1","T2","T3","T4","T5","T6","T7","T8","T9","T10","T11","T12"];

const DEPT_STATS = [
  { dept: "Engineering", open: 5, filled: 8, avg_days: 22, avg_match: 81 },
  { dept: "Product", open: 2, filled: 3, avg_days: 18, avg_match: 76 },
  { dept: "R&D", open: 3, filled: 4, avg_days: 35, avg_match: 88 },
  { dept: "Design", open: 1, filled: 2, avg_days: 14, avg_match: 79 },
  { dept: "Data", open: 2, filled: 3, avg_days: 28, avg_match: 84 },
];

export default function EmployerAnalytics() {
  const { user } = useAuth();
  const { toast } = useToast();
  return (
    <EmployerAdminLayout>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Phân tích Tuyển dụng</h1>
            <p className="text-slate-500 text-sm mt-0.5">{user?.tenantName} · 2026</p>
          </div>
          <div className="flex gap-2">
            <select className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm bg-white">
              {["Q2/2026","Q1/2026","Cả năm 2026","2025"].map((o) => <option key={o}>{o}</option>)}
            </select>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toast({ title: "Xuất báo cáo", description: "Đang tải xuống báo cáo tuyển dụng Q2/2026..." })}><Download className="w-4 h-4" />Xuất báo cáo</Button>
          </div>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label:"Đã tuyển được (Q2)", value:"20", change:"+25%", up:true, icon:Users, color:"text-emerald-600 bg-emerald-50 border-emerald-100" },
            { label:"Thời gian tuyển TB", value:"18 ngày", change:"-3 ngày", up:true, icon:Clock, color:"text-blue-600 bg-blue-50 border-blue-100" },
            { label:"Tỷ lệ chấp nhận offer", value:"83%", change:"+8%", up:true, icon:Target, color:"text-violet-600 bg-violet-50 border-violet-100" },
            { label:"AI Match điểm TB", value:"81%", change:"+5%", up:true, icon:Zap, color:"text-amber-600 bg-amber-50 border-amber-100" },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className={`bg-white rounded-2xl border p-4 ${k.color.split(" ").slice(2).join(" ")}`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${k.color.split(" ").slice(0,2).join(" ")}`}><Icon className="w-4.5 h-4.5" /></div>
                <div className="text-xl font-bold text-slate-800">{k.value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{k.label}</div>
                <div className={`flex items-center gap-1 text-xs font-medium mt-1.5 ${k.up ? "text-green-600" : "text-red-600"}`}>
                  {k.up ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {k.change}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
          {/* Hire trend */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 mb-4">Tuyển dụng thành công theo tháng</h3>
            <div className="flex items-end gap-1.5 h-28 mb-2">
              {MONTHLY_HIRE.map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className={`w-full rounded-t-md transition-all ${i === 5 ? "bg-blue-600" : "bg-blue-200 hover:bg-blue-400"}`}
                    style={{ height: `${(v / maxHire) * 100}%` }} title={`${v} người`} />
                  <span className="text-xs text-slate-400">{MONTHS[i]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Source of hire */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 mb-4">Nguồn ứng viên (Source of Hire)</h3>
            <div className="space-y-3">
              {SOURCE_DATA.map((s) => (
                <div key={s.source}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-slate-600">{s.source}</span>
                    <div className="flex items-center gap-3 text-xs text-slate-500">
                      <span>{s.apps} ứng viên</span>
                      <span className="font-bold text-slate-700">{s.hired} tuyển</span>
                      <span className={`font-bold ${s.rate > 8 ? "text-emerald-600" : s.rate > 4 ? "text-blue-600" : "text-slate-500"}`}>{s.rate}%</span>
                    </div>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full">
                    <div className={`h-full rounded-full ${s.color}`} style={{ width: `${(s.apps / totalApps) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Hiring funnel */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-5">
          <h3 className="font-bold text-slate-800 mb-4">Phễu Tuyển dụng (Hiring Funnel)</h3>
          <div className="space-y-2">
            {FUNNEL.map((f, i) => (
              <div key={f.stage} className="flex items-center gap-4">
                <div className="w-36 text-xs text-slate-600 text-right shrink-0">{f.stage}</div>
                <div className="flex-1 relative h-7 bg-slate-100 rounded-lg overflow-hidden">
                  <div className={`h-full rounded-lg flex items-center px-2 transition-all ${i === 0 ? "bg-slate-400" : i < 3 ? "bg-blue-400" : i < 5 ? "bg-violet-500" : "bg-emerald-500"}`}
                    style={{ width: `${f.pct}%` }}>
                    <span className="text-white text-xs font-semibold">{f.count.toLocaleString("vi-VN")}</span>
                  </div>
                </div>
                <div className="w-12 text-xs text-slate-400 shrink-0">{f.pct}%</div>
                {i > 0 && (
                  <div className="w-20 text-xs shrink-0">
                    <span className="text-slate-400">Conv: </span>
                    <span className="font-semibold text-slate-600">{((f.count / FUNNEL[i-1].count) * 100).toFixed(1)}%</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* By department */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800">Hiệu suất theo Phòng ban</h3>
            <Badge variant="secondary">Q2/2026</Badge>
          </div>
          <table className="w-full text-sm">
            <thead><tr className="bg-slate-50/60">
              <th className="text-left px-5 py-3 text-slate-500 font-medium">Phòng ban</th>
              <th className="text-center px-4 py-3 text-slate-500 font-medium">Đang tuyển</th>
              <th className="text-center px-4 py-3 text-slate-500 font-medium">Đã tuyển</th>
              <th className="text-center px-4 py-3 text-slate-500 font-medium">T/gian TB</th>
              <th className="text-center px-4 py-3 text-slate-500 font-medium">AI Match TB</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-50">
              {DEPT_STATS.map((d) => (
                <tr key={d.dept} className="hover:bg-slate-50/50">
                  <td className="px-5 py-3 font-medium text-slate-800">{d.dept}</td>
                  <td className="px-4 py-3 text-center text-slate-600">{d.open}</td>
                  <td className="px-4 py-3 text-center font-semibold text-slate-800">{d.filled}</td>
                  <td className="px-4 py-3 text-center">
                    <span className={`text-xs font-semibold ${d.avg_days <= 18 ? "text-emerald-600" : d.avg_days <= 28 ? "text-blue-600" : "text-amber-600"}`}>{d.avg_days} ngày</span>
                  </td>
                  <td className="px-4 py-3 text-center">
                    <div className="flex items-center justify-center gap-1">
                      <div className={`h-1.5 w-12 rounded-full bg-slate-100 overflow-hidden`}>
                        <div className="h-full bg-blue-500 rounded-full" style={{ width: `${d.avg_match}%` }} />
                      </div>
                      <span className="text-xs font-semibold text-blue-700">{d.avg_match}%</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </EmployerAdminLayout>
  );
}
