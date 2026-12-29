import { useState } from "react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  Share2, Facebook, Linkedin, MessageCircle, Send,
  Wifi, WifiOff, RefreshCw, Plus, Trash2, CheckCircle2,
  AlertCircle, ChevronRight, Info,
} from "lucide-react";

const PLATFORMS = [
  {
    id: "facebook", label: "Facebook", icon: Facebook,
    color: "text-blue-600", bg: "bg-blue-50",
    description: "Kết nối Fanpage trường để đăng thông báo tuyển sinh & sự kiện",
    connected: true,
    pages: [
      { name: "ĐH Bách Khoa Hà Nội", followers: "215K", id: "pg_hust_001" },
      { name: "HUST Careers",         followers: "48K",  id: "pg_hust_002" },
    ],
    tokenExpiry: "2026-10-01",
  },
  {
    id: "linkedin", label: "LinkedIn", icon: Linkedin,
    color: "text-indigo-600", bg: "bg-indigo-50",
    description: "Kết nối LinkedIn School Page để quảng bá chương trình đào tạo",
    connected: false, pages: [], tokenExpiry: null,
  },
  {
    id: "zalo", label: "Zalo OA", icon: MessageCircle,
    color: "text-sky-600", bg: "bg-sky-50",
    description: "Kết nối Zalo Official Account gửi thông báo cho sinh viên",
    connected: true,
    pages: [{ name: "HUST Official OA", followers: "92K", id: "zl_hust_001" }],
    tokenExpiry: "2026-08-20",
  },
  {
    id: "telegram", label: "Telegram", icon: Send,
    color: "text-cyan-600", bg: "bg-cyan-50",
    description: "Kết nối Telegram Channel của trường",
    connected: false, pages: [], tokenExpiry: null,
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
      toast({ title: "Đang mở cửa sổ OAuth", description: `Đăng nhập và cấp quyền ${id} cho CareerConnect.vn` });
    }, 700);
  };

  const handleDisconnect = (id: string) => {
    setPlatforms((prev) => prev.map((p) => p.id === id ? { ...p, connected: false, pages: [] } : p));
    toast({ title: "Đã ngắt kết nối" });
  };

  const connectedCount = platforms.filter((p) => p.connected).length;

  return (
    <SchoolAdminLayout>
      <div className="max-w-3xl space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#bd1e46] to-[#bd1e46] flex items-center justify-center">
              <Share2 className="w-4 h-4 text-white" />
            </div>
            Kết nối Mạng xã hội
          </h1>
          <p className="text-slate-500 text-sm mt-1">
            Cấp quyền Fanpage/Kênh để CareerConnect.vn tự động đăng thông báo tuyển dụng và sự kiện Campus
          </p>
        </div>

        {/* Info banner */}
        <div className="bg-[#fdf3f5] border border-[#efb8c5] rounded-2xl p-4 flex items-start gap-3">
          <Info className="w-4 h-4 text-[#bd1e46] shrink-0 mt-0.5" />
          <div className="text-sm text-[#a3193c]">
            <p className="font-semibold mb-0.5">Cách hoạt động</p>
            <p>Khi doanh nghiệp đăng tin tuyển dụng hoặc có sự kiện Campus liên quan đến trường bạn, hệ thống sẽ tự động đăng thông báo lên các kênh đã kết nối. Mọi nội dung được kiểm duyệt bởi CareerConnect Super Admin.</p>
          </div>
        </div>

        {/* Status summary */}
        <div className="flex items-center gap-4 px-5 py-3 bg-white border rounded-2xl">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <div>
            <p className="font-semibold text-slate-800">{connectedCount} / {platforms.length} nền tảng đã kết nối</p>
            <p className="text-xs text-slate-400">Mỗi kênh đã kết nối sẽ tự động nhận bài đăng từ hệ thống</p>
          </div>
        </div>

        {/* Platform cards */}
        <div className="space-y-3">
          {platforms.map((p) => {
            const Icon = p.icon;
            return (
              <div key={p.id} className="bg-white border rounded-2xl p-5">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="flex min-w-[220px] flex-1 items-start gap-3">
                    <div className={`w-11 h-11 rounded-xl ${p.bg} flex items-center justify-center shrink-0`}>
                      <Icon className={`w-5 h-5 ${p.color}`} />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">{p.label}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{p.description}</p>
                      {p.connected && p.tokenExpiry && (
                        <div className="flex items-center gap-1.5 mt-1">
                          <Wifi className="w-3 h-3 text-emerald-600" />
                          <span className="text-xs text-emerald-600 font-medium">Đã kết nối</span>
                          <span className="text-xs text-slate-400">· Token hết hạn {p.tokenExpiry}</span>
                        </div>
                      )}
                      {!p.connected && (
                        <div className="flex items-center gap-1.5 mt-1">
                          <WifiOff className="w-3 h-3 text-slate-400" />
                          <span className="text-xs text-slate-400">Chưa kết nối</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {!p.connected && (
                      <Button size="sm" onClick={() => handleConnect(p.id)} disabled={connecting === p.id}
                        className="bg-[#bd1e46] hover:bg-[#a3193c] text-white">
                        {connecting === p.id
                          ? <><RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />Đang kết nối...</>
                          : <><Plus className="w-3.5 h-3.5 mr-1.5" />Kết nối OAuth</>}
                      </Button>
                    )}
                    {p.connected && (
                      <>
                        <Button size="sm" variant="outline" onClick={() => handleConnect(p.id)}>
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
                      Nội dung bài đăng do CareerConnect Super Admin quản lý
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <div className="text-xs text-slate-400 flex items-start gap-2 px-1">
          <ChevronRight className="w-3.5 h-3.5 shrink-0 mt-0.5" />
          Trường học chỉ cần cấp quyền một lần. Mọi bài đăng được CareerConnect kiểm duyệt trước khi publish.
        </div>
      </div>
    </SchoolAdminLayout>
  );
}
