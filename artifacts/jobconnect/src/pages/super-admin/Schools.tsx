import { useQueryClient } from "@tanstack/react-query";
import { useRef, useState } from "react";
import {
  getListSchoolsQueryKey,
  useCreateSchool,
  useListSchools,
  useUpdateSchool,
} from "@workspace/api-client-react";
import type { School as SchoolRecord } from "@workspace/api-client-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import ImageInput, { isImageAddress } from "@/components/ImageInput";
import BrandAvatar from "@/components/public/BrandAvatar";
import { CompanyCover } from "@/pages/Companies";
import SchoolBreakdown from "@/components/schools/SchoolBreakdown";
import SchoolFilterSelects from "@/components/schools/SchoolFilterSelects";
import { NO_FILTER, filterSchools, levelOf } from "@/lib/school-classification";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  School, Search, Plus, Edit, Eye, Users, GraduationCap, Building2,
  CheckCircle, Clock, TrendingUp, Download, ChevronLeft, ChevronRight, Globe, MapPin,
  Phone, Mail, MessageCircle, Linkedin, Calendar, Activity, Target,
  BookOpen, Award, Star, User, UserCheck, Upload, X, AlertCircle, FileSpreadsheet,
} from "lucide-react";

type SchoolImportRow = {
  name: string;
  code: string;
  type: string;
  province: string;
  website: string;
  studentCount: string;
  description: string;
};

type SchoolEditForm = {
  name: string; code: string; region: string; taxCode: string; province: string;
  address: string; website: string; type: string; ownership: string; trainingField: string;
  establishedYear: string; studentCount: string; studentCountNote: string;
  contactName: string; contactPhone: string; faculties: string;
  businessPartnerships: string; description: string; logo: string; coverImage: string;
};
type SchoolDetailTab = "profile" | "contacts" | "faculties" | "majors" | "partnerships" | "crm";

