import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  Bot, FileText, Linkedin, Briefcase, DollarSign, MessageSquare,
  TrendingUp, Sparkles, ChevronRight, Star, Check, Zap, Send,
  RotateCcw, Volume2, Mic,
} from "lucide-react";

const FEATURES = [
  { id:"cv",        icon:"📄", title:"Review CV",              badge:"Phổ biến",  badgeColor:"bg-amber-100 text-amber-700 border-amber-200", desc:"AI phân tích CV của bạn, chấm ATS score và gợi ý cải thiện từng phần", action:"Review ngay", color:"from-blue-500 to-cyan-500" },
  { id:"linkedin",  icon:"💼", title:"Review LinkedIn",        badge:null,        badgeColor:"",  desc:"Tối ưu hóa hồ sơ LinkedIn để nhà tuyển dụng tìm thấy bạn nhiều hơn", action:"Kết nối LinkedIn", color:"from-blue-600 to-blue-800" },
  { id:"career",    icon:"🗺️", title:"Tư vấn nghề nghiệp",     badge:"AI",       badgeColor:"bg-violet-100 text-violet-700 border-violet-200", desc:"Hỏi đáp về định hướng nghề nghiệp, chọn ngành, học gì tiếp theo", action:"Bắt đầu chat", color:"from-violet-500 to-purple-600" },
  { id:"salary",    icon:"💰", title:"Tư vấn lương",           badge:"Dữ liệu thị trường", badgeColor:"bg-emerald-100 text-emerald-700 border-emerald-200", desc:"So sánh mức lương hiện tại với thị trường, biết lúc nào nên thương lượng", action:"Xem phân tích", color:"from-emerald-500 to-teal-600" },
  { id:"interview", icon:"🎙️", title:"Mô phỏng phỏng vấn",    badge:"Hot",       badgeColor:"bg-red-100 text-red-700 border-red-200", desc:"Luyện phỏng vấn với AI đóng vai HR. Nhận phản hồi chi tiết về câu trả lời", action:"Bắt đầu luyện", color:"from-pink-500 to-rose-600" },
  { id:"roadmap",   icon:"📈", title:"Roadmap nghề nghiệp",    badge:"Mới",       badgeColor:"bg-teal-100 text-teal-700 border-teal-200", desc:"AI tạo lộ trình học tập và phát triển career 1–5 năm dựa trên mục tiêu của bạn", action:"Tạo roadmap", color:"from-teal-500 to-green-600" },
];

const CHAT_HISTORY = [
  { role:"ai",   text:"Xin chào Tuấn! Tôi là AI Career Coach của CareerConnect. Tôi đã phân tích hồ sơ của bạn và có một số gợi ý. Bạn muốn tôi bắt đầu từ đâu?" },
  { role:"user", text:"Cho tôi biết CV của tôi đang thiếu gì?" },
  { role:"ai",   text:"Dựa trên CV của bạn, tôi thấy một số điểm cần cải thiện:\n\n1. **Thêm số liệu cụ thể** — Thay vì \"Phát triển giao diện React\", hãy viết \"Phát triển 5 module giao diện React, giảm 40% thời gian tải trang\"\n\n2. **Thêm Projects** — Bạn có GitHub không? Thêm 2–3 project nổi bật sẽ tăng ATS score từ 82 lên ~91\n\n3. **Skills section** — Hãy phân loại kỹ năng thành nhóm: Technical Skills, Tools, Soft Skills\n\nBạn muốn tôi đi sâu vào phần nào?" },
  { role:"user", text:"Giúp tôi viết phần Projects hay hơn" },
  { role:"ai",   text:"Được! Với dự án E-commerce Website của bạn, thay vì:\n\n❌ *\"Website bán hàng full-stack\"*\n\nHãy viết:\n\n✅ *\"E-commerce platform với React + Node.js phục vụ 1,000+ sản phẩm | Tích hợp VNPay payment gateway | Tối ưu load time < 1.5s với lazy loading | 95% Lighthouse performance score\"*\n\nMuốn tôi review thêm dự án nào không?" },
];

