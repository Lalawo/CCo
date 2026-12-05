import { useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { FileText, Plus, Download, Eye, Edit2, Trash2, Github, Globe, Star, Check, Zap } from "lucide-react";

const CVS = [
  { id:1, name:"CV Thực tập Frontend", lastUpdated:"13/06/2026", views:47, score:82, template:"Modern", primary:true },
  { id:2, name:"CV Fresher Fullstack",  lastUpdated:"01/06/2026", views:21, score:75, template:"Classic", primary:false },
];

const PROJECTS = [
  { name:"CareerConnect Clone",       tech:["React","TypeScript","Tailwind"], desc:"Clone hệ thống quản lý việc làm với full CRUD",   url:"github.com/...", stars:24 },
  { name:"Weather Dashboard",      tech:["React","API","Recharts"],        desc:"Dashboard thời tiết với OpenWeather API",          url:"github.com/...", stars:12 },
  { name:"E-Commerce Mini",        tech:["Next.js","Stripe","Prisma"],     desc:"Cửa hàng online nhỏ với thanh toán thực",          url:"github.com/...", stars:8  },
];

const TABS = ["CV Builder","Portfolio"];

export default function StudentCVPortfolio() {
  const [tab, setTab] = useState(0);
  const [cvList, setCvList] = useState(CVS);
  const { toast } = useToast();

  return (
    <StudentLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        <div className="bg-gradient-to-r from-violet-600 to-purple-600 rounded-2xl p-6 text-white">
          <h1 className="text-xl font-extrabold mb-1">CV & Portfolio</h1>
          <p className="text-violet-200 text-sm">Xây dựng hồ sơ ấn tượng để chinh phục nhà tuyển dụng</p>
        </div>

        <div className="flex gap-1 bg-white rounded-2xl border border-slate-100 p-1.5">
          {TABS.map((t, i) => (
            <button key={t} onClick={() => setTab(i)} className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${tab===i ? "bg-violet-600 text-white" : "text-slate-500 hover:text-slate-800"}`}>{t}</button>
          ))}
        </div>

        {tab === 0 && (
          <div className="space-y-4">
            {/* AI Score */}
            <div className="bg-gradient-to-r from-violet-50 to-purple-50 border border-violet-200 rounded-2xl p-4 flex items-center gap-4">
              <div className="w-14 h-14 bg-gradient-to-br from-violet-500 to-purple-600 rounded-2xl flex items-center justify-center text-white text-2xl font-extrabold shrink-0">82</div>
              <div className="flex-1">
                <p className="font-bold text-slate-800">AI CV Score: 82/100</p>
                <p className="text-xs text-slate-500 mb-2">Tốt hơn 74% sinh viên cùng ngành</p>
                <div className="h-2 bg-violet-100 rounded-full"><div className="h-full bg-gradient-to-r from-violet-500 to-purple-600 rounded-full" style={{width:"82%"}} /></div>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Để đạt 90+</p>
                <p className="text-xs font-bold text-violet-600">Thêm GitHub project</p>
              </div>
            </div>

            {cvList.map((cv, i) => (
              <div key={cv.id} className="bg-white border border-slate-100 rounded-2xl p-5 hover:shadow-md transition-all">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-gradient-to-br from-violet-100 to-purple-100 rounded-xl flex items-center justify-center">
                      <FileText className="w-6 h-6 text-violet-600" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-extrabold text-slate-800">{cv.name}</p>
                        {cv.primary && <Badge className="bg-violet-600 text-white border-0 text-xs">Chính</Badge>}
                      </div>
                      <p className="text-xs text-slate-500">Cập nhật {cv.lastUpdated} · {cv.views} lượt xem · Template: {cv.template}</p>
                    </div>
                  </div>
                  <div className="text-center">
                    <p className="text-2xl font-extrabold text-violet-600">{cv.score}</p>
                    <p className="text-xs text-slate-400">AI Score</p>
                  </div>
                </div>
                <div className="flex gap-2 mt-4">
                  <Button size="sm" className="rounded-xl gap-1.5 bg-violet-600 hover:bg-violet-700 text-xs"><Edit2 className="w-3.5 h-3.5" />Chỉnh sửa</Button>
                  <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs"><Eye className="w-3.5 h-3.5" />Xem trước</Button>
                  <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs"><Download className="w-3.5 h-3.5" />Tải PDF</Button>
                  {!cv.primary && <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs border-emerald-300 text-emerald-700 hover:bg-emerald-50"><Check className="w-3.5 h-3.5" />Đặt mặc định</Button>}
                </div>
              </div>
            ))}
            <button onClick={() => toast({ title:"Tạo CV mới", description:"Tính năng đang phát triển" })}
              className="w-full border-2 border-dashed border-violet-200 rounded-2xl p-5 text-violet-600 hover:bg-violet-50 transition-colors flex items-center justify-center gap-2 font-semibold">
              <Plus className="w-5 h-5" />Tạo CV mới
            </button>
          </div>
        )}

        {tab === 1 && (
          <div className="space-y-4">
            {/* Links */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5">
              <h3 className="font-extrabold text-slate-800 mb-4">Liên kết Portfolio</h3>
              <div className="space-y-3">
                {[
                  { icon:<Github className="w-5 h-5" />, label:"GitHub", val:"github.com/vannguyen-dev", color:"slate" },
                  { icon:<Globe className="w-5 h-5" />,  label:"Website", val:"vannguyen.dev",            color:"blue" },
                ].map((l, i) => (
                  <div key={i} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <div className={`w-9 h-9 bg-${l.color}-100 rounded-xl flex items-center justify-center text-${l.color}-600`}>{l.icon}</div>
                    <div className="flex-1 min-w-0"><p className="text-xs text-slate-400">{l.label}</p><p className="text-sm font-semibold text-slate-800 truncate">{l.val}</p></div>
                    <Button size="sm" variant="outline" className="rounded-xl text-xs">Sửa</Button>
                  </div>
                ))}
              </div>
            </div>

            {/* Projects */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-extrabold text-slate-800">Projects nổi bật</h3>
                <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs"><Plus className="w-4 h-4" />Thêm project</Button>
              </div>
              <div className="space-y-3">
                {PROJECTS.map((p, i) => (
                  <div key={i} className="border border-slate-100 rounded-2xl p-4 hover:border-violet-200 transition-all">
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <p className="font-bold text-slate-800 text-sm">{p.name}</p>
                      <span className="text-xs text-slate-400 flex items-center gap-1"><Star className="w-3 h-3" />{p.stars}</span>
                    </div>
                    <p className="text-xs text-slate-500 mb-2">{p.desc}</p>
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {p.tech.map(t => <span key={t} className="text-xs bg-violet-50 text-violet-700 px-2 py-0.5 rounded-full font-medium">{t}</span>)}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1"><Github className="w-3 h-3" />Code</Button>
                      <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1"><Globe className="w-3 h-3" />Demo</Button>
                      <Button size="sm" variant="outline" className="rounded-xl text-xs gap-1.5 ml-auto text-slate-400 hover:text-red-500 border-slate-200"><Trash2 className="w-3 h-3" /></Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
