import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useJobIndustries } from "@/hooks/use-job-industries";
import {
  Plus, Edit2, Trash2, Upload, Download, Search, X, Check,
  GripVertical, Merge, AlertCircle, ChevronDown, ChevronRight,
  ToggleLeft, ToggleRight, Copy, Eye, EyeOff,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

type CategoryItem = {
  id: string;
  label: string;
  slug: string;
  count: number;
  active: boolean;
  note?: string;
  meta?: string;       // extra field (range, code, parent, etc.)
  order?: number;
};

type CategoryGroup = {
  id: string;
  label: string;
  description: string;
  icon: string;
  color: string;
  bg: string;
  section: string;
  hasSlug?: boolean;
  hasMeta?: boolean;
  metaLabel?: string;
  metaPlaceholder?: string;
};

// ─── Category Group Definitions ──────────────────────────────────────────────

const SECTIONS = ["Nghề nghiệp", "Điều kiện", "Địa lý", "Doanh nghiệp"];

const CATEGORY_GROUPS: CategoryGroup[] = [
  // Nghề nghiệp
  { id: "industry",        label: "Ngành nghề",          description: "Phân loại ngành kinh tế - kỹ thuật",      icon: "🏭", color: "text-blue-700",   bg: "bg-blue-50",    section: "Nghề nghiệp", hasSlug: true },
  { id: "major",           label: "Chuyên ngành",         description: "Chuyên ngành học thuật từ các trường",    icon: "🎓", color: "text-indigo-700", bg: "bg-indigo-50",  section: "Nghề nghiệp", hasSlug: true, hasMeta: true, metaLabel: "Ngành cha", metaPlaceholder: "VD: Công nghệ thông tin" },
  { id: "skill",           label: "Kỹ năng",              description: "Kỹ năng chuyên môn, ngoại ngữ, công cụ", icon: "⚡", color: "text-violet-700", bg: "bg-violet-50",  section: "Nghề nghiệp", hasSlug: true },
  { id: "certificate",     label: "Chứng chỉ",            description: "Bằng cấp, chứng chỉ được yêu cầu",       icon: "🏅", color: "text-purple-700", bg: "bg-purple-50",  section: "Nghề nghiệp", hasSlug: true, hasMeta: true, metaLabel: "Tổ chức cấp", metaPlaceholder: "VD: Microsoft, Google, IELTS..." },
  { id: "benefit",         label: "Phúc lợi",             description: "Các loại phúc lợi doanh nghiệp cung cấp", icon: "🎁", color: "text-pink-700",   bg: "bg-pink-50",    section: "Nghề nghiệp", hasSlug: true },

  // Điều kiện
  { id: "level",           label: "Cấp bậc",              description: "Cấp độ kinh nghiệm, vị trí trong tổ chức",icon: "📊", color: "text-rose-700",   bg: "bg-rose-50",    section: "Điều kiện", hasSlug: true, hasMeta: true, metaLabel: "Năm KN tối thiểu", metaPlaceholder: "VD: 0, 1, 3, 5..." },
  { id: "experience",      label: "Kinh nghiệm",          description: "Khoảng năm kinh nghiệm yêu cầu",         icon: "⏳", color: "text-orange-700", bg: "bg-orange-50",  section: "Điều kiện", hasSlug: true, hasMeta: true, metaLabel: "Khoảng (năm)", metaPlaceholder: "VD: 0-1, 2-3, 5+" },
  { id: "job-type",        label: "Loại hình việc làm",   description: "Full-time, part-time, remote, contract...",icon: "💼", color: "text-red-700",    bg: "bg-red-50",     section: "Điều kiện", hasSlug: true },
  { id: "internship-type", label: "Loại hình thực tập",   description: "Học thuật, tốt nghiệp, nghiên cứu...",   icon: "📚", color: "text-amber-700",  bg: "bg-amber-50",   section: "Điều kiện", hasSlug: true },
  { id: "work-mode",       label: "Hình thức làm việc",   description: "Onsite, remote, hybrid...",               icon: "🏠", color: "text-yellow-700", bg: "bg-yellow-50",  section: "Điều kiện", hasSlug: true },
  { id: "salary",          label: "Mức lương",            description: "Khoảng lương dùng trong bộ lọc tìm kiếm",icon: "💰", color: "text-lime-700",   bg: "bg-lime-50",    section: "Điều kiện", hasSlug: true, hasMeta: true, metaLabel: "Khoảng (triệu/tháng)", metaPlaceholder: "VD: 5-10, 10-20, 20-30" },

  // Địa lý
  { id: "province",        label: "Tỉnh thành",           description: "34 tỉnh/thành theo đơn vị hành chính 2025",icon: "🗺️", color: "text-green-700",  bg: "bg-green-50",   section: "Địa lý", hasSlug: true, hasMeta: true, metaLabel: "Vùng miền", metaPlaceholder: "Miền Bắc / Miền Trung / Miền Nam" },
  { id: "district",        label: "Quận huyện",           description: "Quận/huyện theo từng tỉnh thành",         icon: "📍", color: "text-emerald-700",bg: "bg-emerald-50", section: "Địa lý", hasSlug: true, hasMeta: true, metaLabel: "Thuộc tỉnh", metaPlaceholder: "VD: Hà Nội, TP.HCM..." },
  { id: "industrial-zone", label: "Khu công nghiệp",      description: "KCN, KCX đang hoạt động",                 icon: "🏗️", color: "text-teal-700",   bg: "bg-teal-50",    section: "Địa lý", hasSlug: true, hasMeta: true, metaLabel: "Tỉnh thành", metaPlaceholder: "VD: Bình Dương, Đồng Nai..." },

  // Doanh nghiệp
  { id: "company-type",    label: "Loại doanh nghiệp",   description: "FDI, startup, tập đoàn, DNNN...",         icon: "🏢", color: "text-cyan-700",   bg: "bg-cyan-50",    section: "Doanh nghiệp", hasSlug: true },
  { id: "company-size",    label: "Quy mô doanh nghiệp", description: "Số lượng nhân viên theo dải",             icon: "👥", color: "text-sky-700",    bg: "bg-sky-50",     section: "Doanh nghiệp", hasSlug: true, hasMeta: true, metaLabel: "Khoảng nhân sự", metaPlaceholder: "VD: 1-10, 100-500, 1000+" },
  { id: "tag",             label: "Tags",                 description: "Tag tự do dùng cho gợi ý & SEO",          icon: "🏷️", color: "text-slate-700",  bg: "bg-slate-50",   section: "Doanh nghiệp", hasSlug: true },
];

// ─── Rich Sample Data ─────────────────────────────────────────────────────────

const ALL_ITEMS: Record<string, CategoryItem[]> = {
  industry: [
    { id: "i1",  label: "Công nghệ thông tin",       slug: "cntt",           count: 4840, active: true },
    { id: "i2",  label: "Kỹ thuật & Sản xuất",       slug: "ky-thuat",       count: 3260, active: true },
    { id: "i3",  label: "Ngân hàng - Tài chính",     slug: "ngan-hang",      count: 2810, active: true },
    { id: "i4",  label: "Thương mại điện tử",        slug: "ecommerce",      count: 2120, active: true },
    { id: "i5",  label: "Bất động sản",              slug: "bat-dong-san",   count: 1620, active: true },
    { id: "i6",  label: "Logistics & Vận tải",       slug: "logistics",      count: 1440, active: true },
    { id: "i7",  label: "Giáo dục & Đào tạo",        slug: "giao-duc",       count:  980, active: true },
    { id: "i8",  label: "Y tế & Dược phẩm",          slug: "y-te",           count:  760, active: true },
    { id: "i9",  label: "Marketing & Truyền thông",  slug: "marketing",      count: 2340, active: true },
    { id: "i10", label: "Kế toán - Kiểm toán",       slug: "ke-toan",        count: 1890, active: true },
    { id: "i11", label: "Nhà hàng - Khách sạn",      slug: "hospitality",    count:  940, active: true },
    { id: "i12", label: "Xây dựng & Kiến trúc",      slug: "xay-dung",       count:  820, active: true },
    { id: "i13", label: "Nông nghiệp & Thực phẩm",   slug: "nong-nghiep",    count:  530, active: true },
    { id: "i14", label: "Năng lượng & Môi trường",   slug: "nang-luong",     count:  310, active: false },
    { id: "i15", label: "Hàng không & Du lịch",      slug: "du-lich",        count:  670, active: true },
    { id: "i16", label: "Truyền thông & Giải trí",   slug: "giai-tri",       count:  480, active: true },
    { id: "i17", label: "Pháp lý & Tư vấn",          slug: "phap-ly",        count:  390, active: true },
    { id: "i18", label: "Bán lẻ & Tiêu dùng",        slug: "ban-le",         count: 1120, active: true },
    { id: "i19", label: "Tài chính - Bảo hiểm",      slug: "bao-hiem",       count:  840, active: true },
    { id: "i20", label: "Dệt may & Thời trang",       slug: "det-may",        count:  420, active: false },
  ],

  major: [
    { id: "m1",  label: "Kỹ thuật phần mềm",         slug: "ktpm",     meta: "Công nghệ thông tin",   count: 3200, active: true },
    { id: "m2",  label: "Khoa học máy tính",          slug: "khmt",     meta: "Công nghệ thông tin",   count: 2800, active: true },
    { id: "m3",  label: "Hệ thống thông tin",         slug: "httt",     meta: "Công nghệ thông tin",   count: 1900, active: true },
    { id: "m4",  label: "Mạng máy tính & ATTT",       slug: "mmt",      meta: "Công nghệ thông tin",   count: 1400, active: true },
    { id: "m5",  label: "Trí tuệ nhân tạo",           slug: "ai-major", meta: "Công nghệ thông tin",   count: 1100, active: true },
    { id: "m6",  label: "Kỹ thuật điện - điện tử",    slug: "ktddt",    meta: "Kỹ thuật & Sản xuất",   count: 2100, active: true },
    { id: "m7",  label: "Kỹ thuật cơ khí",            slug: "ktck",     meta: "Kỹ thuật & Sản xuất",   count: 1800, active: true },
    { id: "m8",  label: "Tự động hóa",                slug: "tdh",      meta: "Kỹ thuật & Sản xuất",   count: 1200, active: true },
    { id: "m9",  label: "Quản trị kinh doanh",        slug: "qtkd",     meta: "Kinh tế",                count: 3600, active: true },
    { id: "m10", label: "Kế toán",                    slug: "kt",       meta: "Kinh tế",                count: 2900, active: true },
    { id: "m11", label: "Tài chính - Ngân hàng",      slug: "tcnh",     meta: "Kinh tế",                count: 2400, active: true },
    { id: "m12", label: "Marketing",                  slug: "mkt",      meta: "Kinh tế",                count: 2100, active: true },
    { id: "m13", label: "Quản trị nhân lực",          slug: "qtnl",     meta: "Kinh tế",                count: 1300, active: true },
    { id: "m14", label: "Logistics & Chuỗi cung ứng", slug: "logi",     meta: "Kinh tế",                count: 1100, active: true },
    { id: "m15", label: "Ngôn ngữ Anh",               slug: "nna",      meta: "Ngoại ngữ",              count: 1800, active: true },
    { id: "m16", label: "Ngôn ngữ Nhật",              slug: "nnj",      meta: "Ngoại ngữ",              count: 1200, active: true },
    { id: "m17", label: "Ngôn ngữ Hàn",               slug: "nnk",      meta: "Ngoại ngữ",              count:  940, active: true },
    { id: "m18", label: "Y khoa",                     slug: "yk",       meta: "Y - Dược",               count:  620, active: true },
    { id: "m19", label: "Dược học",                   slug: "dh",       meta: "Y - Dược",               count:  490, active: true },
    { id: "m20", label: "Kiến trúc",                  slug: "ktr",      meta: "Xây dựng",               count:  680, active: true },
  ],

  skill: [
    { id: "s1",  label: "ReactJS / React Native",     slug: "reactjs",          count: 3800, active: true },
    { id: "s2",  label: "Java / Spring Boot",         slug: "java",             count: 3200, active: true },
    { id: "s3",  label: "Python / Django / FastAPI",  slug: "python",           count: 2900, active: true },
    { id: "s4",  label: "SQL & NoSQL",                slug: "sql",              count: 2700, active: true },
    { id: "s5",  label: "Node.js / TypeScript",       slug: "nodejs",           count: 2400, active: true },
    { id: "s6",  label: "Tiếng Anh (giao tiếp)",      slug: "tieng-anh",        count: 5600, active: true },
    { id: "s7",  label: "Tiếng Nhật (N3+)",           slug: "tieng-nhat",       count: 1200, active: true },
    { id: "s8",  label: "Tiếng Hàn (TOPIK 4+)",       slug: "tieng-han",        count:  840, active: true },
    { id: "s9",  label: "AutoCAD",                    slug: "autocad",          count: 1540, active: true },
    { id: "s10", label: "SolidWorks",                 slug: "solidworks",       count:  890, active: true },
    { id: "s11", label: "PLC Programming",            slug: "plc",              count:  720, active: true },
    { id: "s12", label: "Power BI / Tableau",         slug: "power-bi",         count:  980, active: true },
    { id: "s13", label: "Digital Marketing",          slug: "digital-marketing",count: 1840, active: true },
    { id: "s14", label: "Photoshop / Illustrator",    slug: "adobe",            count:  920, active: true },
    { id: "s15", label: "Quản lý dự án (PMP/Agile)",  slug: "pm",               count: 1100, active: true },
    { id: "s16", label: "Excel nâng cao",             slug: "excel",            count: 3100, active: true },
    { id: "s17", label: "SAP",                        slug: "sap",              count:  640, active: true },
    { id: "s18", label: "AWS / Azure / GCP",          slug: "cloud",            count: 1380, active: true },
    { id: "s19", label: "Machine Learning / AI",      slug: "ml-ai",            count:  920, active: true },
    { id: "s20", label: "Leadership & Communication", slug: "leadership",       count:  780, active: false },
  ],

  certificate: [
    { id: "c1",  label: "IELTS 6.0+",                 slug: "ielts",        meta: "British Council / IDP",  count: 2100, active: true },
    { id: "c2",  label: "TOEIC 700+",                 slug: "toeic",        meta: "ETS",                    count: 3400, active: true },
    { id: "c3",  label: "JLPT N3 / N2 / N1",          slug: "jlpt",         meta: "Japan Foundation",       count: 1200, active: true },
    { id: "c4",  label: "TOPIK 4 / 5 / 6",            slug: "topik",        meta: "NIIED",                  count:  840, active: true },
    { id: "c5",  label: "AWS Certified",               slug: "aws-cert",     meta: "Amazon Web Services",    count:  680, active: true },
    { id: "c6",  label: "Google Analytics / Ads",      slug: "google-cert",  meta: "Google",                 count: 1100, active: true },
    { id: "c7",  label: "PMP",                         slug: "pmp",          meta: "PMI",                    count:  490, active: true },
    { id: "c8",  label: "CPA / ACCA",                  slug: "acca",         meta: "ACCA / ICPAS",           count:  620, active: true },
    { id: "c9",  label: "CFA",                         slug: "cfa",          meta: "CFA Institute",          count:  280, active: true },
    { id: "c10", label: "Chứng chỉ Kế toán Viên",     slug: "ktv",          meta: "Bộ Tài chính VN",        count: 1800, active: true },
    { id: "c11", label: "Bằng lái xe B2",             slug: "lai-xe-b2",    meta: "Bộ Giao thông VN",       count: 2400, active: true },
    { id: "c12", label: "Chứng chỉ hành nghề Dược",   slug: "duoc",         meta: "Bộ Y tế VN",             count:  320, active: true },
    { id: "c13", label: "Six Sigma Green Belt",        slug: "six-sigma",    meta: "ASQ / IASSC",            count:  210, active: false },
    { id: "c14", label: "CompTIA Security+",           slug: "sec-plus",     meta: "CompTIA",                count:  340, active: true },
  ],

  benefit: [
    { id: "b1",  label: "Bảo hiểm sức khỏe cao cấp", slug: "bh-sk",        count: 3200, active: true },
    { id: "b2",  label: "Thưởng tháng 13",            slug: "thuong-13",    count: 4100, active: true },
    { id: "b3",  label: "Thưởng KPI / Hiệu suất",     slug: "thuong-kpi",   count: 3600, active: true },
    { id: "b4",  label: "Laptop / Thiết bị làm việc", slug: "laptop",       count: 2800, active: true },
    { id: "b5",  label: "Xe đưa đón / Phụ cấp đi lại",slug: "di-lai",      count: 2100, active: true },
    { id: "b6",  label: "Nghỉ phép 12+ ngày/năm",     slug: "nghi-phep",    count: 3900, active: true },
    { id: "b7",  label: "Remote / Hybrid linh hoạt",  slug: "remote",       count: 1800, active: true },
    { id: "b8",  label: "Cổ phiếu ESOP",              slug: "esop",         count:  490, active: true },
    { id: "b9",  label: "Phụ cấp ăn trưa",            slug: "an-trua",      count: 2900, active: true },
    { id: "b10", label: "Đào tạo & Phát triển",        slug: "dao-tao",      count: 2600, active: true },
    { id: "b11", label: "Team building hàng năm",      slug: "team-building",count: 3100, active: true },
    { id: "b12", label: "Khám sức khỏe định kỳ",       slug: "kham-sk",      count: 3400, active: true },
    { id: "b13", label: "CLB thể thao / Gym",          slug: "gym",          count:  820, active: false },
    { id: "b14", label: "Phụ cấp điện thoại",          slug: "dien-thoai",   count: 1900, active: true },
  ],

  level: [
    { id: "l1",  label: "Intern / Thực tập sinh",     slug: "intern",    meta: "0",    count: 8400, active: true },
    { id: "l2",  label: "Fresher",                    slug: "fresher",   meta: "0–1",  count: 5600, active: true },
    { id: "l3",  label: "Junior",                     slug: "junior",    meta: "1–3",  count: 4200, active: true },
    { id: "l4",  label: "Middle",                     slug: "middle",    meta: "3–5",  count: 3100, active: true },
    { id: "l5",  label: "Senior",                     slug: "senior",    meta: "5+",   count: 2400, active: true },
    { id: "l6",  label: "Lead / Team Lead",           slug: "lead",      meta: "5+",   count: 1800, active: true },
    { id: "l7",  label: "Manager",                    slug: "manager",   meta: "7+",   count: 1200, active: true },
    { id: "l8",  label: "Director / C-Level",         slug: "director",  meta: "10+",  count:  680, active: true },
  ],

  experience: [
    { id: "e1", label: "Không yêu cầu kinh nghiệm",   slug: "no-exp",    meta: "0 năm",    count: 6200, active: true },
    { id: "e2", label: "Dưới 1 năm",                  slug: "lt-1y",     meta: "< 1 năm",  count: 3800, active: true },
    { id: "e3", label: "1 – 2 năm",                   slug: "1-2y",      meta: "1–2 năm",  count: 5100, active: true },
    { id: "e4", label: "2 – 3 năm",                   slug: "2-3y",      meta: "2–3 năm",  count: 4200, active: true },
    { id: "e5", label: "3 – 5 năm",                   slug: "3-5y",      meta: "3–5 năm",  count: 3600, active: true },
    { id: "e6", label: "5 – 7 năm",                   slug: "5-7y",      meta: "5–7 năm",  count: 1900, active: true },
    { id: "e7", label: "Trên 7 năm",                  slug: "gt-7y",     meta: "> 7 năm",  count:  980, active: true },
  ],

  "job-type": [
    { id: "jt1", label: "Toàn thời gian",             slug: "full-time",   count: 18400, active: true },
    { id: "jt2", label: "Bán thời gian",              slug: "part-time",   count:  3200, active: true },
    { id: "jt3", label: "Remote hoàn toàn",           slug: "remote",      count:  4100, active: true },
    { id: "jt4", label: "Hybrid (kết hợp)",           slug: "hybrid",      count:  2800, active: true },
    { id: "jt5", label: "Hợp đồng ngắn hạn",         slug: "contract",    count:  1200, active: true },
    { id: "jt6", label: "Freelance / Dự án",          slug: "freelance",   count:   890, active: true },
  ],

  "internship-type": [
    { id: "tp1", label: "Thực tập học phần",          slug: "hoc-phan",    count: 2400, active: true, note: "Bắt buộc theo chương trình đào tạo" },
    { id: "tp2", label: "Thực tập tốt nghiệp",       slug: "tot-nghiep",  count: 1800, active: true, note: "Học kỳ cuối, viết khóa luận tốt nghiệp" },
    { id: "tp3", label: "Thực tập việc làm",          slug: "viec-lam",    count: 3200, active: true, note: "Không ràng buộc tín chỉ, hướng đến tuyển dụng" },
    { id: "tp4", label: "Thực tập nghiên cứu",        slug: "nghien-cuu",  count:  420, active: true, note: "Lab, viện nghiên cứu, học thuật" },
  ],

  "work-mode": [
    { id: "wm1", label: "Làm việc tại văn phòng",     slug: "onsite",      count: 14200, active: true },
    { id: "wm2", label: "Làm việc từ xa (Remote)",    slug: "remote",      count:  4100, active: true },
    { id: "wm3", label: "Kết hợp (Hybrid)",           slug: "hybrid",      count:  2800, active: true },
    { id: "wm4", label: "Làm việc tại xưởng / nhà máy",slug: "factory",   count:  3600, active: true },
    { id: "wm5", label: "Di chuyển / Thị trường",     slug: "fieldwork",   count:  1900, active: true },
  ],

  salary: [
    { id: "sl1",  label: "Thỏa thuận",                slug: "thoathuan",   meta: "—",         count: 6800, active: true },
    { id: "sl2",  label: "Dưới 5 triệu",              slug: "lt-5m",       meta: "< 5 tr",    count: 1200, active: true },
    { id: "sl3",  label: "5 – 8 triệu",               slug: "5-8m",        meta: "5–8 tr",    count: 3400, active: true },
    { id: "sl4",  label: "8 – 12 triệu",              slug: "8-12m",       meta: "8–12 tr",   count: 4100, active: true },
    { id: "sl5",  label: "12 – 18 triệu",             slug: "12-18m",      meta: "12–18 tr",  count: 3800, active: true },
    { id: "sl6",  label: "18 – 25 triệu",             slug: "18-25m",      meta: "18–25 tr",  count: 2900, active: true },
    { id: "sl7",  label: "25 – 40 triệu",             slug: "25-40m",      meta: "25–40 tr",  count: 1800, active: true },
    { id: "sl8",  label: "40 – 60 triệu",             slug: "40-60m",      meta: "40–60 tr",  count:  840, active: true },
    { id: "sl9",  label: "Trên 60 triệu",             slug: "gt-60m",      meta: "> 60 tr",   count:  420, active: true },
    { id: "sl10", label: "Trên 100 triệu",            slug: "gt-100m",     meta: "> 100 tr",  count:  180, active: true },
  ],

  province: [
    { id: "pv1",  label: "Hà Nội",                    slug: "ha-noi",      meta: "Miền Bắc",       count: 18600, active: true },
    { id: "pv2",  label: "TP.HCM",                    slug: "tphcm",       meta: "Miền Nam",       count: 28700, active: true },
    { id: "pv3",  label: "Đà Nẵng",                   slug: "da-nang",     meta: "Miền Trung",     count:  4200, active: true },
    { id: "pv4",  label: "Hải Phòng",                 slug: "hai-phong",   meta: "Miền Bắc",       count:  2800, active: true },
    { id: "pv5",  label: "Bình Dương",                slug: "binh-duong",  meta: "Đông Nam Bộ",    count:  7100, active: true },
    { id: "pv6",  label: "Đồng Nai",                  slug: "dong-nai",    meta: "Đông Nam Bộ",    count:  6200, active: true },
    { id: "pv7",  label: "Cần Thơ",                   slug: "can-tho",     meta: "Tây Nam Bộ",     count:  1680, active: true },
    { id: "pv8",  label: "Bắc Ninh",                  slug: "bac-ninh",    meta: "Miền Bắc",       count:  2100, active: true },
    { id: "pv9",  label: "Quảng Ninh",                slug: "quang-ninh",  meta: "Miền Bắc",       count:  1420, active: true },
    { id: "pv10", label: "Thanh Hóa",                 slug: "thanh-hoa",   meta: "Bắc Trung Bộ",   count:  1200, active: true },
    { id: "pv11", label: "Nghệ An",                   slug: "nghe-an",     meta: "Bắc Trung Bộ",   count:   880, active: true },
    { id: "pv12", label: "Khánh Hòa",                 slug: "khanh-hoa",   meta: "Nam Trung Bộ",   count:   900, active: true },
  ],

  district: [
    { id: "d1",  label: "Quận Cầu Giấy",              slug: "cau-giay",    meta: "Hà Nội",    count: 2800, active: true },
    { id: "d2",  label: "Quận Đống Đa",               slug: "dong-da",     meta: "Hà Nội",    count: 2100, active: true },
    { id: "d3",  label: "Quận Hai Bà Trưng",          slug: "hai-ba-trung",meta: "Hà Nội",    count: 1800, active: true },
    { id: "d4",  label: "Quận Thanh Xuân",            slug: "thanh-xuan",  meta: "Hà Nội",    count: 1600, active: true },
    { id: "d5",  label: "Quận Long Biên",             slug: "long-bien",   meta: "Hà Nội",    count: 1200, active: true },
    { id: "d6",  label: "Quận 1",                     slug: "q1-hcm",      meta: "TP.HCM",    count: 4200, active: true },
    { id: "d7",  label: "Quận Bình Thạnh",            slug: "binh-thanh",  meta: "TP.HCM",    count: 3100, active: true },
    { id: "d8",  label: "Quận Tân Bình",              slug: "tan-binh",    meta: "TP.HCM",    count: 2900, active: true },
    { id: "d9",  label: "Quận Gò Vấp",               slug: "go-vap",      meta: "TP.HCM",    count: 2400, active: true },
    { id: "d10", label: "Quận Phú Nhuận",             slug: "phu-nhuan",   meta: "TP.HCM",    count: 1800, active: true },
    { id: "d11", label: "Quận Thủ Đức (TP.Thủ Đức)", slug: "thu-duc",     meta: "TP.HCM",    count: 3600, active: true },
    { id: "d12", label: "Quận Hải Châu",              slug: "hai-chau",    meta: "Đà Nẵng",   count:  980, active: true },
    { id: "d13", label: "Quận Ngũ Hành Sơn",         slug: "ngu-hanh-son",meta: "Đà Nẵng",   count:  640, active: true },
  ],

  "industrial-zone": [
    { id: "iz1",  label: "KCN VSIP 1",               slug: "vsip-1",      meta: "Bình Dương",  count: 1840, active: true },
    { id: "iz2",  label: "KCN VSIP 2",               slug: "vsip-2",      meta: "Bình Dương",  count: 1420, active: true },
    { id: "iz3",  label: "KCN Sóng Thần 1",          slug: "song-than-1", meta: "Bình Dương",  count:  980, active: true },
    { id: "iz4",  label: "KCN Long Bình",            slug: "long-binh",   meta: "Đồng Nai",    count: 1200, active: true },
    { id: "iz5",  label: "KCN Amata",                slug: "amata",       meta: "Đồng Nai",    count:  860, active: true },
    { id: "iz6",  label: "KCN Biên Hòa 2",          slug: "bien-hoa-2",  meta: "Đồng Nai",    count:  720, active: true },
    { id: "iz7",  label: "KCX Tân Thuận",            slug: "tan-thuan",   meta: "TP.HCM",      count: 1640, active: true },
    { id: "iz8",  label: "KCN Tân Bình",             slug: "kcn-tan-binh",meta: "TP.HCM",      count:  940, active: true },
    { id: "iz9",  label: "KCN Thăng Long",           slug: "thang-long",  meta: "Hà Nội",      count: 1480, active: true },
    { id: "iz10", label: "KCN Nội Bài",              slug: "noi-bai",     meta: "Hà Nội",      count:  680, active: true },
    { id: "iz11", label: "KCN Đình Vũ",              slug: "dinh-vu",     meta: "Hải Phòng",   count: 1120, active: true },
    { id: "iz12", label: "KCN DEEP C",               slug: "deep-c",      meta: "Hải Phòng",   count:  820, active: true },
  ],

  "company-type": [
    { id: "ct1", label: "Doanh nghiệp FDI",           slug: "fdi",          count: 3600, active: true, note: "Vốn đầu tư nước ngoài" },
    { id: "ct2", label: "Tập đoàn / Công ty lớn",     slug: "tap-doan",     count: 2100, active: true },
    { id: "ct3", label: "Startup / Khởi nghiệp",      slug: "startup",      count: 1840, active: true },
    { id: "ct4", label: "Doanh nghiệp nhà nước",      slug: "dnnn",         count: 1200, active: true },
    { id: "ct5", label: "Công ty công nghệ (Tech)",   slug: "tech-co",      count: 2800, active: true },
    { id: "ct6", label: "SME (Vừa và nhỏ)",          slug: "sme",          count: 4200, active: true },
    { id: "ct7", label: "Công ty đa quốc gia (MNC)",  slug: "mnc",          count: 1640, active: true },
    { id: "ct8", label: "Tổ chức phi lợi nhuận / NGO",slug: "ngo",          count:  320, active: true },
  ],

  "company-size": [
    { id: "cs1", label: "Dưới 10 nhân viên",          slug: "lt-10",    meta: "1–9",       count: 1200, active: true },
    { id: "cs2", label: "10 – 50 nhân viên",          slug: "10-50",    meta: "10–49",     count: 3400, active: true },
    { id: "cs3", label: "50 – 200 nhân viên",         slug: "50-200",   meta: "50–199",    count: 4800, active: true },
    { id: "cs4", label: "200 – 500 nhân viên",        slug: "200-500",  meta: "200–499",   count: 2900, active: true },
    { id: "cs5", label: "500 – 1000 nhân viên",       slug: "500-1k",   meta: "500–999",   count: 1600, active: true },
    { id: "cs6", label: "1000 – 5000 nhân viên",      slug: "1k-5k",    meta: "1k–4999",   count: 1100, active: true },
    { id: "cs7", label: "Trên 5000 nhân viên",        slug: "gt-5k",    meta: "> 5000",    count:  480, active: true },
  ],

  tag: [
    { id: "t1",  label: "Startup hot",                slug: "startup-hot",  count: 840,  active: true },
    { id: "t2",  label: "Top công ty IT",             slug: "top-it",       count: 1200, active: true },
    { id: "t3",  label: "Tuyển gấp",                  slug: "tuyen-gap",    count: 3400, active: true },
    { id: "t4",  label: "Không yêu cầu KN",           slug: "no-exp",       count: 2800, active: true },
    { id: "t5",  label: "Lương cao",                  slug: "luong-cao",    count: 4100, active: true },
    { id: "t6",  label: "Remote friendly",            slug: "remote",       count: 1840, active: true },
    { id: "t7",  label: "Môi trường quốc tế",         slug: "intl-env",     count: 1200, active: true },
    { id: "t8",  label: "Phúc lợi tốt",              slug: "good-benefit", count: 2900, active: true },
    { id: "t9",  label: "Đào tạo bài bản",            slug: "training",     count: 1600, active: true },
    { id: "t10", label: "Cơ hội thăng tiến nhanh",    slug: "grow-fast",    count: 1100, active: true },
    { id: "t11", label: "Work-life balance",          slug: "wlb",          count: 1480, active: true },
    { id: "t12", label: "Đãi ngộ cạnh tranh",         slug: "competitive",  count: 2100, active: false },
  ],
};

// ─── Component ───────────────────────────────────────────────────────────────

export default function RecruitmentCategories() {
  const [active, setActive] = useState("industry");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState<Record<string, CategoryItem[]>>(
    Object.fromEntries(CATEGORY_GROUPS.map(g => [g.id, ALL_ITEMS[g.id] ?? []]))
  );
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [showAdd, setShowAdd] = useState(false);
  const [newLabel, setNewLabel] = useState("");
  const [newMeta, setNewMeta] = useState("");
  const [editId, setEditId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState("");
  const [editMeta, setEditMeta] = useState("");
  const [showInactive, setShowInactive] = useState(true);
  const [collapsedSections, setCollapsedSections] = useState<Set<string>>(new Set());
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { data: persistedIndustries = [] } = useJobIndustries(true);

  useEffect(() => {
    setItems(prev => ({
      ...prev,
      industry: persistedIndustries.map(item => ({
        id: String(item.id),
        label: item.label,
        slug: item.slug,
        count: item.count,
        active: item.active,
        order: item.sortOrder,
      })),
    }));
  }, [persistedIndustries]);

  const refreshIndustries = () => queryClient.invalidateQueries({ queryKey: ["job-industries"] });

  const currentGroup = CATEGORY_GROUPS.find(g => g.id === active)!;
  const currentItems = items[active] ?? [];
  const filtered = currentItems.filter(it =>
    (showInactive ? true : it.active) &&
    (!search || it.label.toLowerCase().includes(search.toLowerCase()) ||
      (it.meta ?? "").toLowerCase().includes(search.toLowerCase()))
  );
  const allChecked = filtered.length > 0 && filtered.every(it => checked.has(it.id));

  const toggleCheck = (id: string) => {
    const n = new Set(checked);
    n.has(id) ? n.delete(id) : n.add(id);
    setChecked(n);
  };

  const handleAdd = async () => {
    if (!newLabel.trim()) return;
    const slug = newLabel.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/[^a-z0-9]+/g, "-");
    if (active === "industry") {
      const response = await fetch("/api/admin/job-industries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: newLabel.trim(), slug, sortOrder: currentItems.length + 1 }),
      });
      const body = response.status === 204 ? null : await response.json();
      if (!response.ok) {
        toast({ title: "Không thể thêm ngành nghề", description: body?.error, variant: "destructive" });
        return;
      }
      setNewLabel(""); setNewMeta(""); setShowAdd(false);
      refreshIndustries();
      toast({ title: `Đã thêm "${newLabel.trim()}"`, description: "Danh mục đã được đồng bộ trên toàn website." });
      return;
    }
    const newItem: CategoryItem = {
      id: `${active}-${Date.now()}`,
      label: newLabel.trim(),
      slug,
      meta: newMeta.trim() || undefined,
      count: 0,
      active: true,
    };
    setItems(prev => ({ ...prev, [active]: [newItem, ...prev[active]] }));
    setNewLabel(""); setNewMeta(""); setShowAdd(false);
    toast({ title: `Đã thêm "${newLabel.trim()}"`, description: `Vào danh mục: ${currentGroup.label}` });
  };

  const handleDelete = async (id: string) => {
    const item = currentItems.find(it => it.id === id);
    if ((item?.count ?? 0) > 0) {
      toast({ title: "Không thể xóa", description: `"${item?.label}" đang được dùng bởi ${item?.count?.toLocaleString("vi-VN")} tin đăng. Hãy chuyển sang Ẩn.`, });
      return;
    }
    if (active === "industry") {
      const response = await fetch(`/api/admin/job-industries/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const body = await response.json();
        toast({ title: "Không thể xóa", description: body.error, variant: "destructive" });
        return;
      }
      refreshIndustries();
      toast({ title: `Đã xóa "${item?.label}"` });
      return;
    }
    setItems(prev => ({ ...prev, [active]: prev[active].filter(it => it.id !== id) }));
    toast({ title: `Đã xóa "${item?.label}"` });
  };

  const handleBulkDelete = async () => {
    const used = Array.from(checked).filter(id => (currentItems.find(it => it.id === id)?.count ?? 0) > 0);
    if (used.length > 0) {
      toast({ title: `${used.length} mục đang được sử dụng`, description: "Không thể xóa mục đang có tin đăng. Hãy ẩn thay vì xóa." });
      return;
    }
    if (active === "industry") {
      const responses = await Promise.all(Array.from(checked).map(id =>
        fetch(`/api/admin/job-industries/${id}`, { method: "DELETE" })
      ));
      if (responses.some(response => !response.ok)) {
        toast({ title: "Một số ngành nghề không thể xóa", description: "Danh mục đang được sử dụng nên chỉ có thể chuyển sang Ẩn.", variant: "destructive" });
      }
      refreshIndustries();
      setChecked(new Set());
      return;
    }
    setItems(prev => ({ ...prev, [active]: prev[active].filter(it => !checked.has(it.id)) }));
    toast({ title: `Đã xóa ${checked.size} mục` });
    setChecked(new Set());
  };

  const handleBulkToggle = async (targetActive: boolean) => {
    if (active === "industry") {
      await Promise.all(Array.from(checked).map(id => fetch(`/api/admin/job-industries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: targetActive }),
      })));
      refreshIndustries();
      toast({ title: `Đã ${targetActive ? "bật" : "ẩn"} ${checked.size} mục trên toàn website` });
      setChecked(new Set());
      return;
    }
    setItems(prev => ({
      ...prev, [active]: prev[active].map(it => checked.has(it.id) ? { ...it, active: targetActive } : it)
    }));
    toast({ title: `Đã ${targetActive ? "bật" : "ẩn"} ${checked.size} mục` });
    setChecked(new Set());
  };

  const handleToggleActive = async (id: string) => {
    const item = currentItems.find(it => it.id === id)!;
    if (active === "industry") {
      const response = await fetch(`/api/admin/job-industries/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !item.active }),
      });
      if (!response.ok) {
        toast({ title: "Không thể cập nhật ngành nghề", variant: "destructive" });
        return;
      }
      refreshIndustries();
      toast({ title: `Đã ${item.active ? "ẩn" : "bật"} "${item.label}" trên toàn website` });
      return;
    }
    setItems(prev => ({ ...prev, [active]: prev[active].map(it => it.id === id ? { ...it, active: !it.active } : it) }));
    toast({ title: `Đã ${item.active ? "ẩn" : "bật"} "${item.label}"` });
  };

  const handleMerge = () => {
    if (checked.size < 2) return;
    const names = Array.from(checked).map(id => currentItems.find(it => it.id === id)?.label ?? "").filter(Boolean);
    toast({
      title: "Hợp nhất danh mục",
      description: `Sẽ gộp ${names.slice(0, 2).join(", ")}${names.length > 2 ? ` và ${names.length - 2} mục khác` : ""} thành 1 mục. Tính năng cần xác nhận từ DB.`,
    });
  };

  const saveEdit = async () => {
    if (!editLabel.trim()) return;
    if (active === "industry" && editId) {
      const response = await fetch(`/api/admin/job-industries/${editId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ label: editLabel.trim() }),
      });
      if (!response.ok) {
        const body = await response.json();
        toast({ title: "Không thể cập nhật", description: body.error, variant: "destructive" });
        return;
      }
      setEditId(null);
      refreshIndustries();
      toast({ title: "Đã cập nhật và đồng bộ toàn website" });
      return;
    }
    setItems(prev => ({
      ...prev, [active]: prev[active].map(it =>
        it.id === editId ? { ...it, label: editLabel.trim(), meta: editMeta.trim() || it.meta } : it
      )
    }));
    setEditId(null);
    toast({ title: "✅ Đã cập nhật" });
  };

  const handleDuplicate = async (id: string) => {
    const item = currentItems.find(it => it.id === id)!;
    if (active === "industry") {
      const response = await fetch("/api/admin/job-industries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          label: `${item.label} (bản sao)`,
          slug: `${item.slug}-ban-sao-${Date.now()}`,
          sortOrder: currentItems.length + 1,
        }),
      });
      if (!response.ok) {
        toast({ title: "Không thể nhân bản ngành nghề", variant: "destructive" });
        return;
      }
      refreshIndustries();
      toast({ title: `Đã nhân bản "${item.label}" và đồng bộ toàn website` });
      return;
    }
    const dup = { ...item, id: `${id}-copy-${Date.now()}`, label: `${item.label} (bản sao)`, count: 0 };
    setItems(prev => ({ ...prev, [active]: prev[active].flatMap(it => it.id === id ? [it, dup] : [it]) }));
    toast({ title: `Đã nhân bản "${item.label}"` });
  };

  const toggleSection = (s: string) => {
    setCollapsedSections(prev => {
      const n = new Set(prev);
      n.has(s) ? n.delete(s) : n.add(s);
      return n;
    });
  };

  // stats
  const activeCount = currentItems.filter(it => it.active).length;
  const totalUsage = currentItems.reduce((s, it) => s + (it.count ?? 0), 0);

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto">
        {/* Page header */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Danh mục Tuyển dụng</h1>
            <p className="text-slate-500 text-sm mt-0.5">
              {CATEGORY_GROUPS.length} loại danh mục · {Object.values(items).reduce((s, arr) => s + arr.length, 0).toLocaleString("vi-VN")} mục dữ liệu
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl"
              onClick={() => toast({ title: "Export toàn bộ danh mục", description: "Đang xuất tất cả danh mục ra file Excel..." })}>
              <Download className="w-4 h-4" />Export tất cả
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl"
              onClick={() => toast({ title: "Import hàng loạt", description: "Mở form import nhiều danh mục cùng lúc..." })}>
              <Upload className="w-4 h-4" />Import
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:flex-row">
          {/* ── Left sidebar ─────────────────────────────────────────────── */}
          <div className="w-full shrink-0 lg:w-64">
            <div className="max-h-64 overflow-y-auto rounded-2xl border border-slate-100 bg-white shadow-sm lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)]">
              {SECTIONS.map(section => {
                const groupsInSection = CATEGORY_GROUPS.filter(g => g.section === section);
                const collapsed = collapsedSections.has(section);
                return (
                  <div key={section}>
                    <button onClick={() => toggleSection(section)}
                      className="w-full flex items-center gap-2 px-3 py-2 bg-slate-50 border-b border-slate-100 hover:bg-slate-100 transition-colors">
                      {collapsed ? <ChevronRight className="w-3.5 h-3.5 text-slate-400" /> : <ChevronDown className="w-3.5 h-3.5 text-slate-400" />}
                      <span className="text-xs font-bold text-slate-500 uppercase tracking-wider flex-1 text-left">{section}</span>
                      <span className="text-xs text-slate-400">{groupsInSection.length}</span>
                    </button>
                    {!collapsed && groupsInSection.map(g => {
                      const count = (items[g.id] ?? []).length;
                      const activeC = (items[g.id] ?? []).filter(x => x.active).length;
                      const isActive = active === g.id;
                      return (
                        <button key={g.id}
                          onClick={() => { setActive(g.id); setSearch(""); setChecked(new Set()); setShowAdd(false); }}
                          className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm transition-all text-left border-b border-slate-50 last:border-0 ${isActive ? "bg-slate-800 text-white" : "hover:bg-slate-50 text-slate-700"}`}>
                          <span className="text-base shrink-0">{g.icon}</span>
                          <span className="flex-1 font-medium text-sm truncate">{g.label}</span>
                          <div className="flex flex-col items-end shrink-0">
                            <span className={`text-xs font-bold px-1.5 py-0.5 rounded-full ${isActive ? "bg-white/20 text-white" : `${g.bg} ${g.color}`}`}>{count}</span>
                            {count !== activeC && <span className="text-xs opacity-50 mt-0.5">{activeC} bật</span>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Right panel ──────────────────────────────────────────────── */}
          <div className="flex-1 min-w-0">
            {/* Toolbar */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-4">
              <div className="flex flex-wrap items-start justify-between gap-3 mb-3">
                <div>
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className="text-xl">{currentGroup.icon}</span>
                    <h2 className="font-extrabold text-slate-800 text-lg">{currentGroup.label}</h2>
                    <Badge className={`${currentGroup.bg} ${currentGroup.color} border-0 font-bold`}>
                      {activeCount} / {currentItems.length} mục
                    </Badge>
                    <span className="text-xs text-slate-400 bg-slate-100 rounded-full px-2 py-0.5">
                      {totalUsage.toLocaleString("vi-VN")} lượt dùng
                    </span>
                  </div>
                  <p className="text-slate-500 text-xs mt-1 ml-0.5">{currentGroup.description}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-xl"
                    onClick={() => toast({ title: `Export ${currentGroup.label}`, description: `Đang xuất ${currentItems.length} mục ra Excel...` })}>
                    <Download className="w-3.5 h-3.5" />Export
                  </Button>
                  <Button variant="outline" size="sm" className="gap-1.5 rounded-xl"
                    onClick={() => toast({ title: `Import ${currentGroup.label}`, description: "Chọn file Excel để import hàng loạt..." })}>
                    <Upload className="w-3.5 h-3.5" />Import
                  </Button>
                  <Button size="sm" className="bg-slate-800 hover:bg-slate-700 gap-1.5 rounded-xl"
                    onClick={() => { setShowAdd(true); setNewLabel(""); setNewMeta(""); }}>
                    <Plus className="w-3.5 h-3.5" />Thêm mục
                  </Button>
                </div>
              </div>

              {/* Search + filter row */}
              <div className="flex items-center gap-2 flex-wrap">
                <div className="relative flex-1 min-w-48">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                  <Input value={search} onChange={e => setSearch(e.target.value)}
                    className="pl-9 rounded-xl text-sm" placeholder={`Tìm trong ${currentGroup.label}...`} />
                  {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-3.5 h-3.5 text-slate-400" /></button>}
                </div>
                <button onClick={() => setShowInactive(p => !p)}
                  className={`flex items-center gap-1.5 text-xs px-3 py-2 rounded-xl border font-medium transition-all ${showInactive ? "bg-slate-100 text-slate-600 border-slate-200" : "bg-amber-50 text-amber-700 border-amber-200"}`}>
                  {showInactive ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  {showInactive ? "Ẩn mục bị tắt" : "Đang ẩn mục tắt"}
                </button>

                {/* Bulk action bar */}
                {checked.size > 0 && (
                  <div className="flex items-center gap-1.5 bg-slate-800 text-white rounded-xl px-3 py-1.5">
                    <span className="text-sm font-semibold">✓ {checked.size} mục</span>
                    <div className="w-px h-4 bg-white/20 mx-1" />
                    <button onClick={() => handleBulkToggle(true)} title="Bật tất cả"
                      className="flex items-center gap-1 text-xs hover:bg-emerald-500/40 px-2 py-1 rounded-lg font-medium transition-colors">
                      <ToggleRight className="w-3.5 h-3.5" />Bật
                    </button>
                    <button onClick={() => handleBulkToggle(false)} title="Ẩn tất cả"
                      className="flex items-center gap-1 text-xs hover:bg-amber-500/40 px-2 py-1 rounded-lg font-medium transition-colors">
                      <ToggleLeft className="w-3.5 h-3.5" />Ẩn
                    </button>
                    {checked.size >= 2 && (
                      <button onClick={handleMerge} title="Hợp nhất"
                        className="flex items-center gap-1 text-xs hover:bg-blue-500/40 px-2 py-1 rounded-lg font-medium transition-colors">
                        <Merge className="w-3.5 h-3.5" />Gộp
                      </button>
                    )}
                    <button onClick={handleBulkDelete} title="Xóa"
                      className="flex items-center gap-1 text-xs hover:bg-red-500/50 px-2 py-1 rounded-lg font-medium transition-colors">
                      <Trash2 className="w-3.5 h-3.5" />Xóa
                    </button>
                    <button onClick={() => setChecked(new Set())} className="ml-1 opacity-60 hover:opacity-100">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Add form */}
            {showAdd && (
              <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 mb-4">
                <p className="text-sm font-semibold text-blue-800 mb-2.5">➕ Thêm mục vào "{currentGroup.label}"</p>
                <div className="flex flex-col gap-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <Input value={newLabel} onChange={e => setNewLabel(e.target.value)}
                      placeholder={`Tên ${currentGroup.label} mới...`}
                      className="min-w-[180px] flex-1 rounded-xl bg-white" onKeyDown={e => e.key === "Enter" && handleAdd()} autoFocus />
                    {currentGroup.hasMeta && (
                      <Input value={newMeta} onChange={e => setNewMeta(e.target.value)}
                        placeholder={currentGroup.metaPlaceholder}
                        className="rounded-xl w-56 bg-white" onKeyDown={e => e.key === "Enter" && handleAdd()} />
                    )}
                    <Button size="sm" className="bg-blue-600 hover:bg-blue-500 rounded-xl gap-1.5 shrink-0" onClick={handleAdd}>
                      <Check className="w-4 h-4" />Thêm
                    </Button>
                    <Button size="sm" variant="outline" className="rounded-xl shrink-0"
                      onClick={() => { setShowAdd(false); setNewLabel(""); setNewMeta(""); }}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                  {currentGroup.hasMeta && (
                    <p className="text-xs text-blue-600">
                      <AlertCircle className="w-3.5 h-3.5 inline mr-1" />
                      Trường "{currentGroup.metaLabel}": {currentGroup.metaPlaceholder}
                    </p>
                  )}
                </div>
              </div>
            )}

            {/* Table */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-100 text-xs text-slate-500">
                    <th className="px-4 py-3 w-8">
                      <input type="checkbox" className="w-4 h-4 accent-slate-800 cursor-pointer"
                        checked={allChecked}
                        onChange={() => allChecked ? setChecked(new Set()) : setChecked(new Set(filtered.map(it => it.id)))} />
                    </th>
                    <th className="px-2 py-3 w-6"></th>
                    <th className="text-left px-4 py-3 font-semibold">Tên</th>
                    {currentGroup.hasMeta && (
                      <th className="text-left px-4 py-3 font-semibold hidden md:table-cell">{currentGroup.metaLabel}</th>
                    )}
                    <th className="text-left px-4 py-3 font-semibold hidden lg:table-cell">Slug</th>
                    <th className="text-right px-4 py-3 font-semibold hidden lg:table-cell">Dùng bởi</th>
                    <th className="text-center px-4 py-3 font-semibold">Trạng thái</th>
                    <th className="px-4 py-3 w-28"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filtered.map((item) => (
                    <tr key={item.id}
                      className={`transition-colors ${checked.has(item.id) ? "bg-blue-50/60" : item.active ? "hover:bg-slate-50/60" : "opacity-50 hover:opacity-80 bg-slate-50/30"}`}>
                      <td className="px-4 py-3">
                        <input type="checkbox" className="w-4 h-4 accent-slate-800 cursor-pointer"
                          checked={checked.has(item.id)} onChange={() => toggleCheck(item.id)} />
                      </td>
                      <td className="px-2 py-3">
                        <GripVertical className="w-4 h-4 text-slate-200 cursor-grab hover:text-slate-400 transition-colors" />
                      </td>

                      {/* Name / edit inline */}
                      <td className="px-4 py-3">
                        {editId === item.id ? (
                          <div className="flex items-center gap-2">
                            <Input value={editLabel} onChange={e => setEditLabel(e.target.value)}
                              className="rounded-lg h-7 text-sm py-0 w-48" onKeyDown={e => e.key === "Enter" && saveEdit()} autoFocus />
                            {currentGroup.hasMeta && (
                              <Input value={editMeta} onChange={e => setEditMeta(e.target.value)}
                                className="rounded-lg h-7 text-sm py-0 w-36" placeholder={currentGroup.metaPlaceholder} />
                            )}
                            <button onClick={saveEdit} className="p-1 hover:bg-emerald-100 rounded-lg transition-colors">
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            </button>
                            <button onClick={() => setEditId(null)} className="p-1 hover:bg-slate-100 rounded-lg transition-colors">
                              <X className="w-3.5 h-3.5 text-slate-400" />
                            </button>
                          </div>
                        ) : (
                          <div>
                            <span className="font-semibold text-slate-800">{item.label}</span>
                            {item.note && <p className="text-xs text-slate-400 mt-0.5">{item.note}</p>}
                          </div>
                        )}
                      </td>

                      {/* Meta field */}
                      {currentGroup.hasMeta && (
                        <td className="px-4 py-3 hidden md:table-cell">
                          {item.meta
                            ? <span className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full font-medium">{item.meta}</span>
                            : <span className="text-slate-300 text-xs">—</span>
                          }
                        </td>
                      )}

                      {/* Slug */}
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <span className="font-mono text-xs text-slate-400">{item.slug}</span>
                      </td>

                      {/* Usage count */}
                      <td className="px-4 py-3 text-right hidden lg:table-cell">
                        <span className={`text-sm font-bold ${item.count > 1000 ? "text-blue-600" : item.count > 0 ? "text-slate-600" : "text-slate-300"}`}>
                          {item.count.toLocaleString("vi-VN")}
                        </span>
                      </td>

                      {/* Status toggle */}
                      <td className="px-4 py-3 text-center">
                        <button onClick={() => handleToggleActive(item.id)}
                          className={`px-2.5 py-1 rounded-full text-xs font-bold transition-all ${item.active ? "bg-emerald-100 text-emerald-700 hover:bg-red-100 hover:text-red-600" : "bg-slate-100 text-slate-400 hover:bg-emerald-100 hover:text-emerald-600"}`}
                          title={item.active ? "Nhấn để ẩn" : "Nhấn để bật"}>
                          {item.active ? "● Đang dùng" : "○ Ẩn"}
                        </button>
                      </td>

                      {/* Actions */}
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-0.5">
                          <button onClick={() => { setEditId(item.id); setEditLabel(item.label); setEditMeta(item.meta ?? ""); }}
                            title="Sửa" className="p-1.5 hover:bg-blue-100 rounded-lg transition-colors group">
                            <Edit2 className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600" />
                          </button>
                          <button onClick={() => handleDuplicate(item.id)}
                            title="Nhân bản" className="p-1.5 hover:bg-amber-100 rounded-lg transition-colors group">
                            <Copy className="w-3.5 h-3.5 text-slate-400 group-hover:text-amber-600" />
                          </button>
                          <button onClick={() => handleDelete(item.id)}
                            title={item.count > 0 ? "Không thể xóa (đang dùng)" : "Xóa"}
                            className={`p-1.5 rounded-lg transition-colors group ${item.count > 0 ? "opacity-30 cursor-not-allowed" : "hover:bg-red-100"}`}
                            disabled={item.count > 0}>
                            <Trash2 className="w-3.5 h-3.5 text-slate-400 group-hover:text-red-500" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {filtered.length === 0 && (
                <div className="text-center py-12 text-slate-400">
                  <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-sm font-medium">Không tìm thấy mục nào</p>
                  <p className="text-xs mt-1 mb-3">{search ? `Thử từ khóa khác hoặc xóa bộ lọc` : `Danh mục "${currentGroup.label}" chưa có dữ liệu`}</p>
                  {!search && (
                    <Button size="sm" variant="outline" className="rounded-xl gap-1.5" onClick={() => setShowAdd(true)}>
                      <Plus className="w-4 h-4" />Thêm mục đầu tiên
                    </Button>
                  )}
                </div>
              )}

              <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400 bg-slate-50/60">
                <span>
                  Hiển thị <strong className="text-slate-600">{filtered.length}</strong> / {currentItems.length} mục
                  {!showInactive && ` · đang ẩn ${currentItems.length - activeCount} mục tắt`}
                </span>
                <span className="flex items-center gap-1 opacity-60">
                  <GripVertical className="w-3 h-3" />Kéo thả để sắp xếp thứ tự hiển thị
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </SuperAdminLayout>
  );
}
