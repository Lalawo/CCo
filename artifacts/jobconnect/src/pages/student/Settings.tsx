import { useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { User, Lock, Bell, Shield, Check, Eye, EyeOff } from "lucide-react";

const TABS = [{ label:"Tài khoản", icon:User },{ label:"Bảo mật", icon:Lock },{ label:"Thông báo", icon:Bell },{ label:"Quyền riêng tư", icon:Shield }];
type Toggle = { key:string; label:string; desc:string; value:boolean };

export default function StudentSettings() {
  const [tab, setTab] = useState(0);
  const [showPw, setShowPw] = useState(false);
  const { toast } = useToast();
  const { data: siteFeatures } = useSiteFeatures();
  const tourVisible = siteFeatures?.companyTourVisible === true;
  const visibleToggle = (t: Toggle) => (t.key !== "tour" || tourVisible) && (t.key !== "fair" || siteFeatures?.careerFairVisible === true) && (!["learning", "ai_coach"].includes(t.key) || siteFeatures?.developmentVisible === true);
  const [email, setEmail] = useState("van.nguyen@student.hust.edu.vn");
  const [phone, setPhone] = useState("0901 234 567");
  const [emailToggles, setEmailToggles] = useState<Toggle[]>([
    { key:"job_match",  label:"Việc làm sinh viên mới",    desc:"Khi có việc part-time/intern phù hợp > 80%", value:true  },
    { key:"internship", label:"Cập nhật thực tập",         desc:"Nhắc nhở báo cáo và deadline",               value:true  },
    { key:"tour",       label:"Company Tour",               desc:"Sự kiện mới và nhắc đăng ký",                value:true  },
    { key:"fair",       label:"Career Fair",                desc:"Sự kiện mới và updates",                     value:true  },
    { key:"learning",   label:"Khóa học & Chứng chỉ",     desc:"Khóa học mới và nhắc tiến độ",               value:false },
    { key:"school",     label:"Thông báo từ trường",        desc:"Thông tin từ nhà trường qua CareerConnect",     value:true  },
    { key:"ai_coach",   label:"Gợi ý từ AI Coach",         desc:"Weekly career tips cá nhân hóa",             value:true  },
  ]);
  const [privToggles, setPrivToggles] = useState<Toggle[]>([
    { key:"visible",     label:"Hồ sơ công khai",           desc:"NTD có thể tìm thấy hồ sơ của bạn",         value:true  },
    { key:"show_name",   label:"Hiển thị tên đầy đủ",       desc:"Tắt để ẩn danh",                            value:true  },
    { key:"show_school", label:"Hiển thị trường học",       desc:"NTD thấy bạn học trường nào",               value:true  },
    { key:"show_gpa",    label:"Hiển thị GPA",              desc:"Chỉ hiện khi GPA ≥ 3.2",                    value:false },
    { key:"analytics",   label:"Chia sẻ dữ liệu AI",       desc:"Cải thiện AI matching (ẩn danh)",           value:true  },
  ]);

  function ToggleRow({ t, list, setList }: { t:Toggle; list:Toggle[]; setList:React.Dispatch<React.SetStateAction<Toggle[]>> }) {
    return (
      <div className="flex items-center justify-between py-3 border-b border-slate-50 last:border-0">
        <div><p className="text-sm font-semibold text-slate-800">{t.label}</p><p className="text-xs text-slate-400 mt-0.5">{t.desc}</p></div>
        <button onClick={() => setList(p => p.map(x => x.key===t.key ? {...x,value:!x.value} : x))}
          className={`relative w-11 h-6 rounded-full transition-colors ${t.value ? "bg-emerald-500" : "bg-slate-200"}`}>
          <span className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${t.value ? "translate-x-5" : ""}`} />
        </button>
      </div>
    );
  }

  return (
    <StudentLayout>
      <div className="max-w-3xl mx-auto space-y-5">
        <h1 className="text-2xl font-extrabold text-slate-800">Cài đặt</h1>

        <div className="flex gap-1 bg-white rounded-2xl border border-slate-100 p-1.5">
          {TABS.map((t, i) => {
            const Icon = t.icon;
            return (
              <button key={t.label} onClick={() => setTab(i)}
                className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all flex items-center justify-center gap-1.5 ${tab===i ? "bg-emerald-600 text-white" : "text-slate-500 hover:text-slate-800"}`}>
                <Icon className="w-4 h-4" /><span className="hidden sm:inline">{t.label}</span>
              </button>
            );
          })}
        </div>

        {tab === 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
            <h2 className="font-extrabold text-slate-800">Thông tin tài khoản</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div><label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Email trường</label><Input value={email} onChange={e => setEmail(e.target.value)} className="rounded-xl" /></div>
              <div><label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Điện thoại</label><Input value={phone} onChange={e => setPhone(e.target.value)} className="rounded-xl" /></div>
            </div>
            <div><label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">Ngôn ngữ</label>
              <select className="w-full border border-input rounded-xl px-3 py-2 text-sm">
                <option>Tiếng Việt</option><option>English</option>
              </select>
            </div>
            <Button className="rounded-xl gap-1.5 bg-emerald-600 hover:bg-emerald-700" onClick={() => toast({ title:"✅ Đã lưu thay đổi" })}><Check className="w-4 h-4" />Lưu thay đổi</Button>
          </div>
        )}

        {tab === 1 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6 space-y-4">
            <h2 className="font-extrabold text-slate-800">Đổi mật khẩu</h2>
            {["Mật khẩu hiện tại","Mật khẩu mới","Xác nhận mật khẩu mới"].map((l, i) => (
              <div key={l}><label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1.5">{l}</label>
                <div className="relative"><Input type={showPw?"text":"password"} placeholder="••••••••" className="rounded-xl pr-10" />
                  <button onClick={() => setShowPw(p=>!p)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                </div>
              </div>
            ))}
            <Button className="rounded-xl gap-1.5 bg-emerald-600 hover:bg-emerald-700" onClick={() => toast({ title:"✅ Đổi mật khẩu thành công" })}><Check className="w-4 h-4" />Đổi mật khẩu</Button>
          </div>
        )}

        {tab === 2 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <h2 className="font-extrabold text-slate-800 mb-4">Cài đặt thông báo Email</h2>
            {emailToggles.filter(visibleToggle).map(t => <ToggleRow key={t.key} t={t} list={emailToggles} setList={setEmailToggles} />)}
            <Button className="mt-4 rounded-xl gap-1.5 bg-emerald-600 hover:bg-emerald-700" onClick={() => toast({ title:"✅ Đã lưu cài đặt thông báo" })}><Check className="w-4 h-4" />Lưu</Button>
          </div>
        )}

        {tab === 3 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <h2 className="font-extrabold text-slate-800 mb-4">Quyền riêng tư hồ sơ</h2>
            {privToggles.map(t => <ToggleRow key={t.key} t={t} list={privToggles} setList={setPrivToggles} />)}
            <Button className="mt-4 rounded-xl gap-1.5 bg-emerald-600 hover:bg-emerald-700" onClick={() => toast({ title:"✅ Đã lưu cài đặt quyền riêng tư" })}><Check className="w-4 h-4" />Lưu</Button>
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
