import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { Star, Building2, DollarSign, Calendar, CheckCircle2, XCircle, MessageSquare, Clock, TrendingUp, Gift, ChevronRight } from "lucide-react";

type OfferStatus = "pending"|"accepted"|"declined"|"negotiating";
type Offer = {
  id:number; company:string; position:string; salary:string; salaryNum:number;
  startDate:string; deadline:string; status:OfferStatus; benefits:string[];
  bonuses:string; workMode:string; probation:string; offerDate:string;
};

const OFFERS: Offer[] = [
  { id:1, company:"KMS Technology",  position:"React Developer",           salary:"22.000.000 VNĐ/tháng", salaryNum:22,
    startDate:"01/07/2026", deadline:"20/06/2026", status:"pending", offerDate:"13/06/2026",
    benefits:["BHXH đầy đủ","Thưởng tháng 13","Thưởng KPI","Bảo hiểm sức khỏe cao cấp"],
    bonuses:"15–30% lương cơ bản (tùy KPI)", workMode:"Hybrid 3+2", probation:"2 tháng" },
  { id:2, company:"FPT Software",    position:"Frontend Developer",         salary:"18.000.000 VNĐ/tháng", salaryNum:18,
    startDate:"01/08/2026", deadline:"01/07/2026", status:"negotiating", offerDate:"10/06/2026",
    benefits:["BHXH đầy đủ","Thưởng tháng 13","Nâng lương 2 lần/năm"],
    bonuses:"Thưởng tháng 13", workMode:"Onsite", probation:"2 tháng" },
  { id:3, company:"Grab Vietnam",    position:"Senior Frontend Engineer",   salary:"38.000.000 VNĐ/tháng", salaryNum:38,
    startDate:"15/07/2026", deadline:"25/06/2026", status:"accepted", offerDate:"01/06/2026",
    benefits:["RSU cổ phiếu","Bảo hiểm cao cấp","BHXH đầy đủ","Work from anywhere 1 tháng/năm"],
    bonuses:"RSU + Annual Bonus", workMode:"Remote-first", probation:"3 tháng" },
];

const STATUS_CFG: Record<OfferStatus,{label:string;color:string;icon:React.ElementType}> = {
  pending:     { label:"Chờ phản hồi",    color:"bg-amber-100 text-amber-700",    icon:Clock        },
  accepted:    { label:"Đã chấp nhận",    color:"bg-emerald-100 text-emerald-700",icon:CheckCircle2 },
  declined:    { label:"Đã từ chối",      color:"bg-red-100 text-red-600",        icon:XCircle      },
  negotiating: { label:"Đang thương lượng",color:"bg-blue-100 text-blue-700",    icon:MessageSquare},
};

