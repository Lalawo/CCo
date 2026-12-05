import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Eye, Heart, MessageSquare, Star, Bell, Building2, ChevronRight,
  Mail, Phone, Check, X, ExternalLink, TrendingUp, Users,
} from "lucide-react";

const TABS = [
  { key:"viewed",    label:"Xem hồ sơ tôi",     icon:"👁",  count:47 },
  { key:"following", label:"Đang theo dõi tôi",  icon:"❤️",  count:8  },
  { key:"contacted", label:"Đã liên hệ",         icon:"💬",  count:5  },
  { key:"feedback",  label:"Phản hồi tuyển dụng",icon:"📊",  count:12 },
  { key:"favorites", label:"Danh sách yêu thích",icon:"⭐",  count:6  },
];

const VIEWED_EMP = [
  { name:"Bosch Vietnam",   logo:"BSH",color:"from-slate-600 to-slate-800", pos:"Engineer Intern",     viewer:"Nguyễn Thị Lan · HR",  viewedAt:"2 giờ trước",  hiringFor:["Mechanical Engineer","Software Intern"] },
  { name:"VinFast",         logo:"VIN",color:"from-blue-600 to-blue-800",   pos:"Product Engineer",    viewer:"Trần Văn Hùng · TA",   viewedAt:"8 giờ trước",  hiringFor:["Product Engineer","IT Specialist"] },
  { name:"Unilever VN",     logo:"UNI",color:"from-sky-500 to-sky-700",     pos:"Marketing Intern",    viewer:"Phạm Thị Mai · HR",    viewedAt:"1 ngày trước", hiringFor:["Brand Marketing","Trade Marketing"] },
  { name:"Nestlé Vietnam",  logo:"NES",color:"from-amber-600 to-amber-800", pos:"Supply Chain",        viewer:"Vũ Văn Đức · TA",      viewedAt:"2 ngày trước", hiringFor:["Supply Chain","Logistics"] },
  { name:"Samsung Vietnam", logo:"SAM",color:"from-blue-700 to-blue-900",   pos:"SW Developer",        viewer:"Hoàng Thị Hoa · HR",   viewedAt:"3 ngày trước", hiringFor:["Software Developer","QA Engineer"] },
];

const FOLLOWING_EMP = [
  { name:"FPT Software",  logo:"FPT",color:"from-orange-500 to-orange-700", industry:"IT Services",   followers:"12.4K", newJobs:3 },
  { name:"Grab Vietnam",  logo:"GRB",color:"from-green-500 to-teal-600",    industry:"Technology",    followers:"8.2K",  newJobs:7 },
  { name:"KMS Technology",logo:"KMS",color:"from-teal-500 to-teal-700",     industry:"Software",      followers:"5.6K",  newJobs:2 },
  { name:"Bosch Vietnam", logo:"BSH",color:"from-slate-600 to-slate-800",   industry:"Manufacturing", followers:"9.1K",  newJobs:1 },
];

const CONTACTED = [
  { company:"FPT Software",  logo:"FPT",color:"from-orange-500 to-orange-700", type:"Lời mời phỏng vấn", contact:"Nguyễn Thị Lan",  date:"14/06/2026", pos:"Junior Frontend Developer", read:false },
  { company:"Bosch Vietnam", logo:"BSH",color:"from-slate-600 to-slate-800",   type:"Tin nhắn",           contact:"Trần Văn Hùng",   date:"12/06/2026", pos:"Engineer Intern",           read:true  },
  { company:"KMS Technology",logo:"KMS",color:"from-teal-500 to-teal-700",     type:"Email Offer",        contact:"Phạm Thị Mai",    date:"10/06/2026", pos:"React Developer",           read:true  },
];

const FEEDBACKS = [
  { company:"KMS Technology",  logo:"KMS",color:"from-teal-500 to-teal-700",    pos:"React Developer",       type:"offer",     result:"✅ Offer Letter",       date:"10/06/2026" },
  { company:"FPT Software",    logo:"FPT",color:"from-orange-500 to-orange-700",pos:"Frontend Developer",    type:"interview", result:"💬 Mời phỏng vấn R2",  date:"14/06/2026" },
  { company:"TMA Solutions",   logo:"TMA",color:"from-blue-500 to-blue-700",    pos:"Software Eng Intern",   type:"screening", result:"🔍 CV đang xét",       date:"08/06/2026" },
  { company:"VNG Corporation", logo:"VNG",color:"from-violet-500 to-violet-700",pos:"Product Engineer",      type:"rejected",  result:"❌ CV không phù hợp",  date:"05/06/2026" },
  { company:"Techcombank",     logo:"TCB",color:"from-red-500 to-red-700",      pos:"IT Business Analyst",   type:"applied",   result:"📝 Đã nhận đơn",       date:"20/05/2026" },
];

