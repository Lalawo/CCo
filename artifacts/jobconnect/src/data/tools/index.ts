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
  { id: "unemployment", label: "Tính trợ cấp thất nghiệp", href: "/cong-cu/tinh-tro-cap-that-nghiep", description: "Ước tính mức hưởng và số tháng nhận trợ cấp theo Luật Việc làm 2025.", badge: "Bảo hiểm" },
  { id: "pit", label: "Quyết toán thuế TNCN", href: "/cong-cu/tinh-thue-tncn", description: "Tính thuế thu nhập cá nhân cả năm, biết mình được hoàn hay phải nộp thêm.", badge: "Thuế" },
  { id: "savings", label: "Kế hoạch tiết kiệm", href: "/cong-cu/ke-hoach-tiet-kiem", description: "Tiết kiệm đều mỗi tháng với lãi kép, xem số tiền tích luỹ theo từng năm.", badge: "Tài chính" },
  { id: "interview", label: "Câu hỏi phỏng vấn", href: "/cong-cu/cau-hoi-phong-van", description: "Hơn 20 câu hỏi thường gặp kèm mục đích, cách trả lời và câu trả lời mẫu.", badge: "Phỏng vấn" },
  { id: "admission", label: "Tính điểm tốt nghiệp, khả năng đậu đại học", href: "/cong-cu/kha-nang-dau-dai-hoc", description: "Nhập điểm bốn môn thi và học bạ để biết đậu tốt nghiệp chưa, hợp với ngành và trường nào theo điểm chuẩn 2026.", badge: "Tuyển sinh" },
  { id: "map-360", label: "Bản đồ 360° chọn ngành, chọn trường", href: "/dinh-huong/ban-do-360", description: "Dành cho học sinh: tìm khối ngành hợp, so sánh trường, điểm chuẩn, chi phí và xếp nguyện vọng.", badge: "Hướng nghiệp" },
  { id: "compass", label: "La bàn hướng nghiệp", href: "/cong-cu/la-ban-huong-nghiep", description: "Chọn khối ngành để xem vị trí công việc, lộ trình thăng tiến và kỹ năng cần có.", badge: "Hướng nghiệp" },
  { id: "personality", label: "Trắc nghiệm tính cách", href: "/cong-cu/trac-nghiem-tinh-cach", description: "Sáu bài trắc nghiệm: MBTI, Enneagram, DISC, Holland, IQ và EQ, có kết quả ngay.", badge: "Trắc nghiệm" },
];

export const TOOLS_MENU_ITEMS: PublicMenuItem[] = [
  { id: "tools-salary-lookup", label: "Tra cứu lương", href: "/luong" },
  { id: "tools-gross-net", label: "Tính lương Gross – Net", href: "/cong-cu/tinh-luong-gross-net" },
  { id: "tools-bhxh", label: "Tính BHXH một lần", href: "/cong-cu/tinh-bhxh-mot-lan" },
  { id: "tools-unemployment", label: "Tính trợ cấp thất nghiệp", href: "/cong-cu/tinh-tro-cap-that-nghiep" },
  { id: "tools-pit", label: "Quyết toán thuế TNCN", href: "/cong-cu/tinh-thue-tncn" },
  { id: "tools-savings", label: "Kế hoạch tiết kiệm", href: "/cong-cu/ke-hoach-tiet-kiem" },
  { id: "tools-interview", label: "Câu hỏi phỏng vấn", href: "/cong-cu/cau-hoi-phong-van" },
  { id: "tools-admission", label: "Khả năng đậu đại học", href: "/cong-cu/kha-nang-dau-dai-hoc" },
  { id: "tools-compass", label: "La bàn hướng nghiệp", href: "/cong-cu/la-ban-huong-nghiep" },
  {
    id: "tools-personality", label: "Trắc nghiệm tính cách",
    children: [
      { id: "tools-quiz-all", label: "Tất cả bài trắc nghiệm", href: "/cong-cu/trac-nghiem-tinh-cach" },
      ...QUIZZES.map(q => ({ id: `tools-quiz-${q.slug}`, label: q.menuLabel, href: quizPath(q.slug) })),
    ],
  },
];
