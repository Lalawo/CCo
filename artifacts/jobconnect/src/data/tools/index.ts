import type { PublicMenuItem } from "@/lib/public-navigation";
import { MBTI_QUIZ } from "./mbti";
import { ENNEAGRAM_QUIZ } from "./enneagram";
import { DISC_QUIZ } from "./disc";
import { HOLLAND_QUIZ } from "./holland";
import { IQ_QUIZ } from "./iq";
import { EQ_QUIZ } from "./eq";
import type { Quiz } from "./types";

export const QUIZZES: Quiz[] = [MBTI_QUIZ, ENNEAGRAM_QUIZ, DISC_QUIZ, HOLLAND_QUIZ, IQ_QUIZ, EQ_QUIZ];
export const findQuiz = (slug: string) => QUIZZES.find(q => q.slug === slug);
export const quizPath = (slug: string) => `/cong-cu/trac-nghiem/${slug}`;

export type ToolCard = { id: string; label: string; href: string; description: string; badge: string };

export const TOOL_CARDS: ToolCard[] = [
  { id: "salary-lookup", label: "Tra cứu lương", href: "/luong", description: "Xem mức lương theo vị trí, kinh nghiệm và khu vực từ dữ liệu người dùng chia sẻ.", badge: "Lương" },
  { id: "gross-net", label: "Tính lương Gross – Net", href: "/cong-cu/tinh-luong-gross-net", description: "Quy đổi hai chiều theo biểu thuế 5 bậc, giảm trừ gia cảnh và mức đóng bảo hiểm năm 2026.", badge: "Lương" },
  { id: "bhxh", label: "Tính BHXH một lần", href: "/cong-cu/tinh-bhxh-mot-lan", description: "Ước tính số tiền BHXH một lần theo Luật BHXH 2024 và hệ số trượt giá năm 2026.", badge: "Bảo hiểm" },
  { id: "compass", label: "La bàn hướng nghiệp", href: "/cong-cu/la-ban-huong-nghiep", description: "Chọn khối ngành để xem vị trí công việc, lộ trình thăng tiến và kỹ năng cần có.", badge: "Hướng nghiệp" },
  { id: "personality", label: "Trắc nghiệm tính cách", href: "/cong-cu/trac-nghiem-tinh-cach", description: "Sáu bài trắc nghiệm: MBTI, Enneagram, DISC, Holland, IQ và EQ, có kết quả ngay.", badge: "Trắc nghiệm" },
];

export const TOOLS_MENU_ITEMS: PublicMenuItem[] = [
  { id: "tools-salary-lookup", label: "Tra cứu lương", href: "/luong" },
  { id: "tools-gross-net", label: "Tính lương Gross – Net", href: "/cong-cu/tinh-luong-gross-net" },
  { id: "tools-bhxh", label: "Tính BHXH một lần", href: "/cong-cu/tinh-bhxh-mot-lan" },
  { id: "tools-compass", label: "La bàn hướng nghiệp", href: "/cong-cu/la-ban-huong-nghiep" },
  {
    id: "tools-personality", label: "Trắc nghiệm tính cách",
    children: [
      { id: "tools-quiz-all", label: "Tất cả bài trắc nghiệm", href: "/cong-cu/trac-nghiem-tinh-cach" },
      ...QUIZZES.map(q => ({ id: `tools-quiz-${q.slug}`, label: q.menuLabel, href: quizPath(q.slug) })),
    ],
  },
];
