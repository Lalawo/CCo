import { useState } from "react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Share2, Facebook, Linkedin, MessageCircle, Send, Globe,
  Wifi, WifiOff, RefreshCw, Plus, Trash2, CheckCircle2,
  AlertCircle, ChevronRight, Info,
} from "lucide-react";

const PLATFORMS = [
  {
    id: "facebook", label: "Facebook", icon: Facebook,
    color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200",
    description: "Kết nối Fanpage để hệ thống đăng tin tuyển dụng tự động",
    connected: true,
    pages: [
      { name: "FPT Software Official", followers: "42.8K", id: "pg_001" },
      { name: "FPT Software Careers",  followers: "18.2K", id: "pg_002" },
    ],
    tokenExpiry: "2026-08-01",
    tokenStatus: "ok" as const,
  },
  {
    id: "linkedin", label: "LinkedIn", icon: Linkedin,
    color: "text-indigo-600", bg: "bg-indigo-50", border: "border-indigo-200",
    description: "Kết nối LinkedIn Company Page để đăng job tự động",
    connected: true,
    pages: [{ name: "FPT Software", followers: "28.5K", id: "ln_001" }],
    tokenExpiry: "2026-09-15",
    tokenStatus: "ok" as const,
  },
  {
    id: "zalo", label: "Zalo OA", icon: MessageCircle,
    color: "text-sky-600", bg: "bg-sky-50", border: "border-sky-200",
    description: "Kết nối Zalo Official Account để gửi thông báo tuyển dụng",
    connected: false, pages: [], tokenExpiry: null, tokenStatus: "none" as const,
  },
  {
    id: "telegram", label: "Telegram", icon: Send,
    color: "text-cyan-600", bg: "bg-cyan-50", border: "border-cyan-200",
    description: "Kết nối Telegram Channel/Bot để đăng tin",
    connected: true,
    pages: [{ name: "FPT Jobs Channel", followers: "3.2K", id: "tg_001" }],
    tokenExpiry: "2027-01-01",
    tokenStatus: "ok" as const,
  },
  {
    id: "tiktok", label: "TikTok", icon: Globe,
    color: "text-pink-600", bg: "bg-pink-50", border: "border-pink-200",
    description: "Kết nối TikTok Business Account (sắp ra mắt)",
    connected: false, pages: [], tokenExpiry: null, tokenStatus: "none" as const,
    comingSoon: true,
  },
];

