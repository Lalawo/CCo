import { useJobIndustries } from "@/hooks/use-job-industries";
import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import {
  getListCompaniesQueryKey,
  useCreateCompany,
  useListCompanies,
  useReviewCompanyRegistration,
  useUpdateCompany,
} from "@workspace/api-client-react";
import type { Company } from "@workspace/api-client-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import {
  hasEmployerReviewOutcome,
  trackEmployerRegistrationReviewed,
} from "@/lib/analytics";
import ImageInput, { isImageAddress } from "@/components/ImageInput";
import BrandAvatar from "@/components/public/BrandAvatar";
import { CompanyCover } from "@/pages/Companies";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Building2, Search, Plus, Edit, ChevronLeft, ChevronRight, Users, Briefcase, TrendingUp,
  Download, Star, Globe, Phone, MapPin, Mail, MessageCircle, Linkedin,
  Camera, Calendar, CheckCircle, Clock, Target, User, Factory,
  UserCheck, Award, Activity, ArrowRight, Shield, Upload, FileSpreadsheet,
  Filter, ChevronDown, Trash2, Tag, RefreshCw, Link2, MoreHorizontal,
  AlertCircle, X, Check, FileText, FileJson, History, Eye,
} from "lucide-react";

const CONTACT_TYPE_CFG: Record<string, { label: string; color: string }> = {
  CEO:               { label: "CEO / Giám đốc",      color: "bg-red-100 text-red-700" },
  HR_MANAGER:        { label: "HR Manager",           color: "bg-blue-100 text-blue-700" },
  RECRUITER:         { label: "Recruiter",            color: "bg-teal-100 text-teal-700" },
  EMPLOYER_BRANDING: { label: "Employer Branding",    color: "bg-violet-100 text-violet-700" },
  TRAINING_MANAGER:  { label: "Training Manager",     color: "bg-amber-100 text-amber-700" },
  PLANT_MANAGER:     { label: "Plant Manager",        color: "bg-slate-100 text-slate-700" },
};

type CompanyEditForm = {
  name: string;
  taxCode: string;
  industry: string;
  subIndustry: string;
  province: string;
  address: string;
  website: string;
  description: string;
  size: string;
  establishedYear: string;
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  logo: string;
  coverImage: string;
};

const INITIAL_COMPANIES = [
  {
    id: "c-001",
    name: "FPT Software",
    short: "FPT",
    taxCode: "0101248141",
    industry: "Công nghệ thông tin",
    subIndustry: "Phần mềm & Dịch vụ IT",
    size: "10,000+",
    sizeRange: "1000+",
    website: "fpt.com.vn",
    description: "FPT Software là công ty phần mềm hàng đầu Việt Nam, cung cấp dịch vụ IT cho khách hàng toàn cầu tại 30+ quốc gia. Thành viên của Tập đoàn FPT.",
    yearEstablished: 1999,
    headquarter: "Tòa nhà FPT, số 17 Duy Tân, Cầu Giấy, Hà Nội",
    province: "Hà Nội",
    status: "active",
    plan: "Enterprise",
    since: "02/2025",
    rating: 4.8,
    recruitmentInfo: {
      annualHiring: 1200,
      internshipHiring: 300,
      majorsRequired: ["CNTT","Điện tử","Kinh tế số","Data Science"],
    },
    contacts: [
      { type: "HR_MANAGER", name: "Nguyễn Văn Đức", position: "Head of Talent Acquisition", department: "HR", phone: "024.3768.9901", email: "duc.nv@fpt.com", zalo: "0912345678", linkedin: "linkedin.com/in/ducnv", isPrimary: true },
      { type: "RECRUITER", name: "Trần Thị Minh", position: "Senior Recruiter", department: "HR", phone: "024.3768.9902", email: "minh.tt@fpt.com", zalo: "0923456789", linkedin: "", isPrimary: false },
      { type: "EMPLOYER_BRANDING", name: "Lê Hoàng Nam", position: "Employer Branding Lead", department: "Marketing", phone: "024.3768.9903", email: "nam.lh@fpt.com", zalo: "0934567890", linkedin: "", isPrimary: false },
    ],
    tourContact: { name: "Lê Hoàng Nam", position: "Employer Branding Lead", phone: "0934567890", email: "nam.lh@fpt.com" },
    locations: [
      { name: "FPT Hà Nội (HQ)", province: "Hà Nội", address: "17 Duy Tân, Cầu Giấy" },
      { name: "FPT TP.HCM", province: "TP.HCM", address: "Lô E2a-7, D1, SHTP" },
      { name: "FPT Đà Nẵng", province: "Đà Nẵng", address: "P. An Hải Bắc, Sơn Trà" },
    ],
    partnerships: [
      { school: "ĐH Bách Khoa HN", type: "MOU + Internship", since: "2020", status: "active" },
      { school: "ĐH FPT", type: "Strategic", since: "2010", status: "active" },
      { school: "ĐHQG HN", type: "Internship", since: "2022", status: "active" },
    ],
    crmHistory: [
      { date: "05/2026", type: "COMPANY_TOUR", label: "Tổ chức FPT AI Innovation Day tại ĐHBK HN (80 SV)" },
      { date: "03/2026", type: "CAREER_FAIR", label: "Tham gia Ngày hội nghề nghiệp ĐHQG HN" },
      { date: "01/2026", type: "MOU", label: "Gia hạn hợp đồng hợp tác với ĐHBK HN" },
      { date: "11/2025", type: "MEETING", label: "Meeting với Career Center ĐHBK HN – Q1 2026 plan" },
    ],
    recruiters: 12, jobs: 48, cvReceived: 3240,
    contact: "Nguyễn Văn Đức", email: "admin@fpt.com",
  },
  {
    id: "c-002",
    name: "VNG Corporation",
    short: "VNG",
    taxCode: "0302655599",
    industry: "Game & Internet",
    subIndustry: "Game Online / Fintech",
    size: "5,000+",
    sizeRange: "1000+",
    website: "vng.vn",
    description: "VNG là công ty công nghệ hàng đầu Việt Nam với các sản phẩm như Zalo, ZaloPay, và nhiều game online nổi tiếng.",
    yearEstablished: 2004,
    headquarter: "Tòa nhà VNG, Lô Z.06, KCX Tân Thuận, Q.7, TP.HCM",
    province: "TP.HCM",
    status: "active",
    plan: "Enterprise",
    since: "01/2025",
    rating: 4.7,
    recruitmentInfo: {
      annualHiring: 800,
      internshipHiring: 200,
      majorsRequired: ["CNTT","Khoa học máy tính","Điện tử","Kinh doanh số"],
    },
    contacts: [
      { type: "HR_MANAGER", name: "Trần Thị Bích", position: "HR Director", department: "HR", phone: "028.7300.8899", email: "bich.tt@vng.vn", zalo: "0901234567", linkedin: "linkedin.com/in/bichtt", isPrimary: true },
      { type: "RECRUITER", name: "Nguyễn Hoài Nam", position: "Tech Recruiter", department: "HR", phone: "028.7300.8800", email: "nam.nh@vng.vn", zalo: "0912345678", linkedin: "", isPrimary: false },
    ],
    tourContact: { name: "Trần Thị Bích", position: "HR Director", phone: "0901234567", email: "bich.tt@vng.vn" },
    locations: [
      { name: "VNG HQ", province: "TP.HCM", address: "KCX Tân Thuận, Q.7" },
      { name: "VNG Hà Nội", province: "Hà Nội", address: "Lô TH-04, Times City, Hai Bà Trưng" },
    ],
    partnerships: [
      { school: "ĐHQG TP.HCM", type: "MOU + Internship", since: "2018", status: "active" },
      { school: "ĐH CNTT TP.HCM", type: "Internship", since: "2019", status: "active" },
    ],
    crmHistory: [
      { date: "04/2026", type: "COMPANY_TOUR", label: "VNG Startup Pitching Day – 80 SV tham gia" },
      { date: "02/2026", type: "EMAIL", label: "Gửi proposal hợp tác thực tập 2026–2027" },
    ],
    recruiters: 8, jobs: 32, cvReceived: 2100,
    contact: "Trần Thị Bích", email: "hr@vng.vn",
  },
  {
    id: "c-003", name: "Vingroup", short: "VIC", taxCode: "0102671939", industry: "Đa ngành", subIndustry: "BĐS / Ô tô / Công nghệ", size: "50,000+", sizeRange: "1000+", website: "vingroup.vn", description: "Vingroup là tập đoàn kinh tế tư nhân lớn nhất Việt Nam hoạt động trên nhiều lĩnh vực.", yearEstablished: 1993, headquarter: "7 Bảng Lảng, Tây Hồ, Hà Nội", province: "Hà Nội", status: "active", plan: "Enterprise", since: "03/2025", rating: 4.6,
    recruitmentInfo: { annualHiring: 3000, internshipHiring: 500, majorsRequired: ["Tất cả ngành"] },
    contacts: [{ type: "HR_MANAGER", name: "Phạm Quang Dũng", position: "CHRO", department: "HR", phone: "024.3974.9999", email: "hr@vingroup.vn", zalo: "0923456789", linkedin: "", isPrimary: true }],
    tourContact: { name: "Phạm Quang Dũng", position: "CHRO", phone: "0923456789", email: "hr@vingroup.vn" },
    locations: [{ name: "Vingroup HQ", province: "Hà Nội", address: "7 Bảng Lảng, Tây Hồ" }],
    partnerships: [{ school: "ĐH Bách Khoa HN", type: "Strategic", since: "2015", status: "active" }],
    crmHistory: [{ date: "03/2026", type: "CAREER_FAIR", label: "VinFuture Career Fair – 500 SV tham gia" }],
    recruiters: 25, jobs: 86, cvReceived: 8900, contact: "Phạm Quang Dũng", email: "hr@vingroup.vn",
  },
  {
    id: "c-004", name: "Shopee Vietnam", short: "SPE", taxCode: "0314615857", industry: "Thương mại điện tử", subIndustry: "E-commerce / Logistics", size: "8,000+", sizeRange: "1000+", website: "shopee.vn", description: "Shopee là nền tảng thương mại điện tử hàng đầu Đông Nam Á.", yearEstablished: 2015, headquarter: "5B Phổ Quang, Tân Bình, TP.HCM", province: "TP.HCM", status: "active", plan: "Professional", since: "04/2025", rating: 4.5,
    recruitmentInfo: { annualHiring: 600, internshipHiring: 150, majorsRequired: ["CNTT","Marketing","Logistics","Tài chính"] },
    contacts: [{ type: "HR_MANAGER", name: "Lê Hải Anh", position: "Talent Acquisition Manager", department: "HR", phone: "028.3748.6868", email: "hr@shopee.vn", zalo: "0934567890", linkedin: "", isPrimary: true }],
    tourContact: { name: "Lê Hải Anh", position: "Talent Acquisition Manager", phone: "0934567890", email: "hr@shopee.vn" },
    locations: [{ name: "Shopee HQ", province: "TP.HCM", address: "5B Phổ Quang, Tân Bình" }],
    partnerships: [],
    crmHistory: [],
    recruiters: 6, jobs: 28, cvReceived: 1850, contact: "Lê Hải Anh", email: "hr@shopee.vn",
  },
  {
    id: "c-005", name: "Techcombank", short: "TCB", taxCode: "0100230800", industry: "Ngân hàng - Tài chính", subIndustry: "Ngân hàng thương mại", size: "12,000+", sizeRange: "1000+", website: "techcombank.com.vn", description: "Techcombank là một trong những ngân hàng tư nhân hàng đầu Việt Nam.", yearEstablished: 1993, headquarter: "191 Bà Triệu, Hai Bà Trưng, Hà Nội", province: "Hà Nội", status: "active", plan: "Professional", since: "05/2025", rating: 4.6,
    recruitmentInfo: { annualHiring: 500, internshipHiring: 120, majorsRequired: ["Tài chính","Kế toán","CNTT","Kinh tế"] },
    contacts: [{ type: "HR_MANAGER", name: "Nguyễn Lê Quốc Ánh", position: "Head of Talent", department: "HR", phone: "024.3944.6699", email: "hr@techcombank.com.vn", zalo: "0945678901", linkedin: "", isPrimary: true }],
    tourContact: { name: "Nguyễn Lê Quốc Ánh", position: "Head of Talent", phone: "0945678901", email: "hr@techcombank.com.vn" },
    locations: [{ name: "TCB HQ", province: "Hà Nội", address: "191 Bà Triệu, Hai Bà Trưng" }],
    partnerships: [],
    crmHistory: [],
    recruiters: 9, jobs: 22, cvReceived: 1420, contact: "Nguyễn Lê Quốc Ánh", email: "hr@techcombank.com.vn",
  },
  {
    id: "c-006", name: "VinAI Research", short: "VAI", taxCode: "0109265562", industry: "Trí tuệ nhân tạo", subIndustry: "AI Research / Autonomous", size: "1,000+", sizeRange: "200-1000", website: "vinai.io", description: "VinAI là tổ chức nghiên cứu AI hàng đầu Việt Nam, tập trung vào Computer Vision, NLP và xe tự lái.", yearEstablished: 2019, headquarter: "72 Lê Thánh Tôn, Hoàn Kiếm, Hà Nội", province: "Hà Nội", status: "active", plan: "Professional", since: "06/2025", rating: 4.9,
    recruitmentInfo: { annualHiring: 100, internshipHiring: 50, majorsRequired: ["CNTT","Khoa học máy tính","Toán","Điện tử"] },
    contacts: [{ type: "HR_MANAGER", name: "Phùng Việt Thắng", position: "Talent & People Lead", department: "HR", phone: "024.3203.7979", email: "hr@vinai.io", zalo: "0956789012", linkedin: "linkedin.com/in/thangpv", isPrimary: true }],
    tourContact: { name: "Phùng Việt Thắng", position: "Talent & People Lead", phone: "0956789012", email: "hr@vinai.io" },
    locations: [{ name: "VinAI HQ", province: "Hà Nội", address: "72 Lê Thánh Tôn, Hoàn Kiếm" }],
    partnerships: [{ school: "ĐH Bách Khoa HN", type: "Research", since: "2020", status: "active" }],
    crmHistory: [{ date: "07/2026", type: "COMPANY_TOUR", label: "VinAI Research Open Day – 50 SV được tuyển chọn" }],
    recruiters: 4, jobs: 18, cvReceived: 980, contact: "Phùng Việt Thắng", email: "hr@vinai.io",
  },
];

