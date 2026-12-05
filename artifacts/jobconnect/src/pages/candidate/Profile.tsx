import { useState } from "react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import {
  User, GraduationCap, Briefcase, Star, Award, Edit2, Plus, Check,
  Phone, Mail, MapPin, Calendar, X, Camera, Globe, Linkedin, Github,
  Trash2,
} from "lucide-react";

const TABS = ["Thông tin cá nhân","Học vấn","Kinh nghiệm","Kỹ năng","Chứng chỉ"];

const SKILLS = ["React","TypeScript","Node.js","Python","SQL","Git","Figma","Excel","Java","REST API"];
const CERTS = [
  { name:"TOEIC 750",     org:"ETS",             date:"01/2025", img:"🌐" },
  { name:"AWS Cloud Practitioner", org:"Amazon", date:"06/2024", img:"☁️" },
  { name:"MOS Excel",    org:"Microsoft",        date:"03/2024", img:"📊" },
];
const EXPERIENCES = [
  { company:"FPT Software", role:"Frontend Developer (Intern)", period:"06/2025 – 08/2025", desc:"Phát triển giao diện React cho dự án nội bộ. Tích hợp REST API. Code review với senior." },
];

export default function CandidateProfile() {
  const [tab, setTab] = useState(0);
  const [editing, setEditing] = useState(false);
  const [skills, setSkills] = useState(SKILLS);
  const [newSkill, setNewSkill] = useState("");
  const { toast } = useToast();

  const completeness = 72;

  const save = () => { setEditing(false); toast({ title:"✅ Đã lưu thông tin hồ sơ" }); };

  return (
    <CandidateLayout>
      <div className="max-w-4xl mx-auto space-y-5">
        {/* Profile header card */}
        <div className="bg-gradient-to-r from-violet-600 to-blue-600 rounded-2xl p-6 text-white relative overflow-hidden">
          <div className="absolute -right-10 -top-10 w-48 h-48 bg-white/5 rounded-full" />
          <div className="absolute -right-4 bottom-0 w-64 h-32 bg-white/5 rounded-full" />
          <div className="relative flex items-start gap-5 flex-wrap">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur flex items-center justify-center text-3xl font-extrabold border-2 border-white/30">NT</div>
              <button className="absolute -bottom-1 -right-1 w-6 h-6 bg-white rounded-full flex items-center justify-center shadow">
                <Camera className="w-3.5 h-3.5 text-violet-700" />
              </button>
            </div>
            <div className="flex-1">
              <h1 className="text-xl font-extrabold">Nguyễn Minh Tuấn</h1>
              <p className="text-white/80 text-sm">Software Engineering · HUST K66</p>
              <div className="flex items-center gap-3 mt-2 flex-wrap">
                <span className="flex items-center gap-1 text-xs text-white/70"><MapPin className="w-3 h-3" />Hà Nội</span>
                <span className="flex items-center gap-1 text-xs text-white/70"><Mail className="w-3 h-3" />tuannm@hust.edu.vn</span>
                <span className="flex items-center gap-1 text-xs text-white/70"><Phone className="w-3 h-3" />0912 345 678</span>
              </div>
              <div className="flex items-center gap-2 mt-2.5">
                {[["LinkedIn","text-blue-200"], ["GitHub","text-slate-200"], ["Portfolio","text-teal-200"]].map(([l,c]) => (
                  <button key={l} className={`text-xs ${c} hover:text-white flex items-center gap-1`}>
                    {l === "LinkedIn" ? <Linkedin className="w-3 h-3" /> : l === "GitHub" ? <Github className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                    {l}
                  </button>
                ))}
              </div>
            </div>
            <div className="text-right">
              <div className="text-3xl font-extrabold">{completeness}%</div>
              <p className="text-white/70 text-xs">Hoàn thiện hồ sơ</p>
              <div className="mt-2 h-1.5 w-24 bg-white/20 rounded-full ml-auto">
                <div className="h-full bg-white rounded-full" style={{width:`${completeness}%`}} />
              </div>
            </div>
          </div>
        </div>

        {/* Completeness tips */}
        <div className="bg-amber-50 border border-amber-200 rounded-2xl p-4">
          <p className="text-sm font-bold text-amber-800 mb-2">📋 Hoàn thiện hồ sơ để tăng cơ hội được tuyển</p>
          <div className="flex flex-wrap gap-2">
            {["Tải ảnh đại diện","Thêm link GitHub","Thêm chứng chỉ","Viết giới thiệu bản thân"].map(tip => (
              <span key={tip} className="text-xs bg-white border border-amber-300 text-amber-800 px-2.5 py-1 rounded-xl font-medium">+ {tip}</span>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="flex border-b border-slate-100 overflow-x-auto">
            {TABS.map((t, i) => (
              <button key={t} onClick={() => setTab(i)}
                className={`px-5 py-3.5 text-sm font-semibold whitespace-nowrap transition-colors border-b-2 ${tab===i ? "border-violet-600 text-violet-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
                {t}
              </button>
            ))}
          </div>

          <div className="p-6">
            {/* --- Tab 0: Personal info --- */}
            {tab === 0 && (
              <div>
                <div className="flex justify-between items-center mb-5">
                  <h3 className="font-extrabold text-slate-800">Thông tin cá nhân</h3>
                  {editing
                    ? <Button size="sm" onClick={save} className="bg-violet-600 hover:bg-violet-500 rounded-xl gap-1.5"><Check className="w-4 h-4" />Lưu</Button>
                    : <Button size="sm" variant="outline" onClick={() => setEditing(true)} className="rounded-xl gap-1.5"><Edit2 className="w-4 h-4" />Chỉnh sửa</Button>
                  }
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {[
                    ["Họ và tên",   "Nguyễn Minh Tuấn"],
                    ["Ngày sinh",   "15/03/2004"],
                    ["Giới tính",   "Nam"],
                    ["Email",       "tuannm@hust.edu.vn"],
                    ["Điện thoại",  "0912 345 678"],
                    ["Địa chỉ",     "Hà Nội"],
                  ].map(([label, val]) => (
                    <div key={label as string}>
                      <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">{label}</label>
                      {editing
                        ? <Input defaultValue={val as string} className="rounded-xl" />
                        : <p className="text-sm font-semibold text-slate-800 bg-slate-50 rounded-xl px-3 py-2.5">{val}</p>
                      }
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <label className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-1.5">Giới thiệu bản thân</label>
                  {editing
                    ? <textarea className="w-full text-sm border border-slate-200 rounded-xl px-3 py-2.5 resize-none focus:outline-none focus:ring-2 focus:ring-violet-500" rows={4} defaultValue="Sinh viên năm 4 ngành Kỹ thuật Phần mềm tại HUST. Đam mê lập trình web với React/TypeScript. Đã có kinh nghiệm thực tập tại FPT Software." />
                    : <p className="text-sm text-slate-700 bg-slate-50 rounded-xl px-3 py-2.5 leading-relaxed">Sinh viên năm 4 ngành Kỹ thuật Phần mềm tại HUST. Đam mê lập trình web với React/TypeScript. Đã có kinh nghiệm thực tập tại FPT Software.</p>
                  }
                </div>
              </div>
            )}

            {/* --- Tab 1: Education --- */}
            {tab === 1 && (
              <div>
                <div className="flex justify-between items-center mb-5">
                  <h3 className="font-extrabold text-slate-800">Học vấn</h3>
                  <Button size="sm" variant="outline" className="rounded-xl gap-1.5"><Plus className="w-4 h-4" />Thêm</Button>
                </div>
                <div className="border border-slate-200 rounded-2xl p-5">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center text-xl shrink-0">🎓</div>
                    <div className="flex-1">
                      <div className="flex justify-between flex-wrap gap-2">
                        <div>
                          <p className="font-extrabold text-slate-800">Đại học Bách Khoa Hà Nội</p>
                          <p className="text-sm text-slate-600">Khoa CNTT · Ngành Kỹ thuật Phần mềm</p>
                          <p className="text-xs text-slate-400">Lớp KSTN-CNTT-K66 · Khóa 2022–2026</p>
                        </div>
                        <Button size="sm" variant="ghost" className="rounded-xl"><Edit2 className="w-4 h-4" /></Button>
                      </div>
                      <div className="flex items-center gap-3 mt-3 flex-wrap">
                        <div className="bg-slate-50 rounded-xl px-3 py-2">
                          <p className="text-xs text-slate-400">GPA</p>
                          <p className="text-lg font-extrabold text-slate-800">3.4 <span className="text-sm text-slate-400 font-normal">/ 4.0</span></p>
                        </div>
                        <div className="bg-slate-50 rounded-xl px-3 py-2">
                          <p className="text-xs text-slate-400">Xếp loại</p>
                          <p className="text-sm font-bold text-emerald-700">Giỏi</p>
                        </div>
                        <div className="bg-slate-50 rounded-xl px-3 py-2">
                          <p className="text-xs text-slate-400">Trạng thái</p>
                          <p className="text-sm font-bold text-blue-700">Đang học</p>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* --- Tab 2: Experience --- */}
            {tab === 2 && (
              <div>
                <div className="flex justify-between items-center mb-5">
                  <h3 className="font-extrabold text-slate-800">Kinh nghiệm làm việc</h3>
                  <Button size="sm" variant="outline" className="rounded-xl gap-1.5"><Plus className="w-4 h-4" />Thêm</Button>
                </div>
                {EXPERIENCES.map((ex) => (
                  <div key={ex.company} className="border border-slate-200 rounded-2xl p-5 mb-3">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center text-xl shrink-0">💼</div>
                      <div className="flex-1">
                        <div className="flex justify-between flex-wrap gap-2">
                          <div>
                            <p className="font-extrabold text-slate-800">{ex.role}</p>
                            <p className="text-sm text-violet-600 font-semibold">{ex.company}</p>
                            <p className="text-xs text-slate-400">{ex.period}</p>
                          </div>
                          <div className="flex gap-1">
                            <Button size="sm" variant="ghost" className="rounded-xl"><Edit2 className="w-4 h-4" /></Button>
                            <Button size="sm" variant="ghost" className="rounded-xl text-red-500"><Trash2 className="w-4 h-4" /></Button>
                          </div>
                        </div>
                        <p className="text-sm text-slate-600 mt-2 leading-relaxed">{ex.desc}</p>
                      </div>
                    </div>
                  </div>
                ))}
                <div className="border-2 border-dashed border-slate-200 rounded-2xl p-6 text-center">
                  <p className="text-slate-400 text-sm mb-2">Thêm kinh nghiệm để tăng điểm hồ sơ</p>
                  <Button size="sm" variant="outline" className="rounded-xl gap-1.5"><Plus className="w-4 h-4" />Thêm kinh nghiệm</Button>
                </div>
              </div>
            )}

            {/* --- Tab 3: Skills --- */}
            {tab === 3 && (
              <div>
                <div className="flex justify-between items-center mb-5">
                  <h3 className="font-extrabold text-slate-800">Kỹ năng</h3>
                </div>
                <div className="flex flex-wrap gap-2 mb-5">
                  {skills.map(sk => (
                    <span key={sk} className="flex items-center gap-1.5 bg-violet-50 border border-violet-200 text-violet-700 text-sm px-3 py-1.5 rounded-xl font-semibold">
                      {sk}
                      <button onClick={() => setSkills(s => s.filter(x => x !== sk))}><X className="w-3 h-3" /></button>
                    </span>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input value={newSkill} onChange={e => setNewSkill(e.target.value)}
                    onKeyDown={e => { if (e.key==="Enter" && newSkill.trim()) { setSkills(s => [...s, newSkill.trim()]); setNewSkill(""); }}}
                    placeholder="Nhập kỹ năng mới..." className="rounded-xl flex-1" />
                  <Button onClick={() => { if (newSkill.trim()) { setSkills(s => [...s, newSkill.trim()]); setNewSkill(""); }}} className="rounded-xl bg-violet-600 hover:bg-violet-500"><Plus className="w-4 h-4" /></Button>
                </div>
                <p className="text-xs text-slate-400 mt-2">Nhấn Enter hoặc click + để thêm kỹ năng</p>
              </div>
            )}

            {/* --- Tab 4: Certificates --- */}
            {tab === 4 && (
              <div>
                <div className="flex justify-between items-center mb-5">
                  <h3 className="font-extrabold text-slate-800">Chứng chỉ</h3>
                  <Button size="sm" variant="outline" className="rounded-xl gap-1.5"><Plus className="w-4 h-4" />Thêm</Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                  {CERTS.map(c => (
                    <div key={c.name} className="border border-slate-200 rounded-2xl p-4 hover:border-violet-300 transition-colors">
                      <div className="text-3xl mb-3">{c.img}</div>
                      <p className="font-extrabold text-slate-800 text-sm">{c.name}</p>
                      <p className="text-xs text-slate-500 mt-0.5">{c.org}</p>
                      <p className="text-xs text-slate-400 mt-1">Cấp: {c.date}</p>
                      <div className="flex gap-1 mt-3">
                        <Button size="sm" variant="outline" className="rounded-xl flex-1 text-xs h-7">Xem</Button>
                        <Button size="sm" variant="ghost" className="rounded-xl text-red-500 h-7"><Trash2 className="w-3.5 h-3.5" /></Button>
                      </div>
                    </div>
                  ))}
                  <div className="border-2 border-dashed border-slate-200 rounded-2xl p-4 flex flex-col items-center justify-center gap-2 hover:border-violet-300 cursor-pointer transition-colors">
                    <Plus className="w-6 h-6 text-slate-400" />
                    <p className="text-sm text-slate-400">Thêm chứng chỉ</p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </CandidateLayout>
  );
}
