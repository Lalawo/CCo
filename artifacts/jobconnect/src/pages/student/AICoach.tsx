import { useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bot, Send, Sparkles, TrendingUp, FileText, Target, Zap, ChevronRight } from "lucide-react";

type Msg = { role:"user"|"ai"; text:string };

const SUGGESTIONS = [
  "Review CV của tôi và cho điểm",
  "Kỹ năng nào tôi cần học thêm để trở thành Frontend Developer?",
  "Tôi nên làm gì trong kỳ thực tập để được nhận chính thức?",
  "Đánh giá cơ hội việc làm với profile của tôi",
  "Lộ trình từ Intern đến Senior trong 3 năm",
];

const INIT_MSGS: Msg[] = [
  { role:"ai", text:"Xin chào Vân! Tôi là AI Career Coach của CareerConnect 🎓\n\nDựa trên hồ sơ của bạn:\n• **GPA 3.45** · Năm 4 CNTT HUST\n• **Kỹ năng**: React, TypeScript, Node.js\n• **Đang thực tập** tại FPT Software\n\nTôi thấy bạn đang đi đúng hướng! Hãy hỏi tôi bất cứ điều gì về career path, CV, hoặc cơ hội việc làm nhé." },
];

const INSIGHTS = [
  { icon:"📊", title:"Điểm hồ sơ",          value:"72/100",  desc:"Thêm GitHub và TOEIC để đạt 85+",  color:"emerald" },
  { icon:"🎯", title:"AI Match tốt nhất",    value:"96%",     desc:"Frontend React tại FPT Software",   color:"blue" },
  { icon:"📈", title:"Xu hướng kỹ năng",     value:"AI/ML",   desc:"Nên học thêm Python + ML basics",   color:"violet" },
  { icon:"💼", title:"Cơ hội việc làm",      value:"24 việc", desc:"Phù hợp với profile hiện tại",      color:"amber" },
];

