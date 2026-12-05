import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { CalendarDays, MapPin, Users, Building2, Check, Clock, FileText, Star, X, Send, MessageSquare } from "lucide-react";

const TABS = ["Sự kiện","Đã đăng ký","Lịch hẹn","CV đã nộp","DN quan tâm"];

const FAIRS = [
  { id:"cf1", name:"Career Fair HUST 2026",      date:"25/06/2026",time:"08:00–17:00",loc:"Nhà thi đấu HUST, Hà Nội",     companies:45,registered:true,  capacity:2000,attendees:1450,tags:["IT","Engineering","Finance"] },
  { id:"cf2", name:"VietnamWorks IT Fair 2026",  date:"05/07/2026",time:"09:00–16:00",loc:"GEM Center, TP.HCM",           companies:60,registered:false, capacity:3000,attendees:2100,tags:["IT","Startups","Outsourcing"] },
  { id:"cf3", name:"CareerConnect Campus Fair HN",  date:"12/07/2026",time:"08:30–16:00",loc:"ĐHQG Hà Nội",                 companies:30,registered:false, capacity:1500,attendees:800, tags:["All Majors"] },
];

const APPOINTMENTS = [
  { company:"FPT Software",   logo:"FPT",color:"from-orange-500 to-orange-700",time:"09:00",  pos:"Frontend Developer",   status:"confirmed", booth:"B12", date:"25/06" },
  { company:"KMS Technology", logo:"KMS",color:"from-teal-500 to-teal-700",   time:"10:30",  pos:"React Developer",      status:"confirmed", booth:"C05", date:"25/06" },
  { company:"Bosch Vietnam",  logo:"BSH",color:"from-slate-600 to-slate-800", time:"14:00",  pos:"Engineer Intern",       status:"pending",   booth:"A03", date:"25/06" },
];

const CV_SUBMITTED = [
  { company:"FPT Software",  logo:"FPT",color:"from-orange-500 to-orange-700",pos:"Frontend Developer",  submittedAt:"20/06",status:"read",    feedback:"HR đã xem và quan tâm" },
  { company:"Bosch Vietnam", logo:"BSH",color:"from-slate-600 to-slate-800", pos:"Engineer Intern",      submittedAt:"18/06",status:"pending", feedback:null },
  { company:"Samsung Vietnam",logo:"SAM",color:"from-blue-700 to-blue-900",  pos:"SW Developer",         submittedAt:"18/06",status:"read",    feedback:"Mời đến gặp tại booth A09" },
];

const INTERESTED = [
  { company:"FPT Software",  logo:"FPT",color:"from-orange-500 to-orange-700",msg:"Rất mong gặp bạn tại Career Fair! Có vị trí Frontend phù hợp.",  date:"22/06" },
  { company:"Samsung Vietnam",logo:"SAM",color:"from-blue-700 to-blue-900",  msg:"Hồ sơ của bạn nổi bật. Hãy ghé qua booth A09 để nói chuyện.",     date:"21/06" },
];

