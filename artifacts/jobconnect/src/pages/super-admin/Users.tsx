import { useEffect, useState } from "react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { BriefcaseBusiness, CheckCircle, ChevronLeft, ChevronRight, CircleDollarSign, Database, Eye, GraduationCap, IdCard, Mail, Search, UserCheck, Users, X } from "lucide-react";

type UserRow = {
  id: string;
  fullName: string;
  email: string;
  role: "STUDENT" | "CANDIDATE";
  profileType: "student" | "candidate";
  profileId: number;
  tenantName: string | null;
  createdAt: string;
  loginEnabled: boolean;
};

type UsersResponse = {
  users: UserRow[];
  pagination: { page: number; limit: number; total: number; totalPages: number };
  summary: { total: number; students: number; candidates: number; loginEnabled: number };
};

type UserDetail = {
  id: number;
  profileType: "student" | "candidate";
  role: "STUDENT" | "CANDIDATE";
  fullName: string;
  email: string;
  schoolName: string | null;
  schoolId: number | null;
  major: string;
  gpa: string | null;
  status: string;
  createdAt: string;
  updatedAt: string;
  loginEnabled: boolean;
  studentCode?: string;
  graduationYear?: number;
  experienceYears?: number;
  currentTitle?: string | null;
  salaryExpectation?: number | null;
  skills?: string;
  bio?: string | null;
};

const EMPTY: UsersResponse = {
  users: [],
  pagination: { page: 1, limit: 50, total: 0, totalPages: 1 },
  summary: { total: 0, students: 0, candidates: 0, loginEnabled: 0 },
};

const formatNumber = (value: number) => value.toLocaleString("vi-VN");