const emptyEditForm: SchoolEditForm = {
  name: "", code: "", region: "", taxCode: "", province: "", address: "",
  website: "", type: "", ownership: "", trainingField: "", establishedYear: "", studentCount: "",
  studentCountNote: "", contactName: "", contactPhone: "", faculties: "",
  businessPartnerships: "", description: "", logo: "", coverImage: "",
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

function downloadCsv(content: string, fileName: string) {
  const url = URL.createObjectURL(new Blob(["\uFEFF" + content], { type: "text/csv;charset=utf-8" }));
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();
  URL.revokeObjectURL(url);
}

function apiErrorMessage(error: unknown) {
  if (!(error instanceof Error)) return "Vui lòng thử lại sau.";
  const status = "status" in error ? (error as Error & { status?: number }).status : undefined;
  if (status === 401) return "Cần đăng nhập để thực hiện thao tác này. " + error.message;
  if (status === 403) return "Bạn không có quyền thực hiện thao tác này. " + error.message;
  return error.message;
}

function getInitialSearch() {
  const params = new URLSearchParams(window.location.search);
  return params.get("q")?.trim() || params.get("search")?.trim() || "";
}

const CONTACT_TYPE_CFG: Record<string, { label: string; color: string }> = {
  CONTACT:        { label: "Liên hệ",          color: "bg-slate-100 text-slate-700" },
  RECTOR:          { label: "Hiệu trưởng",       color: "bg-red-100 text-red-700" },
  VICE_RECTOR:     { label: "Phó Hiệu trưởng",   color: "bg-orange-100 text-orange-700" },
  CAREER_CENTER:   { label: "Career Center",      color: "bg-teal-100 text-teal-700" },
  TRAINING_OFFICE: { label: "Phòng Đào tạo",      color: "bg-blue-100 text-blue-700" },
  DEAN:            { label: "Trưởng khoa",        color: "bg-violet-100 text-violet-700" },
  LECTURER:        { label: "Giảng viên",         color: "bg-slate-100 text-slate-600" },
};

const CRM_TYPE_CFG: Record<string, { icon: string; color: string }> = {
  COMPANY_TOUR: { icon: "🏭", color: "text-teal-700" },
  CAREER_FAIR:  { icon: "🎪", color: "text-violet-700" },
  MOU:          { icon: "📝", color: "text-blue-700" },
  MEETING:      { icon: "🤝", color: "text-amber-700" },
  EMAIL:        { icon: "📧", color: "text-slate-600" },
  INTERNSHIP:   { icon: "💼", color: "text-emerald-700" },
};

const SCHOOLS = [
  {
    id: "s-001",
    name: "ĐH Bách Khoa Hà Nội",
    short: "HUST",
    code: "HUST",
    type: "Đại học công lập",
    publicPrivate: "Công lập",
    taxCode: "0100109790",
    website: "hust.edu.vn",
    logo: "",
    description: "Đại học Bách khoa Hà Nội là trường đại học kỹ thuật hàng đầu Việt Nam, thành lập năm 1956, đào tạo hơn 28,000 sinh viên trong các lĩnh vực kỹ thuật và công nghệ.",
    yearEstablished: 1956,
    studentCount: 28000,
    province: "Hà Nội",
    district: "Hai Bà Trưng",
    address: "Số 1 Đại Cồ Việt, Hai Bà Trưng, Hà Nội",
    status: "active",
    plan: "Enterprise",
    since: "01/2025",
    employers: 120,
    internships: 245,
    jobs: 180,
    contacts: [
      { type: "RECTOR", name: "GS.TS Huỳnh Quyết Thắng", position: "Hiệu trưởng", department: "Ban Giám hiệu", phone: "024.3869.4242", email: "rector@hust.edu.vn", zalo: "", linkedin: "", isPrimary: false },
      { type: "CAREER_CENTER", name: "TS. Nguyễn Văn Anh", position: "Giám đốc Career Center", department: "Trung tâm Quan hệ DN", phone: "024.3869.4300", email: "careers@hust.edu.vn", zalo: "0912345678", linkedin: "linkedin.com/in/nvananh", isPrimary: true },
      { type: "TRAINING_OFFICE", name: "PGS.TS Phạm Minh Tuấn", position: "Trưởng phòng Đào tạo", department: "Phòng Đào tạo", phone: "024.3869.4201", email: "training@hust.edu.vn", zalo: "0923456789", linkedin: "", isPrimary: false },
    ],
    faculties: [
      { name: "Khoa CNTT", code: "IT", head: "PGS.TS Trần Thị Lan", email: "it@hust.edu.vn", majorCount: 4 },
      { name: "Khoa Điện tử", code: "EE", head: "PGS.TS Nguyễn Văn Bình", email: "ee@hust.edu.vn", majorCount: 3 },
      { name: "Khoa Cơ khí", code: "ME", head: "GS.TS Lê Thanh Sơn", email: "me@hust.edu.vn", majorCount: 5 },
      { name: "Khoa Tự động hóa", code: "AUTO", head: "PGS.TS Phạm Quang Dũng", email: "auto@hust.edu.vn", majorCount: 3 },
      { name: "Khoa Kinh tế Kỹ thuật", code: "EEM", head: "TS. Hoàng Thị Mai", email: "eem@hust.edu.vn", majorCount: 2 },
    ],
    majors: [
      { faculty: "Khoa CNTT", name: "Công nghệ Thông tin", code: "IT" },
      { faculty: "Khoa CNTT", name: "Khoa học Máy tính", code: "CS" },
      { faculty: "Khoa CNTT", name: "Kỹ thuật Phần mềm", code: "SE" },
      { faculty: "Khoa CNTT", name: "Hệ thống Thông tin", code: "IS" },
      { faculty: "Khoa Điện tử", name: "Điện tử Viễn thông", code: "ETE" },
      { faculty: "Khoa Điện tử", name: "Kỹ thuật Điện", code: "EE" },
      { faculty: "Khoa Cơ khí", name: "Cơ khí Chế tạo máy", code: "ME" },
      { faculty: "Khoa Cơ khí", name: "Cơ điện tử", code: "MEC" },
      { faculty: "Khoa Tự động hóa", name: "Tự động hóa", code: "AUTO" },
      { faculty: "Khoa Tự động hóa", name: "Điều khiển & Tự động hóa", code: "CTRL" },
    ],
    partnerships: [
      { company: "FPT Software", type: "MOU + Internship", since: "2020", status: "active" },
      { company: "Bosch Vietnam", type: "Internship", since: "2019", status: "active" },
      { company: "VinAI Research", type: "Research", since: "2020", status: "active" },
      { company: "Samsung Electronics", type: "Scholarship", since: "2021", status: "active" },
    ],
    crmHistory: [
      { date: "06/2026", type: "COMPANY_TOUR", label: "FPT AI Innovation Day – 25 SV HUST tham gia" },
      { date: "04/2026", type: "CAREER_FAIR", label: "HUST Career Fair 2026 – 85 doanh nghiệp" },
      { date: "01/2026", type: "MOU", label: "Ký kết MOU với Bosch Vietnam 2026–2028" },
      { date: "11/2025", type: "MEETING", label: "Meeting với FPT Software – kế hoạch thực tập 2026" },
    ],
  },
  {
    id: "s-002",
    name: "ĐH Quốc gia TP.HCM",
    short: "VNU-HCM",
    code: "VNUHCM",
    type: "Đại học quốc gia",
    publicPrivate: "Công lập",
    taxCode: "0305810481",
    website: "vnuhcm.edu.vn",
    logo: "",
    description: "ĐH Quốc gia TP.HCM là hệ thống đại học lớn nhất tại TP.HCM với nhiều trường thành viên, đào tạo hơn 55,000 sinh viên các cấp.",
    yearEstablished: 1995,
    studentCount: 55000,
    province: "TP.HCM",
    district: "Thủ Đức",
    address: "Phường Linh Trung, TP. Thủ Đức, TP.HCM",
    status: "active",
    plan: "Enterprise",
    since: "03/2025",
    employers: 200,
    internships: 420,
    jobs: 310,
    contacts: [
      { type: "RECTOR", name: "GS.TS Vũ Hải Quân", position: "Giám đốc", department: "Ban Giám đốc", phone: "028.3724.6666", email: "rector@vnuhcm.edu.vn", zalo: "", linkedin: "", isPrimary: false },
      { type: "CAREER_CENTER", name: "ThS. Nguyễn Thị Hồng", position: "Trưởng phòng Công tác SV", department: "CTSV", phone: "028.3724.6700", email: "ctsv@vnuhcm.edu.vn", zalo: "0901234567", linkedin: "", isPrimary: true },
    ],
    faculties: [
      { name: "Trường ĐH CNTT", code: "UIT", head: "PGS.TS Nguyễn Tấn Trần Minh Khang", email: "uit@vnuhcm.edu.vn", majorCount: 5 },
      { name: "Trường ĐH Bách Khoa", code: "HCMUT", head: "GS.TS Nguyễn Tiến Thịnh", email: "bk@vnuhcm.edu.vn", majorCount: 15 },
      { name: "Trường ĐH Kinh tế-Luật", code: "UEL", head: "PGS.TS Trần Thị Bích", email: "uel@vnuhcm.edu.vn", majorCount: 8 },
    ],
    majors: [
      { faculty: "Trường ĐH CNTT", name: "Công nghệ Thông tin", code: "IT" },
      { faculty: "Trường ĐH CNTT", name: "Khoa học Máy tính", code: "CS" },
      { faculty: "Trường ĐH Bách Khoa", name: "Cơ khí", code: "ME" },
      { faculty: "Trường ĐH Bách Khoa", name: "Điện – Điện tử", code: "EE" },
    ],
    partnerships: [
      { company: "Shopee Vietnam", type: "Internship", since: "2019", status: "active" },
      { company: "VNG Corporation", type: "MOU + Internship", since: "2018", status: "active" },
    ],
    crmHistory: [
      { date: "05/2026", type: "CAREER_FAIR", label: "VNU-HCM Career Day – 120 doanh nghiệp tham gia" },
      { date: "03/2026", type: "INTERNSHIP", label: "Gửi 200 SV thực tập tại các DN đối tác" },
    ],
  },
  { id:"s-003", name:"ĐH FPT", short:"FPTU", code:"FPTU", type:"Đại học tư thục", publicPrivate:"Tư thục", taxCode:"0102725744", website:"fpt.edu.vn", logo:"", description:"Đại học FPT là trường đại học tư thục hàng đầu Việt Nam với chương trình đào tạo CNTT theo chuẩn quốc tế.", yearEstablished:2006, studentCount:18000, province:"Hà Nội", district:"Thạch Thất", address:"Khu CNC Hòa Lạc, Thạch Thất, Hà Nội", status:"active", plan:"Professional", since:"06/2025", employers:85, internships:380, jobs:250, contacts:[{type:"CAREER_CENTER",name:"ThS. Phan Thị Lan",position:"Giám đốc Career",department:"Career Center",phone:"024.7300.5588",email:"career@fpt.edu.vn",zalo:"0934567890",linkedin:"",isPrimary:true}], faculties:[{name:"Khoa CNTT",code:"IT",head:"TS. Lê Minh Đức",email:"it@fpt.edu.vn",majorCount:3},{name:"Khoa Kinh tế",code:"BBA",head:"ThS. Trần Thị Hà",email:"bba@fpt.edu.vn",majorCount:2}], majors:[{faculty:"Khoa CNTT",name:"Kỹ thuật Phần mềm",code:"SE"},{faculty:"Khoa CNTT",name:"AI & Data Science",code:"AI"}], partnerships:[{company:"FPT Software",type:"Strategic",since:"2006",status:"active"},{company:"Techcombank",type:"Internship",since:"2022",status:"active"}], crmHistory:[{date:"04/2026",type:"CAREER_FAIR",label:"FPT University Career Day 2026"}] },
  { id:"s-004", name:"ĐH Kinh tế Quốc dân", short:"NEU", code:"NEU", type:"Đại học công lập", publicPrivate:"Công lập", taxCode:"0100230434", website:"neu.edu.vn", logo:"", description:"ĐH Kinh tế Quốc dân là trường đại học kinh tế hàng đầu Việt Nam, đào tạo các chuyên ngành kinh tế, quản trị kinh doanh, tài chính.", yearEstablished:1956, studentCount:32000, province:"Hà Nội", district:"Hai Bà Trưng", address:"207 Giải Phóng, Đồng Tâm, Hai Bà Trưng, Hà Nội", status:"active", plan:"Professional", since:"04/2025", employers:95, internships:180, jobs:140, contacts:[{type:"CAREER_CENTER",name:"ThS. Nguyễn Lê Minh",position:"Trưởng ban Quan hệ DN",department:"QHDN",phone:"024.3869.3535",email:"qhdn@neu.edu.vn",zalo:"0945678901",linkedin:"",isPrimary:true}], faculties:[{name:"Khoa Tài chính",code:"FIN",head:"PGS.TS Trần Văn Dũng",email:"finance@neu.edu.vn",majorCount:3},{name:"Khoa Kế toán",code:"ACCT",head:"PGS.TS Nguyễn Thị Bình",email:"acct@neu.edu.vn",majorCount:2}], majors:[{faculty:"Khoa Tài chính",name:"Tài chính – Ngân hàng",code:"FIN"},{faculty:"Khoa Kế toán",name:"Kế toán",code:"ACCT"}], partnerships:[{company:"Techcombank",type:"MOU + Internship",since:"2020",status:"active"},{company:"KPMG Việt Nam",type:"Internship",since:"2021",status:"active"}], crmHistory:[{date:"03/2026",type:"CAREER_FAIR",label:"NEU Finance Career Fair 2026"}] },
  { id:"s-005", name:"ĐH Đà Nẵng", short:"DUT", code:"UD", type:"Đại học vùng", publicPrivate:"Công lập", taxCode:"0400101678", website:"udn.vn", logo:"", description:"Đại học Đà Nẵng là trường đại học trọng điểm quốc gia khu vực miền Trung.", yearEstablished:1975, studentCount:22000, province:"Đà Nẵng", district:"Thanh Khê", address:"41 Lê Duẩn, Thanh Khê, Đà Nẵng", status:"active", plan:"Basic", since:"09/2025", employers:60, internships:120, jobs:90, contacts:[{type:"CAREER_CENTER",name:"ThS. Huỳnh Văn Sơn",position:"Trưởng ban QHDN",department:"QHDN",phone:"0236.3821.955",email:"qhdn@udn.vn",zalo:"0956789012",linkedin:"",isPrimary:true}], faculties:[{name:"Khoa CNTT",code:"IT",head:"TS. Lê Thị Hương",email:"it@udn.vn",majorCount:2}], majors:[{faculty:"Khoa CNTT",name:"Công nghệ Thông tin",code:"IT"}], partnerships:[], crmHistory:[] },
  { id:"s-006", name:"ĐH Cần Thơ", short:"CTU", code:"CTU", type:"Đại học vùng", publicPrivate:"Công lập", taxCode:"1800101134", website:"ctu.edu.vn", logo:"", description:"Đại học Cần Thơ là trường đại học trọng điểm quốc gia khu vực đồng bằng sông Cửu Long.", yearEstablished:1966, studentCount:45000, province:"Cần Thơ", district:"Ninh Kiều", address:"Khu II, đường 3/2, Ninh Kiều, Cần Thơ", status:"pending", plan:"Basic", since:"11/2025", employers:70, internships:0, jobs:0, contacts:[{type:"CAREER_CENTER",name:"ThS. Phan Thanh Long",position:"Trưởng phòng CTSV",department:"CTSV",phone:"0292.3872.728",email:"ctsv@ctu.edu.vn",zalo:"0967890123",linkedin:"",isPrimary:true}], faculties:[{name:"Khoa CNTT",code:"IT",head:"TS. Nguyễn Văn Hùng",email:"it@ctu.edu.vn",majorCount:2}], majors:[{faculty:"Khoa CNTT",name:"Công nghệ Thông tin",code:"IT"}], partnerships:[], crmHistory:[] },
];

type DisplaySchoolContact = { type: string; name: string; position: string; department: string; phone: string; email: string; zalo: string; linkedin: string; isPrimary: boolean };
type DisplayMajor = { faculty: string; name: string; code: string };
type DisplaySchoolPartnership = { summary: string };
type DisplaySchoolCrmEntry = { date: string; type: string; label: string };

interface DisplaySchool {
  id: string;
  name: string;
  short: string;
  code: string;
  type: string;
  publicPrivate: string;
  trainingField: string;
  taxCode: string;
  website: string;
  logo: string;
  coverImage: string;
  description: string;
  yearEstablished: number | null;
  studentCount: number | null;
  studentCountNote: string;
  province: string;
  address: string;
  verificationSource: string;
  employers: number | null;
  internships: null;
  jobs: null;
  contacts: DisplaySchoolContact[];
  faculties: string;
  majors: DisplayMajor[];
  partnerships: DisplaySchoolPartnership[];
  crmHistory: DisplaySchoolCrmEntry[];
}

function mapDbSchool(s: SchoolRecord): DisplaySchool {
  return {
    id: String(s.id),
    name: s.name,
    short: s.code ?? "",
    code: s.code ?? "",
    type: s.type,
    publicPrivate: s.ownership ?? "Chưa cập nhật",
    trainingField: s.trainingField ?? "Chưa cập nhật",
    taxCode: s.taxCode ?? "Chưa cập nhật",
    website: s.website ?? "",
    logo: s.logo ?? "",
    coverImage: s.coverImage ?? "",
    description: s.description,
    yearEstablished: s.establishedYear && Number.isFinite(Number(s.establishedYear)) ? Number(s.establishedYear) : null,
    studentCount: s.studentCount ?? null,
    studentCountNote: s.studentCountNote ?? "Chưa cập nhật",
    province: s.province,
    address: s.address ?? "",
    verificationSource: s.verificationSource ?? "",
    employers: null,
    internships: null,
    jobs: null,
    contacts: s.contactName ? [{
      type: "CONTACT",
      name: s.contactName,
      position: "",
      department: "",
      phone: s.contactPhone ?? "",
      email: "",
      zalo: "",
      linkedin: "",
      isPrimary: false,
    }] : [],
    faculties: s.faculties ?? "",
    majors: [],
    partnerships: s.businessPartnerships ? [{ summary: s.businessPartnerships }] : [],
    crmHistory: [],
  };
}

function displayStudentCount(school: DisplaySchool, suffix = "") {
  return school.studentCount === null
    ? school.studentCountNote
    : `${school.studentCount.toLocaleString("vi-VN")}${suffix}`;
}

export default function SuperAdminSchools() {
  const linkedProvince = new URLSearchParams(window.location.search).get("province") || "";
  const [search, setSearch] = useState(getInitialSearch);
  const [currentPage, setCurrentPage] = useState(1);
  const schoolParams = { search: search.trim() || undefined, province: linkedProvince || undefined };
  const { data: schoolsRaw = [], isLoading: loadingSchools, isError: schoolsError, error: schoolsErrorDetails } = useListSchools(schoolParams, {
    query: { queryKey: getListSchoolsQueryKey(schoolParams) },
  });
  const [filter, setFilter] = useState(NO_FILTER);
  const matching = filterSchools(schoolsRaw, filter);
  const schools: DisplaySchool[] = matching.map(mapDbSchool);
  const [selectedSchool, setSelectedSchool] = useState<DisplaySchool | null>(null);
  const [detailTab, setDetailTab] = useState<SchoolDetailTab>("profile");
  const [showAddSchool, setShowAddSchool] = useState(false);
  const [showEditSchool, setShowEditSchool] = useState(false);
  const [editForm, setEditForm] = useState<SchoolEditForm>(emptyEditForm);
  const [showImportSchool, setShowImportSchool] = useState(false);
  const [importRows, setImportRows] = useState<SchoolImportRow[]>([]);
  const [importErrors, setImportErrors] = useState<{ row: number; field: string; message: string }[]>([]);
  const [importFileName, setImportFileName] = useState("");
  const [importing, setImporting] = useState(false);
  const [importProgress, setImportProgress] = useState(0);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [addForm, setAddForm] = useState({ name: "", province: "", website: "", type: "", studentCount: "", description: "" });
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createSchool = useCreateSchool({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListSchoolsQueryKey() });
        setShowAddSchool(false);
        setAddForm({ name: "", province: "", website: "", type: "", studentCount: "", description: "" });
        toast({ title: "Đã thêm trường học", description: "Trường mới đã được đăng ký thành công." });
      },
      onError: error => toast({ title: "Lỗi khi thêm trường", description: apiErrorMessage(error), variant: "destructive" }),
    },
  });
  const importSchool = useCreateSchool();
  const updateSchool = useUpdateSchool({
    mutation: {
      onSuccess: async (updated) => {
        await queryClient.invalidateQueries({ queryKey: getListSchoolsQueryKey() });
        setSelectedSchool(mapDbSchool(updated));
        setShowEditSchool(false);
        toast({ title: "Đã cập nhật trường học", description: "Nội dung mới đã được lưu vào hệ thống." });
      },
      onError: error => toast({ title: "Không thể cập nhật trường", description: apiErrorMessage(error), variant: "destructive" }),
    },
  });

  const openEditSchool = () => {
    if (!selectedSchool) return;
    const raw = schoolsRaw.find(s => String(s.id) === selectedSchool.id);
    if (!raw) return;
    setEditForm({
      name: raw.name, code: raw.code ?? "", region: raw.region ?? "", taxCode: raw.taxCode ?? "",
      province: raw.province, address: raw.address ?? "", website: raw.website ?? "",
      type: raw.type, ownership: raw.ownership ?? "", trainingField: raw.trainingField ?? "", establishedYear: raw.establishedYear ?? "",
      studentCount: raw.studentCount == null ? "" : String(raw.studentCount),
      studentCountNote: raw.studentCountNote ?? "", contactName: raw.contactName ?? "",
      contactPhone: raw.contactPhone ?? "", faculties: raw.faculties ?? "",
      businessPartnerships: raw.businessPartnerships ?? "", description: raw.description,
      logo: raw.logo ?? "", coverImage: raw.coverImage ?? "",
    });
    setShowEditSchool(true);
  };

  const submitEditSchool = () => {
    if (!selectedSchool || !editForm.name.trim() || !editForm.province.trim() || !editForm.description.trim()) {
      toast({ title: "Thiếu thông tin bắt buộc", description: "Tên trường, tỉnh/thành và giới thiệu không được để trống.", variant: "destructive" });
      return;
    }
    if ((["logo", "coverImage"] as const).some((key) => editForm[key] && editForm[key] !== selectedSchool[key] && !isImageAddress(editForm[key]))) {
      toast({ title: "Đường dẫn ảnh chưa đúng", description: "Chọn ảnh từ máy hoặc dán đường dẫn bắt đầu bằng https://", variant: "destructive" });
      return;
    }
    updateSchool.mutate({
      id: Number(selectedSchool.id),
      data: {
        ...editForm,
        name: editForm.name.trim(),
        province: editForm.province.trim(),
        description: editForm.description.trim(),
        code: editForm.code.trim() || null,
        region: editForm.region.trim() || null,
        taxCode: editForm.taxCode.trim() || null,
        address: editForm.address.trim() || null,
        website: editForm.website.trim() || undefined,
        ownership: editForm.ownership.trim() || null,
        trainingField: editForm.trainingField.trim() || null,
        establishedYear: editForm.establishedYear.trim() || null,
        studentCount: editForm.studentCount.trim() ? Number(editForm.studentCount) : null,
        studentCountNote: editForm.studentCountNote.trim() || null,
        contactName: editForm.contactName.trim() || null,
        contactPhone: editForm.contactPhone.trim() || null,
        faculties: editForm.faculties.trim() || null,
        businessPartnerships: editForm.businessPartnerships.trim() || null,
        logo: editForm.logo || null,
        coverImage: editForm.coverImage || null,
      },
    });
  };

  const exportSchools = () => {
    const columns: [string, (s: SchoolRecord) => unknown][] = [
      ["Tên trường", s => s.name], ["Mã trường", s => s.code], ["Bậc", s => levelOf(s.type)], ["Loại trường", s => s.type], ["Loại hình", s => s.ownership],
      ["Lĩnh vực", s => s.trainingField], ["Tỉnh/Thành phố", s => s.province], ["Vùng miền", s => s.region], ["Địa chỉ", s => s.address],
      ["Điện thoại", s => s.contactPhone], ["Website", s => s.website], ["Mã số thuế", s => s.taxCode], ["Năm thành lập", s => s.establishedYear], ["Số sinh viên", s => s.studentCount ?? s.studentCountNote],
      ["Nguồn", s => s.verificationSource], ["Mức xác minh", s => s.verificationLevel],
    ];
    // A leading ' keeps Excel from running a value as a formula.
    const cell = (value: unknown) => `"${String(value ?? "").replace(/^[=+\-@]/, "'$&").replaceAll('"', '""')}"`;
    downloadCsv([columns.map(([label]) => cell(label)), ...matching.map(s => columns.map(([, read]) => cell(read(s))))].map(row => row.join(",")).join("\r\n"), "danh-sach-truong.csv");
  };

  const downloadImportTemplate = () => {
    downloadCsv(
      "Tên trường,Mã trường,Loại trường,Tỉnh/Thành phố,Website,Số sinh viên,Mô tả\nĐại học ABC,ABC,Đại học công lập,Hà Nội,abc.edu.vn,15000,Trường đại học đào tạo đa ngành",
      "mau-import-truong-hoc.csv",
    );
  };

  const handleImportFile = async (file?: File) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".csv")) {
      toast({ title: "File không hợp lệ", description: "Vui lòng chọn file CSV hoặc tải file mẫu.", variant: "destructive" });
      return;
    }
    const text = (await file.text()).replace(/^\uFEFF/, "");
    const lines = text.split(/\r?\n/).filter(line => line.trim());
    if (lines.length < 2) {
      toast({ title: "File không có dữ liệu", variant: "destructive" });
      return;
    }
    const aliases: Record<string, keyof SchoolImportRow> = {
      "tên trường": "name", "ten truong": "name", "name": "name",
      "mã trường": "code", "ma truong": "code", "code": "code",
      "loại trường": "type", "loai truong": "type", "type": "type",
      "tỉnh/thành phố": "province", "tỉnh": "province", "province": "province",
      "website": "website", "số sinh viên": "studentCount", "studentcount": "studentCount",
      "mô tả": "description", "mo ta": "description", "description": "description",
    };
    const headers = parseCsvLine(lines[0]).map(header => aliases[header.trim().toLowerCase()]);
    const rows = lines.slice(1).map(line => {
      const values = parseCsvLine(line);
      const row: SchoolImportRow = { name: "", code: "", type: "", province: "", website: "", studentCount: "", description: "" };
      headers.forEach((key, index) => { if (key) row[key] = values[index] ?? ""; });
      return row;
    });
    const errors: { row: number; field: string; message: string }[] = [];
    rows.forEach((row, index) => {
      if (!row.name) errors.push({ row: index + 2, field: "Tên trường", message: "Không được để trống" });
      if (!row.province) errors.push({ row: index + 2, field: "Tỉnh/Thành phố", message: "Không được để trống" });
      if (!row.type) errors.push({ row: index + 2, field: "Loại trường", message: "Không được để trống" });
      if (!row.description) errors.push({ row: index + 2, field: "Mô tả", message: "Không được để trống" });
      if (row.studentCount && (!Number.isFinite(Number(row.studentCount)) || Number(row.studentCount) < 0)) {
        errors.push({ row: index + 2, field: "Số sinh viên", message: "Phải là số không âm" });
      }
    });
    setImportFileName(file.name);
    setImportRows(rows);
    setImportErrors(errors);
  };

  const runSchoolImport = async () => {
    const invalidRows = new Set(importErrors.map(error => error.row - 2));
    const validRows = importRows.filter((_, index) => !invalidRows.has(index));
    if (!validRows.length) return;
    setImporting(true);
    setImportProgress(0);
    let success = 0;
    const saveErrors: string[] = [];
    for (let index = 0; index < validRows.length; index++) {
      const row = validRows[index];
      try {
        await importSchool.mutateAsync({
          data: {
            name: row.name,
            province: row.province,
            website: row.website || undefined,
            type: row.type,
            description: row.description,
            studentCount: row.studentCount ? Number(row.studentCount) : null,
          },
        });
        success++;
      } catch (error) {
        saveErrors.push(apiErrorMessage(error));
      }
      setImportProgress(Math.round(((index + 1) / validRows.length) * 100));
    }
    await queryClient.invalidateQueries({ queryKey: getListSchoolsQueryKey() });
    setImporting(false);
    setShowImportSchool(false);
    setImportRows([]);
    toast({
      title: "Import danh sách trường hoàn tất",
      description: `${success}/${validRows.length} trường đã được thêm · ${importErrors.length} lỗi dữ liệu đã bỏ qua.${saveErrors[0] ? ` Lỗi API: ${saveErrors[0]}` : ""}`,
      variant: saveErrors.length ? "destructive" : undefined,
    });
  };

  const submitAddSchool = () => {
    if (!addForm.name.trim() || !addForm.province.trim() || !addForm.type.trim() || !addForm.description.trim()) {
      toast({ title: "Thiếu thông tin bắt buộc", description: "Tên, tỉnh/thành, loại trường và mô tả là bắt buộc.", variant: "destructive" });
      return;
    }
    createSchool.mutate({
      data: {
        name: addForm.name.trim(),
        province: addForm.province,
        website: addForm.website.trim() || undefined,
        type: addForm.type,
        description: addForm.description.trim(),
        studentCount: addForm.studentCount ? Number(addForm.studentCount) : null,
      },
    });
  };

  const filtered = schools.filter((s) => {
    const term = search.trim().toLocaleLowerCase();
    return !term || s.name.toLocaleLowerCase().includes(term) ||
      s.short.toLocaleLowerCase().includes(term) || s.province.toLocaleLowerCase().includes(term);
  });
  const pageSize = 50;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const visiblePage = Math.min(currentPage, totalPages);
  const paginatedSchools = filtered.slice((visiblePage - 1) * pageSize, visiblePage * pageSize);

  if (selectedSchool) {
    const tabs: { id: SchoolDetailTab; label: string }[] = [
      { id: "profile",      label: "Hồ sơ trường" },
      { id: "contacts",     label: `Người liên hệ (${selectedSchool.contacts.length})` },
      { id: "faculties",    label: selectedSchool.faculties ? "Thông tin khoa" : "Khoa" },
      { id: "majors",       label: `Chuyên ngành (${selectedSchool.majors.length})` },
      { id: "partnerships", label: `Hợp tác DN (${selectedSchool.partnerships.length})` },
      { id: "crm",          label: "Lịch sử CRM" },
    ];
    return (
      <SuperAdminLayout>
        <div className="max-w-5xl mx-auto">
          <button onClick={() => { setSelectedSchool(null); setDetailTab("profile"); }} className="flex items-center gap-2 text-slate-500 hover:text-slate-800 text-sm mb-4 transition-colors">
            ← Quay lại danh sách trường
          </button>

          {/* Header */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mb-4">
            {selectedSchool.coverImage ? <CompanyCover src={selectedSchool.coverImage} name={selectedSchool.name} className="h-36" /> : <div className="bg-gradient-to-r from-violet-700 to-purple-700 h-20" />}
            <div className="px-6 pb-5">
              <div className="flex items-end justify-between -mt-8 mb-4">
                <BrandAvatar name={selectedSchool.name} src={selectedSchool.logo} kind="school" className="relative h-16 w-16" />
                <div className="flex gap-2 mt-2">
                  <Button variant="outline" size="sm" className="rounded-xl gap-1.5" onClick={openEditSchool}><Edit className="w-3.5 h-3.5" />Chỉnh sửa</Button>
                  <Button size="sm" variant="outline" disabled title="API chưa hỗ trợ quản lý gói">Gói chưa được hỗ trợ</Button>
                </div>
              </div>
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <h2 className="text-2xl font-extrabold text-slate-800">{selectedSchool.name}</h2>
                    <Badge className={selectedSchool.verificationSource ? "bg-blue-100 text-blue-700 border-blue-200" : "bg-amber-100 text-amber-700 border-amber-200"}>
                      {selectedSchool.verificationSource ? `Nguồn: ${selectedSchool.verificationSource}` : "Chưa ghi nhận nguồn xác minh"}
                    </Badge>
                  </div>
                  <div className="flex flex-wrap gap-3 text-sm text-slate-500 mt-1">
                    {selectedSchool.website && <span className="flex items-center gap-1"><Globe className="w-3.5 h-3.5" />{selectedSchool.website}</span>}
                    <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{selectedSchool.province}</span>
                    {selectedSchool.yearEstablished != null && <span className="flex items-center gap-1"><Calendar className="w-3.5 h-3.5" />Thành lập {selectedSchool.yearEstablished}</span>}
                    <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5" />{displayStudentCount(selectedSchool, " sinh viên")}</span>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    ["DN hợp tác", selectedSchool.employers ?? "—", "text-blue-600"],
                    ["Vị trí TT", selectedSchool.internships ?? "—", "text-teal-600"],
                    ["Tin việc", selectedSchool.jobs ?? "—", "text-violet-600"],
                  ].map(([l, v, c]) => (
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
                <button key={t.id} onClick={() => setDetailTab(t.id)}
                  className={`px-4 py-3.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-all ${detailTab === t.id ? "border-violet-500 text-violet-700 bg-violet-50/40" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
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
                      ["Mã trường", selectedSchool.code || "Chưa cập nhật"],
                      ["Tên viết tắt", selectedSchool.code || "Chưa cập nhật"],
                      ["Mã số thuế", selectedSchool.taxCode],
                      ["Loại trường", selectedSchool.type],
                      ["Công/Tư", selectedSchool.publicPrivate],
                      ["Lĩnh vực", selectedSchool.trainingField],
                      ["Năm thành lập", selectedSchool.yearEstablished ?? "Chưa cập nhật"],
                      ["Nguồn xác minh", selectedSchool.verificationSource || "Chưa cập nhật"],
                      ["Số sinh viên", displayStudentCount(selectedSchool)],
                      ["Website", selectedSchool.website || "Chưa cập nhật"],
                      ["Tỉnh/TP", selectedSchool.province],
                    ].map(([k, v]) => (
                      <div key={k as string} className="bg-slate-50 rounded-xl p-3">
                        <div className="text-xs text-slate-400 mb-0.5">{k}</div>
                        <div className="text-sm font-semibold text-slate-800">{v}</div>
                      </div>
                    ))}
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-1.5">Địa chỉ</div>
                    <div className="flex items-start gap-2 bg-slate-50 rounded-xl p-3">
                      <MapPin className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                      <span className="text-sm text-slate-700">{selectedSchool.address || "Chưa cập nhật"}</span>
                    </div>
                  </div>
                  <div>
                    <div className="text-xs text-slate-400 mb-1.5">Giới thiệu</div>
                    <p className="text-sm text-slate-600 leading-relaxed bg-slate-50 rounded-xl p-4">{selectedSchool.description}</p>
                  </div>
                </div>
              )}

              {/* CONTACTS */}
              {detailTab === "contacts" && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-700">Danh sách người liên hệ</h3>
                    <Button size="sm" variant="outline" className="rounded-xl gap-1.5" disabled title="API chưa hỗ trợ quản lý danh sách liên hệ"><Plus className="w-3.5 h-3.5" />Thêm</Button>
                  </div>
                  {selectedSchool.contacts.map((c, i) => {
                    const cfg = CONTACT_TYPE_CFG[c.type] ?? { label: c.type, color: "bg-slate-100 text-slate-700" };
                    return (
                      <div key={i} className={`border rounded-2xl p-4 ${c.isPrimary ? "border-violet-200 bg-violet-50/30" : "border-slate-100 bg-white"}`}>
                        <div className="flex items-start justify-between gap-3 flex-wrap">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-violet-100 flex items-center justify-center text-violet-700 font-extrabold shrink-0">{c.name.split(" ").slice(-1)[0][0]}</div>
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-extrabold text-slate-800">{c.name}</span>
                                {c.isPrimary && <Badge className="bg-violet-600 text-white border-0 text-xs">Primary</Badge>}
                              </div>
                              {(c.position || c.department) && <div className="text-sm text-slate-500">{[c.position, c.department].filter(Boolean).join(" · ")}</div>}
                            </div>
                          </div>
                          <span className={`text-xs font-bold px-2.5 py-1 rounded-full ${cfg.color}`}>{cfg.label}</span>
                        </div>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mt-3">
                          {[
                            { icon: Phone, value: c.phone || "—", href: c.phone ? `tel:${c.phone}` : "" },
                            { icon: Mail, value: c.email || "—", href: c.email ? `mailto:${c.email}` : "" },
                            { icon: MessageCircle, value: c.zalo || "—", href: "" },
                            { icon: Linkedin, value: c.linkedin || "—", href: c.linkedin ? `https://${c.linkedin}` : "" },
                          ].map(({ icon: Icon, value, href }, j) => (
                            <div key={j} className="flex items-center gap-2 text-xs text-slate-500">
                              <Icon className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              {href ? <a href={href} className="hover:text-violet-600 hover:underline truncate">{value}</a> : <span className="truncate">{value}</span>}
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* FACULTIES */}
              {detailTab === "faculties" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-700">Danh sách Khoa</h3>
                    <Button size="sm" variant="outline" className="rounded-xl gap-1.5" disabled title="API lưu danh sách khoa ở dạng văn bản; chưa hỗ trợ thêm khoa riêng"><Plus className="w-3.5 h-3.5" />Thêm khoa</Button>
                  </div>
                  {selectedSchool.faculties ? <div className="bg-slate-50 border border-slate-100 rounded-2xl p-4 text-sm text-slate-700 whitespace-pre-wrap">{selectedSchool.faculties}</div> : <p className="text-sm text-slate-400 text-center py-6">API chưa cung cấp thông tin khoa.</p>}
                </div>
              )}

              {/* MAJORS */}
              {detailTab === "majors" && (
                <div className="space-y-4">
                  <h3 className="font-extrabold text-slate-700">Danh sách Chuyên ngành</h3>
                  <p className="text-sm text-slate-500">API chưa cung cấp danh sách chuyên ngành.</p>
                </div>
              )}

              {/* PARTNERSHIPS */}
              {detailTab === "partnerships" && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-extrabold text-slate-700">Thông tin hợp tác do trường cung cấp</h3>
                    <span className="text-xs text-slate-500">API chưa có dữ liệu MOU có cấu trúc</span>
                  </div>
                  {selectedSchool.partnerships.length > 0 ? selectedSchool.partnerships.map((p, i) => (
                    <div key={i} className="flex items-center gap-4 bg-slate-50 border border-slate-100 rounded-2xl px-4 py-3">
                      <div className="w-8 h-8 bg-blue-100 rounded-xl flex items-center justify-center text-blue-700 font-bold text-xs shrink-0">🏢</div>
                      <div className="flex-1">
                        <div className="text-sm text-slate-700">{p.summary}</div>
                      </div>
                    </div>
                  )) : <p className="text-sm text-slate-400 text-center py-6">Chưa có thông tin hợp tác trong API.</p>}
                </div>
              )}

              {/* CRM HISTORY */}
              {detailTab === "crm" && (
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="font-extrabold text-slate-700">Lịch sử tương tác CRM</h3>
                    <Button size="sm" variant="outline" className="rounded-xl gap-1.5" disabled title="API chưa có endpoint CRM"><Plus className="w-3.5 h-3.5" />Ghi chú mới</Button>
                  </div>
                  {selectedSchool.crmHistory.length > 0 ? (
                    <div className="relative pl-6">
                      <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-slate-200" />
                      {selectedSchool.crmHistory.map((act, i) => {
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
          {showEditSchool && (
            <div className="fixed inset-0 z-50 bg-slate-950/50 flex items-center justify-center p-4" onMouseDown={() => setShowEditSchool(false)}>
              <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden" onMouseDown={e => e.stopPropagation()}>
                <div className="px-6 py-4 border-b flex items-center justify-between">
                  <div><h3 className="font-extrabold text-lg text-slate-800">Chỉnh sửa hồ sơ trường</h3><p className="text-xs text-slate-500">Các thay đổi sẽ được lưu vào cơ sở dữ liệu.</p></div>
                  <button onClick={() => setShowEditSchool(false)} className="p-2 rounded-lg hover:bg-slate-100"><X className="w-5 h-5" /></button>
                </div>
                <div className="p-6 overflow-y-auto max-h-[72vh] grid grid-cols-1 md:grid-cols-2 gap-4">
                  <ImageInput kind="logo" label="Logo trường" value={editForm.logo} onChange={logo => setEditForm(f => ({ ...f, logo }))} />
                  <ImageInput kind="cover" label="Ảnh trường" value={editForm.coverImage} onChange={coverImage => setEditForm(f => ({ ...f, coverImage }))} />
                  {([
                    ["name","Tên trường *"],["code","Mã trường"],["region","Khu vực"],["taxCode","Mã số thuế"],
                    ["province","Tỉnh/Thành phố *"],["address","Địa chỉ"],["website","Website"],["type","Loại trường"],
                    ["ownership","Công/Tư"],["trainingField","Lĩnh vực đào tạo"],["establishedYear","Năm thành lập"],["studentCount","Số sinh viên"],["studentCountNote","Ghi chú số sinh viên"],
                    ["contactName","Người liên hệ"],["contactPhone","Số điện thoại"],
                  ] as [keyof SchoolEditForm,string][]).map(([key,label]) => (
                    <label key={key} className="block">
                      <span className="text-sm font-medium text-slate-600 mb-1 block">{label}</span>
                      <Input type={key === "studentCount" ? "number" : "text"} value={editForm[key]} onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))} />
                    </label>
                  ))}
                  {([
                    ["faculties","Danh sách khoa/viện"],["businessPartnerships","Hợp tác doanh nghiệp"],["description","Giới thiệu *"],
                  ] as [keyof SchoolEditForm,string][]).map(([key,label]) => (
                    <label key={key} className="block md:col-span-2">
                      <span className="text-sm font-medium text-slate-600 mb-1 block">{label}</span>
                      <textarea rows={key === "description" ? 4 : 3} className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-300" value={editForm[key]} onChange={e => setEditForm(f => ({ ...f, [key]: e.target.value }))} />
                    </label>
                  ))}
                </div>
                <div className="px-6 py-4 border-t flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setShowEditSchool(false)}>Hủy</Button>
                  <Button className="bg-violet-600 hover:bg-violet-500" disabled={updateSchool.isPending} onClick={submitEditSchool}>{updateSchool.isPending ? "Đang lưu..." : "Cập nhật"}</Button>
                </div>
              </div>
            </div>
          )}
        </div>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-start justify-between gap-3 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Trường học</h1>
            <p className="text-slate-500 text-sm mt-0.5">{schoolsError ? "Không thể tải danh sách trường" : `${schools.length} trường trong dữ liệu · ${filtered.length} kết quả`}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" disabled={!matching.length} onClick={exportSchools}><Download className="w-4 h-4" />Xuất CSV</Button>
            <Button variant="outline" size="sm" className="gap-1.5 border-violet-200 text-violet-700 hover:bg-violet-50" onClick={() => { setShowImportSchool(true); setImportRows([]); setImportErrors([]); setImportProgress(0); }}>
              <Upload className="w-4 h-4" />Import danh sách
            </Button>
            <Button size="sm" className="bg-violet-600 hover:bg-violet-500 gap-1.5" onClick={() => setShowAddSchool(true)}><Plus className="w-4 h-4" />Thêm trường</Button>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-5 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input className="pl-9 h-9" placeholder="Tìm tên trường..." value={search} onChange={(e) => { setSearch(e.target.value); setCurrentPage(1); }} />
          </div>
          <div className="flex w-full flex-wrap items-end gap-3">
            <SchoolFilterSelects withLevel schools={schoolsRaw} filter={filter} onChange={(next) => { setFilter(next); setCurrentPage(1); }} />
          </div>
        </div>

        {!loadingSchools && !schoolsError && <SchoolBreakdown schools={matching} />}

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto"><table className="w-full min-w-[600px] text-sm md:min-w-[840px]">
            <thead>
              <tr className="bg-slate-50/60 border-b border-slate-100">
                <th className="text-left px-5 py-3 text-slate-500 font-medium">Trường học</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden md:table-cell">Loại</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden md:table-cell">Đầu mối liên hệ</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium">Sinh viên</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium">Nguồn xác minh</th>
                <th className="text-right px-4 py-3 text-slate-500 font-medium">Xem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {loadingSchools ? (
                <tr><td colSpan={6} className="text-center py-12 text-slate-400">Đang tải dữ liệu...</td></tr>
              ) : schoolsError ? (
                <tr><td colSpan={6} role="alert" className="text-center py-12 text-red-700">Không thể tải danh sách trường: {apiErrorMessage(schoolsErrorDetails)}</td></tr>
              ) : filtered.length === 0 ? (
                <tr><td colSpan={6} className="text-center py-12 text-slate-400">Không tìm thấy trường nào</td></tr>
              ) : null}
              {!loadingSchools && paginatedSchools.map((s) => {
                const primary = s.contacts.find(c => c.isPrimary) ?? s.contacts[0];
                return (
                  <tr key={s.id} className="hover:bg-slate-50/50 transition-colors cursor-pointer" onClick={() => { setSelectedSchool(s); setDetailTab("profile"); }}>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-3">
                        <BrandAvatar name={s.name} src={s.logo} kind="school" className="h-9 w-9" rounded="rounded-xl" />
                        <div>
                          <p className="font-semibold text-slate-800">{s.name}</p>
                          <p className="text-xs text-slate-400">{s.province} · {displayStudentCount(s, " SV")}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600 hidden md:table-cell text-xs">{s.type}</td>
                    <td className="px-4 py-3 hidden md:table-cell">
                      {primary ? (
                        <div>
                          <div className="text-xs font-medium text-slate-700">{primary.name}</div>
                          {primary.email && <div className="text-xs text-slate-400">{primary.email}</div>}
                        </div>
                      ) : <span className="text-xs text-slate-400">—</span>}
                    </td>
                    <td className="px-4 py-3 text-slate-700 font-semibold text-sm">{displayStudentCount(s)}</td>
                    <td className="px-4 py-3">{s.verificationSource ? <Badge className="max-w-36 truncate bg-blue-100 text-blue-700 text-xs">{s.verificationSource}</Badge> : <span className="text-xs text-slate-400">Chưa có</span>}</td>
                    <td className="px-4 py-3 text-right"><ChevronRight className="w-4 h-4 text-slate-300 ml-auto" /></td>
                  </tr>
                );
              })}
            </tbody>
          </table></div>
          <div className="px-5 py-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
            <span>
              Hiển thị {filtered.length === 0 ? 0 : (visiblePage - 1) * pageSize + 1}–{Math.min(visiblePage * pageSize, filtered.length)}
              {" / "}{filtered.length.toLocaleString("vi-VN")} trường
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
              <span className="px-2.5 py-1 rounded-lg bg-violet-600 text-white">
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

      {showImportSchool && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => !importing && setShowImportSchool(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto" onClick={event => event.stopPropagation()}>
            <div className="p-6 border-b border-slate-100 flex items-start justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Import danh sách trường</h2>
                <p className="text-sm text-slate-500 mt-1">Thêm nhiều trường học từ một file CSV</p>
              </div>
              <button aria-label="Đóng" disabled={importing} onClick={() => setShowImportSchool(false)} className="p-2 rounded-xl hover:bg-slate-100 disabled:opacity-40"><X className="w-5 h-5 text-slate-500" /></button>
            </div>
            <div className="p-6 space-y-5">
              <input ref={fileInputRef} type="file" accept=".csv,text/csv" className="hidden" onChange={event => handleImportFile(event.target.files?.[0])} />
              {!importRows.length ? (
                <>
                  <button onClick={() => fileInputRef.current?.click()} className="w-full border-2 border-dashed border-violet-200 hover:border-violet-400 hover:bg-violet-50/40 rounded-2xl p-9 text-center transition-colors">
                    <FileSpreadsheet className="w-10 h-10 mx-auto text-violet-400 mb-3" />
                    <div className="font-semibold text-slate-700">Chọn file CSV từ máy</div>
                    <div className="text-xs text-slate-400 mt-1">Dòng đầu tiên phải chứa tên cột</div>
                  </button>
                  <div className="bg-slate-50 rounded-2xl p-4">
                    <div className="text-xs font-semibold text-slate-600 mb-2">Thông tin hỗ trợ</div>
                    <div className="flex flex-wrap gap-2">
                      {["Tên trường *","Mã trường","Loại trường *","Tỉnh/Thành phố *","Website","Số sinh viên","Mô tả *"].map(field => <span key={field} className="text-xs px-2 py-1 bg-white border border-slate-200 rounded-lg">{field}</span>)}
                    </div>
                    <button onClick={downloadImportTemplate} className="mt-3 text-xs font-semibold text-violet-700 hover:underline flex items-center gap-1.5"><Download className="w-3.5 h-3.5" />Tải file CSV mẫu</button>
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-3 gap-3">
                    <div className="rounded-2xl bg-slate-50 border p-4 text-center"><div className="text-2xl font-bold text-slate-800">{importRows.length}</div><div className="text-xs text-slate-500">Tổng số dòng</div></div>
                    <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-center"><div className="text-2xl font-bold text-emerald-700">{importRows.length - new Set(importErrors.map(error => error.row)).size}</div><div className="text-xs text-emerald-600">Hợp lệ</div></div>
                    <div className="rounded-2xl bg-red-50 border border-red-200 p-4 text-center"><div className="text-2xl font-bold text-red-700">{new Set(importErrors.map(error => error.row)).size}</div><div className="text-xs text-red-600">Dòng lỗi</div></div>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-600">File: <strong>{importFileName}</strong></span>
                    <button disabled={importing} onClick={() => fileInputRef.current?.click()} className="text-violet-700 font-semibold hover:underline">Chọn file khác</button>
                  </div>
                  {importErrors.length > 0 && (
                    <div className="border border-red-200 rounded-2xl overflow-hidden">
                      <div className="px-4 py-3 bg-red-50 text-red-700 text-sm font-semibold flex items-center gap-2"><AlertCircle className="w-4 h-4" />Chi tiết lỗi dữ liệu</div>
                      <div className="max-h-40 overflow-y-auto divide-y divide-red-100">
                        {importErrors.map((error, index) => <div key={index} className="grid grid-cols-[60px_130px_1fr] gap-2 px-4 py-2 text-xs"><span>Dòng {error.row}</span><strong>{error.field}</strong><span>{error.message}</span></div>)}
                      </div>
                    </div>
                  )}
                  {importing && (
                    <div>
                      <div className="flex justify-between text-sm mb-2"><span>Đang lưu danh sách trường...</span><strong>{importProgress}%</strong></div>
                      <div className="h-2 bg-slate-100 rounded-full overflow-hidden"><div className="h-full bg-violet-600 transition-all" style={{ width: `${importProgress}%` }} /></div>
                    </div>
                  )}
                  <div className="flex gap-3">
                    <Button variant="outline" className="flex-1" disabled={importing} onClick={() => setShowImportSchool(false)}>Hủy</Button>
                    <Button className="flex-1 bg-violet-600 hover:bg-violet-500" disabled={importing || importRows.length === new Set(importErrors.map(error => error.row)).size} onClick={runSchoolImport}>
                      {importing ? "Đang import..." : `Import ${importRows.length - new Set(importErrors.map(error => error.row)).size} trường hợp lệ`}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Add School Modal */}
      {showAddSchool && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowAddSchool(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-lg w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-xl font-bold text-slate-800 mb-5">Thêm trường học mới</h2>
            <div className="space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-600 mb-1 block">Tên trường *</label>
                <Input placeholder="VD: ĐH Bách Khoa Hà Nội" value={addForm.name} onChange={(e) => setAddForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                    <label className="text-sm font-medium text-slate-600 mb-1 block">Tỉnh/TP *</label>
                  <select className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white"
                    value={addForm.province} onChange={(e) => setAddForm(f => ({ ...f, province: e.target.value }))}>
                    <option value="">Chọn tỉnh/thành phố</option>
                    {["Hà Nội","TP.HCM","Đà Nẵng","Cần Thơ","Hải Phòng","Bình Dương","Đồng Nai"].map(p => <option key={p}>{p}</option>)}
                  </select>
                </div>
                <div>
                    <label className="text-sm font-medium text-slate-600 mb-1 block">Loại trường *</label>
                  <select className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white"
                    value={addForm.type} onChange={(e) => setAddForm(f => ({ ...f, type: e.target.value }))}>
                    <option value="">Chọn loại trường</option>
                    {["Đại học công lập","Đại học tư thục","Đại học quốc gia","Đại học vùng","Cao đẳng"].map(t => <option key={t}>{t}</option>)}
                  </select>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium text-slate-600 mb-1 block">Website</label>
                  <Input placeholder="example.edu.vn" value={addForm.website} onChange={(e) => setAddForm(f => ({ ...f, website: e.target.value }))} />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-600 mb-1 block">Số sinh viên</label>
                  <Input type="number" placeholder="10000" value={addForm.studentCount} onChange={(e) => setAddForm(f => ({ ...f, studentCount: e.target.value }))} />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600 mb-1 block">Mô tả *</label>
                <textarea className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm resize-none" rows={3}
                  placeholder="Giới thiệu ngắn về trường..." value={addForm.description}
                  onChange={(e) => setAddForm(f => ({ ...f, description: e.target.value }))} />
              </div>
            </div>
            <div className="flex gap-3 mt-6">
              <Button variant="outline" className="flex-1" onClick={() => setShowAddSchool(false)}>Hủy</Button>
              <Button className="flex-1 bg-violet-600 hover:bg-violet-500" onClick={submitAddSchool} disabled={createSchool.isPending}>
                {createSchool.isPending ? "Đang lưu..." : "Thêm trường"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
}
