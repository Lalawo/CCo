import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { User, Lock, Bell, Shield, ChevronRight, Check, Eye, EyeOff, Globe, Smartphone, Mail } from "lucide-react";

const TABS = [
  { label:"Tài khoản",   icon:User },
  { label:"Bảo mật",     icon:Lock },
  { label:"Thông báo",   icon:Bell },
  { label:"Quyền riêng tư", icon:Shield },
];

type Toggle = { key:string; label:string; desc:string; value:boolean };

export default function CandidateSettings() {
  const [tab, setTab] = useState(0);
  const [showPw, setShowPw] = useState(false);
  const { toast } = useToast();
  const { data: siteFeatures } = useSiteFeatures();
  const tourVisible = siteFeatures?.companyTourVisible === true;
  const visibleToggle = (t: Toggle) => (t.key !== "tour" || tourVisible) && (t.key !== "fair" || siteFeatures?.careerFairVisible === true) && (t.key !== "ai_tips" || siteFeatures?.developmentVisible === true);

  const [emailToggles, setEmailToggles] = useState<Toggle[]>([
    { key:"job_match",  label:"Việc làm phù hợp mới",         desc:"Nhận email khi có việc làm match > 85%",            value:true  },
    { key:"app_update", label:"Cập nhật đơn ứng tuyển",       desc:"Khi trạng thái đơn thay đổi",                      value:true  },
    { key:"interview",  label:"Lịch phỏng vấn",               desc:"Nhắc nhở 1 ngày và 1 giờ trước",                   value:true  },
    { key:"offer",      label:"Offer & kết quả tuyển dụng",   desc:"Khi nhận được offer hoặc phản hồi từ NTD",         value:true  },
    { key:"tour",       label:"Company Tour",                  desc:"Sự kiện mới và nhắc nhở đã đăng ký",               value:true  },
    { key:"fair",       label:"Career Fair",                   desc:"Sự kiện mới và updates",                           value:false },
    { key:"ai_tips",    label:"Gợi ý từ AI Coach",            desc:"Weekly digest về career tips",                     value:false },
    { key:"system",     label:"Thông báo hệ thống",           desc:"Cập nhật tính năng mới, bảo trì",                 value:true  },
  ]);

  const [privToggles, setPrivToggles] = useState<Toggle[]>([
    { key:"visible",     label:"Hồ sơ công khai",              desc:"NTD có thể tìm thấy hồ sơ của bạn",               value:true  },
    { key:"show_name",   label:"Hiển thị tên đầy đủ",          desc:"Tắt để ẩn danh, chỉ hiện vị trí và kỹ năng",     value:true  },
    { key:"show_school", label:"Hiển thị trường học",          desc:"NTD thấy bạn học trường nào",                     value:true  },
    { key:"indexed",     label:"Cho phép Google index hồ sơ",  desc:"Tăng khả năng NTD tìm thấy qua Google",          value:false },
    { key:"analytics",   label:"Chia sẻ dữ liệu phân tích",   desc:"Giúp cải thiện AI matching (ẩn danh)",            value:true  },
  ]);

  const toggleEmail = (key:string) => setEmailToggles(p => p.map(t => t.key===key ? {...t,value:!t.value} : t));
  const togglePriv  = (key:string) => setPrivToggles(p => p.map(t => t.key===key ? {...t,value:!t.value} : t));

  return (
    <CandidateLayout>
      <div className="max-w-3xl mx-auto space-y-5">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-800">Cài đặt</h1>
          <p className="text-slate-500 text-sm mt-0.5">Quản lý tài khoản, bảo mật và tùy chọn thông báo</p>
        </div>

        <div className="flex gap-2 bg-white border border-slate-100 rounded-2xl p-1 shadow-sm overflow-x-auto">
          {TABS.map((t, i) => {
            const Icon = t.icon;
            return (
              <button key={t.label} onClick={() => setTab(i)}
                className={`flex items-center gap-1.5 flex-1 px-3 py-2 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${tab===i?"bg-violet-600 text-white shadow-sm":"text-slate-500 hover:text-slate-800"}`}>
                <Icon className="w-4 h-4 shrink-0" />{t.label}
              </button>
            );
          })}
        </div>

        {/* Account */}
        {tab === 0 && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-extrabold text-slate-800 mb-4">Thông tin tài khoản</h3>
              <div className="space-y-4">
                {[["Họ và tên","Nguyễn Minh Tuấn"],["Email","tuannm@hust.edu.vn"],["Số điện thoại","0912 345 678"]].map(([l,v]) => (
                  <div key={l as string}>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">{l}</label>
                    <Input defaultValue={v as string} className="rounded-xl" />
                  </div>
                ))}
                <Button onClick={() => toast({ title:"✅ Đã lưu thông tin tài khoản" })} className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5 w-full"><Check className="w-4 h-4" />Lưu thay đổi</Button>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-extrabold text-slate-800 mb-4">Liên kết tài khoản</h3>
              <div className="space-y-3">
                {[
                  { icon:"🔗", label:"Google", email:"tuannm@gmail.com", linked:true, color:"text-red-600" },
                  { icon:"🐙", label:"GitHub",  email:"github.com/nmt-dev", linked:false, color:"text-slate-800" },
                  { icon:"💼", label:"LinkedIn",email:"Chưa kết nối", linked:false, color:"text-blue-600" },
                ].map(acc => (
                  <div key={acc.label} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                    <span className="text-xl">{acc.icon}</span>
                    <div className="flex-1">
                      <p className="text-sm font-bold text-slate-800">{acc.label}</p>
                      <p className="text-xs text-slate-400">{acc.email}</p>
                    </div>
                    <Button size="sm" variant={acc.linked?"outline":"default"} className={`rounded-xl h-8 text-xs ${acc.linked?"text-red-500 border-red-200 hover:bg-red-50":"bg-violet-600 hover:bg-violet-500 text-white"}`}
                      onClick={() => toast({ title: acc.linked ? `Đã hủy liên kết ${acc.label}` : `Đang kết nối ${acc.label}...` })}>
                      {acc.linked ? "Hủy liên kết" : "Kết nối"}
                    </Button>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-2xl p-5">
              <h3 className="font-bold text-red-800 mb-1">Xóa tài khoản</h3>
              <p className="text-sm text-red-600 mb-3">Hành động này không thể khôi phục. Tất cả dữ liệu, CV, đơn ứng tuyển sẽ bị xóa vĩnh viễn.</p>
              <Button variant="outline" className="rounded-xl border-red-300 text-red-600 hover:bg-red-100" onClick={() => toast({ title:"Vui lòng liên hệ support@careerconnect.vn để xóa tài khoản" })}>Yêu cầu xóa tài khoản</Button>
            </div>
          </div>
        )}

        {/* Security */}
        {tab === 1 && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-extrabold text-slate-800 mb-4">Đổi mật khẩu</h3>
              <div className="space-y-4">
                {[["Mật khẩu hiện tại","current"],["Mật khẩu mới","new"],["Xác nhận mật khẩu mới","confirm"]].map(([l,k]) => (
                  <div key={k as string}>
                    <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">{l}</label>
                    <div className="relative">
                      <Input type={showPw?"text":"password"} placeholder="••••••••" className="rounded-xl pr-10" />
                      <button className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" onClick={() => setShowPw(p=>!p)}>
                        {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                ))}
                <Button onClick={() => toast({ title:"✅ Mật khẩu đã được cập nhật!" })} className="bg-violet-600 hover:bg-violet-500 rounded-xl w-full">Cập nhật mật khẩu</Button>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-extrabold text-slate-800 mb-4">Xác thực 2 bước (2FA)</h3>
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                <Smartphone className="w-5 h-5 text-violet-600 shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-bold text-slate-800">Xác thực qua điện thoại</p>
                  <p className="text-xs text-slate-400">Dùng SMS OTP hoặc Authenticator App</p>
                </div>
                <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl text-xs" onClick={() => toast({ title:"📱 Đang thiết lập 2FA..." })}>Bật 2FA</Button>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <h3 className="font-extrabold text-slate-800 mb-3">Phiên đăng nhập</h3>
              <div className="space-y-2">
                {[
                  { device:"Chrome · Windows 11", ip:"113.185.xx.xx", loc:"Hà Nội", time:"Hiện tại", current:true },
                  { device:"Safari · iPhone 14",  ip:"42.114.xx.xx",  loc:"Hà Nội", time:"3 giờ trước", current:false },
                ].map(s => (
                  <div key={s.device} className={`flex items-center gap-3 p-3 rounded-xl ${s.current?"bg-violet-50 border border-violet-200":"bg-slate-50"}`}>
                    <Globe className="w-4 h-4 text-slate-500 shrink-0" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold text-slate-800">{s.device}</p>
                      <p className="text-xs text-slate-400">{s.ip} · {s.loc} · {s.time}</p>
                    </div>
                    {s.current ? <span className="text-xs bg-violet-100 text-violet-700 px-2 py-0.5 rounded-full font-semibold">Thiết bị này</span>
                      : <Button size="sm" variant="outline" className="rounded-xl h-7 text-xs text-red-500 border-red-200" onClick={() => toast({ title:"Đã đăng xuất khỏi thiết bị" })}>Đăng xuất</Button>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Notifications */}
        {tab === 2 && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-100">
            <div className="p-5">
              <h3 className="font-extrabold text-slate-800 mb-1">Thông báo Email</h3>
              <p className="text-sm text-slate-400">Chọn loại email bạn muốn nhận từ CareerConnect</p>
            </div>
            {emailToggles.filter(visibleToggle).map(t => (
              <div key={t.key} className="flex items-center gap-4 px-5 py-4">
                <div className="flex-1">
                  <p className="text-sm font-semibold text-slate-800">{t.label}</p>
                  <p className="text-xs text-slate-400">{t.desc}</p>
                </div>
                <button onClick={() => toggleEmail(t.key)}
                  className={`relative w-10 h-6 rounded-full transition-all ${t.value?"bg-violet-600":"bg-slate-200"}`}>
                  <div className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all ${t.value?"left-4.5 translate-x-0":"left-0.5"}`} style={{left: t.value?"calc(100% - 22px)":"2px"}} />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Privacy */}
        {tab === 3 && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm divide-y divide-slate-100">
              <div className="p-5">
                <h3 className="font-extrabold text-slate-800 mb-1">Quyền riêng tư hồ sơ</h3>
                <p className="text-sm text-slate-400">Kiểm soát ai có thể thấy thông tin của bạn</p>
              </div>
              {privToggles.map(t => (
                <div key={t.key} className="flex items-center gap-4 px-5 py-4">
                  <div className="flex-1">
                    <p className="text-sm font-semibold text-slate-800">{t.label}</p>
                    <p className="text-xs text-slate-400">{t.desc}</p>
                  </div>
                  <button onClick={() => togglePriv(t.key)}
                    className={`relative w-10 h-6 rounded-full transition-all ${t.value?"bg-violet-600":"bg-slate-200"}`}>
                    <div className="absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-all" style={{left: t.value?"calc(100% - 22px)":"2px"}} />
                  </button>
                </div>
              ))}
            </div>
            <Button onClick={() => toast({ title:"✅ Đã lưu cài đặt quyền riêng tư" })} className="bg-violet-600 hover:bg-violet-500 rounded-xl w-full">Lưu cài đặt</Button>
          </div>
        )}
      </div>
    </CandidateLayout>
  );
}
