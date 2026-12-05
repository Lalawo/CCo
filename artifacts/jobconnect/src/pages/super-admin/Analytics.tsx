import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, TrendingDown, Users, Briefcase, Building2, School, Download } from "lucide-react";

const COHORT_DATA = [
  { month:"T1/2026", newUsers:1240, activeUsers:18200, churn:320 },
  { month:"T2/2026", newUsers:1380, activeUsers:19100, churn:290 },
  { month:"T3/2026", newUsers:1520, activeUsers:20200, churn:310 },
  { month:"T4/2026", newUsers:1690, activeUsers:21500, churn:280 },
  { month:"T5/2026", newUsers:1820, activeUsers:22800, churn:295 },
  { month:"T6/2026", newUsers:2040, activeUsers:24100, churn:265 },
];

const INDUSTRY_DATA = [
  { industry:"Công nghệ thông tin", companies:142, jobs:1248, applications:38200 },
  { industry:"Tài chính – Ngân hàng", companies:68, jobs:420, applications:18900 },
  { industry:"Bán lẻ – TMĐT", companies:85, jobs:380, applications:14200 },
  { industry:"Viễn thông", companies:32, jobs:280, applications:9800 },
  { industry:"Sản xuất", companies:95, jobs:340, applications:8400 },
  { industry:"Bất động sản", companies:45, jobs:195, applications:5600 },
];

const GEOGRAPHIC = [
  { city:"Hà Nội", users:11400, companies:220, jobs:1840, pct:46 },
  { city:"TP.HCM", users:9800, companies:198, jobs:1620, pct:40 },
  { city:"Đà Nẵng", users:2100, companies:58, jobs:380, pct:9 },
  { city:"Cần Thơ", users:720, companies:24, jobs:145, pct:3 },
  { city:"Khác", users:810, companies:18, jobs:305, pct:3 },
];

const maxNew = Math.max(...COHORT_DATA.map((c) => c.newUsers));
const maxActive = Math.max(...COHORT_DATA.map((c) => c.activeUsers));

export default function SuperAdminAnalytics() {
  const { toast } = useToast();
  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Phân tích Platform</h1>
            <p className="text-slate-500 text-sm mt-0.5">Insights toàn hệ thống · Q2/2026</p>
          </div>
          <div className="flex gap-2">
            <select className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm bg-white">
              {["Q2/2026","Q1/2026","2025","2024"].map((o) => <option key={o}>{o}</option>)}
            </select>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toast({ title: "Xuất báo cáo platform", description: "Đang tải xuống báo cáo Q2/2026..." })}><Download className="w-4 h-4" />Xuất</Button>
          </div>
        </div>

        {/* Growth KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label:"User Growth Rate", value:"+18.3%", sub:"so với Q1", icon:TrendingUp, color:"text-green-600 bg-green-50 border-green-100" },
            { label:"Job Match Rate (AI)", value:"71.4%", sub:"CV ↔ JD match", icon:Briefcase, color:"text-blue-600 bg-blue-50 border-blue-100" },
            { label:"Avg Time-to-Hire", value:"18 ngày", sub:"-3 ngày so với Q1", icon:TrendingDown, color:"text-violet-600 bg-violet-50 border-violet-100" },
            { label:"NPS Score", value:"68", sub:"Xuất sắc (>50)", icon:Users, color:"text-orange-600 bg-orange-50 border-orange-100" },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className={`bg-white rounded-2xl border p-4 ${k.color.split(" ").slice(2).join(" ")}`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${k.color.split(" ").slice(0,2).join(" ")}`}><Icon className="w-4.5 h-4.5" /></div>
                <div className="text-xl font-bold text-slate-800">{k.value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{k.label}</div>
                <div className="text-xs text-slate-400 mt-0.5">{k.sub}</div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-5">
          {/* User cohort */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 mb-4">Người dùng mới theo tháng</h3>
            <div className="flex items-end gap-2 h-32">
              {COHORT_DATA.map((c) => (
                <div key={c.month} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full bg-blue-500 hover:bg-blue-600 rounded-t-md transition-colors cursor-default" style={{ height: `${(c.newUsers / maxNew) * 100}%` }} title={`${c.newUsers.toLocaleString("vi-VN")} users`} />
                  <span className="text-xs text-slate-400">{c.month.split("/")[0]}</span>
                </div>
              ))}
            </div>
            <div className="mt-3 text-xs text-slate-400 text-center">Người dùng mới đăng ký mỗi tháng</div>
          </div>

          {/* Geography */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 mb-4">Phân bổ địa lý</h3>
            <div className="space-y-3">
              {GEOGRAPHIC.map((g) => (
                <div key={g.city}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="font-medium text-slate-700">{g.city}</span>
                    <span className="text-slate-500">{g.users.toLocaleString("vi-VN")} users · {g.pct}%</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full"><div className="h-full bg-rose-500 rounded-full" style={{ width: `${g.pct * 2}%` }} /></div>
                  <div className="text-xs text-slate-400 mt-0.5">{g.companies} công ty · {g.jobs.toLocaleString("vi-VN")} tin</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* By industry */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800">Phân tích theo ngành</h3>
            <Badge variant="secondary">Q2/2026</Badge>
          </div>
          <table className="w-full text-sm">
            <thead><tr className="bg-slate-50/60"><th className="text-left px-5 py-3 text-slate-500 font-medium">Ngành</th><th className="text-left px-4 py-3 text-slate-500 font-medium">Công ty</th><th className="text-left px-4 py-3 text-slate-500 font-medium">Tin tuyển dụng</th><th className="text-left px-4 py-3 text-slate-500 font-medium">Lượt ứng tuyển</th><th className="text-left px-4 py-3 text-slate-500 font-medium">Tỷ lệ ứng tuyển</th></tr></thead>
            <tbody className="divide-y divide-slate-50">
              {INDUSTRY_DATA.map((d) => (
                <tr key={d.industry} className="hover:bg-slate-50/50">
                  <td className="px-5 py-3 font-medium text-slate-800">{d.industry}</td>
                  <td className="px-4 py-3 text-slate-600">{d.companies}</td>
                  <td className="px-4 py-3 text-slate-600">{d.jobs.toLocaleString("vi-VN")}</td>
                  <td className="px-4 py-3 text-slate-600">{d.applications.toLocaleString("vi-VN")}</td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full max-w-20"><div className="h-full bg-rose-500 rounded-full" style={{ width: `${Math.round(d.applications / d.jobs / 1.2)}%` }} /></div>
                      <span className="text-xs text-slate-600">{Math.round(d.applications / d.jobs)} CV/tin</span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </SuperAdminLayout>
  );
}
