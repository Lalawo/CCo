import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  FileText, Plus, Download, Share2, Copy, Edit2, Trash2, Eye,
  Bot, Star, Check, Globe, Lock, Sparkles, ExternalLink,
} from "lucide-react";

const TABS = ["CV của tôi","Portfolio","Cover Letter","CV Builder AI"];

type CV = {
  id: string; name: string; template: string; updatedAt: string;
  atsScore: number; views: number; shared: boolean; isPrimary: boolean;
};
const CVS: CV[] = [
  { id:"cv-1", name:"CV Software Engineer 2026",  template:"Hiện đại · 2 cột", updatedAt:"14/06/2026", atsScore:82, views:47, shared:true,  isPrimary:true },
  { id:"cv-2", name:"CV Internship - FPT 2025",   template:"Đơn giản · 1 cột", updatedAt:"01/03/2025", atsScore:74, views:12, shared:false, isPrimary:false },
  { id:"cv-3", name:"CV Marketing (Draft)",       template:"Sáng tạo · 2 cột", updatedAt:"10/01/2025", atsScore:61, views:3,  shared:false, isPrimary:false },
];

const PORTFOLIO_ITEMS = [
  { id:"p-1", name:"E-commerce Website",   tech:["React","Node.js","MongoDB"],  desc:"Website bán hàng full-stack với 5000 sản phẩm",            link:"github.com/nmt/ecommerce", img:"🛍️" },
  { id:"p-2", name:"Task Management App",  tech:["React","TypeScript","Redux"], desc:"Ứng dụng quản lý công việc với real-time updates",          link:"github.com/nmt/task-app",  img:"✅" },
  { id:"p-3", name:"AI Resume Builder",    tech:["Python","OpenAI","FastAPI"],  desc:"Tự động tạo CV từ thông tin cá nhân bằng AI",               link:"github.com/nmt/ai-cv",     img:"🤖" },
];

const scoreColor = (score: number) =>
  score >= 80 ? "text-emerald-600" : score >= 65 ? "text-amber-600" : "text-red-500";
const scoreLabel = (score: number) =>
  score >= 80 ? "Tốt" : score >= 65 ? "Khá" : "Cần cải thiện";

