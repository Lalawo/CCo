import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useCreateCandidate } from "@workspace/api-client-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  Users, Search, Plus, Upload, Download, Edit, Eye, Star, Filter, X,
  GraduationCap, Briefcase, Phone, Mail, ChevronRight, MapPin, Calendar,
  Award, Activity, Target, BookOpen, AlertCircle, User, Heart,
  Linkedin, MessageCircle, TrendingUp, Clock, CheckCircle, Zap,
} from "lucide-react";

const STUDENTS = [
  {
    id: "s-001",
    name: "Nguyễn Thị Hoa",
    code: "20210001",
    gender: "Nữ",
    dob: "15/03/2003",
    major: "Công nghệ Thông tin",
    faculty: "Khoa CNTT",
    majorCode: "IT",
    cohort: "K66",
    year: "Năm 4",
    gpa: 3.8,
    credits: 118,
    expectedGraduation: "06/2025",
    status: "Có việc làm",
    email: "hoa.21@stu.hust.edu.vn",
    phone: "0912345456",
    address: "Quận Đống Đa, Hà Nội",
    internship: "FPT Software",
    internshipPeriod: "07/2024 – 12/2024",
    company: "Viettel Digital",
    graduation: "2025",
    skills: [
      { name: "Java", level: "Nâng cao" },
      { name: "Spring Boot", level: "Nâng cao" },
      { name: "React", level: "Trung cấp" },
      { name: "MySQL", level: "Trung cấp" },
      { name: "Docker", level: "Cơ bản" },
    ],
    certificates: [
      { name: "IELTS", issuer: "British Council", score: "7.0", expiry: "12/2026" },
      { name: "AWS Cloud Practitioner", issuer: "Amazon", score: "Pass", expiry: "03/2026" },
    ],
    activities: [
      { name: "CLB Lập trình HUST", role: "Trưởng nhóm" },
      { name: "Volunteer Techfest 2024", role: "Tình nguyện viên" },
    ],
    careerProfile: {
      interest: "Backend Engineer / Full-Stack",
      expectedSalary: "15–20 triệu",
      preferredLocation: "Hà Nội",
      jobType: "Full-time",
    },
    emergency: { name: "Nguyễn Văn Hải", relationship: "Cha", phone: "0901234567" },
    activities_history: [
      { date: "12/2024", type: "HIRED", label: "Được tuyển dụng tại Viettel Digital" },
      { date: "07/2024", type: "INTERN", label: "Thực tập tại FPT Software" },
      { date: "05/2024", type: "TOUR", label: "Tham gia FPT AI Innovation Day" },
      { date: "03/2024", type: "APPLY", label: "Ứng tuyển Backend Engineer – Viettel" },
    ],
  },
  {
    id: "s-002",
    name: "Lê Văn Hùng",
    code: "20210045",
    gender: "Nam",
    dob: "22/07/2003",
    major: "Điện tử Viễn thông",
    faculty: "Khoa Điện tử",
    majorCode: "ETE",
    cohort: "K66",
    year: "Năm 4",
    gpa: 3.5,
    credits: 112,
    expectedGraduation: "06/2025",
    status: "Đang thực tập",
    email: "hung.21@stu.hust.edu.vn",
    phone: "0987654123",
    address: "Quận Hai Bà Trưng, Hà Nội",
    internship: "Viettel Digital",
    internshipPeriod: "06/2024 – nay",
    company: "",
    graduation: "2025",
    skills: [
      { name: "Embedded C", level: "Nâng cao" },
      { name: "FPGA", level: "Trung cấp" },
      { name: "PCB Design", level: "Trung cấp" },
      { name: "Python", level: "Cơ bản" },
    ],
    certificates: [
      { name: "TOEIC", issuer: "ETS", score: "750", expiry: "11/2025" },
    ],
    activities: [
      { name: "CLB Robot HUST", role: "Thành viên kỹ thuật" },
    ],
    careerProfile: {
      interest: "Embedded Systems Engineer",
      expectedSalary: "12–18 triệu",
      preferredLocation: "Hà Nội / TP.HCM",
      jobType: "Full-time",
    },
    emergency: { name: "Lê Thị Mai", relationship: "Mẹ", phone: "0912345678" },
    activities_history: [
      { date: "06/2024", type: "INTERN", label: "Thực tập tại Viettel Digital" },
      { date: "04/2024", type: "TOUR", label: "Tham gia Bosch Factory Tour" },
    ],
  },
  {
    id: "s-003",
    name: "Phạm Thị Lan",
    code: "20210102",
    gender: "Nữ",
    dob: "08/11/2003",
    major: "Cơ khí",
    faculty: "Khoa Cơ khí",
    majorCode: "ME",
    cohort: "K66",
    year: "Năm 4",
    gpa: 3.2,
    credits: 108,
    expectedGraduation: "06/2025",
    status: "Đang học",
    email: "lan.21@stu.hust.edu.vn",
    phone: "0965432789",
    address: "Quận Ba Đình, Hà Nội",
    internship: "",
    internshipPeriod: "",
    company: "",
    graduation: "2025",
    skills: [
      { name: "AutoCAD", level: "Nâng cao" },
      { name: "SolidWorks", level: "Trung cấp" },
      { name: "CATIA", level: "Cơ bản" },
    ],
    certificates: [
      { name: "TOEIC", issuer: "ETS", score: "620", expiry: "06/2026" },
    ],
    activities: [
      { name: "Câu lạc bộ Chế tạo", role: "Phó trưởng nhóm" },
    ],
    careerProfile: {
      interest: "Mechanical Design Engineer",
      expectedSalary: "10–15 triệu",
      preferredLocation: "Hà Nội",
      jobType: "Full-time",
    },
    emergency: { name: "Phạm Văn Long", relationship: "Cha", phone: "0934567890" },
    activities_history: [
      { date: "03/2024", type: "TOUR", label: "Tham gia Bosch Factory Tour 2024" },
      { date: "01/2024", type: "APPLY", label: "Ứng tuyển Thực tập Cơ khí – Bosch" },
    ],
  },
  {
    id: "s-004",
    name: "Trần Minh Đức",
    code: "20220018",
    gender: "Nam",
    dob: "14/05/2004",
    major: "Công nghệ Thông tin",
    faculty: "Khoa CNTT",
    majorCode: "IT",
    cohort: "K67",
    year: "Năm 3",
    gpa: 3.9,
    credits: 90,
    expectedGraduation: "06/2026",
    status: "Đang thực tập",
    email: "duc.22@stu.hust.edu.vn",
    phone: "0934567567",
    address: "Quận Cầu Giấy, Hà Nội",
    internship: "VinAI Research",
    internshipPeriod: "07/2024 – nay",
    company: "",
    graduation: "2026",
    skills: [
      { name: "Python", level: "Chuyên gia" },
      { name: "Machine Learning", level: "Nâng cao" },
      { name: "TensorFlow", level: "Nâng cao" },
      { name: "PyTorch", level: "Trung cấp" },
      { name: "MLOps", level: "Cơ bản" },
    ],
    certificates: [
      { name: "Google Professional ML Engineer", issuer: "Google", score: "Pass", expiry: "08/2026" },
      { name: "IELTS", issuer: "British Council", score: "7.5", expiry: "05/2026" },
    ],
    activities: [
      { name: "HUST AI Club", role: "Chủ tịch CLB" },
      { name: "ICPC 2023", role: "Đại diện trường" },
    ],
    careerProfile: {
      interest: "AI/ML Engineer / Research Scientist",
      expectedSalary: "20–30 triệu",
      preferredLocation: "Hà Nội / Remote",
      jobType: "Full-time / Research",
    },
    emergency: { name: "Trần Quang Hải", relationship: "Cha", phone: "0945678901" },
    activities_history: [
      { date: "07/2024", type: "INTERN", label: "Thực tập Research tại VinAI" },
      { date: "05/2024", type: "TOUR", label: "Tham gia VinAI Research Open Day" },
      { date: "03/2024", type: "APPLY", label: "Ứng tuyển AI Research Intern" },
    ],
  },
  {
    id: "s-005", name: "Hoàng Thu Trang", code: "20220055", gender: "Nữ", dob: "20/09/2004",
    major: "Kinh tế Kỹ thuật", faculty: "Khoa Kinh tế", majorCode: "EE", cohort: "K67", year: "Năm 3",
    gpa: 3.6, credits: 88, expectedGraduation: "06/2026", status: "Đang học",
    email: "trang.22@stu.hust.edu.vn", phone: "0978345234", address: "Quận Hoàng Mai, Hà Nội",
    internship: "", internshipPeriod: "", company: "", graduation: "2026",
    skills: [{ name: "Excel", level: "Chuyên gia" },{ name: "Power BI", level: "Nâng cao" },{ name: "Python", level: "Trung cấp" }],
    certificates: [{ name: "CFA Level 1", issuer: "CFA Institute", score: "Pass", expiry: "Không hạn" }],
    activities: [{ name: "CLB Đầu tư HUST", role: "Trưởng ban Nghiên cứu" }],
    careerProfile: { interest: "Business Analyst / Data Analyst", expectedSalary: "12–18 triệu", preferredLocation: "Hà Nội", jobType: "Full-time" },
    emergency: { name: "Hoàng Văn Bình", relationship: "Cha", phone: "0912098765" },
    activities_history: [{ date: "04/2024", type: "APPLY", label: "Ứng tuyển Business Analyst intern" }],
  },
  {
    id: "s-006", name: "Nguyễn Quang Minh", code: "20220089", gender: "Nam", dob: "11/01/2004",
    major: "Công nghệ Thông tin", faculty: "Khoa CNTT", majorCode: "IT", cohort: "K67", year: "Năm 3",
    gpa: 3.7, credits: 91, expectedGraduation: "06/2026", status: "Đang học",
    email: "minh.22@stu.hust.edu.vn", phone: "0901234345", address: "Quận Nam Từ Liêm, Hà Nội",
    internship: "", internshipPeriod: "", company: "", graduation: "2026",
    skills: [{ name: "React", level: "Nâng cao" },{ name: "Node.js", level: "Trung cấp" },{ name: "MongoDB", level: "Trung cấp" }],
    certificates: [{ name: "Meta Frontend Developer", issuer: "Meta / Coursera", score: "Pass", expiry: "Không hạn" }],
    activities: [{ name: "Google DSC HUST", role: "Core Member" }],
    careerProfile: { interest: "Frontend / Full-stack Developer", expectedSalary: "12–16 triệu", preferredLocation: "Hà Nội / Remote", jobType: "Full-time" },
    emergency: { name: "Nguyễn Thị Liên", relationship: "Mẹ", phone: "0978123456" },
    activities_history: [],
  },
  {
    id: "s-007", name: "Vũ Thị Ngọc Ánh", code: "20230011", gender: "Nữ", dob: "03/06/2005",
    major: "Khoa học Máy tính", faculty: "Khoa CNTT", majorCode: "CS", cohort: "K68", year: "Năm 2",
    gpa: 4.0, credits: 60, expectedGraduation: "06/2027", status: "Đang học",
    email: "anh.23@stu.hust.edu.vn", phone: "0923456678", address: "Quận Hoàn Kiếm, Hà Nội",
    internship: "", internshipPeriod: "", company: "", graduation: "2027",
    skills: [{ name: "C++", level: "Nâng cao" },{ name: "Algorithms", level: "Chuyên gia" },{ name: "Machine Learning", level: "Cơ bản" }],
    certificates: [],
    activities: [{ name: "ICPC Contestant", role: "Đại diện khoa" }],
    careerProfile: { interest: "Software Engineer / Researcher", expectedSalary: "20+ triệu", preferredLocation: "Hà Nội / Quốc tế", jobType: "Full-time" },
    emergency: { name: "Vũ Hoàng Long", relationship: "Cha", phone: "0934567012" },
    activities_history: [],
  },
  {
    id: "s-008", name: "Đặng Văn Toàn", code: "20230045", gender: "Nam", dob: "17/04/2005",
    major: "Điện – Điện tử", faculty: "Khoa Điện", majorCode: "EE", cohort: "K68", year: "Năm 2",
    gpa: 3.3, credits: 58, expectedGraduation: "06/2027", status: "Đang học",
    email: "toan.23@stu.hust.edu.vn", phone: "0956789901", address: "Quận Bắc Từ Liêm, Hà Nội",
    internship: "", internshipPeriod: "", company: "", graduation: "2027",
    skills: [{ name: "PLC", level: "Trung cấp" },{ name: "SCADA", level: "Cơ bản" },{ name: "AutoCAD Electrical", level: "Cơ bản" }],
    certificates: [],
    activities: [{ name: "CLB Tự động hóa", role: "Thành viên" }],
    careerProfile: { interest: "Automation Engineer", expectedSalary: "10–15 triệu", preferredLocation: "Hà Nội / Bắc Ninh", jobType: "Full-time" },
    emergency: { name: "Đặng Thị Hồng", relationship: "Mẹ", phone: "0967890123" },
    activities_history: [],
  },
];

