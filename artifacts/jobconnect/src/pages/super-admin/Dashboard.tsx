import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Users, School, Building2, Briefcase, FileText, TrendingUp, TrendingDown, ArrowRight, AlertCircle, DollarSign } from "lucide-react";
import { Link } from "wouter";
import { useGetDashboardStats } from "@workspace/api-client-react";

const MONTHLY_USERS = [120,145,162,180,190,215,240,228,265,290,318,342];
const MONTHLY_REVENUE = [220,240,265,280,310,295,340,360,380,420,455,482];
const MONTHS = ["T1","T2","T3","T4","T5","T6","T7","T8","T9","T10","T11","T12"];

const RECENT_USERS = [
  { id:1, name:"Nguyễn Văn An", email:"an.nguyen@fpt.com", role:"RECRUITER", tenant:"FPT Software", status:"active", joined:"10/06/2026" },
  { id:2, name:"PGS.TS Lê Minh Hùng", email:"hung.le@hust.edu.vn", role:"SCHOOL_ADMIN", tenant:"ĐHBK Hà Nội", status:"active", joined:"09/06/2026" },
  { id:3, name:"Trần Thị Mai", email:"mai.tran@gmail.com", role:"CANDIDATE", tenant:"—", status:"pending", joined:"09/06/2026" },
  { id:4, name:"Vũ Hoàng Nam", email:"nam.vu@vingroup.vn", role:"EMPLOYER_ADMIN", tenant:"Vingroup", status:"active", joined:"08/06/2026" },
  { id:5, name:"Đỗ Thị Hương", email:"huong.do@neu.edu.vn", role:"CAREER_CENTER", tenant:"ĐH Kinh tế Quốc dân", status:"active", joined:"08/06/2026" },
];

const ALERTS = [
  { type: "warning", msg: "12 tin tuyển dụng chờ duyệt", href: "/super-admin/content" },
  { type: "info", msg: "3 tài khoản mới chờ xác minh", href: "/super-admin/users" },
  { type: "error", msg: "2 báo cáo nội dung vi phạm", href: "/super-admin/content" },
];

const ROLE_BADGE: Record<string, string> = {
  SUPER_ADMIN: "bg-red-100 text-red-700", SCHOOL_ADMIN: "bg-violet-100 text-violet-700",
  EMPLOYER_ADMIN: "bg-blue-100 text-blue-700", RECRUITER: "bg-cyan-100 text-cyan-700",
  CAREER_CENTER: "bg-emerald-100 text-emerald-700", CANDIDATE: "bg-slate-100 text-slate-600",
};

const maxUsers = Math.max(...MONTHLY_USERS);
const maxRevenue = Math.max(...MONTHLY_REVENUE);

