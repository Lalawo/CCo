import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import {
  GraduationCap, BookOpen, FileText, Star, Plus, Edit2, Check,
  Calendar, MapPin, User, Building2, ChevronRight, Clock,
  BarChart3, Download, Send, Award,
} from "lucide-react";

const TABS = ["Kỳ thực tập","Nhật ký thực tập","Báo cáo","Đánh giá"];

const DIARY = [
  { date:"13/06/2026", day:"Ngày 8",  title:"Hoàn thành tính năng đăng nhập",      content:"Implement JWT auth flow với React Query. Đã viết unit test cho AuthContext. Senior review và approve PR #12.", mood:"🚀", tags:["React","Auth","PR Review"] },
  { date:"12/06/2026", day:"Ngày 7",  title:"Bug fix & Performance tuning",         content:"Fix lỗi infinite re-render ở Dashboard component. Tối ưu query với React.memo. Response time giảm từ 1.2s xuống 0.3s.", mood:"💡", tags:["Debug","Performance"] },
  { date:"11/06/2026", day:"Ngày 6",  title:"Họp sprint planning với team",         content:"Tham gia sprint planning 2 tuần. Được giao 3 user story: profile page, settings, notification. Ước tính 8 story points.", mood:"🤝", tags:["Scrum","Planning"] },
  { date:"10/06/2026", day:"Ngày 5",  title:"Học Storybook và Component Design",   content:"Xây dựng component library với Storybook. Tạo 5 atomic components. Được đánh giá cao về code style.", mood:"📚", tags:["Storybook","Design System"] },
  { date:"09/06/2026", day:"Ngày 4",  title:"Code review với Senior Developer",    content:"Nhận feedback từ anh Hùng về clean code principles. Refactor 3 components theo SOLID. Học được cách viết comment hiệu quả.", mood:"⭐", tags:["Code Review","Refactor"] },
];

const REPORTS = [
  { name:"Báo cáo tuần 1 (06–09/06)", status:"submitted", score:null,  submitted:"09/06/2026" },
  { name:"Báo cáo tuần 2 (10–13/06)", status:"submitted", score:null,  submitted:"13/06/2026" },
  { name:"Báo cáo tuần 3 (14–20/06)", status:"draft",     score:null,  submitted:null },
  { name:"Báo cáo giữa kỳ",           status:"pending",   score:null,  submitted:null },
  { name:"Báo cáo kết thúc thực tập", status:"pending",   score:null,  submitted:null },
];

const RATINGS = [
  { from:"Doanh nghiệp", by:"Nguyễn Văn Bình · Senior Dev / FPT Software", date:"10/06/2026",
    scores:{ attitude:5, technical:4, teamwork:5, communication:4, proactivity:5 },
    comment:"Tuấn là intern năng động, học hỏi nhanh và chủ động trong công việc. Code quality tốt hơn mong đợi. Cần cải thiện thêm về việc đặt câu hỏi với team." },
  { from:"Giảng viên hướng dẫn", by:"PGS.TS Lê Hoài Nam · Khoa CNTT / HUST", date:"01/06/2026",
    scores:{ attitude:5, technical:4, teamwork:5, communication:5, proactivity:4 },
    comment:"Sinh viên có kế hoạch thực tập rõ ràng, hoàn thành đúng tiến độ báo cáo. Kỹ năng lập trình tốt, cần mở rộng thêm kiến thức về system design." },
];

