import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, Building2, User, Video, MapPin, CheckCircle2, AlertCircle, ChevronRight, Phone, Link as LinkIcon } from "lucide-react";

type Mode = "online"|"offline"|"hybrid";
type IStatus = "scheduled"|"completed"|"cancelled"|"pending";

type Interview = {
  id:number; date:string; time:string; company:string; position:string;
  interviewer:string; mode:Mode; status:IStatus; round:string; duration:string;
  link?:string; address?:string; notes:string;
};

const INTERVIEWS: Interview[] = [
  { id:1, date:"18/06/2026", time:"14:00", company:"Grab Vietnam",     position:"Senior Frontend Engineer",    interviewer:"Nguyễn Văn An · Engineering Manager",  mode:"online",  status:"scheduled", round:"Vòng 2 - System Design",    duration:"60 phút", link:"meet.google.com/abc-xyz-def", notes:"Chuẩn bị: thiết kế hệ thống chat, design patterns" },
  { id:2, date:"20/06/2026", time:"09:30", company:"KMS Technology",   position:"React Developer",              interviewer:"Trần Thị Hoa · Tech Lead",               mode:"offline", status:"scheduled", round:"Vòng 3 - Culture Fit",       duration:"45 phút", address:"Tòa nhà CMC, 11 Duy Tân, Hà Nội", notes:"Mang bản in CV và portfolio" },
  { id:3, date:"25/06/2026", time:"15:00", company:"Shopee Vietnam",   position:"Software Engineer",            interviewer:"Lê Minh Đức · Senior SWE",               mode:"hybrid",  status:"scheduled", round:"Vòng 1 - Technical Screen",  duration:"90 phút", link:"zoom.us/j/123456789", notes:"Sẽ có bài coding test 45 phút trước phỏng vấn" },
  { id:4, date:"10/06/2026", time:"10:00", company:"VNG Corporation",  position:"Product Engineer",             interviewer:"Phạm Quang Hải · Product Director",      mode:"online",  status:"completed", round:"Vòng 1 - HR Screen",         duration:"30 phút", notes:"Đạt. Chờ lịch vòng 2" },
  { id:5, date:"05/06/2026", time:"14:30", company:"VNPAY",            position:"Frontend Developer",           interviewer:"Đặng Thị Lan · HR Manager",              mode:"online",  status:"completed", round:"Vòng 1 - HR",                duration:"30 phút", notes:"Không tiến tiếp — mức lương không khớp" },
];

const MODE_CFG: Record<Mode,{label:string;icon:React.ElementType;color:string}> = {
  online:  { label:"Online",  icon:Video,   color:"bg-blue-50 text-blue-700 border-blue-200" },
  offline: { label:"Offline", icon:MapPin,  color:"bg-teal-50 text-teal-700 border-teal-200" },
  hybrid:  { label:"Hybrid",  icon:Phone,   color:"bg-purple-50 text-purple-700 border-purple-200" },
};

const STATUS_CFG: Record<IStatus,{label:string;color:string;dot:string}> = {
  scheduled: { label:"Sắp diễn ra", color:"bg-amber-100 text-amber-700",   dot:"bg-amber-500" },
  completed: { label:"Đã hoàn thành",color:"bg-slate-100 text-slate-600",  dot:"bg-slate-400" },
  cancelled: { label:"Đã hủy",       color:"bg-red-100 text-red-600",      dot:"bg-red-400"   },
  pending:   { label:"Chờ xác nhận", color:"bg-blue-100 text-blue-700",    dot:"bg-blue-500"  },
};

