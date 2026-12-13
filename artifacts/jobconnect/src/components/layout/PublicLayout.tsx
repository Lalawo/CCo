import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { useSiteFeatures } from "@/hooks/use-site-features";
import { PUBLIC_MENU_GROUPS, type PublicMenuItem } from "@/lib/public-navigation";
import { websiteNavigation, type WebsiteNavigationGroup } from "@/lib/website-navigation";
import { useWebsite } from "@/hooks/use-website";
import { BLOG_MENU_ITEMS } from "@/data/blog";
import { TOOLS_MENU_ITEMS } from "@/data/tools";
import AdmissionsDataMode from "@/components/AdmissionsDataMode";
import { isAdmissionsDemoPath } from "@/pages/admissions-demo/paths";
import {
  ArrowRight, BriefcaseBusiness, ChevronDown, CircleHelp, GraduationCap, Heart,
  LogIn, Mail, MapPin, Menu, Phone, Search, School, Sparkles, UserRound, X,
} from "lucide-react";

const PORTALS = [
  { href: "/student", label: "Sinh viên", desc: "Học tập và cơ hội dành cho sinh viên", icon: GraduationCap },
  { href: "/candidate", label: "Ứng viên", desc: "Hồ sơ, việc làm và ứng tuyển", icon: UserRound },
  { href: "/employer", label: "Nhà tuyển dụng", desc: "Không gian dành cho doanh nghiệp", icon: BriefcaseBusiness },
  { href: "/school-admin", label: "Trường học", desc: "Khu vực quản lý dành cho trường", icon: School },
];

const FOOTER_COLUMNS = [
  { title: "Ứng viên", links: [{ label: "Việc làm", href: "/viec-lam" }, { label: "Thực tập", href: "/thuc-tap" }, { label: "Tra cứu lương", href: "/luong" }, { label: "Công cụ", href: "/cong-cu" }, { label: "Blog", href: "/blog" }] },
  { title: "Doanh nghiệp", links: [{ label: "Danh sách doanh nghiệp", href: "/doanh-nghiep" }, { label: "Đăng tin tuyển dụng", href: "/employer/jobs/create" }] },
  { title: "Nhà trường", links: [{ label: "Trường học", href: "/truong-hoc" }, { label: "Tuyển sinh", href: "/nganh-hoc" }] },
];

