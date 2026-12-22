import { useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CalendarDays, MapPin, Building2, Users, CheckCircle2, Award, QrCode, Clock } from "lucide-react";

const TABS = ["Sự kiện","Đã đăng ký","Lịch sử"];
const FAIRS = [
  { id:1, name:"Career Fair HUST 2026",              date:"25/06/2026", location:"Đại học Bách Khoa Hà Nội",  companies:45, slots:500, registered:320, status:"open",  features:["Phỏng vấn nhanh","Nộp CV","Đặt lịch hẹn"] },
  { id:2, name:"VietnamWorks Career Fair 2026",       date:"15/07/2026", location:"GEM Center, TP.HCM",        companies:80, slots:800, registered:510, status:"open",  features:["Phỏng vấn nhanh","Networking","Workshop"] },
  { id:3, name:"IT Career Fair by TopDev",           date:"20/07/2026", location:"Hà Nội",                    companies:30, slots:300, registered:290, status:"almost",features:["Phỏng vấn kỹ thuật","Đặt lịch hẹn"] },
  { id:4, name:"NEU Career Day 2026",                date:"02/08/2026", location:"ĐH Kinh tế Quốc dân",       companies:35, slots:400, registered:120, status:"open",  features:["Phỏng vấn nhanh","Gian hàng"] },
];
const REGISTERED_FAIR = [FAIRS[0]];

export default function StudentCareerFair() {
  const [tab, setTab] = useState(0);
  const [registeredIds, setRegisteredIds] = useState<number[]>([1]);
  const { toast } = useToast();

  function register(id: number) {
    setRegisteredIds(p => [...p, id]);
    toast({ title:"✅ Đăng ký thành công", description:"Email xác nhận đã được gửi." });
  }

  return (
    <StudentLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="bg-gradient-to-r from-brand-600 to-brand-600 rounded-2xl p-6 text-white">
          <h1 className="text-xl font-extrabold mb-1 flex items-center gap-2"><CalendarDays className="w-6 h-6" />Career Fair</h1>
          <p className="text-brand-200 text-sm">Kết nối trực tiếp với hàng trăm nhà tuyển dụng hàng đầu</p>
          <div className="flex gap-3 mt-4">
            {[["2","Đã đăng ký"],["4","Sự kiện tới"],["1","Đã tham gia"]].map(([v,l]) => (
              <div key={l} className="bg-white/15 backdrop-blur rounded-xl px-3 py-2"><p className="text-2xl font-extrabold">{v}</p><p className="text-xs text-white/70">{l}</p></div>
            ))}
          </div>
        </div>

        <div className="flex gap-1 bg-white rounded-2xl border border-slate-100 p-1.5">
          {TABS.map((t, i) => (
            <button key={t} onClick={() => setTab(i)} className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${tab===i ? "bg-brand-600 text-white" : "text-slate-500 hover:text-slate-800"}`}>{t}</button>
          ))}
        </div>

        {tab === 0 && (
          <div className="space-y-3">
            {FAIRS.map(f => {
              const isReg = registeredIds.includes(f.id);
              const pct = Math.round((f.registered/f.slots)*100);
              return (
                <div key={f.id} className="bg-white border border-slate-100 rounded-2xl p-5 hover:shadow-md hover:border-brand-200 transition-all">
                  <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
                    <div>
                      <h3 className="font-extrabold text-slate-800 mb-1">{f.name}</h3>
                      {f.status === "almost" && <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs mb-1">Sắp hết chỗ</Badge>}
                    </div>
                    {isReg
                      ? <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Đã đăng ký</Badge>
                      : <Button size="sm" onClick={() => register(f.id)} className="rounded-xl bg-brand-600 hover:bg-brand-700 text-xs">Đăng ký</Button>
                    }
                  </div>
                  <div className="flex flex-wrap gap-3 text-xs text-slate-500 mb-3">
                    <span className="flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" />{f.date}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{f.location}</span>
                    <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5" />{f.companies} doanh nghiệp</span>
                    <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{f.registered}/{f.slots}</span>
                  </div>
                  <div className="h-1.5 bg-slate-100 rounded-full mb-3">
                    <div className={`h-full rounded-full ${pct>=80?"bg-amber-500":"bg-brand-500"}`} style={{width:`${pct}%`}} />
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {f.features.map(ft => <span key={ft} className="text-xs bg-brand-50 text-brand-700 px-2 py-0.5 rounded-full font-medium">{ft}</span>)}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {tab === 1 && (
          <div className="space-y-3">
            {REGISTERED_FAIR.map(f => (
              <div key={f.id} className="bg-white border border-emerald-200 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
                  <div><h3 className="font-extrabold text-slate-800">{f.name}</h3><p className="text-sm text-slate-600">{f.date} · {f.location}</p></div>
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 font-bold flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" />Đã đăng ký</Badge>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button size="sm" className="rounded-xl bg-brand-600 hover:bg-brand-700 text-xs gap-1.5"><QrCode className="w-3.5 h-3.5" />QR Check-in</Button>
                  <Button size="sm" variant="outline" className="rounded-xl text-xs">Đặt lịch hẹn NTD</Button>
                  <Button size="sm" variant="outline" className="rounded-xl text-xs">Nộp CV trước</Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 2 && (
          <div className="bg-white border border-slate-100 rounded-2xl p-8 text-center">
            <CalendarDays className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="font-bold text-slate-600">Bạn chưa tham gia Career Fair nào</p>
            <p className="text-sm text-slate-400">Đăng ký tham gia sự kiện để mở rộng cơ hội nghề nghiệp</p>
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
