import { useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { Button } from "@/components/ui/button";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { Badge } from "@/components/ui/badge";
import { Bell, Check, Trash2, Briefcase, FileText, Calendar, Camera, CalendarDays, BookOpen, Settings, GraduationCap } from "lucide-react";

type NType = "job"|"internship"|"tour"|"fair"|"learning"|"school"|"system";
type Notif = { id:string; type:NType; title:string; body:string; time:string; read:boolean };

const ALL: Notif[] = [
  { id:"n1", type:"internship", title:"Hoàn thành báo cáo tuần 3",              body:"Hạn nộp: 20/06/2026 23:59. Bạn chưa nộp báo cáo tuần 3 tại FPT Software.",        time:"1 giờ trước",  read:false },
  { id:"n2", type:"tour",       title:"Company Tour Bosch — Còn 2 ngày",        body:"Sự kiện ngày 21/06. Đến trước 8:15, mang thẻ sinh viên và đăng ký check-in QR.",   time:"3 giờ trước",  read:false },
  { id:"n3", type:"job",        title:"FPT Software duyệt đơn thực tập",        body:"Đơn Recruitment Internship Frontend của bạn được chuyển sang vòng phỏng vấn.",      time:"5 giờ trước",  read:false },
  { id:"n4", type:"fair",       title:"Career Fair HUST 2026 — Đăng ký trước 22/06", body:"45 doanh nghiệp tham dự. Đặt lịch hẹn trước để đảm bảo gặp NTD.",            time:"1 ngày trước", read:false },
  { id:"n5", type:"job",        title:"8 việc làm sinh viên mới phù hợp",       body:"Grab, Shopee, FPT đang tuyển Part-time & Intern. AI Match > 85%.",                  time:"1 ngày trước", read:false },
  { id:"n6", type:"learning",   title:"Hoàn thành khóa React Advanced",         body:"Chúc mừng! Bạn nhận được chứng chỉ 'React & TypeScript Advanced' từ CareerConnect.", time:"2 ngày trước", read:true  },
  { id:"n7", type:"school",     title:"Thông báo từ HUST: Nộp đề tài TN",      body:"Hạn nộp đề tài tốt nghiệp: 30/06/2026. Liên hệ GVHD trước 25/06.",               time:"3 ngày trước", read:true  },
  { id:"n8", type:"system",     title:"Cập nhật hồ sơ — Còn thiếu 4 mục",      body:"Thêm GitHub, TOEIC score, ảnh đại diện để tăng 20% lượt xem hồ sơ.",             time:"5 ngày trước", read:true  },
];

const TYPE_CFG: Record<NType,{label:string;icon:React.ElementType;color:string;dot:string}> = {
  job:       { label:"Việc làm",     icon:Briefcase,    color:"text-blue-600",    dot:"bg-blue-500"    },
  internship:{ label:"Thực tập",     icon:GraduationCap,color:"text-amber-600",   dot:"bg-amber-500"   },
  tour:      { label:"Company Tour", icon:Camera,       color:"text-indigo-600",  dot:"bg-indigo-500"  },
  fair:      { label:"Career Fair",  icon:CalendarDays, color:"text-rose-600",    dot:"bg-rose-500"    },
  learning:  { label:"Học tập",      icon:BookOpen,     color:"text-teal-600",    dot:"bg-teal-500"    },
  school:    { label:"Trường học",   icon:Settings,     color:"text-green-600",   dot:"bg-green-500"   },
  system:    { label:"Hệ thống",     icon:Settings,     color:"text-slate-600",   dot:"bg-slate-400"   },
};

const FILTER_GROUPS = [{ key:"all", label:"Tất cả" }, ...Object.entries(TYPE_CFG).map(([k,v]) => ({ key:k, label:v.label }))];

export default function StudentNotifications() {
  const [notifs, setNotifs] = useState(ALL);
  const [filter, setFilter] = useState("all");
  const { data: siteFeatures } = useSiteFeatures();
  const tourVisible = siteFeatures?.companyTourVisible === true;
  const careerFairVisible = siteFeatures?.careerFairVisible === true;
  const developmentVisible = siteFeatures?.developmentVisible === true;

  const visibleNotifs = notifs.filter(n => (n.type !== "tour" || tourVisible) && (n.type !== "fair" || careerFairVisible) && (n.type !== "learning" || developmentVisible));
  const filtered = filter === "all" ? visibleNotifs : visibleNotifs.filter(n => n.type === filter);
  const unread = visibleNotifs.filter(n => !n.read).length;

  function markAll() { setNotifs(p => p.map(n => ({...n, read:true}))); }
  function markOne(id: string) { setNotifs(p => p.map(n => n.id===id ? {...n, read:true} : n)); }
  function remove(id: string) { setNotifs(p => p.filter(n => n.id!==id)); }

  return (
    <StudentLayout>
      <div className="max-w-3xl mx-auto space-y-5">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-slate-800">Thông báo</h1>
            {unread > 0 && <Badge className="bg-red-500 text-white border-0 font-bold">{unread} mới</Badge>}
          </div>
          {unread > 0 && <Button size="sm" variant="outline" onClick={markAll} className="rounded-xl gap-1.5 text-sm"><Check className="w-4 h-4" />Đánh dấu đã đọc tất cả</Button>}
        </div>

        {/* Filter */}
        <div className="flex gap-1.5 flex-wrap bg-white rounded-2xl border border-slate-100 p-1.5">
           {FILTER_GROUPS.filter(fg => (fg.key !== "tour" || tourVisible) && (fg.key !== "fair" || careerFairVisible) && (fg.key !== "learning" || developmentVisible)).map(fg => (
            <button key={fg.key} onClick={() => setFilter(fg.key)}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${filter===fg.key ? "bg-emerald-600 text-white" : "text-slate-500 hover:text-slate-800 hover:bg-slate-50"}`}>{fg.label}</button>
          ))}
        </div>

        {/* List */}
        <div className="space-y-2">
          {filtered.length === 0
            ? <div className="bg-white rounded-2xl border p-16 text-center"><Bell className="w-10 h-10 text-slate-200 mx-auto mb-3" /><p className="text-slate-500">Không có thông báo</p></div>
            : filtered.map(n => {
              const cfg = TYPE_CFG[n.type];
              const Icon = cfg.icon;
              return (
                <div key={n.id} onClick={() => markOne(n.id)}
                  className={`bg-white border rounded-2xl p-4 cursor-pointer transition-all hover:shadow-sm ${!n.read ? "border-emerald-200 bg-emerald-50/30" : "border-slate-100"}`}>
                  <div className="flex items-start gap-3">
                    <div className={`w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 ${cfg.color}`}><Icon className="w-4.5 h-4.5 w-5 h-5" /></div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <p className={`text-sm font-bold ${!n.read ? "text-slate-900" : "text-slate-700"}`}>{n.title}</p>
                        <div className="flex items-center gap-2 shrink-0">
                          {!n.read && <div className={`w-2 h-2 rounded-full ${cfg.dot} shrink-0`} />}
                          <span className="text-xs text-slate-400">{n.time}</span>
                          <button onClick={e => { e.stopPropagation(); remove(n.id); }} className="p-1 rounded-lg hover:bg-red-50 hover:text-red-500 transition-colors text-slate-300"><Trash2 className="w-3.5 h-3.5" /></button>
                        </div>
                      </div>
                      <p className="text-xs text-slate-500 mt-1 leading-relaxed">{n.body}</p>
                    </div>
                  </div>
                </div>
              );
            })
          }
        </div>
      </div>
    </StudentLayout>
  );
}
