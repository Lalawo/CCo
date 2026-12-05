import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, Check, ChevronRight, Star, Bot, Sparkles, BookOpen, Briefcase, DollarSign, Clock, ArrowRight } from "lucide-react";

const PATHS = [
  {
    id:"fe", label:"Frontend Engineer",
    color:"from-blue-500 to-cyan-500",
    current:true,
    match:94,
    steps:[
      { role:"Sinh viên CNTT",          done:true,  current:false, time:"2022–2026", salary:"–",            skills:["C/C++","Java","Database","Algorithms"] },
      { role:"Frontend Intern",          done:true,  current:false, time:"Hè 2025",  salary:"6–10tr",       skills:["HTML/CSS","Basic React","Git"] },
      { role:"Junior Frontend Developer",done:false, current:true,  time:"2026",     salary:"12–18tr",      skills:["React","TypeScript","REST API","Testing"] },
      { role:"Frontend Developer",       done:false, current:false, time:"2027–2028",salary:"20–30tr",      skills:["Next.js","Performance","CI/CD","Design System"] },
      { role:"Senior Frontend Developer",done:false, current:false, time:"2029–2031",salary:"35–50tr",      skills:["Architecture","Mentoring","System Design"] },
      { role:"Tech Lead / Engineering Manager",done:false,current:false,time:"2032+",salary:"60–100tr+",   skills:["Leadership","Product","Hiring","Strategy"] },
    ]
  },
  {
    id:"fs", label:"Fullstack Engineer",
    color:"from-violet-500 to-purple-600",
    current:false,
    match:78,
    steps:[
      { role:"Sinh viên CNTT",       done:true,  current:false, time:"2022–2026", salary:"–",        skills:["C/C++","Database"] },
      { role:"Fullstack Intern",     done:false, current:false, time:"Hè 2026",  salary:"7–12tr",   skills:["React","Node.js","MongoDB"] },
      { role:"Junior Fullstack Dev", done:false, current:false, time:"2026",     salary:"14–20tr",  skills:["MERN stack","Docker","AWS"] },
      { role:"Fullstack Developer",  done:false, current:false, time:"2028",     salary:"25–35tr",  skills:["Microservices","Redis","System Design"] },
    ]
  },
];

const SKILLS_TO_LEARN = [
  { skill:"TypeScript",       priority:"Cao",   time:"2–3 tuần", icon:"🔷", why:"Required tại 80% công ty IT Việt Nam" },
  { skill:"Testing (Jest/Vitest)", priority:"Cao", time:"1–2 tuần",icon:"🧪", why:"Thiếu testing = điểm yếu trong code review" },
  { skill:"Next.js",          priority:"Vừa",   time:"3–4 tuần", icon:"⚡", why:"Cần cho Senior Frontend positions" },
  { skill:"Docker",           priority:"Vừa",   time:"2 tuần",   icon:"🐳", why:"Phổ biến trong dự án enterprise" },
  { skill:"English (kỹ thuật)",priority:"Cao",  time:"Liên tục", icon:"🌐", why:"Cần thiết cho client-facing projects" },
];

