import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { Calendar, MapPin, Users, Clock, Check, X, Award, Camera, Star, QrCode, ChevronRight } from "lucide-react";

const TABS = ["Sự kiện sắp diễn ra","Đã đăng ký","Đã tham gia","Chứng nhận"];

const UPCOMING = [
  { id:"ct1", company:"Bosch Vietnam",   logo:"BSH",color:"from-slate-600 to-slate-800", date:"21/06/2026",time:"08:30–12:00",loc:"KCN Thăng Long, Hà Nội",   spots:45,total:80, tags:["Engineering","Manufacturing"],registered:false, desc:"Khám phá nhà máy sản xuất linh kiện ô tô hiện đại nhất Đông Nam Á. Gặp gỡ kỹ sư và HR." },
  { id:"ct2", company:"Samsung Vietnam", logo:"SAM",color:"from-blue-700 to-blue-900",   date:"25/06/2026",time:"09:00–15:00",loc:"KCN Yên Bình, Thái Nguyên",  spots:12,total:50, tags:["Technology","Electronics"],registered:false, desc:"Tham quan dây chuyền sản xuất điện thoại Galaxy. Nói chuyện với kỹ sư senior." },
  { id:"ct3", company:"Vingroup IT",     logo:"VIN",color:"from-blue-600 to-blue-800",   date:"28/06/2026",time:"14:00–17:00",loc:"Vinhomes Smart City, HN",     spots:30,total:60, tags:["Technology","Startup"],registered:true,  desc:"Khám phá hệ sinh thái công nghệ Vingroup: VinAI, VinBigData, VinBrain." },
  { id:"ct4", company:"FPT Software",   logo:"FPT",color:"from-orange-500 to-orange-700",date:"05/07/2026",time:"08:00–12:00",loc:"Tòa FPT, Duy Tân, Hà Nội",   spots:60,total:100,tags:["Software","IT Services"],registered:false, desc:"Gặp gỡ team Product & Engineering. Demo các sản phẩm công nghệ FPT đang phát triển." },
];

const REGISTERED = UPCOMING.filter(e => e.registered);

const ATTENDED = [
  { id:"at1", company:"VinFast",    logo:"VIN",color:"from-blue-600 to-blue-800",   date:"15/05/2026", rating:5, review:"Rất ấn tượng với dây chuyền sản xuất ô tô điện. Được gặp trực tiếp kỹ sư Bosch và VinFast.", cert:true },
  { id:"at2", company:"Unilever VN",logo:"UNI",color:"from-sky-500 to-sky-700",     date:"20/04/2026", rating:4, review:"Học được nhiều về marketing FMCG. Được tham gia workshop nhỏ với marketing team.", cert:true },
  { id:"at3", company:"VNPT",       logo:"VNP",color:"from-blue-500 to-blue-600",   date:"10/03/2026", rating:4, review:"Tham quan trung tâm dữ liệu quốc gia. Nội dung kỹ thuật rất bổ ích.", cert:false },
];

const CERTS = ATTENDED.filter(a => a.cert);

