import { useState } from "react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Shield, Save, RefreshCw } from "lucide-react";

const ROLES = ["SUPER_ADMIN","PLATFORM_ADMIN","SUPPORT","SCHOOL_ADMIN","CAREER_CENTER","EMPLOYER_ADMIN","RECRUITER","CANDIDATE"];
const ROLE_LABELS: Record<string,string> = {
  SUPER_ADMIN: "Super Admin", PLATFORM_ADMIN: "Platform Admin", SUPPORT: "Support",
  SCHOOL_ADMIN: "School Admin", CAREER_CENTER: "Career Center",
  EMPLOYER_ADMIN: "Employer Admin", RECRUITER: "Recruiter", CANDIDATE: "Ứng viên",
};
const ROLE_COLORS: Record<string,string> = {
  SUPER_ADMIN: "bg-red-100 text-red-700", PLATFORM_ADMIN: "bg-red-50 text-red-600",
  SUPPORT: "bg-amber-100 text-amber-700", SCHOOL_ADMIN: "bg-violet-100 text-violet-700",
  CAREER_CENTER: "bg-emerald-100 text-emerald-700", EMPLOYER_ADMIN: "bg-blue-100 text-blue-700",
  RECRUITER: "bg-cyan-100 text-cyan-700", CANDIDATE: "bg-slate-100 text-slate-600",
};

const MODULES = [
  { id: "users", label: "Người dùng", actions: ["view","create","edit","delete"] },
  { id: "schools", label: "Trường học", actions: ["view","create","edit","delete","export"] },
  { id: "companies", label: "Doanh nghiệp", actions: ["view","create","edit","delete","export"] },
  { id: "students", label: "Sinh viên", actions: ["view","create","edit","import","export"] },
  { id: "jobs", label: "Tin tuyển dụng", actions: ["view","create","edit","delete","approve"] },
  { id: "internships", label: "Thực tập", actions: ["view","create","edit","delete","approve"] },
  { id: "candidates", label: "Ứng viên", actions: ["view","contact","export"] },
  { id: "applications", label: "Đơn ứng tuyển", actions: ["view","create","edit","delete"] },
  { id: "reports", label: "Báo cáo", actions: ["view","export"] },
  { id: "payments", label: "Thanh toán", actions: ["view","create","edit"] },
  { id: "permissions", label: "Phân quyền", actions: ["view","edit"] },
  { id: "logs", label: "Audit Logs", actions: ["view"] },
  { id: "content", label: "Kiểm duyệt", actions: ["moderate"] },
];

const ACTION_LABELS: Record<string,string> = {
  view:"Xem", create:"Tạo", edit:"Sửa", delete:"Xoá",
  export:"Xuất", import:"Nhập", approve:"Duyệt",
  contact:"Liên hệ", moderate:"Kiểm duyệt",
};

type PermMatrix = Record<string, Record<string, boolean>>;

function buildDefaultMatrix(): PermMatrix {
  const matrix: PermMatrix = {};
  for (const role of ROLES) {
    matrix[role] = {};
    for (const mod of MODULES) {
      for (const action of mod.actions) {
        const key = `${mod.id}.${action}`;
        if (role === "SUPER_ADMIN") { matrix[role][key] = true; continue; }
        if (role === "PLATFORM_ADMIN") { matrix[role][key] = !["delete"].includes(action); continue; }
        if (role === "SUPPORT") { matrix[role][key] = action === "view" && ["users","schools","companies","jobs","internships","reports"].includes(mod.id); continue; }
        if (role === "SCHOOL_ADMIN") { matrix[role][key] = ["students","internships","companies","jobs","reports","admissions"].includes(mod.id) && ["view","create","edit","import","export"].includes(action); continue; }
        if (role === "CAREER_CENTER") { matrix[role][key] = ["students","internships","companies","jobs","reports"].includes(mod.id) && action === "view"; continue; }
        if (role === "EMPLOYER_ADMIN") { matrix[role][key] = ["jobs","internships","candidates","applications","reports","payments"].includes(mod.id) && action !== "delete"; continue; }
        if (role === "RECRUITER") { matrix[role][key] = ["jobs","candidates","applications"].includes(mod.id) && ["view","create","edit","contact"].includes(action); continue; }
        if (role === "CANDIDATE") { matrix[role][key] = ["jobs","internships","applications","reports"].includes(mod.id) && ["view","create"].includes(action); continue; }
        matrix[role][key] = false;
      }
    }
  }
  return matrix;
}

