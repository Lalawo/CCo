import { useState } from "react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { Users, Plus, Edit, Lock, Unlock, Briefcase, Star, BarChart3, Mail, Phone, Shield } from "lucide-react";

const TEAM_MEMBERS = [
  { id:"t001", name:"Nguyễn Văn Đức", email:"admin@fpt.com", role:"EMPLOYER_ADMIN", dept:"HR", jobs:8, apps:143, hired:12, status:"active", joined:"01/01/2026", lastLogin:"Hôm nay", avatar:"Đ" },
  { id:"t002", name:"Võ Thị Thu Hà", email:"recruiter@fpt.com", role:"RECRUITER", dept:"Engineering HR", jobs:5, apps:89, hired:8, status:"active", joined:"15/02/2026", lastLogin:"Hôm nay", avatar:"H" },
  { id:"t003", name:"Phạm Minh Khoa", email:"khoa.pm@fpt.com", role:"RECRUITER", dept:"Product HR", jobs:3, apps:42, hired:4, status:"active", joined:"01/03/2026", lastLogin:"Hôm qua", avatar:"K" },
  { id:"t004", name:"Lê Thị Bảo Châu", email:"chau.ltb@fpt.com", role:"HIRING_MANAGER", dept:"R&D", jobs:2, apps:28, hired:3, status:"active", joined:"10/03/2026", lastLogin:"2 ngày trước", avatar:"C" },
  { id:"t005", name:"Trần Quang Vinh", email:"vinh.tq@fpt.com", role:"RECRUITER", dept:"Design HR", jobs:2, apps:15, hired:2, status:"pending", joined:"01/06/2026", lastLogin:"—", avatar:"V" },
];

const ROLE_BADGE: Record<string,string> = {
  EMPLOYER_ADMIN: "bg-blue-100 text-blue-700 border-blue-200",
  RECRUITER: "bg-cyan-100 text-cyan-700 border-cyan-200",
  HIRING_MANAGER: "bg-violet-100 text-violet-700 border-violet-200",
};

const ROLE_PERMISSIONS: Record<string,string[]> = {
  EMPLOYER_ADMIN: ["Toàn quyền quản lý công ty","Thêm/xoá thành viên","Cài đặt billing","Xem tất cả tin & ứng viên","Xuất báo cáo"],
  RECRUITER: ["Tạo & quản lý tin tuyển dụng","Xem & di chuyển ứng viên trong pipeline","Liên hệ ứng viên","Xem báo cáo của mình"],
  HIRING_MANAGER: ["Xem ứng viên được phân công","Phê duyệt/từ chối ở vòng phỏng vấn","Xem báo cáo phòng ban"],
};

