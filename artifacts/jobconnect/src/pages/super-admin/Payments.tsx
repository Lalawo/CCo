import { useState } from "react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  DollarSign, TrendingUp, Users, Download, ArrowUpRight, ArrowDownRight,
  CreditCard, CheckCircle, Clock, XCircle, Plus, RefreshCw, ReceiptText,
  ChevronRight, RotateCcw, Banknote,
} from "lucide-react";

const MRR = 482;
const ARR = MRR * 12;

const PLAN_REVENUE = [
  { plan: "Enterprise – Trường học",    count: 8,   unitPrice: 15,  total: 120, color: "bg-violet-500" },
  { plan: "Enterprise – Doanh nghiệp",  count: 12,  unitPrice: 20,  total: 240, color: "bg-red-500" },
  { plan: "Professional – Doanh nghiệp",count: 28,  unitPrice: 5,   total: 140, color: "bg-blue-500" },
  { plan: "Basic – Doanh nghiệp",       count: 45,  unitPrice: 2,   total: 90,  color: "bg-slate-400" },
  { plan: "Candidate Premium",          count: 520, unitPrice: 0.1, total: 52,  color: "bg-emerald-500" },
];
const totalRevenue = PLAN_REVENUE.reduce((s, p) => s + p.total, 0);

type TxStatus = "success" | "failed" | "pending";
interface Txn {
  id: string;
  customer: string;
  plan: string;
  amount: number;
  date: string;
  status: TxStatus;
}

const INITIAL_TXNS: Txn[] = [
  { id:"txn-001", customer:"FPT Software",          plan:"Enterprise",         amount:20_000_000, date:"11/06/2026", status:"success" },
  { id:"txn-002", customer:"ĐH Bách Khoa Hà Nội",   plan:"Enterprise",         amount:15_000_000, date:"10/06/2026", status:"success" },
  { id:"txn-003", customer:"VNG Corporation",        plan:"Enterprise",         amount:20_000_000, date:"09/06/2026", status:"success" },
  { id:"txn-004", customer:"Shopee Vietnam",         plan:"Professional",       amount:5_000_000,  date:"08/06/2026", status:"success" },
  { id:"txn-005", customer:"Startup ABC",            plan:"Basic",              amount:2_000_000,  date:"07/06/2026", status:"failed"  },
  { id:"txn-006", customer:"Nguyễn Minh An",         plan:"Candidate Premium",  amount:99_000,     date:"07/06/2026", status:"success" },
  { id:"txn-007", customer:"ĐH FPT",                 plan:"Professional",       amount:8_000_000,  date:"06/06/2026", status:"pending" },
];

const MONTHLY = [220,240,265,280,310,295,340,360,380,420,455,482];
const maxM = Math.max(...MONTHLY);
const MONTHS = ["T1","T2","T3","T4","T5","T6","T7","T8","T9","T10","T11","T12"];

const STATUS_BADGE: Record<TxStatus, string> = {
  success: "bg-green-100 text-green-700 border-green-200",
  failed:  "bg-red-100 text-red-700 border-red-200",
  pending: "bg-amber-100 text-amber-700 border-amber-200",
};