export default function CandidateInternships() {
  const [tab, setTab] = useState(0);
  const [newEntry, setNewEntry] = useState("");
  const { toast } = useToast();

  const avgScore = (scores: Record<string,number>) => {
    const vals = Object.values(scores);
    return (vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(1);
  };

  return (
    <CandidateLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">Thực tập của tôi</h1>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý quá trình thực tập, nhật ký và báo cáo</p>
          </div>
          <Link href="/sinh-vien/thuc-tap-tot-nghiep">
            <a><Button className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5"><Plus className="w-4 h-4" />Xin thực tập mới</Button></a>
          </Link>
        </div>

        {/* Active internship card */}
        <div className="bg-gradient-to-r from-violet-600 to-blue-600 rounded-2xl p-5 text-white">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 bg-white/20 rounded-2xl flex items-center justify-center text-2xl font-extrabold shrink-0">FP</div>
              <div>
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <h2 className="font-extrabold text-lg">FPT Software</h2>
                  <Badge className="bg-white/20 text-white border-0">🎓 Thực tập tốt nghiệp</Badge>
                  <Badge className="bg-emerald-400/80 text-white border-0">✅ Đang diễn ra</Badge>
                </div>
                <p className="text-white/80 text-sm">Vị trí: Frontend Developer Intern · Phòng R&D Products</p>
                <div className="flex items-center gap-3 mt-2 flex-wrap text-xs text-white/70">
                  <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />06/06 → 29/08/2026 (12 tuần)</span>
                  <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />Hà Nội · Hybrid</span>
                  <span className="flex items-center gap-1"><User className="w-3 h-3" />HD: Nguyễn Văn Bình</span>
                </div>
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-extrabold">8</div>
              <p className="text-white/70 text-xs">Ngày đã làm</p>
              <div className="mt-2">
                <div className="text-xs text-white/70 mb-1">Tiến độ 8/60 ngày</div>
                <div className="h-1.5 w-24 bg-white/20 rounded-full ml-auto"><div className="h-full bg-white rounded-full" style={{width:"13%"}} /></div>
              </div>
            </div>
          </div>
        </div>

        {/* Supervisors */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            { role:"Doanh nghiệp hướng dẫn", name:"Nguyễn Văn Bình", title:"Senior Frontend Developer", org:"FPT Software", email:"binh.nv@fpt.com.vn", avatar:"NB", color:"from-orange-500 to-orange-700" },
            { role:"Giảng viên hướng dẫn",   name:"PGS.TS Lê Hoài Nam", title:"Giảng viên Bộ môn CNPM", org:"HUST · Khoa CNTT", email:"namle@hust.edu.vn", avatar:"LN", color:"from-blue-500 to-blue-700" },
          ].map(s => (
            <div key={s.role} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex items-center gap-3">
              <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${s.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0`}>{s.avatar}</div>
              <div className="flex-1 min-w-0">
                <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">{s.role}</p>
                <p className="font-extrabold text-slate-800 text-sm">{s.name}</p>
                <p className="text-xs text-slate-500">{s.title} · {s.org}</p>
                <p className="text-xs text-blue-600 hover:underline cursor-pointer mt-0.5">{s.email}</p>
              </div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white border border-slate-100 rounded-2xl p-1 shadow-sm overflow-x-auto">
          {TABS.map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`flex-1 px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${tab===i?"bg-violet-600 text-white shadow-sm":"text-slate-500 hover:text-slate-800"}`}>{t}</button>
          ))}
        </div>

        {/* Tab 0: Internship periods */}
        {tab === 0 && (
          <div className="space-y-3">
            {/* Current */}
            <div className="bg-white rounded-2xl border border-violet-200 ring-2 ring-violet-100 shadow-sm p-5">
              <div className="flex justify-between items-start flex-wrap gap-3">
                <div>
                  <Badge className="bg-violet-100 text-violet-700 border-violet-200 mb-2">Đang diễn ra</Badge>
                  <h3 className="font-extrabold text-slate-800">Kỳ thực tập tốt nghiệp – Hè 2026</h3>
                  <p className="text-sm text-slate-500 mt-0.5">FPT Software · Frontend Developer Intern</p>
                  <p className="text-xs text-slate-400 mt-1">06/06/2026 → 29/08/2026 · 12 tuần</p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[["Ngày làm","8"],["Báo cáo","2/5"],["Điểm TB","–"]].map(([l,v]) => (
                    <div key={l as string} className="bg-slate-50 rounded-xl p-2">
                      <div className="text-lg font-extrabold text-violet-700">{v}</div>
                      <div className="text-xs text-slate-500">{l}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            {/* Past */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex justify-between items-start flex-wrap gap-3">
                <div>
                  <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 mb-2">✅ Hoàn thành</Badge>
                  <h3 className="font-extrabold text-slate-800">Kỳ thực tập học phần – Hè 2025</h3>
                  <p className="text-sm text-slate-500 mt-0.5">Bosch Vietnam · Engineer Intern</p>
                  <p className="text-xs text-slate-400 mt-1">01/06/2025 → 31/08/2025 · 12 tuần</p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center">
                  {[["Ngày làm","60"],["Báo cáo","5/5"],["Điểm TB","8.9"]].map(([l,v]) => (
                    <div key={l as string} className="bg-emerald-50 rounded-xl p-2">
                      <div className="text-lg font-extrabold text-emerald-700">{v}</div>
                      <div className="text-xs text-slate-500">{l}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 1: Diary */}
        {tab === 1 && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4">
              <p className="text-sm font-bold text-slate-700 mb-2">📝 Ghi nhật ký hôm nay</p>
              <textarea value={newEntry} onChange={e => setNewEntry(e.target.value)}
                className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-violet-400" rows={3} placeholder="Hôm nay bạn đã làm gì? Học được gì?..." />
              <div className="flex justify-end mt-2">
                <Button size="sm" disabled={!newEntry.trim()} onClick={() => { toast({ title:"✅ Đã lưu nhật ký hôm nay!" }); setNewEntry(""); }} className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5"><Check className="w-4 h-4" />Lưu nhật ký</Button>
              </div>
            </div>
            {DIARY.map(d => (
              <div key={d.date} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 bg-violet-100 rounded-xl flex items-center justify-center text-xl shrink-0">{d.mood}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <span className="text-xs font-bold text-violet-600">{d.day}</span>
                      <span className="text-xs text-slate-400">{d.date}</span>
                    </div>
                    <h3 className="font-extrabold text-slate-800 mb-1">{d.title}</h3>
                    <p className="text-sm text-slate-600 leading-relaxed">{d.content}</p>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      {d.tags.map(t => <span key={t} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-lg font-medium">{t}</span>)}
                    </div>
                  </div>
                  <Button size="sm" variant="ghost" className="rounded-xl shrink-0"><Edit2 className="w-4 h-4 text-slate-400" /></Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Reports */}
        {tab === 2 && (
          <div className="space-y-3">
            {REPORTS.map(r => (
              <div key={r.name} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
                <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${r.status==="submitted"?"bg-emerald-100":r.status==="draft"?"bg-amber-100":"bg-slate-100"}`}>
                  {r.status==="submitted"?"✅":r.status==="draft"?"📝":"📋"}
                </div>
                <div className="flex-1">
                  <p className="font-extrabold text-slate-800">{r.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{r.submitted ? `Nộp: ${r.submitted}` : r.status==="draft"?"Đang soạn":"Chưa bắt đầu"}</p>
                </div>
                <div className="flex gap-2 shrink-0">
                  {r.status === "submitted" && <Button size="sm" variant="outline" className="rounded-xl h-8 text-xs gap-1"><Download className="w-3 h-3" />Tải về</Button>}
                  {r.status === "draft" && <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl h-8 text-xs gap-1"><Send className="w-3 h-3" />Nộp báo cáo</Button>}
                  {r.status === "pending" && <Button size="sm" variant="outline" className="rounded-xl h-8 text-xs gap-1"><Plus className="w-3 h-3" />Tạo báo cáo</Button>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Tab 3: Ratings */}
        {tab === 3 && (
          <div className="space-y-4">
            {RATINGS.map(r => (
              <div key={r.from} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-start justify-between gap-3 flex-wrap mb-4">
                  <div>
                    <Badge className={r.from==="Doanh nghiệp"?"bg-orange-100 text-orange-700 border-orange-200":"bg-blue-100 text-blue-700 border-blue-200"}>{r.from}</Badge>
                    <p className="font-extrabold text-slate-800 mt-1">{r.by}</p>
                    <p className="text-xs text-slate-400">{r.date}</p>
                  </div>
                  <div className="text-center">
                    <div className="text-3xl font-extrabold text-violet-700">{avgScore(r.scores)}</div>
                    <div className="text-xs text-slate-400">Điểm TB</div>
                    <div className="flex gap-0.5 justify-center mt-1">
                      {[1,2,3,4,5].map(i => <Star key={i} className={`w-3 h-3 ${i<=Math.round(Number(avgScore(r.scores)))?"text-amber-400 fill-amber-400":"text-slate-200"}`} />)}
                    </div>
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-2 mb-4">
                  {Object.entries({attitude:"Thái độ",technical:"Kỹ thuật",teamwork:"Teamwork",communication:"Giao tiếp",proactivity:"Chủ động"}).map(([k,label]) => (
                    <div key={k} className="text-center">
                      <div className={`text-xl font-extrabold ${r.scores[k as keyof typeof r.scores]>=5?"text-emerald-600":"text-blue-600"}`}>{r.scores[k as keyof typeof r.scores]}</div>
                      <div className="text-xs text-slate-400 leading-tight mt-0.5">{label}</div>
                      <div className="h-1 bg-slate-100 rounded-full mt-1"><div className="h-full bg-violet-400 rounded-full" style={{width:`${(r.scores[k as keyof typeof r.scores]/5)*100}%`}} /></div>
                    </div>
                  ))}
                </div>
                <div className="bg-slate-50 rounded-xl p-3">
                  <p className="text-xs font-bold text-slate-500 mb-1">Nhận xét</p>
                  <p className="text-sm text-slate-600 leading-relaxed">{r.comment}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </CandidateLayout>
  );
}
