import { useEffect, useMemo, useState, type ElementType, type ReactNode } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { Bell, ChevronDown, ExternalLink, Home, LogOut, Menu, Search, X } from "lucide-react";
import { CommandDialog, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import BrandAvatar from "@/components/public/BrandAvatar";
import { DEMO_PATHS, initials } from "@/recruitment/shared";
import { api, useSession } from "@/recruitment/api";

/**
 * One frame for every signed-in workspace (ứng viên, sinh viên, nhà tuyển dụng, nhà trường, quản trị).
 * Each portal only supplies its menu, identity card and primary action; look, behaviour and
 * accessibility stay identical, so a person who moves between roles never has to relearn the screen.
 * Design rules: docs/thiet-ke-portal-theo-vai-tro.md.
 */

export type PortalId = "candidate" | "student" | "employer" | "school" | "admin";

export type PortalNavItem = {
  href: string;
  label: string;
  icon: ElementType;
  /** Match the path exactly (for a portal's home). */
  exact?: boolean;
  /** A live count (shown as a pill) or a short tag such as "Mới". "Demo" is added automatically for sample screens. */
  badge?: number | string;
  /** Leaves the workspace (public page); shown with an outbound mark. */
  external?: boolean;
  hidden?: boolean;
  /** Extra words that help the quick-jump search find this item. */
  keywords?: string;
};
export type PortalNavGroup = { label: string; items: PortalNavItem[] };

type PortalMeta = { name: string; short: string; dot: string };
export const PORTALS: Record<PortalId, PortalMeta> = {
  candidate: { name: "Không gian ứng viên", short: "Ứng viên", dot: "bg-[#bd1e46]" },
  student: { name: "Không gian sinh viên", short: "Sinh viên", dot: "bg-emerald-400" },
  employer: { name: "Không gian nhà tuyển dụng", short: "Nhà tuyển dụng", dot: "bg-sky-400" },
  school: { name: "Không gian nhà trường", short: "Nhà trường", dot: "bg-amber-400" },
  admin: { name: "Quản trị nền tảng", short: "Quản trị", dot: "bg-violet-400" },
};

export type PortalShellProps = {
  portal: PortalId;
  groups: PortalNavGroup[];
  /** Workspace card under the logo: who / which organisation the person is acting for. */
  identity: { title: string; subtitle?: string; initials: string; logo?: string | null; href?: string; extra?: ReactNode };
  /** The one action this role does most; always visible above the menu. */
  primaryAction?: { label: string; href: string; icon: ElementType };
  /** Links at the bottom of the menu, e.g. the public company page. */
  footerLinks?: PortalNavItem[];
  /** Up to five destinations for the bottom bar on phones. */
  mobileTabs?: PortalNavItem[];
  notifications?: { href: string; unread: number };
  user?: { name: string; detail?: string };
  onSignOut?: () => void;
  signOutError?: string;
  /** Overrides how a menu item is matched against the URL (the school portal has path aliases). */
  isActive?: (location: string, href: string, exact?: boolean) => boolean;
  /** Shown between the top bar and the page, e.g. "đang chờ duyệt" banners. */
  banner?: ReactNode;
  children: ReactNode;
};

const isDemoPath = (href: string) => DEMO_PATHS.some((p) => href === p || href.startsWith(`${p}/`));
const pathOf = (href: string) => href.split("?")[0]!;
const defaultActive = (location: string, href: string, exact?: boolean) => {
  const path = pathOf(href);
  return exact ? location === path : location === path || location.startsWith(`${path}/`);
};

function Badge({ value, active }: { value: number | string; active: boolean }) {
  if (typeof value === "number") {
    if (value <= 0) return null;
    return <span className="min-w-5 rounded-full bg-[#bd1e46] px-1.5 text-center text-[11px] font-bold leading-5 text-white">{value > 99 ? "99+" : value}</span>;
  }
  return <span className={`rounded-full px-1.5 text-[10px] font-semibold leading-4 ${active ? "bg-white/20 text-white" : "bg-white/10 text-slate-300"}`}>{value}</span>;
}

/** Other workspaces this account can open, from the real session (companies, platform admin, schools). */
function useWorkspaces(current: PortalId) {
  const { me, isSignedIn } = useSession();
  const schools = useQuery({
    queryKey: ["v2", "school", "mine"],
    queryFn: () => api<{ schoolId: number; name: string }[]>("/school/mine"),
    enabled: isSignedIn && !!me,
    staleTime: 300_000,
    retry: false,
  });
  if (!me) return [];
  const list: { id: PortalId; label: string; href: string }[] = [];
  const student = me.user.accountType === "student";
  list.push(student ? { id: "student", label: "Không gian sinh viên", href: "/student" } : { id: "candidate", label: "Không gian ứng viên", href: "/candidate" });
  for (const c of me.companies) list.push({ id: "employer", label: `Tuyển dụng · ${c.name}`, href: "/employer" });
  for (const s of schools.data ?? []) list.push({ id: "school", label: `Nhà trường · ${s.name}`, href: "/school-admin" });
  if (me.isPlatformAdmin) list.push({ id: "admin", label: "Quản trị nền tảng", href: "/super-admin" });
  return list.filter((w, i, all) => w.id !== current && all.findIndex((x) => x.href === w.href) === i);
}

export default function PortalShell(props: PortalShellProps) {
  const { portal, groups, identity, primaryAction, footerLinks = [], mobileTabs, notifications, user, onSignOut, signOutError, banner, children } = props;
  const [location] = useLocation();
  const search = useSearch();
  const [menuOpen, setMenuOpen] = useState(false);
  const [jumpOpen, setJumpOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const meta = PORTALS[portal];
  const active = (href: string, exact?: boolean) => (props.isActive ?? defaultActive)(location, href, exact);
  const visibleGroups = useMemo(
    () => groups.map((g) => ({ ...g, items: g.items.filter((i) => !i.hidden) })).filter((g) => g.items.length > 0),
    [groups],
  );
  const current = visibleGroups.flatMap((g) => g.items).find((i) => !i.external && active(i.href, i.exact));
  const workspaces = useWorkspaces(portal);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") { event.preventDefault(); setJumpOpen((o) => !o); }
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { setMenuOpen(false); }, [location, search]);

  const [, navigate] = useLocation();
  const go = (href: string) => { setJumpOpen(false); navigate(href); };

  const navLink = (item: PortalNavItem, dense = false) => {
    const Icon = item.icon;
    const on = !item.external && active(item.href, item.exact);
    const badge = item.badge ?? (isDemoPath(pathOf(item.href)) ? "Demo" : undefined);
    return (
      <Link key={item.href + item.label} href={item.href} aria-current={on ? "page" : undefined}
        data-testid={`portal-nav-${pathOf(item.href).split("/").filter(Boolean).join("-") || "home"}`}
        className={`group relative mb-0.5 flex items-center gap-2.5 rounded-lg px-3 ${dense ? "py-1.5" : "py-2"} text-[13px] font-medium transition-colors ${on ? "bg-white/[.09] text-white" : "text-slate-400 hover:bg-white/[.05] hover:text-white"}`}>
        {on && <span aria-hidden className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-[#bd1e46]" />}
        <Icon className={`h-4 w-4 shrink-0 ${on ? "text-[#ff6b8b]" : ""}`} aria-hidden />
        <span className="min-w-0 flex-1 truncate">{item.label}</span>
        {item.external && <ExternalLink className="h-3 w-3 opacity-50" aria-hidden />}
        {badge !== undefined && <Badge value={badge} active={on} />}
      </Link>
    );
  };

  return (
    <div className={`flex min-h-[100dvh] bg-[#f5f6f8] text-[#141d2f] print:bg-white ${mobileTabs ? "[--tabbar:calc(3.625rem+env(safe-area-inset-bottom))] lg:[--tabbar:0px] [@media(max-height:480px)]:[--tabbar:0px]" : ""}`}>
      <aside id="portal-navigation" aria-label={`Điều hướng ${meta.short.toLowerCase()}`}
        className={`${menuOpen ? "translate-x-0" : "-translate-x-full"} print:!hidden fixed inset-y-0 left-0 z-50 flex w-[264px] flex-col bg-[#0b1220] transition-transform duration-300 lg:sticky lg:top-0 lg:h-[100dvh] lg:translate-x-0`}>
        <div className="flex h-14 shrink-0 items-center gap-2.5 border-b border-white/[.06] px-4">
          <Link href="/" className="flex min-w-0 flex-1 items-center gap-2.5" aria-label="Về trang chủ CareerConnect.vn">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#bd1e46] font-display text-sm font-bold text-white">C</span>
            <span className="min-w-0">
              <span className="block font-display text-[15px] font-bold leading-none tracking-tight text-white">CareerConnect<span className="text-[#ff6b8b]">.vn</span></span>
              <span className="mt-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[.14em] text-slate-400"><span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />{meta.short}</span>
            </span>
          </Link>
          <button type="button" aria-label="Đóng menu" onClick={() => setMenuOpen(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 lg:hidden"><X className="h-4 w-4" /></button>
        </div>

        <div className="border-b border-white/[.06] p-3">
          <div className="rounded-xl bg-white/[.04] p-2.5 ring-1 ring-white/[.06]">
            {(() => {
              const body = (
                <span className="flex items-center gap-2.5">
                  {identity.logo ? <BrandAvatar name={identity.title} src={identity.logo} className="h-9 w-9" rounded="rounded-lg" />
                    : <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#bd1e46] to-[#7a1430] text-xs font-bold text-white">{identity.initials}</span>}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-semibold text-white">{identity.title}</span>
                    {identity.subtitle && <span className="block truncate text-[11px] text-slate-400">{identity.subtitle}</span>}
                  </span>
                </span>
              );
              return identity.href ? <Link href={identity.href} className="block rounded-lg hover:opacity-90">{body}</Link> : body;
            })()}
            {identity.extra && <div className="mt-2">{identity.extra}</div>}
          </div>
          {primaryAction && (
            <Link href={primaryAction.href} className="mt-3 flex h-10 items-center justify-center gap-2 rounded-xl bg-[#bd1e46] text-[13px] font-semibold text-white shadow-[0_6px_20px_-8px_rgba(197,30,75,.8)] transition-colors hover:bg-[#a91840]">
              <primaryAction.icon className="h-4 w-4" aria-hidden />{primaryAction.label}
            </Link>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3" aria-label={meta.name}>
          {visibleGroups.map((group) => (
            <div key={group.label} className="mb-4">
              <p className="mb-1 px-3 text-[10px] font-semibold uppercase tracking-[.14em] text-slate-500">{group.label}</p>
              {group.items.map((item) => navLink(item))}
            </div>
          ))}
        </nav>

        <div className="border-t border-white/[.06] p-2.5">
          {footerLinks.filter((l) => !l.hidden).map((item) => navLink(item, true))}
          {workspaces.length > 0 && (
            <div className="mb-1">
              <button type="button" aria-expanded={switchOpen} onClick={() => setSwitchOpen((o) => !o)}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-400 hover:bg-white/[.05] hover:text-white">
                <Home className="h-4 w-4" aria-hidden /><span className="flex-1 text-left">Chuyển không gian</span>
                <ChevronDown className={`h-3.5 w-3.5 transition-transform ${switchOpen ? "rotate-180" : ""}`} aria-hidden />
              </button>
              {switchOpen && (
                <ul className="mt-1 space-y-0.5 pl-9">
                  {workspaces.map((w) => (
                    <li key={w.label}><Link href={w.href} className="flex items-center gap-2 rounded-md px-2 py-1 text-xs text-slate-300 hover:bg-white/[.06] hover:text-white"><span className={`h-1.5 w-1.5 rounded-full ${PORTALS[w.id].dot}`} />{w.label}</Link></li>
                  ))}
                </ul>
              )}
            </div>
          )}
          {onSignOut && (
            <button type="button" onClick={onSignOut} data-testid="portal-sign-out"
              className="flex w-full items-center gap-2.5 rounded-lg px-3 py-1.5 text-[13px] font-medium text-slate-400 hover:bg-[#bd1e46]/15 hover:text-[#ff9bb1]">
              <LogOut className="h-4 w-4" aria-hidden />Đăng xuất
            </button>
          )}
          {signOutError && <p role="alert" className="px-3 pt-1 text-xs text-rose-300">{signOutError}</p>}
        </div>
      </aside>

      {menuOpen && <button type="button" aria-label="Đóng menu điều hướng" onClick={() => setMenuOpen(false)} className="fixed inset-0 z-40 bg-[#0b1220]/60 lg:hidden" />}

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="print:hidden sticky top-0 z-30 flex h-14 shrink-0 items-center gap-3 border-b border-[#e6e8ed] bg-white/90 px-4 backdrop-blur md:px-6">
          <button type="button" aria-label={menuOpen ? "Đóng menu" : "Mở menu"} aria-expanded={menuOpen} aria-controls="portal-navigation"
            onClick={() => setMenuOpen((o) => !o)} className="rounded-lg p-1.5 text-slate-600 hover:bg-slate-100 lg:hidden"><Menu className="h-5 w-5" /></button>
          <nav aria-label="Vị trí hiện tại" className="flex min-w-0 items-center gap-1.5 text-sm">
            <span className="hidden truncate text-[#667085] sm:inline">{meta.name}</span>
            {current && <><span className="hidden text-slate-300 sm:inline" aria-hidden>/</span><span className="truncate font-semibold text-[#141d2f]">{current.label}</span></>}
          </nav>
          <div className="ml-auto flex items-center gap-1.5">
            <button type="button" onClick={() => setJumpOpen(true)} data-testid="portal-quick-jump"
              className="hidden h-9 w-56 items-center gap-2 rounded-lg border border-[#e6e8ed] bg-[#f5f6f8] px-3 text-left text-sm text-[#667085] hover:border-slate-300 lg:flex">
              <Search className="h-4 w-4" aria-hidden /><span className="flex-1">Đi nhanh tới…</span>
              <kbd className="rounded border border-slate-300 bg-white px-1.5 text-[10px] font-semibold">Ctrl K</kbd>
            </button>
            <button type="button" aria-label="Đi nhanh tới" onClick={() => setJumpOpen(true)} className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"><Search className="h-5 w-5" /></button>
            <Link href="/" className="hidden rounded-lg px-2.5 py-2 text-sm font-medium text-[#667085] hover:bg-slate-100 hover:text-[#141d2f] sm:block">Trang chủ</Link>
            {notifications && (
              <Link href={notifications.href} aria-label={`Thông báo${notifications.unread ? ` (${notifications.unread} chưa đọc)` : ""}`} className="relative rounded-lg p-2 text-slate-600 hover:bg-slate-100">
                <Bell className="h-5 w-5" />
                {notifications.unread > 0 && <span className="absolute right-1 top-1 min-w-4 rounded-full bg-[#bd1e46] px-1 text-center text-[10px] font-bold leading-4 text-white">{notifications.unread > 9 ? "9+" : notifications.unread}</span>}
              </Link>
            )}
            {user && (
              <span className="ml-1 hidden items-center gap-2 border-l border-[#e6e8ed] pl-3 sm:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#141d2f] text-xs font-bold text-white">{initials(user.name)}</span>
                <span className="hidden max-w-[160px] xl:block"><span className="block truncate text-sm font-semibold leading-tight">{user.name}</span>{user.detail && <span className="block truncate text-xs text-[#667085]">{user.detail}</span>}</span>
              </span>
            )}
          </div>
        </header>
        {banner}
        <main className={`min-w-0 flex-1 p-4 md:p-6 ${mobileTabs ? "pb-24 md:pb-24 lg:pb-6 [@media(max-height:480px)]:pb-6" : ""}`}>{children}</main>
      </div>

      {mobileTabs && (
        <nav aria-label="Điều hướng nhanh" className="print:hidden fixed inset-x-0 bottom-0 z-30 grid border-t border-[#e6e8ed] bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden [@media(max-height:480px)]:hidden" style={{ gridTemplateColumns: `repeat(${mobileTabs.length}, minmax(0, 1fr))` }}>
          {mobileTabs.map((tab) => {
            const on = active(tab.href, tab.exact);
            const Icon = tab.icon;
            return (
              <Link key={tab.href} href={tab.href} aria-current={on ? "page" : undefined} className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${on ? "text-[#bd1e46]" : "text-[#667085]"}`}>
                <Icon className="h-5 w-5" aria-hidden />{tab.label}
                {typeof tab.badge === "number" && tab.badge > 0 && <span className="absolute right-[calc(50%-18px)] top-1 h-2 w-2 rounded-full bg-[#bd1e46]" />}
              </Link>
            );
          })}
        </nav>
      )}

      <CommandDialog open={jumpOpen} onOpenChange={setJumpOpen}>
        <CommandInput placeholder="Gõ tên màn hình, ví dụ: hồ sơ, đăng tin, lịch phỏng vấn…" />
        <CommandList>
          <CommandEmpty>Không có màn hình phù hợp.</CommandEmpty>
          {primaryAction && (
            <CommandGroup heading="Thao tác chính">
              <CommandItem value={primaryAction.label} onSelect={() => go(primaryAction.href)}><primaryAction.icon className="mr-2 h-4 w-4" />{primaryAction.label}</CommandItem>
            </CommandGroup>
          )}
          {visibleGroups.map((group) => (
            <CommandGroup key={group.label} heading={group.label}>
              {group.items.map((item) => (
                <CommandItem key={item.href + item.label} value={`${item.label} ${group.label} ${item.keywords ?? ""}`} onSelect={() => go(item.href)}>
                  <item.icon className="mr-2 h-4 w-4" />{item.label}
                </CommandItem>
              ))}
            </CommandGroup>
          ))}
          {workspaces.length > 0 && (
            <CommandGroup heading="Chuyển không gian">
              {workspaces.map((w) => <CommandItem key={w.label} value={w.label} onSelect={() => go(w.href)}><Home className="mr-2 h-4 w-4" />{w.label}</CommandItem>)}
            </CommandGroup>
          )}
        </CommandList>
      </CommandDialog>
    </div>
  );
}
