import { BarChart3, Calculator, Code2, Cog, GraduationCap, Languages, Megaphone, Palette, Scale, Sprout, Stethoscope, Truck, type LucideIcon } from "lucide-react";

/** Màu và biểu tượng riêng của từng khối ngành, dùng thống nhất trong Bản đồ 360°. */
const STYLES: Record<string, { color: string; icon: LucideIcon }> = {
  "cong-nghe-thong-tin": { color: "#2f6fde", icon: Code2 }, "kinh-te-quan-tri": { color: "#bd1e46", icon: BarChart3 }, "marketing-truyen-thong": { color: "#d9480f", icon: Megaphone },
  "tai-chinh-ke-toan": { color: "#0f7f6d", icon: Calculator }, "ky-thuat-cong-nghiep": { color: "#475a7d", icon: Cog }, "y-duoc": { color: "#c22f5e", icon: Stethoscope },
  "giao-duc": { color: "#7a4fd6", icon: GraduationCap }, "ngon-ngu-du-lich": { color: "#0c7ea3", icon: Languages }, "thiet-ke-kien-truc": { color: "#b0308f", icon: Palette },
  logistics: { color: "#a35b00", icon: Truck }, luat: { color: "#5a4632", icon: Scale }, "nong-nghiep-moi-truong": { color: "#2f8a3e", icon: Sprout },
};
export const fieldStyle = (slug: string) => STYLES[slug] ?? { color: "#667085", icon: GraduationCap };