export default function CandidateInterviews() {
  const [tab, setTab] = useState(0);
  const [expanded, setExpanded] = useState<number|null>(null);

  const upcoming = INTERVIEWS.filter(i => i.status === "scheduled");
  const past = INTERVIEWS.filter(i => i.status !== "scheduled");

  const list = tab === 0 ? upcoming : past;

  return (
    <CandidateLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-gradient-to-r from-violet-600 to-blue-600 rounded-2xl p-6 text-white">
          <h1 className="text-xl font-extrabold mb-1 flex items-center gap-2"><Calendar className="w-6 h-6" />Lịch phỏng vấn</h1>
          <p className="text-violet-200 text-sm">Quản lý tất cả buổi phỏng vấn của bạn</p>
          <div className="flex gap-3 mt-4">
            {[["3","Sắp tới"],["2","Đã hoàn thành"],["0","Đã hủy"]].map(([v,l]) => (
              <div key={l} className="bg-white/15 backdrop-blur rounded-xl px-3 py-2"><p className="text-2xl font-extrabold">{v}</p><p className="text-xs text-white/70">{l}</p></div>
            ))}
          </div>
        </div>

        {/* Next interview reminder */}
        {upcoming[0] && (
          <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-2xl p-4 flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-500 rounded-xl flex items-center justify-center shrink-0"><AlertCircle className="w-6 h-6 text-white" /></div>
            <div className="flex-1 min-w-0">
              <p className="font-extrabold text-slate-800 text-sm">Phỏng vấn sắp tới: {upcoming[0].company}</p>
              <p className="text-xs text-slate-600">{upcoming[0].position} · {upcoming[0].round} · {upcoming[0].date} {upcoming[0].time}</p>
            </div>
            {upcoming[0].link && (
              <a href={`https://${upcoming[0].link}`} target="_blank" rel="noreferrer">
                <Button size="sm" className="rounded-xl text-xs bg-amber-500 hover:bg-amber-600 gap-1.5 shrink-0"><Video className="w-3.5 h-3.5" />Tham gia</Button>
              </a>
            )}
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-1 bg-white rounded-2xl border border-slate-100 p-1.5">
          {["Sắp diễn ra","Đã qua"].map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${tab===i ? "bg-violet-600 text-white" : "text-slate-500 hover:text-slate-800"}`}>{t}</button>
          ))}
        </div>

        {/* List */}
        <div className="space-y-3">
          {list.length === 0
            ? <div className="bg-white rounded-2xl border p-16 text-center"><Calendar className="w-10 h-10 text-slate-200 mx-auto mb-3" /><p className="text-slate-500">Không có lịch phỏng vấn</p></div>
            : list.map(iv => {
              const modeCfg = MODE_CFG[iv.mode];
              const statusCfg = STATUS_CFG[iv.status];
              const ModeIcon = modeCfg.icon;
              const isExpanded = expanded === iv.id;
              return (
                <div key={iv.id} className={`bg-white border rounded-2xl transition-all ${iv.status==="scheduled" ? "border-violet-200 shadow-sm" : "border-slate-100"}`}>
                  <div className="p-5 cursor-pointer" onClick={() => setExpanded(isExpanded ? null : iv.id)}>
                    <div className="flex items-start gap-4">
                      {/* Date block */}
                      <div className="w-14 h-14 bg-gradient-to-br from-violet-500 to-blue-600 rounded-xl flex flex-col items-center justify-center shrink-0">
                        <span className="text-white text-xs font-semibold leading-none">{iv.date.split("/")[1]}/{iv.date.split("/")[2]}</span>
                        <span className="text-white text-xl font-extrabold leading-none">{iv.date.split("/")[0]}</span>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap mb-0.5">
                          <h3 className="font-extrabold text-slate-800 text-sm">{iv.company}</h3>
                          <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${statusCfg.color}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${statusCfg.dot}`} />{statusCfg.label}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 font-medium mb-1.5">{iv.position} · {iv.round}</p>
                        <div className="flex flex-wrap gap-2 text-xs text-slate-500">
                          <span className="flex items-center gap-1 bg-slate-50 border px-2 py-0.5 rounded-lg"><Clock className="w-3 h-3" />{iv.time} ({iv.duration})</span>
                          <Badge className={`${modeCfg.color} text-xs flex items-center gap-1`}><ModeIcon className="w-3 h-3" />{modeCfg.label}</Badge>
                          <span className="flex items-center gap-1 bg-slate-50 border px-2 py-0.5 rounded-lg"><User className="w-3 h-3" />{iv.interviewer.split(" · ")[0]}</span>
                        </div>
                      </div>
                      <ChevronRight className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                    </div>
                  </div>

                  {isExpanded && (
                    <div className="px-5 pb-5 border-t border-slate-100">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4">
                        <div className="bg-slate-50 rounded-xl p-3"><p className="text-xs font-bold text-slate-400 mb-1">Người phỏng vấn</p><p className="text-sm font-semibold text-slate-700">{iv.interviewer}</p></div>
                        {iv.link && <div className="bg-blue-50 rounded-xl p-3"><p className="text-xs font-bold text-blue-400 mb-1 flex items-center gap-1"><LinkIcon className="w-3 h-3" />Link tham gia</p><p className="text-sm font-semibold text-blue-700 truncate">{iv.link}</p></div>}
                        {iv.address && <div className="bg-teal-50 rounded-xl p-3"><p className="text-xs font-bold text-teal-400 mb-1 flex items-center gap-1"><MapPin className="w-3 h-3" />Địa chỉ</p><p className="text-sm font-semibold text-teal-700">{iv.address}</p></div>}
                        <div className="bg-amber-50 rounded-xl p-3 sm:col-span-2"><p className="text-xs font-bold text-amber-500 mb-1">📝 Ghi chú chuẩn bị</p><p className="text-sm text-slate-700">{iv.notes}</p></div>
                      </div>
                      {iv.status === "scheduled" && (
                        <div className="flex gap-2 mt-4">
                          {iv.link && <a href={`https://${iv.link}`} target="_blank" rel="noreferrer"><Button size="sm" className="rounded-xl text-xs bg-violet-600 hover:bg-violet-700 gap-1.5"><Video className="w-3.5 h-3.5" />Tham gia phỏng vấn</Button></a>}
                          <Button size="sm" variant="outline" className="rounded-xl text-xs">Thêm vào lịch</Button>
                          <Button size="sm" variant="outline" className="rounded-xl text-xs text-red-400 hover:border-red-300">Xin dời lịch</Button>
                        </div>
                      )}
                      {iv.status === "completed" && (
                        <div className="flex gap-2 mt-4">
                          <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1.5"><CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />Ghi nhận kết quả</Button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          }
        </div>
      </div>
    </CandidateLayout>
  );
}
