import { useState } from "react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import {
  Building2, CreditCard, Bell, Shield, Save, Upload, CheckCircle, Share2,
  Facebook, Linkedin, MessageCircle, Send,
  Wifi, WifiOff, RefreshCw, Plus, Trash2, CheckCircle2, AlertCircle, Info,
  ChevronDown, Copy, Zap, KeyRound, ExternalLink, Settings2, Activity,
} from "lucide-react";

// ── Types ────────────────────────────────────────────────────────────────────

interface EnabledPlatform {
  id: string;
  label: string;
  provider: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  border: string;
  callbackUrl: string;
  oauthScopes: string[];
  connected: boolean;
  connectedPages: { name: string; followers: string; id: string }[];
  tokenExpiry: string | null;
  apiMode: boolean;
  apiConfig: { appId: string; appSecret: string; pageId: string; pageToken: string; webhookToken: string };
}

// ── Mock: only platforms Super Admin has ENABLED will appear ─────────────────
const ENABLED_PLATFORMS: EnabledPlatform[] = [
  {
    id: "facebook", label: "Facebook", provider: "Meta", icon: Facebook,
    color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200",
    callbackUrl: "https://careerconnect.vn/oauth/callback/facebook",
    oauthScopes: ["pages_manage_posts", "pages_read_engagement", "pages_show_list"],
    connected: true,
    connectedPages: [
      { name: "FPT Software Official", followers: "42.8K", id: "pg_001" },
      { name: "FPT Software Careers",  followers: "18.2K", id: "pg_002" },
    ],
    tokenExpiry: "2026-08-01",
    apiMode: false,
    apiConfig: { appId: "", appSecret: "", pageId: "", pageToken: "", webhookToken: "" },
  },
  {
    id: "linkedin", label: "LinkedIn", provider: "Microsoft", icon: Linkedin,
    color: "text-indigo-600", bg: "bg-indigo-50", border: "border-indigo-200",
    callbackUrl: "https://careerconnect.vn/oauth/callback/linkedin",
    oauthScopes: ["r_organization_social", "w_organization_social"],
    connected: true,
    connectedPages: [{ name: "FPT Software", followers: "28.5K", id: "ln_001" }],
    tokenExpiry: "2026-09-15",
    apiMode: false,
    apiConfig: { appId: "", appSecret: "", pageId: "", pageToken: "", webhookToken: "" },
  },
  {
    id: "zalo", label: "Zalo OA", provider: "VNG Corporation", icon: MessageCircle,
    color: "text-sky-600", bg: "bg-sky-50", border: "border-sky-200",
    callbackUrl: "https://careerconnect.vn/oauth/callback/zalo",
    oauthScopes: ["oa.message", "oa.broadcast.followers"],
    connected: false,
    connectedPages: [],
    tokenExpiry: null,
    apiMode: false,
    apiConfig: { appId: "", appSecret: "", pageId: "", pageToken: "", webhookToken: "" },
  },
  {
    id: "telegram", label: "Telegram", provider: "Telegram", icon: Send,
    color: "text-cyan-600", bg: "bg-cyan-50", border: "border-cyan-200",
    callbackUrl: "https://careerconnect.vn/oauth/callback/telegram",
    oauthScopes: ["send_message", "post_to_channel"],
    connected: true,
    connectedPages: [{ name: "FPT Jobs Channel", followers: "3.2K", id: "tg_001" }],
    tokenExpiry: "2027-01-01",
    apiMode: false,
    apiConfig: { appId: "", appSecret: "", pageId: "", pageToken: "", webhookToken: "" },
  },
];

// ── Platform Card ─────────────────────────────────────────────────────────────

type PlatformTab = "oauth" | "api";

