import { useState } from "react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Building2, Search, Plus, Edit, ChevronRight, Phone, Mail, Globe, FileText, Users, Star, Calendar, CheckCircle } from "lucide-react";

const COMPANIES = [
  { id:"c-001", name:"FPT Software", logo:"FPT", industry:"CNTT", size:"10,000+", contact:"Võ Thị Thu Hà", phone:"024.3768.9999", email:"hr@fpt.com.vn", status:"Đối tác chiến lược", interns:38, jobs:48, since:"2020", lastContact:"10/06/2026", mou:true, rating:4.8 },
  { id:"c-002", name:"VinAI Research", logo:"VAI", industry:"AI/ML", size:"1,000+", contact:"Phùng Việt Thắng", phone:"024.3974.9876", email:"hr@vinai.io", status:"Đối tác chiến lược", interns:10, jobs:18, since:"2022", lastContact:"05/06/2026", mou:true, rating:4.9 },
  { id:"c-003", name:"Viettel Digital", logo:"VDC", industry:"Viễn thông", size:"5,000+", contact:"Nguyễn Thị Mai", phone:"024.6266.0000", email:"hr@vietteldigital.vn", status:"Đối tác thường xuyên", interns:22, jobs:30, since:"2021", lastContact:"08/06/2026", mou:true, rating:4.5 },
  { id:"c-004", name:"Techcombank", logo:"TCB", industry:"Ngân hàng", size:"12,000+", contact:"Lê Hải Anh", phone:"1800.6996", email:"hr@techcombank.com.vn", status:"Đối tác mới", interns:8, jobs:22, since:"2025", lastContact:"01/06/2026", mou:false, rating:4.6 },
  { id:"c-005", name:"Shopee Vietnam", logo:"SPE", industry:"TMĐT", size:"8,000+", contact:"Trần Văn Bình", phone:"028.1234.5678", email:"hr@shopee.vn", status:"Tiềm năng", interns:5, jobs:14, since:"2024", lastContact:"15/05/2026", mou:false, rating:4.4 },
];

const STATUS_BADGE: Record<string,string> = {
  "Đối tác chiến lược":"bg-red-100 text-red-700 border-red-200",
  "Đối tác thường xuyên":"bg-blue-100 text-blue-700 border-blue-200",
  "Đối tác mới":"bg-emerald-100 text-emerald-700 border-emerald-200",
  "Tiềm năng":"bg-amber-100 text-amber-700 border-amber-200",
};

