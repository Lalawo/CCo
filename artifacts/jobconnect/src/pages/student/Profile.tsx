import { useState } from "react";
import StudentLayout from "@/components/layout/StudentLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { User, BookOpen, Code2, Award, Camera, Edit2, Check, Plus, Trash2, Star } from "lucide-react";

const TABS = ["Cá nhân","Học tập","Kỹ năng","Chứng chỉ"];

const SKILLS_SOFT   = ["Teamwork","Communication","Problem Solving","Time Management","Leadership"];
const SKILLS_TECH   = ["React","TypeScript","Node.js","Python","SQL","Git","Docker","Figma"];
const LANGS         = [
  { lang:"Tiếng Anh", level:"B2 - Upper Intermediate", cert:"TOEIC 780" },
  { lang:"Tiếng Nhật", level:"N4 - Sơ cấp",           cert:null },
];
const CERTS         = [
  { name:"TOEIC",      score:"780/990",  issued:"03/2026", expire:"03/2028", status:"valid" },
  { name:"Google Analytics", score:"Pass", issued:"01/2026", expire:null,    status:"valid" },
  { name:"AWS Cloud Practitioner", score:"Pass", issued:null, expire:null,   status:"planned" },
];

export default function StudentProfile() {
  const [tab, setTab] = useState(0);
  const [editing, setEditing] = useState(false);
  const { toast } = useToast();

  const [form, setForm] = useState({
    name:"Nguyễn Thị Vân", studentId:"20200123", dob:"15/03/2002", gender:"Nữ",
    phone:"0901 234 567", email:"van.nguyen@student.hust.edu.vn",
    school:"Đại học Bách Khoa Hà Nội (HUST)", faculty:"Công nghệ Thông tin",
    major:"Kỹ thuật Phần mềm", classCode:"KTPM-K65-01", cohort:"K65 (2020–2025)",
    year:"Năm 4", gpa:"3.45 / 4.0",
    github:"github.com/vannguyen-dev", linkedin:"linkedin.com/in/vannguyen",
    portfolio:"vannguyen.dev", bio:"Sinh viên năm 4 CNTT tại HUST, chuyên Frontend Engineering. Đam mê React, TypeScript và UI/UX. Tìm kiếm cơ hội thực tập Fullstack.",
  });

  function save() {
    setEditing(false);
    toast({ title:"✅ Đã lưu hồ sơ", description:"Cập nhật hồ sơ sinh viên thành công" });
  }

  const Field = ({ label, val, field }: { label:string; val:string; field:keyof typeof form }) => (
    <div>
      <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">{label}</label>
      {editing
        ? <input value={val} onChange={e => setForm(p => ({...p,[field]:e.target.value}))}
            className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-400/40" />
        : <p className="text-sm font-semibold text-slate-800">{val || <span className="text-slate-300">Chưa cập nhật</span>}</p>
      }
    </div>
  );

  return (
    <StudentLayout>
      <div className="max-w-4xl mx-auto space-y-6">
        {/* Header */}
        <div className="bg-white rounded-2xl border border-slate-100 p-6">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-5">
              <div className="relative">
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white text-2xl font-extrabold">NV</div>
                <button className="absolute -bottom-1.5 -right-1.5 w-7 h-7 bg-white border border-slate-200 rounded-xl flex items-center justify-center shadow hover:shadow-md transition-shadow">
                  <Camera className="w-3.5 h-3.5 text-slate-600" />
                </button>
              </div>
              <div>
                <h1 className="text-xl font-extrabold text-slate-800">{form.name}</h1>
                <p className="text-sm text-slate-500 font-medium">{form.major} · {form.school.split(" (")[0]}</p>
                <div className="flex items-center gap-2 mt-1 flex-wrap">
                  <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-xs font-bold">{form.year}</Badge>
                  <Badge className="bg-blue-50 text-blue-700 border-blue-200 text-xs font-bold">GPA {form.gpa}</Badge>
                  <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs font-bold">TOEIC 780</Badge>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              {editing
                ? <><Button size="sm" onClick={save} className="rounded-xl gap-1.5 bg-emerald-600 hover:bg-emerald-700"><Check className="w-4 h-4" />Lưu</Button>
                    <Button size="sm" variant="outline" onClick={() => setEditing(false)} className="rounded-xl">Hủy</Button></>
                : <Button size="sm" onClick={() => setEditing(true)} variant="outline" className="rounded-xl gap-1.5"><Edit2 className="w-4 h-4" />Chỉnh sửa</Button>
              }
            </div>
          </div>
          {/* Bio */}
          <div className="mt-4 p-3 bg-slate-50 rounded-xl">
            {editing
              ? <textarea value={form.bio} onChange={e => setForm(p => ({...p, bio:e.target.value}))} rows={2}
                  className="w-full bg-transparent text-sm text-slate-700 resize-none focus:outline-none" />
              : <p className="text-sm text-slate-600 leading-relaxed">{form.bio}</p>
            }
          </div>
          {/* Completeness */}
          <div className="mt-4 pt-4 border-t border-slate-100">
            <div className="flex justify-between mb-1.5">
              <span className="text-xs font-semibold text-slate-600">Hoàn thiện hồ sơ</span>
              <span className="text-xs font-extrabold text-emerald-600">68%</span>
            </div>
            <div className="h-2 bg-slate-100 rounded-full">
              <div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full" style={{width:"68%"}} />
            </div>
            <p className="text-xs text-slate-400 mt-1.5">Thêm GitHub và 1 chứng chỉ để đạt 85%</p>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-1 bg-white rounded-2xl border border-slate-100 p-1.5">
          {TABS.map((t, i) => (
            <button key={t} onClick={() => setTab(i)}
              className={`flex-1 py-2 rounded-xl text-sm font-semibold transition-all ${tab===i ? "bg-emerald-600 text-white" : "text-slate-500 hover:text-slate-800"}`}>{t}</button>
          ))}
        </div>

        {/* Tab: Cá nhân */}
        {tab === 0 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <h3 className="font-extrabold text-slate-800 mb-5 flex items-center gap-2"><User className="w-5 h-5 text-emerald-600" />Thông tin cá nhân</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field label="Họ và tên" val={form.name} field="name" />
              <Field label="Mã sinh viên" val={form.studentId} field="studentId" />
              <Field label="Ngày sinh" val={form.dob} field="dob" />
              <Field label="Giới tính" val={form.gender} field="gender" />
              <Field label="Điện thoại" val={form.phone} field="phone" />
              <Field label="Email trường" val={form.email} field="email" />
            </div>
            <hr className="my-5 border-slate-100" />
            <h3 className="font-extrabold text-slate-800 mb-5">Liên kết</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
              <Field label="GitHub" val={form.github} field="github" />
              <Field label="LinkedIn" val={form.linkedin} field="linkedin" />
              <Field label="Portfolio" val={form.portfolio} field="portfolio" />
            </div>
          </div>
        )}

        {/* Tab: Học tập */}
        {tab === 1 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <h3 className="font-extrabold text-slate-800 mb-5 flex items-center gap-2"><BookOpen className="w-5 h-5 text-blue-600" />Thông tin học tập</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <Field label="Trường đại học" val={form.school} field="school" />
              <Field label="Khoa" val={form.faculty} field="faculty" />
              <Field label="Chuyên ngành" val={form.major} field="major" />
              <Field label="Lớp" val={form.classCode} field="classCode" />
              <Field label="Khóa học" val={form.cohort} field="cohort" />
              <Field label="Năm học" val={form.year} field="year" />
              <div className="sm:col-span-2">
                <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block mb-1">GPA</label>
                <div className="flex items-center gap-4">
                  <p className="text-2xl font-extrabold text-emerald-600">{form.gpa}</p>
                  <div>
                    <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200">Loại Khá</Badge>
                  </div>
                  <div className="flex-1">
                    <div className="h-2 bg-slate-100 rounded-full"><div className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full" style={{width:`${(3.45/4)*100}%`}} /></div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab: Kỹ năng */}
        {tab === 2 && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <h3 className="font-extrabold text-slate-800 mb-4 flex items-center gap-2"><Code2 className="w-5 h-5 text-violet-600" />Kỹ năng chuyên môn</h3>
              <div className="flex flex-wrap gap-2">
                {SKILLS_TECH.map(s => <span key={s} className="bg-violet-50 text-violet-700 border border-violet-200 px-3 py-1.5 rounded-xl text-sm font-semibold">{s}</span>)}
                {editing && <button className="border-2 border-dashed border-violet-200 text-violet-400 hover:border-violet-400 hover:text-violet-600 px-3 py-1.5 rounded-xl text-sm transition-colors flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Thêm</button>}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <h3 className="font-extrabold text-slate-800 mb-4">Kỹ năng mềm</h3>
              <div className="flex flex-wrap gap-2">
                {SKILLS_SOFT.map(s => <span key={s} className="bg-teal-50 text-teal-700 border border-teal-200 px-3 py-1.5 rounded-xl text-sm font-semibold">{s}</span>)}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 p-6">
              <h3 className="font-extrabold text-slate-800 mb-4">Ngoại ngữ</h3>
              <div className="space-y-3">
                {LANGS.map((l, i) => (
                  <div key={i} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                    <div>
                      <p className="font-semibold text-slate-800 text-sm">{l.lang}</p>
                      <p className="text-xs text-slate-500">{l.level}</p>
                    </div>
                    {l.cert && <Badge className="bg-amber-50 text-amber-700 border-amber-200 text-xs">{l.cert}</Badge>}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Tab: Chứng chỉ */}
        {tab === 3 && (
          <div className="bg-white rounded-2xl border border-slate-100 p-6">
            <div className="flex items-center justify-between mb-5">
              <h3 className="font-extrabold text-slate-800 flex items-center gap-2"><Award className="w-5 h-5 text-amber-500" />Chứng chỉ</h3>
              <Button size="sm" variant="outline" className="rounded-xl gap-1.5"><Plus className="w-4 h-4" />Thêm chứng chỉ</Button>
            </div>
            <div className="space-y-3">
              {CERTS.map((c, i) => (
                <div key={i} className="flex items-center justify-between p-4 border border-slate-100 rounded-2xl hover:border-emerald-200 transition-colors">
                  <div className="flex items-center gap-3">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center text-lg font-bold ${c.status === "valid" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-400"}`}>
                      {c.status === "valid" ? "✅" : "📋"}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800 text-sm">{c.name}</p>
                      <p className="text-xs text-slate-500">{c.score}{c.issued ? ` · Cấp ${c.issued}` : ""}{c.expire ? ` · HH ${c.expire}` : ""}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge className={c.status === "valid" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-slate-100 text-slate-500 border-slate-200"}>
                      {c.status === "valid" ? "Còn hiệu lực" : "Đang kế hoạch"}
                    </Badge>
                    {editing && <button><Trash2 className="w-4 h-4 text-slate-300 hover:text-red-400" /></button>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </StudentLayout>
  );
}
