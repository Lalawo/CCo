import { useState } from "react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Share2, Facebook, Linkedin, MessageCircle, Send, Bot, Zap, BarChart3,
  Clock, CheckCircle2, XCircle, AlertCircle, RefreshCw, Copy, Eye,
  Plus, Settings, ChevronRight, Globe, Users, TrendingUp, Target,
  Image as ImageIcon, Hash, Link2, QrCode, Sparkles,
  Trash2, Edit2, ExternalLink, Wifi, WifiOff, Calendar, History, Activity,
  Filter, Download, ArrowUpRight,
  ShieldCheck, KeyRound, Server, ToggleLeft, ToggleRight, ChevronDown,
  Building2,
} from "lucide-react";

// ── Types & Constants ──────────────────────────────────────────────────────

type Tab = "dashboard" | "ai-content" | "platforms" | "queue" | "history" | "analytics" | "settings";

const TABS: { id: Tab; label: string; icon: React.ElementType; badge?: string }[] = [
  { id: "dashboard",   label: "Dashboard",           icon: BarChart3 },
  { id: "ai-content",  label: "AI Content",           icon: Sparkles,   badge: "3" },
  { id: "platforms",   label: "Platform Management",  icon: Server },
  { id: "queue",       label: "Publish Queue",        icon: Clock,      badge: "7" },
  { id: "history",     label: "Lịch sử",              icon: History },
  { id: "analytics",   label: "Analytics",            icon: Activity },
  { id: "settings",    label: "Cài đặt",              icon: Settings },
];

const PLATFORMS = [
  { id: "facebook",  label: "Facebook",  icon: Facebook,    color: "text-blue-600",  bg: "bg-blue-50",  border: "border-blue-200"  },
  { id: "linkedin",  label: "LinkedIn",  icon: Linkedin,    color: "text-indigo-600", bg: "bg-indigo-50", border: "border-indigo-200" },
  { id: "zalo",      label: "Zalo OA",   icon: MessageCircle, color: "text-sky-600", bg: "bg-sky-50",   border: "border-sky-200"   },
  { id: "telegram",  label: "Telegram",  icon: Send,        color: "text-cyan-600",  bg: "bg-cyan-50",  border: "border-cyan-200"  },
  { id: "tiktok",    label: "TikTok",    icon: Globe,       color: "text-pink-600",  bg: "bg-pink-50",  border: "border-pink-200"  },
];

const MOCK_JOBS = [
  { id: 1, title: "Senior Software Engineer - Backend", location: "Hà Nội" },
  { id: 2, title: "Product Designer (UI/UX)", location: "TP.HCM" },
  { id: 3, title: "Data Scientist - AI/ML", location: "Đà Nẵng" },
];

const AI_GENERATED: Record<string, { platform: string; variant: number; content: string; type: string }[]> = {
  "1": [
    { platform: "facebook", variant: 1, type: "Status", content: "🚀 FPT Software đang tuyển Senior Software Engineer – Backend!\n\n📍 Hà Nội | 💰 Lương hấp dẫn | 🏢 Môi trường quốc tế\n\n✅ 5+ năm kinh nghiệm Go/Java/Node.js\n✅ Kinh nghiệm microservices, cloud\n✅ Tiếng Anh giao tiếp tốt\n\nNộp CV ngay 👉 careerconnect.vn/job/1\n\n#FPTSoftware #TuyenDung #Backend #SoftwareEngineer" },
    { platform: "facebook", variant: 2, type: "Status", content: "💼 Bạn là Backend Engineer tài năng đang tìm cơ hội mới?\n\nFPT Software – Top 1 IT Services Việt Nam đang tìm kiếm người đồng hành!\n\n🎯 Vị trí: Senior Software Engineer\n📍 Địa điểm: Hà Nội\n🔥 Công nghệ: Golang, Kubernetes, AWS\n\nDM để biết thêm hoặc Apply tại: careerconnect.vn/job/1\n\n#hiring #backend #golang #fpt" },
    { platform: "facebook", variant: 3, type: "Story", content: "⚡ TUYỂN GẤP!\n\nSenior Backend Engineer\n@ FPT Software Hà Nội\n\nLương: Thương lượng\nDeadline: 31/07/2026\n\nApply ngay ➡️" },
    { platform: "linkedin",  variant: 1, type: "Post",   content: "We're hiring a Senior Software Engineer (Backend) at FPT Software, Hanoi.\n\nYou'll be working on large-scale distributed systems serving millions of users across SEA markets.\n\n🔹 Tech Stack: Go, Java, Kafka, Kubernetes, AWS\n🔹 Team Size: 12 engineers, agile environment\n🔹 Growth Path: Senior → Lead → Architect\n\nIf you're passionate about backend engineering and want to make real impact, let's connect.\n\nApply: careerconnect.vn/job/1 | #FPT #hiring #backenddev #golang" },
    { platform: "zalo",     variant: 1, type: "OA Post", content: "📢 FPT Software tuyển dụng Senior Software Engineer - Backend tại Hà Nội!\n\nYêu cầu: 5+ năm kinh nghiệm, thành thạo Go/Java/Node.js\nChế độ: Lương cạnh tranh, thưởng dự án, bảo hiểm đầy đủ\n\nNộp CV tại: careerconnect.vn/job/1\nHoặc liên hệ HR: hr@fpt.com" },
    { platform: "telegram",  variant: 1, type: "Message", content: "🔔 FPT Software – Job Alert!\n\n📌 Senior Backend Engineer\n📍 Hà Nội\n💰 Competitive salary\n\n🛠 Stack: Golang · Java · Kubernetes · AWS\n\n👉 Apply: careerconnect.vn/job/1" },
  ],
};

const QUEUE_ITEMS = [
  { id: 1, job: "Senior Software Engineer", platform: "facebook", channel: "FPT Software Official", type: "Status", status: "waiting", scheduledAt: "2026-07-03 09:00", createdAt: "2026-07-02 14:30" },
  { id: 2, job: "Senior Software Engineer", platform: "linkedin",  channel: "FPT Software LinkedIn", type: "Post",   status: "approved", scheduledAt: "2026-07-03 10:00", createdAt: "2026-07-02 14:31" },
  { id: 3, job: "Product Designer",         platform: "facebook", channel: "FPT Software Official", type: "Story",  status: "draft",    scheduledAt: "—",               createdAt: "2026-07-02 15:00" },
  { id: 4, job: "Data Scientist",           platform: "zalo",     channel: "FPT OA",               type: "Post",   status: "failed",   scheduledAt: "2026-07-02 08:00", createdAt: "2026-07-01 20:00" },
  { id: 5, job: "Senior Software Engineer", platform: "telegram",  channel: "FPT Jobs Channel",     type: "Alert",  status: "published", scheduledAt: "2026-07-02 09:00", createdAt: "2026-07-02 08:45" },
  { id: 6, job: "Product Designer",         platform: "linkedin",  channel: "FPT Software LinkedIn", type: "Post",   status: "scheduled", scheduledAt: "2026-07-04 09:00", createdAt: "2026-07-02 15:10" },
  { id: 7, job: "Data Scientist",           platform: "facebook", channel: "FPT Careers Group",    type: "Status", status: "ai_generated", scheduledAt: "—",            createdAt: "2026-07-02 16:00" },
];

