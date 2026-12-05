import { useState } from "react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Search, Star, Zap, GraduationCap, Briefcase, MapPin, Phone, Mail, Download, Filter, Bookmark, Send, ChevronRight, Eye } from "lucide-react";

const CANDIDATES = [
  { id:"v001", name:"Nguyễn Minh Anh", title:"Senior React Developer", school:"HUST", major:"CNTT", gpa:3.8, exp:"3 năm", location:"Hà Nội", skills:["React","TypeScript","Node.js","AWS"], status:"Sẵn sàng làm việc", lastActive:"Hôm nay", match:92, saved:true, email:"anh.nm@gmail.com", phone:"0912xxx456", certifications:["AWS SAA","Meta React"] },
  { id:"v002", name:"Hoàng Thu Phương", title:"AI/ML Research Engineer", school:"HUST", major:"CNTT", gpa:4.0, exp:"2 năm", location:"Hà Nội", skills:["Python","TensorFlow","PyTorch","NLP"], status:"Đang cân nhắc", lastActive:"Hôm qua", match:95, saved:false, email:"phuong.ht@gmail.com", phone:"0923xxx345", certifications:["Google ML","DeepLearning.AI"] },
  { id:"v003", name:"Trần Văn Bình", title:"Full Stack Developer", school:"FPT University", major:"Software Engineering", gpa:3.6, exp:"2 năm", location:"Hà Nội", skills:["Vue.js","Laravel","MySQL","Docker"], status:"Sẵn sàng làm việc", lastActive:"2 ngày trước", match:78, saved:false, email:"binh.tv@gmail.com", phone:"0987xxx678", certifications:["Oracle Java SE"] },
  { id:"v004", name:"Lê Thị Cẩm Tiên", title:"Data Scientist", school:"VNU-HCM", major:"Khoa học Dữ liệu", gpa:3.7, exp:"1 năm", location:"TP.HCM", skills:["Python","R","Tableau","SQL"], status:"Sẵn sàng làm việc", lastActive:"Hôm nay", match:83, saved:true, email:"tien.ltc@gmail.com", phone:"0934xxx901", certifications:["IBM Data Science"] },
  { id:"v005", name:"Phạm Quang Tuệ", title:"DevOps Engineer", school:"HUST", major:"Điện tử Viễn thông", gpa:3.5, exp:"2 năm", location:"Hà Nội", skills:["Kubernetes","Terraform","AWS","Jenkins"], status:"Không tìm việc", lastActive:"1 tuần trước", match:71, saved:false, email:"tue.pq@gmail.com", phone:"0965xxx234", certifications:["CKA","AWS DevOps"] },
  { id:"v006", name:"Vũ Thị Hải Yến", title:"Product Designer", school:"RMIT Vietnam", major:"Design", gpa:3.9, exp:"3 năm", location:"TP.HCM", skills:["Figma","UX Research","Prototyping","Design System"], status:"Sẵn sàng làm việc", lastActive:"Hôm nay", match:86, saved:true, email:"yen.vth@gmail.com", phone:"0978xxx567", certifications:["Google UX Design"] },
];

const STATUS_COLORS: Record<string, string> = {
  "Sẵn sàng làm việc": "bg-green-100 text-green-700 border-green-200",
  "Đang cân nhắc": "bg-amber-100 text-amber-700 border-amber-200",
  "Không tìm việc": "bg-slate-100 text-slate-500 border-slate-200",
};