export default function CandidateOffers() {
  const [offers, setOffers] = useState(OFFERS);
  const [expanded, setExpanded] = useState<number|null>(1);
  const { toast } = useToast();

  function accept(id: number) {
    setOffers(p => p.map(o => o.id===id ? {...o, status:"accepted"} : o));
    toast({ title:"✅ Đã chấp nhận offer!", description:"Chúc mừng! Đây là bước khởi đầu tuyệt vời." });
  }
  function decline(id: number) {
    setOffers(p => p.map(o => o.id===id ? {...o, status:"declined"} : o));
    toast({ title:"Đã từ chối offer", description:"Chúng tôi đã ghi nhận phản hồi của bạn." });
  }
  function negotiate(id: number) {
    setOffers(p => p.map(o => o.id===id ? {...o, status:"negotiating"} : o));
    toast({ title:"Yêu cầu thương lượng đã được gửi", description:"HR sẽ liên hệ với bạn sớm nhất." });
  }

  const pending = offers.filter(o => o.status === "pending");
  const maxSalary = Math.max(...offers.map(o => o.salaryNum));

  return (
    <CandidateLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-emerald-700 to-emerald-600 rounded-2xl p-6 text-white">
          <h1 className="text-xl font-extrabold mb-1 flex items-center gap-2"><Star className="w-6 h-6" />Offer nhận được</h1>
          <p className="text-emerald-200 text-sm">Quản lý và so sánh các offer việc làm của bạn</p>
          <div className="flex gap-3 mt-4">
            {[
              [pending.length.toString(),"Chờ phản hồi"],
              [offers.filter(o=>o.status==="accepted").length.toString(),"Đã chấp nhận"],
              [offers.length.toString(),"Tổng offer"],
            ].map(([v,l]) => (
              <div key={l} className="bg-white/15 backdrop-blur rounded-xl px-3 py-2"><p className="text-2xl font-extrabold">{v}</p><p className="text-xs text-white/70">{l}</p></div>
            ))}
          </div>
        </div>

        {/* Pending alert */}
        {pending.length > 0 && (
          <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-3">
            <Star className="w-6 h-6 text-amber-500 shrink-0" />
            <div className="flex-1 min-w-0">
              <p className="font-bold text-slate-800 text-sm">Bạn có {pending.length} offer đang chờ phản hồi</p>
              <p className="text-xs text-slate-500">Hãy phản hồi trước deadline để không bỏ lỡ cơ hội</p>
            </div>
          </div>
        )}

        {/* Salary comparison */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <h2 className="font-extrabold text-slate-800 mb-4 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-emerald-600" />So sánh mức lương</h2>
          <div className="space-y-3">
            {[...offers].sort((a,b) => b.salaryNum - a.salaryNum).map(o => {
              const pct = (o.salaryNum / maxSalary) * 100;
              const statusCfg = STATUS_CFG[o.status];
              return (
                <div key={o.id} className="flex items-center gap-3">
                  <div className="w-24 text-xs font-bold text-slate-700 truncate shrink-0">{o.company.split(" ")[0]}</div>
                  <div className="flex-1 h-2.5 bg-slate-100 rounded-full">
                    <div className={`h-full rounded-full bg-gradient-to-r ${o.status==="accepted" ? "from-emerald-700 to-emerald-600" : "from-blue-700 to-blue-600"}`} style={{width:`${pct}%`}} />
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-sm font-extrabold text-slate-700">{o.salaryNum}tr</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${statusCfg.color}`}>{statusCfg.label}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Offer cards */}
        <div className="space-y-3">
          {offers.map(offer => {
            const statusCfg = STATUS_CFG[offer.status];
            const StatusIcon = statusCfg.icon;
            const isExpanded = expanded === offer.id;
            return (
              <div key={offer.id} className={`bg-white border rounded-2xl transition-all ${offer.status==="accepted" ? "border-emerald-300 shadow-sm shadow-emerald-100" : offer.status==="pending" ? "border-amber-200" : "border-slate-100"}`}>
                <div className="p-5 cursor-pointer" onClick={() => setExpanded(isExpanded ? null : offer.id)}>
                  <div className="flex items-start gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-emerald-100 to-teal-100 border border-emerald-200/50 rounded-xl flex items-center justify-center text-emerald-700 font-extrabold text-sm shrink-0">
                      {offer.company.split(" ").map(w=>w[0]).join("").slice(0,2)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap mb-0.5">
                        <div>
                          <h3 className="font-extrabold text-slate-800">{offer.position}</h3>
                          <p className="text-sm text-slate-600 font-medium">{offer.company}</p>
                        </div>
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full flex items-center gap-1 ${statusCfg.color}`}>
                          <StatusIcon className="w-3.5 h-3.5" />{statusCfg.label}
                        </span>
                      </div>
                      <div className="flex flex-wrap gap-2 mt-2 text-xs text-slate-500">
                        <span className="font-extrabold text-emerald-600 text-sm bg-emerald-50 border border-emerald-100 px-2.5 py-1 rounded-lg flex items-center gap-1"><DollarSign className="w-3.5 h-3.5" />{offer.salary}</span>
                        <span className="flex items-center gap-1 bg-slate-50 border px-2 py-1 rounded-lg"><Calendar className="w-3 h-3" />Bắt đầu: {offer.startDate}</span>
                        {offer.status === "pending" && <span className="flex items-center gap-1 bg-amber-50 border border-amber-200 text-amber-700 px-2 py-1 rounded-lg font-semibold"><Clock className="w-3 h-3" />HĐ: {offer.deadline}</span>}
                      </div>
                    </div>
                    <ChevronRight className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-5 pb-5 border-t border-slate-100">
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-4">
                      <div className="bg-slate-50 rounded-xl p-3"><p className="text-xs font-bold text-slate-400 mb-1">Chế độ làm việc</p><p className="text-sm font-semibold text-slate-700">{offer.workMode}</p></div>
                      <div className="bg-slate-50 rounded-xl p-3"><p className="text-xs font-bold text-slate-400 mb-1">Thời gian thử việc</p><p className="text-sm font-semibold text-slate-700">{offer.probation}</p></div>
                      <div className="bg-slate-50 rounded-xl p-3"><p className="text-xs font-bold text-slate-400 mb-1">Thưởng</p><p className="text-sm font-semibold text-slate-700">{offer.bonuses}</p></div>
                    </div>
                    <div className="mt-3 bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                      <p className="text-xs font-bold text-emerald-600 mb-2 flex items-center gap-1"><Gift className="w-3.5 h-3.5" />Phúc lợi</p>
                      <div className="flex flex-wrap gap-1.5">
                        {offer.benefits.map(b => <span key={b} className="text-xs bg-white text-slate-700 border px-2.5 py-1 rounded-lg font-medium">{b}</span>)}
                      </div>
                    </div>
                    {(offer.status === "pending" || offer.status === "negotiating") && (
                      <div className="flex gap-2 mt-4">
                        <Button size="sm" onClick={() => accept(offer.id)} className="rounded-xl gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-xs"><CheckCircle2 className="w-3.5 h-3.5" />Chấp nhận offer</Button>
                        <Button size="sm" variant="outline" onClick={() => negotiate(offer.id)} className="rounded-xl text-xs gap-1.5 border-blue-300 text-blue-700 hover:bg-blue-50"><MessageSquare className="w-3.5 h-3.5" />Thương lượng</Button>
                        <Button size="sm" variant="outline" onClick={() => decline(offer.id)} className="rounded-xl text-xs text-red-400 hover:border-red-300"><XCircle className="w-3.5 h-3.5 mr-1 inline" />Từ chối</Button>
                      </div>
                    )}
                    {offer.status === "accepted" && (
                      <div className="mt-4 bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-2">
                        <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                        <p className="text-sm font-semibold text-emerald-700">Bạn đã chấp nhận offer này. Chúc mừng! 🎉</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </CandidateLayout>
  );
}