const FAVORITES = [
  { name:"Shopee",       logo:"SHP",color:"from-orange-500 to-red-500",  industry:"E-commerce",   size:"10,000+",  newJobs:12 },
  { name:"Grab Vietnam", logo:"GRB",color:"from-green-500 to-teal-600",  industry:"Technology",   size:"5,000+",   newJobs:7  },
  { name:"VNG",          logo:"VNG",color:"from-violet-500 to-violet-700",industry:"Technology",  size:"3,000+",   newJobs:4  },
];

export default function CandidateEmployers() {
  const [tab, setTab] = useState("viewed");
  const { toast } = useToast();

  return (
    <CandidateLayout>
      <div className="max-w-5xl mx-auto space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">Nhà tuyển dụng của tôi</h1>
          <p className="text-slate-500 text-sm mt-0.5">Theo dõi nhà tuyển dụng quan tâm đến bạn và phản hồi tuyển dụng</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            ["Lượt xem hồ sơ","47","tuần này","👁","bg-blue-50 border-blue-100 text-blue-700"],
            ["NTD theo dõi bạn","8","công ty","❤️","bg-pink-50 border-pink-100 text-pink-700"],
            ["Liên hệ trực tiếp","5","tin nhắn","💬","bg-violet-50 border-violet-100 text-violet-700"],
            ["Phản hồi CV","12","đợt xét","📊","bg-amber-50 border-amber-100 text-amber-700"],
          ].map(([l,v,sub,icon,cls]) => (
            <div key={l as string} className={`rounded-2xl border p-4 ${(cls as string).split(" ").slice(0,3).join(" ")}`}>
              <div className="text-2xl mb-1">{icon}</div>
              <div className={`text-2xl font-extrabold ${(cls as string).split(" ")[3]}`}>{v}</div>
              <div className="text-sm font-medium text-slate-700">{l}</div>
              <div className="text-xs text-slate-500">{sub}</div>
            </div>
          ))}
        </div>

        {/* Tabs */}
        <div className="flex gap-1 overflow-x-auto bg-white border border-slate-100 rounded-2xl p-1 shadow-sm">
          {TABS.map(t => (
            <button key={t.key} onClick={() => setTab(t.key)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm font-semibold transition-all whitespace-nowrap ${tab===t.key?"bg-violet-600 text-white shadow-sm":"text-slate-500 hover:text-slate-800"}`}>
              <span>{t.icon}</span>
              <span className="hidden sm:inline">{t.label}</span>
              <span className={`text-xs px-1.5 py-0.5 rounded-full ${tab===t.key?"bg-white/20 text-white":"bg-slate-100 text-slate-500"}`}>{t.count}</span>
            </button>
          ))}
        </div>

        {/* Who viewed */}
        {tab === "viewed" && (
          <div className="space-y-3">
            {VIEWED_EMP.map(e => (
              <div key={e.name} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-4">
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${e.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0`}>{e.logo.slice(0,2)}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 flex-wrap">
                      <div>
                        <p className="font-extrabold text-slate-800">{e.name}</p>
                        <p className="text-sm text-slate-500">Vị trí tìm kiếm: {e.pos}</p>
                        <p className="text-xs text-slate-400 mt-0.5">👤 {e.viewer} · {e.viewedAt}</p>
                      </div>
                      <p className="text-xs text-slate-400">{e.viewedAt}</p>
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <span className="text-xs text-slate-500 font-medium">Đang tuyển:</span>
                      {e.hiringFor.map(p => <span key={p} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{p}</span>)}
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button size="sm" variant="outline" className="rounded-xl gap-1.5 h-8 text-xs" onClick={() => toast({ title:`Đang xem trang tuyển dụng ${e.name}` })}><ExternalLink className="w-3 h-3" />Xem JD</Button>
                      <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5 h-8 text-xs"><MessageSquare className="w-3 h-3" />Liên hệ</Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Following */}
        {tab === "following" && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {FOLLOWING_EMP.map(e => (
              <div key={e.name} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-shadow">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${e.color} flex items-center justify-center text-white text-sm font-extrabold shrink-0`}>{e.logo.slice(0,2)}</div>
                  <div className="flex-1">
                    <p className="font-extrabold text-slate-800">{e.name}</p>
                    <p className="text-sm text-slate-500">{e.industry} · {e.followers} followers</p>
                    {e.newJobs > 0 && <p className="text-xs text-blue-600 font-semibold mt-1">🆕 {e.newJobs} việc làm mới</p>}
                    <Button size="sm" variant="outline" className="rounded-xl mt-3 h-7 text-xs gap-1 text-red-500 border-red-200 hover:bg-red-50"
                      onClick={() => toast({ title:`Đã bỏ theo dõi ${e.name}` })}>
                      <X className="w-3 h-3" />Bỏ theo dõi
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Contacted */}
        {tab === "contacted" && (
          <div className="space-y-3">
            {CONTACTED.map(c => (
              <div key={c.company} className={`bg-white rounded-2xl border shadow-sm p-5 hover:shadow-md transition-shadow ${!c.read?"border-blue-200 bg-blue-50/20":""}`}>
                <div className="flex items-start gap-4">
                  <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${c.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0`}>{c.logo.slice(0,2)}</div>
                  <div className="flex-1">
                    <div className="flex justify-between gap-2 flex-wrap">
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="font-extrabold text-slate-800">{c.company}</p>
                          {!c.read && <span className="w-2 h-2 bg-blue-500 rounded-full inline-block" />}
                        </div>
                        <p className="text-sm text-slate-500">{c.type} · {c.pos}</p>
                        <p className="text-xs text-slate-400 mt-0.5">Từ: {c.contact} · {c.date}</p>
                      </div>
                      <Badge className={c.type==="Email Offer"?"bg-emerald-100 text-emerald-700 border-emerald-200":c.type==="Lời mời phỏng vấn"?"bg-blue-100 text-blue-700 border-blue-200":"bg-slate-100 text-slate-600 border-slate-200"}>{c.type}</Badge>
                    </div>
                    <div className="flex gap-2 mt-3">
                      <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5 h-8 text-xs"><MessageSquare className="w-3 h-3" />Trả lời</Button>
                      {c.type === "Lời mời phỏng vấn" && <Button size="sm" variant="outline" className="rounded-xl h-8 text-xs gap-1.5 text-emerald-600 border-emerald-200" onClick={() => toast({ title:"✅ Đã xác nhận tham gia phỏng vấn!" })}><Check className="w-3 h-3" />Xác nhận</Button>}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Feedback */}
        {tab === "feedback" && (
          <div className="space-y-3">
            {FEEDBACKS.map(f => (
              <div key={f.company+f.pos} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center gap-4 hover:shadow-md transition-shadow">
                <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center text-white text-xs font-extrabold shrink-0`}>{f.logo.slice(0,2)}</div>
                <div className="flex-1 min-w-0">
                  <p className="font-extrabold text-slate-800">{f.company}</p>
                  <p className="text-sm text-slate-500">{f.pos}</p>
                  <p className="text-xs text-slate-400 mt-0.5">{f.date}</p>
                </div>
                <div className="text-right shrink-0">
                  <span className={`text-sm font-bold ${f.type==="offer"?"text-emerald-600":f.type==="interview"?"text-blue-600":f.type==="rejected"?"text-red-500":"text-slate-600"}`}>{f.result}</span>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Favorites */}
        {tab === "favorites" && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {FAVORITES.map(e => (
              <div key={e.name} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-shadow">
                <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${e.color} flex items-center justify-center text-white text-sm font-extrabold mb-3`}>{e.logo.slice(0,2)}</div>
                <p className="font-extrabold text-slate-800">{e.name}</p>
                <p className="text-sm text-slate-500 mt-0.5">{e.industry} · {e.size} nhân viên</p>
                <p className="text-xs text-blue-600 font-semibold mt-1">🆕 {e.newJobs} việc làm mới</p>
                <div className="flex gap-2 mt-3">
                  <Button size="sm" variant="outline" className="rounded-xl flex-1 h-7 text-xs">Xem tuyển dụng</Button>
                  <Button size="sm" variant="ghost" className="rounded-xl h-7 text-red-500" onClick={() => toast({ title:`Đã xóa ${e.name} khỏi yêu thích` })}><Star className="w-3.5 h-3.5 fill-current" /></Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </CandidateLayout>
  );
}