const STATUS_OPTIONS = ["Tất cả","Đang học","Đang thực tập","Có việc làm"];
const MAJOR_OPTIONS = ["Tất cả","Công nghệ Thông tin","Điện tử Viễn thông","Cơ khí","Kinh tế Kỹ thuật","Khoa học Máy tính","Điện – Điện tử"];
const COHORT_OPTIONS = ["Tất cả","K66","K67","K68"];

const STATUS_BADGE: Record<string,string> = {
  "Có việc làm": "bg-emerald-100 text-emerald-700 border-emerald-200",
  "Đang thực tập": "bg-blue-100 text-blue-700 border-blue-200",
  "Đang học": "bg-slate-100 text-slate-600 border-slate-200",
};
const SKILL_LEVEL: Record<string, string> = {
  "Chuyên gia": "bg-purple-100 text-purple-700",
  "Nâng cao": "bg-blue-100 text-blue-700",
  "Trung cấp": "bg-teal-100 text-teal-700",
  "Cơ bản": "bg-slate-100 text-slate-500",
};
const ACTIVITY_TYPE: Record<string, { icon: string; color: string }> = {
  HIRED: { icon: "✅", color: "text-emerald-700" },
  INTERN: { icon: "🏢", color: "text-blue-700" },
  TOUR: { icon: "🏭", color: "text-teal-700" },
  APPLY: { icon: "📄", color: "text-amber-700" },
};