type DisplayContact = { type: string; name: string; position: string; department: string; phone: string; email: string; zalo: string; linkedin: string; isPrimary: boolean };
type DisplayLocation = { name: string; province: string; address: string };
type DisplayPartnership = { school: string; type: string; since: string; status: string };
type DisplayCrmEntry = { date: string; type: string; label: string };

interface DisplayCompany {
  id: string;
  name: string;
  short: string;
  logo: string | null;
  coverImage: string | null;
  taxCode: string;
  industry: string;
  subIndustry: string;
  size: string;
  sizeRange: string;
  website: string;
  description: string;
  yearEstablished: number;
  headquarter: string;
  province: string;
  status: string;
  reviewDecision?: "approved" | "changes_requested" | "rejected" | null;
  reviewNote?: string | null;
  plan: "Enterprise" | "Professional" | "Basic";
  since: string;
  rating: number;
  recruitmentInfo: { annualHiring: number; internshipHiring: number; majorsRequired: string[] };
  contacts: DisplayContact[];
  tourContact: { name: string; position: string; phone: string; email: string };
  locations: DisplayLocation[];
  partnerships: DisplayPartnership[];
  crmHistory: DisplayCrmEntry[];
  recruiters: number;
  jobs: number;
  cvReceived: number;
  contact: string;
  email: string;
}

function mapDbCompany(c: Company): DisplayCompany {
  const initials = c.name.split(/\s+/).filter(Boolean).map(w => w[0]).join("").slice(0, 4).toUpperCase();
  return {
    id: String(c.id),
    name: c.name,
    short: initials,
    logo: c.logo || null,
    coverImage: c.coverImage || null,
    taxCode: c.taxCode ?? "—",
    industry: c.industry,
    subIndustry: c.subIndustry ?? "",
    size: c.size,
    sizeRange: "",
    website: c.website ?? "",
    description: c.description,
    yearEstablished: Number(c.establishedYear) || new Date(c.createdAt).getFullYear(),
    headquarter: c.address ?? c.province,
    province: c.province,
    status: c.status,
    plan: "Professional",
    since: new Date(c.createdAt).toLocaleDateString("vi-VN", { month: "2-digit", year: "numeric" }),
    rating: 0,
    recruitmentInfo: { annualHiring: 0, internshipHiring: 0, majorsRequired: [] },
    contacts: c.contactName ? [{ type: "HR_MANAGER", name: c.contactName, position: "", department: "", phone: c.contactPhone ?? "", email: c.contactEmail ?? "", zalo: "", linkedin: "", isPrimary: true }] : [],
    tourContact: { name: "", position: "", phone: "", email: "" },
    locations: c.province ? [{ name: `${c.name} (HQ)`, province: c.province, address: c.address ?? c.province }] : [],
    partnerships: [],
    crmHistory: [],
    recruiters: 0,
    jobs: c.openJobCount ?? 0,
    cvReceived: 0,
    contact: c.contactName ?? "—",
    email: c.contactEmail ?? "—",
  };
}

const PLAN_BADGE: Record<string, string> = {
  Enterprise:   "bg-red-100 text-red-700 border-red-200",
  Professional: "bg-blue-100 text-blue-700 border-blue-200",
  Basic:        "bg-slate-100 text-slate-600 border-slate-200",
};

const CRM_TYPE_CFG: Record<string, { icon: string; color: string }> = {
  COMPANY_TOUR: { icon: "🏭", color: "text-teal-700" },
  CAREER_FAIR:  { icon: "🎪", color: "text-violet-700" },
  MOU:          { icon: "📝", color: "text-blue-700" },
  MEETING:      { icon: "🤝", color: "text-amber-700" },
  EMAIL:        { icon: "📧", color: "text-slate-600" },
};

const PARTNERSHIP_BADGE: Record<string, string> = {
  Strategic:  "bg-red-100 text-red-700",
  MOU:        "bg-blue-100 text-blue-700",
  Internship: "bg-teal-100 text-teal-700",
  "MOU + Internship": "bg-violet-100 text-violet-700",
  Research:   "bg-purple-100 text-purple-700",
};

const IMPORT_HISTORY = [
  { id: 1, date: "05/06/2026 09:14", user: "Admin Hệ thống", file: "companies_batch_3.xlsx", total: 10000, success: 9820, failed: 180, status: "done" },
  { id: 2, date: "01/06/2026 14:30", user: "Admin Hệ thống", file: "companies_hanoi.xlsx",   total: 5000,  success: 4975, failed: 25,  status: "done" },
  { id: 3, date: "28/05/2026 10:05", user: "Sales Admin",    file: "binh_duong_mfg.csv",    total: 1200,  success: 1180, failed: 20,  status: "done" },
];

const EXPORT_FIELDS = [
  { key: "company_name",   label: "Tên công ty",     default: true },
  { key: "tax_code",       label: "Mã số thuế",      default: true },
  { key: "industry",       label: "Ngành nghề",      default: true },
  { key: "sub_industry",   label: "Lĩnh vực chi tiết", default: false },
  { key: "province",       label: "Tỉnh/Thành phố",  default: true },
  { key: "address",        label: "Địa chỉ đầy đủ",  default: false },
  { key: "website",        label: "Website",         default: true },
  { key: "size",           label: "Quy mô",          default: true },
  { key: "year_est",       label: "Năm thành lập",   default: false },
  { key: "contact_name",   label: "Người liên hệ",   default: true },
  { key: "contact_type",   label: "Loại liên hệ",    default: true },
  { key: "phone",          label: "Điện thoại",      default: true },
  { key: "email",          label: "Email",           default: true },
  { key: "zalo",           label: "Zalo",            default: false },
  { key: "linkedin",       label: "LinkedIn",        default: false },
  { key: "status",         label: "Trạng thái",      default: true },
  { key: "plan",           label: "Gói dịch vụ",     default: true },
  { key: "since",          label: "Ngày tham gia",   default: false },
  { key: "jobs_count",     label: "Số tin tuyển dụng", default: false },
  { key: "cv_count",       label: "Số CV nhận",      default: false },
  { key: "partnership_count", label: "Số trường hợp tác", default: false },
  { key: "annual_hiring",  label: "Tuyển dụng/năm",  default: false },
  { key: "intern_hiring",  label: "Thực tập/năm",    default: false },
  { key: "rating",         label: "Đánh giá ứng viên", default: false },
  { key: "description",    label: "Mô tả công ty",   default: false },
];

const PROVINCES  = ["Tất cả","Hà Nội","TP.HCM","Đà Nẵng","Bình Dương","Đồng Nai","Cần Thơ"];
const SIZE_OPTS   = ["Tất cả","<50","50-200","200-1000","1000+"];
const STATUS_OPTS = ["Tất cả","active","pending","inactive"];

const COLUMN_MAPPING_SAMPLE = [
  { excel: "Tên DN",    system: "company_name" },
  { excel: "MST",       system: "tax_code" },
  { excel: "Ngành",     system: "industry" },
  { excel: "Địa chỉ",  system: "address" },
  { excel: "Liên hệ",  system: "contact_name" },
  { excel: "Phone",     system: "phone" },
  { excel: "Email",     system: "email" },
];

const VALIDATION_ERRORS = [
  { row: 15,  field: "tax_code",    msg: "Thiếu mã số thuế" },
  { row: 23,  field: "email",       msg: "Email không hợp lệ: abc@" },
  { row: 67,  field: "company_name",msg: "Tên công ty trống" },
  { row: 112, field: "phone",       msg: "Số điện thoại sai định dạng: 012abc" },
  { row: 234, field: "industry",    msg: "Ngành không thuộc danh mục: IT Software" },
];

type ImportRow = {
  company_name: string;
  tax_code: string;
  industry: string;
  province: string;
  address: string;
  website: string;
  size: string;
  contact_name: string;
  phone: string;
  email: string;
};

const IMPORT_HEADERS: Record<string, keyof ImportRow> = {
  "tên dn": "company_name", "ten dn": "company_name", "tên công ty": "company_name",
  "company_name": "company_name", "mst": "tax_code", "mã số thuế": "tax_code",
  "tax_code": "tax_code", "ngành": "industry", "industry": "industry",
  "tỉnh/thành phố": "province", "tỉnh": "province", "province": "province",
  "địa chỉ": "address", "address": "address", "website": "website",
  "quy mô": "size", "size": "size", "liên hệ": "contact_name",
  "người liên hệ": "contact_name", "contact_name": "contact_name",
  "phone": "phone", "điện thoại": "phone", "email": "email",
};

function parseCsvLine(line: string) {
  const values: string[] = [];
  let value = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"' && quoted && line[i + 1] === '"') { value += '"'; i++; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { values.push(value.trim()); value = ""; }
    else value += char;
  }
  values.push(value.trim());
  return values;
}