export default function CandidateCareerPath() {
  const [selectedPath, setSelectedPath] = useState("fe");
  const { toast } = useToast();
  const path = PATHS.find(p => p.id === selectedPath)!;

  return (
    <CandidateLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800 flex items-center gap-2"><TrendingUp className="w-6 h-6 text-violet-600" />Career Path</h1>
            <p className="text-slate-500 text-sm mt-0.5">Lộ trình phát triển nghề nghiệp được AI phân tích riêng cho bạn</p>
          </div>
          <Button variant="outline" className="rounded-xl gap-1.5" onClick={() => toast({ title:"🤖 AI đang phân tích lại hồ sơ..." })}>
            <Bot className="w-4 h-4" />Cập nhật với AI
          </Button>
        </div>

        {/* Path selector */}
        <div className="flex gap-3 overflow-x-auto">
          {PATHS.map(p => (
            <button key={p.id} onClick={() => setSelectedPath(p.id)}
              className={`flex-shrink-0 rounded-2xl border px-4 py-3 text-left transition-all ${selectedPath===p.id?"border-violet-400 ring-2 ring-violet-100 bg-violet-50":"border-slate-200 bg-white hover:border-violet-300"}`}>
              <div className="flex items-center gap-2 mb-1">
                <span className="font-extrabold text-slate-800 text-sm">{p.label}</span>
                {p.current && <Badge className="bg-blue-100 text-blue-700 border-blue-200 text-xs">Đang theo</Badge>}
              </div>
              <div className="flex items-center gap-1">
                <div className="text-xs text-emerald-600 font-bold">Match {p.match}%</div>
                <div className={`h-1 w-16 bg-slate-100 rounded-full`}><div className={`h-full rounded-full bg-gradient-to-r ${p.color}`} style={{width:`${p.match}%`}} /></div>
              </div>
            </button>
          ))}
        </div>

        {/* Career roadmap */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <h2 className="font-extrabold text-slate-800 mb-6 flex items-center gap-2">
            <div className={`w-5 h-5 rounded-lg bg-gradient-to-br ${path.color}`} />{path.label} Roadmap
          </h2>
          <div className="space-y-0">
            {path.steps.map((step, i) => (
              <div key={step.role} className="flex gap-4">
                {/* Timeline */}
                <div className="flex flex-col items-center w-10 shrink-0">
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-sm font-extrabold shrink-0 z-10 ${
                    step.done ? "bg-emerald-500 text-white" : step.current ? `bg-gradient-to-br ${path.color} text-white ring-4 ring-violet-200` : "bg-white border-2 border-slate-200 text-slate-400"
                  }`}>
                    {step.done ? <Check className="w-4 h-4" /> : step.current ? "📍" : <span className="text-xs">{i+1}</span>}
                  </div>
                  {i < path.steps.length - 1 && <div className={`w-0.5 flex-1 my-1 ${step.done?"bg-emerald-300":"bg-slate-100"}`} style={{minHeight:"32px"}} />}
                </div>

                {/* Content */}
                <div className={`flex-1 pb-6 ${i===path.steps.length-1?"pb-0":""}`}>
                  <div className={`rounded-2xl border p-4 mb-1 ${step.current?"border-violet-200 bg-violet-50/50":step.done?"border-emerald-100 bg-emerald-50/30":"border-slate-100"}`}>
                    <div className="flex items-start justify-between gap-2 flex-wrap mb-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className={`font-extrabold ${step.current?"text-violet-800":step.done?"text-emerald-800":"text-slate-700"}`}>{step.role}</h3>
                          {step.current && <Badge className="bg-violet-100 text-violet-700 border-violet-200 text-xs">📍 Vị trí hiện tại</Badge>}
                          {step.done && <Badge className="bg-emerald-100 text-emerald-700 border-emerald-200 text-xs">✅ Hoàn thành</Badge>}
                        </div>
                        <div className="flex items-center gap-3 mt-1">
                          <span className="text-xs text-slate-400 flex items-center gap-1"><Clock className="w-3 h-3" />{step.time}</span>
                          <span className="text-xs text-emerald-600 font-bold flex items-center gap-1"><DollarSign className="w-3 h-3" />{step.salary}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {step.skills.map(s => (
                        <span key={s} className={`text-xs px-2 py-0.5 rounded-lg font-medium ${step.done?"bg-emerald-100 text-emerald-700":step.current?"bg-violet-100 text-violet-700":"bg-slate-100 text-slate-500"}`}>{s}</span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Skills to learn */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h3 className="font-extrabold text-slate-800 mb-4 flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-amber-500" />Kỹ năng cần học tiếp theo
            <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs">AI gợi ý</Badge>
          </h3>
          <div className="space-y-3">
            {SKILLS_TO_LEARN.map(s => (
              <div key={s.skill} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors">
                <span className="text-xl shrink-0">{s.icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-extrabold text-slate-800 text-sm">{s.skill}</p>
                    <Badge className={`text-xs ${s.priority==="Cao"?"bg-red-100 text-red-700 border-red-200":"bg-amber-100 text-amber-700 border-amber-200"}`}>Ưu tiên: {s.priority}</Badge>
                  </div>
                  <p className="text-xs text-slate-500">{s.why}</p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs text-slate-400">{s.time}</div>
                  <button className="text-xs text-blue-600 hover:underline" onClick={() => toast({ title:`📚 Đang tìm khóa học ${s.skill}...` })}>Tìm khóa →</button>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Salary benchmark */}
        <div className="bg-gradient-to-r from-emerald-600 to-teal-600 rounded-2xl p-5 text-white">
          <h3 className="font-bold mb-4 flex items-center gap-2"><DollarSign className="w-4 h-4" />Benchmark lương Frontend Developer tại Việt Nam</h3>
          <div className="grid grid-cols-3 gap-3">
            {[["Fresher/Junior","12–18tr","0–1 năm"],["Mid-level","20–35tr","2–4 năm"],["Senior+","40–80tr","5+ năm"]].map(([l,s,exp]) => (
              <div key={l as string} className="bg-white/15 backdrop-blur rounded-xl p-3 text-center">
                <div className="text-xl font-extrabold">{s}</div>
                <div className="text-sm font-semibold mt-0.5">{l}</div>
                <div className="text-xs text-white/60 mt-0.5">{exp}</div>
              </div>
            ))}
          </div>
          <p className="text-xs text-white/60 mt-3">* Dữ liệu tổng hợp từ 1,200+ job postings trên CareerConnect.vn — Q2/2026</p>
        </div>
      </div>
    </CandidateLayout>
  );
}