const HISTORY_ITEMS = [
  { id: 1, job: "Senior Backend Eng.", platform: "facebook", channel: "FPT Official",  postId: "FB-1928374", publishedAt: "02/07 09:04", status: "published", clicks: 142, applies: 8,  reach: 4820 },
  { id: 2, job: "Senior Backend Eng.", platform: "linkedin",  channel: "FPT LinkedIn", postId: "LN-8837261", publishedAt: "02/07 10:01", status: "published", clicks: 87,  applies: 5,  reach: 2140 },
  { id: 3, job: "Product Designer",    platform: "zalo",     channel: "FPT OA",        postId: "ZL-3345621", publishedAt: "01/07 09:00", status: "published", clicks: 63,  applies: 3,  reach: 1580 },
  { id: 4, job: "Data Scientist",      platform: "telegram",  channel: "FPT Jobs",     postId: "TG-2291837", publishedAt: "01/07 10:30", status: "published", clicks: 218, applies: 12, reach: 3200 },
  { id: 5, job: "Product Designer",    platform: "facebook", channel: "FPT Official",  postId: "FB-4456127", publishedAt: "30/06 09:00", status: "failed",    clicks: 0,   applies: 0,  reach: 0    },
];

// ── Helpers ────────────────────────────────────────────────────────────────

const STATUS_META: Record<string, { label: string; color: string; icon: React.ElementType }> = {
  draft:         { label: "Draft",            color: "bg-slate-100 text-slate-600",    icon: Edit2 },
  ai_generated:  { label: "AI Generated",     color: "bg-violet-100 text-violet-700",  icon: Sparkles },
  waiting:       { label: "Chờ duyệt",        color: "bg-amber-100 text-amber-700",    icon: AlertCircle },
  approved:      { label: "Đã duyệt",         color: "bg-emerald-100 text-emerald-700", icon: CheckCircle2 },
  scheduled:     { label: "Lên lịch",         color: "bg-blue-100 text-blue-700",      icon: Calendar },
  publishing:    { label: "Đang đăng",        color: "bg-indigo-100 text-indigo-700",  icon: RefreshCw },
  published:     { label: "Đã đăng",          color: "bg-green-100 text-green-700",    icon: CheckCircle2 },
  failed:        { label: "Thất bại",         color: "bg-red-100 text-red-700",        icon: XCircle },
};

function PlatformIcon({ platform, size = "w-4 h-4" }: { platform: string; size?: string }) {
  const p = PLATFORMS.find((x) => x.id === platform);
  if (!p) return null;
  const Icon = p.icon;
  return <Icon className={`${size} ${p.color}`} />;
}

