import { Link } from "wouter";
import { BriefcaseBusiness, Calculator, GraduationCap, Home, School } from "lucide-react";

const TABS = [
  { href: "/", label: "Trang chủ", icon: Home, match: ["/"] },
  { href: "/viec-lam", label: "Việc làm", icon: BriefcaseBusiness, match: ["/viec-lam", "/doanh-nghiep", "/luong"] },
  { href: "/thuc-tap", label: "Thực tập", icon: GraduationCap, match: ["/thuc-tap"] },
  { href: "/truong-hoc", label: "Trường học", icon: School, match: ["/truong-hoc", "/tuyen-sinh", "/nganh-hoc", "/chuong-trinh", "/diem-chuan", "/diem-san", "/hoc-bong", "/tin-tuyen-sinh", "/quy-doi-diem", "/so-sanh", "/ban-do"] },
  { href: "/cong-cu", label: "Công cụ", icon: Calculator, match: ["/cong-cu", "/dinh-huong"] },
];

const under = (location: string, path: string) => (path === "/" ? location === "/" : location === path || location.startsWith(`${path}/`));

/** A posting has its own bottom bar with the apply button, so the tab bar steps aside there. */
export const hasOwnBottomBar = (location: string) => /^\/(viec-lam|thuc-tap)\/(?!tot-nghiep|giay-to)[^/]+$/.test(location);

/** App-like bottom navigation for phones and upright tablets. Hidden on phones held sideways, where height is scarce. */
export default function MobileTabBar({ location, onNavigate }: { location: string; onNavigate: () => void }) {
  if (hasOwnBottomBar(location)) return null;
  return (
    <nav aria-label="Điều hướng nhanh" data-testid="mobile-tab-bar"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e6e8ed] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-18px_rgba(20,31,52,.45)] backdrop-blur lg:hidden [@media(max-height:480px)]:hidden">
      <div className="mx-auto grid max-w-xl grid-cols-5">
        {TABS.map(({ href, label, icon: Icon, match }) => {
          const on = match.some((path) => under(location, path));
          return (
            <Link key={href} href={href} onClick={onNavigate} aria-current={on ? "page" : undefined} data-testid={`tab-bar-${href.slice(1) || "home"}`}
              className={`flex min-h-[58px] flex-col items-center justify-center gap-0.5 text-[11px] font-semibold transition-colors ${on ? "text-[#bd1e46]" : "text-[#5b6577] active:text-[#bd1e46]"}`}>
              <span className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors ${on ? "bg-[#fbdbe3]" : ""}`}><Icon className="h-5 w-5" strokeWidth={on ? 2.4 : 2} /></span>
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
