import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Settings, CheckCircle, AlertTriangle, RefreshCw, Database, Globe, Zap, Mail, Shield, HardDrive } from "lucide-react";

const SERVICES = [
  { name:"API Server", status:"online", uptime:"99.9%", latency:"45ms", version:"2.4.1" },
  { name:"PostgreSQL Database", status:"online", uptime:"99.99%", latency:"2ms", version:"15.4" },
  { name:"AI Matching Engine", status:"online", uptime:"99.7%", latency:"180ms", version:"1.2.0" },
  { name:"Email Service (SendGrid)", status:"degraded", uptime:"97.2%", latency:"320ms", version:"—" },
  { name:"File Storage (CDN)", status:"online", uptime:"99.8%", latency:"28ms", version:"—" },
  { name:"Search Index (Typesense)", status:"online", uptime:"99.6%", latency:"12ms", version:"0.25.2" },
  { name:"Cache (Redis)", status:"online", uptime:"99.95%", latency:"1ms", version:"7.0.5" },
  { name:"Background Workers", status:"online", uptime:"99.3%", latency:"—", version:"—" },
];

const CONFIG = [
  { key:"Max job listings per employer (Enterprise)", value:"Unlimited" },
  { key:"Max job listings per employer (Professional)", value:"50 / tháng" },
  { key:"Max job listings per employer (Basic)", value:"10 / tháng" },
  { key:"CV matching AI threshold", value:"0.72" },
  { key:"Session expiry", value:"7 ngày" },
  { key:"File upload max size", value:"10 MB" },
  { key:"Content moderation auto-flag", value:"Bật" },
  { key:"Platform maintenance mode", value:"Tắt" },
];

export default function SuperAdminSystem() {
  const { toast } = useToast();
  return (
    <SuperAdminLayout>
      <div className="max-w-5xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Quản lý Hệ thống</h1>
            <p className="text-slate-500 text-sm mt-0.5">Trạng thái dịch vụ và cấu hình platform</p>
          </div>
          <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toast({ title: "Đã làm mới", description: "Trạng thái dịch vụ vừa được cập nhật." })}><RefreshCw className="w-4 h-4" />Làm mới</Button>
        </div>

        {/* Service health */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800">Trạng thái dịch vụ</h3>
            <div className="flex items-center gap-2 text-sm text-green-600"><div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />{SERVICES.filter((s) => s.status === "online").length}/{SERVICES.length} dịch vụ online</div>
          </div>
          <div className="space-y-2">
            {SERVICES.map((s) => (
              <div key={s.name} className={`flex items-center gap-3 p-3 rounded-xl border ${s.status === "online" ? "border-green-100 bg-green-50/30" : "border-amber-100 bg-amber-50/30"}`}>
                <div className={`w-2.5 h-2.5 rounded-full shrink-0 ${s.status === "online" ? "bg-green-500" : "bg-amber-500 animate-pulse"}`} />
                <span className="text-sm font-medium text-slate-800 flex-1">{s.name}</span>
                <div className="flex items-center gap-4 text-xs text-slate-500">
                  <span>Uptime: <strong className={s.status === "online" ? "text-green-700" : "text-amber-700"}>{s.uptime}</strong></span>
                  <span className="hidden sm:block">Latency: {s.latency}</span>
                  {s.version !== "—" && <span className="hidden md:block">v{s.version}</span>}
                </div>
                <Badge className={s.status === "online" ? "bg-green-100 text-green-700 border-green-200" : "bg-amber-100 text-amber-700 border-amber-200"}>
                  {s.status === "online" ? "Online" : "Degraded"}
                </Badge>
              </div>
            ))}
          </div>
        </div>

        {/* Platform config */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800">Cấu hình Platform</h3>
            <Button size="sm" variant="outline" className="gap-1.5" onClick={() => toast({ title: "Chỉnh sửa cấu hình platform", description: "Mở form chỉnh sửa các tham số hệ thống." })}><Settings className="w-4 h-4" />Chỉnh sửa</Button>
          </div>
          <div className="divide-y divide-slate-50">
            {CONFIG.map((c) => (
              <div key={c.key} className="flex items-center justify-between py-2.5">
                <span className="text-sm text-slate-600">{c.key}</span>
                <span className="font-medium text-slate-800 text-sm">{c.value}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Danger zone */}
        <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
          <h3 className="font-bold text-red-800 mb-1 flex items-center gap-2"><AlertTriangle className="w-5 h-5" />Vùng nguy hiểm</h3>
          <p className="text-sm text-red-600 mb-4">Các thao tác này có thể ảnh hưởng lớn đến hệ thống. Thực hiện cẩn thận.</p>
          <div className="space-y-3">
            {[
              { label:"Bật Maintenance Mode", desc:"Tạm thời dừng truy cập của người dùng để bảo trì", action:"Bật" },
              { label:"Xoá cache hệ thống", desc:"Xoá toàn bộ cache Redis và CDN", action:"Xoá cache" },
              { label:"Sao lưu database ngay", desc:"Tạo backup database ngay lập tức", action:"Backup" },
            ].map((d) => (
              <div key={d.label} className="flex items-center justify-between gap-4 bg-white rounded-xl border border-red-100 px-4 py-3">
                <div><p className="text-sm font-medium text-slate-800">{d.label}</p><p className="text-xs text-slate-500">{d.desc}</p></div>
                <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50 shrink-0" onClick={() => toast({ title: `Thao tác: ${d.label}`, description: "Đã thực hiện trong môi trường demo." })}>{d.action}</Button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </SuperAdminLayout>
  );
}