function StatusBadge({ status }: { status: string }) {
  const meta = STATUS_META[status] ?? { label: status, color: "bg-slate-100 text-slate-600", icon: AlertCircle };
  const Icon = meta.icon;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${meta.color}`}>
      <Icon className="w-3 h-3" />{meta.label}
    </span>
  );
}

// ── Sub-pages ──────────────────────────────────────────────────────────────

function DashboardTab() {
  const KPI = [
    { label: "Đã đăng hôm nay",    value: "12",    sub: "+3 so với hôm qua",  icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50" },
    { label: "Đang trong Queue",    value: "7",     sub: "2 chờ duyệt",         icon: Clock,        color: "text-amber-600",   bg: "bg-amber-50"   },
    { label: "Lỗi cần xử lý",      value: "1",     sub: "Facebook token hết hạn", icon: XCircle,   color: "text-red-600",     bg: "bg-red-50"     },
    { label: "Tổng lượt tiếp cận", value: "11,740", sub: "+18% tuần này",       icon: TrendingUp,   color: "text-blue-600",    bg: "bg-blue-50"    },
    { label: "Tổng lượt click",     value: "510",   sub: "CTR 4.3%",            icon: Target,       color: "text-indigo-600",  bg: "bg-indigo-50"  },
    { label: "Lượt Apply từ MXH",   value: "28",    sub: "↑12 so với tuần trước", icon: Users,      color: "text-violet-600",  bg: "bg-violet-50"  },
  ];

  const PLATFORM_STATS = [
    { platform: "facebook", posts: 18, reach: 7240, clicks: 312, applies: 18 },
    { platform: "linkedin",  posts: 8,  reach: 2140, clicks: 87,  applies: 5  },
    { platform: "telegram",  posts: 12, reach: 3200, clicks: 218, applies: 12 },
    { platform: "zalo",      posts: 6,  reach: 1580, clicks: 63,  applies: 3  },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {KPI.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="bg-white border rounded-2xl p-4">
              <div className={`w-9 h-9 rounded-xl ${k.bg} flex items-center justify-center mb-3`}>
                <Icon className={`w-4.5 h-4.5 ${k.color}`} />
              </div>
              <p className="text-2xl font-bold text-slate-800">{k.value}</p>
              <p className="text-xs font-medium text-slate-600 mt-0.5">{k.label}</p>
              <p className="text-xs text-slate-400 mt-0.5">{k.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white border rounded-2xl p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Hiệu suất theo nền tảng</h3>
          <div className="space-y-3">
            {PLATFORM_STATS.map((s) => {
              const p = PLATFORMS.find((x) => x.id === s.platform)!;
              const Icon = p.icon;
              const maxReach = Math.max(...PLATFORM_STATS.map((x) => x.reach));
              return (
                <div key={s.platform} className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-xl ${p.bg} flex items-center justify-center shrink-0`}>
                    <Icon className={`w-4 h-4 ${p.color}`} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-slate-700">{p.label}</span>
                      <span className="text-xs text-slate-500">{s.reach.toLocaleString()} reach</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full ${p.color.replace("text-", "bg-")}`} style={{ width: `${(s.reach / maxReach) * 100}%` }} />
                    </div>
                  </div>
                  <div className="text-right shrink-0 w-20">
                    <p className="text-sm font-bold text-slate-800">{s.clicks} clicks</p>
                    <p className="text-xs text-slate-400">{s.applies} apply</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white border rounded-2xl p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Hoạt động gần đây</h3>
          <div className="space-y-2.5">
            {HISTORY_ITEMS.slice(0, 4).map((h) => (
              <div key={h.id} className="flex items-start gap-3 py-2 border-b border-slate-50 last:border-0">
                <PlatformIcon platform={h.platform} size="w-4 h-4 mt-0.5 shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-slate-700 truncate">{h.job}</p>
                  <p className="text-xs text-slate-400">{h.channel} · {h.publishedAt}</p>
                </div>
                <StatusBadge status={h.status} />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Alert: token expired */}
      <div className="bg-red-50 border border-red-200 rounded-2xl p-4 flex items-start gap-3">
        <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
        <div className="flex-1">
          <p className="font-semibold text-red-800">Facebook Page Token hết hạn</p>
          <p className="text-sm text-red-600 mt-0.5">Fanpage "FPT Software Official" mất kết nối. 2 bài đăng trong Queue bị ảnh hưởng.</p>
        </div>
        <Button size="sm" className="bg-red-600 hover:bg-red-700 text-white shrink-0">Kết nối lại</Button>
      </div>
    </div>
  );
}

function AIContentTab() {
  const [selectedJob, setSelectedJob] = useState<number | null>(null);
  const [generating, setGenerating] = useState(false);
  const [generated, setGenerated] = useState(false);
  const [selectedPlatform, setSelectedPlatform] = useState("facebook");
  const { toast } = useToast();

  const handleGenerate = () => {
    if (!selectedJob) return;
    setGenerating(true);
    setTimeout(() => { setGenerating(false); setGenerated(true); }, 1800);
  };

  const items = generated && selectedJob ? (AI_GENERATED[String(selectedJob)] ?? []) : [];
  const filtered = items.filter((i) => i.platform === selectedPlatform);

  const handleCopy = (content: string) => {
    navigator.clipboard.writeText(content);
    toast({ title: "Đã sao chép nội dung" });
  };

  const handleAddToQueue = () => {
    toast({ title: "Đã thêm vào Publish Queue", description: "Nội dung đang chờ duyệt." });
  };

  return (
    <div className="grid lg:grid-cols-[300px_1fr] gap-6">
      {/* Left: job selector + platform + generate */}
      <div className="space-y-4">
        <div className="bg-white border rounded-2xl p-4 space-y-4">
          <h3 className="font-semibold text-slate-800">Tạo nội dung AI</h3>
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Chọn tin tuyển dụng</label>
            <select
              className="w-full border rounded-xl px-3 py-2 text-sm text-slate-700 bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={selectedJob ?? ""}
              onChange={(e) => { setSelectedJob(Number(e.target.value)); setGenerated(false); }}
            >
              <option value="">-- Chọn tin --</option>
              {MOCK_JOBS.map((j) => (
                <option key={j.id} value={j.id}>{j.title}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Nền tảng</label>
            <div className="grid grid-cols-2 gap-2">
              {PLATFORMS.filter((p) => p.id !== "tiktok").map((p) => {
                const Icon = p.icon;
                const active = selectedPlatform === p.id;
                return (
                  <button key={p.id} onClick={() => setSelectedPlatform(p.id)}
                    className={`flex items-center gap-1.5 px-2.5 py-2 rounded-xl border text-xs font-medium transition-all ${active ? `${p.bg} ${p.border} ${p.color}` : "border-slate-200 text-slate-600 hover:border-slate-300"}`}>
                    <Icon className="w-3.5 h-3.5" />{p.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Loại nội dung</label>
            <div className="flex flex-wrap gap-1.5">
              {["Status", "Story", "Banner", "Hashtag", "Short Link"].map((t) => (
                <span key={t} className="px-2 py-0.5 rounded-full border text-xs text-slate-600 border-slate-200">{t}</span>
              ))}
            </div>
          </div>

          <Button className="w-full" onClick={handleGenerate} disabled={!selectedJob || generating}>
            {generating ? (
              <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />Đang tạo...</>
            ) : (
              <><Sparkles className="w-4 h-4 mr-2" />Tạo nội dung AI</>
            )}
          </Button>
        </div>

        {/* Quick tools */}
        <div className="bg-white border rounded-2xl p-4 space-y-2">
          <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Công cụ nhanh</p>
          {[
            { icon: Hash,      label: "AI Hashtag Generator" },
            { icon: ImageIcon, label: "AI Banner Generator" },
            { icon: Link2,     label: "URL Shortener" },
            { icon: QrCode,    label: "QR Code Generator" },
          ].map((t) => (
            <button key={t.label} className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-slate-50 text-sm text-slate-700 transition-colors">
              <t.icon className="w-4 h-4 text-slate-400" />{t.label}<ChevronRight className="w-3.5 h-3.5 text-slate-300 ml-auto" />
            </button>
          ))}
        </div>
      </div>

      {/* Right: generated content */}
      <div className="space-y-4">
        {!generated && (
          <div className="bg-white border border-dashed rounded-2xl h-80 flex flex-col items-center justify-center text-center px-6">
            <Bot className="w-12 h-12 text-slate-300 mb-3" />
            <p className="text-slate-500 font-medium">Chọn tin tuyển dụng và bấm "Tạo nội dung AI"</p>
            <p className="text-xs text-slate-400 mt-1">AI sẽ tự động viết nội dung cho từng nền tảng</p>
          </div>
        )}

        {generating && (
          <div className="bg-white border rounded-2xl h-80 flex flex-col items-center justify-center">
            <div className="w-12 h-12 rounded-2xl bg-violet-100 flex items-center justify-center mb-3 animate-pulse">
              <Sparkles className="w-6 h-6 text-violet-600" />
            </div>
            <p className="text-slate-600 font-medium">AI đang tạo nội dung...</p>
            <p className="text-xs text-slate-400 mt-1">Facebook × 3 · LinkedIn × 1 · Zalo × 1 · Telegram × 1</p>
          </div>
        )}

        {generated && filtered.length > 0 && (
          <>
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-700">
                {filtered.length} phiên bản · {PLATFORMS.find((p) => p.id === selectedPlatform)?.label}
              </p>
              <Button size="sm" variant="outline" onClick={handleAddToQueue}>
                <Plus className="w-3.5 h-3.5 mr-1.5" />Thêm tất cả vào Queue
              </Button>
            </div>
            <div className="space-y-3">
              {filtered.map((item, idx) => (
                <div key={idx} className="bg-white border rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <PlatformIcon platform={item.platform} />
                      <span className="text-xs font-semibold text-slate-600">{item.type} #{item.variant}</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button onClick={() => handleCopy(item.content)} className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
                        <Copy className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                      <button className="p-1.5 rounded-lg hover:bg-slate-100 transition-colors">
                        <Edit2 className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                      <Button size="sm" className="h-7 text-xs" onClick={handleAddToQueue}>
                        <Plus className="w-3 h-3 mr-1" />Queue
                      </Button>
                    </div>
                  </div>
                  <pre className="text-sm text-slate-700 whitespace-pre-wrap font-sans leading-relaxed bg-slate-50 rounded-xl px-3 py-2.5 text-xs">{item.content}</pre>
                </div>
              ))}
            </div>
          </>
        )}

        {generated && filtered.length === 0 && (
          <div className="bg-white border rounded-2xl p-8 text-center">
            <p className="text-slate-400 text-sm">Chưa có nội dung cho nền tảng này</p>
          </div>
        )}
      </div>
    </div>
  );
}

// ── Platform Management data ────────────────────────────────────────────────

type PlatformHealth = "ok" | "degraded" | "down" | "unconfigured";

interface OAuthPlatform {
  id: string;
  label: string;
  provider: string;
  icon: React.ElementType;
  color: string;
  bg: string;
  border: string;
  version: string;
  enabled: boolean;
  health: PlatformHealth;
  clientId: string;
  clientSecret: string;
  oauthUrl: string;
  tokenUrl: string;
  callbackUrl: string;
  scopes: string[];
  orgsConnected: number;
}

const OAUTH_PLATFORMS: OAuthPlatform[] = [
  {
    id: "facebook", label: "Facebook", provider: "Meta", icon: Facebook,
    color: "text-blue-600", bg: "bg-blue-50", border: "border-blue-200",
    version: "v23.0", enabled: true, health: "ok",
    clientId: "1234567890123456", clientSecret: "••••••••••••••••••••••••••••••••",
    oauthUrl: "https://www.facebook.com/v23.0/dialog/oauth",
    tokenUrl: "https://graph.facebook.com/v23.0/oauth/access_token",
    callbackUrl: "https://careerconnect.vn/oauth/callback/facebook",
    scopes: ["pages_manage_posts", "pages_read_engagement", "business_management", "pages_show_list"],
    orgsConnected: 14,
  },
  {
    id: "linkedin", label: "LinkedIn", provider: "Microsoft", icon: Linkedin,
    color: "text-indigo-600", bg: "bg-indigo-50", border: "border-indigo-200",
    version: "v2", enabled: true, health: "ok",
    clientId: "86abc123def456gh", clientSecret: "••••••••••••••••",
    oauthUrl: "https://www.linkedin.com/oauth/v2/authorization",
    tokenUrl: "https://www.linkedin.com/oauth/v2/accessToken",
    callbackUrl: "https://careerconnect.vn/oauth/callback/linkedin",
    scopes: ["r_organization_social", "w_organization_social", "r_basicprofile"],
    orgsConnected: 8,
  },
  {
    id: "zalo", label: "Zalo OA", provider: "VNG Corporation", icon: MessageCircle,
    color: "text-sky-600", bg: "bg-sky-50", border: "border-sky-200",
    version: "v2.0", enabled: true, health: "degraded",
    clientId: "zalo_app_12345", clientSecret: "••••••••••••••••",
    oauthUrl: "https://oauth.zaloapp.com/v4/oa/permission",
    tokenUrl: "https://oauth.zaloapp.com/v4/oa/access_token",
    callbackUrl: "https://careerconnect.vn/oauth/callback/zalo",
    scopes: ["oa.message", "oa.broadcast.followers", "oa.broadcast.tag"],
    orgsConnected: 5,
  },
  {
    id: "telegram", label: "Telegram", provider: "Telegram", icon: Send,
    color: "text-cyan-600", bg: "bg-cyan-50", border: "border-cyan-200",
    version: "Bot API 7.x", enabled: true, health: "ok",
    clientId: "bot7891234567:AA...", clientSecret: "••••••••••••••••",
    oauthUrl: "https://t.me/BotFather",
    tokenUrl: "https://api.telegram.org/bot<token>/",
    callbackUrl: "https://careerconnect.vn/oauth/callback/telegram",
    scopes: ["send_message", "post_to_channel"],
    orgsConnected: 11,
  },
  {
    id: "tiktok", label: "TikTok", provider: "ByteDance", icon: Globe,
    color: "text-pink-600", bg: "bg-pink-50", border: "border-pink-200",
    version: "v2", enabled: false, health: "unconfigured",
    clientId: "", clientSecret: "",
    oauthUrl: "https://www.tiktok.com/v2/auth/authorize/",
    tokenUrl: "https://open.tiktokapis.com/v2/oauth/token/",
    callbackUrl: "https://careerconnect.vn/oauth/callback/tiktok",
    scopes: ["video.upload", "video.list"],
    orgsConnected: 0,
  },
  {
    id: "x", label: "X (Twitter)", provider: "X Corp", icon: Globe,
    color: "text-slate-800", bg: "bg-slate-100", border: "border-slate-200",
    version: "v2 OAuth 2.0 PKCE", enabled: false, health: "unconfigured",
    clientId: "", clientSecret: "",
    oauthUrl: "https://twitter.com/i/oauth2/authorize",
    tokenUrl: "https://api.twitter.com/2/oauth2/token",
    callbackUrl: "https://careerconnect.vn/oauth/callback/x",
    scopes: ["tweet.read", "tweet.write", "users.read"],
    orgsConnected: 0,
  },
  {
    id: "threads", label: "Threads", provider: "Meta", icon: Globe,
    color: "text-slate-700", bg: "bg-slate-50", border: "border-slate-200",
    version: "v1.0", enabled: false, health: "unconfigured",
    clientId: "", clientSecret: "",
    oauthUrl: "https://threads.net/oauth/authorize",
    tokenUrl: "https://graph.threads.net/oauth/access_token",
    callbackUrl: "https://careerconnect.vn/oauth/callback/threads",
    scopes: ["threads_basic", "threads_content_publish"],
    orgsConnected: 0,
  },
];

const HEALTH_META: Record<PlatformHealth, { label: string; color: string; dot: string }> = {
  ok:           { label: "Hoạt động tốt",   color: "text-emerald-600", dot: "bg-emerald-500" },
  degraded:     { label: "Chậm / Lỗi nhẹ", color: "text-amber-600",   dot: "bg-amber-500"   },
  down:         { label: "Không phản hồi",  color: "text-red-600",     dot: "bg-red-500"     },
  unconfigured: { label: "Chưa cấu hình",   color: "text-slate-400",   dot: "bg-slate-300"   },
};

function PlatformManagementTab() {
  const { toast } = useToast();
  const [platforms, setPlatforms] = useState(OAUTH_PLATFORMS);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [editing, setEditing] = useState<Record<string, Partial<OAuthPlatform>>>({});

  const toggleEnable = (id: string) => {
    setPlatforms((prev) =>
      prev.map((p) =>
        p.id === id
          ? { ...p, enabled: !p.enabled, health: !p.enabled && p.clientId ? "ok" : (!p.enabled ? "unconfigured" : p.health) }
          : p
      )
    );
    const p = platforms.find((x) => x.id === id)!;
    toast({ title: p.enabled ? `Đã tắt ${p.label}` : `Đã bật ${p.label}`, description: p.enabled ? "Tổ chức sẽ không thấy nền tảng này." : "Tổ chức có thể kết nối ngay." });
  };

  const handleSave = (id: string) => {
    const delta = editing[id] ?? {};
    setPlatforms((prev) => prev.map((p) => p.id === id ? { ...p, ...delta } : p));
    setEditing((prev) => { const next = { ...prev }; delete next[id]; return next; });
    setExpanded(null);
    toast({ title: "Đã lưu cấu hình", description: "Platform cập nhật thành công." });
  };

  const patchEdit = (id: string, field: keyof OAuthPlatform, value: string) => {
    setEditing((prev) => ({ ...prev, [id]: { ...prev[id], [field]: value } }));
  };

  const enabledCount = platforms.filter((p) => p.enabled).length;

  return (
    <div className="space-y-5">
      {/* Summary bar */}
      <div className="bg-white border rounded-2xl p-4 flex items-center gap-6 flex-wrap">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center">
            <Server className="w-5 h-5 text-indigo-600" />
          </div>
          <div>
            <p className="text-sm font-semibold text-slate-800">{enabledCount} / {platforms.length} nền tảng đang bật</p>
            <p className="text-xs text-slate-400">Tổ chức chỉ thấy các nền tảng được Enable</p>
          </div>
        </div>
        <div className="h-8 w-px bg-slate-200 hidden sm:block" />
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <Building2 className="w-4 h-4 text-slate-400" />
          {platforms.reduce((s, p) => s + p.orgsConnected, 0)} tổ chức đã kết nối
        </div>
        <div className="flex items-center gap-2 text-sm text-slate-600">
          <ShieldCheck className="w-4 h-4 text-emerald-500" />
          {platforms.filter((p) => p.health === "ok").length} nền tảng healthy
        </div>
        {platforms.some((p) => p.health === "degraded") && (
          <div className="flex items-center gap-2 text-sm text-amber-600">
            <AlertCircle className="w-4 h-4" />
            {platforms.filter((p) => p.health === "degraded").length} nền tảng cần kiểm tra
          </div>
        )}
      </div>

      {/* Info banner */}
      <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 flex gap-3">
        <ShieldCheck className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
        <div className="text-sm text-blue-700">
          <span className="font-semibold">Kiến trúc SaaS: </span>
          Super Admin cấu hình OAuth App một lần cho mỗi nền tảng. Doanh nghiệp và Trường học tự đăng nhập OAuth và cấp quyền Fanpage/Channel của họ — CareerConnect không bao giờ lưu mật khẩu tài khoản.
        </div>
      </div>

      {/* Platform cards */}
      <div className="space-y-3">
        {platforms.map((p) => {
          const Icon = p.icon;
          const health = HEALTH_META[p.health];
          const isExpanded = expanded === p.id;
          const draft = editing[p.id] ?? {};

          return (
            <div key={p.id} className="bg-white border rounded-2xl overflow-hidden">
              {/* Card header */}
              <div className="flex items-center gap-4 px-5 py-4">
                <div className={`w-11 h-11 rounded-xl ${p.bg} flex items-center justify-center shrink-0`}>
                  <Icon className={`w-5 h-5 ${p.color}`} />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="font-semibold text-slate-800">{p.label}</p>
                    <span className="text-xs text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{p.provider}</span>
                    <span className="text-xs text-slate-400 font-mono bg-slate-100 px-2 py-0.5 rounded-full">{p.version}</span>
                  </div>
                  <div className="flex items-center gap-4 mt-1 flex-wrap">
                    <div className="flex items-center gap-1.5">
                      <span className={`w-1.5 h-1.5 rounded-full ${health.dot}`} />
                      <span className={`text-xs font-medium ${health.color}`}>{health.label}</span>
                    </div>
                    {p.enabled && p.clientId && (
                      <span className="text-xs text-slate-400 font-mono">
                        Client ID: {p.clientId.slice(0, 8)}…
                      </span>
                    )}
                    {p.orgsConnected > 0 && (
                      <div className="flex items-center gap-1 text-xs text-slate-500">
                        <Building2 className="w-3 h-3" />
                        {p.orgsConnected} tổ chức kết nối
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {/* Enable/Disable toggle */}
                  <button
                    onClick={() => toggleEnable(p.id)}
                    className="flex items-center gap-1.5 text-sm font-medium transition-colors"
                  >
                    {p.enabled ? (
                      <><ToggleRight className="w-7 h-7 text-emerald-500" /><span className="text-emerald-600">Enabled</span></>
                    ) : (
                      <><ToggleLeft className="w-7 h-7 text-slate-300" /><span className="text-slate-400">Disabled</span></>
                    )}
                  </button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setExpanded(isExpanded ? null : p.id)}
                    className="gap-1.5"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    Cấu hình
                    <ChevronDown className={`w-3.5 h-3.5 transition-transform ${isExpanded ? "rotate-180" : ""}`} />
                  </Button>
                </div>
              </div>

              {/* Expanded config form */}
              {isExpanded && (
                <div className="border-t border-slate-100 px-5 py-5 bg-slate-50/60 space-y-5">
                  <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5" />OAuth App Credentials — {p.label}
                  </p>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-600 block mb-1.5">Client ID / App ID</label>
                      <Input
                        defaultValue={p.clientId}
                        placeholder="Nhập Client ID từ Developer Console"
                        onChange={(e) => patchEdit(p.id, "clientId", e.target.value)}
                        className="font-mono text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 block mb-1.5">Client Secret / App Secret</label>
                      <Input
                        type="password"
                        defaultValue={p.clientSecret.startsWith("•") ? "" : p.clientSecret}
                        placeholder="Nhập Client Secret (mã hoá khi lưu)"
                        onChange={(e) => patchEdit(p.id, "clientSecret", e.target.value)}
                        className="font-mono text-sm bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 block mb-1.5">OAuth Authorization URL</label>
                      <Input
                        defaultValue={draft.oauthUrl ?? p.oauthUrl}
                        onChange={(e) => patchEdit(p.id, "oauthUrl", e.target.value)}
                        className="font-mono text-xs bg-white"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-600 block mb-1.5">Token Exchange URL</label>
                      <Input
                        defaultValue={draft.tokenUrl ?? p.tokenUrl}
                        onChange={(e) => patchEdit(p.id, "tokenUrl", e.target.value)}
                        className="font-mono text-xs bg-white"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="text-xs font-medium text-slate-600 block mb-1.5">Callback / Redirect URL</label>
                      <div className="flex gap-2">
                        <Input
                          defaultValue={draft.callbackUrl ?? p.callbackUrl}
                          onChange={(e) => patchEdit(p.id, "callbackUrl", e.target.value)}
                          className="font-mono text-xs bg-white flex-1"
                        />
                        <button
                          onClick={() => { navigator.clipboard.writeText(p.callbackUrl); toast({ title: "Đã sao chép Callback URL" }); }}
                          className="px-3 border rounded-xl hover:bg-white transition-colors shrink-0"
                        >
                          <Copy className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-400 mt-1">Dán URL này vào Developer Console của {p.provider} trong phần Redirect URIs</p>
                    </div>
                  </div>

                  {/* Scopes */}
                  <div>
                    <label className="text-xs font-medium text-slate-600 block mb-2">Scopes yêu cầu</label>
                    <div className="flex flex-wrap gap-1.5">
                      {p.scopes.map((s) => (
                        <span key={s} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-mono font-medium border ${p.bg} ${p.border} ${p.color}`}>
                          <CheckCircle2 className="w-3 h-3" />{s}
                        </span>
                      ))}
                    </div>
                    <p className="text-xs text-slate-400 mt-2">Đảm bảo App đã được phê duyệt các scopes này trên {p.provider} Developer Console</p>
                  </div>

                  {/* Health check */}
                  <div className="bg-white border rounded-xl p-3 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${health.dot}`} />
                      <span className="text-sm text-slate-700">Health Check: <span className={`font-medium ${health.color}`}>{health.label}</span></span>
                    </div>
                    <Button size="sm" variant="outline" onClick={() => toast({ title: `Đang kiểm tra ${p.label}…` })}>
                      <RefreshCw className="w-3.5 h-3.5 mr-1.5" />Test Connection
                    </Button>
                  </div>

                  {/* Actions */}
                  <div className="flex gap-2 pt-1">
                    <Button onClick={() => handleSave(p.id)} className="bg-blue-600 hover:bg-blue-700">
                      <CheckCircle2 className="w-4 h-4 mr-1.5" />Lưu cấu hình
                    </Button>
                    <Button variant="outline" onClick={() => { setExpanded(null); setEditing((prev) => { const n = { ...prev }; delete n[p.id]; return n; }); }}>
                      Huỷ
                    </Button>
                    <button
                      className="ml-auto flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-800"
                      onClick={() => window.open(`https://developers.${p.provider.toLowerCase().replace(/ /g, "")}.com`, "_blank")}
                    >
                      <ExternalLink className="w-3.5 h-3.5" />Xem {p.provider} Developer Docs
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Add future platform hint */}
      <div className="border-2 border-dashed border-slate-200 rounded-2xl p-5 flex items-center gap-4 opacity-60 hover:opacity-80 transition-opacity cursor-pointer">
        <div className="w-11 h-11 rounded-xl bg-slate-100 flex items-center justify-center">
          <Plus className="w-5 h-5 text-slate-400" />
        </div>
        <div>
          <p className="font-medium text-slate-600">Thêm nền tảng mới</p>
          <p className="text-xs text-slate-400">Pinterest, YouTube, Instagram Business… khi có OAuth App sẵn</p>
        </div>
      </div>
    </div>
  );
}

