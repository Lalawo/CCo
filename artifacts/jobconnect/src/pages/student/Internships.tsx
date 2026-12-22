import { useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { GraduationCap, Plus, Edit2, Send, ChevronRight, Calendar, User, Building2 } from "lucide-react";

const TABS = ["Kỳ thực tập","Nhật ký thực tập","Báo cáo","Đánh giá"];
const DIARY = [
  { date:"13/06/2026", day:"Ngày 8",  title:"Hoàn thành tính năng đăng nhập",     mood:"🚀", tags:["React","Auth"],           content:"Implement JWT auth với React Query. Senior approve PR #12." },
  { date:"12/06/2026", day:"Ngày 7",  title:"Bug fix & Performance tuning",        mood:"💡", tags:["Debug","Performance"],    content:"Fix infinite re-render ở Dashboard. Response time giảm 1.2s → 0.3s." },
  { date:"11/06/2026", day:"Ngày 6",  title:"Họp sprint planning với team",        mood:"🤝", tags:["Scrum","Planning"],       content:"Sprint planning 2 tuần. Giao 3 user story: profile, settings, notification." },
  { date:"10/06/2026", day:"Ngày 5",  title:"Học Storybook & Component Design",   mood:"📚", tags:["Storybook"],              content:"Xây dựng 5 atomic components. Được đánh giá cao về code style." },
  { date:"09/06/2026", day:"Ngày 4",  title:"Code review với Senior Developer",   mood:"⭐", tags:["Code Review","Refactor"], content:"Nhận feedback clean code principles. Refactor 3 components theo SOLID." },
];
const REPORTS = [
  { name:"Báo cáo tuần 1 (06–09/06)", status:"submitted", submitted:"09/06" },
  { name:"Báo cáo tuần 2 (10–13/06)", status:"submitted", submitted:"13/06" },
  { name:"Báo cáo tuần 3 (14–20/06)", status:"draft",     submitted:null },
  { name:"Báo cáo giữa kỳ",           status:"pending",   submitted:null },
  { name:"Báo cáo kết thúc thực tập", status:"pending",   submitted:null },
];
const RATINGS = [
  { from:"Doanh nghiệp", by:"Nguyễn Văn Bình · Senior Dev / FPT Software", date:"10/06",
    scores:{"Thái độ":5,"Kỹ thuật":4,"Teamwork":5,"Giao tiếp":4,"Chủ động":5},
    comment:"Vân là intern năng động, học hỏi nhanh và chủ động trong công việc." },
  { from:"Giảng viên", by:"PGS.TS Lê Hoài Nam · Khoa CNTT / HUST", date:"01/06",
    scores:{"Thái độ":5,"Kỹ thuật":4,"Teamwork":5,"Giao tiếp":5,"Chủ động":4},
    comment:"Sinh viên hoàn thành đúng tiến độ, kỹ năng lập trình tốt." },
];
const INTERN_TYPES = [
  { label:"Thực tập học phần",    icon:"📖", badge:"Đang tham gia", color:"emerald" },
  { label:"Thực tập tốt nghiệp",  icon:"🎓", badge:"Kế hoạch",      color:"blue" },
  { label:"Thực tập tuyển dụng",  icon:"💼", badge:"Đang ứng tuyển",color:"amber" },
];

export default function StudentInternships() {
  const [tab, setTab] = useState(0);
  const [newEntry, setNewEntry] = useState("");
  const { toast } = useToast();
  const avg = (s: Record<string,number>) => (Object.values(s).reduce((a,b)=>a+b,0)/Object.values(s).length).toFixed(1);

  return (
    <StudentLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="bg-gradient-to-r from-emerald-700 to-emerald-600 rounded-2xl p-6 text-white">
          <h1 className="text-xl font-extrabold mb-1 flex items-center gap-2"><GraduationCap className="w-6 h-6" />Thực tập & Campus</h1>
          <p className="text-emerald-100 text-sm mb-4">Quản lý nhật ký, báo cáo và đánh giá kỳ thực tập</p>
          <div className="flex flex-wrap gap-3">
            {INTERN_TYPES.map(t => (
              <div key={t.label} className="bg-white/15 backdrop-blur rounded-xl px-3 py-2">
                <p className="text-xs text-white/70">{t.icon} {t.label}</p>
                <p className="text-sm font-bold">{t.badge}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Active card */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-3 flex-wrap mb-3">
            <div>
              <div className="flex gap-2 mb-1">
                <Badge className="bg-amber-500 text-white border-0">📖 Thực tập học phần</Badge>
                <Badge className="bg-emerald-500 text-white border-0">Đang diễn ra</Badge>
              </div>
              <h2 className="font-extrabold text-slate-800">Frontend Developer Intern</h2>
              <p className="text-slate-600">FPT Software · Hà Nội</p>
            </div>
            <Button size="sm" variant="outline" className="rounded-xl gap-1.5 border-amber-300 text-amber-700 hover:bg-amber-100"><Edit2 className="w-4 h-4" />Cập nhật</Button>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-3">
            {[["🏢","Công ty","FPT Software"],["👤","Người HD DN","Nguyễn Văn Bình"],["🎓","Giảng viên HD","PGS.TS Lê Hoài Nam"],["📅","Thời gian","02/06–29/08/2026"]].map(([ic,lb,vl]) => (
              <div key={lb} className="bg-white rounded-xl p-2.5"><p className="text-xs text-slate-400">{ic} {lb}</p><p className="text-xs font-bold text-slate-700 mt-0.5">{vl}</p></div>
            ))}
          </div>
          <div><div className="flex justify-between mb-1"><span className="text-xs font-semibold text-slate-600">Tiến độ Tuần 3/12</span><span className="text-xs font-bold text-amber-600">25%</span></div>
            <div className="h-2 bg-amber-200 rounded-full"><div className="h-full bg-gradient-to-r from-emerald-700 to-emerald-600 rounded-full" style={{width:"25%"}} /></div>
          </div>
        </div>

        <div className="flex gap-1 bg-white rounded-2xl border border-slate-100 p-1.5">
          {TABS.map((t, i) => (
            <button key={t} onClick={() => setTab(i)} className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${tab===i ? "bg-emerald-600 text-white" : "text-slate-500 hover:text-slate-800"}`}>{t}</button>
          ))}
        </div>

        {tab === 0 && (
          <div className="space-y-3">
            {INTERN_TYPES.map(t => (
              <div key={t.label} className="bg-white border border-slate-100 rounded-2xl p-4 flex items-center justify-between gap-3 hover:shadow-sm transition-all">
                <div className="flex items-center gap-3"><span className="text-2xl">{t.icon}</span><div><p className="font-bold text-slate-800 text-sm">{t.label}</p><p className="text-xs text-slate-500">FPT Software · Hà Nội</p></div></div>
                <div className="flex items-center gap-2"><Badge className={`bg-${t.color}-50 text-${t.color}-700 border-${t.color}-200 text-xs`}>{t.badge}</Badge><ChevronRight className="w-4 h-4 text-slate-400" /></div>
              </div>
            ))}
            <button className="w-full border-2 border-dashed border-emerald-200 rounded-2xl p-4 text-emerald-600 hover:bg-emerald-50 transition-colors flex items-center justify-center gap-2 text-sm font-semibold"><Plus className="w-4 h-4" />Đăng ký kỳ thực tập mới</button>
          </div>
        )}

        {tab === 1 && (
          <div className="space-y-4">
            <div className="bg-white border border-slate-100 rounded-2xl p-4">
              <p className="text-sm font-bold text-slate-700 mb-2">✍️ Ghi nhật ký hôm nay</p>
              <textarea value={newEntry} onChange={e => setNewEntry(e.target.value)} rows={3} placeholder="Hôm nay bạn học được gì? Làm được gì? Gặp khó khăn gì?..." className="w-full border border-slate-200 rounded-xl p-3 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40 resize-none" />
              <div className="flex justify-end mt-2"><Button size="sm" className="rounded-xl gap-1.5 bg-emerald-600 hover:bg-emerald-700" onClick={() => { setNewEntry(""); toast({ title:"✅ Đã lưu nhật ký" }); }}><Send className="w-4 h-4" />Lưu</Button></div>
            </div>
            {DIARY.map((d, i) => (
              <div key={i} className="bg-white border border-slate-100 rounded-2xl p-4">
                <div className="flex items-start gap-3">
                  <span className="text-2xl">{d.mood}</span>
                  <div className="flex-1"><p className="font-bold text-slate-800 text-sm">{d.title}</p><p className="text-xs text-slate-400 mb-2">{d.day} · {d.date}</p><p className="text-sm text-slate-600 leading-relaxed">{d.content}</p><div className="flex gap-1.5 mt-2">{d.tags.map(t => <span key={t} className="text-xs bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-full">{t}</span>)}</div></div>
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 2 && (
          <div className="space-y-3">
            {REPORTS.map((r, i) => (
              <div key={i} className="bg-white border border-slate-100 rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <span className="text-2xl">{r.status==="submitted"?"✅":r.status==="draft"?"📝":"⏳"}</span>
                  <div><p className="font-bold text-slate-800 text-sm">{r.name}</p>{r.submitted && <p className="text-xs text-slate-500">Nộp: {r.submitted}</p>}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Badge className={r.status==="submitted"?"bg-emerald-50 text-emerald-700 border-emerald-200":r.status==="draft"?"bg-blue-50 text-blue-700 border-blue-200":"bg-slate-100 text-slate-500 border-slate-200"}>
                    {r.status==="submitted"?"Đã nộp":r.status==="draft"?"Bản nháp":"Chưa làm"}
                  </Badge>
                  {r.status !== "submitted" && <Button size="sm" variant="outline" className="rounded-xl text-xs">{r.status==="draft"?"Tiếp tục":"Bắt đầu"}</Button>}
                </div>
              </div>
            ))}
          </div>
        )}

        {tab === 3 && (
          <div className="space-y-4">
            {RATINGS.map((r, i) => (
              <div key={i} className="bg-white border border-slate-100 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
                  <div><Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 font-bold mb-1">{r.from}</Badge><p className="text-sm font-semibold text-slate-700">{r.by}</p><p className="text-xs text-slate-400">{r.date}</p></div>
                  <div className="text-center"><p className="text-3xl font-extrabold text-emerald-600">{avg(r.scores)}</p><p className="text-xs text-slate-400">/ 5.0</p></div>
                </div>
                <div className="grid grid-cols-5 gap-2 mb-4">
                  {Object.entries(r.scores).map(([k,v]) => (<div key={k} className="text-center bg-slate-50 rounded-xl p-2"><p className="text-lg font-extrabold text-emerald-600">{v}</p><p className="text-xs text-slate-500">{k}</p></div>))}
                </div>
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3"><p className="text-sm text-slate-700 italic">"{r.comment}"</p></div>
              </div>
            ))}
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