export default function CandidateCareerFair() {
  const [tab, setTab] = useState(0);
  const [fairs, setFairs] = useState(FAIRS);
  const { toast } = useToast();

  const register = (id: string) => {
    setFairs(p => p.map(f => f.id===id ? {...f, registered:true} : f));
    toast({ title:"✅ Đăng ký tham dự Career Fair thành công!", description:"Xem lịch hẹn để đặt gặp nhà tuyển dụng." });
  };

  return (
    <CandidateLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 flex items-center gap-2"><CalendarDays className="w-6 h-6 text-violet-600" />Career Fair</h1>
          <p className="text-slate-500 text-sm mt-0.5">Tham dự hội việc làm, kết nối với nhà tuyển dụng trực tiếp</p>
        </div>

        <div className="flex gap-1 bg-white border border-slate-100 rounded-2xl p-1 shadow-sm overflow-x-auto">
          {TABS.map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`flex-1 px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${tab===i?"bg-violet-600 text-white shadow-sm":"text-slate-500 hover:text-slate-800"}`}>{t}</button>
          ))}
        </div>

        {/* Events */}
        {tab === 0 && (
          <div className="space-y-4">
            {fairs.map(f => {
              const fill = Math.round((f.attendees/f.capacity)*100);
              return (
                <div key={f.id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden hover:shadow-md transition-shadow ${f.registered?"border-violet-200 ring-2 ring-violet-100":"border-slate-100"}`}>
                  <div className="bg-gradient-to-r from-violet-600 to-blue-600 h-2" />
                  <div className="p-5">
                    <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h3 className="font-extrabold text-slate-800 text-lg">{f.name}</h3>
                          {f.registered && <Badge className="bg-violet-100 text-violet-700 border-violet-200 text-xs">✅ Đã đăng ký</Badge>}
                        </div>
                        <div className="flex flex-wrap gap-3 text-sm text-slate-500">
                          <span className="flex items-center gap-1"><CalendarDays className="w-3.5 h-3.5" />{f.date} · {f.time}</span>
                          <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{f.loc}</span>
                          <span className="flex items-center gap-1"><Building2 className="w-3.5 h-3.5" />{f.companies} doanh nghiệp</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mb-3">
                      {f.tags.map(t => <span key={t} className="text-xs bg-violet-50 text-violet-700 px-2 py-0.5 rounded-lg">{t}</span>)}
                    </div>
                    <div className="flex items-center gap-3 mb-3">
                      <div className="flex-1">
                        <div className="flex justify-between text-xs text-slate-400 mb-1">
                          <span><Users className="w-3 h-3 inline mr-1" />{f.attendees.toLocaleString()}/{f.capacity.toLocaleString()} đăng ký</span>
                          <span>{fill}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full"><div className={`h-full rounded-full ${fill>80?"bg-red-400":fill>60?"bg-amber-400":"bg-emerald-400"}`} style={{width:`${fill}%`}} /></div>
                      </div>
                    </div>
                    {f.registered
                      ? <div className="flex gap-2">
                          <Button size="sm" variant="outline" className="rounded-xl gap-1.5 h-8" onClick={() => { setTab(2); }}>📅 Đặt lịch hẹn với NTD</Button>
                          <Button size="sm" variant="outline" className="rounded-xl gap-1.5 h-8 text-red-500 border-red-200 hover:bg-red-50" onClick={() => { setFairs(p => p.map(x => x.id===f.id ? {...x, registered:false} : x)); toast({ title:"Đã hủy đăng ký" }); }}><X className="w-3.5 h-3.5" />Hủy</Button>
                        </div>
                      : <Button size="sm" onClick={() => register(f.id)} className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5"><Check className="w-3.5 h-3.5" />Đăng ký tham dự (Miễn phí)</Button>
                    }
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Appointments */}
        {tab === 2 && (
          <div className="space-y-3">
            <div className="bg-violet-50 border border-violet-200 rounded-2xl p-4 text-sm text-violet-700">📅 <strong>Career Fair HUST 2026 — 25/06/2026</strong> · Đặt lịch hẹn với NTD trước để đảm bảo được gặp</div>
            {APPOINTMENTS.map(a => (
              <div key={a.company} className={`bg-white rounded-2xl border shadow-sm p-5 flex items-center gap-4 ${a.status==="confirmed"?"border-emerald-200":"border-slate-100"}`}>
                <div className="text-center w-14 shrink-0">
                  <div className="text-sm font-bold text-slate-800">{a.time}</div>
                  <div className="text-xs text-slate-400">{a.date}</div>
                  <div className="text-xs bg-slate-100 text-slate-600 rounded-lg px-1.5 py-0.5 mt-1">Booth {a.booth}</div>
                </div>
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${a.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0`}>{a.logo.slice(0,2)}</div>
                <div className="flex-1">
                  <p className="font-extrabold text-slate-800">{a.company}</p>
                  <p className="text-sm text-slate-500">{a.pos}</p>
                </div>
                <Badge className={a.status==="confirmed"?"bg-emerald-100 text-emerald-700 border-emerald-200":"bg-amber-100 text-amber-700 border-amber-200"}>
                  {a.status==="confirmed"?"✅ Đã xác nhận":"⏳ Đang chờ"}
                </Badge>
              </div>
            ))}
            <Button variant="outline" className="w-full rounded-2xl gap-2 border-dashed" onClick={() => toast({ title:"➕ Chọn doanh nghiệp để đặt lịch hẹn" })}><MessageSquare className="w-4 h-4" />Đặt thêm lịch hẹn</Button>
          </div>
        )}

        {/* CV submitted */}
        {tab === 3 && (
          <div className="space-y-3">
            {CV_SUBMITTED.map(c => (
              <div key={c.company} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${c.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0`}>{c.logo.slice(0,2)}</div>
                <div className="flex-1">
                  <p className="font-extrabold text-slate-800">{c.company}</p>
                  <p className="text-sm text-slate-500">{c.pos}</p>
                  <p className="text-xs text-slate-400 mt-0.5">Nộp: {c.submittedAt}</p>
                </div>
                <div className="text-right">
                  <Badge className={c.status==="read"?"bg-blue-100 text-blue-700 border-blue-200":"bg-slate-100 text-slate-500 border-slate-200"}>
                    {c.status==="read"?"👁 Đã xem":"⏳ Chờ xem"}
                  </Badge>
                  {c.feedback && <p className="text-xs text-emerald-600 mt-1 font-semibold">✅ {c.feedback}</p>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Interested companies */}
        {tab === 4 && (
          <div className="space-y-3">
            {INTERESTED.map(e => (
              <div key={e.company} className="bg-white rounded-2xl border border-blue-200 bg-blue-50/20 shadow-sm p-5">
                <div className="flex items-start gap-4">
                  <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${e.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0`}>{e.logo.slice(0,2)}</div>
                  <div className="flex-1">
                    <div className="flex justify-between gap-2 flex-wrap">
                      <p className="font-extrabold text-slate-800">{e.company}</p>
                      <p className="text-xs text-slate-400">{e.date}</p>
                    </div>
                    <p className="text-sm text-slate-600 mt-1 leading-relaxed">💬 {e.msg}</p>
                    <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5 h-8 text-xs mt-3">
                      <Send className="w-3 h-3" />Trả lời
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {[1].includes(tab) && (
          <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
            <CalendarDays className="w-10 h-10 mx-auto mb-3 opacity-30" />
            <p>Chưa có dữ liệu</p>
          </div>
        )}
      </div>
    </CandidateLayout>
  );
}