export default function StudentAICoach() {
  const [msgs, setMsgs] = useState<Msg[]>(INIT_MSGS);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const AI_RESPONSES: Record<string,string> = {
    "review cv": "Tôi đã phân tích CV của bạn:\n\n**Điểm mạnh ✅**\n• React & TypeScript — đây là combo rất được ưa chuộng năm 2026\n• GPA 3.45 — vượt ngưỡng 3.2 của hầu hết các công ty lớn\n• Kinh nghiệm thực tập tại FPT — điểm cộng lớn\n\n**Cần cải thiện ⚠️**\n• Thêm GitHub link với portfolio project\n• Bổ sung TOEIC score (hiện tại 780 — có thể thêm vào)\n• Thêm 1–2 dự án personal project\n\n**Điểm CV: 72/100** → Có thể đạt 88+ nếu bổ sung các mục trên.",
    "kỹ năng": "Với định hướng Frontend Developer, lộ trình kỹ năng đề xuất:\n\n**Ngắn hạn (3–6 tháng):**\n• Next.js / Server Components\n• Testing: Vitest + React Testing Library\n• Performance optimization\n\n**Trung hạn (6–12 tháng):**\n• TypeScript nâng cao (generics, utility types)\n• State management: Zustand / TanStack Query\n• System Design cơ bản\n\n**Dài hạn:**\n• Web3 / AI Integration là xu hướng mạnh 2026–2028",
    default: "Tôi hiểu câu hỏi của bạn! Dựa trên profile sinh viên năm 4 CNTT với kỹ năng React/TypeScript và đang thực tập tại FPT Software, tôi có một số gợi ý:\n\n• **Kỳ thực tập này** là cơ hội vàng — hãy chủ động xin thêm task và đặt câu hỏi\n• **Build 1 side project** có thể showcase được trên CV (ví dụ: clone một app nổi tiếng)\n• **Kết nối LinkedIn** với mentor và các senior ở FPT\n• **Apply sớm** cho các vị trí Fresher trước khi tốt nghiệp 3–6 tháng\n\nBạn muốn tôi đi sâu vào điểm nào không? 🚀",
  };

  function send() {
    if (!input.trim()) return;
    const userMsg = input;
    setMsgs(p => [...p, { role:"user", text:userMsg }]);
    setInput("");
    setLoading(true);
    setTimeout(() => {
      const key = Object.keys(AI_RESPONSES).find(k => k !== "default" && userMsg.toLowerCase().includes(k)) ?? "default";
      setMsgs(p => [...p, { role:"ai", text:AI_RESPONSES[key] }]);
      setLoading(false);
    }, 1200);
  }

  return (
    <StudentLayout>
      <div className="max-w-5xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Chat */}
          <div className="min-w-0 lg:col-span-2 bg-white rounded-2xl border border-slate-100 flex flex-col" style={{height:"calc(100dvh - 8rem - var(--tabbar, 0px))"}}>
            <div className="p-4 border-b border-slate-100 flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-teal-600 rounded-xl flex items-center justify-center"><Bot className="w-5 h-5 text-white" /></div>
              <div><p className="font-extrabold text-slate-800">AI Career Coach</p><div className="flex items-center gap-1"><div className="w-1.5 h-1.5 bg-emerald-500 rounded-full" /><p className="text-xs text-slate-500">Online · Chuyên biệt cho sinh viên</p></div></div>
              <Badge className="ml-auto bg-gradient-to-r from-emerald-500 to-teal-600 text-white border-0 text-xs"><Sparkles className="w-3 h-3 mr-1" />Student AI</Badge>
            </div>
            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {msgs.map((m, i) => (
                <div key={i} className={`flex ${m.role==="user"?"justify-end":"justify-start"}`}>
                  {m.role==="ai" && <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mr-2.5 shrink-0 mt-0.5"><Bot className="w-4 h-4 text-white" /></div>}
                  <div className={`max-w-sm rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${m.role==="user" ? "bg-emerald-600 text-white rounded-tr-md" : "bg-slate-50 text-slate-800 rounded-tl-md border border-slate-100"}`}>{m.text}</div>
                </div>
              ))}
              {loading && (
                <div className="flex justify-start">
                  <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center mr-2.5 shrink-0"><Bot className="w-4 h-4 text-white" /></div>
                  <div className="bg-slate-50 rounded-2xl rounded-tl-md px-4 py-3 border border-slate-100 flex gap-1 items-center">
                    {[0,1,2].map(i => <div key={i} className="w-2 h-2 bg-slate-400 rounded-full animate-bounce" style={{animationDelay:`${i*0.15}s`}} />)}
                  </div>
                </div>
              )}
            </div>
            {/* Suggestions */}
            <div className="px-4 pb-2 flex gap-2 overflow-x-auto">
              {SUGGESTIONS.slice(0,3).map(s => (
                <button key={s} onClick={() => setInput(s)} className="text-xs bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1.5 rounded-xl whitespace-nowrap hover:bg-emerald-100 transition-colors shrink-0">{s}</button>
              ))}
            </div>
            <div className="p-3 border-t border-slate-100 flex gap-2">
              <input value={input} onChange={e => setInput(e.target.value)} onKeyDown={e => e.key==="Enter" && send()} placeholder="Hỏi AI Career Coach..." className="min-w-0 flex-1 border border-slate-200 rounded-xl px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40" />
              <Button onClick={send} disabled={!input.trim() || loading} className="rounded-xl px-4 bg-emerald-600 hover:bg-emerald-700"><Send className="w-4 h-4" /></Button>
            </div>
          </div>

          {/* Sidebar insights */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 p-4">
              <h3 className="font-extrabold text-slate-800 mb-3 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-emerald-600" />Profile Insights</h3>
              <div className="space-y-3">
                {INSIGHTS.map((ins, i) => (
                  <div key={i} className={`bg-${ins.color}-50 border border-${ins.color}-100 rounded-xl p-3`}>
                    <div className="flex items-center gap-2 mb-1"><span>{ins.icon}</span><span className="text-xs font-bold text-slate-600">{ins.title}</span></div>
                    <p className={`text-lg font-extrabold text-${ins.color}-600`}>{ins.value}</p>
                    <p className="text-xs text-slate-500">{ins.desc}</p>
                  </div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 p-4">
              <h3 className="font-extrabold text-slate-800 mb-3 flex items-center gap-2"><Target className="w-4 h-4 text-violet-600" />Câu hỏi gợi ý</h3>
              <div className="space-y-2">
                {SUGGESTIONS.map(s => (
                  <button key={s} onClick={() => setInput(s)} className="w-full text-left text-xs text-slate-600 bg-slate-50 hover:bg-emerald-50 hover:text-emerald-700 p-2.5 rounded-xl transition-colors flex items-center gap-2">
                    <Zap className="w-3 h-3 shrink-0" />{s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
