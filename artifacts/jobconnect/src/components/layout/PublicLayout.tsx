import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { PUBLIC_MENU_GROUPS, type PublicMenuItem } from "@/lib/public-navigation";
import { websiteNavigation, type WebsiteNavigationGroup } from "@/lib/website-navigation";
import { buildHeaderMenus, isHeaderMenuActive, type HeaderColumn, type HeaderIcon, type HeaderLink, type HeaderMenu } from "@/lib/header-navigation";
import { useWebsite } from "@/hooks/use-website";
import { BLOG_CATEGORIES, BLOG_MENU_ITEMS, sortedPosts } from "@/data/blog";
import { useMeta } from "@/recruitment/api";
import { TOOLS_MENU_ITEMS } from "@/data/tools";
import AdmissionsDataMode from "@/components/AdmissionsDataMode";
import MobileTabBar from "@/components/layout/MobileTabBar";
import SignInGate from "@/components/auth/SignInGate";
import { isAdmissionsDemoPath } from "@/pages/admissions-demo/paths";
import {
  ArrowRight, BookOpen, Brain, BriefcaseBusiness, Building2, Bus, Calculator, CalendarDays, ChevronDown, ChevronRight,
  Compass, FileText, GraduationCap, Heart, LayoutDashboard, Library, Link2, LogIn, Mail, Map, MapPin, Megaphone, Menu,
  Newspaper, Phone, Route, School, Search, ShieldCheck, Sparkles, Target, UserRound, Wallet, X, type LucideIcon,
} from "lucide-react";

const ICONS: Record<HeaderIcon, LucideIcon> = {
  briefcase: BriefcaseBusiness, search: Search, heart: Heart, graduation: GraduationCap, scroll: FileText, building: Building2,
  bus: Bus, calendar: CalendarDays, megaphone: Megaphone, layout: LayoutDashboard, school: School, book: BookOpen, map: Map,
  compass: Compass, user: UserRound, route: Route, target: Target, library: Library, wallet: Wallet, calculator: Calculator,
  shield: ShieldCheck, brain: Brain, newspaper: Newspaper, sparkles: Sparkles, link: Link2,
};

const PORTALS = [
  { href: "/student", label: "Sinh viên", desc: "Học tập và cơ hội dành cho sinh viên", icon: GraduationCap },
  { href: "/candidate", label: "Ứng viên", desc: "Hồ sơ, việc làm và ứng tuyển", icon: UserRound },
  { href: "/employer", label: "Nhà tuyển dụng", desc: "Không gian dành cho doanh nghiệp", icon: BriefcaseBusiness },
  { href: "/school-admin", label: "Trường học", desc: "Khu vực quản lý dành cho trường", icon: School },
];

const FOOTER_COLUMNS = [
  { title: "Người tìm việc", links: [{ label: "Việc làm", href: "/viec-lam" }, { label: "Việc cho người mới", href: "/viec-lam?cap-bac=fresher" }, { label: "Việc từ xa / hybrid", href: "/viec-lam?hinh-thuc=remote,hybrid" }, { label: "Tra cứu lương", href: "/luong" }, { label: "Tin đã lưu", href: "/saved" }] },
  { title: "Học sinh & sinh viên", links: [{ label: "Thực tập", href: "/thuc-tap" }, { label: "Trường học", href: "/truong-hoc" }, { label: "Ngành học", href: "/nganh-hoc" }, { label: "Điểm chuẩn", href: "/diem-chuan" }, { label: "Tính khả năng đậu đại học", href: "/cong-cu/kha-nang-dau-dai-hoc" }, { label: "Bản đồ 360° chọn ngành", href: "/dinh-huong/ban-do-360" }, { label: "Khám phá bản thân", href: "/dinh-huong/ban-than" }] },
  { title: "Nhà tuyển dụng & nhà trường", links: [{ label: "Giải pháp cho nhà tuyển dụng", href: "/nha-tuyen-dung" }, { label: "Giải pháp cho nhà trường", href: "/nha-truong" }, { label: "Đăng tin tuyển dụng", href: "/dang-tin" }, { label: "Danh bạ doanh nghiệp", href: "/doanh-nghiep" }, { label: "Không gian nhà tuyển dụng", href: "/employer" }, { label: "Không gian nhà trường", href: "/school-admin" }] },
  { title: "Công cụ & cẩm nang", links: [{ label: "Tính lương Gross – Net", href: "/cong-cu/tinh-luong-gross-net" }, { label: "Quyết toán thuế TNCN", href: "/cong-cu/tinh-thue-tncn" }, { label: "Câu hỏi phỏng vấn", href: "/cong-cu/cau-hoi-phong-van" }, { label: "Trắc nghiệm tính cách", href: "/cong-cu/trac-nghiem-tinh-cach" }, { label: "Blog hướng nghiệp", href: "/blog" }] },
];

