import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { Bell, Check, Trash2, Filter, Briefcase, FileText, Calendar, Star, Camera, CalendarDays, BookOpen, Settings } from "lucide-react";

type NType = "job"|"application"|"interview"|"offer"|"tour"|"fair"|"learning"|"system";
type Notif = { id:string; type:NType; title:string; body:string; time:string; read:boolean; link?:string };

const ALL: Notif[] = [
  { id:"n1",  type:"interview",    title:"FPT Software mời phỏng vấn",          body:"Vị trí Junior Frontend Developer. Phỏng vấn vào 14:00 ngày 18/06/2026 qua Google Meet.",       time:"2 giờ trước",  read:false },
  { id:"n2",  type:"offer",        title:"KMS Technology gửi Offer Letter 🎉",  body:"Offer React Developer · 15–20 triệu/tháng + benefits. Vui lòng phản hồi trước 20/06.",         time:"5 giờ trước",  read:false },
  { id:"n3",  type:"application",  title:"CareerConnect gửi hồ sơ thực tập",       body:"Hồ sơ của bạn đã được gửi đến 3 doanh nghiệp: FPT Software, TMA Solutions, KMS Technology.",   time:"1 ngày trước", read:false },
  { id:"n4",  type:"job",          title:"12 việc làm mới phù hợp với bạn",     body:"Grab Vietnam, Shopee, VNPAY đang tuyển Frontend Developer. Match > 90%.",                       time:"1 ngày trước", read:false },
  { id:"n5",  type:"tour",         title:"Company Tour Bosch Vietnam — Còn 2 ngày", body:"Sự kiện ngày 21/06/2026. Bạn đã đăng ký. Nhớ mang thẻ sinh viên và đến trước 8:15.",      time:"1 ngày trước", read:false },
  { id:"n6",  type:"application",  title:"TMA Solutions đang xét hồ sơ",        body:"Đơn ứng tuyển Software Engineer Intern đang trong vòng screening. Kết quả trong 3–5 ngày.", time:"2 ngày trước", read:true  },
  { id:"n7",  type:"fair",         title:"Career Fair HUST 2026 — Đăng ký trước 22/06", body:"Hơn 45 doanh nghiệp tham dự. Đặt lịch hẹn trước để đảm bảo được gặp NTD.",          time:"2 ngày trước", read:true  },
  { id:"n8",  type:"learning",     title:"Khóa học React mới từ Learning Hub",  body:"'Advanced React Patterns' vừa được thêm. Phù hợp với lộ trình Frontend Engineer của bạn.",     time:"3 ngày trước", read:true  },
  { id:"n9",  type:"application",  title:"VNG Corporation: Kết quả xét duyệt",  body:"Rất tiếc, CV của bạn chưa phù hợp với yêu cầu hiện tại của VNG cho vị trí Product Engineer.", time:"4 ngày trước", read:true  },
  { id:"n10", type:"system",       title:"Hoàn thiện hồ sơ — Cần thêm 4 mục",  body:"Tải ảnh đại diện, thêm GitHub, bổ sung 1 chứng chỉ để tăng 15% lượt xem hồ sơ.",            time:"5 ngày trước", read:true  },
];

const TYPE_CFG: Record<NType,{label:string;icon:React.ElementType;color:string;dot:string}> = {
  job:         { label:"Việc làm",   icon:Briefcase,    color:"text-blue-600",   dot:"bg-blue-500" },
  application: { label:"Ứng tuyển", icon:FileText,     color:"text-violet-600", dot:"bg-violet-500" },
  interview:   { label:"Phỏng vấn", icon:Calendar,     color:"text-pink-600",   dot:"bg-pink-500" },
  offer:       { label:"Offer",      icon:Star,         color:"text-emerald-600",dot:"bg-emerald-500" },
  tour:        { label:"Company Tour",icon:Camera,      color:"text-indigo-600", dot:"bg-indigo-500" },
  fair:        { label:"Career Fair",icon:CalendarDays, color:"text-amber-600",  dot:"bg-amber-500" },
  learning:    { label:"Học tập",    icon:BookOpen,     color:"text-teal-600",   dot:"bg-teal-500" },
  system:      { label:"Hệ thống",   icon:Settings,     color:"text-slate-600",  dot:"bg-slate-400" },
};

const FILTER_GROUPS = [
  { key:"all", label:"Tất cả" },
  ...Object.entries(TYPE_CFG).filter(([k]) => k !== "tour").map(([k,v]) => ({ key:k, label:v.label })),
];

