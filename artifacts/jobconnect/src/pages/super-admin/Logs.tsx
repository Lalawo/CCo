import { useState } from "react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Search, Download, Filter, User, Shield, FileText, CreditCard, Settings, AlertTriangle, CheckCircle, Info, Trash2 } from "lucide-react";

type Severity = "info" | "warning" | "error" | "success";
type Category = "auth" | "content" | "user_mgmt" | "payment" | "system" | "permission";

interface LogEntry {
  id: string;
  timestamp: string;
  actor: string;
  actorRole: string;
  action: string;
  target: string;
  category: Category;
  severity: Severity;
  ip: string;
  detail: string;
}

const LOGS: LogEntry[] = [
  { id:"log-001", timestamp:"11/06/2026 15:42:18", actor:"Trần Quốc Bảo", actorRole:"SUPER_ADMIN", action:"APPROVE_JOB", target:"Senior Frontend Engineer – VNG", category:"content", severity:"success", ip:"14.162.xx.xx", detail:"Duyệt tin tuyển dụng #j-001" },
  { id:"log-002", timestamp:"11/06/2026 15:38:05", actor:"Trần Quốc Bảo", actorRole:"SUPER_ADMIN", action:"LOCK_USER", target:"Hoàng Thị Bích (u-008)", category:"user_mgmt", severity:"warning", ip:"14.162.xx.xx", detail:"Khoá tài khoản vi phạm nội dung" },
  { id:"log-003", timestamp:"11/06/2026 14:55:30", actor:"System", actorRole:"SYSTEM", action:"PAYMENT_RECEIVED", target:"FPT Software", category:"payment", severity:"success", ip:"—", detail:"Nhận thanh toán Enterprise ₫20,000,000" },
  { id:"log-004", timestamp:"11/06/2026 14:20:11", actor:"Nguyễn Thị Lan", actorRole:"SUPPORT", action:"VIEW_USER_DETAIL", target:"Phạm Quang Hải (u-009)", category:"user_mgmt", severity:"info", ip:"27.66.xx.xx", detail:"Xem hồ sơ người dùng" },
  { id:"log-005", timestamp:"11/06/2026 13:10:44", actor:"System", actorRole:"SYSTEM", action:"FAILED_LOGIN_ATTEMPT", target:"unknown@gmail.com", category:"auth", severity:"error", ip:"103.xx.xx.xx", detail:"5 lần đăng nhập sai liên tiếp – IP bị chặn tạm thời" },
  { id:"log-006", timestamp:"11/06/2026 12:45:22", actor:"Trần Quốc Bảo", actorRole:"SUPER_ADMIN", action:"UPDATE_PERMISSION", target:"RECRUITER role", category:"permission", severity:"warning", ip:"14.162.xx.xx", detail:"Cập nhật quyền jobs.delete → false cho RECRUITER" },
  { id:"log-007", timestamp:"11/06/2026 11:30:00", actor:"PGS.TS. Phạm Minh Tuấn", actorRole:"SCHOOL_ADMIN", action:"IMPORT_STUDENTS", target:"ĐHBK Hà Nội", category:"content", severity:"info", ip:"58.xx.xx.xx", detail:"Import 245 sinh viên từ file Excel" },
  { id:"log-008", timestamp:"11/06/2026 10:15:33", actor:"System", actorRole:"SYSTEM", action:"BACKUP_COMPLETED", target:"Database", category:"system", severity:"success", ip:"—", detail:"Backup database tự động thành công – 2.4GB" },
  { id:"log-009", timestamp:"11/06/2026 09:00:00", actor:"System", actorRole:"SYSTEM", action:"SYSTEM_STARTUP", target:"API Server", category:"system", severity:"info", ip:"—", detail:"API Server khởi động thành công" },
  { id:"log-010", timestamp:"10/06/2026 23:45:12", actor:"Không xác định", actorRole:"UNKNOWN", action:"REJECT_JOB", target:"Kiếm tiền nhanh – Công ty XYZ", category:"content", severity:"error", ip:"—", detail:"Từ chối tin vi phạm quy định – gắn cờ tài khoản" },
];

const CATEGORY_ICONS: Record<Category, React.ElementType> = {
  auth: Shield, content: FileText, user_mgmt: User,
  payment: CreditCard, system: Settings, permission: Shield,
};

const CATEGORY_LABELS: Record<Category, string> = {
  auth: "Đăng nhập", content: "Nội dung", user_mgmt: "Người dùng",
  payment: "Thanh toán", system: "Hệ thống", permission: "Phân quyền",
};

const SEVERITY_BADGE: Record<Severity,string> = {
  info: "bg-blue-100 text-blue-700 border-blue-200",
  success: "bg-green-100 text-green-700 border-green-200",
  warning: "bg-amber-100 text-amber-700 border-amber-200",
  error: "bg-red-100 text-red-700 border-red-200",
};