export default function EmployerCandidates() {
  const [search, setSearch] = useState("");
  const [locationFilter, setLocationFilter] = useState("Tất cả");
  const [skillFilter, setSkillFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tất cả");
  const [candidates, setCandidates] = useState(CANDIDATES);
  const [selected, setSelected] = useState<typeof CANDIDATES[0] | null>(null);
  const { toast } = useToast();

  const toggleSave = (id: string) => {
    setCandidates((prev) => prev.map((c) => c.id === id ? { ...c, saved: !c.saved } : c));
    toast({ title: "Đã lưu vào danh sách theo dõi" });
  };

  const filtered = candidates.filter((c) => {
    const matchSearch = !search || c.name.toLowerCase().includes(search.toLowerCase()) || c.title.toLowerCase().includes(search.toLowerCase()) || c.skills.some((s) => s.toLowerCase().includes(search.toLowerCase()));
    const matchLocation = locationFilter === "Tất cả" || c.location === locationFilter;
    const matchStatus = statusFilter === "Tất cả" || c.status === statusFilter;
    return matchSearch && matchLocation && matchStatus;
  });

  if (selected) {
    return (
      <EmployerAdminLayout>
        <div className="max-w-4xl mx-auto">
          <button onClick={() => setSelected(null)} className="text-slate-500 hover:text-slate-800 text-sm mb-4 transition-colors">← Quay lại kho ứng viên</button>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="text-center mb-5">
                <div className="w-16 h-16 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white font-bold text-2xl mx-auto mb-3">{selected.name[0]}</div>
                <h2 className="font-bold text-slate-800">{selected.name}</h2>
                <p className="text-sm text-slate-500 mt-0.5">{selected.title}</p>
                <Badge className={`mt-2 ${STATUS_COLORS[selected.status]}`}>{selected.status}</Badge>
              </div>
              <div className="flex items-center justify-center gap-2 mb-5">
                <div className="text-center bg-blue-50 border border-blue-100 rounded-xl px-4 py-2">
                  <div className="flex items-center gap-1"><Zap className="w-4 h-4 text-amber-400" /><span className="font-bold text-blue-700 text-lg">{selected.match}%</span></div>
                  <div className="text-xs text-blue-500">AI Match</div>
                </div>
                <div className="text-center bg-slate-50 border border-slate-100 rounded-xl px-4 py-2">
                  <div className="font-bold text-slate-700 text-lg">{selected.gpa}</div>
                  <div className="text-xs text-slate-500">GPA</div>
                </div>
                <div className="text-center bg-slate-50 border border-slate-100 rounded-xl px-4 py-2">
                  <div className="font-bold text-slate-700 text-lg">{selected.exp}</div>
                  <div className="text-xs text-slate-500">Kinh nghiệm</div>
                </div>
              </div>
              <div className="space-y-2.5 text-sm mb-5">
                {[[GraduationCap,`${selected.school} · ${selected.major}`],[MapPin,selected.location],[Briefcase,selected.exp+" kinh nghiệm"]].map(([Icon,val]:any,i) => (
                  <div key={i} className="flex items-center gap-2 text-slate-500"><Icon className="w-3.5 h-3.5 shrink-0" /><span className="text-sm">{val}</span></div>
                ))}
              </div>
              <div className="space-y-2">
                <Button className="w-full bg-blue-600 hover:bg-blue-500 gap-2" onClick={() => toast({ title: "Đã gửi lời mời ứng tuyển" })}>
                  <Send className="w-4 h-4" />Mời ứng tuyển
                </Button>
                <Button variant="outline" className="w-full gap-2" onClick={() => toast({ title: "Mở email client" })}><Mail className="w-4 h-4" />Gửi email</Button>
                <Button variant="outline" className="w-full gap-2" onClick={() => toggleSave(selected.id)}>
                  <Bookmark className={`w-4 h-4 ${selected.saved ? "fill-blue-500 text-blue-500" : ""}`} />
                  {selected.saved ? "Đã lưu" : "Lưu hồ sơ"}
                </Button>
              </div>
            </div>

            <div className="md:col-span-2 space-y-4">
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <h3 className="font-bold text-slate-800 mb-3">Kỹ năng</h3>
                <div className="flex flex-wrap gap-2">{selected.skills.map((s) => <span key={s} className="bg-blue-50 border border-blue-200 text-blue-700 text-xs px-3 py-1.5 rounded-full font-medium">{s}</span>)}</div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <h3 className="font-bold text-slate-800 mb-3">Chứng chỉ</h3>
                <div className="space-y-2">
                  {selected.certifications.map((cert) => (
                    <div key={cert} className="flex items-center gap-2 text-sm"><div className="w-2 h-2 bg-emerald-500 rounded-full" /><span className="text-slate-700">{cert}</span></div>
                  ))}
                </div>
              </div>
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <h3 className="font-bold text-slate-800 mb-3">Thông tin liên hệ</h3>
                <div className="space-y-2">
                  {[[Mail,selected.email],[Phone,selected.phone]].map(([Icon,val]:any,i) => (
                    <div key={i} className="flex items-center gap-2 text-sm text-slate-600"><Icon className="w-4 h-4 text-slate-400" />{val}</div>
                  ))}
                </div>
              </div>
              <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 flex items-center gap-3">
                <Eye className="w-5 h-5 text-slate-400 shrink-0" />
                <p className="text-sm text-slate-500">Hoạt động lần cuối: <strong className="text-slate-700">{selected.lastActive}</strong></p>
              </div>
            </div>
          </div>
        </div>
      </EmployerAdminLayout>
    );
  }

  return (
    <EmployerAdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Kho ứng viên</h1>
            <p className="text-slate-500 text-sm mt-0.5">{filtered.length} ứng viên · {candidates.filter((c) => c.saved).length} đã lưu</p>
          </div>
          <Button variant="outline" size="sm" className="gap-1.5"><Download className="w-4 h-4" />Xuất danh sách</Button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-5 flex flex-wrap gap-3">
          <div className="relative flex-1 min-w-48">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input className="pl-9 h-9" placeholder="Tìm theo tên, kỹ năng..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm bg-white" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)}>
            {["Tất cả","Hà Nội","TP.HCM","Đà Nẵng"].map((l) => <option key={l}>{l}</option>)}
          </select>
          <select className="border border-slate-200 rounded-xl px-3 py-1.5 text-sm bg-white" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            {["Tất cả","Sẵn sàng làm việc","Đang cân nhắc","Không tìm việc"].map((s) => <option key={s}>{s}</option>)}
          </select>
        </div>

        {/* Candidate cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((c) => (
            <div key={c.id} className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 hover:shadow-md transition-all cursor-pointer group" onClick={() => setSelected(c)}>
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white font-bold shrink-0">{c.name[0]}</div>
                  <div>
                    <p className="font-bold text-slate-800 group-hover:text-blue-700 transition-colors">{c.name}</p>
                    <p className="text-xs text-slate-400">{c.title}</p>
                  </div>
                </div>
                <button onClick={(e) => { e.stopPropagation(); toggleSave(c.id); }} className="p-1 hover:bg-slate-100 rounded-lg">
                  <Bookmark className={`w-4 h-4 ${c.saved ? "fill-blue-500 text-blue-500" : "text-slate-300"}`} />
                </button>
              </div>

              <div className="flex items-center gap-2 mb-3 flex-wrap">
                <Badge className={STATUS_COLORS[c.status]}>{c.status}</Badge>
                <div className="flex items-center gap-1"><Zap className="w-3 h-3 text-amber-400" /><span className={`text-xs font-bold ${c.match >= 85 ? "text-emerald-600" : "text-blue-600"}`}>{c.match}% match</span></div>
              </div>

              <div className="text-xs text-slate-500 space-y-1 mb-3">
                <div className="flex items-center gap-1.5"><GraduationCap className="w-3.5 h-3.5" />{c.school} · GPA {c.gpa}</div>
                <div className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" />{c.location} · {c.exp} kinh nghiệm</div>
              </div>

              <div className="flex flex-wrap gap-1 mb-3">
                {c.skills.slice(0, 3).map((s) => <span key={s} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-full">{s}</span>)}
                {c.skills.length > 3 && <span className="text-xs text-slate-400">+{c.skills.length - 3}</span>}
              </div>

              <div className="flex items-center justify-between text-xs text-slate-400 pt-3 border-t border-slate-50">
                <span>Active: {c.lastActive}</span>
                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-500 transition-colors" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </EmployerAdminLayout>
  );
}