const BLOG_DESCRIPTIONS = Object.fromEntries(BLOG_CATEGORIES.map((category) => [`blog-${category.slug}`, category.description]));
const LATEST_POSTS = sortedPosts().slice(0, 5).map((post) => ({ id: `blog-post-${post.slug}`, label: post.title, href: `/blog/${post.slug}` }));

const COLUMN_WIDTH = 248;
const PROMO_WIDTH = 272;

export default function PublicLayout({ children }: { children: ReactNode }) {
  const { data: features } = useSiteFeatures();
  const website = useWebsite();
  const meta = useMeta();
  const [location] = useLocation();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [panelLeft, setPanelLeft] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const [myCareerOpen, setMyCareerOpen] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);

  const menus = useMemo(() => {
    const configured: WebsiteNavigationGroup[] = website.data
      ? websiteNavigation(website.data.document.menus)
      : [{ id: "home", label: "Trang chủ", href: "/", items: [] }, { id: "jobs", label: "Việc làm", href: "/viec-lam", items: [] }, ...PUBLIC_MENU_GROUPS];
    const available = (item: PublicMenuItem) => !item.feature || features?.[item.feature] === true;
    return buildHeaderMenus(configured, {
      tools: TOOLS_MENU_ITEMS,
      blog: BLOG_MENU_ITEMS,
      industries: meta.data?.industries,
      provinces: meta.data?.provinces,
      blogDescriptions: BLOG_DESCRIPTIONS,
      latestPosts: LATEST_POSTS,
    }, available);
  }, [website.data, features, meta.data]);

  const closeAll = useCallback(() => {
    window.clearTimeout(closeTimer.current);
    setOpenMenu(null);
    setMyCareerOpen(false);
    setMobileOpen(false);
    setMobileGroup(null);
  }, []);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") closeAll(); };
    const onPointerDown = (event: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(event.target as Node)) {
        setOpenMenu(null);
        setMyCareerOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
    };
  }, [closeAll]);

  useEffect(() => { closeAll(); }, [location, closeAll]);

  useEffect(() => {
    if (!mobileOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = previous; };
  }, [mobileOpen]);

  const active = (href: string) => href === "/" ? location === "/" : location === href || location.startsWith(`${href}/`);

  function openGroupMenu(menu: HeaderMenu, anchor: HTMLElement) {
    window.clearTimeout(closeTimer.current);
    const rect = anchor.getBoundingClientRect();
    const width = Math.min(panelWidth(menu), window.innerWidth - 24);
    setPanelLeft(Math.max(12, Math.min(rect.left + rect.width / 2 - width / 2, window.innerWidth - width - 12)));
    setOpenMenu(menu.id);
    setMyCareerOpen(false);
  }
  const scheduleClose = () => {
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpenMenu(null), 140);
  };
  const cancelClose = () => window.clearTimeout(closeTimer.current);

  return (
    <div className="flex min-h-[100dvh] flex-col bg-white text-[#172235]">
      <header ref={headerRef} className="sticky top-0 z-50 border-b border-[#e7e9ee] bg-white shadow-[0_2px_12px_rgba(20,31,52,.04)]">
        <div className="mx-auto flex h-16 max-w-[1500px] items-center gap-4 px-4 sm:px-7">
          <Link href="/" onClick={closeAll} className="group flex shrink-0 items-center gap-2" data-testid="link-public-home">
            <span className="flex h-9 w-9 items-center justify-center rounded-[10px] bg-gradient-to-br from-[#d22a55] to-[#a91840] text-white shadow-[0_4px_12px_-4px_rgba(197,30,75,.6)]">
              <BriefcaseBusiness className="h-[18px] w-[18px]" strokeWidth={2.3} />
            </span>
            <span className="font-display text-[1.08rem] font-extrabold tracking-[-.05em] text-[#172235]">
              Career<span className="text-[#bd1e46]">Connect</span><span className="font-semibold text-[#858d9a]">.vn</span>
            </span>
          </Link>

          <nav className="ml-2 hidden h-full min-w-0 flex-1 items-stretch xl:flex 2xl:ml-6" aria-label="Điều hướng chính">
            {menus.map((menu) => {
              const isActive = isHeaderMenuActive(menu, active);
              if (!menu.columns.length) {
                return <Link key={menu.id} href={menu.href!} onClick={closeAll} className={navItemClass(false, isActive)} data-testid={`link-nav-${menu.id}`}>{menu.label}{isActive && <ActiveBar />}</Link>;
              }
              const expanded = openMenu === menu.id;
              return (
                <div key={menu.id} className="relative flex" onMouseEnter={(event) => openGroupMenu(menu, event.currentTarget)} onMouseLeave={scheduleClose}>
                  <button
                    type="button"
                    onClick={(event) => expanded ? setOpenMenu(null) : openGroupMenu(menu, event.currentTarget.parentElement!)}
                    aria-expanded={expanded}
                    aria-controls={`mega-${menu.id}`}
                    className={navItemClass(expanded, isActive)}
                    data-testid={`button-menu-${menu.id}`}
                  >
                    {menu.label}
                    <ChevronDown className={`h-3.5 w-3.5 opacity-60 transition-transform duration-200 ${expanded ? "rotate-180" : ""}`} />
                    {(isActive || expanded) && <ActiveBar />}
                  </button>
                  {expanded && (
                    <div id={`mega-${menu.id}`} className="fixed top-16 z-50 pt-0" style={{ left: panelLeft, width: Math.min(panelWidth(menu), window.innerWidth - 24) }} onMouseEnter={cancelClose} onMouseLeave={scheduleClose}>
                      <MegaPanel menu={menu} active={active} onNavigate={closeAll} />
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="ml-auto hidden shrink-0 items-center gap-1.5 xl:flex">
            {import.meta.env.DEV && (
              <Link href="/portal-preview" onClick={closeAll} className="whitespace-nowrap rounded-md px-2 py-2 text-[12px] font-medium text-[#6b7586] hover:text-[#bd1e46]" data-testid="link-header-portal-preview">
                Xem portal
              </Link>
            )}
            <Link href="/search" onClick={closeAll} aria-label="Tìm kiếm" className="inline-flex h-9 w-9 items-center justify-center rounded-full text-[#39445a] transition hover:bg-[#f4f5f8] hover:text-[#bd1e46]" data-testid="link-header-search">
              <Search className="h-[18px] w-[18px]" />
            </Link>
            <Link href="/nha-tuyen-dung" onClick={closeAll} className="hidden items-center gap-1.5 whitespace-nowrap rounded-md px-2.5 py-2 text-[13px] font-semibold text-[#39445a] transition hover:text-[#bd1e46] 2xl:inline-flex" data-testid="link-header-employer">
              <Building2 className="h-4 w-4" /> Nhà tuyển dụng
            </Link>
            <span className="mx-1 hidden h-5 w-px bg-[#e3e6ec] 2xl:block" aria-hidden />
            <div className="relative">
              <button type="button" onClick={() => { setMyCareerOpen((value) => !value); setOpenMenu(null); }} aria-expanded={myCareerOpen} className="inline-flex items-center gap-1.5 rounded-md px-2.5 py-2 text-[13px] font-semibold text-[#172235] transition hover:text-[#bd1e46] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#bd1e46]" data-testid="button-my-careerconnect">
                <LogIn className="h-4 w-4" /> Đăng nhập <ChevronDown className={`h-3 w-3 opacity-60 transition-transform ${myCareerOpen ? "rotate-180" : ""}`} />
              </button>
              {myCareerOpen && <PortalDropdown onNavigate={closeAll} />}
            </div>
            <Link href="/sign-up" onClick={closeAll} className="ml-1 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-[#bd1e46] px-4 py-2 text-[13px] font-semibold text-white shadow-[0_6px_16px_-8px_rgba(213,0,61,.8)] transition hover:bg-[#a91840]" data-testid="link-header-sign-up">
              <Sparkles className="h-3.5 w-3.5" /> <span className="hidden 2xl:inline">Bắt đầu miễn phí</span><span className="2xl:hidden">Đăng ký</span>
            </Link>
          </div>

          <div className="ml-auto flex items-center gap-1 xl:hidden">
            <Link href="/sign-in" onClick={closeAll} className="mr-1 hidden h-10 items-center gap-1.5 rounded-full bg-[#bd1e46] px-4 text-[13px] font-semibold text-white sm:inline-flex" data-testid="link-tablet-sign-in"><LogIn className="h-4 w-4" /> Đăng nhập</Link>
            <Link href="/search" onClick={closeAll} aria-label="Tìm kiếm" className="inline-flex h-10 w-10 items-center justify-center rounded-full text-[#333f55] hover:bg-[#f4f5f8]" data-testid="link-mobile-search">
              <Search className="h-5 w-5" />
            </Link>
            <button type="button" className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#333f55] hover:bg-[#f4f5f8]" onClick={() => setMobileOpen((value) => !value)} aria-label={mobileOpen ? "Đóng menu" : "Mở menu"} aria-expanded={mobileOpen} data-testid="button-mobile-menu">
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <MobileMenu menus={menus} active={active} openGroup={mobileGroup} onToggleGroup={(id) => setMobileGroup((value) => value === id ? null : id)} onNavigate={closeAll} />
        )}
      </header>

      <MobileTabBar location={location} onNavigate={closeAll} />
      <SignInGate />
      <main className="flex-1">
        {website.isError && <p role="status" className="bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">Chưa tải được nội dung website đã xuất bản. Đang hiển thị cấu hình gốc.</p>}
        {isAdmissionsDemoPath(location) && <AdmissionsDataMode />}
        {children}
      </main>

      <footer className="cc-grain relative isolate overflow-hidden bg-[#0b1220] text-[#c4ccda]">
        <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute -left-32 -top-32 h-96 w-96 rounded-full bg-[#bd1e46]/25 blur-3xl" />
          <div className="absolute -right-24 bottom-0 h-80 w-80 rounded-full bg-[#ff8aa2]/10 blur-3xl" />
          <p className="cc-accent absolute -bottom-10 right-4 select-none text-[160px] leading-none text-white/[.03] sm:text-[220px]">CareerConnect</p>
        </div>
        <div className="mx-auto max-w-[1200px] px-4 pt-8 sm:px-8 sm:pt-10 lg:pt-14">
          <div className="flex flex-col items-start justify-between gap-5 rounded-[24px] border border-white/10 bg-gradient-to-r from-[#bd1e46]/25 via-white/[.04] to-[#ffa93e]/10 p-5 backdrop-blur sm:flex-row sm:items-center sm:p-8">
            <div>
              <p className="font-display text-xl font-bold tracking-[-.02em] text-white sm:text-2xl">Bước tiếp theo của bạn <span className="cc-accent text-[#ff8aa2]">bắt đầu từ đây</span></p>
              <p className="mt-1 text-sm text-[#aab6cc]">Tạo hồ sơ một lần, dùng cho cả thực tập, việc làm và cơ hội từ trường của bạn.</p>
            </div>
            <div className="grid w-full shrink-0 grid-cols-2 gap-2.5 sm:flex sm:w-auto sm:gap-3">
              <Link href="/viec-lam" className="inline-flex items-center justify-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-bold text-[#0b1220] transition hover:-translate-y-0.5">Tìm việc ngay</Link>
              <Link href="/sign-up" className="inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full border border-white/25 px-3 sm:px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">Tạo hồ sơ miễn phí</Link>
            </div>
          </div>
        </div>
        <div className="mx-auto max-w-[1200px] px-5 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-8 sm:px-8 sm:pt-10 lg:py-14">
          <div className="grid gap-x-6 border-b border-white/10 pb-5 sm:grid-cols-2 sm:gap-y-9 sm:pb-9 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1fr]">
            <div className="pb-6 sm:col-span-2 sm:pb-0 lg:col-span-1">
              <Link href="/" className="inline-flex items-center gap-2 font-display text-sm font-bold text-white" data-testid="link-footer-home">
                <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#d22a55] to-[#8e1a3b] text-white shadow-lg shadow-blue-900/50"><BriefcaseBusiness className="h-4 w-4" /></span>
                <span>Career<span className="text-[#f15b78]">Connect</span><span className="font-medium text-white/50">.vn</span></span>
              </Link>
              <p className="mt-4 max-w-sm text-xs leading-6">{website.data?.document.footer.intro ?? "CareerConnect.vn — nền tảng kết nối việc làm, thực tập và tuyển sinh."}</p>
              <div className="mt-4 flex flex-wrap gap-x-5 gap-y-1 text-[13px] lg:block lg:space-y-2 lg:text-xs">
                <a href="tel:19000000" className="flex items-center gap-2 py-1.5 hover:text-white lg:py-0"><Phone className="h-3.5 w-3.5" />1900 0000</a>
                <a href="mailto:lienhe@careerconnect.vn" className="flex items-center gap-2 py-1.5 hover:text-white lg:py-0"><Mail className="h-3.5 w-3.5" />lienhe@careerconnect.vn</a>
                <span className="flex items-center gap-2 py-1.5 lg:py-0"><MapPin className="h-3.5 w-3.5" />Hà Nội, Việt Nam</span>
              </div>
            </div>
            {FOOTER_COLUMNS.map((column) => (
              <FooterColumn key={column.title} title={column.title} links={column.links} />
            ))}
          </div>
          <div className="flex flex-col gap-2 pt-5 text-[11px] sm:flex-row sm:items-center sm:justify-between">
            <span>{website.data?.document.footer.copyright ?? "© 2026 CareerConnect.vn"}. Bảo lưu mọi quyền.</span>
            <nav aria-label="Chính sách" className="flex flex-wrap gap-x-4 [&>a]:py-1.5 sm:gap-y-1 sm:[&>a]:py-0">{[["Giới thiệu", "/gioi-thieu"], ["Liên hệ", "/lien-he"], ["Hỏi đáp", "/hoi-dap"], ["Tìm việc an toàn", "/tim-viec-an-toan"], ["Quy chế hoạt động", "/quy-che-hoat-dong"], ["Điều khoản sử dụng", "/dieu-khoan-su-dung"], ["Chính sách bảo mật", "/chinh-sach-bao-mat"]].map(([label, href]) => <Link key={href} href={href} className="hover:text-white">{label}</Link>)}</nav>
          </div>
        </div>
      </footer>
    </div>
  );
}

/** Footer links: a tap-to-open list on phones (four long lists would be a screen and a half), always open from tablets up. */
function FooterColumn({ title, links }: { title: string; links: Array<{ label: string; href: string }> }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="border-t border-white/10 sm:border-0">
      <h2 className="hidden text-xs font-bold text-white sm:block">{title}</h2>
      <button type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} className="flex min-h-12 w-full items-center justify-between text-left text-sm font-bold text-white sm:hidden">
        {title}<ChevronDown className={`h-4 w-4 opacity-60 transition-transform ${open ? "rotate-180" : ""}`} aria-hidden />
      </button>
      <ul className={`${open ? "block" : "hidden"} pb-3 sm:mt-3 sm:block sm:space-y-2 sm:pb-0`}>
        {links.map((item) => <li key={item.label}><Link href={item.href} className="block py-2 text-[13px] leading-5 text-[#c4ccda] transition hover:text-white sm:inline sm:py-0 sm:text-xs">{item.label}</Link></li>)}
      </ul>
    </div>
  );
}

function panelWidth(menu: HeaderMenu) {
  return menu.columns.length * COLUMN_WIDTH + (menu.promo ? PROMO_WIDTH : 0) + 40;
}

function navItemClass(expanded: boolean, active: boolean) {
  return `relative inline-flex items-center gap-1 whitespace-nowrap px-2.5 text-[14px] font-semibold 2xl:px-3.5 transition-colors ${expanded || active ? "text-[#bd1e46]" : "text-[#2b364b] hover:text-[#bd1e46]"}`;
}

function ActiveBar() {
  return <span className="pointer-events-none absolute inset-x-2 -bottom-px h-[3px] rounded-t-full bg-[#bd1e46]" aria-hidden />;
}

function MegaPanel({ menu, active, onNavigate }: { menu: HeaderMenu; active: (href: string) => boolean; onNavigate: () => void }) {
  return (
    <div className="overflow-hidden rounded-b-2xl border border-t-0 border-[#e4e7ed] bg-white shadow-[0_28px_60px_-28px_rgba(20,31,52,.38)]" style={{ maxHeight: "calc(100dvh - 80px)" }} data-testid={`mega-panel-${menu.id}`}>
      <div className="flex max-h-[calc(100dvh-140px)] overflow-y-auto">
        <div className="grid flex-1 gap-x-2 gap-y-5 p-5" style={{ gridTemplateColumns: `repeat(${menu.columns.length}, minmax(0, 1fr))` }}>
          {menu.columns.map((column) => <MegaColumn key={column.id} column={column} active={active} onNavigate={onNavigate} />)}
        </div>
        {menu.promo && (
          <div className="m-3 ml-0 flex shrink-0 flex-col justify-between rounded-xl bg-gradient-to-br from-[#2a0c1a] via-[#5d1230] to-[#bd1e46] p-5 text-white" style={{ width: PROMO_WIDTH - 12 }}>
            <div>
              <span className="inline-flex rounded-full bg-white/15 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[.14em] text-white/90">{menu.promo.eyebrow}</span>
              <p className="mt-3 font-display text-[19px] font-extrabold leading-tight tracking-[-.02em]">{menu.promo.title}</p>
              <p className="mt-2 text-[12.5px] leading-5 text-white/75">{menu.promo.text}</p>
            </div>
            <Link href={menu.promo.href} onClick={onNavigate} className="mt-5 inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-bold text-[#a91840] transition hover:bg-[#fff1f4]" data-testid={`link-mega-promo-${menu.id}`}>
              {menu.promo.cta} <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        )}
      </div>
      {menu.all && (
        <div className="flex items-center justify-between border-t border-[#eef0f4] bg-[#f8f9fb] px-5 py-3">
          <span className="text-[12px] text-[#7d8797]">CareerConnect.vn · {menu.label}</span>
          <Link href={menu.all.href} onClick={onNavigate} className="inline-flex items-center gap-1 text-[13px] font-semibold text-[#bd1e46] hover:underline" data-testid={`link-mega-all-${menu.id}`}>
            {menu.all.label} <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      )}
    </div>
  );
}

function MegaColumn({ column, active, onNavigate }: { column: HeaderColumn; active: (href: string) => boolean; onNavigate: () => void }) {
  return (
    <div className="min-w-0">
      {column.href
        ? <Link href={column.href} onClick={onNavigate} className="group mb-2 flex items-center gap-1 px-2.5 text-[11px] font-bold uppercase tracking-[.12em] text-[#8a93a3] hover:text-[#bd1e46]">{column.title}<ChevronRight className="h-3 w-3 opacity-0 transition group-hover:opacity-100" /></Link>
        : <p className="mb-2 px-2.5 text-[11px] font-bold uppercase tracking-[.12em] text-[#8a93a3]">{column.title}</p>}
      <ul className={column.rich ? "grid gap-0.5" : "grid"}>
        {column.links.map((item) => <li key={item.id}>{column.rich ? <RichLink item={item} active={active(item.href)} onNavigate={onNavigate} /> : <PlainLink item={item} active={active(item.href)} onNavigate={onNavigate} />}</li>)}
      </ul>
    </div>
  );
}

function RichLink({ item, active, onNavigate }: { item: HeaderLink; active: boolean; onNavigate: () => void }) {
  const Icon = ICONS[item.icon ?? "link"];
  return (
    <WebsiteLink href={item.href} onClick={onNavigate} className={`group flex ${item.desc ? "items-start py-2.5" : "items-center py-1.5"} gap-3 rounded-xl px-2.5 transition ${active ? "bg-[#fbf0f3]" : "hover:bg-[#f7f8fa]"}`} testId={`link-menu-item-${item.id}`}>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition ${active ? "bg-[#bd1e46] text-white" : "bg-[#fbeef1] text-[#bd1e46] group-hover:bg-[#bd1e46] group-hover:text-white"}`}><Icon className="h-[18px] w-[18px]" /></span>
      <span className="min-w-0">
        <span className={`block text-[13.5px] font-semibold leading-5 ${active ? "text-[#bd1e46]" : "text-[#1f2a3f] group-hover:text-[#bd1e46]"}`}>{item.label}</span>
        {item.desc && <span className="mt-0.5 line-clamp-2 text-[12px] leading-[1.35] text-[#7d8797]">{item.desc}</span>}
      </span>
    </WebsiteLink>
  );
}

function PlainLink({ item, active, onNavigate }: { item: HeaderLink; active: boolean; onNavigate: () => void }) {
  return (
    <WebsiteLink href={item.href} onClick={onNavigate} className={`group flex items-center justify-between rounded-lg px-2.5 py-[7px] text-[13.5px] transition ${active ? "bg-[#fbf0f3] font-semibold text-[#bd1e46]" : "text-[#3a465b] hover:bg-[#f7f8fa] hover:text-[#bd1e46]"}`} testId={`link-menu-item-${item.id}`}>
      <span className="line-clamp-2">{item.label}</span>
      <ChevronRight className="h-3.5 w-3.5 shrink-0 -translate-x-1 opacity-0 transition group-hover:translate-x-0 group-hover:opacity-100" />
    </WebsiteLink>
  );
}

function MobileMenu({ menus, active, openGroup, onToggleGroup, onNavigate }: {
  menus: HeaderMenu[]; active: (href: string) => boolean; openGroup: string | null; onToggleGroup: (id: string) => void; onNavigate: () => void;
}) {
  return (
    <div className="fixed inset-x-0 bottom-0 top-16 z-50 flex flex-col border-t border-[#e8eaf0] bg-white xl:hidden" data-testid="mobile-menu-panel">
      <div className="mx-auto w-full max-w-2xl flex-1 overflow-y-auto overscroll-contain px-4 pb-6 pt-4">
        <Link href="/search" onClick={onNavigate} className="flex items-center gap-2.5 rounded-full border border-[#e3e6ec] bg-[#f7f8fa] px-4 py-3 text-sm text-[#7d8797]" data-testid="link-mobile-search-bar">
          <Search className="h-4 w-4 text-[#bd1e46]" /> Tìm việc làm, công ty, trường học…
        </Link>
        <div className="mt-3 grid grid-cols-3 gap-2">
          {[
            { href: "/viec-lam", label: "Việc làm", icon: BriefcaseBusiness },
            { href: "/thuc-tap", label: "Thực tập", icon: GraduationCap },
            { href: "/saved", label: "Đã lưu", icon: Heart },
          ].map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} onClick={onNavigate} className="flex flex-col items-center gap-1.5 rounded-xl border border-[#eceef2] py-3 text-[12px] font-semibold text-[#2b364b]">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fbeef1] text-[#bd1e46]"><Icon className="h-4 w-4" /></span>{label}
            </Link>
          ))}
        </div>
        {import.meta.env.DEV && (
          <Link href="/portal-preview" onClick={onNavigate} className="mt-3 block rounded-lg border border-[#f0d6dd] bg-[#fdf3f5] px-3 py-2.5 text-[13px] font-semibold text-[#bd1e46]" data-testid="link-mobile-portal-preview">
            Xem các portal · Không cần đăng nhập
          </Link>
        )}

        <div className="mt-4 divide-y divide-[#eef0f4] rounded-2xl border border-[#eceef2]">
          {menus.map((menu) => {
            const Icon = ICONS[menu.icon];
            const expanded = openGroup === menu.id;
            const isActive = isHeaderMenuActive(menu, active);
            const head = (
              <>
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${isActive ? "bg-[#bd1e46] text-white" : "bg-[#fbeef1] text-[#bd1e46]"}`}><Icon className="h-[18px] w-[18px]" /></span>
                <span className={`flex-1 text-[15px] font-semibold ${isActive ? "text-[#bd1e46]" : "text-[#1f2a3f]"}`}>{menu.label}</span>
              </>
            );
            if (!menu.columns.length) {
              return <Link key={menu.id} href={menu.href!} onClick={onNavigate} className="flex items-center gap-3 px-3 py-3" data-testid={`mobile-link-${menu.id}`}>{head}<ChevronRight className="h-4 w-4 text-[#a1a8b5]" /></Link>;
            }
            return (
              <div key={menu.id}>
                <button type="button" onClick={() => onToggleGroup(menu.id)} aria-expanded={expanded} className="flex w-full items-center gap-3 px-3 py-3 text-left" data-testid={`mobile-menu-${menu.id}`}>
                  {head}<ChevronDown className={`h-4 w-4 text-[#a1a8b5] transition-transform ${expanded ? "rotate-180" : ""}`} />
                </button>
                {expanded && (
                  <div className="space-y-4 px-3 pb-4 pt-1">
                    {menu.columns.map((column) => (
                      <div key={column.id}>
                        <p className="mb-1.5 pl-1 text-[10.5px] font-bold uppercase tracking-[.12em] text-[#8a93a3]">{column.title}</p>
                        <div className={column.rich ? "grid gap-0.5" : "grid grid-cols-2 gap-1"}>
                          {column.href && !column.rich && <MobileLink item={{ id: `${column.id}-all`, label: "Tất cả bài viết", href: column.href }} active={active(column.href)} onNavigate={onNavigate} />}
                          {column.links.map((item) => column.rich
                            ? <RichLink key={item.id} item={{ ...item, desc: undefined }} active={active(item.href)} onNavigate={onNavigate} />
                            : <MobileLink key={item.id} item={item} active={active(item.href)} onNavigate={onNavigate} />)}
                        </div>
                      </div>
                    ))}
                    {menu.all && (
                      <Link href={menu.all.href} onClick={onNavigate} className="flex items-center justify-center gap-1 rounded-lg bg-[#f7f8fa] py-2.5 text-[13px] font-semibold text-[#bd1e46]">
                        {menu.all.label} <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        <Link href="/dang-tin" onClick={onNavigate} className="mt-4 flex items-center gap-3 rounded-2xl bg-gradient-to-br from-[#2a0c1a] via-[#5d1230] to-[#bd1e46] p-4 text-white" data-testid="link-mobile-employer">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15"><Building2 className="h-5 w-5" /></span>
          <span className="flex-1"><span className="block text-sm font-bold">Bạn là nhà tuyển dụng?</span><span className="block text-xs text-white/75">Đăng tin và tiếp cận ứng viên phù hợp</span></span>
          <ArrowRight className="h-4 w-4" />
        </Link>

        <div className="mt-4">
          <p className="mb-2 pl-1 text-[10.5px] font-bold uppercase tracking-[.12em] text-[#8a93a3]">Không gian theo vai trò</p>
          <div className="grid grid-cols-2 gap-2">
            {PORTALS.map(({ href, label, icon: Icon }) => (
              <Link key={href} href={href} onClick={onNavigate} className="flex items-center gap-2 rounded-xl border border-[#eceef2] px-3 py-2.5 text-[13px] font-semibold text-[#2b364b]" data-testid={`link-mobile-portal-${href.slice(1)}`}>
                <Icon className="h-4 w-4 text-[#bd1e46]" />{label}
              </Link>
            ))}
          </div>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2 border-t border-[#eceef2] bg-white px-4 pb-[calc(.75rem+env(safe-area-inset-bottom))] pt-3 shadow-[0_-8px_20px_-16px_rgba(20,31,52,.4)]">
        <Link href="/sign-in" onClick={onNavigate} className="rounded-full border border-[#dfe2e9] py-2.5 text-center text-sm font-semibold text-[#3c475b]" data-testid="link-mobile-sign-in">Đăng nhập</Link>
        <Link href="/sign-up" onClick={onNavigate} className="rounded-full bg-[#bd1e46] py-2.5 text-center text-sm font-semibold text-white" data-testid="link-mobile-sign-up">Đăng ký</Link>
      </div>
    </div>
  );
}

function MobileLink({ item, active, onNavigate }: { item: HeaderLink; active: boolean; onNavigate: () => void }) {
  return (
    <WebsiteLink href={item.href} onClick={onNavigate} className={`rounded-lg px-2.5 py-2 text-[13.5px] leading-snug ${active ? "bg-[#fbf0f3] font-semibold text-[#bd1e46]" : "text-[#3a465b] active:bg-[#f7f8fa]"}`} testId={`mobile-link-item-${item.id}`}>
      {item.label}
    </WebsiteLink>
  );
}

function PortalDropdown({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="absolute right-0 top-full z-50 mt-3 w-[330px] rounded-2xl border border-[#e3e6ec] bg-white p-2 shadow-[0_24px_56px_-24px_rgba(20,31,52,.38)]">
      <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[.15em] text-[#929aaa]">Không gian theo vai trò</p>
      <PortalLinks onNavigate={onNavigate} />
      <Link href="/saved" onClick={onNavigate} className="mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#3a465b] transition hover:bg-[#f6f7f9] hover:text-[#bd1e46]" data-testid="link-header-saved">
        <Heart className="h-4 w-4" /> Tin đã lưu
      </Link>
      <div className="my-2 border-t border-[#eceef2]" />
      <div className="grid grid-cols-2 gap-2 px-1 pb-1">
        <Link href="/sign-in" onClick={onNavigate} className="inline-flex items-center justify-center gap-1.5 rounded-full border border-[#dfe2e9] py-2.5 text-xs font-semibold text-[#3c475b]" data-testid="link-sign-in"><LogIn className="h-3.5 w-3.5" />Đăng nhập</Link>
        <Link href="/sign-up" onClick={onNavigate} className="inline-flex items-center justify-center gap-1.5 rounded-full bg-[#bd1e46] py-2.5 text-xs font-semibold text-white" data-testid="link-sign-up">Đăng ký <ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>
    </div>
  );
}

function PortalLinks({ onNavigate }: { onNavigate?: () => void }) {
  return <div className="grid gap-1">
    {PORTALS.map(({ href, label, desc, icon: Icon }) => (
      <Link key={href} href={href} onClick={onNavigate} className="group flex items-center gap-3 rounded-lg px-2.5 py-2 transition hover:bg-[#f6f7f9]" data-testid={`link-portal-${href.slice(1)}`}>
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#f7edf0] text-[#b51f46]"><Icon className="h-4 w-4" /></span>
        <span><span className="block text-xs font-semibold text-[#27344b]">{label}</span><span className="mt-0.5 block text-[10px] text-[#7d8797]">{desc}</span></span>
      </Link>
    ))}
  </div>;
}

export function WebsiteLink({ href, children, className, onClick, testId }: {
  href: string; children: ReactNode; className?: string; onClick?: () => void; testId?: string;
}) {
  return href.startsWith("https://")
    ? <a href={href} rel="noopener noreferrer" onClick={onClick} className={className} data-testid={testId}>{children}</a>
    : <Link href={href} onClick={onClick} className={className} data-testid={testId}>{children}</Link>;
}
