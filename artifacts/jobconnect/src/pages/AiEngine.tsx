import { useState } from "react";
import PublicLayout from "@/components/layout/PublicLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Sparkles, Target, FileText, MessageSquare, TrendingUp,
  ChevronRight, CheckCircle, Briefcase, GraduationCap,
  Building2, Star, ArrowRight, Zap, Brain, Send,
  Users, BarChart3, RefreshCw, Download,
} from "lucide-react";

type Tool = "matching" | "cvbuilder" | "coach" | "recommend";

const MOCK_MATCHES = [
  {
    id: 1, type: "job",
    title: "Senior Frontend Engineer",
    company: "VNG Corporation",
    score: 96,
    salary: "$2000–$3500",
    location: "TP.HCM",
    reasons: ["React/TypeScript 4 năm", "Kinh nghiệm với game UI", "Tiếng Anh tốt"],
    tags: ["React", "TypeScript", "GraphQL"],
  },
  {
    id: 2, type: "job",
    title: "AI/ML Engineer",
    company: "VinAI Research",
    score: 91,
    salary: "$2500–$4500",
    location: "Hà Nội",
    reasons: ["Python & PyTorch", "Background Computer Science", "GPA cao"],
    tags: ["Python", "ML", "PyTorch"],
  },
  {
    id: 3, type: "internship",
    title: "Software Engineering Intern",
    company: "FPT Software",
    score: 88,
    salary: "5–8 triệu/tháng",
    location: "Hà Nội · TP.HCM",
    reasons: ["Sinh viên năm 3", "GPA 3.6+", "Dự án cá nhân tốt"],
    tags: ["Java", "Spring Boot", "MySQL"],
  },
  {
    id: 4, type: "job",
    title: "Data Analyst",
    company: "Techcombank",
    score: 85,
    salary: "$1500–$2500",
    location: "Hà Nội",
    reasons: ["SQL & Power BI", "Background kinh tế", "Phân tích dữ liệu"],
    tags: ["SQL", "Python", "Power BI"],
  },
];

const COACH_MESSAGES = [
  { role: "assistant", content: "Xin chào! Tôi là AI Career Coach của CareerConnect. Tôi có thể giúp bạn định hướng nghề nghiệp, chuẩn bị phỏng vấn, viết cover letter hay lên kế hoạch phát triển sự nghiệp. Bạn muốn bắt đầu từ đâu?" },
];

const QUICK_PROMPTS = [
  "Tôi nên học gì để trở thành Data Scientist?",
  "Làm thế nào để thương lượng lương hiệu quả?",
  "Chuẩn bị gì cho vòng phỏng vấn kỹ thuật?",
  "Career path của một Software Engineer như thế nào?",
];

const MOCK_RECOMMENDATIONS = [
  { id: 1, title: "Full Stack Developer", company: "Shopee Vietnam", match: 94, salary: "$2000–$3000", new: true },
  { id: 2, title: "Product Manager – Fintech", company: "MoMo", match: 89, salary: "$1800–$2800", new: true },
  { id: 3, title: "Backend Engineer – Node.js", company: "Grab Vietnam", match: 87, salary: "$2200–$3500", new: false },
  { id: 4, title: "DevOps Engineer", company: "FPT Cloud", match: 83, salary: "$1800–$3000", new: false },
  { id: 5, title: "AI Product Manager", company: "VinAI", match: 81, salary: "$2000–$3200", new: true },
];

const CV_SECTIONS = ["Thông tin cá nhân", "Tóm tắt chuyên môn", "Kinh nghiệm làm việc", "Học vấn", "Kỹ năng", "Dự án cá nhân", "Chứng chỉ & Giải thưởng"];