function PlatformCard({
  p,
  accentColor = "blue",
  onConnect,
  onDisconnect,
}: {
  p: EnabledPlatform;
  accentColor?: string;
  onConnect: (id: string) => void;
  onDisconnect: (id: string) => void;
}) {
  const { toast } = useToast();
  const [expanded, setExpanded] = useState(false);
  const [tab, setTab] = useState<PlatformTab>("oauth");
  const [connecting, setConnecting] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [apiCfg, setApiCfg] = useState(p.apiConfig);

  const Icon = p.icon;

  const doConnect = () => {
    setConnecting(true);
    setTimeout(() => {
      setConnecting(false);
      onConnect(p.id);
      toast({ title: `${p.label} đã kết nối`, description: "OAuth thành công. Chọn Fanpage/Kênh bên dưới." });
    }, 1200);
  };

  const doVerifyApi = () => {
    if (!apiCfg.appId || !apiCfg.pageToken) {
      toast({ title: "Thiếu thông tin", description: "Vui lòng điền đầy đủ App ID và Page Access Token." });
      return;
    }
    setVerifying(true);
    setTimeout(() => {
      setVerifying(false);
      toast({ title: "Xác minh thành công", description: "API credentials hợp lệ. Bấm Lưu để hoàn tất." });
    }, 1500);
  };

  const accentBg  = `bg-${accentColor}-600`;
  const accentHov = `hover:bg-${accentColor}-700`;

  return (
    <div className="bg-white border rounded-2xl overflow-hidden">
      {/* Header row */}
      <button
        onClick={() => setExpanded((v) => !v)}
        className="w-full flex items-center gap-4 px-5 py-4 hover:bg-slate-50/50 transition-colors text-left"
      >
        <div className={`w-11 h-11 rounded-xl ${p.bg} flex items-center justify-center shrink-0`}>
          <Icon className={`w-5 h-5 ${p.color}`} />
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-semibold text-slate-800">{p.label}</p>
            <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{p.provider}</span>
          </div>
          <div className="flex items-center gap-3 mt-0.5">
            {p.connected ? (
              <>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span className="text-xs text-emerald-600 font-medium">Đã kết nối</span>
                </div>
                {p.tokenExpiry && <span className="text-xs text-slate-400">Token hết hạn {p.tokenExpiry}</span>}
                {p.connectedPages.length > 0 && (
                  <span className="text-xs text-slate-400">{p.connectedPages.length} Fanpage/Kênh</span>
                )}
              </>
            ) : (
              <div className="flex items-center gap-1.5">
                <WifiOff className="w-3 h-3 text-slate-400" />
                <span className="text-xs text-slate-400">Chưa kết nối</span>
              </div>
            )}
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-slate-400 shrink-0 transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>

      {/* Expanded body */}
      {expanded && (
        <div className="border-t border-slate-100">
          {/* Tab bar */}
          <div className="flex gap-0.5 bg-slate-100 mx-5 mt-4 p-1 rounded-xl w-fit">
            <button
              onClick={() => setTab("oauth")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${tab === "oauth" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
            >
              <Zap className="w-3.5 h-3.5" />Kết nối nhanh (OAuth)
            </button>
            <button
              onClick={() => setTab("api")}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${tab === "api" ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"}`}
            >
              <KeyRound className="w-3.5 h-3.5" />Cấu hình API nâng cao
            </button>
          </div>

          <div className="px-5 py-4 space-y-4">
            {/* ── OAuth Tab ── */}
            {tab === "oauth" && (
              <div className="space-y-4">
                <div className={`${p.bg} border ${p.border} rounded-xl p-3 flex items-start gap-2.5`}>
                  <Zap className={`w-4 h-4 ${p.color} shrink-0 mt-0.5`} />
                  <div className="text-xs">
                    <p className={`font-semibold ${p.color} mb-0.5`}>Kết nối nhanh (Khuyến nghị)</p>
                    <p className="text-slate-600">Chỉ cần bấm nút bên dưới và đăng nhập tài khoản {p.label} của tổ chức. Hệ thống sẽ tự động lấy quyền cần thiết.</p>
                  </div>
                </div>

                {!p.connected ? (
                  <Button
                    onClick={doConnect}
                    disabled={connecting}
                    className="gap-2 bg-blue-600 hover:bg-blue-700"
                  >
                    {connecting
                      ? <><RefreshCw className="w-4 h-4 animate-spin" />Đang mở OAuth…</>
                      : <><Plus className="w-4 h-4" />Kết nối {p.label}</>
                    }
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 flex items-center gap-3">
                      <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                      <div>
                        <p className="text-sm font-semibold text-emerald-800">Đã kết nối thành công</p>
                        <p className="text-xs text-emerald-600">Token hợp lệ đến {p.tokenExpiry} · CareerConnect đang dùng quyền của bạn</p>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button size="sm" variant="outline" onClick={doConnect}>
                        <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Làm mới token
                      </Button>
                      <Button size="sm" variant="outline" className="text-red-600 border-red-200 hover:bg-red-50"
                        onClick={() => { onDisconnect(p.id); toast({ title: "Đã ngắt kết nối" }); }}>
                        <Trash2 className="w-3.5 h-3.5 mr-1.5" />Ngắt kết nối
                      </Button>
                    </div>
                  </div>
                )}

                {/* Scopes */}
                <div>
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-1.5">Quyền sẽ được yêu cầu</p>
                  <div className="flex flex-wrap gap-1.5">
                    {p.oauthScopes.map((s) => (
                      <span key={s} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-mono ${p.bg} ${p.color} border ${p.border}`}>
                        <CheckCircle2 className="w-3 h-3" />{s}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* ── API Config Tab ── */}
            {tab === "api" && (
              <div className="space-y-4">
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5">
                  <Settings2 className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                  <div className="text-xs">
                    <p className="font-semibold text-amber-800 mb-0.5">Chế độ nâng cao — Dành cho tổ chức có {p.provider} App riêng</p>
                    <p className="text-amber-700">Nếu tổ chức của bạn đã có App trên {p.provider} Developer Console, điền thông tin bên dưới. Với đa số tổ chức, hãy dùng tab "Kết nối nhanh (OAuth)".</p>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1.5">App ID</label>
                    <Input value={apiCfg.appId} onChange={(e) => setApiCfg((c) => ({ ...c, appId: e.target.value }))}
                      placeholder="Nhập App ID từ Developer Console" className="font-mono text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1.5">App Secret</label>
                    <Input type="password" value={apiCfg.appSecret} onChange={(e) => setApiCfg((c) => ({ ...c, appSecret: e.target.value }))}
                      placeholder="Nhập App Secret (mã hoá khi lưu)" className="font-mono text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1.5">Page ID</label>
                    <Input value={apiCfg.pageId} onChange={(e) => setApiCfg((c) => ({ ...c, pageId: e.target.value }))}
                      placeholder="ID Fanpage / OA / Channel" className="font-mono text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1.5">Page Access Token</label>
                    <Input type="password" value={apiCfg.pageToken} onChange={(e) => setApiCfg((c) => ({ ...c, pageToken: e.target.value }))}
                      placeholder="Dài hạn từ Graph API Explorer" className="font-mono text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1.5">Webhook Verify Token</label>
                    <Input value={apiCfg.webhookToken} onChange={(e) => setApiCfg((c) => ({ ...c, webhookToken: e.target.value }))}
                      placeholder="Chuỗi bí mật xác minh Webhook" className="font-mono text-sm" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-1.5">Callback URL</label>
                    <div className="flex gap-2">
                      <Input readOnly value={p.callbackUrl} className="font-mono text-xs bg-slate-50 flex-1" />
                      <button
                        onClick={() => { navigator.clipboard.writeText(p.callbackUrl); toast({ title: "Đã sao chép" }); }}
                        className="px-2.5 border rounded-xl hover:bg-slate-100 shrink-0"
                      >
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </div>
                    <p className="text-xs text-slate-400 mt-1">Dán vào {p.provider} Developer Console → Redirect URIs</p>
                  </div>
                </div>

                <div className="flex gap-2 pt-1">
                  <Button onClick={doVerifyApi} disabled={verifying} variant="outline" size="sm">
                    {verifying
                      ? <><RefreshCw className="w-3.5 h-3.5 mr-1.5 animate-spin" />Đang xác minh…</>
                      : <><Activity className="w-3.5 h-3.5 mr-1.5" />Verify</>
                    }
                  </Button>
                  <Button size="sm" onClick={() => toast({ title: "Đã lưu API config" })} className="bg-blue-600 hover:bg-blue-700">
                    <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" />Lưu
                  </Button>
                  <button
                    onClick={() => toast({ title: "Test Connection", description: "Đang gửi test request…" })}
                    className="ml-auto flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />Test Connection
                  </button>
                </div>
              </div>
            )}

            {/* ── Connected Fanpages ── */}
            {p.connected && p.connectedPages.length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Fanpage / Kênh đã kết nối</p>
                <div className="space-y-2">
                  {p.connectedPages.map((page) => (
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
                  Bài đăng do CareerConnect Super Admin quản lý và lên lịch
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ── Social Accounts Panel ────────────────────────────────────────────────────

function SocialAccountsPanel() {
  const { toast } = useToast();
  const [platforms, setPlatforms] = useState(ENABLED_PLATFORMS);

  const handleConnect = (id: string) => {
    setPlatforms((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, connected: true, tokenExpiry: "2026-12-31", connectedPages: p.connectedPages.length > 0 ? p.connectedPages : [{ name: `${p.label} Page`, followers: "—", id: `${id}_001` }] }
          : p
      )
    );
  };

  const handleDisconnect = (id: string) => {
    setPlatforms((prev) => prev.map((p) => p.id === id ? { ...p, connected: false, connectedPages: [], tokenExpiry: null } : p));
  };

  const connectedCount = platforms.filter((p) => p.connected).length;

  return (
    <div className="space-y-5">
      {/* Info */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex items-start gap-3">
        <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700">
          <p className="font-semibold mb-0.5">Cách hoạt động</p>
          <p>Kết nối Fanpage/Kênh của công ty để CareerConnect tự động đăng tin tuyển dụng (do AI tạo). Chỉ những nền tảng được Super Admin bật mới hiển thị ở đây.</p>
        </div>
      </div>

      {/* Status bar */}
      <div className="flex items-center gap-4 px-5 py-3 bg-white border rounded-2xl">
        <CheckCircle2 className={`w-5 h-5 shrink-0 ${connectedCount > 0 ? "text-emerald-600" : "text-slate-400"}`} />
        <div>
          <p className="font-semibold text-slate-800">{connectedCount} / {platforms.length} nền tảng đã kết nối</p>
          <p className="text-xs text-slate-400">Bấm vào từng nền tảng để cấu hình quyền truy cập</p>
        </div>
      </div>

      {/* Platform cards */}
      <div className="space-y-3">
        {platforms.map((p) => (
          <PlatformCard
            key={p.id}
            p={p}
            accentColor="blue"
            onConnect={handleConnect}
            onDisconnect={handleDisconnect}
          />
        ))}
      </div>

      {/* Note about hidden platforms */}
      <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
        <p className="text-xs text-slate-500">
          Một số nền tảng (TikTok, X, Threads) chưa được bật bởi CareerConnect Admin. Khi được bật, chúng sẽ xuất hiện tự động tại đây.
        </p>
      </div>
    </div>
  );
}

// ── Settings tabs ────────────────────────────────────────────────────────────

const TABS = [
  { id: "profile",       label: "Hồ sơ công ty",    icon: Building2  },
  { id: "social",        label: "Kết nối MXH",       icon: Share2     },
  { id: "billing",       label: "Gói dịch vụ",       icon: CreditCard },
  { id: "notifications", label: "Thông báo",          icon: Bell       },
  { id: "security",      label: "Bảo mật",            icon: Shield     },
];

const PLANS = [
  { id: "basic",        name: "Basic",        price: "2,000,000₫/tháng", jobs: "10 tin/tháng",   recruiters: "3 recruiters",      features: ["Hiển thị cơ bản", "Không AI Matching"] },
  { id: "professional", name: "Professional", price: "5,000,000₫/tháng", jobs: "50 tin/tháng",   recruiters: "10 recruiters",     features: ["AI Matching", "Báo cáo cơ bản", "Email support"] },
  { id: "enterprise",   name: "Enterprise",   price: "Liên hệ",          jobs: "Không giới hạn", recruiters: "Không giới hạn",    features: ["AI Matching ưu tiên", "Báo cáo nâng cao", "Dedicated support", "API access", "Custom branding"], popular: true },
];

export default function EmployerSettings() {
  const [activeTab, setActiveTab] = useState("profile");
  const { user } = useAuth();
  const { toast } = useToast();
  const [form, setForm] = useState({
    name: user?.tenantName ?? "FPT Software",
    short: "FPT",
    industry: "Công nghệ thông tin",
    size: "10,000+",
    website: "fpt.com.vn",
    taxCode: "0101248141",
    address: "Tòa nhà FPT Cầu Giấy, Hà Nội",
    phone: "024.3768.9999",
    email: "hr@fpt.com.vn",
    description: "FPT Software là công ty phần mềm hàng đầu Việt Nam với hơn 10,000 kỹ sư...",
  });
  const update = (k: keyof typeof form, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <EmployerAdminLayout>
      <div className="max-w-4xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Cài đặt công ty</h1>
          <p className="text-slate-500 text-sm mt-0.5">Quản lý hồ sơ, kết nối mạng xã hội, gói dịch vụ và cấu hình hệ thống</p>
        </div>

        <div className="flex gap-1 bg-slate-100 p-1 rounded-2xl mb-6 overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium whitespace-nowrap transition-all ${activeTab === tab.id ? "bg-white shadow-sm text-slate-800" : "text-slate-500 hover:text-slate-700"}`}>
                <Icon className="w-4 h-4 shrink-0" />{tab.label}
              </button>
            );
          })}
        </div>

        {activeTab === "profile" && (
          <div className="space-y-5">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-4">Logo & Hình ảnh đại diện</h3>
              <div className="flex items-center gap-5">
                <div className="w-20 h-20 rounded-2xl bg-blue-100 border-2 border-blue-200 border-dashed flex items-center justify-center text-blue-700 font-bold text-2xl cursor-pointer hover:bg-blue-50">{form.short.slice(0, 2)}</div>
                <div>
                  <Button variant="outline" size="sm" className="gap-1.5 mb-2"><Upload className="w-4 h-4" />Tải lên logo</Button>
                  <p className="text-xs text-slate-400">PNG, JPG hoặc SVG · 2MB · Khuyến nghị 400×400px</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-4">Thông tin công ty</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {(["name", "taxCode", "industry", "size", "website", "address", "phone", "email"] as (keyof typeof form)[]).map((key) => {
                  const labels: Record<string, string> = { name: "Tên công ty", taxCode: "Mã số thuế", industry: "Ngành nghề", size: "Quy mô nhân sự", website: "Website", address: "Địa chỉ", phone: "Điện thoại HR", email: "Email HR" };
                  return (
                    <div key={key}>
                      <label className="text-sm text-slate-600 block mb-1.5">{labels[key]}</label>
                      <Input value={form[key]} onChange={(e) => update(key, e.target.value)} />
                    </div>
                  );
                })}
                <div className="md:col-span-2">
                  <label className="text-sm text-slate-600 block mb-1.5">Mô tả công ty</label>
                  <textarea className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm h-24 resize-none" value={form.description} onChange={(e) => update("description", e.target.value)} />
                </div>
              </div>
              <Button className="mt-4 bg-blue-600 hover:bg-blue-500 gap-1.5" onClick={() => toast({ title: "Đã lưu hồ sơ công ty" })}>
                <Save className="w-4 h-4" />Lưu thay đổi
              </Button>
            </div>
          </div>
        )}

        {activeTab === "social" && <SocialAccountsPanel />}

        {activeTab === "billing" && (
          <div className="space-y-5">
            <div className="bg-blue-50 border border-blue-200 rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-blue-500 font-medium mb-1">GÓI HIỆN TẠI</p>
                  <h3 className="text-xl font-bold text-blue-800">Enterprise</h3>
                  <p className="text-sm text-blue-600 mt-0.5">Gia hạn: 31/12/2026 · Thanh toán hàng năm</p>
                </div>
                <div className="text-right">
                  <div className="text-2xl font-bold text-blue-800">₫150M</div>
                  <div className="text-xs text-blue-500">/năm</div>
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {PLANS.map((plan) => (
                <div key={plan.id} className={`bg-white rounded-2xl border p-5 relative ${plan.popular ? "border-blue-400 shadow-md" : "border-slate-100"}`}>
                  {plan.popular && <div className="absolute -top-2.5 left-1/2 -translate-x-1/2 bg-blue-600 text-white text-xs font-bold px-3 py-0.5 rounded-full">Phổ biến nhất</div>}
                  <h4 className="font-bold text-slate-800 text-lg">{plan.name}</h4>
                  <p className="text-sm font-semibold text-blue-700 mt-1">{plan.price}</p>
                  <div className="text-xs text-slate-500 mt-2 space-y-1"><p>• {plan.jobs}</p><p>• {plan.recruiters}</p></div>
                  <div className="mt-3 space-y-1">
                    {plan.features.map((f) => (
                      <div key={f} className="flex items-center gap-1.5 text-xs text-slate-600"><CheckCircle className="w-3 h-3 text-emerald-500 shrink-0" />{f}</div>
                    ))}
                  </div>
                  <Button size="sm" className="w-full mt-4" variant={plan.id === "enterprise" ? "default" : "outline"}
                    onClick={() => toast({ title: `Đã chọn gói ${plan.name}` })}>
                    {plan.id === "enterprise" ? "Gói hiện tại" : "Nâng cấp"}
                  </Button>
                </div>
              ))}
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-4">Lịch sử thanh toán</h3>
              <table className="w-full text-sm">
                <thead><tr className="border-b border-slate-100"><th className="text-left py-2 text-slate-500 font-medium">Kỳ</th><th className="text-left py-2 text-slate-500 font-medium">Gói</th><th className="text-right py-2 text-slate-500 font-medium">Số tiền</th><th className="text-right py-2 text-slate-500 font-medium">Trạng thái</th></tr></thead>
                <tbody className="divide-y divide-slate-50">
                  {([["01/01/2026", "Enterprise", "150,000,000₫", "Đã thanh toán"], ["01/01/2025", "Professional", "5,000,000₫", "Đã thanh toán"]] as [string,string,string,string][]).map(([date, plan, amount, status]) => (
                    <tr key={date}><td className="py-2.5 text-slate-600">{date}</td><td className="py-2.5 text-slate-700">{plan}</td><td className="py-2.5 text-right font-semibold">{amount}</td><td className="py-2.5 text-right"><Badge className="bg-green-100 text-green-700 border-green-200">{status}</Badge></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === "notifications" && (
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
            <h3 className="font-bold text-slate-800 mb-4">Cài đặt thông báo</h3>
            <div className="space-y-4">
              {[
                { label: "Ứng viên mới",                  desc: "Khi có ứng viên nộp đơn cho bất kỳ tin nào" },
                { label: "Ứng viên AI match cao (>85%)",  desc: "Thông báo ngay khi có ứng viên AI match ≥85%" },
                { label: "Deadline hết hạn tuyển dụng",   desc: "Nhắc nhở 3 ngày trước khi tin hết hạn" },
                { label: "Báo cáo tuần",                  desc: "Tóm tắt pipeline và hoạt động tuyển dụng mỗi thứ Hai" },
              ].map((n, i) => (
                <div key={i} className="flex items-start justify-between gap-4 py-3 border-b border-slate-50 last:border-0">
                  <div><p className="text-sm font-medium text-slate-800">{n.label}</p><p className="text-xs text-slate-400 mt-0.5">{n.desc}</p></div>
                  <div className="relative inline-flex h-5 w-9 shrink-0 items-center rounded-full bg-blue-500 cursor-pointer">
                    <div className="w-4 h-4 bg-white rounded-full translate-x-4.5 ml-0.5" />
                  </div>
                </div>
              ))}
            </div>
            <Button className="mt-4 bg-blue-600 hover:bg-blue-500 gap-1.5" onClick={() => toast({ title: "Đã lưu cài đặt thông báo" })}><Save className="w-4 h-4" />Lưu</Button>
          </div>
        )}

        {activeTab === "security" && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-4">Đổi mật khẩu</h3>
              <div className="space-y-3 max-w-sm">
                <div><label className="text-sm text-slate-600 block mb-1.5">Mật khẩu hiện tại</label><Input type="password" placeholder="••••••" /></div>
                <div><label className="text-sm text-slate-600 block mb-1.5">Mật khẩu mới</label><Input type="password" placeholder="Ít nhất 8 ký tự" /></div>
                <div><label className="text-sm text-slate-600 block mb-1.5">Xác nhận mật khẩu mới</label><Input type="password" placeholder="••••••" /></div>
                <Button className="bg-blue-600 hover:bg-blue-500 gap-1.5" onClick={() => toast({ title: "Đã cập nhật mật khẩu" })}><Shield className="w-4 h-4" />Đổi mật khẩu</Button>
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-2">Xác thực 2 bước (2FA)</h3>
              <p className="text-sm text-slate-500 mb-4">Bảo vệ tài khoản bằng Google Authenticator hoặc SMS OTP</p>
              <Button variant="outline" className="gap-1.5"><Shield className="w-4 h-4" />Bật 2FA</Button>
            </div>
          </div>
        )}
      </div>
    </EmployerAdminLayout>
  );
}