export default function SchoolAdminCompanies() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tất cả");
  const [selected, setSelected] = useState<typeof COMPANIES[0] | null>(null);
  const { toast } = useToast();

  const filtered = COMPANIES.filter((c) => {
    const matchSearch = !search || c.name.toLowerCase().includes(search.toLowerCase());
    const matchStatus = statusFilter === "Tất cả" || c.status === statusFilter;
    return matchSearch && matchStatus;
  });

  if (selected) {
    return (
      <SchoolAdminLayout>
        <div className="max-w-4xl mx-auto">
          <button onClick={() => setSelected(null)} className="text-slate-500 hover:text-slate-800 text-sm mb-4 transition-colors">← Quay lại danh sách</button>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-5">
            <div className="flex items-start justify-between">
              <div className="flex items-start gap-4">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm shrink-0">{selected.logo}</div>
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <h2 className="text-xl font-bold text-slate-800">{selected.name}</h2>
                    <Badge className={STATUS_BADGE[selected.status]}>{selected.status}</Badge>
                    {selected.mou && <Badge className="bg-violet-100 text-violet-700 border-violet-200 flex items-center gap-1"><CheckCircle className="w-3 h-3" />MOU</Badge>}
                  </div>
                  <p className="text-slate-500 text-sm">{selected.industry} · {selected.size} nhân viên · Hợp tác từ {selected.since}</p>
                  <div className="flex items-center gap-1 mt-0.5"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" /><span className="text-sm font-semibold">{selected.rating}</span><span className="text-xs text-slate-400">đánh giá sinh viên</span></div>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={() => toast({ title: `Chỉnh sửa ${selected.name}`, description: "Mở form chỉnh sửa thông tin doanh nghiệp." })}><Edit className="w-4 h-4 mr-1.5" />Chỉnh sửa</Button>
            </div>
            <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-slate-100">
              {[["Sinh viên thực tập",selected.interns],["Tin tuyển dụng",selected.jobs],["Liên hệ gần nhất",selected.lastContact]].map(([k,v]) => (
                <div key={k as string} className="text-center"><div className="text-xl font-bold text-slate-800">{v}</div><div className="text-xs text-slate-500">{k as string}</div></div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-4">Thông tin liên hệ</h3>
              <div className="space-y-3">
                {[["Người liên hệ",selected.contact,Users],["Điện thoại",selected.phone,Phone],["Email",selected.email,Mail]].map(([k,v,Icon]) => {
                  const Ic = Icon as React.ElementType;
                  return (<div key={k as string} className="flex items-center gap-3"><div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0"><Ic className="w-4 h-4 text-slate-500" /></div><div><p className="text-xs text-slate-400">{k as string}</p><p className="text-sm font-medium text-slate-700">{v as string}</p></div></div>);
                })}
              </div>
              <div className="mt-4 flex gap-2">
                <Button size="sm" variant="outline" className="flex-1 gap-1.5" onClick={() => toast({ title: "Mở email client" })}><Mail className="w-4 h-4" />Gửi email</Button>
                <Button size="sm" variant="outline" className="flex-1 gap-1.5" onClick={() => toast({ title: "Gọi điện" })}><Phone className="w-4 h-4" />Gọi điện</Button>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-4">Lịch sử hợp tác</h3>
              <div className="space-y-3">
                {[
                  { date:"10/06/2026", event:"Trao đổi về chương trình thực tập HK1 2026-2027", type:"meeting" },
                  { date:"15/03/2026", event:"Ký MOU giai đoạn 2026-2028", type:"mou" },
                  { date:"10/01/2026", event:"Tổ chức buổi workshop tại trường (85 SV tham dự)", type:"event" },
                  { date:"20/07/2025", event:"Tiếp nhận đợt thực tập hè 2025 (15 SV)", type:"intern" },
                ].map((h, i) => (
                  <div key={i} className="flex gap-3 py-2 border-b border-slate-50 last:border-0">
                    <div className={`w-2 h-2 rounded-full shrink-0 mt-1.5 ${h.type === "mou" ? "bg-violet-500" : h.type === "event" ? "bg-blue-500" : h.type === "intern" ? "bg-emerald-500" : "bg-slate-400"}`} />
                    <div><p className="text-sm text-slate-700">{h.event}</p><p className="text-xs text-slate-400">{h.date}</p></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </SchoolAdminLayout>
    );
  }

  return (
    <SchoolAdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Doanh nghiệp CRM</h1>
            <p className="text-slate-500 text-sm mt-0.5">{COMPANIES.length} doanh nghiệp đối tác · {COMPANIES.filter((c) => c.mou).length} đã ký MOU</p>
          </div>
          <Button size="sm" className="bg-violet-600 hover:bg-violet-500 gap-1.5" onClick={() => toast({ title: "Thêm doanh nghiệp đối tác", description: "Mở form thêm doanh nghiệp mới vào CRM." })}><Plus className="w-4 h-4" />Thêm doanh nghiệp</Button>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-5 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48"><Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" /><Input className="pl-9 h-9" placeholder="Tìm công ty..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <select className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm bg-white" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {["Tất cả","Đối tác chiến lược","Đối tác thường xuyên","Đối tác mới","Tiềm năng"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-all cursor-pointer group" onClick={() => setSelected(c)}>
              <div className="flex items-start gap-3 mb-3">
                <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs shrink-0">{c.logo}</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-1">
                    <h3 className="font-bold text-slate-800 group-hover:text-violet-700 transition-colors">{c.name}</h3>
                    {c.mou && <CheckCircle className="w-4 h-4 text-violet-500 shrink-0" />}
                  </div>
                  <Badge className={`mt-1 ${STATUS_BADGE[c.status]}`}>{c.status}</Badge>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                <div className="flex items-center gap-1.5 text-slate-500"><Building2 className="w-3.5 h-3.5" />{c.industry}</div>
                <div className="flex items-center gap-1.5 text-slate-500"><Users className="w-3.5 h-3.5" />{c.interns} thực tập</div>
                <div className="flex items-center gap-1.5 text-slate-500"><Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />{c.rating}</div>
                <div className="flex items-center gap-1.5 text-slate-500"><Calendar className="w-3.5 h-3.5" />Từ {c.since}</div>
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-50">
                <span>Liên hệ lần cuối: {c.lastContact}</span>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-violet-500 transition-colors" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </SchoolAdminLayout>
  );
}
