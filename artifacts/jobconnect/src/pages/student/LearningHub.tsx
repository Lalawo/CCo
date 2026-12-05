import { useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { BookOpen, Play, CheckCircle2, Clock, Award, TrendingUp, Search, Zap } from "lucide-react";

const CATS = ["Tất cả","Lập trình","Data","Marketing","Soft Skills","Ngoại ngữ"];
const COURSES = [
  { id:1, name:"React & TypeScript Advanced",       cat:"Lập trình",  level:"Trung cấp",  duration:"24h",  progress:72, enrolled:true,  cert:true,  rating:4.8, students:12400 },
  { id:2, name:"Data Structures & Algorithms",      cat:"Lập trình",  level:"Trung cấp",  duration:"40h",  progress:45, enrolled:true,  cert:true,  rating:4.9, students:23100 },
  { id:3, name:"English for IT Professionals",      cat:"Ngoại ngữ",  level:"Sơ cấp",     duration:"30h",  progress:88, enrolled:true,  cert:true,  rating:4.7, students:8900 },
  { id:4, name:"Python for Data Science",           cat:"Data",       level:"Cơ bản",      duration:"35h",  progress:0,  enrolled:false, cert:true,  rating:4.8, students:31200 },
  { id:5, name:"UI/UX Design với Figma",            cat:"Lập trình",  level:"Cơ bản",      duration:"20h",  progress:0,  enrolled:false, cert:false, rating:4.6, students:15600 },
  { id:6, name:"Digital Marketing Basics",         cat:"Marketing",  level:"Cơ bản",      duration:"18h",  progress:0,  enrolled:false, cert:false, rating:4.5, students:9800 },
];
const UPCOMING_WB = [
  { name:"Mock Interview: Frontend Developer",   date:"22/06/2026", time:"19:00", type:"Webinar",  seats:50 },
  { name:"Workshop: Build AI app với React",     date:"28/06/2026", time:"09:00", type:"Workshop", seats:30 },
  { name:"Career Talk: Từ Intern đến Senior",    date:"05/07/2026", time:"20:00", type:"Webinar",  seats:200 },
];

export default function StudentLearningHub() {
  const [cat, setCat] = useState("Tất cả");
  const [enrolled, setEnrolled] = useState<number[]>([1,2,3]);
  const filtered = COURSES.filter(c => cat === "Tất cả" || c.cat === cat);

  return (
    <StudentLayout>
      <div className="max-w-5xl mx-auto space-y-5">
        <div className="bg-gradient-to-r from-teal-600 to-cyan-600 rounded-2xl p-6 text-white">
          <h1 className="text-xl font-extrabold mb-1 flex items-center gap-2"><BookOpen className="w-6 h-6" />Learning Hub</h1>
          <p className="text-teal-200 text-sm">Khóa học · Webinar · Workshop · Chứng chỉ</p>
          <div className="flex gap-3 mt-4">
            {[["3","Đang học"],["1","Chứng chỉ"],["72%","Tiến độ TB"]].map(([v,l]) => (
              <div key={l} className="bg-white/15 backdrop-blur rounded-xl px-3 py-2"><p className="text-2xl font-extrabold">{v}</p><p className="text-xs text-white/70">{l}</p></div>
            ))}
          </div>
        </div>

        {/* In progress */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <h2 className="font-extrabold text-slate-800 mb-4 flex items-center gap-2"><TrendingUp className="w-5 h-5 text-teal-600" />Đang học</h2>
          <div className="space-y-3">
            {COURSES.filter(c => c.enrolled && c.progress > 0).map(c => (
              <div key={c.id} className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl hover:bg-teal-50 transition-colors cursor-pointer">
                <div className="w-10 h-10 bg-gradient-to-br from-teal-500 to-cyan-600 rounded-xl flex items-center justify-center shrink-0"><BookOpen className="w-5 h-5 text-white" /></div>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-800 text-sm truncate">{c.name}</p>
                  <div className="flex items-center gap-2 mt-1">
                    <div className="flex-1 h-1.5 bg-slate-200 rounded-full"><div className="h-full bg-teal-500 rounded-full" style={{width:`${c.progress}%`}} /></div>
                    <span className="text-xs font-bold text-teal-600 shrink-0">{c.progress}%</span>
                  </div>
                </div>
                <Button size="sm" className="rounded-xl text-xs bg-teal-600 hover:bg-teal-700 gap-1.5 shrink-0"><Play className="w-3 h-3" />Tiếp tục</Button>
              </div>
            ))}
          </div>
        </div>

        {/* Catalog */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
            <h2 className="font-extrabold text-slate-800">Danh sách khóa học</h2>
          </div>
          <div className="flex gap-2 flex-wrap mb-4">
            {CATS.map(c => <button key={c} onClick={() => setCat(c)} className={`px-3 py-1.5 rounded-xl text-sm font-semibold border transition-all ${cat===c ? "bg-teal-600 text-white border-teal-600" : "border-slate-200 text-slate-600 hover:border-teal-300"}`}>{c}</button>)}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {filtered.map(c => {
              const isEnrolled = enrolled.includes(c.id);
              return (
                <div key={c.id} className="border border-slate-100 rounded-2xl p-4 hover:shadow-md hover:border-teal-200 transition-all">
                  <div className="flex items-start justify-between gap-2 mb-2">
                    <div>
                      <p className="font-bold text-slate-800 text-sm">{c.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{c.cat} · {c.level} · {c.duration}</p>
                    </div>
                    {c.cert && <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs shrink-0"><Award className="w-3 h-3 mr-0.5 inline" />Cert</Badge>}
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs text-slate-400">
                      <span>⭐ {c.rating}</span>
                      <span>· {(c.students/1000).toFixed(0)}K học viên</span>
                    </div>
                    {isEnrolled
                      ? <Badge className="bg-teal-50 text-teal-700 border-teal-200 text-xs flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Đã đăng ký</Badge>
                      : <Button size="sm" onClick={() => setEnrolled(p => [...p, c.id])} className="rounded-xl text-xs bg-teal-600 hover:bg-teal-700">Đăng ký</Button>
                    }
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Upcoming */}
        <div className="bg-white rounded-2xl border border-slate-100 p-5">
          <h2 className="font-extrabold text-slate-800 mb-4 flex items-center gap-2"><Zap className="w-5 h-5 text-violet-600" />Webinar & Workshop sắp tới</h2>
          <div className="space-y-3">
            {UPCOMING_WB.map((w, i) => (
              <div key={i} className="flex items-center gap-3 p-3 bg-violet-50 border border-violet-100 rounded-xl">
                <span className="text-2xl">{w.type==="Webinar"?"🎙️":"🛠️"}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-slate-800 text-sm">{w.name}</p>
                  <p className="text-xs text-slate-500">{w.date} · {w.time} · {w.seats} chỗ</p>
                </div>
                <Button size="sm" variant="outline" className="rounded-xl text-xs border-violet-300 text-violet-700 hover:bg-violet-100 shrink-0">Đăng ký</Button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