export default function SocialConnections() {
  const { toast } = useToast();
  const [connecting, setConnecting] = useState<string | null>(null);
  const [platforms, setPlatforms] = useState(PLATFORMS);

  const handleConnect = (id: string) => {
    setConnecting(id);
    setTimeout(() => {
      setConnecting(null);
      toast({ title: `Đang mở cửa sổ OAuth`, description: `Đăng nhập tài khoản ${id} và cấp quyền cho CareerConnect.vn` });
    }, 700);
  };

  const handleDisconnect = (id: string) => {
    setPlatforms((prev) => prev.map((p) => p.id === id ? { ...p, connected: false, pages: [] } : p));
    toast({ title: "Đã ngắt kết nối", description: "Token và Fanpage đã được xoá khỏi hệ thống." });
  };

  const handleRefreshToken = (id: string) => {
    toast({ title: "Làm mới token", description: "Cửa sổ xác thực sẽ xuất hiện." });
    handleConnect(id);
  };

  const connectedCount = platforms.filter((p) => p.connected).length;

  return (
    <EmployerAdminLayout>
      <div className="max-w-3xl space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
              <Share2 className="w-4 h-4 text-white" />
            </div>
            Kết nối Mạng xã hội
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Cung cấp quyền truy cập Fanpage/Kênh để CareerConnect.vn tự động đăng tin tuyển dụng
          </p>
        </div>

        {/* Info banner */}
        <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
          <div className="text-sm text-blue-700">
            <p className="font-semibold mb-0.5">Cách hoạt động</p>
            <p>Sau khi kết nối, Super Admin của CareerConnect sẽ sử dụng quyền này để tự động đăng bài tuyển dụng (do AI tạo ra) lên các kênh của bạn. Bạn có thể ngắt kết nối bất kỳ lúc nào.</p>
          </div>
        </div>

        {/* Status summary */}
        <div className="flex items-center gap-4 px-5 py-3 bg-white border rounded-2xl">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="font-semibold text-slate-800">{connectedCount} / {platforms.length} nền tảng đã kết nối</p>
            <p className="text-xs text-slate-400">Mỗi Fanpage được kết nối sẽ nhận bài đăng tự động từ hệ thống</p>
          </div>
        </div>

        {/* Platform cards */}
        <div className="space-y-3">
          {platforms.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.id} className={`bg-white border rounded-2xl p-5 ${(p as any).comingSoon ? "opacity-60" : ""}`}>
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-[220px] flex-1 items-start gap-3">
                    <div className={`w-11 h-11 rounded-xl ${p.bg} flex items-center justify-center shrink-0`}>
                      <Icon className={`w-5 h-5 ${p.color}`} />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-slate-800">{p.label}</p>
                        {(p as any).comingSoon && (
                          <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 text-xs font-medium">Sắp ra mắt</span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{p.description}</p>
                      {p.connected && p.tokenExpiry && (
                        <div className="flex items-center gap-1.5 mt-1">
                          <Wifi className="w-3 h-3 text-emerald-600" />
                          <span className="text-xs text-emerald-600 font-medium">Đã kết nối</span>
                          <span className="text-xs text-slate-400">· Token hết hạn {p.tokenExpiry}</span>
                        </div>
                      )}
                      {!p.connected && !((p as any).comingSoon) && (
                        <div className="flex items-center gap-1.5 mt-1">
                          <WifiOff className="w-3 h-3 text-slate-400" />
                          <span className="text-xs text-slate-400">Chưa kết nối</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!p.connected && !(p as any).comingSoon && (
                      <Button size="sm" onClick={() => handleConnect(p.id)} disabled={connecting === p.id}
                        className="bg-blue-600 hover:bg-blue-700 text-white">
                        {connecting === p.id
                          ? <><RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />Đang kết nối...</>
                          : <><Plus className="w-3.5 h-3.5 mr-1.5" />Kết nối OAuth</>}
                      </Button>
                    )}
                    {p.connected && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => handleRefreshToken(p.id)}>
                          <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Làm mới token
                        </Button>
                        <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50"
                          onClick={() => handleDisconnect(p.id)}>
                          <Trash2 className="w-3.5 h-3.5 mr-1.5" />Ngắt kết nối
                        </Button>
                      </>
                    )}
                  </div>
                </div>

                {/* Connected pages */}
                {p.connected && p.pages.length > 0 && (
                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                      Fanpage / Kênh đã cấp quyền
                    </p>
                    <div className="space-y-2">
                      {p.pages.map((page) => (
                        <div key={page.id} className="flex items-center justify-between bg-slate-50 rounded-xl px-4 py-2.5">
                          <div>
                            <p className="text-sm font-medium text-slate-700">{page.name}</p>
                            <p className="text-xs text-slate-400">{page.followers} followers · ID: {page.id}</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                            <span className="text-xs text-emerald-600 font-medium">Đang hoạt động</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400 mt-2 flex items-center gap-1">
                      <AlertCircle className="w-3 h-3" />
                      Bài đăng do Super Admin CareerConnect quản lý và lên lịch
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Footer note */}
        <div className="text-xs text-slate-400 flex items-start gap-2 px-1">
          <ChevronRight className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          Mọi bài đăng được tạo và kiểm soát bởi CareerConnect Super Admin. Doanh nghiệp không cần thao tác thêm sau khi cấp quyền.
        </div>
      </div>
    </EmployerAdminLayout>
  );
}
