import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { BookOpen, Play, Award, Clock, Users, Star, Sparkles, ChevronRight, Lock } from "lucide-react";

const TABS = ["Khóa học","Workshop","Webinar","Chứng chỉ"];

const COURSES = [
  { id:"c1", title:"Advanced React Patterns",         category:"Frontend",   level:"Intermediate", duration:"12 giờ", students:4200, rating:4.8, price:"Miễn phí", enrolled:true,  progress:35, img:"⚛️",  new:true  },
  { id:"c2", title:"TypeScript in Depth",             category:"Programming",level:"Beginner",     duration:"8 giờ",  students:6800, rating:4.9, price:"Miễn phí", enrolled:true,  progress:78, img:"🔷",  new:false },
  { id:"c3", title:"System Design Interview Prep",    category:"Career",     level:"Advanced",     duration:"15 giờ", students:3100, rating:4.7, price:"199,000đ",  enrolled:false, progress:0,  img:"🏗️",  new:false },
  { id:"c4", title:"Git & GitHub Nâng cao",           category:"DevOps",     level:"Beginner",     duration:"5 giờ",  students:9200, rating:4.8, price:"Miễn phí", enrolled:false, progress:0,  img:"🐙",  new:false },
  { id:"c5", title:"Phỏng vấn xin việc IT",          category:"Career",     level:"Beginner",     duration:"6 giờ",  students:12000,rating:4.9, price:"Miễn phí", enrolled:true,  progress:100,img:"🎙️", new:false },
];

const WORKSHOPS = [
  { title:"Hackathon Xây dựng AI App",  date:"22/06/2026",time:"08:00–20:00",loc:"FPT Software HN", spots:8, registered:false, tags:["AI","React","Hands-on"] },
  { title:"Workshop UI/UX Design",      date:"29/06/2026",time:"09:00–12:00",loc:"Online — Zoom",   spots:25,registered:true,  tags:["Figma","Design","Beginner"] },
  { title:"Mock Interview Session",     date:"05/07/2026",time:"14:00–17:00",loc:"Online — Meet",   spots:3, registered:false, tags:["Interview","Career"] },
];

const WEBINARS = [
  { title:"Salary Negotiation Masterclass",       speaker:"Nguyễn Văn An · CHRO tại FPT",    date:"18/06",time:"19:00",live:true,  participants:340 },
  { title:"AI & Future of Software Engineering",  speaker:"Dr. Trần Thị Bình · CTO VNG",     date:"20/06",time:"20:00",live:false, participants:520 },
  { title:"How to Land a Tech Job Abroad",        speaker:"Lê Hoàng Nam · SWE at Google",    date:"25/06",time:"19:30",live:false, participants:280 },
];