export default function CandidateNotifications() {
  const [notifs, setNotifs] = useState(ALL);
  const [filter, setFilter] = useState("all");
  const { data: siteFeatures } = useSiteFeatures();
  const tourVisible = siteFeatures?.companyTourVisible === true;
  const careerFairVisible = siteFeatures?.careerFairVisible === true;
  const developmentVisible = siteFeatures?.developmentVisible === true;
  const visibleNotifs = notifs.filter(n => (n.type !== "tour" || tourVisible) && (n.type !== "fair" || careerFairVisible) && (n.type !== "learning" || developmentVisible));
  const unread = visibleNotifs.filter(n => !n.read).length;

  const filtered = filter === "all" ? visibleNotifs : visibleNotifs.filter(n => n.type === filter);
  const markAll = () => setNotifs(p => p.map(n => ({...n, read:true})));
  const markOne = (id:string) => setNotifs(p => p.map(n => n.id===id ? {...n,read:true} : n));
  const del = (id:string) => setNotifs(p => p.filter(n => n.id!==id));
  const clearAll = () => setNotifs([]);

  const EMOJIS: Record<NType, string> = {
    interview:"📅", offer:"🎉", application:"📋", job:"💼", tour:"🏭", fair:"🎪", learning:"📚", system:"⚙️"
  };

  return (
    <CandidateLayout>
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-extrabold text-slate-800 flex items-center gap-2">
              <Bell className="w-6 h-6 text-violet-600" />Thông báo
              {unread > 0 && <Badge className="bg-red-500 text-white border-0">{unread} mới</Badge>}
            </h1>
          </div>
          <div className="flex gap-2">
            {unread > 0 && <Button size="sm" variant="outline" className="rounded-xl gap-1.5 h-8" onClick={markAll}><Check className="w-3.5 h-3.5" />Đọc tất cả</Button>}
            {notifs.length > 0 && <Button size="sm" variant="outline" className="rounded-xl gap-1.5 h-8 text-red-500 border-red-200 hover:bg-red-50" onClick={clearAll}><Trash2 className="w-3.5 h-3.5" />Xóa tất cả</Button>}
          </div>
        </div>

        {/* Filter chips */}
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {FILTER_GROUPS.filter(f => (f.key !== "tour" || tourVisible) && (f.key !== "fair" || careerFairVisible) && (f.key !== "learning" || developmentVisible)).map(f => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all ${filter===f.key?"bg-violet-600 text-white shadow-sm":"bg-white border border-slate-200 text-slate-600 hover:border-violet-300"}`}>
              {f.label}
              {f.key !== "all" && <span className={`ml-1.5 text-xs ${filter===f.key?"text-white/70":"text-slate-400"}`}>{notifs.filter(n=>n.type===f.key).length}</span>}
            </button>
          ))}
        </div>

        {/* List */}
        {filtered.length === 0 ? (
          <div className="bg-white rounded-2xl border border-slate-100 p-16 text-center">
            <Bell className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-400">Không có thông báo nào</p>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map(n => {
              const cfg = TYPE_CFG[n.type];
              const Icon = cfg.icon;
              return (
                <div key={n.id}
                  className={`bg-white rounded-2xl border shadow-sm p-4 hover:shadow-md transition-all cursor-pointer group ${!n.read ? "border-blue-200 bg-blue-50/20" : "border-slate-100"}`}
                  onClick={() => markOne(n.id)}>
                  <div className="flex items-start gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-xl shrink-0 ${!n.read?"bg-violet-100":"bg-slate-100"}`}>
                      {EMOJIS[n.type]}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className={`text-sm font-bold ${!n.read?"text-slate-900":"text-slate-700"}`}>{n.title}</p>
                          {!n.read && <span className={`w-2 h-2 rounded-full shrink-0 ${cfg.dot}`} />}
                        </div>
                        <button onClick={e => { e.stopPropagation(); del(n.id); }} className="opacity-0 group-hover:opacity-100 transition-opacity">
                          <Trash2 className="w-4 h-4 text-slate-400 hover:text-red-500 transition-colors" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">{n.body}</p>
                      <div className="flex items-center gap-2 mt-1.5">
                        <span className={`text-xs font-semibold ${cfg.color} flex items-center gap-1`}>
                          <Icon className="w-3 h-3" />{cfg.label}
                        </span>
                        <span className="text-slate-300">·</span>
                        <span className="text-xs text-slate-400">{n.time}</span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </CandidateLayout>
  );
}
