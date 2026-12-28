/** Menu of the platform reports: the sections, grouped by what a reader comes for. The section on screen is kept in the address as `muc`. */
import {
  ArrowLeft, BriefcaseBusiness, Building2, Columns3, Filter, GraduationCap, Headset, Landmark, LayoutDashboard, LineChart, MapPin, Megaphone, Printer, Scale, Sparkles, Tags, Target, UserCog, Users, WalletCards, type LucideIcon,
} from "lucide-react";

export type Section = { key: string; label: string; icon: LucideIcon; keywords?: string };
export const SECTIONS: { label: string; items: Section[] }[] = [
  { label: "Điều hành", items: [{ key: "toan-canh", label: "Toàn cảnh", icon: LayoutDashboard, keywords: "dashboard biểu đồ bản đồ" }, { key: "vai-tro", label: "Theo vai trò", icon: UserCog, keywords: "giám đốc kinh doanh vận hành" }, { key: "tong-quan", label: "Tổng quan số liệu", icon: LineChart }, { key: "muc-tieu", label: "Mục tiêu", icon: Target, keywords: "kpi" }] },
  { label: "Tuyển dụng", items: [{ key: "ung-tuyen", label: "Hiệu quả tuyển dụng", icon: Filter, keywords: "phễu tỷ lệ" }, { key: "tin", label: "Tin tuyển dụng", icon: BriefcaseBusiness }, { key: "nganh", label: "Ngành nghề", icon: Tags }, { key: "vi-tri", label: "Vị trí", icon: Sparkles }, { key: "dia-diem", label: "Địa điểm", icon: MapPin, keywords: "bản đồ tỉnh thành" }, { key: "phan-tich", label: "Phân tích kết hợp", icon: Columns3 }, { key: "thi-truong", label: "Thị trường", icon: Scale, keywords: "cung cầu lương kỹ năng" }] },
  { label: "Người dùng và đối tác", items: [{ key: "nguoi-dung", label: "Người dùng", icon: Users }, { key: "doanh-nghiep", label: "Doanh nghiệp", icon: Building2 }, { key: "thuong-hieu", label: "Thương hiệu", icon: Landmark }, { key: "truong", label: "Trường học", icon: GraduationCap }, { key: "tot-nghiep", label: "Sau tốt nghiệp", icon: GraduationCap }] },
  { label: "Kinh doanh", items: [{ key: "marketing", label: "Marketing", icon: Megaphone }, { key: "doanh-thu", label: "Doanh thu", icon: WalletCards }, { key: "cham-soc", label: "Chăm sóc khách hàng", icon: Headset }, { key: "bao-cao", label: "Báo cáo in", icon: Printer }] },
];
export const ALL_SECTIONS = SECTIONS.flatMap((g) => g.items);
/** Links saved before the overview existed name a role but no section. */
export const sectionOf = (muc: string | undefined, lens: string | undefined) => ALL_SECTIONS.find((s) => s.key === muc)?.key ?? (lens ? "vai-tro" : "toan-canh");
/** Period and filters go along to the next section. */
export function analyticsMenu(base: string, search: string, open: string) {
  const href = (key: string) => { const q = new URLSearchParams(search); q.delete("vai"); q.set("muc", key); return `${base}?${q}`; };
  return {
    isActive: (_location: string, to: string) => new URLSearchParams(to.split("?")[1] ?? "").get("muc") === open,
    groups: [{ label: "Thống kê hệ thống", items: [{ href: "/super-admin", label: "Về trang quản trị", icon: ArrowLeft }] }, ...SECTIONS.map((g) => ({ label: g.label, items: g.items.map((s) => ({ href: href(s.key), label: s.label, icon: s.icon, keywords: s.keywords })) }))],
  };
}
