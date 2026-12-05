import { useState } from "react";
import DashboardLayout from "@/components/layout/DashboardLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  GraduationCap, Clock, Search, CheckCircle, XCircle,
  FileText, Star, BarChart3, ChevronDown, Eye,
  BookOpen, Calendar, User, Building2, Download,
  TrendingUp, AlertCircle, Edit3,
} from "lucide-react";

type Tab = "approval" | "diary" | "grading" | "report";

const MOCK_PENDING = [
  {
    id: 1, student: "Nguyễn Minh Anh", school: "ĐHBK Hà Nội", major: "Công nghệ Thông tin",
    position: "Frontend Engineering Intern", startDate: "2026-07-01", endDate: "2026-09-30",
    gpa: 3.7, skills: ["React", "TypeScript", "Figma"], status: "pending", appliedAt: "2026-06-08",
    cv: "CV_NguyenMinhAnh.pdf", coverLetter: "Kính gửi...",
  },
  {
    id: 2, student: "Trần Thu Hà", school: "ĐH Kinh tế Quốc dân", major: "Hệ thống Thông tin",
    position: "Business Analyst Intern", startDate: "2026-07-15", endDate: "2026-10-15",
    gpa: 3.5, skills: ["SQL", "Excel", "Power BI"], status: "pending", appliedAt: "2026-06-09",
    cv: "CV_TranThuHa.pdf", coverLetter: "Kính gửi...",
  },
  {
    id: 3, student: "Lê Văn Hoàng", school: "ĐHQGHN", major: "Kỹ thuật Phần mềm",
    position: "Backend Engineering Intern", startDate: "2026-07-01", endDate: "2026-09-30",
    gpa: 3.9, skills: ["Java", "Spring Boot", "MySQL"], status: "pending", appliedAt: "2026-06-10",
    cv: "CV_LeVanHoang.pdf", coverLetter: "Kính gửi...",
  },
];

const MOCK_DIARY = [
  {
    id: 1, student: "Phạm Hồng Quân", position: "Frontend Engineering Intern",
    week: 4, startDate: "2026-06-01",
    entries: [
      { date: "02/06", title: "Thiết lập môi trường phát triển & onboarding", hours: 8, status: "approved" },
      { date: "03/06", title: "Học codebase React + TypeScript của dự án", hours: 7, status: "approved" },
      { date: "04/06", title: "Fix bug #1234 – Form validation", hours: 6, status: "pending" },
      { date: "05/06", title: "Code review và refactor component", hours: 8, status: "pending" },
    ],
    mentorNote: "Sinh viên chủ động học hỏi và thích nghi tốt với quy trình làm việc.",
  },
  {
    id: 2, student: "Hoàng Việt Anh", position: "Backend Engineering Intern",
    week: 2, startDate: "2026-06-15",
    entries: [
      { date: "15/06", title: "Nghiên cứu kiến trúc microservices của hệ thống", hours: 8, status: "approved" },
      { date: "16/06", title: "Implement API endpoint GET /products", hours: 7, status: "pending" },
    ],
    mentorNote: "",
  },
];

const MOCK_GRADING = [
  {
    id: 1, student: "Nguyễn Thị Lan", school: "ĐH FPT", position: "Data Analyst Intern",
    period: "01/04/2026 – 30/06/2026",
    criteria: [
      { name: "Chuyên môn kỹ thuật", weight: 30, score: 8.5, maxScore: 10 },
      { name: "Tinh thần học hỏi & chủ động", weight: 20, score: 9.0, maxScore: 10 },
      { name: "Làm việc nhóm & giao tiếp", weight: 20, score: 8.0, maxScore: 10 },
      { name: "Chất lượng công việc nộp", weight: 20, score: 8.5, maxScore: 10 },
      { name: "Đúng hạn & kỷ luật", weight: 10, score: 9.5, maxScore: 10 },
    ],
    finalScore: null as number | null,
    recommendation: "",
    graded: false,
  },
  {
    id: 2, student: "Trần Minh Đức", school: "ĐHBK Hà Nội", position: "Frontend Engineering Intern",
    period: "01/03/2026 – 31/05/2026",
    criteria: [
      { name: "Chuyên môn kỹ thuật", weight: 30, score: 9.0, maxScore: 10 },
      { name: "Tinh thần học hỏi & chủ động", weight: 20, score: 9.5, maxScore: 10 },
      { name: "Làm việc nhóm & giao tiếp", weight: 20, score: 8.5, maxScore: 10 },
      { name: "Chất lượng công việc nộp", weight: 20, score: 9.0, maxScore: 10 },
      { name: "Đúng hạn & kỷ luật", weight: 10, score: 10, maxScore: 10 },
    ],
    finalScore: 9.1,
    recommendation: "Xuất sắc – Đề nghị tuyển dụng sau tốt nghiệp",
    graded: true,
  },
];