export default function EmployerTeam() {
  const [members, setMembers] = useState(TEAM_MEMBERS);
  const [showInvite, setShowInvite] = useState(false);
  const [selectedMember, setSelectedMember] = useState<typeof TEAM_MEMBERS[0] | null>(null);
  const { toast } = useToast();
  const { user } = useAuth();

  const toggleLock = (id: string) => {
    setMembers((prev) => prev.map((m) => m.id === id ? { ...m, status: m.status === "active" ? "locked" : "active" } : m));
    toast({ title: "Đã cập nhật trạng thái thành viên" });
  };

  if (selectedMember) {
    return (
      <EmployerAdminLayout>
        <div className="max-w-3xl mx-auto">
          <button onClick={() => setSelectedMember(null)} className="text-slate-500 hover:text-slate-800 text-sm mb-4 transition-colors">← Quay lại nhóm</button>
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 mb-5">
            <div className="flex items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center text-white font-bold text-xl shrink-0">{selectedMember.avatar}</div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-1">
                  <h2 className="text-xl font-bold text-slate-800">{selectedMember.name}</h2>
                  <Badge className={ROLE_BADGE[selectedMember.role]}>{selectedMember.role.replace(/_/g," ")}</Badge>
                  <Badge className={selectedMember.status === "active" ? "bg-green-100 text-green-700 border-green-200" : selectedMember.status === "pending" ? "bg-amber-100 text-amber-700 border-amber-200" : "bg-red-100 text-red-700 border-red-200"}>
                    {selectedMember.status === "active" ? "Hoạt động" : selectedMember.status === "pending" ? "Chờ kích hoạt" : "Bị khoá"}
                  </Badge>
                </div>
                <p className="text-slate-500 text-sm">{selectedMember.dept} · Tham gia {selectedMember.joined}</p>
              </div>
              <Button variant="outline" size="sm"><Edit className="w-4 h-4 mr-1.5" />Chỉnh sửa</Button>
            </div>
            <div className="grid grid-cols-3 gap-4 mt-5 pt-5 border-t border-slate-100 text-center">
              {[["Tin phụ trách",selectedMember.jobs],["Ứng viên đã xử lý",selectedMember.apps],["Đã tuyển",selectedMember.hired]].map(([k,v]) => (
                <div key={k as string}><div className="text-xl font-bold text-slate-800">{v}</div><div className="text-xs text-slate-500">{k as string}</div></div>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-3 flex items-center gap-2"><Shield className="w-4 h-4 text-blue-500" />Quyền hạn</h3>
              <div className="space-y-2">
                {(ROLE_PERMISSIONS[selectedMember.role] ?? []).map((p) => (
                  <div key={p} className="flex items-center gap-2 text-sm"><div className="w-1.5 h-1.5 bg-blue-500 rounded-full shrink-0" /><span className="text-slate-600">{p}</span></div>
                ))}
              </div>
            </div>
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <h3 className="font-bold text-slate-800 mb-4">Thao tác</h3>
              <div className="space-y-2">
                <Button variant="outline" className="w-full justify-start gap-2" onClick={() => toast({ title: "Gửi email" })}><Mail className="w-4 h-4" />Gửi email</Button>
                <Button variant="outline" className="w-full justify-start gap-2" onClick={() => toast({ title: "Reset mật khẩu" })}><Lock className="w-4 h-4" />Reset mật khẩu</Button>
                <Button variant="outline" className="w-full justify-start gap-2 text-amber-600 border-amber-200 hover:bg-amber-50" onClick={() => { toggleLock(selectedMember.id); setSelectedMember(null); }}>
                  {selectedMember.status === "active" ? <><Lock className="w-4 h-4" />Khoá tài khoản</> : <><Unlock className="w-4 h-4" />Mở khoá tài khoản</>}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </EmployerAdminLayout>
    );
  }

  return (
    <EmployerAdminLayout>
      <div className="max-w-5xl mx-auto">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Nhóm Tuyển dụng</h1>
            <p className="text-slate-500 text-sm mt-0.5">{members.length} thành viên · {user?.tenantName}</p>
          </div>
          <Button size="sm" className="bg-blue-600 hover:bg-blue-500 gap-1.5" onClick={() => setShowInvite(true)}>
            <Plus className="w-4 h-4" />Mời thành viên
          </Button>
        </div>

        {/* Role summary */}
        <div className="grid grid-cols-3 gap-4 mb-6">
          {[["EMPLOYER_ADMIN","Employer Admin","bg-blue-50 border-blue-100"],["RECRUITER","Recruiter","bg-cyan-50 border-cyan-100"],["HIRING_MANAGER","Hiring Manager","bg-violet-50 border-violet-100"]].map(([role,label,color]) => (
            <div key={role as string} className={`rounded-2xl border p-4 ${color}`}>
              <div className="text-xl font-bold text-slate-800">{members.filter((m) => m.role === role).length}</div>
              <div className="text-sm text-slate-600">{label as string}</div>
              <div className="text-xs text-slate-400 mt-0.5">{ROLE_PERMISSIONS[role as string]?.length} quyền hạn</div>
            </div>
          ))}
        </div>

        {/* Team table */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-slate-100 bg-slate-50/60">
              <th className="text-left px-5 py-3 text-slate-500 font-medium">Thành viên</th>
              <th className="text-left px-4 py-3 text-slate-500 font-medium">Vai trò</th>
              <th className="text-left px-4 py-3 text-slate-500 font-medium hidden md:table-cell">Phòng ban</th>
              <th className="text-center px-4 py-3 text-slate-500 font-medium hidden lg:table-cell">Tin phụ trách</th>
              <th className="text-center px-4 py-3 text-slate-500 font-medium hidden lg:table-cell">Đã tuyển</th>
              <th className="text-left px-4 py-3 text-slate-500 font-medium">Trạng thái</th>
              <th className="text-right px-4 py-3 text-slate-500 font-medium">Thao tác</th>
            </tr></thead>
            <tbody className="divide-y divide-slate-50">
              {members.map((m) => (
                <tr key={m.id} className="hover:bg-slate-50/50 transition-colors cursor-pointer" onClick={() => setSelectedMember(m)}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-400 to-indigo-600 flex items-center justify-center text-white font-bold text-xs shrink-0">{m.avatar}</div>
                      <div><p className="font-medium text-slate-800">{m.name}</p><p className="text-xs text-slate-400">{m.email}</p></div>
                    </div>
                  </td>
                  <td className="px-4 py-3"><Badge className={ROLE_BADGE[m.role]}>{m.role.replace(/_/g," ")}</Badge></td>
                  <td className="px-4 py-3 text-slate-600 hidden md:table-cell">{m.dept}</td>
                  <td className="px-4 py-3 text-center font-semibold text-slate-800 hidden lg:table-cell">{m.jobs}</td>
                  <td className="px-4 py-3 text-center hidden lg:table-cell">
                    <span className="text-emerald-700 font-semibold">{m.hired}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full ${m.status === "active" ? "bg-green-100 text-green-700" : m.status === "pending" ? "bg-amber-100 text-amber-700" : "bg-red-100 text-red-700"}`}>
                      {m.status === "active" ? "Hoạt động" : m.status === "pending" ? "Chờ kích hoạt" : "Bị khoá"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-1">
                      <button className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-blue-600" onClick={() => setSelectedMember(m)}><Edit className="w-3.5 h-3.5" /></button>
                      <button className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-amber-600" onClick={() => toggleLock(m.id)}>
                        {m.status === "active" ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {showInvite && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4" onClick={() => setShowInvite(false)}>
          <div className="bg-white rounded-3xl shadow-2xl max-w-md w-full p-6" onClick={(e) => e.stopPropagation()}>
            <h2 className="text-lg font-bold text-slate-800 mb-4">Mời thành viên mới</h2>
            <div className="space-y-3">
              <div><label className="text-sm text-slate-600 block mb-1">Email *</label><Input type="email" placeholder="colleague@company.com" /></div>
              <div><label className="text-sm text-slate-600 block mb-1">Vai trò</label>
                <select className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm">{["RECRUITER","HIRING_MANAGER","EMPLOYER_ADMIN"].map((r) => <option key={r}>{r.replace(/_/g," ")}</option>)}</select>
              </div>
              <div><label className="text-sm text-slate-600 block mb-1">Phòng ban phụ trách</label><Input placeholder="Engineering, Product..." /></div>
            </div>
            <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 mt-3">
              <p className="text-xs text-blue-700">Người được mời sẽ nhận email kích hoạt và đăng nhập bằng tài khoản CareerConnect.</p>
            </div>
            <div className="flex gap-3 mt-5">
              <Button variant="outline" className="flex-1" onClick={() => setShowInvite(false)}>Huỷ</Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-500" onClick={() => { setShowInvite(false); toast({ title: "Đã gửi lời mời qua email" }); }}>Gửi lời mời</Button>
            </div>
          </div>
        </div>
      )}
    </EmployerAdminLayout>
  );
}
