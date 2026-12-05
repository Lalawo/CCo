import { useState } from "react";
import { Link, useLocation } from "wouter";
import { useAuth, ROLE_HOME } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Briefcase, LogIn, AlertCircle, ChevronRight } from "lucide-react";

const DEMO_ACCOUNTS = [
  { email: "superadmin@careerconnect.vn", label: "Super Admin", color: "bg-red-100 text-red-700 border-red-200" },
  { email: "schooladmin@dhbk.edu.vn", label: "School Admin", color: "bg-violet-100 text-violet-700 border-violet-200" },
  { email: "admin@fpt.com", label: "Employer Admin", color: "bg-blue-100 text-blue-700 border-blue-200" },
  { email: "recruiter@fpt.com", label: "Recruiter", color: "bg-cyan-100 text-cyan-700 border-cyan-200" },
  { email: "support@careerconnect.vn", label: "Support", color: "bg-amber-100 text-amber-700 border-amber-200" },
  { email: "candidate@gmail.com", label: "Ứng viên", color: "bg-emerald-100 text-emerald-700 border-emerald-200" },
];

export default function Login() {
  const [, navigate] = useLocation();
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    const result = await login(email);
    setLoading(false);
    if (!result.ok) { setError(result.error ?? "Đăng nhập thất bại"); return; }
    if (result.user) navigate(ROLE_HOME[result.user.role]);
  };

  const loginAs = async (demoEmail: string) => {
    setError("");
    setLoading(true);
    const result = await login(demoEmail);
    setLoading(false);
    if (!result.ok) { setError(result.error ?? "Đăng nhập thất bại"); return; }
    if (result.user) navigate(ROLE_HOME[result.user.role]);
  };

  return (
    <div className="min-h-screen flex">
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-slate-900 via-primary/90 to-rose-900 flex-col justify-between p-12 text-white relative overflow-hidden">
        <div className="absolute inset-0 opacity-10">
          <div className="absolute top-1/4 left-1/3 w-96 h-96 bg-white rounded-full blur-3xl" />
          <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-rose-300 rounded-full blur-3xl" />
        </div>
        <div className="relative z-10 flex items-center gap-2.5">
          <div className="w-10 h-10 bg-white/20 border border-white/30 rounded-xl flex items-center justify-center">
            <Briefcase className="w-5 h-5 text-white" />
          </div>
          <span className="font-display font-bold text-2xl">CareerConnect.vn</span>
        </div>
        <div className="relative z-10">
          <h1 className="text-4xl font-display font-bold leading-tight mb-6">
            Nền tảng hướng nghiệp<br />toàn diện số 1<br />Việt Nam
          </h1>
          <div className="space-y-3">
            {["Kết nối 500+ doanh nghiệp hàng đầu","Quản lý 150+ trường đại học & cao đẳng","AI Engine ghép cặp ứng viên thông minh","Hệ thống ATS tích hợp đầy đủ"].map((f) => (
              <div key={f} className="flex items-center gap-3 text-white/80">
                <div className="w-5 h-5 bg-white/20 rounded-full flex items-center justify-center shrink-0"><ChevronRight className="w-3 h-3" /></div>
                <span className="text-sm">{f}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="relative z-10 text-white/40 text-xs">© 2026 CareerConnect.vn</p>
      </div>

      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 bg-white">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center"><Briefcase className="w-4 h-4 text-white" /></div>
            <span className="font-display font-bold text-xl text-slate-800">CareerConnect.vn</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-800 mb-1">Đăng nhập</h2>
          <p className="text-slate-500 text-sm mb-8">Chào mừng trở lại! Nhập email để tiếp tục.</p>

          <form onSubmit={handleSubmit} className="space-y-4 mb-6">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1.5">Email</label>
              <Input type="email" placeholder="email@example.com" value={email} onChange={(e) => setEmail(e.target.value)} required className="h-11" />
            </div>
            {error && (
              <div className="flex items-center gap-2 text-red-600 text-sm bg-red-50 border border-red-200 rounded-xl p-3">
                <AlertCircle className="w-4 h-4 shrink-0" />{error}
              </div>
            )}
            <Button type="submit" className="w-full h-11 font-semibold" disabled={loading}>
              {loading ? "Đang đăng nhập..." : <><LogIn className="w-4 h-4 mr-2" />Đăng nhập</>}
            </Button>
          </form>

          <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-3">Demo – Chọn portal để vào ngay</p>
            <div className="grid grid-cols-2 gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button key={acc.email} onClick={() => loginAs(acc.email)} disabled={loading}
                  className={`flex items-center gap-2 border rounded-xl px-3 py-2 text-xs font-medium transition-all hover:shadow-sm disabled:opacity-50 ${acc.color}`}>
                  <span className="w-1.5 h-1.5 rounded-full bg-current shrink-0" />{acc.label}
                </button>
              ))}
            </div>
          </div>
          {import.meta.env.DEV && (
            <Link href="/portal-preview" className="mt-5 flex items-center justify-center rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-800 transition hover:bg-violet-100">
              Xem portal trường không cần mật khẩu
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