export default function SuperAdminPayments() {
  const { toast } = useToast();
  const [txns, setTxns] = useState<Txn[]>(INITIAL_TXNS);
  const [showInvoice, setShowInvoice] = useState(false);
  const [invoiceCustomer, setInvoiceCustomer] = useState("");
  const [invoicePlan, setInvoicePlan] = useState("Enterprise");
  const [invoiceAmount, setInvoiceAmount] = useState("");

  const markPaid = (id: string) => {
    setTxns(prev => prev.map(t => t.id === id ? { ...t, status: "success" } : t));
    const t = txns.find(t => t.id === id);
    toast({ title: "✅ Đã đánh dấu thanh toán", description: `${t?.customer} — ${t?.amount.toLocaleString("vi-VN")}₫` });
  };

  const retryTxn = (id: string) => {
    setTxns(prev => prev.map(t => t.id === id ? { ...t, status: "pending" } : t));
    const t = txns.find(t => t.id === id);
    toast({ title: "🔄 Đang thử lại giao dịch", description: `${t?.customer} — Chuyển sang trạng thái Chờ xử lý` });
    setTimeout(() => {
      setTxns(prev => prev.map(t => t.id === id ? { ...t, status: "success" } : t));
      toast({ title: "✅ Giao dịch thành công", description: `${t?.customer} — Đã thu ${t?.amount.toLocaleString("vi-VN")}₫` });
    }, 2000);
  };

  const refundTxn = (id: string) => {
    const t = txns.find(t => t.id === id);
    setTxns(prev => prev.map(t => t.id === id ? { ...t, status: "failed" } : t));
    toast({ title: "↩️ Hoàn tiền thành công", description: `${t?.customer} — Hoàn ${t?.amount.toLocaleString("vi-VN")}₫`, variant: "destructive" });
  };

  const viewReceipt = (id: string) => {
    const t = txns.find(t => t.id === id);
    toast({ title: "🧾 Biên lai giao dịch", description: `${t?.id} · ${t?.customer} · ${t?.amount.toLocaleString("vi-VN")}₫` });
  };

  const createInvoice = () => {
    if (!invoiceCustomer.trim() || !invoiceAmount.trim()) {
      toast({ title: "⚠️ Vui lòng điền đầy đủ thông tin", variant: "destructive" });
      return;
    }
    const newTxn: Txn = {
      id: `txn-${Date.now()}`,
      customer: invoiceCustomer,
      plan: invoicePlan,
      amount: parseInt(invoiceAmount.replace(/\D/g, "")) || 0,
      date: new Date().toLocaleDateString("vi-VN"),
      status: "pending",
    };
    setTxns(prev => [newTxn, ...prev]);
    setShowInvoice(false);
    setInvoiceCustomer("");
    setInvoiceAmount("");
    toast({ title: "📄 Hoá đơn đã tạo", description: `${newTxn.customer} · Gói ${newTxn.plan} · Chờ thanh toán` });
  };

  return (
    <SuperAdminLayout>
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Quản lý Thanh toán</h1>
            <p className="text-slate-500 text-sm mt-0.5">Doanh thu & Subscription · Cập nhật: 11/06/2026</p>
          </div>
          <div className="flex gap-2">
            <Button size="sm" className="bg-blue-600 hover:bg-blue-500 gap-1.5 rounded-xl" onClick={() => setShowInvoice(true)}>
              <Plus className="w-4 h-4" />Tạo hoá đơn
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={() => toast({ title: "📊 Xuất báo cáo", description: "Đang tạo file Excel — Doanh thu tháng 6/2026..." })}>
              <Download className="w-4 h-4" />Xuất báo cáo
            </Button>
          </div>
        </div>

        {/* Revenue KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          {[
            { label: "MRR",            value: `₫${MRR}M`,               change: "+6.2%", up: true,  icon: DollarSign,    color: "text-green-600 bg-green-50 border-green-100" },
            { label: "ARR",            value: `₫${(ARR/1000).toFixed(1)}B`, change: "+6.2%", up: true, icon: TrendingUp, color: "text-blue-600 bg-blue-50 border-blue-100" },
            { label: "Tổng khách hàng",value: `${txns.length + 606}`,   change: "+24",   up: true,  icon: Users,         color: "text-violet-600 bg-violet-50 border-violet-100" },
            { label: "Churn Rate",     value: "2.1%",                    change: "-0.3%", up: false, icon: ArrowDownRight,color: "text-emerald-600 bg-emerald-50 border-emerald-100" },
          ].map((k) => {
            const Icon = k.icon;
            return (
              <div key={k.label} className={`bg-white rounded-2xl border p-4 ${k.color.split(" ").slice(2).join(" ")}`}>
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${k.color.split(" ").slice(0,2).join(" ")}`}><Icon className="w-4.5 h-4.5" /></div>
                <div className="text-xl font-bold text-slate-800">{k.value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{k.label}</div>
                <div className={`flex items-center gap-1 text-xs font-medium mt-1.5 ${k.up ? "text-green-600" : "text-emerald-600"}`}>
                  {k.up ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                  {k.change}
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
          {/* Revenue chart */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-800">Doanh thu theo tháng (triệu ₫)</h3>
              <Button variant="ghost" size="sm" className="text-xs gap-1" onClick={() => toast({ title: "📈 Xem chi tiết", description: "Đang mở báo cáo doanh thu theo tháng..." })}>
                Chi tiết <ChevronRight className="w-3 h-3" />
              </Button>
            </div>
            <div className="flex items-end gap-1.5 h-36">
              {MONTHLY.map((v, i) => (
                <div key={i} className="flex-1 flex flex-col items-center gap-1 group cursor-pointer" onClick={() => toast({ title: `${MONTHS[i]}/2026`, description: `Doanh thu: ${v}M ₫` })}>
                  <div className="w-full bg-emerald-500 hover:bg-emerald-400 rounded-t-md transition-all" style={{ height: `${(v / maxM) * 100}%` }} />
                  <span className="text-xs text-slate-400">{MONTHS[i]}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Revenue by plan */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 mb-4">Doanh thu theo gói</h3>
            <div className="space-y-3">
              {PLAN_REVENUE.map((p) => (
                <div key={p.plan} className="cursor-pointer group" onClick={() => toast({ title: p.plan, description: `${p.count} khách · ₫${p.total}M · ${((p.total/totalRevenue)*100).toFixed(1)}% tổng doanh thu` })}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-slate-600 truncate group-hover:text-slate-900 transition-colors">{p.plan}</span>
                    <span className="font-semibold text-slate-800 shrink-0 ml-2">₫{p.total}M</span>
                  </div>
                  <div className="h-2 bg-slate-100 rounded-full">
                    <div className={`h-full rounded-full ${p.color} transition-all`} style={{ width: `${(p.total / totalRevenue) * 100}%` }} />
                  </div>
                  <div className="text-xs text-slate-400 mt-0.5">{p.count} khách · {((p.total / totalRevenue) * 100).toFixed(1)}% tổng doanh thu</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Transactions */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex items-center justify-between p-4 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-800">Giao dịch gần đây</h3>
              <p className="text-xs text-slate-400 mt-0.5">{txns.filter(t => t.status === "pending").length} chờ xử lý · {txns.filter(t => t.status === "failed").length} thất bại</p>
            </div>
            <Button variant="ghost" size="sm" className="text-xs gap-1" onClick={() => toast({ title: "📋 Xem tất cả giao dịch", description: `${txns.length} giao dịch trong hệ thống` })}>
              Xem tất cả <ChevronRight className="w-3 h-3" />
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-slate-50/60">
                  <th className="text-left px-5 py-3 text-slate-500 font-medium">Khách hàng</th>
                  <th className="text-left px-4 py-3 text-slate-500 font-medium">Gói</th>
                  <th className="text-left px-4 py-3 text-slate-500 font-medium">Số tiền</th>
                  <th className="text-left px-4 py-3 text-slate-500 font-medium hidden md:table-cell">Ngày</th>
                  <th className="text-left px-4 py-3 text-slate-500 font-medium">Trạng thái</th>
                  <th className="text-right px-4 py-3 text-slate-500 font-medium">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {txns.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-3 font-medium text-slate-800">{t.customer}</td>
                    <td className="px-4 py-3 text-slate-600">{t.plan}</td>
                    <td className="px-4 py-3 font-semibold text-slate-800">{t.amount.toLocaleString("vi-VN")}₫</td>
                    <td className="px-4 py-3 text-slate-400 hidden md:table-cell">{t.date}</td>
                    <td className="px-4 py-3">
                      <Badge className={STATUS_BADGE[t.status]}>
                        {t.status === "success" ? <><CheckCircle className="w-3 h-3 mr-1" />Thành công</>
                          : t.status === "failed" ? <><XCircle className="w-3 h-3 mr-1" />Thất bại</>
                          : <><Clock className="w-3 h-3 mr-1" />Chờ xử lý</>}
                      </Badge>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 justify-end">
                        {t.status === "pending" && (
                          <Button size="sm" className="h-7 px-2.5 bg-emerald-600 hover:bg-emerald-500 rounded-lg text-xs gap-1" onClick={() => markPaid(t.id)}>
                            <CheckCircle className="w-3 h-3" />Xác nhận
                          </Button>
                        )}
                        {t.status === "failed" && (
                          <Button size="sm" className="h-7 px-2.5 bg-blue-600 hover:bg-blue-500 rounded-lg text-xs gap-1" onClick={() => retryTxn(t.id)}>
                            <RotateCcw className="w-3 h-3" />Thử lại
                          </Button>
                        )}
                        {t.status === "success" && (
                          <>
                            <Button size="sm" variant="ghost" className="h-7 px-2.5 rounded-lg text-xs gap-1 text-slate-600 hover:text-slate-800" onClick={() => viewReceipt(t.id)}>
                              <ReceiptText className="w-3 h-3" />Biên lai
                            </Button>
                            <Button size="sm" variant="ghost" className="h-7 px-2.5 rounded-lg text-xs gap-1 text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => refundTxn(t.id)}>
                              <Banknote className="w-3 h-3" />Hoàn tiền
                            </Button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Create Invoice Modal */}
      {showInvoice && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 bg-blue-100 rounded-2xl flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="font-extrabold text-slate-800">Tạo hoá đơn mới</h3>
                <p className="text-xs text-slate-400">Tạo hoá đơn thủ công cho khách hàng</p>
              </div>
            </div>

            <div className="space-y-4 mb-5">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1.5">Tên khách hàng *</label>
                <input className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400 transition-colors"
                  placeholder="Nhập tên công ty hoặc cá nhân..."
                  value={invoiceCustomer} onChange={(e) => setInvoiceCustomer(e.target.value)} />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1.5">Gói dịch vụ</label>
                <select className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm bg-white outline-none focus:border-blue-400"
                  value={invoicePlan} onChange={(e) => setInvoicePlan(e.target.value)}>
                  {["Enterprise","Professional","Basic","Candidate Premium"].map(p => <option key={p}>{p}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1.5">Số tiền (₫) *</label>
                <input className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-blue-400 transition-colors"
                  placeholder="VD: 20000000"
                  value={invoiceAmount} onChange={(e) => setInvoiceAmount(e.target.value)} />
              </div>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 rounded-2xl" onClick={() => setShowInvoice(false)}>Huỷ</Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-500 rounded-2xl gap-2" onClick={createInvoice}>
                <Plus className="w-4 h-4" />Tạo hoá đơn
              </Button>
            </div>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
}