const AI_TOOLS = [
  {
    id: "matching" as Tool,
    icon: Target,
    title: "AI Matching",
    subtitle: "Ghép cặp thông minh",
    description: "AI phân tích hồ sơ và đề xuất việc làm/thực tập phù hợp nhất với bạn.",
    gradient: "from-violet-600 to-purple-700",
    iconBg: "bg-violet-100 text-violet-700",
  },
  {
    id: "cvbuilder" as Tool,
    icon: FileText,
    title: "AI CV Builder",
    subtitle: "Sinh CV tự động",
    description: "Tạo CV chuyên nghiệp với AI trong vài phút. Tối ưu hoá cho ATS tự động.",
    gradient: "from-blue-600 to-cyan-700",
    iconBg: "bg-blue-100 text-blue-700",
  },
  {
    id: "coach" as Tool,
    icon: MessageSquare,
    title: "AI Career Coach",
    subtitle: "Tư vấn nghề nghiệp 24/7",
    description: "Chat với AI để được tư vấn định hướng, chuẩn bị phỏng vấn và phát triển sự nghiệp.",
    gradient: "from-emerald-600 to-teal-700",
    iconBg: "bg-emerald-100 text-emerald-700",
  },
  {
    id: "recommend" as Tool,
    icon: TrendingUp,
    title: "AI Job Recommendation",
    subtitle: "Đề xuất việc làm cá nhân hoá",
    description: "Hệ thống học máy liên tục cập nhật danh sách việc làm phù hợp nhất với bạn.",
    gradient: "from-orange-600 to-red-600",
    iconBg: "bg-orange-100 text-orange-700",
  },
];