const REPORT_STATS = [
  { label: "Thực tập sinh hiện tại", value: 8, change: "+2", trend: "up", icon: GraduationCap, color: "text-blue-600 bg-blue-50" },
  { label: "Đã hoàn thành", value: 24, change: "+6", trend: "up", icon: CheckCircle, color: "text-green-600 bg-green-50" },
  { label: "Chờ phê duyệt", value: 3, change: "+3", trend: "neutral", icon: Clock, color: "text-amber-600 bg-amber-50" },
  { label: "Điểm trung bình", value: "8.4/10", change: "+0.3", trend: "up", icon: Star, color: "text-violet-600 bg-violet-50" },
];

export default function InternshipManagement() {
  const [activeTab, setActiveTab] = useState<Tab>("approval");
  const [searchApproval, setSearchApproval] = useState("");
  const [approved, setApproved] = useState<number[]>([]);
  const [rejected, setRejected] = useState<number[]>([]);
  const [selectedIntern, setSelectedIntern] = useState<typeof MOCK_PENDING[0] | null>(null);
  const [gradingData, setGradingData] = useState<typeof MOCK_GRADING>(MOCK_GRADING);
  const [mentorNotes, setMentorNotes] = useState<Record<number, string>>({});
  const { toast } = useToast();

  const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: "approval", label: "Chờ phê duyệt", icon: CheckCircle },
    { id: "diary", label: "Nhật ký thực tập", icon: BookOpen },
    { id: "grading", label: "Chấm điểm", icon: Star },
    { id: "report", label: "Báo cáo", icon: BarChart3 },
  ];

  const handleApprove = (id: number) => {
    setApproved((a) => [...a, id]);
    toast({ title: "Đã phê duyệt hồ sơ thực tập", description: "Email thông báo đã được gửi cho sinh viên." });
  };

  const handleReject = (id: number) => {
    setRejected((r) => [...r, id]);
    toast({ title: "Đã từ chối hồ sơ thực tập", variant: "destructive" });
  };

  const calcFinalScore = (criteria: typeof MOCK_GRADING[0]["criteria"]) =>
    criteria.reduce((sum, c) => sum + (c.score * c.weight) / 100, 0);

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto">
        <div className="mb-6 flex items-start justify-between">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Quản lý Thực tập</h1>
            <p className="text-slate-500 text-sm mt-1">Phê duyệt, theo dõi nhật ký và chấm điểm sinh viên thực tập.</p>
          </div>
          <Button size="sm" className="gap-2">
            <GraduationCap className="w-4 h-4" />
            Đăng tin thực tập mới
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-slate-100 p-1 rounded-2xl mb-6">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all flex-1 justify-center ${
                  activeTab === tab.id ? "bg-white shadow-sm text-slate-800" : "text-slate-500 hover:text-slate-700"
                }`}
              >
                <Icon className="w-4 h-4" />
                {tab.label}
                {tab.id === "approval" && MOCK_PENDING.filter((p) => !approved.includes(p.id) && !rejected.includes(p.id)).length > 0 && (
                  <span className="bg-amber-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
                    {MOCK_PENDING.filter((p) => !approved.includes(p.id) && !rejected.includes(p.id)).length}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Approval Tab */}
        {activeTab === "approval" && (
          <div>
            <div className="flex items-center gap-3 mb-5">
              <div className="relative flex-1 max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <Input className="pl-9" placeholder="Tìm sinh viên..." value={searchApproval} onChange={(e) => setSearchApproval(e.target.value)} />
              </div>
              <Badge variant="outline" className="text-amber-700 border-amber-300 bg-amber-50">
                {MOCK_PENDING.filter((p) => !approved.includes(p.id) && !rejected.includes(p.id)).length} chờ duyệt
              </Badge>
            </div>

            <div className="space-y-4">
              {MOCK_PENDING.filter((p) =>
                !searchApproval || p.student.toLowerCase().includes(searchApproval.toLowerCase())
              ).map((intern) => {
                const isApproved = approved.includes(intern.id);
                const isRejected = rejected.includes(intern.id);

                return (
                  <div key={intern.id} className={`bg-white rounded-2xl border shadow-sm p-5 ${isApproved ? "border-green-200 bg-green-50/30" : isRejected ? "border-red-200 bg-red-50/20" : "border-slate-100"}`}>
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center shrink-0">
                        <User className="w-6 h-6 text-indigo-500" />
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <h3 className="font-bold text-slate-800">{intern.student}</h3>
                            <p className="text-sm text-slate-500">{intern.school} · {intern.major}</p>
                          </div>
                          <div>
                            {isApproved ? (
                              <Badge className="bg-green-100 text-green-700 border-green-200">
                                <CheckCircle className="w-3 h-3 mr-1" />Đã phê duyệt
                              </Badge>
                            ) : isRejected ? (
                              <Badge className="bg-red-100 text-red-700 border-red-200">
                                <XCircle className="w-3 h-3 mr-1" />Đã từ chối
                              </Badge>
                            ) : (
                              <Badge className="bg-amber-100 text-amber-700 border-amber-200">
                                <Clock className="w-3 h-3 mr-1" />Chờ duyệt
                              </Badge>
                            )}
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
                          <div className="bg-slate-50 rounded-xl p-2.5">
                            <p className="text-xs text-slate-400">Vị trí</p>
                            <p className="text-sm font-medium text-slate-700 truncate">{intern.position}</p>
                          </div>
                          <div className="bg-slate-50 rounded-xl p-2.5">
                            <p className="text-xs text-slate-400">Thời gian</p>
                            <p className="text-sm font-medium text-slate-700">
                              {new Date(intern.startDate).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" })} –{" "}
                              {new Date(intern.endDate).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })}
                            </p>
                          </div>
                          <div className="bg-slate-50 rounded-xl p-2.5">
                            <p className="text-xs text-slate-400">GPA</p>
                            <p className="text-sm font-bold text-indigo-600">{intern.gpa}/4.0</p>
                          </div>
                          <div className="bg-slate-50 rounded-xl p-2.5">
                            <p className="text-xs text-slate-400">Kỹ năng</p>
                            <p className="text-sm text-slate-700">{intern.skills.join(", ")}</p>
                          </div>
                        </div>

                        {!isApproved && !isRejected && (
                          <div className="flex items-center gap-2 mt-4">
                            <Button size="sm" className="bg-green-600 hover:bg-green-500 h-8 px-4 gap-1.5" onClick={() => handleApprove(intern.id)}>
                              <CheckCircle className="w-3.5 h-3.5" />Phê duyệt
                            </Button>
                            <Button size="sm" variant="outline" className="h-8 px-4 gap-1.5 text-red-600 border-red-200 hover:bg-red-50" onClick={() => handleReject(intern.id)}>
                              <XCircle className="w-3.5 h-3.5" />Từ chối
                            </Button>
                            <Button size="sm" variant="ghost" className="h-8 px-4 gap-1.5 text-slate-600" onClick={() => setSelectedIntern(intern)}>
                              <Eye className="w-3.5 h-3.5" />Xem CV
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Diary Tab */}
        {activeTab === "diary" && (
          <div className="space-y-6">
            {MOCK_DIARY.map((diary) => (
              <div key={diary.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center">
                      <User className="w-5 h-5 text-indigo-500" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-800">{diary.student}</h3>
                      <p className="text-sm text-slate-500">{diary.position} · Tuần {diary.week} kể từ {new Date(diary.startDate).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" })}</p>
                    </div>
                  </div>
                  <Button size="sm" variant="outline" className="h-8 gap-1.5">
                    <Edit3 className="w-3.5 h-3.5" />Nhận xét
                  </Button>
                </div>

                <div className="space-y-2 mb-4">
                  {diary.entries.map((entry, i) => (
                    <div key={i} className="flex items-center gap-3 bg-slate-50 rounded-xl p-3">
                      <div className={`w-2 h-2 rounded-full shrink-0 ${entry.status === "approved" ? "bg-green-500" : "bg-amber-500"}`} />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-mono text-slate-400 shrink-0">{entry.date}</span>
                          <span className="text-sm text-slate-700 truncate">{entry.title}</span>
                        </div>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        <span className="text-xs text-slate-400">{entry.hours}h</span>
                        <Badge className={`text-xs ${entry.status === "approved" ? "bg-green-100 text-green-700 border-green-200" : "bg-amber-100 text-amber-700 border-amber-200"}`}>
                          {entry.status === "approved" ? "Đã duyệt" : "Chờ duyệt"}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>

                {diary.entries.some((e) => e.status === "pending") && (
                  <div className="flex items-start gap-3 mb-4">
                    <div className="flex-1">
                      <Textarea
                        className="resize-none text-sm"
                        rows={2}
                        placeholder="Nhận xét của mentor về tuần này..."
                        value={mentorNotes[diary.id] ?? diary.mentorNote}
                        onChange={(e) => setMentorNotes((n) => ({ ...n, [diary.id]: e.target.value }))}
                      />
                    </div>
                    <Button
                      size="sm"
                      className="shrink-0 bg-green-600 hover:bg-green-500 h-9"
                      onClick={() => toast({ title: "Đã duyệt nhật ký tuần " + diary.week, description: diary.student })}
                    >
                      Duyệt cả tuần
                    </Button>
                  </div>
                )}

                {diary.mentorNote && !diary.entries.some((e) => e.status === "pending") && (
                  <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 text-sm text-blue-700">
                    <span className="font-semibold">Nhận xét Mentor: </span>{diary.mentorNote}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Grading Tab */}
        {activeTab === "grading" && (
          <div className="space-y-5">
            {gradingData.map((intern) => {
              const autoScore = calcFinalScore(intern.criteria);

              return (
                <div key={intern.id} className={`bg-white rounded-2xl border shadow-sm p-5 ${intern.graded ? "border-green-200" : "border-slate-100"}`}>
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-xl bg-violet-50 border border-violet-100 flex items-center justify-center">
                        <User className="w-5 h-5 text-violet-500" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-800">{intern.student}</h3>
                          {intern.graded && <Badge className="bg-green-100 text-green-700 border-green-200 text-xs"><CheckCircle className="w-3 h-3 mr-1" />Đã chấm</Badge>}
                        </div>
                        <p className="text-sm text-slate-500">{intern.school} · {intern.position}</p>
                        <p className="text-xs text-slate-400">{intern.period}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className={`text-3xl font-bold ${intern.finalScore !== null ? (intern.finalScore >= 8 ? "text-green-600" : intern.finalScore >= 6 ? "text-amber-600" : "text-red-600") : "text-slate-300"}`}>
                        {intern.finalScore !== null ? intern.finalScore.toFixed(1) : autoScore.toFixed(1)}
                      </div>
                      <div className="text-xs text-slate-400">/ 10.0</div>
                    </div>
                  </div>

                  <div className="space-y-3 mb-4">
                    {intern.criteria.map((crit, ci) => (
                      <div key={crit.name} className="flex items-center gap-3">
                        <div className="w-48 shrink-0">
                          <p className="text-xs font-medium text-slate-600 truncate">{crit.name}</p>
                          <p className="text-xs text-slate-400">Trọng số {crit.weight}%</p>
                        </div>
                        <div className="flex-1">
                          <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${crit.score >= 8 ? "bg-green-500" : crit.score >= 6 ? "bg-amber-500" : "bg-red-500"}`}
                              style={{ width: `${(crit.score / crit.maxScore) * 100}%` }}
                            />
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {intern.graded ? (
                            <span className="text-sm font-bold text-slate-700 w-12 text-right">{crit.score}/{crit.maxScore}</span>
                          ) : (
                            <input
                              type="number"
                              min={0}
                              max={crit.maxScore}
                              step={0.5}
                              className="w-16 border border-slate-200 rounded-lg px-2 py-1 text-sm text-center font-medium"
                              value={crit.score}
                              onChange={(e) => {
                                const newScore = parseFloat(e.target.value) || 0;
                                setGradingData((g) =>
                                  g.map((intern2) =>
                                    intern2.id === intern.id
                                      ? { ...intern2, criteria: intern2.criteria.map((c, j) => j === ci ? { ...c, score: Math.min(c.maxScore, Math.max(0, newScore)) } : c) }
                                      : intern2
                                  )
                                );
                              }}
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {!intern.graded && (
                    <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                      <div className="flex-1">
                        <Input
                          placeholder="Nhận xét & đề xuất tuyển dụng..."
                          className="text-sm"
                        />
                      </div>
                      <Button
                        size="sm"
                        className="bg-violet-600 hover:bg-violet-500 h-9 shrink-0"
                        onClick={() => {
                          setGradingData((g) =>
                            g.map((i2) => i2.id === intern.id ? { ...i2, finalScore: autoScore, graded: true } : i2)
                          );
                          toast({ title: `Đã chấm điểm ${intern.student}`, description: `Điểm: ${autoScore.toFixed(1)}/10` });
                        }}
                      >
                        <Star className="w-3.5 h-3.5 mr-1.5" />
                        Xác nhận điểm
                      </Button>
                      <Button size="sm" variant="outline" className="h-9 gap-1.5 shrink-0">
                        <Download className="w-3.5 h-3.5" />Xuất phiếu
                      </Button>
                    </div>
                  )}

                  {intern.graded && intern.recommendation && (
                    <div className="mt-3 bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-700 flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 shrink-0" />
                      {intern.recommendation}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {/* Report Tab */}
        {activeTab === "report" && (
          <div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
              {REPORT_STATS.map((s) => {
                const Icon = s.icon;
                return (
                  <div key={s.label} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${s.color}`}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="text-2xl font-bold text-slate-800">{s.value}</div>
                    <p className="text-xs text-slate-500 mt-0.5">{s.label}</p>
                    <p className={`text-xs font-medium mt-1 ${s.trend === "up" ? "text-green-600" : "text-slate-400"}`}>
                      {s.change} so với kỳ trước
                    </p>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* By school */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <h3 className="font-bold text-slate-800 mb-4">Phân bổ theo Trường học</h3>
                {[
                  { school: "ĐHBK Hà Nội", count: 5, pct: 42 },
                  { school: "ĐH FPT", count: 4, pct: 33 },
                  { school: "ĐH Kinh tế Quốc dân", count: 2, pct: 17 },
                  { school: "ĐHQGHN", count: 1, pct: 8 },
                ].map((s) => (
                  <div key={s.school} className="mb-3">
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-slate-600">{s.school}</span>
                      <span className="font-semibold text-slate-700">{s.count} SV</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full">
                      <div className="h-full bg-indigo-500 rounded-full" style={{ width: `${s.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>

              {/* By position */}
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <h3 className="font-bold text-slate-800 mb-4">Phân bổ theo Vị trí</h3>
                {[
                  { pos: "Frontend Engineering", count: 4, pct: 50 },
                  { pos: "Backend Engineering", count: 3, pct: 38 },
                  { pos: "Business Analyst", count: 2, pct: 25 },
                  { pos: "Data Analyst", count: 1, pct: 13 },
                ].map((p) => (
                  <div key={p.pos} className="mb-3">
                    <div className="flex items-center justify-between text-sm mb-1">
                      <span className="text-slate-600">{p.pos}</span>
                      <span className="font-semibold text-slate-700">{p.count} SV</span>
                    </div>
                    <div className="h-2 bg-slate-100 rounded-full">
                      <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${p.pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-6 flex gap-3 justify-end">
              <Button variant="outline" className="gap-2">
                <Download className="w-4 h-4" />Xuất báo cáo Excel
              </Button>
              <Button className="gap-2">
                <FileText className="w-4 h-4" />Xuất báo cáo PDF
              </Button>
            </div>
          </div>
        )}
      </div>

      {/* CV Preview Modal */}
      {selectedIntern && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setSelectedIntern(null)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-slate-800 mb-1">Hồ sơ ứng viên</h2>
            <p className="text-sm text-slate-500 mb-4">{selectedIntern.student} – {selectedIntern.position}</p>
            <div className="space-y-3 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">GPA:</span><span className="font-semibold">{selectedIntern.gpa}/4.0</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Trường:</span><span className="font-semibold">{selectedIntern.school}</span></div>
              <div className="flex justify-between"><span className="text-slate-500">Ngành:</span><span className="font-semibold">{selectedIntern.major}</span></div>
              <div><span className="text-slate-500">Kỹ năng:</span> {selectedIntern.skills.map((s) => <Badge key={s} variant="secondary" className="text-xs mr-1">{s}</Badge>)}</div>
            </div>
            <div className="flex gap-3 mt-5">
              <Button variant="outline" className="flex-1" onClick={() => setSelectedIntern(null)}>Đóng</Button>
              <Button className="flex-1 bg-green-600 hover:bg-green-500" onClick={() => { handleApprove(selectedIntern.id); setSelectedIntern(null); }}>
                <CheckCircle className="w-4 h-4 mr-2" />Phê duyệt
              </Button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