export default function SuperAdminPermissions() {
  const [matrix, setMatrix] = useState(buildDefaultMatrix);
  const [selectedRole, setSelectedRole] = useState<string>("EMPLOYER_ADMIN");
  const [dirty, setDirty] = useState(false);
  const { toast } = useToast();

  const toggle = (role: string, key: string) => {
    if (role === "SUPER_ADMIN") return;
    setMatrix((m) => ({ ...m, [role]: { ...m[role], [key]: !m[role][key] } }));
    setDirty(true);
  };

  const save = () => {
    setDirty(false);
    toast({ title: "Đã lưu cấu hình phân quyền", description: "Thay đổi có hiệu lực ngay lập tức." });
  };

  return (
    <SuperAdminLayout>
      <div className="max-w-full">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Ma trận Phân quyền</h1>
            <p className="text-slate-500 text-sm mt-0.5">Cấu hình quyền truy cập theo vai trò và module</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => { setMatrix(buildDefaultMatrix()); setDirty(false); toast({ title: "Đã khôi phục về mặc định" }); }}>
              <RefreshCw className="w-4 h-4 mr-1.5" />Khôi phục
            </Button>
            <Button size="sm" className={`gap-1.5 ${dirty ? "bg-red-600 hover:bg-red-500" : "bg-slate-400"}`} onClick={save} disabled={!dirty}>
              <Save className="w-4 h-4" />{dirty ? "Lưu thay đổi" : "Đã lưu"}
            </Button>
          </div>
        </div>

        {/* Role selector */}
        <div className="flex flex-wrap gap-2 mb-5">
          {ROLES.map((role) => (
            <button key={role} onClick={() => setSelectedRole(role)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-all ${selectedRole === role ? `${ROLE_COLORS[role]} ring-2 ring-offset-1 ring-current` : "bg-white text-slate-500 border-slate-200 hover:border-slate-400"}`}>
              {ROLE_LABELS[role]}
            </button>
          ))}
        </div>

        {selectedRole === "SUPER_ADMIN" && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-4 mb-5 flex items-center gap-3">
            <Shield className="w-5 h-5 text-red-600 shrink-0" />
            <p className="text-sm text-red-700 font-medium">Super Admin có toàn bộ quyền truy cập và không thể thay đổi.</p>
          </div>
        )}

        {/* Matrix table */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                <th className="text-left px-5 py-3 text-slate-600 font-semibold min-w-36">Module</th>
                {["view","create","edit","delete","approve","import","export","contact","moderate"].map((action) => (
                  <th key={action} className="text-center px-3 py-3 text-slate-500 font-medium text-xs min-w-14">
                    {ACTION_LABELS[action]}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {MODULES.map((mod) => (
                <tr key={mod.id} className="hover:bg-slate-50/30">
                  <td className="px-5 py-3 font-medium text-slate-700">{mod.label}</td>
                  {["view","create","edit","delete","approve","import","export","contact","moderate"].map((action) => {
                    const key = `${mod.id}.${action}`;
                    const hasAction = mod.actions.includes(action);
                    const checked = matrix[selectedRole]?.[key] ?? false;
                    return (
                      <td key={action} className="text-center px-3 py-3">
                        {hasAction ? (
                          <button onClick={() => toggle(selectedRole, key)}
                            className={`w-6 h-6 rounded-md border-2 flex items-center justify-center mx-auto transition-all ${
                              checked
                                ? selectedRole === "SUPER_ADMIN"
                                  ? "bg-red-500 border-red-500"
                                  : "bg-blue-500 border-blue-500"
                                : "bg-white border-slate-200 hover:border-slate-400"
                            } ${selectedRole === "SUPER_ADMIN" ? "cursor-not-allowed" : "cursor-pointer"}`}>
                            {checked && <div className="w-2.5 h-2.5 bg-white rounded-sm" />}
                          </button>
                        ) : (
                          <div className="w-6 h-6 rounded-md border border-slate-100 bg-slate-50 mx-auto opacity-30" />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-400">
          <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-blue-500" />Được phép</div>
          <div className="flex items-center gap-2"><div className="w-4 h-4 rounded border-2 border-slate-200" />Không có quyền</div>
          <div className="flex items-center gap-2"><div className="w-4 h-4 rounded bg-slate-100 opacity-50" />Không áp dụng</div>
        </div>
      </div>
    </SuperAdminLayout>
  );
}