export default function SuperAdminUsers() {
  const linkedParams = new URLSearchParams(window.location.search);
  const linkedProvince = linkedParams.get("province") || "";
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [role, setRole] = useState(() => linkedParams.get("role") || "");
  const [login, setLogin] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<UsersResponse>(EMPTY);
  const [loading, setLoading] = useState(true);
  const [selectedUser, setSelectedUser] = useState<UserDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setDebouncedSearch(search.trim());
      setPage(1);
    }, 350);
    return () => window.clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), limit: "50" });
    if (debouncedSearch) params.set("search", debouncedSearch);
    if (role) params.set("role", role);
    if (login) params.set("login", login);
    if (linkedProvince) params.set("province", linkedProvince);
    setLoading(true);
    fetch(`/api/admin/users?${params}`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error("Không thể tải danh sách người dùng");
        return response.json();
      })
      .then(setData)
      .catch((error) => {
        if (error.name !== "AbortError") console.error(error);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedSearch, role, login, page, linkedProvince]);

  const changeFilter = (setter: (value: string) => void, value: string) => {
    setter(value);
    setPage(1);
  };

  const openDetails = async (user: UserRow) => {
    setDetailLoading(true);
    try {
      const response = await fetch(`/api/admin/users/${user.profileType}/${user.profileId}`);
      if (!response.ok) throw new Error("Không thể tải chi tiết hồ sơ");
      setSelectedUser(await response.json());
    } catch (error) {
      console.error(error);
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-slate-800">Quản lý Người dùng</h1>
          <p className="text-slate-500 text-sm mt-1">
            Tổng hợp hồ sơ sinh viên và ứng viên trực tiếp từ cơ sở dữ liệu; tài khoản đăng nhập được thống kê riêng.
          </p>
          {linkedProvince && <p className="text-xs font-semibold text-blue-700 mt-1">Đang lọc theo tỉnh: {linkedProvince}</p>}
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
          {[
            { label: "Tổng hồ sơ", value: data.summary.total, icon: Database, color: "text-red-600 bg-red-50" },
            { label: "Sinh viên", value: data.summary.students, icon: GraduationCap, color: "text-emerald-600 bg-emerald-50" },
            { label: "Người tìm việc", value: data.summary.candidates, icon: Users, color: "text-violet-600 bg-violet-50" },
            { label: "Có thể đăng nhập", value: data.summary.loginEnabled, icon: UserCheck, color: "text-blue-600 bg-blue-50" },
          ].map(({ label, value, icon: Icon, color }) => (
            <div key={label} className="bg-white border border-slate-100 rounded-2xl p-4 shadow-sm">
              <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${color}`}><Icon className="w-5 h-5" /></div>
              <p className="text-xl sm:text-2xl font-extrabold text-slate-800">{formatNumber(value)}</p>
              <p className="text-xs text-slate-500 mt-1">{label}</p>
            </div>
          ))}
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-4 mb-5 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input className="pl-9 h-10" placeholder="Tìm tên hoặc email..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="border border-slate-200 rounded-xl px-3 h-10 text-sm text-slate-700 bg-white" value={role} onChange={(e) => changeFilter(setRole, e.target.value)}>
            <option value="">Tất cả vai trò</option>
            <option value="STUDENT">Sinh viên</option>
            <option value="CANDIDATE">Người tìm việc</option>
          </select>
          <select className="border border-slate-200 rounded-xl px-3 h-10 text-sm text-slate-700 bg-white" value={login} onChange={(e) => changeFilter(setLogin, e.target.value)}>
            <option value="">Tất cả trạng thái</option>
            <option value="enabled">Có thể đăng nhập</option>
            <option value="disabled">Chỉ là hồ sơ mô phỏng</option>
          </select>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/60">
                  <th className="text-left px-4 py-3 text-slate-500 font-medium">Người dùng</th>
                  <th className="text-left px-4 py-3 text-slate-500 font-medium">Vai trò</th>
                  <th className="text-left px-4 py-3 text-slate-500 font-medium">Trường</th>
                  <th className="text-left px-4 py-3 text-slate-500 font-medium">Loại dữ liệu</th>
                  <th className="text-left px-4 py-3 text-slate-500 font-medium">Đăng nhập</th>
                  <th className="text-right px-4 py-3 text-slate-500 font-medium">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {data.users.map((user) => (
                  <tr key={user.id} className="hover:bg-slate-50/60 transition-colors cursor-pointer" onClick={() => openDetails(user)}>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-400 to-slate-600 flex items-center justify-center text-white font-bold shrink-0">
                          {user.fullName.charAt(0)}
                        </div>
                        <div>
                          <p className="font-medium text-slate-800">{user.fullName}</p>
                          <p className="text-xs text-slate-400">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge className={user.role === "STUDENT" ? "bg-emerald-50 text-emerald-700 border-emerald-200" : "bg-violet-50 text-violet-700 border-violet-200"}>
                        {user.role === "STUDENT" ? "Sinh viên" : "Người tìm việc"}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{user.tenantName ?? "—"}</td>
                    <td className="px-4 py-3"><Badge variant="outline" className="text-slate-500">[Mô phỏng]</Badge></td>
                    <td className="px-4 py-3">
                      {user.loginEnabled ? (
                        <span className="inline-flex items-center gap-1.5 text-green-700 text-xs font-medium"><CheckCircle className="w-4 h-4" />Có thể đăng nhập</span>
                      ) : (
                        <span className="text-xs text-slate-400">Không đăng nhập</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <Button variant="ghost" size="sm" className="text-slate-500 hover:text-red-600" disabled={detailLoading}>
                        <Eye className="w-4 h-4 mr-1.5" />Xem
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {loading && <div className="py-12 text-center text-sm text-slate-400">Đang tải danh sách...</div>}
          {!loading && data.users.length === 0 && <div className="py-12 text-center text-sm text-slate-400">Không tìm thấy hồ sơ phù hợp.</div>}

          <div className="border-t border-slate-100 px-4 py-3 flex flex-col sm:flex-row items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              {formatNumber(data.pagination.total)} kết quả · Trang {formatNumber(data.pagination.page)}/{formatNumber(data.pagination.totalPages)}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" disabled={loading || page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))}>
                <ChevronLeft className="w-4 h-4 mr-1" />Trước
              </Button>
              <Button variant="outline" size="sm" disabled={loading || page >= data.pagination.totalPages} onClick={() => setPage((value) => value + 1)}>
                Sau<ChevronRight className="w-4 h-4 ml-1" />
              </Button>
            </div>
          </div>
        </div>

        {selectedUser && (
          <div className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-5" onClick={() => setSelectedUser(null)}>
            <div className="bg-white w-full sm:max-w-3xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl shadow-2xl" onClick={(event) => event.stopPropagation()}>
              <div className={`p-6 sm:p-8 text-white relative ${selectedUser.profileType === "student" ? "bg-gradient-to-br from-emerald-700 to-teal-600" : "bg-gradient-to-br from-violet-800 to-indigo-700"}`}>
                <button className="absolute right-5 top-5 p-2 rounded-full bg-white/15 hover:bg-white/25" onClick={() => setSelectedUser(null)} aria-label="Đóng">
                  <X className="w-5 h-5" />
                </button>
                <div className="flex items-center gap-4 pr-10">
                  <div className="w-16 h-16 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center text-2xl font-bold">{selectedUser.fullName.charAt(0)}</div>
                  <div>
                    <div className="flex flex-wrap gap-2 mb-2">
                      <Badge className="bg-white/20 text-white border-white/30">{selectedUser.profileType === "student" ? "Sinh viên" : "Người đi làm"}</Badge>
                      <Badge className="bg-white/20 text-white border-white/30">[Mô phỏng]</Badge>
                    </div>
                    <h2 className="text-2xl font-bold">{selectedUser.fullName}</h2>
                    <p className="text-white/75 text-sm mt-1">{selectedUser.profileType === "student" ? selectedUser.major : selectedUser.currentTitle || selectedUser.major}</p>
                  </div>
                </div>
              </div>

              <div className="p-5 sm:p-8">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
                  <div className="rounded-2xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-400 mb-1">ID hồ sơ</p>
                    <p className="font-semibold text-slate-800">{selectedUser.profileType}-{selectedUser.id}</p>
                  </div>
                  <div className="rounded-2xl border border-slate-200 p-4">
                    <p className="text-xs text-slate-400 mb-1">Loại dữ liệu</p>
                    <p className="font-semibold text-slate-800">Dữ liệu mô phỏng</p>
                  </div>
                  <div className={`rounded-2xl border p-4 ${selectedUser.loginEnabled ? "border-green-200 bg-green-50" : "border-slate-200"}`}>
                    <p className="text-xs text-slate-400 mb-1">Quyền đăng nhập</p>
                    <p className={selectedUser.loginEnabled ? "font-semibold text-green-700" : "font-semibold text-slate-500"}>
                      {selectedUser.loginEnabled ? "Đã kích hoạt" : "Không được đăng nhập"}
                    </p>
                  </div>
                </div>

                <section className="mb-6">
                  <h3 className="font-bold text-slate-800 mb-3">Thông tin tài khoản</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <DetailItem icon={Mail} label="Email" value={selectedUser.email} />
                    <DetailItem icon={GraduationCap} label="Trường" value={selectedUser.schoolName || "Chưa cập nhật"} />
                    <DetailItem icon={BriefcaseBusiness} label="Ngành/chuyên môn" value={selectedUser.major} />
                    <DetailItem icon={IdCard} label="Trạng thái hồ sơ" value={selectedUser.status === "simulated" ? "Mô phỏng" : selectedUser.status} />
                  </div>
                </section>

                {selectedUser.profileType === "student" ? (
                  <section>
                    <h3 className="font-bold text-slate-800 mb-3">Thông tin sinh viên</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <DetailItem icon={IdCard} label="Mã sinh viên" value={selectedUser.studentCode || "—"} />
                      <DetailItem icon={GraduationCap} label="GPA" value={selectedUser.gpa || "—"} />
                      <DetailItem icon={GraduationCap} label="Năm tốt nghiệp" value={String(selectedUser.graduationYear || "—")} />
                    </div>
                  </section>
                ) : (
                  <section>
                    <h3 className="font-bold text-slate-800 mb-3">Hồ sơ nghề nghiệp</h3>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
                      <DetailItem icon={BriefcaseBusiness} label="Chức danh hiện tại" value={selectedUser.currentTitle || "Chưa cập nhật"} />
                      <DetailItem icon={BriefcaseBusiness} label="Kinh nghiệm" value={`${selectedUser.experienceYears || 0} năm`} />
                      <DetailItem icon={CircleDollarSign} label="Lương mong muốn" value={selectedUser.salaryExpectation ? `${formatNumber(selectedUser.salaryExpectation)} ₫/tháng` : "Thỏa thuận"} />
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-4 mb-3">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Kỹ năng</p>
                      <div className="flex flex-wrap gap-2">
                        {(selectedUser.skills || "Chưa cập nhật").split(",").map((skill) => <Badge key={skill} variant="outline" className="bg-white">{skill.trim()}</Badge>)}
                      </div>
                    </div>
                    <div className="rounded-2xl bg-slate-50 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-slate-400 mb-2">Giới thiệu</p>
                      <p className="text-sm leading-6 text-slate-600">{selectedUser.bio || "Chưa có thông tin giới thiệu."}</p>
                    </div>
                  </section>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </SuperAdminLayout>
  );
}

function DetailItem({ icon: Icon, label, value }: { icon: typeof Mail; label: string; value: string }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4 flex gap-3">
      <div className="w-9 h-9 rounded-xl bg-white border border-slate-200 flex items-center justify-center shrink-0"><Icon className="w-4 h-4 text-slate-500" /></div>
      <div className="min-w-0">
        <p className="text-xs text-slate-400 mb-1">{label}</p>
        <p className="text-sm font-medium text-slate-700 break-words">{value}</p>
      </div>
    </div>
  );
}