const SEVERITY_ICON: Record<Severity, React.ElementType> = {
  info: Info, success: CheckCircle, warning: AlertTriangle, error: AlertTriangle,
};

const SEVERITY_LABELS: Record<Severity,string> = {
  info: "Thông tin", success: "Thành công", warning: "Cảnh báo", error: "Lỗi",
};

export default function SuperAdminLogs() {
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<Category | "all">("all");
  const [severityFilter, setSeverityFilter] = useState<Severity | "all">("all");
  const [expanded, setExpanded] = useState<string | null>(null);
  const { toast } = useToast();

  const filtered = LOGS.filter((l) => {
    const matchSearch = !search || l.actor.toLowerCase().includes(search.toLowerCase()) || l.action.toLowerCase().includes(search.toLowerCase()) || l.target.toLowerCase().includes(search.toLowerCase());
    const matchCat = categoryFilter === "all" || l.category === categoryFilter;
    const matchSev = severityFilter === "all" || l.severity === severityFilter;
    return matchSearch && matchCat && matchSev;
  });

  return (
    <SuperAdminLayout>
      <div className="max-w-6xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Audit Logs</h1>
            <p className="text-slate-500 text-sm mt-0.5">{LOGS.length} hoạt động gần đây · Lưu trữ 90 ngày</p>
          </div>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toast({ title: "Xuất audit logs", description: "Đang tải xuống logs dưới dạng CSV..." })}><Download className="w-4 h-4" />Xuất logs</Button>
        </div>

        {/* Summary */}
        <div className="grid grid-cols-4 gap-3 mb-5">
          {(["info","success","warning","error"] as Severity[]).map((sev) => {
            const count = LOGS.filter((l) => l.severity === sev).length;
            const Icon = SEVERITY_ICON[sev];
            return (
              <div key={sev} onClick={() => setSeverityFilter(severityFilter === sev ? "all" : sev)}
                className={`rounded-xl border p-3 cursor-pointer transition-all ${SEVERITY_BADGE[sev]} ${severityFilter === sev ? "ring-2 ring-offset-1 ring-current" : "hover:shadow-sm"}`}>
                <div className="flex items-center gap-2">
                  <Icon className="w-4 h-4 shrink-0" />
                  <div><div className="text-lg font-bold leading-none">{count}</div><div className="text-xs mt-0.5">{SEVERITY_LABELS[sev]}</div></div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-5 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input className="pl-9 h-9" placeholder="Tìm actor, action, target..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm bg-white" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value as any)}>
            <option value="all">Tất cả danh mục</option>
            {Object.entries(CATEGORY_LABELS).map(([k,v]) => <option key={k} value={k}>{v}</option>)}
          </select>
        </div>

        {/* Log entries */}
        <div className="space-y-2">
          {filtered.map((log) => {
            const Icon = CATEGORY_ICONS[log.category];
            const SevIcon = SEVERITY_ICON[log.severity];
            const isExpanded = expanded === log.id;
            return (
              <div key={log.id} className={`bg-white rounded-2xl border shadow-sm transition-all ${log.severity === "error" ? "border-red-100" : log.severity === "warning" ? "border-amber-100" : "border-slate-100"}`}>
                <div className="flex items-start gap-3 p-4 cursor-pointer" onClick={() => setExpanded(isExpanded ? null : log.id)}>
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${SEVERITY_BADGE[log.severity]}`}>
                    <SevIcon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start gap-2 flex-wrap">
                      <Badge className={SEVERITY_BADGE[log.severity]}>{SEVERITY_LABELS[log.severity]}</Badge>
                      <Badge variant="outline" className="text-xs">{CATEGORY_LABELS[log.category]}</Badge>
                      <span className="font-mono text-xs text-slate-400">{log.action}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1.5 text-sm">
                      <span className="font-medium text-slate-800">{log.actor}</span>
                      <span className="text-slate-400 text-xs">{log.actorRole.replace(/_/g," ")}</span>
                      <span className="text-slate-500">→ {log.target}</span>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-xs font-mono text-slate-400">{log.timestamp}</p>
                    <p className="text-xs text-slate-300 mt-0.5">IP: {log.ip}</p>
                  </div>
                </div>
                {isExpanded && (
                  <div className="px-4 pb-4 pt-0">
                    <div className="bg-slate-50 rounded-xl p-3 text-sm text-slate-600">
                      <span className="font-medium text-slate-700">Chi tiết: </span>{log.detail}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
          {filtered.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <Filter className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>Không tìm thấy log nào khớp với bộ lọc</p>
            </div>
          )}
        </div>
      </div>
    </SuperAdminLayout>
  );
}