export default function AiEngine() {
  const [activeTool, setActiveTool] = useState<Tool | null>(null);
  const [matchProfile, setMatchProfile] = useState({ skills: "", experience: "", education: "", preference: "" });
  const [matchLoading, setMatchLoading] = useState(false);
  const [matchResults, setMatchResults] = useState<typeof MOCK_MATCHES | null>(null);
  const [chatMessages, setChatMessages] = useState(COACH_MESSAGES);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [cvStep, setCvStep] = useState(0);
  const [cvData, setCvData] = useState<Record<string, string>>({});

  const handleMatch = async () => {
    setMatchLoading(true);
    await new Promise((r) => setTimeout(r, 1800));
    setMatchResults(MOCK_MATCHES);
    setMatchLoading(false);
  };

  const handleChat = async () => {
    if (!chatInput.trim()) return;
    const userMsg = { role: "user", content: chatInput };
    setChatMessages((m) => [...m, userMsg]);
    setChatInput("");
    setChatLoading(true);
    await new Promise((r) => setTimeout(r, 1200));
    const replies: Record<string, string> = {
      "lương": "Để thương lượng lương hiệu quả, bạn cần: (1) Research mức lương thị trường trên CareerConnect & Glassdoor, (2) Biết giá trị bản thân qua portfolio/kết quả, (3) Không đưa ra con số trước, (4) Đề xuất range thay vì con số cố định. Bạn đang nhắm đến vị trí nào?",
      "phỏng vấn": "Cho vòng phỏng vấn kỹ thuật, hãy chuẩn bị: ✅ LeetCode/HackerRank 2-3 bài/ngày, ✅ Ôn lại System Design cơ bản, ✅ STAR method cho câu hỏi behavioral, ✅ Chuẩn bị 3-5 câu hỏi hỏi ngược interviewer. Bạn phỏng vấn vị trí gì?",
      "data": "Con đường trở thành Data Scientist: 1) Học Python + SQL (3-6 tháng), 2) Statistics & Machine Learning (3-6 tháng), 3) Kaggle competitions & portfolio (3-6 tháng), 4) Apply vị trí Data Analyst trước, 5) Thăng tiến lên Data Scientist. Bạn đang ở bước nào?",
    };
    const key = Object.keys(replies).find((k) => chatInput.toLowerCase().includes(k));
    const reply = key ? replies[key] : "Đó là câu hỏi rất hay! Dựa trên xu hướng thị trường Việt Nam hiện tại, tôi gợi ý bạn nên tập trung vào kỹ năng thực tế và xây dựng portfolio cụ thể. Bạn có muốn tôi phân tích chi tiết hơn về lĩnh vực bạn quan tâm không?";
    setChatMessages((m) => [...m, { role: "assistant", content: reply }]);
    setChatLoading(false);
  };

  if (activeTool) {
    return (
      <PublicLayout>
        <div className="min-h-screen bg-slate-50">
          <div className="bg-white border-b px-4 py-3 flex items-center gap-3">
            <button onClick={() => setActiveTool(null)} className="text-slate-500 hover:text-slate-800 transition-colors text-sm flex items-center gap-1">
              ← Quay lại AI Engine
            </button>
            <span className="text-slate-300">|</span>
            <span className="font-semibold text-slate-800">{AI_TOOLS.find((t) => t.id === activeTool)?.title}</span>
          </div>

          <div className="container mx-auto px-4 py-8 max-w-4xl">
            {/* AI Matching */}
            {activeTool === "matching" && (
              <div>
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-violet-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <Target className="w-8 h-8 text-violet-700" />
                  </div>
                  <h1 className="text-2xl font-bold text-slate-800 mb-2">AI Matching – Ghép cặp thông minh</h1>
                  <p className="text-slate-500">Điền thông tin hồ sơ của bạn, AI sẽ tìm cơ hội phù hợp nhất trong vài giây.</p>
                </div>

                {!matchResults ? (
                  <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
                      <div>
                        <label className="text-sm font-medium text-slate-700 block mb-1">Kỹ năng của bạn</label>
                        <Textarea
                          placeholder="React, Node.js, Python, SQL..."
                          className="resize-none"
                          rows={3}
                          value={matchProfile.skills}
                          onChange={(e) => setMatchProfile((p) => ({ ...p, skills: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-slate-700 block mb-1">Kinh nghiệm làm việc</label>
                        <Textarea
                          placeholder="2 năm Frontend, 1 năm Backend..."
                          className="resize-none"
                          rows={3}
                          value={matchProfile.experience}
                          onChange={(e) => setMatchProfile((p) => ({ ...p, experience: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-slate-700 block mb-1">Học vấn</label>
                        <Input
                          placeholder="ĐHBK Hà Nội – Công nghệ thông tin, GPA 3.6"
                          value={matchProfile.education}
                          onChange={(e) => setMatchProfile((p) => ({ ...p, education: e.target.value }))}
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium text-slate-700 block mb-1">Mức lương mong muốn & Địa điểm</label>
                        <Input
                          placeholder="$1500–$2500 · Hà Nội hoặc Remote"
                          value={matchProfile.preference}
                          onChange={(e) => setMatchProfile((p) => ({ ...p, preference: e.target.value }))}
                        />
                      </div>
                    </div>
                    <Button
                      className="w-full bg-violet-600 hover:bg-violet-500 font-semibold h-11"
                      onClick={handleMatch}
                      disabled={matchLoading}
                    >
                      {matchLoading ? (
                        <><RefreshCw className="w-4 h-4 mr-2 animate-spin" />AI đang phân tích hồ sơ...</>
                      ) : (
                        <><Sparkles className="w-4 h-4 mr-2" />Tìm cơ hội phù hợp</>
                      )}
                    </Button>
                  </div>
                ) : (
                  <div>
                    <div className="flex items-center justify-between mb-5">
                      <h2 className="text-lg font-bold text-slate-800">
                        <Sparkles className="w-5 h-5 text-violet-600 inline mr-2" />
                        AI tìm thấy {matchResults.length} cơ hội phù hợp
                      </h2>
                      <Button variant="outline" size="sm" onClick={() => setMatchResults(null)}>
                        <RefreshCw className="w-4 h-4 mr-2" />Làm lại
                      </Button>
                    </div>
                    <div className="space-y-4">
                      {matchResults.map((job) => (
                        <div key={job.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-all">
                          <div className="flex items-start gap-4">
                            <div className="w-12 h-12 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                              {job.type === "job" ? <Briefcase className="w-6 h-6 text-slate-400" /> : <GraduationCap className="w-6 h-6 text-slate-400" />}
                            </div>
                            <div className="flex-1">
                              <div className="flex items-start justify-between gap-2">
                                <div>
                                  <h3 className="font-bold text-slate-800">{job.title}</h3>
                                  <p className="text-sm text-slate-500">{job.company} · {job.location}</p>
                                </div>
                                <div className="shrink-0 text-right">
                                  <div className={`text-xl font-bold ${job.score >= 90 ? "text-green-600" : "text-blue-600"}`}>{job.score}%</div>
                                  <div className="text-xs text-slate-400">phù hợp</div>
                                </div>
                              </div>
                              <div className="flex flex-wrap gap-1.5 my-2">
                                {job.tags.map((tag) => <Badge key={tag} variant="secondary" className="text-xs">{tag}</Badge>)}
                              </div>
                              <div className="bg-violet-50 rounded-xl p-3 mt-2">
                                <p className="text-xs font-semibold text-violet-700 mb-1.5">Lý do phù hợp:</p>
                                <ul className="space-y-1">
                                  {job.reasons.map((r) => (
                                    <li key={r} className="flex items-center gap-2 text-xs text-violet-700">
                                      <CheckCircle className="w-3 h-3 text-violet-500 shrink-0" />
                                      {r}
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center justify-between mt-4 pt-3 border-t border-slate-100">
                            <span className="text-sm font-semibold text-slate-700">{job.salary}</span>
                            <Button size="sm" className="bg-violet-600 hover:bg-violet-500">Ứng tuyển ngay</Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* AI CV Builder */}
            {activeTool === "cvbuilder" && (
              <div>
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <FileText className="w-8 h-8 text-blue-700" />
                  </div>
                  <h1 className="text-2xl font-bold text-slate-800 mb-2">AI CV Builder</h1>
                  <p className="text-slate-500">Trả lời các câu hỏi đơn giản, AI sẽ tạo CV chuyên nghiệp cho bạn.</p>
                </div>

                <div className="flex gap-2 mb-6 overflow-x-auto">
                  {CV_SECTIONS.map((s, i) => (
                    <div key={s} className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                      i < cvStep ? "bg-blue-100 text-blue-700" : i === cvStep ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-400"
                    }`}>
                      {i < cvStep && <CheckCircle className="w-3 h-3" />}
                      {s}
                    </div>
                  ))}
                </div>

                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
                  <h2 className="font-bold text-slate-800 mb-4">{CV_SECTIONS[cvStep]}</h2>
                  {cvStep === 0 && (
                    <div className="grid grid-cols-2 gap-4">
                      <div><label className="text-sm text-slate-600 block mb-1">Họ và tên</label><Input placeholder="Nguyễn Văn An" onChange={(e) => setCvData((d) => ({ ...d, name: e.target.value }))} /></div>
                      <div><label className="text-sm text-slate-600 block mb-1">Chức danh mục tiêu</label><Input placeholder="Senior Frontend Engineer" onChange={(e) => setCvData((d) => ({ ...d, title: e.target.value }))} /></div>
                      <div><label className="text-sm text-slate-600 block mb-1">Email</label><Input type="email" placeholder="email@example.com" onChange={(e) => setCvData((d) => ({ ...d, email: e.target.value }))} /></div>
                      <div><label className="text-sm text-slate-600 block mb-1">Số điện thoại</label><Input placeholder="0901 234 567" onChange={(e) => setCvData((d) => ({ ...d, phone: e.target.value }))} /></div>
                      <div className="col-span-2"><label className="text-sm text-slate-600 block mb-1">LinkedIn / GitHub / Portfolio</label><Input placeholder="linkedin.com/in/nguyenvanan" onChange={(e) => setCvData((d) => ({ ...d, links: e.target.value }))} /></div>
                    </div>
                  )}
                  {cvStep === 1 && (
                    <div>
                      <label className="text-sm text-slate-600 block mb-1">Mô tả ngắn về bản thân (AI sẽ cải thiện nội dung)</label>
                      <Textarea className="resize-none" rows={4} placeholder="5 năm kinh nghiệm phát triển web với React và Node.js. Đam mê xây dựng sản phẩm có tác động..." onChange={(e) => setCvData((d) => ({ ...d, summary: e.target.value }))} />
                      <p className="text-xs text-blue-600 mt-2 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" />AI sẽ tối ưu hoá đoạn này để thu hút nhà tuyển dụng</p>
                    </div>
                  )}
                  {cvStep >= 2 && (
                    <div>
                      <Textarea className="resize-none" rows={5} placeholder={`Nhập thông tin ${CV_SECTIONS[cvStep].toLowerCase()}...`} onChange={(e) => setCvData((d) => ({ ...d, [cvStep]: e.target.value }))} />
                      <p className="text-xs text-blue-600 mt-2 flex items-center gap-1"><Sparkles className="w-3.5 h-3.5" />AI sẽ định dạng và tối ưu nội dung theo chuẩn ATS</p>
                    </div>
                  )}
                  <div className="flex justify-between mt-6">
                    <Button variant="outline" disabled={cvStep === 0} onClick={() => setCvStep((s) => s - 1)}>Quay lại</Button>
                    {cvStep < CV_SECTIONS.length - 1 ? (
                      <Button className="bg-blue-600 hover:bg-blue-500" onClick={() => setCvStep((s) => s + 1)}>
                        Tiếp theo <ChevronRight className="w-4 h-4 ml-1" />
                      </Button>
                    ) : (
                      <Button className="bg-blue-600 hover:bg-blue-500">
                        <Sparkles className="w-4 h-4 mr-2" />
                        Tạo CV với AI
                      </Button>
                    )}
                  </div>
                </div>

                {cvStep > 0 && (
                  <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-xl flex items-start gap-3">
                    <Brain className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm font-medium text-blue-800">AI đang chuẩn bị CV của bạn</p>
                      <p className="text-xs text-blue-600 mt-0.5">Hoàn thành tất cả các mục để tạo CV đầy đủ. AI sẽ tối ưu từng phần theo chuẩn ATS và xu hướng ngành.</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* AI Career Coach */}
            {activeTool === "coach" && (
              <div>
                <div className="text-center mb-6">
                  <div className="w-16 h-16 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <MessageSquare className="w-8 h-8 text-emerald-700" />
                  </div>
                  <h1 className="text-2xl font-bold text-slate-800 mb-2">AI Career Coach</h1>
                  <p className="text-slate-500">Hỏi bất cứ điều gì về nghề nghiệp — AI sẽ tư vấn 24/7.</p>
                </div>

                <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                  <div className="h-96 overflow-y-auto p-4 space-y-4">
                    {chatMessages.map((msg, i) => (
                      <div key={i} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                        {msg.role === "assistant" && (
                          <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mr-2 mt-1">
                            <Sparkles className="w-4 h-4 text-emerald-600" />
                          </div>
                        )}
                        <div className={`max-w-[80%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                          msg.role === "user" ? "bg-emerald-600 text-white rounded-tr-sm" : "bg-slate-100 text-slate-700 rounded-tl-sm"
                        }`}>
                          {msg.content}
                        </div>
                      </div>
                    ))}
                    {chatLoading && (
                      <div className="flex justify-start">
                        <div className="w-8 h-8 rounded-full bg-emerald-100 flex items-center justify-center shrink-0 mr-2">
                          <Sparkles className="w-4 h-4 text-emerald-600" />
                        </div>
                        <div className="bg-slate-100 rounded-2xl rounded-tl-sm px-4 py-3">
                          <div className="flex gap-1">
                            <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                            <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                            <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-slate-100 p-3">
                    <div className="flex flex-wrap gap-2 mb-3">
                      {QUICK_PROMPTS.map((p) => (
                        <button
                          key={p}
                          className="text-xs bg-emerald-50 border border-emerald-200 text-emerald-700 px-3 py-1.5 rounded-full hover:bg-emerald-100 transition-colors"
                          onClick={() => { setChatInput(p); }}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Hỏi Career Coach của bạn..."
                        value={chatInput}
                        onChange={(e) => setChatInput(e.target.value)}
                        onKeyDown={(e) => e.key === "Enter" && !e.shiftKey && handleChat()}
                        className="flex-1"
                      />
                      <Button className="bg-emerald-600 hover:bg-emerald-500 shrink-0" onClick={handleChat} disabled={chatLoading}>
                        <Send className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* AI Recommendations */}
            {activeTool === "recommend" && (
              <div>
                <div className="text-center mb-8">
                  <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center mx-auto mb-3">
                    <TrendingUp className="w-8 h-8 text-orange-700" />
                  </div>
                  <h1 className="text-2xl font-bold text-slate-800 mb-2">AI Job Recommendation</h1>
                  <p className="text-slate-500">Danh sách việc làm cá nhân hoá, cập nhật liên tục theo hành vi và hồ sơ của bạn.</p>
                </div>

                <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 mb-6 flex items-start gap-3">
                  <Brain className="w-5 h-5 text-orange-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-semibold text-orange-800">AI đang học từ hành vi của bạn</p>
                    <p className="text-xs text-orange-600 mt-0.5">Dựa trên lịch sử tìm kiếm, CV đã upload và vị trí đã xem — AI đề xuất {MOCK_RECOMMENDATIONS.length} việc làm phù hợp nhất hôm nay.</p>
                  </div>
                </div>

                <div className="space-y-3">
                  {MOCK_RECOMMENDATIONS.map((job, i) => (
                    <div key={job.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 hover:shadow-md transition-all flex items-center gap-4">
                      <div className="text-2xl font-bold text-slate-200 w-8 text-center shrink-0">#{i + 1}</div>
                      <div className="w-12 h-12 rounded-xl bg-orange-50 border border-orange-100 flex items-center justify-center shrink-0">
                        <Briefcase className="w-6 h-6 text-orange-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-slate-800 truncate">{job.title}</h3>
                          {job.new && <Badge className="bg-blue-100 text-blue-700 border-blue-200 text-xs shrink-0">Mới</Badge>}
                        </div>
                        <p className="text-sm text-slate-500">{job.company} · {job.salary}</p>
                      </div>
                      <div className="shrink-0 text-center">
                        <div className={`text-lg font-bold ${job.match >= 90 ? "text-green-600" : "text-orange-600"}`}>{job.match}%</div>
                        <div className="text-xs text-slate-400">phù hợp</div>
                      </div>
                      <Button size="sm" className="bg-orange-600 hover:bg-orange-500 shrink-0">Xem</Button>
                    </div>
                  ))}
                </div>

                <div className="mt-6 text-center">
                  <Button variant="outline" className="gap-2">
                    <RefreshCw className="w-4 h-4" />
                    Cập nhật gợi ý
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </PublicLayout>
    );
  }

  return (
    <PublicLayout>
      {/* Hero */}
      <section className="bg-gradient-to-br from-slate-900 via-violet-950 to-slate-900 text-white py-20 relative overflow-hidden">
        <div className="absolute inset-0">
          <div className="absolute top-20 left-1/4 w-96 h-96 bg-violet-600/20 rounded-full blur-3xl" />
          <div className="absolute bottom-10 right-1/4 w-64 h-64 bg-blue-600/20 rounded-full blur-3xl" />
        </div>
        <div className="container mx-auto px-4 relative z-10 text-center max-w-3xl mx-auto">
          <div className="inline-flex items-center gap-2 bg-violet-500/20 border border-violet-500/30 rounded-full px-4 py-1.5 text-sm text-violet-300 mb-6">
            <Sparkles className="w-4 h-4" />
            <span>AI Engine – Trí tuệ Nhân tạo cho nghề nghiệp</span>
          </div>
          <h1 className="text-4xl md:text-6xl font-display font-bold mb-6 leading-tight">
            AI hiểu bạn.<br />
            <span className="bg-gradient-to-r from-violet-400 to-cyan-400 bg-clip-text text-transparent">Kết nối đúng cơ hội.</span>
          </h1>
          <p className="text-slate-400 text-lg mb-8 max-w-xl mx-auto">
            4 công cụ AI mạnh mẽ giúp bạn tìm việc thông minh hơn, chuẩn bị tốt hơn và phát triển sự nghiệp nhanh hơn.
          </p>
          <div className="flex flex-wrap justify-center gap-3 text-sm text-slate-400">
            {["Ghép cặp ứng viên ↔ Việc làm", "Sinh viên ↔ Thực tập", "Doanh nghiệp ↔ Trường học"].map((tag) => (
              <div key={tag} className="flex items-center gap-1.5 bg-white/5 border border-white/10 rounded-full px-3 py-1">
                <Zap className="w-3.5 h-3.5 text-violet-400" />
                {tag}
              </div>
            ))}
          </div>
        </div>
      </section>

      <div className="container mx-auto px-4 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {AI_TOOLS.map((tool) => {
            const Icon = tool.icon;
            return (
              <div
                key={tool.id}
                className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl transition-all cursor-pointer group overflow-hidden"
                onClick={() => setActiveTool(tool.id)}
              >
                <div className={`bg-gradient-to-br ${tool.gradient} p-6 text-white relative`}>
                  <div className="w-12 h-12 bg-white/20 rounded-2xl flex items-center justify-center mb-4">
                    <Icon className="w-6 h-6 text-white" />
                  </div>
                  <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <ArrowRight className="w-5 h-5 text-white" />
                  </div>
                </div>
                <div className="p-6">
                  <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">{tool.subtitle}</div>
                  <h3 className="text-xl font-bold text-slate-800 mb-2 group-hover:text-violet-700 transition-colors">{tool.title}</h3>
                  <p className="text-sm text-slate-500 mb-4 leading-relaxed">{tool.description}</p>
                  <Button className="w-full group-hover:bg-slate-800 transition-colors">
                    Dùng thử ngay <ArrowRight className="w-4 h-4 ml-2" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Stats */}
        <div className="mt-16 grid grid-cols-2 md:grid-cols-4 gap-4 max-w-3xl mx-auto">
          {[
            { value: "98%", label: "Độ chính xác ghép cặp", icon: Target },
            { value: "10K+", label: "CV được tạo bởi AI", icon: FileText },
            { value: "50K+", label: "Cuộc tư vấn AI", icon: MessageSquare },
            { value: "3x", label: "Tăng cơ hội được mời phỏng vấn", icon: TrendingUp },
          ].map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="bg-white rounded-2xl border border-slate-100 p-5 text-center shadow-sm">
                <Icon className="w-5 h-5 mx-auto mb-2 text-violet-600" />
                <div className="text-2xl font-bold text-slate-800">{s.value}</div>
                <div className="text-xs text-slate-500 mt-1">{s.label}</div>
              </div>
            );
          })}
        </div>
      </div>
    </PublicLayout>
  );
}