export default function CandidateLearningHub() {
  const [tab, setTab] = useState(0);
  const [courses, setCourses] = useState(COURSES);
  const { toast } = useToast();
  const enrolledCourses = courses.filter(c => c.enrolled);
  const completedCourses = courses.filter(c => c.progress === 100);

  return (
    <CandidateLayout>
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800 flex items-center gap-2"><BookOpen className="w-6 h-6 text-violet-600" />Learning Hub</h1>
            <p className="text-slate-500 text-sm mt-0.5">Khóa học, workshop và webinar phát triển kỹ năng nghề nghiệp</p>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          {[["Đang học",enrolledCourses.length,"📚","bg-blue-50 border-blue-100 text-blue-700"],["Hoàn thành",completedCourses.length,"✅","bg-emerald-50 border-emerald-100 text-emerald-700"],["Chứng chỉ","2","🏆","bg-amber-50 border-amber-100 text-amber-700"],["Giờ học","24h","⏱️","bg-violet-50 border-violet-100 text-violet-700"]].map(([l,v,icon,cls]) => (
            <div key={l as string} className={`rounded-2xl border p-4 ${(cls as string).split(" ").slice(0,3).join(" ")}`}>
              <div className="text-2xl mb-1">{icon}</div>
              <div className={`text-2xl font-extrabold ${(cls as string).split(" ")[3]}`}>{v}</div>
              <div className="text-sm font-medium text-slate-600">{l}</div>
            </div>
          ))}
        </div>

        <div className="flex gap-1 bg-white border border-slate-100 rounded-2xl p-1 shadow-sm overflow-x-auto">
          {TABS.map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`flex-1 px-4 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${tab===i?"bg-violet-600 text-white shadow-sm":"text-slate-500 hover:text-slate-800"}`}>{t}</button>
          ))}
        </div>

        {/* Courses */}
        {tab === 0 && (
          <div>
            <div className="bg-violet-50 border border-violet-200 rounded-2xl p-4 mb-4 flex items-center gap-3">
              <Sparkles className="w-5 h-5 text-violet-600 shrink-0" />
              <p className="text-sm text-violet-700">AI Coach đề xuất: <strong>Advanced React Patterns</strong> và <strong>TypeScript in Depth</strong> giúp tăng match score cho các vị trí Frontend đang theo dõi.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {courses.map(c => (
                <div key={c.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                  <div className="h-28 bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-5xl relative">
                    {c.img}
                    {c.new && <Badge className="absolute top-2 right-2 bg-blue-500 text-white border-0 text-xs">Mới</Badge>}
                    {c.enrolled && c.progress > 0 && c.progress < 100 && (
                      <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-200"><div className="h-full bg-violet-500" style={{width:`${c.progress}%`}} /></div>
                    )}
                  </div>
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-1 mb-1">
                      <h3 className="font-extrabold text-slate-800 text-sm leading-tight">{c.title}</h3>
                    </div>
                    <div className="flex items-center gap-2 mb-2 flex-wrap">
                      <span className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-lg font-medium">{c.category}</span>
                      <span className="text-xs text-slate-400">{c.level}</span>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-400 mb-3">
                      <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{c.duration}</span>
                      <span className="flex items-center gap-1"><Star className="w-3 h-3 fill-amber-400 text-amber-400" />{c.rating}</span>
                      <span className="flex items-center gap-1"><Users className="w-3 h-3" />{c.students.toLocaleString()}</span>
                    </div>
                    {c.enrolled && c.progress > 0 ? (
                      <div>
                        <div className="flex justify-between text-xs mb-1">
                          <span className="text-slate-500">Tiến độ</span>
                          <span className={`font-bold ${c.progress===100?"text-emerald-600":"text-violet-600"}`}>{c.progress}%</span>
                        </div>
                        <div className="h-1.5 bg-slate-100 rounded-full mb-3"><div className={`h-full rounded-full ${c.progress===100?"bg-emerald-500":"bg-violet-500"}`} style={{width:`${c.progress}%`}} /></div>
                        <Button size="sm" className={`w-full rounded-xl gap-1.5 ${c.progress===100?"bg-emerald-500 hover:bg-emerald-400":"bg-violet-600 hover:bg-violet-500"}`} onClick={() => toast({ title:c.progress===100?"🏆 Xem chứng chỉ":"▶️ Tiếp tục học..." })}>
                          {c.progress===100 ? <><Award className="w-3.5 h-3.5" />Xem chứng chỉ</> : <><Play className="w-3.5 h-3.5" />Tiếp tục học</>}
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between">
                        <span className={`text-sm font-bold ${c.price==="Miễn phí"?"text-emerald-600":"text-violet-700"}`}>{c.price}</span>
                        <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5" onClick={() => { setCourses(p => p.map(x => x.id===c.id ? {...x, enrolled:true, progress:1} : x)); toast({ title:`✅ Đã đăng ký khóa học!` }); }}>
                          <Play className="w-3.5 h-3.5" />Bắt đầu
                        </Button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Workshops */}
        {tab === 1 && (
          <div className="space-y-4">
            {WORKSHOPS.map(w => (
              <div key={w.title} className={`bg-white rounded-2xl border shadow-sm p-5 hover:shadow-md transition-shadow ${w.registered?"border-violet-200 ring-2 ring-violet-100":"border-slate-100"}`}>
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-extrabold text-slate-800">{w.title}</h3>
                      {w.registered && <Badge className="bg-violet-100 text-violet-700 border-violet-200 text-xs">✅ Đã đăng ký</Badge>}
                      {w.spots < 5 && <Badge className="bg-red-100 text-red-700 border-red-200 text-xs">🔥 Còn {w.spots} chỗ</Badge>}
                    </div>
                    <p className="text-sm text-slate-500">{w.date} · {w.time} · {w.loc}</p>
                    <div className="flex gap-1.5 mt-2">{w.tags.map(t => <span key={t} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{t}</span>)}</div>
                  </div>
                  {!w.registered && <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5 shrink-0" onClick={() => toast({ title:`✅ Đã đăng ký ${w.title}` })}><ChevronRight className="w-3.5 h-3.5" />Đăng ký</Button>}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Webinars */}
        {tab === 2 && (
          <div className="space-y-4">
            {WEBINARS.map(w => (
              <div key={w.title} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0 ${w.live?"bg-red-100":"bg-slate-100"}`}>{w.live?"🔴":"🎥"}</div>
                <div className="flex-1">
                  <div className="flex items-center gap-2 flex-wrap mb-0.5">
                    <h3 className="font-extrabold text-slate-800 text-sm">{w.title}</h3>
                    {w.live && <Badge className="bg-red-100 text-red-700 border-red-200 text-xs animate-pulse">🔴 LIVE</Badge>}
                  </div>
                  <p className="text-sm text-slate-500">{w.speaker}</p>
                  <p className="text-xs text-slate-400">{w.date} · {w.time} · {w.participants} đăng ký</p>
                </div>
                <Button size="sm" className={`rounded-xl gap-1.5 shrink-0 ${w.live?"bg-red-600 hover:bg-red-500":"bg-violet-600 hover:bg-violet-500"}`} onClick={() => toast({ title:w.live?"🔴 Đang vào live session...":"✅ Đã đăng ký webinar!" })}>
                  {w.live ? "Vào ngay" : "Đăng ký"}
                </Button>
              </div>
            ))}
          </div>
        )}

        {/* Certs */}
        {tab === 3 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              { title:"Phỏng vấn xin việc IT",    date:"10/06/2026", hours:6,  score:"95%" },
              { title:"Git & GitHub Foundations",  date:"01/05/2026", hours:5,  score:"100%" },
            ].map(cert => (
              <div key={cert.title} className="bg-gradient-to-br from-amber-50 to-yellow-50 border border-amber-200 rounded-2xl p-5 text-center">
                <Award className="w-12 h-12 text-amber-500 mx-auto mb-3" />
                <p className="font-extrabold text-slate-800">{cert.title}</p>
                <p className="text-sm text-slate-500 mt-1">Cấp: {cert.date} · {cert.hours} giờ</p>
                <p className="text-lg font-extrabold text-amber-600 mt-1">{cert.score}</p>
                <Button size="sm" variant="outline" className="mt-3 rounded-xl border-amber-300 text-amber-700 hover:bg-amber-50 gap-1.5" onClick={() => toast({ title:"📥 Đang tải chứng chỉ..." })}>
                  <Award className="w-3.5 h-3.5" />Tải về PDF
                </Button>
              </div>
            ))}
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 flex flex-col items-center justify-center gap-2 text-slate-400">
              <Lock className="w-8 h-8 opacity-30" />
              <p className="text-sm text-center">Hoàn thành khóa học để nhận chứng chỉ</p>
            </div>
          </div>
        )}
      </div>
    </CandidateLayout>
  );
}