const INTERVIEW_QA = [
  { q:"Hãy giới thiệu về bản thân bạn", tips:["Cấu trúc PAST-PRESENT-FUTURE","Thời gian 1–2 phút","Nhấn vào điểm phù hợp với JD"] },
  { q:"Điểm mạnh lớn nhất của bạn là gì?", tips:["Dẫn chứng cụ thể bằng STAR method","Liên hệ với yêu cầu vị trí","Tránh câu chung chung như 'chăm chỉ'"] },
  { q:"Tại sao bạn muốn làm việc tại FPT Software?", tips:["Research kỹ về công ty trước","Liên hệ giá trị cá nhân với văn hóa công ty","Đề cập sản phẩm/dự án cụ thể"] },
];

export default function CandidateAICoach() {
  const [activeFeature, setActiveFeature] = useState<string|null>(null);
  const [msg, setMsg] = useState("");
  const [chat, setChat] = useState(CHAT_HISTORY);
  const [interviewIdx, setInterviewIdx] = useState(0);
  const [answer, setAnswer] = useState("");
  const { toast } = useToast();

  const sendMsg = () => {
    if (!msg.trim()) return;
    setChat(p => [...p, { role:"user", text:msg }, { role:"ai", text:"🤔 Đang phân tích... Đây là một câu hỏi hay! Tôi sẽ cần thêm thông tin để tư vấn chính xác hơn. Bạn có thể cho tôi biết thêm về mục tiêu dài hạn của bạn không?" }]);
    setMsg("");
  };

  if (activeFeature === "interview") {
    const qa = INTERVIEW_QA[interviewIdx];
    return (
      <CandidateLayout>
        <div className="max-w-2xl mx-auto space-y-5">
          <div className="flex items-center gap-3">
            <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setActiveFeature(null)}>← Quay lại</Button>
            <h2 className="font-extrabold text-slate-800">🎙️ Mô phỏng phỏng vấn — FPT Software</h2>
          </div>
          <div className="bg-gradient-to-r from-pink-600 to-rose-600 rounded-2xl p-5 text-white">
            <p className="text-xs font-semibold text-white/70 mb-2">Câu hỏi {interviewIdx+1}/{INTERVIEW_QA.length}</p>
            <p className="text-xl font-extrabold">{qa.q}</p>
          </div>
          <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4">
            <p className="text-sm font-bold text-blue-800 mb-2">💡 Tips từ AI Coach</p>
            <ul className="space-y-1">{qa.tips.map((t,i) => <li key={i} className="text-sm text-blue-700 flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-blue-400 shrink-0" />{t}</li>)}</ul>
          </div>
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">Câu trả lời của bạn</label>
            <textarea value={answer} onChange={e => setAnswer(e.target.value)} rows={5} placeholder="Viết câu trả lời của bạn ở đây..." className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-pink-500" />
          </div>
          <div className="flex gap-3">
            <Button variant="outline" className="rounded-xl gap-1.5 flex-1" onClick={() => toast({ title:"🎤 Tính năng ghi âm đang phát triển..." })}><Mic className="w-4 h-4" />Trả lời bằng giọng nói</Button>
            <Button className="bg-pink-600 hover:bg-pink-500 rounded-xl gap-1.5 flex-1" onClick={() => { toast({ title:"🤖 AI đang đánh giá câu trả lời..." }); setAnswer(""); setInterviewIdx(p => (p+1)%INTERVIEW_QA.length); }}>
              <Zap className="w-4 h-4" />Nhận nhận xét AI
            </Button>
          </div>
        </div>
      </CandidateLayout>
    );
  }

  if (activeFeature === "career") {
    return (
      <CandidateLayout>
        <div className="max-w-2xl mx-auto h-[calc(100vh-8rem)] flex flex-col">
          <div className="flex items-center gap-3 mb-4">
            <Button variant="outline" size="sm" className="rounded-xl" onClick={() => setActiveFeature(null)}>← Quay lại</Button>
            <h2 className="font-extrabold text-slate-800 flex items-center gap-2"><Bot className="w-5 h-5 text-violet-600" />Tư vấn nghề nghiệp AI</h2>
          </div>
          <div className="flex-1 bg-white rounded-2xl border border-slate-100 shadow-sm overflow-y-auto p-4 space-y-3 mb-3">
            {chat.map((c, i) => (
              <div key={i} className={`flex ${c.role==="user"?"justify-end":"justify-start"}`}>
                <div className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${c.role==="user"?"bg-violet-600 text-white rounded-tr-sm":"bg-slate-100 text-slate-800 rounded-tl-sm"}`}>
                  {c.text}
                </div>
              </div>
            ))}
          </div>
          <div className="flex gap-2">
            <input value={msg} onChange={e => setMsg(e.target.value)} onKeyDown={e => e.key==="Enter" && sendMsg()}
              placeholder="Hỏi về nghề nghiệp, lương, kỹ năng..." className="flex-1 text-sm border border-slate-200 rounded-xl px-4 py-2.5 focus:outline-none focus:ring-2 focus:ring-violet-500" />
            <Button onClick={sendMsg} disabled={!msg.trim()} className="bg-violet-600 hover:bg-violet-500 rounded-xl"><Send className="w-4 h-4" /></Button>
          </div>
        </div>
      </CandidateLayout>
    );
  }

  return (
    <CandidateLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Hero */}
        <div className="bg-gradient-to-br from-violet-600 via-blue-600 to-teal-500 rounded-2xl p-7 text-white text-center overflow-hidden relative">
          <div className="absolute inset-0 opacity-10" style={{backgroundImage:"radial-gradient(circle at 20% 50%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)",backgroundSize:"40px 40px"}} />
          <div className="relative">
            <div className="w-16 h-16 bg-white/20 backdrop-blur rounded-2xl flex items-center justify-center mx-auto mb-4">
              <Bot className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-2xl font-extrabold mb-2">AI Career Coach</h1>
            <p className="text-white/80 mb-4 max-w-md mx-auto">Trợ lý nghề nghiệp thông minh — review CV, tư vấn lương, luyện phỏng vấn, và xây dựng lộ trình career cá nhân hóa</p>
            <div className="flex justify-center gap-4 text-sm">
              {[["1,200+","Ứng viên đã dùng"],["94%","Hài lòng"],["ATS +18","Điểm CV tăng TB"]].map(([v,l]) => (
                <div key={l as string} className="bg-white/15 backdrop-blur rounded-xl px-3 py-2">
                  <div className="font-extrabold">{v}</div>
                  <div className="text-white/70 text-xs">{l}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Feature grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map(f => (
            <div key={f.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden group cursor-pointer" onClick={() => { if (["career","interview"].includes(f.id)) setActiveFeature(f.id); else toast({ title:`🚀 ${f.title} đang tải...` }); }}>
              <div className={`h-1.5 bg-gradient-to-r ${f.color}`} />
              <div className="p-5">
                <div className="flex items-start justify-between mb-3">
                  <span className="text-3xl">{f.icon}</span>
                  {f.badge && <Badge className={`text-xs ${f.badgeColor}`}>{f.badge}</Badge>}
                </div>
                <h3 className="font-extrabold text-slate-800 mb-1.5">{f.title}</h3>
                <p className="text-sm text-slate-500 leading-relaxed mb-4">{f.desc}</p>
                <Button size="sm" className={`w-full bg-gradient-to-r ${f.color} text-white rounded-xl gap-1.5 hover:opacity-90`}>
                  <Zap className="w-3.5 h-3.5" />{f.action}
                </Button>
              </div>
            </div>
          ))}
        </div>

        {/* Recent activity */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h3 className="font-extrabold text-slate-800 mb-4 flex items-center gap-2"><Star className="w-4 h-4 text-amber-500" />Kết quả gần đây</h3>
          <div className="space-y-3">
            {[
              { icon:"📄", title:"CV Software Engineer — ATS Score: 82/100", sub:"3 gợi ý cải thiện · 14/06/2026", action:"Xem chi tiết", color:"text-blue-600" },
              { icon:"🎙️", title:"Phỏng vấn giả — FPT Software Frontend Round 1", sub:"Điểm: 7.5/10 · 3 điểm cần cải thiện · 12/06/2026", action:"Xem lại", color:"text-pink-600" },
              { icon:"💰", title:"Phân tích lương Frontend Developer Hà Nội", sub:"Mức thị trường: 12–20tr · Vị trí của bạn: tốt · 10/06/2026", action:"Xem báo cáo", color:"text-emerald-600" },
            ].map(r => (
              <div key={r.title} className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl hover:bg-slate-100 transition-colors cursor-pointer">
                <span className="text-xl shrink-0">{r.icon}</span>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-800 truncate">{r.title}</p>
                  <p className="text-xs text-slate-400">{r.sub}</p>
                </div>
                <button className={`text-xs font-semibold ${r.color} hover:underline shrink-0`}>{r.action} →</button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </CandidateLayout>
  );
}
