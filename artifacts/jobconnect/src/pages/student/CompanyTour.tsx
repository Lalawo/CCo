import { useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Camera, MapPin, Calendar, Users, CheckCircle2, Clock, Award, QrCode } from "lucide-react";

const TABS = ["Khám phá","Đã đăng ký","Đã tham gia"];
const TOURS = [
  { id:1, name:"Company Tour Bosch Vietnam 2026",   company:"Bosch Vietnam",    date:"21/06/2026", location:"KCN Thăng Long, Hà Nội", slots:30, registered:28, status:"open",  cert:true,  tags:["Kỹ thuật","IoT","Automation"] },
  { id:2, name:"Tham quan văn phòng Grab Vietnam",   company:"Grab Vietnam",     date:"28/06/2026", location:"Hà Nội",                  slots:25, registered:15, status:"open",  cert:false, tags:["Tech","Startup","Logistics"] },
  { id:3, name:"Open Day FPT Software HN",           company:"FPT Software",     date:"05/07/2026", location:"FPT Tower, Hà Nội",       slots:50, registered:32, status:"open",  cert:true,  tags:["IT","Software","Career"] },
  { id:4, name:"Company Tour VNG Corporation",       company:"VNG Corporation",  date:"12/07/2026", location:"HCM",                     slots:40, registered:40, status:"full",  cert:true,  tags:["Gaming","Tech","Product"] },
];
const REGISTERED = [TOURS[0]];
const ATTENDED = [
  { name:"Company Tour TMA Solutions 2026",  company:"TMA Solutions", date:"08/06/2026", cert:"TMA-CT-2026-NV-001", feedback:true  },
  { name:"Open Day KMS Technology",           company:"KMS Technology",date:"20/05/2026", cert:"KMS-OD-2026-NV-009", feedback:true  },
];

export default function StudentCompanyTour() {
  const [tab, setTab] = useState(0);
  const [registeredIds, setRegisteredIds] = useState<number[]>([1]);
  const { toast } = useToast();

  function register(id: number) {
    setRegisteredIds(p => [...p, id]);
    toast({ title:"✅ Đăng ký thành công", description:"Chúng tôi sẽ gửi email xác nhận sớm nhất." });
  }

  return (
    <StudentLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="bg-gradient-to-r from-indigo-600 to-blue-600 rounded-2xl p-6 text-white">
          <h1 className="text-xl font-extrabold mb-1 flex items-center gap-2"><Camera className="w-6 h-6" />Company Tour</h1>
          <p className="text-indigo-200 text-sm">Tham quan văn phòng doanh nghiệp hàng đầu Việt Nam</p>
          <div className="flex gap-3 mt-4">
            {[["3","Đã đăng ký"],["2","Đã tham gia"],["2","Chứng nhận"]].map(([v,l]) => (
              <div key={l} className="bg-white/15 backdrop-blur rounded-xl px-3 py-2"><p className="text-2xl font-extrabold">{v}</p><p className="text-xs text-white/70">{l}</p></div>
            ))}
          </div>
        </div>

        <div className="flex gap-1 bg-white rounded-2xl border border-slate-100 p-1.5">
          {TABS.map((t, i) => (
            <button key={t} onClick={() => setTab(i)} className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${tab===i ? "bg-indigo-600 text-white" : "text-slate-500 hover:text-slate-800"}`}>{t}</button>
          ))}
        </div>

        {tab === 0 && (
          <div className="space-y-3">
            {TOURS.map(t => {
              const isReg = registeredIds.includes(t.id);
              const pct = Math.round((t.registered/t.slots)*100);
              return (
                <div key={t.id} className="bg-white border border-slate-100 rounded-2xl p-5 hover:shadow-md hover:border-indigo-200 transition-all">
                  <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1 flex-wrap">
                        <h3 className="font-extrabold text-slate-800">{t.name}</h3>
                        {t.cert && <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs"><Award className="w-3 h-3 mr-1 inline" />Chứng nhận</Badge>}
                        {t.status === "full" && <Badge className="bg-red-50 text-red-700 border-red-200 text-xs">Hết chỗ</Badge>}
                      </div>
                      <p className="text-sm text-slate-600 font-medium">{t.company}</p>
                    </div>
                    {isReg
                      ? <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Đã đăng ký</Badge>
                      : <Button size="sm" disabled={t.status === "full"} onClick={() => register(t.id)} className="rounded-xl bg-indigo-600 hover:bg-indigo-700 text-xs">Đăng ký</Button>
                    }
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-500 mb-3">
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{t.date}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{t.location}</span>
                    <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{t.registered}/{t.slots} chỗ</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full mb-3">
                    <div className={`h-full rounded-full ${pct>=90?"bg-red-500":pct>=70?"bg-amber-500":"bg-indigo-500"}`} style={{width:`${pct}%`}} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {t.tags.map(tag => <span key={tag} className="text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded-full font-medium">{tag}</span>)}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 1 && (
          <div className="space-y-3">
            {REGISTERED.map(t => (
              <div key={t.id} className="bg-white border border-emerald-200 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
                  <div><h3 className="font-extrabold text-slate-800">{t.name}</h3><p className="text-sm text-slate-600">{t.company}</p></div>
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Đã đăng ký</Badge>
                </div>
                <div className="flex flex-wrap gap-3 text-xs text-slate-500 mb-3">
                  <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{t.date}</span>
                  <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{t.location}</span>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" className="rounded-xl gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-xs"><QrCode className="w-3.5 h-3.5" />Xem QR Check-in</Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 2 && (
          <div className="space-y-3">
            {ATTENDED.map((a, i) => (
              <div key={i} className="bg-white border border-slate-100 rounded-2xl p-5 flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h3 className="font-bold text-slate-800">{a.name}</h3>
                  <p className="text-sm text-slate-500">{a.company} · {a.date}</p>
                  <p className="text-xs text-slate-400 font-mono mt-1">Cert #{a.cert}</p>
                </div>
                <div className="flex gap-2">
                  <Badge className="bg-amber-50 text-amber-700 border-amber-200 font-bold"><Award className="w-3 h-3 mr-1 inline" />Chứng nhận</Badge>
                  <Button size="sm" variant="outline" className="rounded-xl text-xs">Tải về</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