function QueueTab() {
  const { toast } = useToast();
  const [items, setItems] = useState(QUEUE_ITEMS);

  const handleApprove = (id: number) => {
    setItems((prev) => prev.map((item) => item.id === id ? { ...item, status: "approved" } : item));
    toast({ title: "Đã duyệt — bài sẽ được đăng đúng lịch" });
  };

  const handleRetry = (id: number) => {
    setItems((prev) => prev.map((item) => item.id === id ? { ...item, status: "publishing" } : item));
    toast({ title: "Đang thử lại..." });
    setTimeout(() => {
      setItems((prev) => prev.map((item) => item.id === id ? { ...item, status: "published" } : item));
      toast({ title: "Đã đăng thành công" });
    }, 2000);
  };

  const PIPELINE = ["draft", "ai_generated", "waiting", "approved", "scheduled", "publishing", "published", "failed"];

  return (
    <div className="space-y-4">
      {/* Pipeline overview */}
      <div className="bg-white border rounded-2xl p-4">
        <div className="flex items-center gap-1 overflow-x-auto">
          {PIPELINE.map((s, i) => {
            const count = items.filter((x) => x.status === s).length;
            const meta = STATUS_META[s];
            return (
              <div key={s} className="flex items-center gap-1 shrink-0">
                <div className={`flex flex-col items-center px-3 py-2 rounded-xl ${count > 0 ? meta.color : "bg-slate-50 text-slate-400"}`}>
                  <span className="text-lg font-bold">{count}</span>
                  <span className="text-xs whitespace-nowrap">{meta.label}</span>
                </div>
                {i < PIPELINE.length - 1 && <ChevronRight className="w-3.5 h-3.5 text-slate-300 shrink-0" />}
              </div>
            );
          })}
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border rounded-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-3.5 border-b">
          <p className="font-semibold text-slate-800">Publish Queue</p>
          <div className="flex gap-2">
            <Button size="sm" variant="outline"><Filter className="w-3.5 h-3.5 mr-1.5" />Lọc</Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3 text-left">Tin tuyển dụng</th>
                <th className="px-4 py-3 text-left">Nền tảng</th>
                <th className="px-4 py-3 text-left">Kênh</th>
                <th className="px-4 py-3 text-left">Loại</th>
                <th className="px-4 py-3 text-left">Trạng thái</th>
                <th className="px-4 py-3 text-left">Lên lịch</th>
                <th className="px-4 py-3 text-left">Hành động</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-5 py-3.5">
                    <p className="font-medium text-slate-700 truncate max-w-[180px]">{item.job}</p>
                    <p className="text-xs text-slate-400">{item.createdAt}</p>
                  </td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      <PlatformIcon platform={item.platform} />
                      <span className="text-slate-600 capitalize">{item.platform}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3.5 text-slate-600 text-xs max-w-[140px] truncate">{item.channel}</td>
                  <td className="px-4 py-3.5">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">{item.type}</span>
                  </td>
                  <td className="px-4 py-3.5"><StatusBadge status={item.status} /></td>
                  <td className="px-4 py-3.5 text-xs text-slate-500">{item.scheduledAt}</td>
                  <td className="px-4 py-3.5">
                    <div className="flex items-center gap-1.5">
                      {item.status === "waiting" && (
                        <Button size="sm" className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700" onClick={() => handleApprove(item.id)}>
                          <CheckCircle2 className="w-3 h-3 mr-1" />Duyệt
                        </Button>
                      )}
                      {item.status === "failed" && (
                        <Button size="sm" variant="outline" className="h-7 text-xs" onClick={() => handleRetry(item.id)}>
                          <RefreshCw className="w-3 h-3 mr-1" />Thử lại
                        </Button>
                      )}
                      {item.status === "published" && (
                        <button className="p-1.5 rounded-lg hover:bg-slate-100">
                          <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
                        </button>
                      )}
                      <button className="p-1.5 rounded-lg hover:bg-slate-100">
                        <Eye className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                      <button className="p-1.5 rounded-lg hover:bg-slate-100">
                        <Trash2 className="w-3.5 h-3.5 text-slate-400" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function HistoryTab() {
  return (
    <div className="bg-white border rounded-2xl overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3.5 border-b">
        <p className="font-semibold text-slate-800">Lịch sử đăng bài</p>
        <div className="flex gap-2">
          <Button size="sm" variant="outline"><Filter className="w-3.5 h-3.5 mr-1.5" />Lọc</Button>
          <Button size="sm" variant="outline"><Download className="w-3.5 h-3.5 mr-1.5" />Xuất Excel</Button>
        </div>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-xs font-semibold text-slate-500 uppercase tracking-wider">
            <tr>
              <th className="px-5 py-3 text-left">Tin tuyển dụng</th>
              <th className="px-4 py-3 text-left">Nền tảng</th>
              <th className="px-4 py-3 text-left">Kênh</th>
              <th className="px-4 py-3 text-left">Post ID</th>
              <th className="px-4 py-3 text-left">Thời gian</th>
              <th className="px-4 py-3 text-right">Reach</th>
              <th className="px-4 py-3 text-right">Clicks</th>
              <th className="px-4 py-3 text-right">Applies</th>
              <th className="px-4 py-3 text-left">Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-50">
            {HISTORY_ITEMS.map((h) => (
              <tr key={h.id} className="hover:bg-slate-50/50 transition-colors">
                <td className="px-5 py-3.5">
                  <p className="font-medium text-slate-700 truncate max-w-[160px]">{h.job}</p>
                </td>
                <td className="px-4 py-3.5">
                  <div className="flex items-center gap-1.5">
                    <PlatformIcon platform={h.platform} />
                    <span className="text-slate-600 capitalize text-xs">{h.platform}</span>
                  </div>
                </td>
                <td className="px-4 py-3.5 text-xs text-slate-500 max-w-[130px] truncate">{h.channel}</td>
                <td className="px-4 py-3.5 font-mono text-xs text-slate-500">{h.postId}</td>
                <td className="px-4 py-3.5 text-xs text-slate-500">{h.publishedAt}</td>
                <td className="px-4 py-3.5 text-right text-sm font-medium text-slate-700">{h.reach > 0 ? h.reach.toLocaleString() : "—"}</td>
                <td className="px-4 py-3.5 text-right text-sm font-medium text-slate-700">{h.clicks > 0 ? h.clicks : "—"}</td>
                <td className="px-4 py-3.5 text-right">
                  {h.applies > 0 ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold text-sm">
                      <ArrowUpRight className="w-3 h-3" />{h.applies}
                    </span>
                  ) : "—"}
                </td>
                <td className="px-4 py-3.5"><StatusBadge status={h.status} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function AnalyticsTab() {
  const WEEKLY = [
    { day: "T2", posts: 4, reach: 1820, clicks: 78 },
    { day: "T3", posts: 6, reach: 2340, clicks: 102 },
    { day: "T4", posts: 3, reach: 980,  clicks: 41 },
    { day: "T5", posts: 8, reach: 3240, clicks: 140 },
    { day: "T6", posts: 7, reach: 2780, clicks: 121 },
    { day: "T7", posts: 2, reach: 640,  clicks: 28  },
    { day: "CN", posts: 1, reach: 280,  clicks: 9   },
  ];
  const maxReach = Math.max(...WEEKLY.map((w) => w.reach));
  const maxClicks = Math.max(...WEEKLY.map((w) => w.clicks));

  return (
    <div className="space-y-6">
      <div className="grid md:grid-cols-2 gap-6">
        {/* Reach chart */}
        <div className="bg-white border rounded-2xl p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Lượt tiếp cận theo ngày</h3>
          <div className="flex items-end gap-2 h-40">
            {WEEKLY.map((w) => (
              <div key={w.day} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-xs text-slate-400">{w.reach > 999 ? `${(w.reach/1000).toFixed(1)}k` : w.reach}</span>
                <div className="w-full bg-blue-500 rounded-t-lg opacity-80 hover:opacity-100 transition-opacity"
                  style={{ height: `${Math.max((w.reach / maxReach) * 100, 4)}%` }} />
                <span className="text-xs text-slate-500">{w.day}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Clicks chart */}
        <div className="bg-white border rounded-2xl p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Lượt click theo ngày</h3>
          <div className="flex items-end gap-2 h-40">
            {WEEKLY.map((w) => (
              <div key={w.day} className="flex-1 flex flex-col items-center gap-1">
                <span className="text-xs text-slate-400">{w.clicks}</span>
                <div className="w-full bg-emerald-500 rounded-t-lg opacity-80 hover:opacity-100 transition-opacity"
                  style={{ height: `${Math.max((w.clicks / maxClicks) * 100, 4)}%` }} />
                <span className="text-xs text-slate-500">{w.day}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Per-platform breakdown */}
      <div className="bg-white border rounded-2xl p-5">
        <h3 className="font-semibold text-slate-800 mb-4">Chi tiết theo nền tảng (7 ngày)</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              <tr>
                <th className="py-2 text-left">Nền tảng</th>
                <th className="px-4 py-2 text-right">Bài đăng</th>
                <th className="px-4 py-2 text-right">Reach</th>
                <th className="px-4 py-2 text-right">Clicks</th>
                <th className="px-4 py-2 text-right">CTR</th>
                <th className="px-4 py-2 text-right">Applies</th>
                <th className="px-4 py-2 text-right">Cost/Apply</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {[
                { platform: "facebook", posts: 18, reach: 7240, clicks: 312, applies: 18 },
                { platform: "linkedin",  posts: 8,  reach: 2140, clicks: 87,  applies: 5  },
                { platform: "telegram",  posts: 12, reach: 3200, clicks: 218, applies: 12 },
                { platform: "zalo",      posts: 6,  reach: 1580, clicks: 63,  applies: 3  },
              ].map((r) => (
                <tr key={r.platform} className="hover:bg-slate-50/50">
                  <td className="py-3">
                    <div className="flex items-center gap-2">
                      <PlatformIcon platform={r.platform} />
                      <span className="font-medium text-slate-700 capitalize">{r.platform}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-right text-slate-600">{r.posts}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{r.reach.toLocaleString()}</td>
                  <td className="px-4 py-3 text-right text-slate-600">{r.clicks}</td>
                  <td className="px-4 py-3 text-right font-medium text-blue-600">{((r.clicks / r.reach) * 100).toFixed(1)}%</td>
                  <td className="px-4 py-3 text-right font-semibold text-emerald-600">{r.applies}</td>
                  <td className="px-4 py-3 text-right text-slate-500">—</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

function SettingsTab() {
  const { toast } = useToast();
  return (
    <div className="max-w-2xl space-y-5">
      <div className="bg-white border rounded-2xl p-5 space-y-4">
        <h3 className="font-semibold text-slate-800">AI Content Settings</h3>
        <div>
          <label className="text-sm font-medium text-slate-700 block mb-1.5">Tone of Voice mặc định</label>
          <select className="w-full border rounded-xl px-3 py-2 text-sm">
            <option>Chuyên nghiệp & Nhiệt huyết</option>
            <option>Thân thiện & Gần gũi</option>
            <option>Ngắn gọn & Súc tích</option>
          </select>
        </div>
        <div>
          <label className="text-sm font-medium text-slate-700 block mb-1.5">Ngôn ngữ mặc định</label>
          <select className="w-full border rounded-xl px-3 py-2 text-sm">
            <option>Tiếng Việt</option>
            <option>English</option>
            <option>Song ngữ Việt – Anh</option>
          </select>
        </div>
        <div className="flex items-center justify-between py-2">
          <div>
            <p className="text-sm font-medium text-slate-700">Tự động sinh nội dung khi đăng tin</p>
            <p className="text-xs text-slate-400">AI tự động tạo khi recruiter đăng job mới</p>
          </div>
          <div className="w-10 h-6 bg-emerald-500 rounded-full relative cursor-pointer">
            <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow" />
          </div>
        </div>
        <div className="flex items-center justify-between py-2">
          <div>
            <p className="text-sm font-medium text-slate-700">Yêu cầu duyệt trước khi đăng</p>
            <p className="text-xs text-slate-400">Mọi bài đều cần Employer Admin phê duyệt</p>
          </div>
          <div className="w-10 h-6 bg-emerald-500 rounded-full relative cursor-pointer">
            <div className="absolute right-1 top-1 w-4 h-4 bg-white rounded-full shadow" />
          </div>
        </div>
      </div>

      <div className="bg-white border rounded-2xl p-5 space-y-4">
        <h3 className="font-semibold text-slate-800">Lịch đăng tự động</h3>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Giờ đăng Facebook</label>
            <Input type="time" defaultValue="09:00" />
          </div>
          <div>
            <label className="text-xs font-medium text-slate-500 mb-1.5 block">Giờ đăng LinkedIn</label>
            <Input type="time" defaultValue="10:00" />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {["T2","T3","T4","T5","T6"].map((d) => (
            <button key={d} className="px-3 py-1.5 rounded-xl bg-blue-600 text-white text-sm font-medium">{d}</button>
          ))}
          {["T7","CN"].map((d) => (
            <button key={d} className="px-3 py-1.5 rounded-xl border text-slate-500 text-sm font-medium hover:bg-slate-50">{d}</button>
          ))}
        </div>
      </div>

      <Button onClick={() => toast({ title: "Đã lưu cài đặt" })}>Lưu cài đặt</Button>
    </div>
  );
}

// ── Main Component ─────────────────────────────────────────────────────────

export default function SocialMarketing() {
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");

  return (
    <SuperAdminLayout>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold text-slate-800 flex items-center gap-2.5">
              <div className="w-8 h-8 shrink-0 rounded-xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center">
                <Share2 className="w-4 h-4 text-white" />
              </div>
              Social Marketing Center
            </h1>
            <p className="text-slate-500 text-sm mt-1">AI tự động tạo và đăng nội dung tuyển dụng lên mạng xã hội</p>
          </div>
          <Button className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white hover:opacity-90">
            <Zap className="w-4 h-4 mr-2" />Tạo chiến dịch mới
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex items-center gap-0.5 bg-slate-100 p-1 rounded-2xl w-fit max-w-full overflow-x-auto">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button key={tab.id} onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 shrink-0 px-3 py-2 rounded-xl text-sm font-medium transition-all whitespace-nowrap ${
                  active ? "bg-white text-slate-800 shadow-sm" : "text-slate-500 hover:text-slate-700"
                }`}>
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
                {tab.badge && (
                  <span className={`text-xs px-1.5 py-0.5 rounded-full font-bold ${active ? "bg-blue-600 text-white" : "bg-slate-300 text-slate-600"}`}>
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Content */}
        {activeTab === "dashboard"  && <DashboardTab />}
        {activeTab === "ai-content" && <AIContentTab />}
        {activeTab === "platforms"  && <PlatformManagementTab />}
        {activeTab === "queue"      && <QueueTab />}
        {activeTab === "history"    && <HistoryTab />}
        {activeTab === "analytics"  && <AnalyticsTab />}
        {activeTab === "settings"   && <SettingsTab />}
      </div>
    </SuperAdminLayout>
  );
}