export default function SchoolAdminStudents() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tất cả");
  const [majorFilter, setMajorFilter] = useState("Tất cả");
  const [cohortFilter, setCohortFilter] = useState("Tất cả");
  const [selected, setSelected] = useState<typeof STUDENTS[0] | null>(null);
  const [detailTab, setDetailTab] = useState<"overview"|"academic"|"skills"|"career"|"history">("overview");
  const [showImport, setShowImport] = useState(false);
  const [showAddStudent, setShowAddStudent] = useState(false);
  const [addName, setAddName]   = useState("");
  const [addEmail, setAddEmail] = useState("");
  const [addMajor, setAddMajor] = useState("Công nghệ Thông tin");
  const [addGpa, setAddGpa]     = useState("");
  const { toast }   = useToast();
  const queryClient = useQueryClient();

  const createCandidate = useCreateCandidate({
    mutation: {
      onSuccess: (cand) => {
        toast({ title: `✅ Đã thêm sinh viên "${(cand as any).fullName}"`, description: "Hồ sơ được tạo thành công." });
        setShowAddStudent(false);
        setAddName(""); setAddEmail(""); setAddMajor("Công nghệ Thông tin"); setAddGpa("");
      },
      onError: () => toast({ title: "❌ Lỗi khi thêm sinh viên. Vui lòng thử lại.", variant: "destructive" }),
    },
  });

  const handleAddStudent = () => {
    if (!addName.trim() || !addEmail.trim()) {
      toast({ title: "Vui lòng nhập đầy đủ Họ tên và Email", variant: "destructive" }); return;
    }
    createCandidate.mutate({
      data: {
        fullName: addName.trim(),
        email: addEmail.trim(),
        major: addMajor,
        ...(addGpa ? { gpa: addGpa } : {}),
        schoolId: 1,
        experienceYears: 0,
      },
    });
  };

  const filtered = STUDENTS.filter((s) => {
    const matchSearch = !search || s.name.toLowerCase().includes(search.toLowerCase()) || s.code.includes(search);
    const matchStatus = statusFilter === "Tất cả" || s.status === statusFilter;
    const matchMajor = majorFilter === "Tất cả" || s.major === majorFilter;
    const matchCohort = cohortFilter === "Tất cả" || s.cohort === cohortFilter;
    return matchSearch && matchStatus && matchMajor && matchCohort;
  });

  if (selected) {
    const gpaColor = selected.gpa >= 3.6 ? "text-emerald-600" : selected.gpa >= 3.2 ? "text-blue-600" : "text-amber-600";
    const tabs = [
      { id: "overview", label: "Tổng quan" },
      { id: "academic", label: "Học tập & Bằng cấp" },
      { id: "skills", label: "Kỹ năng & HĐ" },
      { id: "career", label: "Hồ sơ nghề nghiệp" },
      { id: "history", label: "Lịch sử tương tác" },
    ];
    return (
      <SchoolAdminLayout>
        <div className="max-w-5xl mx-auto">
          <button onClick={() => { setSelected(null); setDetailTab("overview"); }} className="text-slate-500 hover:text-slate-800 text-sm mb-4 transition-colors flex items-center gap-1.5">
            ← Quay lại danh sách
          </button>

          {/* Profile Header */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mb-4">
            <div className="bg-gradient-to-r from-violet-600 to-purple-700 h-20" />
            <div className="px-6 pb-5">
              <div className="flex items-end justify-between -mt-10 mb-4">
                <div className="w-20 h-20 rounded-2xl bg-white border-4 border-white shadow-lg flex items-center justify-center text-violet-700 font-extrabold text-2xl">
                  {selected.name[0]}
                </div>
                <div className="flex gap-2 mt-2">
                  <Button variant="outline" size="sm" className="rounded-xl gap-1.5" onClick={() => toast({ title: `Chỉnh sửa hồ sơ ${selected.name}`, description: "Mở form chỉnh sửa thông tin sinh viên." })}><Edit className="w-3.5 h-3.5" />Chỉnh sửa</Button>
                  <Button size="sm" className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5" onClick={() => toast({ title: "Xuất hồ sơ sinh viên", description: `Đang tạo PDF hồ sơ của ${selected.name}...` })}><Download className="w-3.5 h-3.5" />Xuất hồ sơ</Button>
                </div>
              </div>
              <div className="flex items-start justify-between flex-wrap gap-3">
                <div>
                  <div className="flex items-center gap-3 flex-wrap mb-1">
                    <h2 className="text-2xl font-extrabold text-slate-800">{selected.name}</h2>
                    <Badge className={STATUS_BADGE[selected.status]}>{selected.status}</Badge>
                    {selected.gpa >= 3.6 && <Badge className="bg-amber-100 text-amber-700 border-amber-200"><Star className="w-3 h-3 mr-1 fill-amber-500" />Xuất sắc</Badge>}
                    {selected.gpa === 4.0 && <Badge className="bg-purple-100 text-purple-700 border-purple-200">🏆 Thủ khoa</Badge>}
                  </div>
                  <p className="text-slate-500 text-sm">{selected.faculty} · {selected.major} · {selected.cohort} · {selected.year}</p>
                  <p className="text-xs text-slate-400 mt-0.5 font-mono">MSSV: {selected.code}</p>
                </div>
                <div className={`text-center bg-slate-50 rounded-2xl px-5 py-3 border border-slate-100`}>
                  <div className={`text-3xl font-extrabold ${gpaColor}`}>{selected.gpa.toFixed(2)}</div>
                  <div className="text-xs text-slate-400 mt-0.5">GPA / 4.0</div>
                </div>
              </div>
            </div>
          </div>

          {/* Quick info bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
            {[
              [Mail, "Email", selected.email],
              [Phone, "Điện thoại", selected.phone],
              [MapPin, "Địa chỉ", selected.address],
              [Calendar, "Tốt nghiệp dự kiến", selected.expectedGraduation],
            ].map(([Icon, label, val]: any) => (
              <div key={label} className="bg-white rounded-2xl border border-slate-100 p-3 flex items-start gap-2.5">
                <Icon className="w-4 h-4 text-violet-500 shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <div className="text-xs text-slate-400">{label}</div>
                  <div className="text-sm font-semibold text-slate-700 truncate">{val}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-2xl border border-slate-100 overflow-hidden">
            <div className="border-b border-slate-100 flex overflow-x-auto">
              {tabs.map((t) => (
                <button key={t.id} onClick={() => setDetailTab(t.id as any)}
                  className={`px-5 py-3.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-all ${detailTab === t.id ? "border-violet-500 text-violet-700 bg-violet-50/40" : "border-transparent text-slate-500 hover:text-slate-700"}`}>
                  {t.label}
                </button>
              ))}
            </div>

            <div className="p-5">
              {/* OVERVIEW TAB */}
              {detailTab === "overview" && (
                <div className="space-y-5">
                  {/* Personal info grid */}
                  <div>
                    <h3 className="font-extrabold text-slate-700 mb-3 flex items-center gap-2"><User className="w-4 h-4 text-violet-500" />Thông tin cá nhân</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      {[
                        ["Họ và tên", selected.name],
                        ["Giới tính", selected.gender],
                        ["Ngày sinh", selected.dob],
                        ["MSSV", selected.code],
                        ["Khoa", selected.faculty],
                        ["Chuyên ngành", selected.major],
                        ["Năm học", selected.year],
                        ["Tốt nghiệp dự kiến", selected.expectedGraduation],
                        ["Email", selected.email],
                        ["Điện thoại", selected.phone],
                        ["Địa chỉ", selected.address],
                        ["Trạng thái", selected.status],
                      ].map(([k, v]) => (
                        <div key={k as string} className="bg-slate-50 rounded-xl p-3">
                          <div className="text-xs text-slate-400 mb-0.5">{k}</div>
                          <div className="text-sm font-semibold text-slate-800 truncate">{v}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Internship & Employment */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="bg-blue-50 border border-blue-100 rounded-2xl p-4">
                      <h3 className="font-bold text-blue-800 mb-3 flex items-center gap-2"><GraduationCap className="w-4 h-4" />Thực tập</h3>
                      {selected.internship ? (
                        <div>
                          <div className="font-extrabold text-blue-900">{selected.internship}</div>
                          {selected.internshipPeriod && <div className="text-xs text-blue-600 mt-1 flex items-center gap-1"><Clock className="w-3 h-3" />{selected.internshipPeriod}</div>}
                        </div>
                      ) : <p className="text-sm text-blue-400 italic">Chưa có thông tin thực tập</p>}
                    </div>
                    <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4">
                      <h3 className="font-bold text-emerald-800 mb-3 flex items-center gap-2"><Briefcase className="w-4 h-4" />Việc làm</h3>
                      {selected.company ? (
                        <div className="font-extrabold text-emerald-900">{selected.company}</div>
                      ) : <p className="text-sm text-emerald-400 italic">Chưa có thông tin việc làm</p>}
                    </div>
                  </div>

                  {/* Emergency Contact */}
                  <div className="bg-red-50 border border-red-100 rounded-2xl p-4">
                    <h3 className="font-bold text-red-800 mb-3 flex items-center gap-2"><Heart className="w-4 h-4" />Người liên hệ khẩn cấp</h3>
                    <div className="grid grid-cols-3 gap-3 text-sm">
                      <div><div className="text-xs text-red-400 mb-0.5">Họ tên</div><div className="font-semibold text-red-900">{selected.emergency.name}</div></div>
                      <div><div className="text-xs text-red-400 mb-0.5">Quan hệ</div><div className="font-semibold text-red-900">{selected.emergency.relationship}</div></div>
                      <div><div className="text-xs text-red-400 mb-0.5">Điện thoại</div><a href={`tel:${selected.emergency.phone}`} className="font-semibold text-red-700 hover:underline">{selected.emergency.phone}</a></div>
                    </div>
                  </div>
                </div>
              )}

              {/* ACADEMIC TAB */}
              {detailTab === "academic" && (
                <div className="space-y-5">
                  {/* Education stats */}
                  <div>
                    <h3 className="font-extrabold text-slate-700 mb-3 flex items-center gap-2"><BookOpen className="w-4 h-4 text-violet-500" />Kết quả học tập</h3>
                    <div className="grid grid-cols-3 gap-4">
                      {[
                        ["GPA", selected.gpa.toFixed(2) + " / 4.0", selected.gpa >= 3.6 ? "text-emerald-600 bg-emerald-50 border-emerald-200" : "text-blue-600 bg-blue-50 border-blue-200"],
                        ["Tín chỉ tích lũy", `${selected.credits} TC`, "text-slate-800 bg-slate-50 border-slate-200"],
                        ["Tốt nghiệp dự kiến", selected.expectedGraduation, "text-violet-700 bg-violet-50 border-violet-200"],
                      ].map(([l, v, c]) => (
                        <div key={l as string} className={`border rounded-2xl p-4 text-center ${c}`}>
                          <div className="text-2xl font-extrabold">{v}</div>
                          <div className="text-xs mt-1 opacity-70">{l}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Certificates */}
                  <div>
                    <h3 className="font-extrabold text-slate-700 mb-3 flex items-center gap-2"><Award className="w-4 h-4 text-amber-500" />Chứng chỉ</h3>
                    {selected.certificates.length > 0 ? (
                      <div className="space-y-2">
                        {selected.certificates.map((cert, i) => (
                          <div key={i} className="flex items-center gap-4 bg-amber-50 border border-amber-100 rounded-2xl px-4 py-3">
                            <Award className="w-5 h-5 text-amber-500 shrink-0" />
                            <div className="flex-1">
                              <div className="font-bold text-slate-800">{cert.name}</div>
                              <div className="text-xs text-slate-500">{cert.issuer}</div>
                            </div>
                            <div className="text-right">
                              <div className="font-bold text-amber-700">{cert.score}</div>
                              <div className="text-xs text-slate-400">HH: {cert.expiry}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : <p className="text-sm text-slate-400 italic">Chưa có chứng chỉ</p>}
                  </div>
                </div>
              )}

              {/* SKILLS TAB */}
              {detailTab === "skills" && (
                <div className="space-y-5">
                  <div>
                    <h3 className="font-extrabold text-slate-700 mb-3 flex items-center gap-2"><Zap className="w-4 h-4 text-teal-500" />Kỹ năng chuyên môn</h3>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                      {selected.skills.map((skill, i) => (
                        <div key={i} className="flex items-center justify-between bg-slate-50 border border-slate-100 rounded-xl px-4 py-2.5">
                          <span className="font-semibold text-slate-700 text-sm">{skill.name}</span>
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${SKILL_LEVEL[skill.level] ?? "bg-slate-100 text-slate-500"}`}>{skill.level}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <h3 className="font-extrabold text-slate-700 mb-3 flex items-center gap-2"><Activity className="w-4 h-4 text-blue-500" />Hoạt động ngoại khóa</h3>
                    {selected.activities.length > 0 ? (
                      <div className="space-y-2">
                        {selected.activities.map((act, i) => (
                          <div key={i} className="flex items-center gap-3 bg-blue-50 border border-blue-100 rounded-2xl px-4 py-3">
                            <div className="w-8 h-8 bg-blue-200 rounded-xl flex items-center justify-center text-blue-700 font-bold text-xs shrink-0">{i+1}</div>
                            <div className="flex-1">
                              <div className="font-bold text-slate-800">{act.name}</div>
                              <div className="text-xs text-slate-500">Vai trò: {act.role}</div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : <p className="text-sm text-slate-400 italic">Chưa có hoạt động ngoại khóa</p>}
                  </div>
                </div>
              )}

              {/* CAREER TAB */}
              {detailTab === "career" && (
                <div className="space-y-5">
                  <div>
                    <h3 className="font-extrabold text-slate-700 mb-3 flex items-center gap-2"><Target className="w-4 h-4 text-teal-500" />Hồ sơ nghề nghiệp</h3>
                    <div className="grid grid-cols-2 gap-4">
                      {[
                        ["Ngành quan tâm", selected.careerProfile.interest],
                        ["Mức lương kỳ vọng", selected.careerProfile.expectedSalary],
                        ["Khu vực mong muốn", selected.careerProfile.preferredLocation],
                        ["Loại công việc", selected.careerProfile.jobType],
                      ].map(([l, v]) => (
                        <div key={l as string} className="bg-teal-50 border border-teal-100 rounded-2xl p-4">
                          <div className="text-xs text-teal-500 mb-1">{l}</div>
                          <div className="font-extrabold text-slate-800">{v}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* AI Match */}
                  <div className="bg-gradient-to-r from-violet-600 to-purple-700 rounded-2xl p-5 text-white">
                    <div className="flex items-center gap-2 mb-3 font-extrabold"><Zap className="w-4 h-4" />AI Job Matching</div>
                    <div className="space-y-2">
                      {[
                        ["VinAI Research", "AI/ML Engineer", "97%"],
                        ["FPT Software", "Backend Engineer", "89%"],
                        ["Viettel Digital", "Software Engineer", "82%"],
                      ].map(([company, role, pct]) => (
                        <div key={company as string} className="flex items-center justify-between bg-white/15 rounded-xl px-3 py-2">
                          <div><div className="font-semibold text-sm">{company}</div><div className="text-xs text-white/70">{role}</div></div>
                          <div className="font-extrabold text-emerald-300">{pct}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* HISTORY TAB */}
              {detailTab === "history" && (
                <div>
                  <h3 className="font-extrabold text-slate-700 mb-4 flex items-center gap-2"><Clock className="w-4 h-4 text-slate-400" />Lịch sử tương tác</h3>
                  {selected.activities_history.length > 0 ? (
                    <div className="relative pl-6">
                      <div className="absolute left-2 top-0 bottom-0 w-0.5 bg-slate-200" />
                      {selected.activities_history.map((act, i) => {
                        const cfg = ACTIVITY_TYPE[act.type] ?? { icon: "📌", color: "text-slate-600" };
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
                      <Clock className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">Chưa có lịch sử tương tác</p>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </SchoolAdminLayout>
    );
  }

  return (
    <SchoolAdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Quản lý Sinh viên</h1>
            <p className="text-slate-500 text-sm mt-0.5">{STUDENTS.length} sinh viên đang quản lý</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => toast({ title: "Xuất danh sách sinh viên", description: "Đang tải xuống file Excel danh sách sinh viên..." })}><Download className="w-4 h-4" />Xuất</Button>
            <Button variant="outline" size="sm" className="gap-1.5" onClick={() => setShowImport(true)}><Upload className="w-4 h-4" />Import Excel</Button>
            <Button size="sm" className="bg-violet-600 hover:bg-violet-500 gap-1.5" onClick={() => setShowAddStudent(true)}><Plus className="w-4 h-4" />Thêm sinh viên</Button>
          </div>
        </div>

        <div className="grid grid-cols-4 gap-3 mb-5">
          {[
            ["Tổng số", STUDENTS.length, "text-slate-800"],
            ["Đang học", STUDENTS.filter(s=>s.status==="Đang học").length, "text-slate-600"],
            ["Đang thực tập", STUDENTS.filter(s=>s.status==="Đang thực tập").length, "text-blue-700"],
            ["Có việc làm", STUDENTS.filter(s=>s.status==="Có việc làm").length, "text-emerald-700"],
          ].map(([label, count, color]) => (
            <div key={label as string} className="bg-white rounded-2xl border border-slate-100 p-4 text-center">
              <div className={`text-2xl font-extrabold ${color}`}>{count as number}</div>
              <div className="text-xs text-slate-500 mt-0.5">{label as string}</div>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-4 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input className="pl-9 h-9" placeholder="Tìm tên, mã SV..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm bg-white" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {STATUS_OPTIONS.map((s) => <option key={s}>{s}</option>)}
          </select>
          <select className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm bg-white" value={majorFilter} onChange={(e) => setMajorFilter(e.target.value)}>
            {MAJOR_OPTIONS.map((m) => <option key={m}>{m}</option>)}
          </select>
          <select className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm bg-white" value={cohortFilter} onChange={(e) => setCohortFilter(e.target.value)}>
            {COHORT_OPTIONS.map((c) => <option key={c}>{c}</option>)}
          </select>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="bg-slate-50/60 border-b border-slate-100">
                <th className="text-left px-5 py-3 text-slate-500 font-medium">Sinh viên</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden md:table-cell">Ngành</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden md:table-cell">Khóa</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium">GPA</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium hidden sm:table-cell">Kỹ năng</th>
                <th className="text-left px-4 py-3 text-slate-500 font-medium">Trạng thái</th>
                <th className="text-right px-4 py-3 text-slate-500 font-medium">Xem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-slate-50/50 transition-colors cursor-pointer" onClick={() => { setSelected(s); setDetailTab("overview"); }}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-violet-100 flex items-center justify-center text-violet-700 font-bold text-xs shrink-0">{s.name[0]}</div>
                      <div>
                        <p className="font-semibold text-slate-800">{s.name}</p>
                        <p className="text-xs font-mono text-slate-400">{s.code}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-600 hidden md:table-cell text-xs">{s.major}</td>
                  <td className="px-4 py-3 text-slate-500 hidden md:table-cell text-xs">{s.cohort}</td>
                  <td className="px-4 py-3">
                    <span className={`font-extrabold ${s.gpa >= 3.6 ? "text-emerald-600" : s.gpa >= 3.2 ? "text-blue-600" : "text-slate-600"}`}>{s.gpa.toFixed(1)}</span>
                    {s.gpa >= 3.6 && <Star className="inline w-3 h-3 text-amber-400 fill-amber-400 ml-1" />}
                  </td>
                  <td className="px-4 py-3 hidden sm:table-cell">
                    <div className="flex flex-wrap gap-1">
                      {s.skills.slice(0,2).map(sk => <span key={sk.name} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{sk.name}</span>)}
                      {s.skills.length > 2 && <span className="text-xs text-slate-400">+{s.skills.length-2}</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3"><Badge className={STATUS_BADGE[s.status] + " text-xs"}>{s.status}</Badge></td>
                  <td className="px-4 py-3 text-right"><ChevronRight className="w-4 h-4 text-slate-300 ml-auto" /></td>
                </tr>
              ))}
            </tbody>
          </table>
          {filtered.length === 0 && (
            <div className="text-center py-12 text-slate-400">
              <Users className="w-10 h-10 mx-auto mb-2 opacity-30" />
              <p>Không tìm thấy sinh viên</p>
            </div>
          )}
        </div>
      </div>

      {showImport && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowImport(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-slate-800 mb-2">Import danh sách sinh viên</h2>
            <p className="text-sm text-slate-500 mb-5">Tải lên file Excel (.xlsx) hoặc CSV. Tải template mẫu để điền đúng định dạng.</p>
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-8 text-center mb-4 hover:border-violet-400 transition-colors cursor-pointer">
              <Upload className="w-8 h-8 mx-auto mb-2 text-slate-300" />
              <p className="text-sm text-slate-500">Kéo file vào đây hoặc <span className="text-violet-600 font-medium">chọn file</span></p>
              <p className="text-xs text-slate-400 mt-1">Hỗ trợ .xlsx, .csv — tối đa 5MB</p>
            </div>
            <Button variant="ghost" size="sm" className="w-full text-violet-600 mb-4" onClick={() => toast({ title: "Tải template mẫu", description: "Đang tải xuống file template Excel..." })}><Download className="w-4 h-4 mr-1.5" />Tải template mẫu</Button>
            <div className="flex gap-3">
              <Button variant="outline" className="flex-1" onClick={() => setShowImport(false)}>Huỷ</Button>
              <Button className="flex-1 bg-violet-600 hover:bg-violet-500" onClick={() => { setShowImport(false); toast({ title: "Đã import 45 sinh viên thành công" }); }}>Import</Button>
            </div>
          </div>
        </div>
      )}

      {showAddStudent && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowAddStudent(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-extrabold text-slate-800">Thêm sinh viên mới</h2>
              <button onClick={() => setShowAddStudent(false)} className="text-slate-400 hover:text-slate-600"><X className="w-5 h-5" /></button>
            </div>
            <div className="space-y-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">Họ và tên <span className="text-red-400">*</span></label>
                <Input value={addName} onChange={(e) => setAddName(e.target.value)} placeholder="Nguyễn Văn A" className="rounded-xl" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">Email <span className="text-red-400">*</span></label>
                <Input type="email" value={addEmail} onChange={(e) => setAddEmail(e.target.value)} placeholder="sinhvien@stu.edu.vn" className="rounded-xl" />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">Chuyên ngành</label>
                <select className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm bg-white" value={addMajor} onChange={(e) => setAddMajor(e.target.value)}>
                  {["Công nghệ Thông tin","Kỹ thuật Phần mềm","Khoa học Máy tính","Kỹ thuật Điện tử","Quản trị Kinh doanh","Tài chính Ngân hàng","Luật","Marketing"].map((m) => <option key={m}>{m}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 mb-1 block">GPA (0–4)</label>
                <Input type="number" min="0" max="4" step="0.01" value={addGpa} onChange={(e) => setAddGpa(e.target.value)} placeholder="3.50" className="rounded-xl" />
              </div>
            </div>
            <div className="flex gap-3 mt-5">
              <Button variant="outline" className="flex-1" disabled={createCandidate.isPending} onClick={() => setShowAddStudent(false)}>Huỷ</Button>
              <Button className="flex-1 bg-violet-600 hover:bg-violet-500 gap-1.5" disabled={createCandidate.isPending} onClick={handleAddStudent}>
                <Plus className="w-4 h-4" />
                {createCandidate.isPending ? "Đang thêm..." : "Thêm sinh viên"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </SchoolAdminLayout>
  );
}