export default function CandidateCVPortfolio() {
  const [tab, setTab] = useState(0);
  const [cvs, setCvs] = useState(CVS);
  const { toast } = useToast();

  const setPrimary = (id: string) => setCvs(prev => prev.map(c => ({ ...c, isPrimary: c.id === id })));

  return (
    <CandidateLayout>
      <div className="max-w-5xl mx-auto space-y-5">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800">CV & Portfolio</h1>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý CV, portfolio và thư xin việc của bạn</p>
          </div>
          <Button className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5">
            <Plus className="w-4 h-4" />Tạo CV mới
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white border border-slate-100 rounded-2xl p-1 shadow-sm w-fit">
          {TABS.map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${tab===i ? "bg-violet-600 text-white shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
              {t}
            </button>
          ))}
        </div>

        {/* Tab 0: CVs */}
        {tab === 0 && (
          <div className="space-y-4">
            {cvs.map(cv => (
              <div key={cv.id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden ${cv.isPrimary ? "border-violet-300 ring-2 ring-violet-100" : "border-slate-100"}`}>
                <div className="p-5 flex items-start gap-4">
                  {/* CV preview thumbnail */}
                  <div className="w-20 h-28 bg-gradient-to-br from-slate-100 to-slate-200 rounded-xl flex flex-col items-center justify-center shrink-0 border border-slate-200">
                    <FileText className="w-6 h-6 text-slate-500 mb-1" />
                    <div className="space-y-1 w-12">
                      <div className="h-0.5 bg-slate-400 rounded" />
                      <div className="h-0.5 bg-slate-300 rounded w-3/4" />
                      <div className="h-0.5 bg-slate-300 rounded" />
                      <div className="h-0.5 bg-slate-300 rounded w-2/3" />
                    </div>
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="font-extrabold text-slate-800">{cv.name}</h3>
                          {cv.isPrimary && <Badge className="bg-violet-100 text-violet-700 border-violet-200 text-xs">⭐ CV chính</Badge>}
                          {cv.shared && <Badge className="bg-teal-100 text-teal-700 border-teal-200 text-xs"><Globe className="w-3 h-3 mr-1" />Công khai</Badge>}
                        </div>
                        <p className="text-sm text-slate-500 mt-0.5">Template: {cv.template}</p>
                        <p className="text-xs text-slate-400 mt-0.5">Cập nhật: {cv.updatedAt} · {cv.views} lượt xem</p>
                      </div>
                      {/* ATS Score */}
                      <div className="text-center">
                        <div className={`text-3xl font-extrabold ${scoreColor(cv.atsScore)}`}>{cv.atsScore}</div>
                        <div className="text-xs text-slate-400">ATS Score</div>
                        <div className={`text-xs font-bold mt-0.5 ${scoreColor(cv.atsScore)}`}>{scoreLabel(cv.atsScore)}</div>
                      </div>
                    </div>

                    {/* ATS bar */}
                    <div className="mt-3">
                      <div className="h-1.5 bg-slate-100 rounded-full">
                        <div className={`h-full rounded-full ${cv.atsScore>=80?"bg-emerald-500":cv.atsScore>=65?"bg-amber-500":"bg-red-500"}`} style={{width:`${cv.atsScore}%`}} />
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex gap-2 mt-3 flex-wrap">
                      <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5 h-8"><Edit2 className="w-3.5 h-3.5" />Chỉnh sửa</Button>
                      <Button size="sm" variant="outline" className="rounded-xl gap-1.5 h-8" onClick={() => toast({ title:"📥 Đang xuất PDF..." })}><Download className="w-3.5 h-3.5" />Xuất PDF</Button>
                      <Button size="sm" variant="outline" className="rounded-xl gap-1.5 h-8" onClick={() => toast({ title:"🔗 Đã copy link chia sẻ!" })}><Share2 className="w-3.5 h-3.5" />Chia sẻ</Button>
                      <Button size="sm" variant="outline" className="rounded-xl gap-1.5 h-8" onClick={() => toast({ title:"📋 Đã nhân bản CV" })}><Copy className="w-3.5 h-3.5" />Nhân bản</Button>
                      {!cv.isPrimary && (
                        <Button size="sm" variant="outline" className="rounded-xl gap-1.5 h-8 text-violet-600 border-violet-200" onClick={() => { setPrimary(cv.id); toast({ title:"⭐ Đặt làm CV chính thành công!" }); }}>
                          <Star className="w-3.5 h-3.5" />Đặt làm chính
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* Create new */}
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-violet-300 cursor-pointer transition-colors" onClick={() => toast({ title:"🚀 Đang mở CV Builder..." })}>
              <Plus className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <p className="font-semibold text-slate-600">Tạo CV mới</p>
              <p className="text-sm text-slate-400 mt-1">Dùng AI Builder hoặc chọn template có sẵn</p>
            </div>
          </div>
        )}

        {/* Tab 1: Portfolio */}
        {tab === 1 && (
          <div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {PORTFOLIO_ITEMS.map(p => (
                <div key={p.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-md transition-shadow">
                  <div className="h-32 bg-gradient-to-br from-slate-100 to-slate-200 flex items-center justify-center text-5xl">{p.img}</div>
                  <div className="p-4">
                    <h3 className="font-extrabold text-slate-800 mb-1">{p.name}</h3>
                    <p className="text-xs text-slate-500 mb-2 leading-relaxed">{p.desc}</p>
                    <div className="flex flex-wrap gap-1 mb-3">
                      {p.tech.map(t => <span key={t} className="text-xs bg-blue-50 text-blue-700 px-2 py-0.5 rounded-lg font-medium">{t}</span>)}
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" className="rounded-xl gap-1.5 flex-1 h-7 text-xs"><ExternalLink className="w-3 h-3" />GitHub</Button>
                      <Button size="sm" variant="ghost" className="rounded-xl h-7 text-red-500"><Trash2 className="w-3.5 h-3.5" /></Button>
                    </div>
                  </div>
                </div>
              ))}
              <div className="border-2 border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center p-8 hover:border-violet-300 cursor-pointer transition-colors" onClick={() => toast({ title:"➕ Thêm dự án mới" })}>
                <Plus className="w-8 h-8 text-slate-400 mb-2" />
                <p className="text-sm text-slate-500">Thêm dự án</p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: Cover Letters */}
        {tab === 2 && (
          <div className="space-y-3">
            {[
              { name:"Thư xin việc FPT Software", for:"Frontend Developer", date:"12/06/2026" },
              { name:"Thư xin việc KMS Technology", for:"React Developer", date:"01/06/2026" },
            ].map(cl => (
              <div key={cl.name} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4">
                <div className="w-12 h-16 bg-blue-50 rounded-xl flex items-center justify-center shrink-0">✉️</div>
                <div className="flex-1">
                  <p className="font-extrabold text-slate-800">{cl.name}</p>
                  <p className="text-sm text-slate-500">{cl.for}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{cl.date}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" className="rounded-xl h-8"><Edit2 className="w-4 h-4" /></Button>
                  <Button size="sm" variant="outline" className="rounded-xl h-8"><Download className="w-4 h-4" /></Button>
                </div>
              </div>
            ))}
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center">
              <Button variant="outline" className="rounded-xl gap-1.5" onClick={() => toast({ title:"✉️ Tạo Cover Letter mới" })}><Plus className="w-4 h-4" />Tạo Cover Letter</Button>
            </div>
          </div>
        )}

        {/* Tab 3: AI Builder */}
        {tab === 3 && (
          <div className="bg-gradient-to-br from-violet-600 via-blue-600 to-teal-500 rounded-2xl p-8 text-white text-center">
            <Bot className="w-16 h-16 mx-auto mb-4 opacity-80" />
            <h2 className="text-2xl font-extrabold mb-2">CV Builder AI</h2>
            <p className="text-white/80 mb-6 max-w-md mx-auto">Tự động tạo CV chuyên nghiệp từ hồ sơ của bạn. AI phân tích JD và tối ưu từ khóa để qua vòng ATS.</p>
            <div className="grid grid-cols-3 gap-3 max-w-lg mx-auto mb-6">
              {["📝 Nhập thông tin","🤖 AI tối ưu","📄 Xuất PDF"].map((s, i) => (
                <div key={s} className="bg-white/15 rounded-xl p-3">
                  <div className="text-xl mb-1">{s.slice(0,2)}</div>
                  <p className="text-xs font-semibold">{s.slice(3)}</p>
                </div>
              ))}
            </div>
            <Button className="bg-white text-violet-700 hover:bg-white/90 rounded-xl gap-2 font-bold" onClick={() => toast({ title:"🚀 CV Builder AI đang được tải..." })}>
              <Sparkles className="w-4 h-4" />Tạo CV với AI ngay
            </Button>
          </div>
        )}
      </div>
    </CandidateLayout>
  );
}
