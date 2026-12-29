import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { CreditCard, CheckCircle, TrendingUp, Download, Zap, Users, Briefcase, BarChart3 } from "lucide-react";

const USAGE = [
  { label:"Tin tuyển dụng đã đăng", used:12, total:"Không giới hạn", pct:100 },
  { label:"Recruiters hoạt động", used:5, total:"Không giới hạn", pct:100 },
  { label:"CV đã xem (tháng)", used:380, total:"Không giới hạn", pct:100 },
  { label:"AI Match queries", used:2840, total:"Không giới hạn", pct:100 },
];

const INVOICES = [
  { id:"INV-2026-001", date:"01/01/2026", plan:"Enterprise Annual", amount:150_000_000, status:"paid" },
  { id:"INV-2025-012", date:"01/12/2025", plan:"Professional Monthly", amount:5_000_000, status:"paid" },
  { id:"INV-2025-011", date:"01/11/2025", plan:"Professional Monthly", amount:5_000_000, status:"paid" },
];

export default function EmployerBilling() {
  const { user } = useAuth();
  const { toast } = useToast();
  return (
    <EmployerAdminLayout>
      <div className="max-w-5xl mx-auto">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Gói dịch vụ & Billing</h1>
            <p className="text-slate-500 text-sm mt-0.5">{user?.tenantName}</p>
          </div>
          <Button variant="outline" size="sm" className="gap-1.5"><Download className="w-4 h-4" />Tải hoá đơn</Button>
        </div>

        {/* Current plan */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-700 text-white rounded-3xl p-6 mb-6 shadow-lg">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-blue-200 text-sm mb-1">Gói đang sử dụng</p>
              <h2 className="text-3xl font-bold">Enterprise</h2>
              <p className="text-blue-200 text-sm mt-1">Gia hạn: 31/12/2026 · Thanh toán hàng năm</p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold">₫150M</p>
              <p className="text-blue-200 text-sm">/năm (~₫12.5M/tháng)</p>
            </div>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-5 pt-5 border-t border-blue-500/30">
            {[["Tin tuyển dụng","Không giới hạn",Briefcase],["Recruiters","Không giới hạn",Users],["AI Matching","Ưu tiên cao nhất",Zap],["Reports","Nâng cao",BarChart3]].map(([k,v,Icon]:any) => (
              <div key={k} className="bg-white/10 rounded-xl p-3">
                <Icon className="w-4 h-4 text-blue-200 mb-1" />
                <p className="text-white font-semibold text-sm">{v}</p>
                <p className="text-blue-200 text-xs">{k}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Usage */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 mb-5">
          <h3 className="font-bold text-slate-800 mb-4">Sử dụng tháng này</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {USAGE.map((u) => (
              <div key={u.label} className="bg-slate-50 rounded-xl p-4">
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="text-slate-600">{u.label}</span>
                  <span className="font-bold text-slate-800">{u.used} / {u.total}</span>
                </div>
                <div className="h-2 bg-slate-200 rounded-full">
                  <div className="h-full bg-blue-500 rounded-full" style={{ width: `${Math.min(100, u.pct)}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Invoices */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between p-5 border-b border-slate-100">
            <h3 className="font-bold text-slate-800">Lịch sử hoá đơn</h3>
            <Button variant="ghost" size="sm" className="text-blue-600 text-xs">Xem tất cả →</Button>
          </div>
          <div className="overflow-x-auto"><table className="w-full min-w-[620px] text-sm">
            <thead><tr className="bg-slate-50/60">
              <th className="text-left px-5 py-3 text-slate-500 font-medium">Mã hoá đơn</th>
              <th className="text-left px-4 py-3 text-slate-500 font-medium">Ngày</th>
              <th className="text-left px-4 py-3 text-slate-500 font-medium hidden md:table-cell">Gói</th>
              <th className="text-right px-4 py-3 text-slate-500 font-medium">Số tiền</th>
              <th className="text-right px-4 py-3 text-slate-500 font-medium">Trạng thái</th>
              <th className="text-right px-4 py-3 text-slate-500 font-medium">Tải về</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-50">
              {INVOICES.map((inv) => (
                <tr key={inv.id} className="hover:bg-slate-50/50">
                  <td className="px-5 py-3 font-mono text-xs text-slate-600">{inv.id}</td>
                  <td className="px-4 py-3 text-slate-600">{inv.date}</td>
                  <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{inv.plan}</td>
                  <td className="px-4 py-3 text-right font-semibold text-slate-800">{inv.amount.toLocaleString("vi-VN")}₫</td>
                  <td className="px-4 py-3 text-right">
                    <Badge className="bg-green-100 text-green-700 border-green-200">
                      <CheckCircle className="w-3 h-3 mr-1" />Đã thanh toán
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Button variant="ghost" size="sm" className="h-7 px-2" onClick={() => toast({ title: "Tải hoá đơn " + inv.id })}><Download className="w-3.5 h-3.5" /></Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table></div>
        </div>

        <div className="mt-5 bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-start gap-3">
          <TrendingUp className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-amber-800">Tối ưu chi phí tuyển dụng</p>
            <p className="text-xs text-amber-700 mt-0.5">Gói Enterprise hàng năm của bạn tiết kiệm ~₫10M/tháng so với gói hàng tháng. Gia hạn sớm để được giá tốt hơn.</p>
          </div>
          <Button size="sm" className="shrink-0 bg-amber-600 hover:bg-amber-500" onClick={() => toast({ title: "Liên hệ Sales để gia hạn" })}>Gia hạn ngay</Button>
        </div>
      </div>
    </EmployerAdminLayout>
  );
}