export default function CandidateCompanyTour() {
  const [tab, setTab] = useState(0);
  const [events, setEvents] = useState(UPCOMING);
  const { toast } = useToast();
  const { data: siteFeatures, isLoading: isLoadingFeatures } = useSiteFeatures();

  if (isLoadingFeatures || siteFeatures?.companyTourVisible !== true) return null;

  const register = (id: string) => {
    setEvents(p => p.map(e => e.id===id ? {...e, registered:true, spots: e.spots - 1} : e));
    toast({ title:"✅ Đăng ký thành công!", description:"Kiểm tra email để nhận xác nhận và thông tin chi tiết." });
  };
  const cancel = (id: string) => {
    setEvents(p => p.map(e => e.id===id ? {...e, registered:false, spots: e.spots + 1} : e));
    toast({ title:"Đã hủy đăng ký" });
  };

  return (
    <CandidateLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800 flex items-center gap-2"><Camera className="w-6 h-6 text-violet-600" />Company Tour</h1>
          <p className="text-slate-500 text-sm mt-0.5">Tham quan doanh nghiệp, gặp gỡ kỹ sư và nhận chứng nhận</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-4 gap-3">
          {[["Sắp diễn ra","4","🗓️","bg-blue-50 border-blue-100 text-blue-700"],["Đã đăng ký","1","✅","bg-violet-50 border-violet-100 text-violet-700"],["Đã tham gia","3","🏭","bg-teal-50 border-teal-100 text-teal-700"],["Chứng nhận","2","🏆","bg-amber-50 border-amber-100 text-amber-700"]].map(([l,v,icon,cls]) => (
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
              className={`flex-1 px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${tab===i?"bg-violet-600 text-white shadow-sm":"text-slate-500 hover:text-slate-800"}`}>{t}</button>
          ))}
        </div>

        {/* Upcoming */}
        {tab === 0 && (
          <div className="space-y-4">
            {events.map(e => {
              const spotsPercent = ((e.total-e.spots)/e.total)*100;
              const almostFull = e.spots < 20;
              return (
                <div key={e.id} className={`bg-white rounded-2xl border shadow-sm overflow-hidden hover:shadow-md transition-shadow ${e.registered?"border-violet-200 ring-2 ring-violet-100":"border-slate-100"}`}>
                  <div className="p-5">
                    <div className="flex items-start gap-4">
                      <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${e.color} flex items-center justify-center text-white text-sm font-extrabold shrink-0`}>{e.logo.slice(0,2)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2 flex-wrap mb-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-extrabold text-slate-800">Company Tour · {e.company}</h3>
                            {e.registered && <Badge className="bg-violet-100 text-violet-700 border-violet-200 text-xs">✅ Đã đăng ký</Badge>}
                            {almostFull && <Badge className="bg-red-100 text-red-700 border-red-200 text-xs">🔥 Gần đầy</Badge>}
                          </div>
                        </div>
                        <div className="flex flex-wrap gap-3 text-sm text-slate-500 mb-2">
                          <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />{e.date} · {e.time}</span>
                          <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{e.loc}</span>
                        </div>
                        <p className="text-sm text-slate-600 leading-relaxed mb-3">{e.desc}</p>
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {e.tags.map(t => <span key={t} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{t}</span>)}
                        </div>
                        {/* Slots */}
                        <div className="flex items-center gap-3">
                          <div className="flex-1">
                            <div className="flex justify-between text-xs text-slate-400 mb-1">
                              <span className="flex items-center gap-1"><Users className="w-3 h-3" />Chỗ trống: <strong className={almostFull?"text-red-600":"text-slate-700"}>{e.spots}</strong>/{e.total}</span>
                            </div>
                            <div className="h-1.5 bg-slate-100 rounded-full"><div className={`h-full rounded-full ${spotsPercent>80?"bg-red-400":spotsPercent>50?"bg-amber-400":"bg-emerald-400"}`} style={{width:`${spotsPercent}%`}} /></div>
                          </div>
                          {e.registered
                            ? <Button size="sm" variant="outline" onClick={() => cancel(e.id)} className="rounded-xl h-8 text-xs gap-1 text-red-600 border-red-200 hover:bg-red-50 shrink-0"><X className="w-3 h-3" />Hủy</Button>
                            : <Button size="sm" onClick={() => register(e.id)} className="bg-violet-600 hover:bg-violet-500 rounded-xl h-8 text-xs gap-1 shrink-0"><Check className="w-3 h-3" />Đăng ký</Button>
                          }
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Registered */}
        {tab === 1 && (
          <div>
            {events.filter(e => e.registered).length === 0
              ? <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400"><Camera className="w-10 h-10 mx-auto mb-3 opacity-30" /><p>Chưa đăng ký tour nào</p></div>
              : events.filter(e => e.registered).map(e => (
                <div key={e.id} className="bg-white rounded-2xl border border-violet-200 ring-2 ring-violet-100 shadow-sm p-5">
                  <div className="flex items-center gap-4">
                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${e.color} flex items-center justify-center text-white text-sm font-extrabold`}>{e.logo.slice(0,2)}</div>
                    <div className="flex-1">
                      <h3 className="font-extrabold text-slate-800">Company Tour · {e.company}</h3>
                      <p className="text-sm text-slate-500">{e.date} · {e.time} · {e.loc}</p>
                    </div>
                    <Button size="sm" variant="outline" className="rounded-xl gap-1.5 h-8" onClick={() => toast({ title:"📱 Mở QR code check-in" })}>
                      <QrCode className="w-3.5 h-3.5" />QR Check-in
                    </Button>
                  </div>
                  <div className="mt-3 bg-blue-50 rounded-xl p-3 text-sm text-blue-700">📧 Email xác nhận đã gửi · Nhớ đến đúng giờ và mang CMND/thẻ sinh viên</div>
                </div>
              ))
            }
          </div>
        )}

        {/* Attended */}
        {tab === 2 && (
          <div className="space-y-4">
            {ATTENDED.map(a => (
              <div key={a.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${a.color} flex items-center justify-center text-white text-sm font-extrabold shrink-0`}>{a.logo.slice(0,2)}</div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-extrabold text-slate-800">Company Tour · {a.company}</h3>
                      {a.cert && <Badge className="bg-amber-100 text-amber-700 border-amber-200 text-xs">🏆 Có chứng nhận</Badge>}
                    </div>
                    <p className="text-xs text-slate-400 mb-2">{a.date}</p>
                    <div className="flex gap-0.5 mb-2">{[1,2,3,4,5].map(i => <Star key={i} className={`w-4 h-4 ${i<=a.rating?"text-amber-400 fill-amber-400":"text-slate-200"}`} />)}</div>
                    <p className="text-sm text-slate-600 italic">"{a.review}"</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Certificates */}
        {tab === 3 && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {CERTS.map(c => (
              <div key={c.id} className="bg-gradient-to-br from-amber-50 to-yellow-50 border border-amber-200 rounded-2xl p-5 text-center">
                <Award className="w-12 h-12 text-amber-500 mx-auto mb-3" />
                <p className="font-extrabold text-slate-800">Chứng nhận Tham gia</p>
                <p className="text-lg font-extrabold text-amber-700 mt-1">Company Tour · {c.company}</p>
                <p className="text-sm text-slate-500 mt-1">Ngày {c.date}</p>
                <p className="text-xs text-slate-400 mt-0.5">Cấp bởi CareerConnect.vn & {c.company}</p>
                <Button size="sm" variant="outline" className="mt-4 rounded-xl gap-1.5 border-amber-300 text-amber-700 hover:bg-amber-50"
                  onClick={() => toast({ title:"📥 Đang tải chứng nhận..." })}>
                  <Award className="w-3.5 h-3.5" />Tải chứng nhận PDF
                </Button>
              </div>
            ))}
          </div>
        )}
      </div>
    </CandidateLayout>
  );
}