export default function SuperAdminDashboard() {
  const { toast } = useToast();
  const { data: platformStats } = useGetDashboardStats();

  const KPI = [
    { label: "Trường học",      value: String(platformStats?.totalSchools     ?? "—"), change: "+3",    trend: "up", icon: School,    color: "text-violet-600 bg-violet-50 border-violet-100" },
    { label: "Doanh nghiệp",   value: String(platformStats?.totalCompanies   ?? "—"), change: "+24",   trend: "up", icon: Building2, color: "text-emerald-600 bg-emerald-50 border-emerald-100" },
    { label: "Việc làm đang tuyển", value: String(platformStats?.totalJobs ?? "—"), change: "+8.1%", trend: "up", icon: Briefcase, color: "text-orange-600 bg-orange-50 border-orange-100" },
    { label: "Ứng viên",        value: String(platformStats?.totalCandidates  ?? "—"), change: "+12.4%",trend: "up", icon: Users,     color: "text-blue-600 bg-blue-50 border-blue-100" },
    { label: "Lượt ứng tuyển",  value: String(platformStats?.totalApplications ?? "—"),change: "+18.3%",trend: "up", icon: FileText,  color: "text-cyan-600 bg-cyan-50 border-cyan-100" },
    { label: "Doanh thu (tháng)",value: "₫482M",                                       change: "+6.2%", trend: "up", icon: DollarSign,color: "text-rose-600 bg-rose-50 border-rose-100" },
  ];

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Platform Dashboard</h1>
            <p className="text-slate-500 text-sm mt-0.5">Tổng quan toàn hệ thống CareerConnect.vn · Cập nhật: 11/06/2026</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => toast({ title: "Xuất báo cáo platform", description: "Đang tải xuống báo cáo tổng quan hệ thống..." })}>Xuất báo cáo</Button>
            <Button size="sm" className="bg-red-600 hover:bg-red-500" onClick={() => toast({ title: "Thêm người dùng mới", description: "Mở form tạo tài khoản người dùng mới." })}>+ Thêm người dùng</Button>
          </div>
        </div>

        {/* Alerts */}
        {ALERTS.length > 0 && (
          <div className="space-y-2 mb-6">
            {ALERTS.map((alert, i) => (
              <Link key={i} href={alert.href}>
                <div className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border text-sm cursor-pointer transition-all hover:shadow-sm ${
                  alert.type === "error" ? "bg-red-50 border-red-200 text-red-700" :
                  alert.type === "warning" ? "bg-amber-50 border-amber-200 text-amber-700" :
                  "bg-blue-50 border-blue-200 text-blue-700"
                }`}>
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span className="flex-1">{alert.msg}</span>
                  <ArrowRight className="w-4 h-4 shrink-0" />
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-6">
          {KPI.map((kpi) => {
            const Icon = kpi.icon;
            return (
              <div key={kpi.label} className={`bg-white rounded-2xl border p-4 ${kpi.color.split(" ").slice(2).join(" ")}`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${kpi.color.split(" ").slice(0,2).join(" ")}`}>
                  <Icon className="w-4.5 h-4.5" />
                </div>
                <div className="text-xl font-bold text-slate-800">{kpi.value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{kpi.label}</div>
                <div className={`flex items-center gap-1 text-xs font-medium mt-1.5 ${kpi.trend === "up" ? "text-green-600" : "text-red-600"}`}>
                  {kpi.trend === "up" ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {kpi.change}
                </div>
              </div>
            );
          })}
        </div>

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
          {/* User Growth */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800">Tăng trưởng người dùng</h3>
              <Badge variant="secondary">2026</Badge>
            </div>
            <div className="flex items-end gap-1.5 h-32">
              {MONTHLY_USERS.map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full bg-blue-500 rounded-t-md transition-all hover:bg-blue-600" style={{ height: `${(v / maxUsers) * 100}%` }} title={`${v}K users`} />
                  <span className="text-xs text-slate-400">{MONTHS[i]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Revenue */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800">Doanh thu (triệu ₫)</h3>
              <Badge variant="secondary">2026</Badge>
            </div>
            <div className="flex items-end gap-1.5 h-32">
              {MONTHLY_REVENUE.map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1">
                  <div className="w-full bg-emerald-500 rounded-t-md hover:bg-emerald-600 transition-all" style={{ height: `${(v / maxRevenue) * 100}%` }} title={`${v}M` } />
                  <span className="text-xs text-slate-400">{MONTHS[i]}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Recent users + quick actions */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800">Người dùng mới nhất</h3>
              <Link href="/super-admin/users"><Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700 text-xs">Xem tất cả →</Button></Link>
            </div>
            <div className="space-y-2">
              {RECENT_USERS.map((u) => (
                <div key={u.id} className="flex items-center gap-3 py-2 border-b border-slate-50 last:border-0">
                  <div className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-slate-600 font-bold text-sm shrink-0">{u.name[0]}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-800 truncate">{u.name}</p>
                    <p className="text-xs text-slate-400 truncate">{u.email}</p>
                  </div>
                  <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${ROLE_BADGE[u.role] ?? "bg-slate-100 text-slate-600"}`}>{u.role.replace(/_/g," ")}</span>
                  <span className={`text-xs px-2 py-0.5 rounded-full ${u.status === "active" ? "bg-green-100 text-green-700" : "bg-amber-100 text-amber-700"}`}>{u.status === "active" ? "Hoạt động" : "Chờ duyệt"}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            {/* Quick actions */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-3">Thao tác nhanh</h3>
              <div className="space-y-2">
                {[
                  { label: "Thêm người dùng mới", href: "/super-admin/users", color: "text-blue-600" },
                  { label: "Duyệt tin tuyển dụng", href: "/super-admin/content", color: "text-amber-600", badge: "12" },
                  { label: "Xem báo cáo doanh thu", href: "/super-admin/payments", color: "text-green-600" },
                  { label: "Cấu hình phân quyền", href: "/super-admin/permissions", color: "text-violet-600" },
                  { label: "Xem audit logs", href: "/super-admin/logs", color: "text-slate-600" },
                ].map((a) => (
                  <Link key={a.label} href={a.href}>
                    <div className="flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-slate-50 cursor-pointer transition-colors group">
                      <ArrowRight className={`w-4 h-4 ${a.color}`} />
                      <span className="text-sm text-slate-700 flex-1">{a.label}</span>
                      {"badge" in a && a.badge && <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs">{a.badge}</Badge>}
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* System status */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-3">Trạng thái hệ thống</h3>
              <div className="space-y-2">
                {[
                  { name: "API Server", status: "ok" },
                  { name: "Database", status: "ok" },
                  { name: "AI Engine", status: "ok" },
                  { name: "Email Service", status: "warning" },
                  { name: "CDN", status: "ok" },
                ].map((s) => (
                  <div key={s.name} className="flex items-center justify-between">
                    <span className="text-sm text-slate-600">{s.name}</span>
                    <div className="flex items-center gap-1.5">
                      <div className={`w-2 h-2 rounded-full ${s.status === "ok" ? "bg-green-500" : "bg-amber-500"}`} />
                      <span className={`text-xs ${s.status === "ok" ? "text-green-600" : "text-amber-600"}`}>{s.status === "ok" ? "Online" : "Cảnh báo"}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </SuperAdminLayout>
  );
}