export default function PublicLayout({ children }: { children: ReactNode }) {
  const { data: features } = useSiteFeatures();
  const website = useWebsite();
  const configuredGroups: WebsiteNavigationGroup[] = website.data
    ? websiteNavigation(website.data.document.menus)
    : [{ id: "home", label: "Trang chủ", href: "/", items: [] }, { id: "jobs", label: "Việc làm", href: "/viec-lam", items: [] }, ...PUBLIC_MENU_GROUPS];
  const groups = compactHeaderGroups(configuredGroups);
  const [location] = useLocation();
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const [menuTop, setMenuTop] = useState(0);
  const [menuLeft, setMenuLeft] = useState(0);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileGroup, setMobileGroup] = useState<string | null>(null);
  const [myCareerOpen, setMyCareerOpen] = useState(false);
  const [noticeItem, setNoticeItem] = useState<PublicMenuItem | null>(null);
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenu(null);
        setMyCareerOpen(false);
        setMobileOpen(false);
        setNoticeItem(null);
      }
    };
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
  }, []);

  const closeAll = () => {
    setOpenMenu(null);
    setMyCareerOpen(false);
    setMobileOpen(false);
    setMobileGroup(null);
  };
  const active = (href: string) => location === href || location.startsWith(`${href}/`);
  const featureAvailable = (item: PublicMenuItem) => !item.feature || features?.[item.feature] === true;

  function activateItem(item: PublicMenuItem) {
    if (item.children) return;
    if (!item.href || !featureAvailable(item)) {
      setNoticeItem(item);
      setOpenMenu(null);
      return;
    }
    closeAll();
  }
  function openGroupMenu(id: string, anchor: HTMLElement) {
    const rect = anchor.getBoundingClientRect();
    const width = Math.min(680, window.innerWidth * 0.9);
    setMenuTop(rect.bottom);
    setMenuLeft(Math.max(12, Math.min(rect.left, window.innerWidth - width - 12)));
    setOpenMenu(id);
  }

  return (
    <div className="flex min-h-[100dvh] flex-col bg-white text-[#172235]">
      <header ref={headerRef} className="sticky top-0 z-50 border-b border-[#e7e9ee] bg-white shadow-[0_2px_10px_rgba(20,31,52,.035)]">
        <div className="mx-auto flex h-[65px] max-w-[1500px] items-center gap-3 px-4 sm:px-7">
          <Link href="/" onClick={closeAll} className="group flex shrink-0 items-center gap-2" data-testid="link-public-home">
            <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-[#bd1e46] text-white">
              <BriefcaseBusiness className="h-[17px] w-[17px]" strokeWidth={2.3} />
            </span>
            <span className="font-display text-[1.02rem] font-extrabold tracking-[-.055em] text-[#172235]">
              Career<span className="text-[#bd1e46]">Connect</span><span className="font-semibold text-[#858d9a]">.vn</span>
            </span>
          </Link>

          <nav className="hidden min-w-0 flex-1 items-center justify-center gap-0.5 xl:flex" aria-label="Điều hướng chính">
            {groups.map((group) => {
              if (!group.items.length) return <RootMenuLink key={group.id} item={group} available={featureAvailable(group)} active={!!group.href && active(group.href)} onActivate={activateItem} />;
              const expanded = openMenu === group.id;
              const groupActive = group.items.some((item) => isMenuItemActive(item, active));
              return (
                <div key={group.id} className="relative" onMouseEnter={(event) => openGroupMenu(group.id, event.currentTarget)} onMouseLeave={() => setOpenMenu((value) => value === group.id ? null : value)}>
                  <button type="button" onClick={(event) => openGroupMenu(group.id, event.currentTarget)} aria-expanded={expanded} className={`inline-flex items-center gap-0.5 whitespace-nowrap rounded-md px-2 py-2 text-[13px] font-semibold transition ${expanded || groupActive ? "bg-[#f8f0f2] text-[#b21e45]" : "text-[#39445a] hover:bg-[#f5f6f8]"}`} data-testid={`button-menu-${group.id}`}>
                    {group.label}<ChevronDown className={`h-3 w-3 transition-transform ${expanded ? "rotate-180" : ""}`} />
                  </button>
                  {expanded && (
                    <div className="fixed z-50 w-[min(680px,90vw)] pt-2 text-left" style={{ top: menuTop, left: menuLeft }}>
                      <div className="overflow-y-auto rounded-xl border border-[#e4e7ed] bg-white p-3 shadow-[0_18px_50px_-24px_rgba(20,31,52,.32)]" style={{ maxHeight: `calc(100dvh - ${menuTop + 16}px)` }}>
                        {group.href && <DesktopMenuItem item={group} available={featureAvailable(group)} onActivate={activateItem} />}
                        <div className="grid gap-1 sm:grid-cols-2">
                          {group.items.map((item) => <DesktopMenuItem key={item.id} item={item} available={featureAvailable(item)} featureAvailable={featureAvailable} onActivate={activateItem} />)}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </nav>

          <div className="ml-auto hidden shrink-0 items-center gap-3 xl:flex">
            {import.meta.env.DEV && (
              <Link href="/portal-preview" onClick={closeAll} className="whitespace-nowrap px-1 py-2 text-[12px] font-medium text-[#39445a] hover:text-[#bd1e46]" data-testid="link-header-portal-preview">
                Xem portal
              </Link>
            )}
            <div className="relative">
              <button type="button" onClick={() => { setMyCareerOpen((value) => !value); setOpenMenu(null); }} aria-expanded={myCareerOpen} className="inline-flex items-center gap-1 rounded-md px-1.5 py-2 text-[13px] font-medium text-[#172235] transition hover:text-[#bd1e46] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#c51e4b]" data-testid="button-my-careerconnect">
                <LogIn className="h-4 w-4" /> Đăng nhập <ChevronDown className={`h-3 w-3 transition-transform ${myCareerOpen ? "rotate-180" : ""}`} />
              </button>
              {myCareerOpen && <PortalDropdown onNavigate={closeAll} />}
            </div>
            <Link href="/sign-up" onClick={closeAll} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md bg-[#d5003d] px-3 py-2 text-[13px] font-semibold text-white shadow-sm transition hover:bg-[#b90035]" data-testid="link-header-sign-up">
              <Sparkles className="h-3.5 w-3.5" /> Bắt đầu miễn phí
            </Link>
          </div>
          <button type="button" className="ml-auto inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#e2e5eb] text-[#333f55] xl:hidden" onClick={() => setMobileOpen((value) => !value)} aria-label={mobileOpen ? "Đóng menu" : "Mở menu"} aria-expanded={mobileOpen} data-testid="button-mobile-menu">
            {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="max-h-[calc(100dvh-65px)] overflow-y-auto border-t border-[#e8eaf0] bg-white px-4 pb-6 pt-3 xl:hidden">
            <div className="grid grid-cols-2 gap-2">
              {import.meta.env.DEV && (
                <Link href="/portal-preview" onClick={closeAll} className="col-span-2 rounded-md border border-[#e2e5eb] bg-[#f9edf0] px-3 py-2.5 text-sm font-semibold text-[#ba1c36]" data-testid="link-mobile-portal-preview">
                  Xem các portal · Không cần đăng nhập
                </Link>
              )}
              <Link href="/search" onClick={closeAll} className="flex items-center gap-2 rounded-md border border-[#e6e8ed] px-3 py-2.5 text-sm font-semibold text-[#26334b]"><Search className="h-4 w-4" />Tìm kiếm</Link>
              <Link href="/saved" onClick={closeAll} className="flex items-center gap-2 rounded-md border border-[#e6e8ed] px-3 py-2.5 text-sm font-semibold text-[#26334b]"><Heart className="h-4 w-4" />Đã lưu</Link>
            </div>
            <div className="mt-4 divide-y divide-[#eceef2] border-y border-[#eceef2]">
              {groups.map((group) => group.items.length ? (
                <div key={group.id}>
                  <button type="button" onClick={() => setMobileGroup((value) => value === group.id ? null : group.id)} aria-expanded={mobileGroup === group.id} className="flex w-full items-center justify-between py-3 text-left text-sm font-semibold text-[#29364e]" data-testid={`mobile-menu-${group.id}`}>
                    {group.label}<ChevronDown className={`h-4 w-4 text-[#828b9a] transition-transform ${mobileGroup === group.id ? "rotate-180" : ""}`} />
                  </button>
                  {mobileGroup === group.id && <div className="grid gap-1 pb-3 pl-2">{group.href && <MobileItems items={[group]} available={featureAvailable} onActivate={activateItem} />}<MobileItems items={group.items} available={featureAvailable} onActivate={activateItem} /></div>}
                </div>
              ) : <RootMenuLink key={group.id} item={group} available={featureAvailable(group)} active={!!group.href && active(group.href)} onActivate={activateItem} />)}
            </div>
            <div className="mt-4 rounded-lg bg-[#f7f8fa] p-3">
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#7a8495]">My CareerConnect</p>
              <PortalLinks onNavigate={closeAll} />
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Link href="/sign-in" onClick={closeAll} className="rounded-md border border-[#dfe2e9] py-2.5 text-center text-sm font-semibold text-[#3c475b]">Đăng nhập</Link>
                <Link href="/sign-up" onClick={closeAll} className="rounded-md bg-[#c51e4b] py-2.5 text-center text-sm font-semibold text-white">Đăng ký</Link>
              </div>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        {website.isError && <p role="status" className="bg-amber-50 px-4 py-2 text-center text-xs text-amber-800">Chưa tải được nội dung website đã xuất bản. Đang hiển thị cấu hình gốc.</p>}
        {isAdmissionsDemoPath(location) && <AdmissionsDataMode />}
        {children}
      </main>

      <footer className="border-t border-white/10 bg-[#10182c] text-[#c4ccda]">
        <div className="mx-auto max-w-7xl px-5 py-10 sm:px-8 lg:py-12">
          <div className="grid gap-9 border-b border-white/10 pb-9 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]">
            <div>
              <Link href="/" className="inline-flex items-center gap-2 font-display text-sm font-bold text-white" data-testid="link-footer-home">
                <span className="flex h-7 w-7 items-center justify-center rounded-md bg-[#bd1e46] text-white"><BriefcaseBusiness className="h-4 w-4" /></span>
                <span>Career<span className="text-[#f15b78]">Connect</span><span className="font-medium text-white/50">.vn</span></span>
              </Link>
              <p className="mt-4 max-w-sm text-xs leading-6">{website.data?.document.footer.intro ?? "CareerConnect.vn — nền tảng kết nối việc làm, thực tập và tuyển sinh."}</p>
              <div className="mt-4 space-y-2 text-xs">
                <a href="tel:19000000" className="flex items-center gap-2 hover:text-[#bd1e49]"><Phone className="h-3.5 w-3.5" />1900 0000</a>
                <a href="mailto:lienhe@careerconnect.vn" className="flex items-center gap-2 hover:text-[#bd1e49]"><Mail className="h-3.5 w-3.5" />lienhe@careerconnect.vn</a>
                <span className="flex items-center gap-2"><MapPin className="h-3.5 w-3.5" />Hà Nội, Việt Nam</span>
              </div>
            </div>
            {FOOTER_COLUMNS.map((column) => (
              <div key={column.title}>
                <h2 className="text-xs font-bold text-white">{column.title}</h2>
                <ul className="mt-3 space-y-2">
                  {column.links.map((item) => <li key={item.href}><Link href={item.href} className="text-xs leading-5 text-[#c4ccda] transition hover:text-white">{item.label}</Link></li>)}
                </ul>
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2 pt-5 text-[11px] sm:flex-row sm:items-center sm:justify-between">
            <span>{website.data?.document.footer.copyright ?? "© 2026 CareerConnect.vn"}. Bảo lưu mọi quyền.</span>
            <div className="flex gap-4"><span>Điều khoản sử dụng</span><span>Chính sách bảo mật</span></div>
          </div>
        </div>
      </footer>

      {noticeItem && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-[#111a2c]/45 p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setNoticeItem(null); }}>
          <section role="dialog" aria-modal="true" aria-labelledby="menu-notice-title" className="w-full max-w-md rounded-xl border border-[#e3e6ec] bg-white p-6 shadow-2xl">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#f9edf0] text-[#bd2049]"><CircleHelp className="h-5 w-5" /></div>
            <h2 id="menu-notice-title" className="mt-4 text-lg font-bold text-[#182338]">{noticeItem.label}</h2>
            <p className="mt-2 text-sm leading-6 text-[#647084]">{noticeItem.feature ? "Tạm chưa mở. Tính năng này sẽ xuất hiện khi được bật trên hệ thống." : "Mục này hiện chưa được triển khai. Bạn vẫn có thể khám phá các danh mục đang hoạt động trên CareerConnect.vn."}</p>
            <button type="button" onClick={() => setNoticeItem(null)} className="mt-5 w-full rounded-md bg-[#c51e4b] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#a91840]" data-testid="button-close-menu-notice">Đã hiểu</button>
          </section>
        </div>
      )}
    </div>
  );
}

function compactHeaderGroups(groups: WebsiteNavigationGroup[]): WebsiteNavigationGroup[] {
  const home = groups.find(group => group.id === "home" || group.href === "/");
  const jobs = groups.find(group => group.id === "jobs" || group.href === "/viec-lam");
  const internships = groups.find(group => group.id === "internships" || group.label === "Thực tập");
  const admissions = groups.find(group => group.id === "admissions" || group.label === "Tuyển sinh");
  const explore = groups.find(group => group.id === "explore" || group.label === "Khám phá");
  const development = groups.find(group => group.id === "development" || group.label === "Phát triển");
  const career = groups.find(group => group.id === "career" || group.label === "Định hướng nghề nghiệp");
  const reserved = new Set([home, jobs, internships, admissions, explore, development, career].filter(Boolean));
  const remaining = groups.filter(group => !reserved.has(group));
  const asMenuItem = (group: WebsiteNavigationGroup): PublicMenuItem => ({
    id: group.id,
    label: group.label,
    href: group.href,
    feature: group.feature,
    ...(group.items.length ? { children: group.items } : {}),
  });
  const discoverItems = [...(explore?.items ?? []), ...remaining.map(asMenuItem)];
  const developmentItems = development
    ? [...development.items, ...(career ? [asMenuItem(career)] : [])]
    : career?.items ?? [];

  return [
    jobs ?? { id: "jobs", label: "Việc làm", href: "/viec-lam", items: [] },
    internships ?? { id: "internships", label: "Thực tập", href: "/thuc-tap", items: [] },
    admissions ?? { id: "admissions", label: "Tuyển sinh", items: [] },
    { id: "explore", label: "Khám phá", href: explore?.href, feature: explore?.feature, items: discoverItems },
    { id: "development", label: "Phát triển", href: development?.href, feature: development?.feature, items: developmentItems },
    { id: "tools", label: "Công cụ", items: [{ id: "tools-all", label: "Tất cả công cụ", href: "/cong-cu" }, ...TOOLS_MENU_ITEMS] },
    { id: "blog", label: "Blog", items: BLOG_MENU_ITEMS },
  ];
}

function isMenuItemActive(item: PublicMenuItem, active: (href: string) => boolean): boolean {
  return (!!item.href && active(item.href)) || !!item.children?.some(child => isMenuItemActive(child, active));
}

function PortalDropdown({ onNavigate }: { onNavigate: () => void }) {
  return (
    <div className="absolute right-0 top-full z-50 mt-2 w-[330px] rounded-xl border border-[#e3e6ec] bg-white p-2 shadow-[0_18px_50px_-24px_rgba(20,31,52,.35)]">
      <p className="px-3 pb-2 pt-1 text-[10px] font-bold uppercase tracking-[.15em] text-[#929aaa]">Không gian theo vai trò</p>
      <PortalLinks onNavigate={onNavigate} />
      <Link href="/saved" onClick={onNavigate} className="mt-1 flex items-center gap-2 rounded-lg px-2.5 py-2 text-xs font-semibold text-[#3a465b] transition hover:bg-[#f6f7f9] hover:text-[#bd1e49]" data-testid="link-header-saved">
        <Heart className="h-4 w-4" /> Tin đã lưu
      </Link>
      <div className="my-2 border-t border-[#eceef2]" />
      <div className="grid grid-cols-2 gap-2 px-1 pb-1">
        <Link href="/sign-in" onClick={onNavigate} className="inline-flex items-center justify-center gap-1.5 rounded-md border border-[#dfe2e9] py-2.5 text-xs font-semibold text-[#3c475b]" data-testid="link-sign-in"><LogIn className="h-3.5 w-3.5" />Đăng nhập</Link>
        <Link href="/sign-up" onClick={onNavigate} className="inline-flex items-center justify-center gap-1.5 rounded-md bg-[#c51e4b] py-2.5 text-xs font-semibold text-white" data-testid="link-sign-up">Đăng ký <ArrowRight className="h-3.5 w-3.5" /></Link>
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

function DesktopMenuItem({ item, available, featureAvailable, onActivate }: { item: PublicMenuItem; available: boolean; featureAvailable?: (item: PublicMenuItem) => boolean; onActivate: (item: PublicMenuItem) => void }) {
  if (item.children) {
    return <div className="rounded-lg bg-[#f7f8fa] px-3 py-2.5 sm:col-span-2" data-testid={`menu-item-${item.id}`}>
      <span className="block pb-1 text-xs font-bold text-[#29364e]">{item.label}</span>
      {item.href && <MenuLeaf item={{ ...item, children: undefined }} available={available} onActivate={onActivate} compact />}
      <div className="flex flex-wrap gap-1.5">{item.children.map((child) => <MenuLeaf key={child.id} item={child} available={available && (featureAvailable?.(child) ?? true)} onActivate={onActivate} compact />)}</div>
    </div>;
  }
  return <MenuLeaf item={item} available={available} onActivate={onActivate} />;
}

function MenuLeaf({ item, available, onActivate, compact = false }: { item: PublicMenuItem; available: boolean; onActivate: (item: PublicMenuItem) => void; compact?: boolean }) {
  const inactive = !item.href || !available;
  const className = `group flex items-center justify-between gap-2 rounded-lg ${compact ? "px-2.5 py-1.5 text-[11px]" : "px-3 py-2.5 text-xs"} ${inactive ? "text-[#858d9b] hover:bg-[#f7f8fa]" : "text-[#3a465b] hover:bg-[#f8f0f2] hover:text-[#b21e45]"}`;
  const contents = <><span>{item.label}</span><span className="shrink-0 text-[9px] text-[#a1a7b1]">{!available ? "Tạm chưa mở" : !item.href ? "Chưa triển khai" : ""}</span></>;
  return inactive
    ? <button type="button" onClick={() => onActivate(item)} className={`${className} w-full text-left`} data-testid={`button-menu-item-${item.id}`}>{contents}</button>
    : <WebsiteLink href={item.href!} onClick={() => onActivate(item)} className={className} testId={`link-menu-item-${item.id}`}>{contents}</WebsiteLink>;
}

function MobileItems({ items, available, onActivate }: { items: PublicMenuItem[]; available: (item: PublicMenuItem) => boolean; onActivate: (item: PublicMenuItem) => void }) {
  return <>{items.map((item) => item.children ? (
    <div key={item.id} className="rounded-md bg-[#f7f8fa] p-2.5">
      <p className="mb-1 text-xs font-bold text-[#37435a]">{item.label}</p>
      {item.href && <MenuLeaf item={{ ...item, children: undefined }} available={available(item)} onActivate={onActivate} />}
      <div className="grid gap-1 pl-2"><MobileItems items={item.children} available={child => available(item) && available(child)} onActivate={onActivate} /></div>
    </div>
  ) : (
    <MenuLeaf key={item.id} item={item} available={available(item)} onActivate={onActivate} />
  ))}</>;
}

export function WebsiteLink({ href, children, className, onClick, testId }: {
  href: string; children: ReactNode; className?: string; onClick?: () => void; testId?: string;
}) {
  return href.startsWith("https://")
    ? <a href={href} rel="noopener noreferrer" onClick={onClick} className={className} data-testid={testId}>{children}</a>
    : <Link href={href} onClick={onClick} className={className} data-testid={testId}>{children}</Link>;
}
function RootMenuLink({ item, available, active, onActivate }: {
  item: PublicMenuItem; available: boolean; active: boolean; onActivate: (item: PublicMenuItem) => void;
}) {
  const className = `inline-flex whitespace-nowrap rounded-md px-2.5 py-2 text-[12px] font-semibold transition ${active ? "text-[#c51e4b]" : "text-[#39445a] hover:bg-[#f5f6f8]"}`;
  return item.href && available
    ? <WebsiteLink href={item.href} onClick={() => onActivate(item)} className={className} testId={`link-nav-${item.id}`}>{item.label}</WebsiteLink>
    : <button type="button" onClick={() => onActivate(item)} className={className} data-testid={`button-nav-${item.id}`}>{item.label}</button>;
}