function downloadFile(content: BlobPart, fileName: string, type: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function csvCell(value: unknown) {
  return `"${String(value ?? "").replace(/"/g, '""')}"`;
}

export default function SuperAdminCompanies() {
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("Tất cả");
  // The shared catalogue, so a company saved here is found by the public Ngành nghề filter.
  const { data: jobIndustries = [] } = useJobIndustries();
  const industryLabels = jobIndustries.map((industry) => industry.label);
  const [industryFilter, setIndustryFilter] = useState("Tất cả");
  const [provinceFilter, setProvinceFilter] = useState(
    () => new URLSearchParams(window.location.search).get("province") || "Tất cả"
  );
  const [sizeFilter, setSizeFilter] = useState("Tất cả");
  const [statusFilter, setStatusFilter] = useState("Tất cả");
  const [showFilters, setShowFilters] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const { data: companiesRaw = [], isLoading: loadingCompanies } = useListCompanies({ limit: 50000 });
  const companies: DisplayCompany[] = (companiesRaw as Company[]).map(mapDbCompany);
  const [selected, setSelected] = useState<DisplayCompany | null>(null);
  const [detailTab, setDetailTab] = useState<"profile"|"contacts"|"locations"|"recruitment"|"partnerships"|"crm">("profile");

  // Bulk select
  const [checkedIds, setCheckedIds] = useState<Set<string>>(new Set());
  const [showBulkMenu, setShowBulkMenu] = useState(false);

  // Add company modal
  const [showAddCompany, setShowAddCompany] = useState(false);
  const [showEditCompany, setShowEditCompany] = useState(false);
  const [editForm, setEditForm] = useState<CompanyEditForm>({
    name: "", taxCode: "", industry: "", subIndustry: "", province: "", address: "", website: "",
    description: "", size: "", establishedYear: "", contactName: "", contactPhone: "", contactEmail: "", logo: "", coverImage: "",
  });
  const [reviewDialog, setReviewDialog] = useState<"approved" | "changes_requested" | "rejected" | null>(null);
  const [reviewReason, setReviewReason] = useState("");
  const [addForm, setAddForm] = useState({
    name: "", short: "", taxCode: "", industry: "Công nghệ thông tin",
    subIndustry: "", sizeRange: "200-1000", website: "", province: "Hà Nội",
    headquarter: "", yearEstablished: "", plan: "Professional",
    contactName: "", contactEmail: "", contactPhone: "",
  });

  // Modals
  const [showImport, setShowImport] = useState(false);
  const [showImportContacts, setShowImportContacts] = useState(false);
  const [showImportRelations, setShowImportRelations] = useState(false);
  const [showExport, setShowExport] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  // Import wizard
  const [importStep, setImportStep] = useState(1);
  const [importProgress, setImportProgress] = useState(0);
  const [importDone, setImportDone] = useState(false);
  const [dupRule, setDupRule] = useState<"skip"|"update"|"create">("update");
  const [importFileName, setImportFileName] = useState("");
  const [importRows, setImportRows] = useState<ImportRow[]>([]);
  const [importErrors, setImportErrors] = useState<{ row: number; field: string; msg: string }[]>([]);
  const [importSuccess, setImportSuccess] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Export config
  const [exportFields, setExportFields] = useState<Set<string>>(
    new Set(EXPORT_FIELDS.filter(f => f.default).map(f => f.key))
  );
  const [exportFormat, setExportFormat] = useState<"excel"|"csv"|"json">("excel");
  const [exportLimit, setExportLimit] = useState("tất cả");
  const [exportScope, setExportScope] = useState<"all"|"filtered"|"selected">("filtered");

  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createCompany = useCreateCompany({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCompaniesQueryKey() });
      },
    },
  });
  const updateCompany = useUpdateCompany({
    mutation: {
      onSuccess: async (updated) => {
        if (hasEmployerReviewOutcome(selected?.status ?? "", updated.status)) {
          trackEmployerRegistrationReviewed(updated.status);
        }
        await queryClient.invalidateQueries({ queryKey: getListCompaniesQueryKey() });
        setSelected(mapDbCompany(updated as Company));
        setShowEditCompany(false);
        toast({ title: "Đã cập nhật doanh nghiệp", description: "Thông tin mới đã được lưu vào hệ thống." });
      },
      onError: () => toast({ title: "Không thể cập nhật doanh nghiệp", description: "Vui lòng kiểm tra dữ liệu và thử lại.", variant: "destructive" }),
    },
  });
  const reviewCompany = useReviewCompanyRegistration({
    mutation: {
      onSuccess: async (result) => {
        await queryClient.invalidateQueries({ queryKey: getListCompaniesQueryKey() });
        setSelected(current => current ? {
          ...current,
          status: result.status,
          reviewDecision: result.reviewDecision,
          reviewNote: result.reviewNote,
        } : current);
        if (result.reviewDecision === "approved") trackEmployerRegistrationReviewed("active");
        if (result.reviewDecision === "rejected") trackEmployerRegistrationReviewed("inactive");
        setReviewDialog(null);
        setReviewReason("");
        toast({
          title: result.emailDelivery === "sent" ? "Đã duyệt và gửi email" : "Đã lưu quyết định duyệt",
          description: result.message,
          variant: result.emailDelivery === "failed" ? "destructive" : "default",
        });
      },
      onError: () => toast({
        title: "Không thể lưu kết quả duyệt",
        description: "Hồ sơ có thể đã được xử lý hoặc phiên đăng nhập không còn hiệu lực.",
        variant: "destructive",
      }),
    },
  });
  const importUpdateCompany = useUpdateCompany();

  const openEditCompany = () => {
    if (!selected) return;
    const raw = (companiesRaw as Company[]).find(company => String(company.id) === selected.id);
    if (!raw) return;
    setEditForm({
      name: raw.name,
      taxCode: raw.taxCode ?? "",
      industry: raw.industry,
      subIndustry: raw.subIndustry ?? "",
      province: raw.province,
      address: raw.address ?? "",
      website: raw.website ?? "",
      description: raw.description,
      size: raw.size,
      establishedYear: raw.establishedYear ?? "",
      contactName: raw.contactName ?? "",
      contactPhone: raw.contactPhone ?? "",
      contactEmail: raw.contactEmail ?? "",
      logo: raw.logo ?? "",
      coverImage: raw.coverImage ?? "",
    });
    setShowEditCompany(true);
  };

  const submitEditCompany = () => {
    if (!selected || !editForm.name.trim() || !editForm.industry.trim() || !editForm.province.trim() || !editForm.description.trim() || !editForm.size.trim()) {
      toast({ title: "Thiếu thông tin bắt buộc", description: "Vui lòng nhập đầy đủ tên, ngành, tỉnh/thành, quy mô và mô tả.", variant: "destructive" });
      return;
    }
    if ((["logo", "coverImage"] as const).some((key) => editForm[key] && editForm[key] !== selected[key] && !isImageAddress(editForm[key]))) {
      toast({ title: "Đường dẫn ảnh chưa đúng", description: "Chọn ảnh từ máy hoặc dán đường dẫn bắt đầu bằng https://", variant: "destructive" });
      return;
    }
    updateCompany.mutate({
      id: Number(selected.id),
      data: {
        name: editForm.name.trim(),
        taxCode: editForm.taxCode.trim() || null,
        industry: editForm.industry.trim(),
        subIndustry: editForm.subIndustry.trim() || null,
        province: editForm.province.trim(),
        address: editForm.address.trim() || null,
        website: editForm.website.trim() || undefined,
        description: editForm.description.trim(),
        size: editForm.size.trim(),
        establishedYear: editForm.establishedYear.trim() || null,
        contactName: editForm.contactName.trim() || null,
        contactPhone: editForm.contactPhone.trim() || null,
        contactEmail: editForm.contactEmail.trim() || null,
        logo: editForm.logo || null,
        coverImage: editForm.coverImage || null,
      },
    });
  };

  const submitReview = () => {
    if (!selected || !reviewDialog) return;
    const reason = reviewReason.trim();
    if (reviewDialog !== "approved" && !reason) {
      toast({ title: "Cần nhập lý do", description: "Vui lòng ghi nội dung cần bổ sung hoặc lý do từ chối.", variant: "destructive" });
      return;
    }
    reviewCompany.mutate({
      id: Number(selected.id),
      data: {
        decision: reviewDialog,
        ...(reason ? { reason } : {}),
      },
    });
  };

  if (selected) {
    const tabs = [
      { id: "profile",      label: "Hồ sơ công ty" },
      { id: "contacts",     label: `Người liên hệ (${selected.contacts.length})` },
      { id: "locations",    label: `Chi nhánh (${selected.locations.length})` },
      { id: "recruitment",  label: "Tuyển dụng" },
      { id: "partnerships", label: `Hợp tác trường (${selected.partnerships.length})` },
      { id: "crm",          label: "Lịch sử CRM" },
    ];
    return (
      <SuperAdminLayout>
        <div className="max-w-5xl mx-auto">
          <button onClick={() => { setSelected(null); setDetailTab("profile"); }} className="flex items-center gap-2 text-slate-500 hover:text-slate-800 text-sm mb-4 transition-colors">
            ← Quay lại danh sách
          </button>

          {/* Header */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mb-4">
            {selected.coverImage ? <CompanyCover src={selected.coverImage} name={selected.name} className="h-36" /> : <div className="bg-gradient-to-r from-blue-700 to-indigo-700 h-20" />}
            <div className="px-6 pb-5">
              <div className="flex items-end justify-between -mt-8 mb-4">
                <BrandAvatar name={selected.name} src={selected.logo} className="relative h-16 w-16" />
                <div className="flex gap-2 mt-2">
                  {selected.status === "pending" && (
                    <>
                      <Button size="sm" className="rounded-xl bg-emerald-600 hover:bg-emerald-500 gap-1.5" onClick={() => setReviewDialog("approved")}>
                        <CheckCircle className="w-4 h-4" />Duyệt hồ sơ
                      </Button>
                      <Button variant="outline" size="sm" className="rounded-xl gap-1.5" onClick={() => setReviewDialog("changes_requested")}>
                        <FileText className="w-4 h-4" />Yêu cầu bổ sung
                      </Button>
                      <Button variant="destructive" size="sm" className="rounded-xl gap-1.5" onClick={() => setReviewDialog("rejected")}>
                        <X className="w-4 h-4" />Từ chối
                      </Button>
                    </>
                  )}
                  <Button variant="outline" size="sm" className="rounded-xl gap-1.5" onClick={openEditCompany}><Edit className="w-3.5 h-3.5" />Chỉnh sửa</Button>
                  <Button size="sm" className="bg-red-600 hover:bg-red-500 rounded-xl" onClick={() => toast({ title: "⬆️ Nâng cấp gói", description: `${selected.name} — Chọn gói Enterprise / Professional` })}>Nâng cấp gói</Button>
                </div>
              </div>
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h2 className="text-2xl font-extrabold text-slate-800">{selected.name}</h2>
                    <Badge className={PLAN_BADGE[selected.plan]}>{selected.plan}</Badge>
                    <Badge className={selected.status === "active"
                      ? "bg-emerald-100 text-emerald-700 border-emerald-200"
                      : selected.status === "inactive"
                        ? "bg-rose-100 text-rose-700 border-rose-200"
                        : "bg-amber-100 text-amber-700 border-amber-200"}>
                      {selected.status === "active" ? "Hoạt động" : selected.status === "inactive" ? "Đã từ chối" : selected.reviewDecision === "changes_requested" ? "Cần bổ sung" : "Chờ duyệt"}
                    </Badge>
                  </div>
                  <p className="text-slate-500 text-sm">{selected.industry} · {selected.subIndustry}</p>
                  <div className="flex items-center gap-3 mt-1 text-sm text-slate-500">
                    <span className="flex items-center gap-1"><Globe className="w-3.5 h-3.5" />{selected.website}</span>
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{selected.province}</span>
                    <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />Est. {selected.yearEstablished}</span>
                  </div>
                  {selected.rating > 0 && (
                    <div className="flex items-center gap-1 mt-1">
                      <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                      <span className="text-sm font-semibold text-slate-700">{selected.rating}</span>
                      <span className="text-xs text-slate-400">từ ứng viên</span>
                    </div>
                  )}
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[["Recruiters", selected.recruiters, "text-blue-600"], ["Tin tuyển dụng", selected.jobs, "text-teal-600"], ["CV nhận", selected.cvReceived.toLocaleString("vi-VN"), "text-violet-600"]].map(([l,v,c]) => (
                    <div key={l as string} className="bg-slate-50 rounded-2xl p-3 text-center">
                      <div className={`text-xl font-extrabold ${c}`}>{v}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{l}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            <div className="border-b border-slate-100 flex overflow-x-auto">
              {tabs.map(t => (
                <button key={t.id} onClick={() => setDetailTab(t.id as any)}
                  className={`px-4 py-3.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-all ${detailTab === t.id ? "border-blue-500 text-blue-700 bg-blue-50/40" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-5">
              {/* PROFILE */}
              {detailTab === "profile" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {[
                      ["Tên công ty", selected.name],
                      ["Tên ngắn", selected.short],
                      ["Mã số thuế", selected.taxCode],
                      ["Ngành chính", selected.industry],
                      ["Lĩnh vực chi tiết", selected.subIndustry],
                      ["Quy mô nhân sự", `${selected.size} nhân viên`],
                      ["Năm thành lập", selected.yearEstablished],
                      ["Website", selected.website],
                      ["Tỉnh/TP", selected.province],
                    ].map(([k, v]) => (
                      <div key={k as string} className="bg-slate-50 rounded-xl p-3">
                        <div className="text-xs text-slate-400 mb-0.5">{k}</div>
                        <div className="text-sm font-semibold text-slate-800">{v}</div>
                      </div>
                    ))}
                  </div>
                  {selected.reviewDecision && (
                    <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                      <div className="text-sm font-semibold text-slate-700">
                        {selected.reviewDecision === "approved" ? "Kết quả gần nhất: Đã duyệt"
                          : selected.reviewDecision === "changes_requested" ? "Kết quả gần nhất: Yêu cầu bổ sung"
                            : "Kết quả gần nhất: Từ chối"}
                      </div>
                      {selected.reviewNote && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{selected.reviewNote}</p>}
                    </div>
                  )}
                  <div>
                    <div className="text-xs text-slate-400 mb-1.5">Địa chỉ trụ sở</div>
                    <div className="flex items-start gap-2 bg-slate-50 rounded-xl p-3">
                      <MapPin className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                      <span className="text-sm text-slate-700">{selected.headquarter}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-1.5">Giới thiệu</div>
                    <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 rounded-xl p-4">{selected.description}</p>
                  </div>
                </div>
              )}

              {/* CONTACTS */}
              {detailTab === "contacts" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-700">Danh sách người liên hệ</h3>
                    <Button size="sm" variant="outline" className="rounded-xl gap-1.5" onClick={() => toast({ title: "➕ Thêm người liên hệ", description: `Thêm đầu mối mới cho ${selected.name}` })}><Plus className="w-3.5 h-3.5" />Thêm</Button>
                  </div>
                  {selected.contacts.map((c, i) => {
                    const cfg = CONTACT_TYPE_CFG[c.type] ?? { label: c.type, color: "bg-slate-100 text-slate-700" };
                    return (
                      <div key={i} className={`border rounded-2xl p-4 ${c.isPrimary ? "border-blue-200 bg-blue-50/30" : "border-slate-100 bg-white"}`}>
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center text-blue-700 font-extrabold shrink-0">{c.name[0]}</div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-800">{c.name}</span>
                                {c.isPrimary && <Badge className="bg-blue-600 text-white border-0 text-xs">Primary</Badge>}
                              </div>
                              <div className="text-sm text-slate-500">{c.position} · {c.department}</div>
                            </div>
                          </div>
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${cfg.color}`}>{cfg.label}</span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3">
                          {[
                            [Phone, c.phone, `tel:${c.phone}`],
                            [Mail, c.email, `mailto:${c.email}`],
                            [MessageCircle, c.zalo || "—", ""],
                            [Linkedin, c.linkedin || "—", c.linkedin ? `https://${c.linkedin}` : ""],
                          ].map(([Icon, val, href]: any, j) => (
                            <div key={j} className="flex items-center gap-2 text-xs text-slate-500">
                              <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {href ? <a href={href} className="hover:text-blue-600 hover:underline truncate">{val}</a> : <span className="truncate">{val}</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}

                  {/* Tour Contact */}
                  <div className="bg-teal-50 border border-teal-200 rounded-2xl p-4">
                    <div className="flex items-center gap-2 mb-3">
                      <Camera className="w-4 h-4 text-teal-600" />
                      <span className="font-extrabold text-teal-800">Người phụ trách Company Tour</span>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-sm">
                      <div><div className="text-xs text-teal-500">Họ tên</div><div className="font-bold text-teal-900">{selected.tourContact.name}</div></div>
                      <div><div className="text-xs text-teal-500">Chức danh</div><div className="font-bold text-teal-900">{selected.tourContact.position}</div></div>
                      <div><div className="text-xs text-teal-500">Điện thoại</div><a href={`tel:${selected.tourContact.phone}`} className="font-bold text-teal-700 hover:underline">{selected.tourContact.phone}</a></div>
                      <div><div className="text-xs text-teal-500">Email</div><a href={`mailto:${selected.tourContact.email}`} className="font-bold text-teal-700 hover:underline">{selected.tourContact.email}</a></div>
                    </div>
                  </div>
                </div>
              )}

              {/* LOCATIONS */}
              {detailTab === "locations" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-700">Nhà máy / Chi nhánh</h3>
                    <Button size="sm" variant="outline" className="rounded-xl gap-1.5" onClick={() => toast({ title: "📍 Thêm địa điểm mới", description: `Thêm chi nhánh / nhà máy cho ${selected.name}` })}><Plus className="w-3.5 h-3.5" />Thêm địa điểm</Button>
                  </div>
                  {selected.locations.map((loc, i) => (
                    <div key={i} className="flex items-start gap-3 bg-slate-50 border border-slate-100 rounded-2xl p-4">
                      <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center text-blue-700 font-bold text-xs shrink-0">{i+1}</div>
                      <div className="flex-1">
                        <div className="font-bold text-slate-800">{loc.name}</div>
                        <div className="text-sm text-slate-500 mt-0.5 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5" />{loc.province} · {loc.address}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* RECRUITMENT */}
              {detailTab === "recruitment" && (
                <div className="space-y-5">
                  <div className="grid grid-cols-3 gap-4">
                    {[
                      ["Tuyển dụng / năm", `${selected.recruitmentInfo.annualHiring.toLocaleString("vi-VN")} người`, "text-blue-600 bg-blue-50 border-blue-200"],
                      ["Thực tập / năm", `${selected.recruitmentInfo.internshipHiring} suất`, "text-teal-600 bg-teal-50 border-teal-200"],
                      ["Ngành phù hợp", `${selected.recruitmentInfo.majorsRequired.length} ngành`, "text-violet-600 bg-violet-50 border-violet-200"],
                    ].map(([l, v, c]) => (
                      <div key={l as string} className={`border rounded-2xl p-4 text-center ${c}`}>
                        <div className="text-2xl font-extrabold">{v}</div>
                        <div className="text-xs mt-1 opacity-70">{l}</div>
                      </div>
                    ))}
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-700 mb-2">Chuyên ngành ưu tiên</h3>
                    <div className="flex flex-wrap gap-2">
                      {selected.recruitmentInfo.majorsRequired.map(m => (
                        <span key={m} className="text-sm bg-blue-50 border border-blue-200 text-blue-700 px-3 py-1.5 rounded-full font-medium">{m}</span>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* PARTNERSHIPS */}
              {detailTab === "partnerships" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-700">Hợp tác với Trường học</h3>
                    <Button size="sm" variant="outline" className="rounded-xl gap-1.5" onClick={() => toast({ title: "📝 Tạo MOU mới", description: `Liên kết ${selected.name} với trường học` })}><Plus className="w-3.5 h-3.5" />Thêm MOU</Button>
                  </div>
                  {selected.partnerships.length > 0 ? selected.partnerships.map((p, i) => (
                    <div key={i} className="flex items-center gap-4 bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3">
                      <div className="w-8 h-8 bg-violet-100 rounded-xl flex items-center justify-center text-violet-700 font-bold text-xs shrink-0">🎓</div>
                      <div className="flex-1">
                        <div className="font-bold text-slate-800">{p.school}</div>
                        <div className="text-xs text-slate-500">Từ {p.since}</div>
                      </div>
                      <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${PARTNERSHIP_BADGE[p.type] ?? "bg-slate-100 text-slate-600"}`}>{p.type}</span>
                      <Badge className={p.status === "active" ? "bg-emerald-100 text-emerald-700 border-0" : "bg-slate-100 text-slate-500 border-0"}>{p.status === "active" ? "Đang hiệu lực" : "Hết hạn"}</Badge>
                    </div>
                  )) : <p className="text-sm text-slate-400 text-center py-6">Chưa có hợp tác với trường học nào</p>}
                </div>
              )}

              {/* CRM HISTORY */}
              {detailTab === "crm" && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-extrabold text-slate-700">Lịch sử tương tác CRM</h3>
                    <Button size="sm" variant="outline" className="rounded-xl gap-1.5" onClick={() => toast({ title: "📌 Thêm ghi chú CRM", description: `Ghi lại tương tác mới với ${selected.name}` })}><Plus className="w-3.5 h-3.5" />Ghi chú mới</Button>
                  </div>
                  {selected.crmHistory.length > 0 ? (
                    <div className="relative pl-6">
                      <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-slate-200" />
                      {selected.crmHistory.map((act, i) => {
                        const cfg = CRM_TYPE_CFG[act.type] ?? { icon: "📌", color: "text-slate-600" };
                        return (
                          <div key={i} className="relative mb-4 last:mb-0">
                            <div className="absolute -left-4 w-4 h-4 bg-white border-2 border-slate-300 rounded-full flex items-center justify-center text-xs">{cfg.icon}</div>
                            <div className="bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3">
                              <div className={`font-semibold text-sm ${cfg.color}`}>{act.label}</div>
                              <div className="text-xs text-slate-400 mt-0.5">{act.date}</div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="text-center py-8 text-slate-400">
                      <Activity className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">Chưa có lịch sử tương tác</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          {showEditCompany && (
            <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4" onMouseDown={() => setShowEditCompany(false)}>
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl overflow-hidden" onMouseDown={event => event.stopPropagation()}>
                <div className="px-6 py-4 border-b flex items-center justify-between">
                  <div>
                    <h3 className="font-extrabold text-lg text-slate-800">Chỉnh sửa doanh nghiệp</h3>
                    <p className="text-xs text-slate-500">Thông tin sẽ được lưu trực tiếp vào cơ sở dữ liệu.</p>
                  </div>
                  <button onClick={() => setShowEditCompany(false)} className="p-2 rounded-lg hover:bg-slate-100"><X className="w-5 h-5" /></button>
                </div>
                <div className="p-6 grid max-h-[70vh] grid-cols-1 gap-4 overflow-y-auto md:grid-cols-2">
                  <ImageInput kind="logo" label="Logo" value={editForm.logo} onChange={logo => setEditForm(form => ({ ...form, logo }))} />
                  <ImageInput kind="cover" label="Ảnh bìa" value={editForm.coverImage} onChange={coverImage => setEditForm(form => ({ ...form, coverImage }))} />
                  {([
                    ["name", "Tên doanh nghiệp *"],
                    ["taxCode", "Mã số thuế"],
                    ["industry", "Ngành nghề *"],
                    ["subIndustry", "Ngành nghề chi tiết"],
                    ["province", "Tỉnh/Thành phố *"],
                    ["address", "Địa chỉ trụ sở"],
                    ["website", "Website"],
                    ["size", "Quy mô *"],
                    ["establishedYear", "Năm thành lập"],
                    ["contactName", "Người liên hệ"],
                    ["contactPhone", "Điện thoại"],
                    ["contactEmail", "Email"],
                  ] as [keyof CompanyEditForm, string][]).map(([key, label]) => (
                    <label key={key} className="block">
                      <span className="text-sm font-medium text-slate-600 mb-1 block">{label}</span>
                      {key === "industry"
                        ? <select value={editForm.industry} onChange={event => setEditForm(form => ({ ...form, industry: event.target.value }))} className="h-9 w-full rounded-md border border-input bg-white px-3 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500">
                          {[...new Set([editForm.industry, ...industryLabels])].map(i => <option key={i} value={i}>{i || "Chọn ngành"}</option>)}
                        </select>
                        : <Input value={editForm[key]} onChange={event => setEditForm(form => ({ ...form, [key]: event.target.value }))} />}
                    </label>
                  ))}
                  <label className="block md:col-span-2">
                    <span className="text-sm font-medium text-slate-600 mb-1 block">Mô tả *</span>
                    <textarea rows={5} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300" value={editForm.description} onChange={event => setEditForm(form => ({ ...form, description: event.target.value }))} />
                  </label>
                </div>
                <div className="px-6 py-4 border-t flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowEditCompany(false)}>Hủy</Button>
                  <Button className="bg-blue-600 hover:bg-blue-500" disabled={updateCompany.isPending} onClick={submitEditCompany}>{updateCompany.isPending ? "Đang lưu..." : "Cập nhật"}</Button>
                </div>
              </div>
            </div>
          )}
          {reviewDialog && selected && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4" onMouseDown={() => !reviewCompany.isPending && setReviewDialog(null)}>
              <div className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-2xl" onMouseDown={event => event.stopPropagation()}>
                <div className="border-b px-6 py-4">
                  <h3 className="text-lg font-bold text-slate-800">
                    {reviewDialog === "approved" ? "Duyệt hồ sơ doanh nghiệp"
                      : reviewDialog === "changes_requested" ? "Yêu cầu doanh nghiệp bổ sung"
                        : "Từ chối hồ sơ doanh nghiệp"}
                  </h3>
                  <p className="mt-1 text-sm text-slate-500">{selected.name} sẽ được thông báo qua email liên hệ nếu máy chủ đã cấu hình gửi thư.</p>
                </div>
                <div className="space-y-2 p-6">
                  <label htmlFor="company-review-reason" className="text-sm font-medium text-slate-700">
                    {reviewDialog === "approved" ? "Ghi chú nội bộ (không bắt buộc)" : "Nội dung phản hồi gửi doanh nghiệp"}
                  </label>
                  <textarea
                    id="company-review-reason"
                    rows={4}
                    maxLength={1000}
                    value={reviewReason}
                    onChange={event => setReviewReason(event.target.value)}
                    placeholder={reviewDialog === "changes_requested" ? "Nêu rõ thông tin doanh nghiệp cần bổ sung..." : reviewDialog === "rejected" ? "Nêu lý do từ chối hồ sơ..." : "Ghi chú nội bộ"}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-300"
                  />
                  <p className="text-right text-xs text-slate-400">{reviewReason.length}/1000</p>
                </div>
                <div className="flex justify-end gap-2 border-t px-6 py-4">
                  <Button variant="outline" disabled={reviewCompany.isPending} onClick={() => setReviewDialog(null)}>Hủy</Button>
                  <Button
                    className={reviewDialog === "rejected" ? "bg-rose-600 hover:bg-rose-500" : reviewDialog === "approved" ? "bg-emerald-600 hover:bg-emerald-500" : "bg-blue-600 hover:bg-blue-500"}
                    disabled={reviewCompany.isPending || (reviewDialog !== "approved" && !reviewReason.trim())}
                    onClick={submitReview}
                  >
                    {reviewCompany.isPending ? "Đang lưu..." : "Xác nhận"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </SuperAdminLayout>
    );
  }

  const filtered = companies.filter((c) => {
    const matchSearch = !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.taxCode.includes(search);
    const matchPlan = planFilter === "Tất cả" || c.plan === planFilter;
    const matchIndustry = industryFilter === "Tất cả" || c.industry === industryFilter;
    const matchProvince = provinceFilter === "Tất cả" || c.province === provinceFilter;
    const matchSize = sizeFilter === "Tất cả" || c.sizeRange === sizeFilter;
    const matchStatus = statusFilter === "Tất cả" || c.status === statusFilter;
    return matchSearch && matchPlan && matchIndustry && matchProvince && matchSize && matchStatus;
  });
  const pageSize = 50;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visiblePage = Math.min(currentPage, totalPages);
  const paginatedCompanies = filtered.slice((visiblePage - 1) * pageSize, visiblePage * pageSize);

  const allChecked = filtered.length > 0 && filtered.every(c => checkedIds.has(c.id));
  const toggleAll = () => {
    if (allChecked) setCheckedIds(new Set());
    else setCheckedIds(new Set(filtered.map(c => c.id)));
  };
  const toggleOne = (id: string) => {
    const n = new Set(checkedIds);
    n.has(id) ? n.delete(id) : n.add(id);
    setCheckedIds(n);
  };

  const handleImportFile = async (file?: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast({ title: "Định dạng chưa được hỗ trợ", description: "Vui lòng dùng file CSV hoặc tải file mẫu.", variant: "destructive" });
      return;
    }
    const text = await file.text();
    const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
    if (lines.length < 2) {
      toast({ title: "File không có dữ liệu", variant: "destructive" });
      return;
    }
    const headers = parseCsvLine(lines[0]).map(h => IMPORT_HEADERS[h.trim().toLowerCase()]);
    const rows = lines.slice(1).map(line => {
      const values = parseCsvLine(line);
      const row: ImportRow = { company_name: "", tax_code: "", industry: "", province: "", address: "", website: "", size: "", contact_name: "", phone: "", email: "" };
      headers.forEach((key, index) => { if (key) row[key] = values[index] ?? ""; });
      return row;
    });
    const errors: { row: number; field: string; msg: string }[] = [];
    rows.forEach((row, index) => {
      if (!row.company_name) errors.push({ row: index + 2, field: "company_name", msg: "Tên doanh nghiệp không được để trống" });
      if (!row.tax_code) errors.push({ row: index + 2, field: "tax_code", msg: "Thiếu mã số thuế" });
      if (row.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row.email)) errors.push({ row: index + 2, field: "email", msg: `Email không hợp lệ: ${row.email}` });
    });
    setImportFileName(file.name);
    setImportRows(rows);
    setImportErrors(errors);
    setImportStep(2);
  };

  const downloadTemplate = () => {
    const template = "\uFEFFTên DN,MST,Ngành,Tỉnh/Thành phố,Địa chỉ,Website,Quy mô,Người liên hệ,Điện thoại,Email\nCông ty ABC,0101234567,Công nghệ thông tin,Hà Nội,123 Nguyễn Trãi,abc.vn,200-1000,Nguyễn Văn A,0901234567,hr@abc.vn";
    downloadFile(template, "mau-import-doanh-nghiep.csv", "text/csv;charset=utf-8");
    toast({
      title: "Đã tải file mẫu",
      description: "Điền dữ liệu vào file CSV và chọn Import doanh nghiệp để nhập lại.",
    });
  };

  const runImport = async () => {
    setImportStep(5);
    setImportProgress(0);
    setImportDone(false);
    const invalidRows = new Set(importErrors.map(error => error.row - 2));
    const validRows = importRows.filter((_, index) => !invalidRows.has(index));
    const existingByTaxCode = new Map(
      (companiesRaw as Company[])
        .filter(company => company.taxCode)
        .map(company => [company.taxCode as string, company]),
    );
    let success = 0;
    for (let index = 0; index < validRows.length; index++) {
      const row = validRows[index];
      try {
        const data = {
          name: row.company_name,
          taxCode: row.tax_code,
          industry: row.industry || "Khác",
          province: row.province || "Chưa cập nhật",
          address: row.address || null,
          website: row.website || undefined,
          description: row.address || `${row.company_name} — dữ liệu được nhập từ ${importFileName}`,
          size: row.size || "Chưa cập nhật",
          contactName: row.contact_name || null,
          contactPhone: row.phone || null,
          contactEmail: row.email || null,
        };
        const existing = existingByTaxCode.get(row.tax_code);
        if (existing && dupRule === "skip") {
          setImportProgress(Math.round(((index + 1) / Math.max(validRows.length, 1)) * 100));
          continue;
        }
        if (existing) {
          await importUpdateCompany.mutateAsync({ id: existing.id, data });
        } else {
          const created = await createCompany.mutateAsync({ data });
          existingByTaxCode.set(row.tax_code, created);
        }
        success++;
      } catch {
        // Failed rows are included in the final report.
      }
      setImportProgress(Math.round(((index + 1) / Math.max(validRows.length, 1)) * 100));
    }
    setImportSuccess(success);
    setImportDone(true);
    queryClient.invalidateQueries({ queryKey: getListCompaniesQueryKey() });
  };

  const submitAddCompany = () => {
    if (!addForm.name.trim()) { toast({ title: "Thiếu tên công ty", description: "Vui lòng nhập tên doanh nghiệp.", variant: "destructive" }); return; }
    createCompany.mutate(
      {
        data: {
          name: addForm.name.trim(),
          taxCode: addForm.taxCode.trim() || null,
          industry: addForm.industry,
          subIndustry: addForm.subIndustry.trim() || null,
          province: addForm.province,
          address: addForm.headquarter.trim() || null,
          website: addForm.website.trim() || undefined,
          description: addForm.subIndustry.trim() || `${addForm.name.trim()} — doanh nghiệp tại ${addForm.province}`,
          size: addForm.sizeRange,
          establishedYear: addForm.yearEstablished.trim() || null,
          contactName: addForm.contactName.trim() || null,
          contactPhone: addForm.contactPhone.trim() || null,
          contactEmail: addForm.contactEmail.trim() || null,
          status: "active",
        },
      },
      {
        onSuccess: () => {
          setShowAddCompany(false);
          toast({ title: `Đã thêm ${addForm.name}`, description: `Trạng thái: Đang hoạt động · Gói: ${addForm.plan}` });
        },
        onError: () => toast({ title: "Lỗi khi thêm doanh nghiệp", variant: "destructive" }),
      }
    );
  };

  const runExport = () => {
    if (exportFields.size === 0) {
      toast({ title: "Chưa chọn trường dữ liệu", variant: "destructive" });
      return;
    }
    let source = exportScope === "selected"
      ? companies.filter(company => checkedIds.has(company.id))
      : exportScope === "filtered" ? filtered : companies;
    const limit = exportLimit === "tất cả" ? source.length : Number(exportLimit.replace(".", ""));
    source = source.slice(0, limit);
    const fields = EXPORT_FIELDS.filter(field => exportFields.has(field.key));
    const valueFor = (company: DisplayCompany, key: string): unknown => {
      const primary = company.contacts.find(contact => contact.isPrimary) ?? company.contacts[0];
      const values: Record<string, unknown> = {
        company_name: company.name, tax_code: company.taxCode, industry: company.industry,
        sub_industry: company.subIndustry, province: company.province, address: company.headquarter,
        website: company.website, size: company.size, year_est: company.yearEstablished,
        contact_name: primary?.name ?? company.contact, contact_type: primary?.type ?? "",
        phone: primary?.phone ?? "", email: primary?.email ?? company.email, zalo: primary?.zalo ?? "",
        linkedin: primary?.linkedin ?? "", status: company.status, plan: company.plan,
        since: company.since, jobs_count: company.jobs, cv_count: company.cvReceived,
        partnership_count: company.partnerships.length, annual_hiring: company.recruitmentInfo.annualHiring,
        intern_hiring: company.recruitmentInfo.internshipHiring, rating: company.rating,
        description: company.description,
      };
      return values[key];
    };
    const rows = source.map(company => Object.fromEntries(fields.map(field => [field.label, valueFor(company, field.key)])));
    const date = new Date().toISOString().slice(0, 10);
    if (exportFormat === "json") {
      downloadFile(JSON.stringify(rows, null, 2), `doanh-nghiep-${date}.json`, "application/json;charset=utf-8");
    } else {
      const csv = "\uFEFF" + [fields.map(field => csvCell(field.label)).join(","), ...source.map(company => fields.map(field => csvCell(valueFor(company, field.key))).join(","))].join("\n");
      if (exportFormat === "csv") {
        downloadFile(csv, `doanh-nghiep-${date}.csv`, "text/csv;charset=utf-8");
      } else {
        downloadFile(csv, `doanh-nghiep-${date}.xls`, "application/vnd.ms-excel;charset=utf-8");
      }
    }
    setShowExport(false);
    toast({ title: "Xuất file thành công", description: `${source.length} doanh nghiệp · ${exportFields.size} trường · ${exportFormat.toUpperCase()}` });
  };

  const activeFilterCount = [industryFilter, provinceFilter, sizeFilter, statusFilter].filter(v => v !== "Tất cả").length;

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto">

        {/* ── Header ── */}
        <div className="flex items-start justify-between mb-5 gap-3 flex-wrap">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Doanh nghiệp</h1>
            <p className="text-slate-500 text-sm mt-0.5">{companies.length.toLocaleString("vi-VN")} doanh nghiệp · {filtered.length} kết quả</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={() => setShowHistory(true)}>
              <History className="w-4 h-4" />Lịch sử import
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={() => { setShowImportContacts(true); }}>
              <Upload className="w-4 h-4" />Import Contacts
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={() => setShowImportRelations(true)}>
              <Link2 className="w-4 h-4" />Import Quan hệ Trường-DN
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl border-blue-200 text-blue-700 hover:bg-blue-50" onClick={() => { setShowExport(true); setExportScope("filtered"); }}>
              <Download className="w-4 h-4" />Export
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl border-amber-200 text-amber-700 hover:bg-amber-50" onClick={downloadTemplate}>
              <FileSpreadsheet className="w-4 h-4" />Xuất mẫu nhập liệu
            </Button>
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl border-teal-200 text-teal-700 hover:bg-teal-50" onClick={() => { setImportStep(1); setImportDone(false); setShowImport(true); }}>
              <Upload className="w-4 h-4" />Import doanh nghiệp
            </Button>
            <Button size="sm" className="bg-blue-600 hover:bg-blue-500 gap-1.5 rounded-xl" onClick={() => { setAddForm({ name:"", short:"", taxCode:"", industry:"Công nghệ thông tin", subIndustry:"", sizeRange:"200-1000", website:"", province:"Hà Nội", headquarter:"", yearEstablished:"", plan:"Professional", contactName:"", contactEmail:"", contactPhone:"" }); setShowAddCompany(true); }}>
              <Plus className="w-4 h-4" />Thêm doanh nghiệp
            </Button>
          </div>
        </div>

        {/* ── Bulk action bar ── */}
        {checkedIds.size > 0 && (
          <div className="bg-blue-600 text-white rounded-2xl px-5 py-3 mb-4 flex items-center gap-4 flex-wrap">
            <span className="font-bold text-sm">Đã chọn {checkedIds.size} doanh nghiệp</span>
            <div className="flex flex-wrap gap-2 ml-auto">
              {[
                { icon: UserCheck, label: "Assign Sales" },
                { icon: Tag,       label: "Gắn nhãn" },
                { icon: RefreshCw, label: "Đổi trạng thái" },
                { icon: Building2, label: "Merge" },
              ].map(({ icon: Icon, label }) => (
                <button key={label} onClick={() => toast({ title: `${label} — ${checkedIds.size} doanh nghiệp` })}
                  className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all">
                  <Icon className="w-3.5 h-3.5" />{label}
                </button>
              ))}
              <button onClick={() => { setShowExport(true); setExportScope("selected"); }}
                className="flex items-center gap-1.5 bg-white/20 hover:bg-white/30 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all">
                <Download className="w-3.5 h-3.5" />Export ({checkedIds.size})
              </button>
              <button onClick={() => toast({ title: `Đã xoá ${checkedIds.size} doanh nghiệp`, variant: "destructive" })}
                className="flex items-center gap-1.5 bg-red-500/80 hover:bg-red-500 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all">
                <Trash2 className="w-3.5 h-3.5" />Xoá
              </button>
              <button onClick={() => setCheckedIds(new Set())}
                className="flex items-center gap-1.5 bg-white/10 hover:bg-white/20 px-3 py-1.5 rounded-xl text-xs transition-all">
                <X className="w-3.5 h-3.5" />Bỏ chọn
              </button>
            </div>
          </div>
        )}

        {/* ── Search + Filter ── */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-4">
          <div className="flex gap-3 flex-wrap">
            <div className="relative flex-1 min-w-52">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input className="pl-9 h-9 rounded-xl" placeholder="Tên công ty, MST..." value={search} onChange={(e) => setSearch(e.target.value)} />
            </div>
            <div className="flex flex-wrap gap-2">
              {["Tất cả","Enterprise","Professional","Basic"].map(p => (
                <button key={p} onClick={() => setPlanFilter(p)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${planFilter === p ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}>
                  {p}
                </button>
              ))}
            </div>
            <button onClick={() => setShowFilters(v => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${showFilters || activeFilterCount > 0 ? "border-blue-300 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
              <Filter className="w-3.5 h-3.5" />Bộ lọc
              {activeFilterCount > 0 && <span className="bg-blue-600 text-white text-xs px-1.5 py-0.5 rounded-full leading-none">{activeFilterCount}</span>}
            </button>
          </div>

          {showFilters && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3 pt-3 border-t border-slate-100">
              {[
                ["Ngành nghề", ["Tất cả", ...industryLabels], industryFilter, setIndustryFilter],
                ["Tỉnh/TP", PROVINCES, provinceFilter, setProvinceFilter],
                ["Quy mô", SIZE_OPTS, sizeFilter, setSizeFilter],
                ["Trạng thái", STATUS_OPTS, statusFilter, setStatusFilter],
              ].map(([label, opts, val, setter]: any) => (
                <div key={label as string}>
                  <div className="text-xs text-slate-400 mb-1">{label}</div>
                  <select className="w-full border border-slate-200 rounded-xl px-3 py-1.5 text-sm bg-white"
                    value={val} onChange={(e) => setter(e.target.value)}>
                    {(opts as string[]).map(o => <option key={o}>{o}</option>)}
                  </select>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* ── Table ── */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full min-w-[560px] text-sm md:min-w-[760px] lg:min-w-[1100px]">
            <thead>
              <tr className="bg-slate-50/60 border-b border-slate-100">
                <th className="px-4 py-3 w-10">
                  <input type="checkbox" checked={allChecked} onChange={toggleAll}
                    className="w-4 h-4 rounded accent-blue-600 cursor-pointer" />
                </th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium">Công ty</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden md:table-cell">MST</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden md:table-cell">Ngành</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden lg:table-cell">Người liên hệ</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden lg:table-cell">Điện thoại</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden lg:table-cell">Email</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium">Gói</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden sm:table-cell">Ngày tạo</th>
                <th className="text-right px-4 py-3 text-slate-500 font-medium">Xem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loadingCompanies ? (
                <tr><td colSpan={9} className="text-center py-12 text-slate-400">Đang tải dữ liệu...</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={9} className="text-center py-12 text-slate-400">Không tìm thấy doanh nghiệp nào</td></tr>
              ) : null}
              {!loadingCompanies && paginatedCompanies.map((c) => {
                const primaryContact = c.contacts[0];
                return (
                  <tr key={c.id} className={`transition-colors ${checkedIds.has(c.id) ? "bg-blue-50/40" : "hover:bg-slate-50/50"}`}>
                    <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                      <input type="checkbox" checked={checkedIds.has(c.id)} onChange={() => toggleOne(c.id)}
                        className="w-4 h-4 rounded accent-blue-600 cursor-pointer" />
                    </td>
                    <td className="px-4 py-3 cursor-pointer" onClick={() => { setSelected(c); setDetailTab("profile"); }}>
                      <div className="flex items-center gap-3">
                        <BrandAvatar name={c.name} src={c.logo} className="h-9 w-9" rounded="rounded-xl" />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-slate-800">{c.name}</p>
                            {c.rating > 0 && <span className="text-xs text-amber-600 flex items-center gap-0.5"><Star className="w-3 h-3 fill-amber-400" />{c.rating}</span>}
                          </div>
                          <p className="text-xs text-slate-400">{c.province} · {c.size}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-500 font-mono text-xs hidden md:table-cell">{c.taxCode}</td>
                    <td className="px-4 py-3 text-slate-600 hidden md:table-cell text-xs">{c.industry}</td>
                    <td className="px-4 py-3 hidden lg:table-cell">
                      <div className="text-xs font-medium text-slate-700">{primaryContact?.name ?? "—"}</div>
                      <div className="text-xs text-slate-400">{primaryContact?.position ?? ""}</div>
                    </td>
                    <td className="px-4 py-3 hidden lg:table-cell text-xs text-slate-500">{primaryContact?.phone ?? "—"}</td>
                    <td className="px-4 py-3 hidden lg:table-cell text-xs text-slate-500">{primaryContact?.email ?? "—"}</td>
                    <td className="px-4 py-3"><Badge className={PLAN_BADGE[c.plan] + " text-xs"}>{c.plan}</Badge></td>
                    <td className="px-4 py-3 hidden sm:table-cell text-xs text-slate-400">{c.since}</td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => { setSelected(c); setDetailTab("profile"); }} className="p-1 hover:bg-slate-100 rounded-lg transition-colors">
                        <ChevronRight className="w-4 h-4 text-slate-300" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <Building2 className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>Không tìm thấy doanh nghiệp nào</p>
            </div>
          )}
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
            <span>
              Hiển thị {filtered.length === 0 ? 0 : (visiblePage - 1) * pageSize + 1}–{Math.min(visiblePage * pageSize, filtered.length)}
              {" / "}{filtered.length.toLocaleString("vi-VN")} kết quả
            </span>
            <div className="flex items-center gap-1">
              <button
                aria-label="Trang trước"
                disabled={visiblePage === 1}
                onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <span className="px-2.5 py-1 rounded-lg bg-blue-600 text-white">
                {visiblePage.toLocaleString("vi-VN")} / {totalPages.toLocaleString("vi-VN")}
              </span>
              <button
                aria-label="Trang sau"
                disabled={visiblePage === totalPages}
                onClick={() => setCurrentPage(page => Math.min(totalPages, page + 1))}
                className="p-1.5 rounded-lg hover:bg-slate-100 disabled:opacity-30 disabled:pointer-events-none"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ══════════════════════════════════════════════════════
          IMPORT WIZARD MODAL
      ══════════════════════════════════════════════════════ */}
      {showImport && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowImport(false)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {/* Wizard header */}
            <div className="p-6 border-b border-slate-100">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h2 className="text-xl font-extrabold text-slate-800">Import Doanh nghiệp</h2>
                  <p className="text-sm text-slate-400 mt-0.5">Nhập số lượng lớn từ Excel / CSV</p>
                </div>
                <button onClick={() => setShowImport(false)} className="p-2 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5 text-slate-400" /></button>
              </div>
              {/* Step indicator */}
              <div className="flex items-center gap-1">
                {["Upload","Mapping","Kiểm tra","Trùng lặp","Import"].map((s, i) => {
                  const step = i + 1;
                  const done = importStep > step;
                  const active = importStep === step;
                  return (
                    <div key={s} className="flex items-center gap-1 flex-1">
                      <div className={`flex items-center gap-1.5 flex-1 ${active ? "font-bold" : ""}`}>
                        <div className={`w-6 h-6 rounded-full text-xs flex items-center justify-center shrink-0 font-bold transition-all ${done ? "bg-emerald-500 text-white" : active ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"}`}>
                          {done ? <Check className="w-3.5 h-3.5" /> : step}
                        </div>
                        <span className={`text-xs whitespace-nowrap ${active ? "text-blue-700" : done ? "text-emerald-600" : "text-slate-400"}`}>{s}</span>
                      </div>
                      {i < 4 && <div className={`h-0.5 flex-1 mx-1 ${done ? "bg-emerald-300" : "bg-slate-100"}`} />}
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="p-6 space-y-4">
              {/* Step 1: Upload */}
              {importStep === 1 && (
                <div className="space-y-4">
                  <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={event => handleImportFile(event.target.files?.[0])} />
                  <div className="grid grid-cols-3 gap-3">
                    {[["Upload Excel",".xlsx (sắp hỗ trợ)",false],["Upload CSV",".csv",true],["Google Sheet","URL (sắp hỗ trợ)",false]].map(([label,sub,enabled]) => (
                      <button key={String(label)} disabled={!enabled} onClick={() => enabled && fileInputRef.current?.click()} className={`border-2 border-dashed rounded-2xl p-4 text-center transition-all group ${enabled ? "border-blue-200 hover:border-blue-400 hover:bg-blue-50/30" : "border-slate-100 opacity-45 cursor-not-allowed"}`}>
                        <FileSpreadsheet className="w-7 h-7 mx-auto mb-2 text-slate-300 group-hover:text-blue-500 transition-colors" />
                        <div className="text-sm font-bold text-slate-700">{label}</div>
                        <div className="text-xs text-slate-400 mt-0.5">{sub}</div>
                      </button>
                    ))}
                  </div>
                  <button className="w-full border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center hover:border-blue-400 hover:bg-blue-50/20 transition-all cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                    <Upload className="w-10 h-10 mx-auto mb-3 text-slate-300" />
                    <p className="font-semibold text-slate-600">Chọn file CSV từ máy</p>
                    <p className="text-xs text-slate-400 mt-1">Tối đa 50MB · Dòng đầu tiên là tên cột</p>
                  </button>
                  <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4">
                    <div className="text-xs font-bold text-slate-500 mb-2">Các cột cần có trong file:</div>
                    <div className="flex flex-wrap gap-2">
                      {["Tên DN *","MST *","Ngành","Địa chỉ","Người liên hệ","Điện thoại","Email"].map(f => (
                        <span key={f} className={`text-xs px-2 py-1 rounded-lg ${f.includes("*") ? "bg-red-50 text-red-600 border border-red-100 font-bold" : "bg-slate-100 text-slate-600"}`}>{f}</span>
                      ))}
                    </div>
                    <button onClick={downloadTemplate} className="text-xs text-blue-600 hover:underline mt-2 flex items-center gap-1">
                      <Download className="w-3 h-3" />Tải file template mẫu
                    </button>
                  </div>
                </div>
              )}

              {/* Step 2: Column Mapping */}
              {importStep === 2 && (
                <div className="space-y-4">
                  <p className="text-sm text-slate-500">Đã đọc <strong>{importRows.length} dòng</strong> từ file <strong>{importFileName}</strong>. Kiểm tra mapping:</p>
                  <div className="border border-slate-100 rounded-2xl overflow-x-auto">
                    <table className="w-full min-w-[480px] text-sm">
                      <thead><tr className="bg-slate-50 border-b border-slate-100 text-xs text-slate-500">
                        <th className="text-left px-4 py-2.5 font-medium">Cột trong file Excel</th>
                        <th className="text-left px-4 py-2.5 font-medium">→</th>
                        <th className="text-left px-4 py-2.5 font-medium">Trường hệ thống</th>
                        <th className="px-4 py-2.5 font-medium">Ví dụ</th>
                      </tr></thead>
                      <tbody className="divide-y divide-slate-50">
                        {COLUMN_MAPPING_SAMPLE.map((row, i) => (
                          <tr key={i} className="hover:bg-slate-50/50">
                            <td className="px-4 py-2.5 font-mono text-xs text-slate-700 bg-amber-50">{row.excel}</td>
                            <td className="px-4 py-2.5 text-slate-400">→</td>
                            <td className="px-4 py-2.5">
                              <select className="border border-slate-200 rounded-lg px-2 py-1 text-xs bg-white w-full">
                                <option value={row.system}>{row.system}</option>
                                <option>— Bỏ qua cột này —</option>
                              </select>
                            </td>
                            <td className="px-4 py-2.5 text-xs text-slate-400 font-mono">Bosch VN / 0301...</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setImportStep(1)}>← Quay lại</Button>
                    <Button className="flex-1 bg-blue-600 hover:bg-blue-500 rounded-xl" onClick={() => setImportStep(3)}>Kiểm tra dữ liệu →</Button>
                  </div>
                </div>
              )}

              {/* Step 3: Validation */}
              {importStep === 3 && (
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-3">
                    {[
                      ["Tổng dòng",String(importRows.length),"text-slate-800 bg-slate-50 border-slate-200"],
                      ["Hợp lệ",String(importRows.length - new Set(importErrors.map(e => e.row)).size),"text-emerald-700 bg-emerald-50 border-emerald-200"],
                      ["Lỗi",String(new Set(importErrors.map(e => e.row)).size),"text-red-700 bg-red-50 border-red-200"],
                    ].map(([l,v,c]) => (
                      <div key={l as string} className={`border rounded-2xl p-4 text-center ${c}`}>
                        <div className="text-2xl font-extrabold">{v}</div>
                        <div className="text-xs mt-0.5 opacity-70">{l}</div>
                      </div>
                    ))}
                  </div>
                  <div>
                    <div className="text-xs font-bold text-red-600 mb-2 flex items-center gap-1.5"><AlertCircle className="w-3.5 h-3.5" />Chi tiết lỗi ({importErrors.length})</div>
                    <div className="border border-red-100 rounded-2xl max-h-48 overflow-auto">
                      <table className="w-full text-xs">
                        <thead><tr className="bg-red-50 border-b border-red-100"><th className="text-left px-3 py-2 font-medium text-red-700">Dòng</th><th className="text-left px-3 py-2 font-medium text-red-700">Cột</th><th className="text-left px-3 py-2 font-medium text-red-700">Lỗi</th></tr></thead>
                        <tbody className="divide-y divide-red-50">
                          {(importErrors.length ? importErrors : []).map((e, i) => (
                            <tr key={i} className="hover:bg-red-50/50">
                              <td className="px-3 py-2 font-mono text-red-600">{e.row}</td>
                              <td className="px-3 py-2 font-mono text-slate-500">{e.field}</td>
                              <td className="px-3 py-2 text-slate-600">{e.msg}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {importErrors.length === 0 && <div className="text-sm text-emerald-600 py-3">Toàn bộ dữ liệu hợp lệ và sẵn sàng nhập.</div>}
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setImportStep(2)}>← Quay lại</Button>
                    <Button className="flex-1 bg-blue-600 hover:bg-blue-500 rounded-xl" onClick={() => setImportStep(4)}>Tiếp tục (bỏ qua lỗi) →</Button>
                  </div>
                </div>
              )}

              {/* Step 4: Duplicate Check */}
              {importStep === 4 && (
                <div className="space-y-4">
                  <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
                    <div className="font-bold text-amber-800 mb-1 flex items-center gap-1.5"><AlertCircle className="w-4 h-4" />Phát hiện 43 bản ghi trùng lặp</div>
                    <div className="text-xs text-amber-700">Rule kiểm tra: ưu tiên <strong>MST</strong> → nếu không có MST: Tên + SĐT</div>
                  </div>
                  <div>
                    <div className="text-sm font-bold text-slate-700 mb-2">Cách xử lý khi trùng:</div>
                    <div className="space-y-2">
                      {[
                        ["skip",   "⏭ Bỏ qua nếu trùng",   "Giữ nguyên dữ liệu cũ, không cập nhật"],
                        ["update", "✏️ Cập nhật nếu trùng", "Ghi đè dữ liệu mới lên bản ghi cũ (khuyến nghị)"],
                      ].map(([val, label, desc]) => (
                        <label key={val as string} className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${dupRule === val ? "border-blue-300 bg-blue-50" : "border-slate-100 hover:bg-slate-50"}`}>
                          <input type="radio" name="dup" value={val as string} checked={dupRule === val} onChange={() => setDupRule(val as any)} className="mt-0.5 accent-blue-600" />
                          <div>
                            <div className="font-semibold text-sm text-slate-800">{label}</div>
                            <div className="text-xs text-slate-500">{desc}</div>
                          </div>
                        </label>
                      ))}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setImportStep(3)}>← Quay lại</Button>
                    <Button className="flex-1 bg-blue-600 hover:bg-blue-500 rounded-xl" onClick={runImport}>Bắt đầu Import →</Button>
                  </div>
                </div>
              )}

              {/* Step 5: Importing progress */}
              {importStep === 5 && (
                <div className="text-center py-4 space-y-5">
                  {!importDone ? (
                    <>
                      <div className="relative w-24 h-24 mx-auto">
                        <svg className="w-24 h-24 -rotate-90" viewBox="0 0 36 36">
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#e2e8f0" strokeWidth="3" />
                          <circle cx="18" cy="18" r="15.9" fill="none" stroke="#2563eb" strokeWidth="3"
                            strokeDasharray={`${importProgress} 100`} strokeLinecap="round" className="transition-all duration-300" />
                        </svg>
                        <div className="absolute inset-0 flex items-center justify-center text-lg font-extrabold text-blue-600">{importProgress}%</div>
                      </div>
                      <div>
                        <div className="font-bold text-slate-700">Đang import...</div>
                         <div className="text-sm text-slate-400">{Math.round(importProgress * Math.max(importRows.length - new Set(importErrors.map(e => e.row)).size, 1) / 100)} / {importRows.length - new Set(importErrors.map(e => e.row)).size} doanh nghiệp</div>
                      </div>
                    </>
                  ) : (
                    <>
                      <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto">
                        <CheckCircle className="w-8 h-8 text-emerald-500" />
                      </div>
                      <div>
                        <div className="font-extrabold text-xl text-slate-800 mb-1">Import hoàn tất!</div>
                        <div className="grid grid-cols-2 gap-3 max-w-xs mx-auto">
                          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3 text-center">
                             <div className="text-2xl font-extrabold text-emerald-600">{importSuccess}</div>
                            <div className="text-xs text-emerald-500">Thành công</div>
                          </div>
                          <div className="bg-red-50 border border-red-100 rounded-xl p-3 text-center">
                             <div className="text-2xl font-extrabold text-red-600">{importRows.length - importSuccess}</div>
                            <div className="text-xs text-red-500">Thất bại</div>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-3 justify-center">
                        <Button variant="outline" className="rounded-xl gap-1.5"><Download className="w-4 h-4" />Tải báo cáo</Button>
                        <Button className="bg-blue-600 hover:bg-blue-500 rounded-xl" onClick={() => setShowImport(false)}>Đóng</Button>
                      </div>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════
          EXPORT MODAL
      ══════════════════════════════════════════════════════ */}
      {showExport && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowExport(false)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">Export Doanh nghiệp</h2>
                <p className="text-sm text-slate-400 mt-0.5">Xuất dữ liệu phân tích đầy đủ</p>
              </div>
              <button onClick={() => setShowExport(false)} className="p-2 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="p-6 space-y-5">

              {/* Scope */}
              <div>
                <div className="text-sm font-bold text-slate-700 mb-2">Phạm vi xuất</div>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    ["filtered", `Theo bộ lọc hiện tại (${filtered.length})`, "Ngành/Tỉnh đang chọn"],
                    ["selected", `Đã chọn (${checkedIds.size})`,             checkedIds.size === 0 ? "Chưa chọn DN nào" : "Checkbox đã tick"],
                    ["all",      `Tất cả (${companies.length})`,             "Toàn bộ dữ liệu"],
                  ].map(([val, label, sub]) => (
                    <label key={val as string} className={`border rounded-xl p-3 cursor-pointer text-center transition-all ${exportScope === val ? "border-blue-400 bg-blue-50" : "border-slate-100 hover:bg-slate-50"} ${val === "selected" && checkedIds.size === 0 ? "opacity-40 cursor-not-allowed" : ""}`}>
                      <input type="radio" name="scope" value={val as string} className="sr-only" checked={exportScope === val}
                        onChange={() => val !== "selected" || checkedIds.size > 0 ? setExportScope(val as any) : null} />
                      <div className="font-bold text-sm text-slate-800">{label}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{sub}</div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Fields */}
              <div>
                <div className="flex items-center justify-between mb-2">
                  <div className="text-sm font-bold text-slate-700">Chọn trường xuất ({exportFields.size}/{EXPORT_FIELDS.length})</div>
                  <div className="flex gap-2">
                    <button className="text-xs text-blue-600 hover:underline" onClick={() => setExportFields(new Set(EXPORT_FIELDS.map(f => f.key)))}>Chọn tất cả</button>
                    <button className="text-xs text-slate-400 hover:underline" onClick={() => setExportFields(new Set(EXPORT_FIELDS.filter(f=>f.default).map(f=>f.key)))}>Mặc định</button>
                  </div>
                </div>
                <div className="border border-slate-100 rounded-2xl overflow-hidden max-h-56 overflow-y-auto">
                  <div className="divide-y divide-slate-50">
                    {EXPORT_FIELDS.map(f => (
                      <label key={f.key} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 cursor-pointer">
                        <input type="checkbox" checked={exportFields.has(f.key)} className="w-4 h-4 accent-blue-600"
                          onChange={() => {
                            const n = new Set(exportFields);
                            n.has(f.key) ? n.delete(f.key) : n.add(f.key);
                            setExportFields(n);
                          }} />
                        <span className="text-sm text-slate-700">{f.label}</span>
                        {f.default && <span className="text-xs text-slate-300 ml-auto">mặc định</span>}
                      </label>
                    ))}
                  </div>
                </div>
              </div>

              {/* Format + Limit */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm font-bold text-slate-700 mb-2">Định dạng</div>
                  <div className="flex gap-2">
                    {[
                      ["excel","Excel","FileSpreadsheet"],
                      ["csv","CSV","FileText"],
                      ["json","JSON","FileJson"],
                    ].map(([val, label]) => (
                      <button key={val} onClick={() => setExportFormat(val as any)}
                        className={`flex-1 py-2 rounded-xl text-xs font-bold border transition-all ${exportFormat === val ? "border-blue-400 bg-blue-50 text-blue-700" : "border-slate-100 text-slate-500 hover:bg-slate-50"}`}>
                        {label}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="text-sm font-bold text-slate-700 mb-2">Giới hạn số dòng</div>
                  <select className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white"
                    value={exportLimit} onChange={e => setExportLimit(e.target.value)}>
                    {["100","500","1.000","5.000","10.000","tất cả"].map(v => <option key={v} value={v}>{v}</option>)}
                  </select>
                </div>
              </div>

              <Button className="w-full bg-blue-600 hover:bg-blue-500 rounded-xl gap-2 h-11" onClick={runExport}>
                <Download className="w-4 h-4" />Xuất {exportFields.size} trường · {exportFormat.toUpperCase()}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════
          IMPORT HISTORY MODAL
      ══════════════════════════════════════════════════════ */}
      {showHistory && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowHistory(false)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90dvh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">Lịch sử Import</h2>
                <p className="text-sm text-slate-400 mt-0.5">Toàn bộ lần import dữ liệu doanh nghiệp</p>
              </div>
              <button onClick={() => setShowHistory(false)} className="p-2 hover:bg-slate-100 rounded-xl"><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="p-6">
              <div className="border border-slate-100 rounded-2xl overflow-x-auto">
                <table className="w-full min-w-[600px] text-sm">
                  <thead><tr className="bg-slate-50 border-b border-slate-100 text-xs text-slate-500">
                    <th className="text-left px-4 py-2.5 font-medium">Thời gian</th>
                    <th className="text-left px-4 py-2.5 font-medium">Người import</th>
                    <th className="text-left px-4 py-2.5 font-medium">File</th>
                    <th className="text-left px-4 py-2.5 font-medium">Tổng</th>
                    <th className="text-left px-4 py-2.5 font-medium">OK</th>
                    <th className="text-left px-4 py-2.5 font-medium">Lỗi</th>
                    <th className="px-4 py-2.5 font-medium">Báo cáo</th>
                  </tr></thead>
                  <tbody className="divide-y divide-slate-50">
                    {IMPORT_HISTORY.map(h => (
                      <tr key={h.id} className="hover:bg-slate-50/50">
                        <td className="px-4 py-3 text-xs text-slate-500 font-mono">{h.date}</td>
                        <td className="px-4 py-3 text-xs font-medium text-slate-700">{h.user}</td>
                        <td className="px-4 py-3 text-xs text-blue-600 font-mono">{h.file}</td>
                        <td className="px-4 py-3 text-xs font-bold text-slate-700">{h.total.toLocaleString("vi-VN")}</td>
                        <td className="px-4 py-3 text-xs font-bold text-emerald-600">{h.success.toLocaleString("vi-VN")}</td>
                        <td className="px-4 py-3 text-xs font-bold text-red-500">{h.failed}</td>
                        <td className="px-4 py-3 text-center">
                          <button className="p-1.5 hover:bg-slate-100 rounded-lg" onClick={() => toast({ title: `Đang tải báo cáo: ${h.file}` })}>
                            <Download className="w-3.5 h-3.5 text-slate-400" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════
          IMPORT CONTACTS MODAL (simple)
      ══════════════════════════════════════════════════════ */}
      {showImportContacts && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowImportContacts(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-800">Import Danh sách HR/Contacts</h2>
              <button onClick={() => setShowImportContacts(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <p className="text-sm text-slate-500 mb-4">Upload file Excel chứa danh sách người liên hệ HR của các doanh nghiệp. Hệ thống tự động match theo MST hoặc tên công ty.</p>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 mb-4 text-xs text-slate-500">
              <div className="font-bold mb-1">Cột cần có:</div>
              <div className="flex flex-wrap gap-1">
                {["MST / Tên DN *","Tên liên hệ *","Chức vụ","SĐT *","Email","Zalo","LinkedIn","Loại (HR/CEO/...)"].map(f => (
                  <span key={f} className={`px-2 py-0.5 rounded-lg ${f.includes("*") ? "bg-red-50 text-red-600 border border-red-100 font-bold" : "bg-white border border-slate-200"}`}>{f}</span>
                ))}
              </div>
            </div>
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center mb-4 hover:border-teal-400 cursor-pointer transition-all">
              <Upload className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="text-sm text-slate-500">Kéo file vào đây hoặc <span className="text-teal-600 font-medium">chọn file</span></p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setShowImportContacts(false)}>Huỷ</Button>
              <Button className="flex-1 bg-teal-600 hover:bg-teal-500 rounded-xl" onClick={() => { setShowImportContacts(false); toast({ title: "✅ Import 1.240 contacts thành công" }); }}>Import</Button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════
          IMPORT COMPANY-SCHOOL RELATIONS
      ══════════════════════════════════════════════════════ */}
      {showImportRelations && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowImportRelations(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-800">Import Quan hệ Trường ↔ DN</h2>
              <button onClick={() => setShowImportRelations(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="bg-violet-50 border border-violet-100 rounded-xl p-3 mb-4 text-xs text-violet-700">
              <div className="font-bold mb-1">💡 Tài sản dữ liệu chiến lược</div>
              Quan hệ trường↔doanh nghiệp (MOU, Internship, Company Tour, Career Fair) là lợi thế cạnh tranh dài hạn của CareerConnect.
            </div>
            <div className="bg-slate-50 border border-slate-100 rounded-xl p-3 mb-4 text-xs text-slate-500">
              <div className="font-bold mb-1">Cột cần có:</div>
              <div className="flex flex-wrap gap-1">
                {["MST DN *","Mã trường *","Loại hợp tác *","Ngày ký","Ngày hết hạn","Người phụ trách DN","Người phụ trách trường","Ghi chú"].map(f => (
                  <span key={f} className={`px-2 py-0.5 rounded-lg ${f.includes("*") ? "bg-red-50 text-red-600 border border-red-100 font-bold" : "bg-white border border-slate-200"}`}>{f}</span>
                ))}
              </div>
            </div>
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center mb-4 hover:border-violet-400 cursor-pointer transition-all">
              <Link2 className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="text-sm text-slate-500">Kéo file vào đây hoặc <span className="text-violet-600 font-medium">chọn file</span></p>
            </div>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setShowImportRelations(false)}>Huỷ</Button>
              <Button className="flex-1 bg-violet-600 hover:bg-violet-500 rounded-xl" onClick={() => { setShowImportRelations(false); toast({ title: "✅ Import 380 quan hệ Trường↔DN thành công" }); }}>Import</Button>
            </div>
          </div>
        </div>
      )}

      {/* ══════════════════════════════════════════════════════
          THÊM DOANH NGHIỆP MODAL
      ══════════════════════════════════════════════════════ */}
      {showAddCompany && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowAddCompany(false)}>
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto" onClick={e => e.stopPropagation()}>
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white rounded-t-3xl z-10">
              <div>
                <h2 className="text-xl font-extrabold text-slate-800">Thêm doanh nghiệp mới</h2>
                <p className="text-sm text-slate-400 mt-0.5">Điền thông tin để đăng ký doanh nghiệp vào hệ thống</p>
              </div>
              <button onClick={() => setShowAddCompany(false)} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-6 space-y-6">
              {/* Thông tin cơ bản */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center">1</div>
                  <h3 className="font-bold text-slate-700">Thông tin cơ bản</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="md:col-span-2">
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Tên công ty <span className="text-red-500">*</span></label>
                    <Input value={addForm.name} onChange={e => setAddForm(f => ({ ...f, name: e.target.value }))} placeholder="VD: Bosch Vietnam Co., Ltd." className="rounded-xl" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Tên viết tắt</label>
                    <Input value={addForm.short} onChange={e => setAddForm(f => ({ ...f, short: e.target.value }))} placeholder="VD: BOSCH" className="rounded-xl" maxLength={6} />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Mã số thuế <span className="text-red-500">*</span></label>
                    <Input value={addForm.taxCode} onChange={e => setAddForm(f => ({ ...f, taxCode: e.target.value }))} placeholder="VD: 0304105699" className="rounded-xl font-mono" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Ngành chính <span className="text-red-500">*</span></label>
                    <select value={addForm.industry} onChange={e => setAddForm(f => ({ ...f, industry: e.target.value }))} className="w-full border border-input rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                      {[...new Set([addForm.industry, ...industryLabels])].filter(Boolean).map(i => <option key={i} value={i}>{i}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Lĩnh vực chi tiết</label>
                    <Input value={addForm.subIndustry} onChange={e => setAddForm(f => ({ ...f, subIndustry: e.target.value }))} placeholder="VD: Sản xuất linh kiện ô tô" className="rounded-xl" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Quy mô nhân sự</label>
                    <select value={addForm.sizeRange} onChange={e => setAddForm(f => ({ ...f, sizeRange: e.target.value }))} className="w-full border border-input rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                      {SIZE_OPTS.filter(s => s !== "Tất cả").map(s => <option key={s} value={s}>{s} nhân viên</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Năm thành lập</label>
                    <Input value={addForm.yearEstablished} onChange={e => setAddForm(f => ({ ...f, yearEstablished: e.target.value }))} placeholder="VD: 2005" className="rounded-xl" type="number" min={1900} max={2026} />
                  </div>
                </div>
              </div>

              {/* Địa chỉ & website */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center">2</div>
                  <h3 className="font-bold text-slate-700">Địa chỉ & Website</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Tỉnh / Thành phố <span className="text-red-500">*</span></label>
                    <select value={addForm.province} onChange={e => setAddForm(f => ({ ...f, province: e.target.value }))} className="w-full border border-input rounded-xl px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-500">
                      {PROVINCES.filter(p => p !== "Tất cả").map(p => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Website</label>
                    <Input value={addForm.website} onChange={e => setAddForm(f => ({ ...f, website: e.target.value }))} placeholder="VD: bosch.com.vn" className="rounded-xl" />
                  </div>
                  <div className="md:col-span-2">
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Địa chỉ trụ sở</label>
                    <Input value={addForm.headquarter} onChange={e => setAddForm(f => ({ ...f, headquarter: e.target.value }))} placeholder="VD: Lô I-3A, đường D1, KCX Tân Thuận, Q.7, TP.HCM" className="rounded-xl" />
                  </div>
                </div>
              </div>

              {/* Liên hệ HR */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center">3</div>
                  <h3 className="font-bold text-slate-700">Người liên hệ HR</h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Họ và tên</label>
                    <Input value={addForm.contactName} onChange={e => setAddForm(f => ({ ...f, contactName: e.target.value }))} placeholder="VD: Nguyễn Thị Lan" className="rounded-xl" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Email</label>
                    <Input value={addForm.contactEmail} onChange={e => setAddForm(f => ({ ...f, contactEmail: e.target.value }))} placeholder="hr@company.com" className="rounded-xl" type="email" />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-500 mb-1 block">Số điện thoại</label>
                    <Input value={addForm.contactPhone} onChange={e => setAddForm(f => ({ ...f, contactPhone: e.target.value }))} placeholder="0912 345 678" className="rounded-xl" />
                  </div>
                </div>
              </div>

              {/* Gói dịch vụ */}
              <div>
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-bold flex items-center justify-center">4</div>
                  <h3 className="font-bold text-slate-700">Gói dịch vụ</h3>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { val:"Enterprise",   label:"Enterprise",   desc:"Toàn bộ tính năng, SLA cao", color:"border-red-300 bg-red-50 text-red-700" },
                    { val:"Professional", label:"Professional", desc:"Phù hợp doanh nghiệp vừa",    color:"border-blue-300 bg-blue-50 text-blue-700" },
                    { val:"Basic",        label:"Basic",        desc:"Gói cơ bản, đăng tin & CV",   color:"border-slate-300 bg-slate-50 text-slate-700" },
                  ].map(({ val, label, desc, color }) => (
                    <label key={val} className={`border-2 rounded-2xl p-3 cursor-pointer text-center transition-all ${addForm.plan === val ? color : "border-slate-100 hover:bg-slate-50"}`}>
                      <input type="radio" name="plan" value={val} className="sr-only" checked={addForm.plan === val} onChange={() => setAddForm(f => ({ ...f, plan: val }))} />
                      <div className="font-extrabold text-sm">{label}</div>
                      <div className="text-xs opacity-70 mt-0.5">{desc}</div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-2">
                <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setShowAddCompany(false)}>Huỷ</Button>
                <Button className="flex-1 bg-blue-600 hover:bg-blue-500 rounded-xl gap-2" onClick={submitAddCompany}>
                  <Plus className="w-4 h-4" />Tạo doanh nghiệp
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}

    </SuperAdminLayout>
  );
}
