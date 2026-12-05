import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getListSchoolStaffQueryKey,
  useAddSchoolStaff,
  useListSchoolStaff,
  useRevokeSchoolStaff,
  useUpdateSchoolStaffRole,
  type SchoolStaffMember,
  type SchoolStaffRole,
} from "@workspace/api-client-react";
import { AlertCircle, CheckCircle2, Loader2, Shield, UserPlus, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type SchoolStaffManagerProps = {
  schoolId: number;
  canView: boolean;
  canManage: boolean;
  demoPreview?: boolean;
};

const ROLE_OPTIONS: Array<{ value: SchoolStaffRole; label: string; permissions: string }> = [
  {
    value: "SCHOOL_ADMIN",
    label: "Quản trị trường",
    permissions: "Quản lý hồ sơ trường, toàn bộ nghiệp vụ và nhân sự trong trường.",
  },
  {
    value: "ADMISSION_OFFICER",
    label: "Cán bộ tuyển sinh",
    permissions: "Tạo và cập nhật hồ sơ, quy trình và nội dung tuyển sinh.",
  },
  {
    value: "ACADEMIC_OFFICER",
    label: "Cán bộ đào tạo",
    permissions: "Quản lý chương trình, lớp, khóa học và hồ sơ học tập.",
  },
  {
    value: "FINANCE_OFFICER",
    label: "Cán bộ tài chính",
    permissions: "Xem và cập nhật thông tin học phí của sinh viên.",
  },
  {
    value: "VIEWER",
    label: "Người xem",
    permissions: "Chỉ xem các dữ liệu tuyển sinh và đào tạo được phân quyền.",
  },
];

const ROLE_LABELS = Object.fromEntries(ROLE_OPTIONS.map(role => [role.value, role.label])) as Record<SchoolStaffRole, string>;

const DEMO_STAFF: SchoolStaffMember[] = [
  {
    userId: "demo-school-admin",
    email: "quantri@minhhoa.edu.vn",
    fullName: "Nguyễn Minh An",
    roles: ["SCHOOL_ADMIN"],
    createdAt: "2026-03-10T00:00:00.000Z",
  },
  {
    userId: "demo-admissions",
    email: "tuyensinh@minhhoa.edu.vn",
    fullName: "Trần Thu Hà",
    roles: ["ADMISSION_OFFICER"],
    createdAt: "2026-04-08T00:00:00.000Z",
  },
  {
    userId: "demo-academic",
    email: "daotao@minhhoa.edu.vn",
    fullName: "Lê Quốc Bảo",
    roles: ["ACADEMIC_OFFICER"],
    createdAt: "2026-05-16T00:00:00.000Z",
  },
  {
    userId: "demo-finance",
    email: "taichinh@minhhoa.edu.vn",
    fullName: "Phạm Ngọc Linh",
    roles: ["FINANCE_OFFICER"],
    createdAt: "2026-06-02T00:00:00.000Z",
  },
];

function errorMessage(error: unknown): string {
  if (error && typeof error === "object" && "data" in error) {
    const data = (error as { data?: { error?: unknown } }).data;
    if (typeof data?.error === "string") return data.error;
  }
  return error instanceof Error ? error.message : "Đã xảy ra lỗi. Vui lòng thử lại.";
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Chưa có thời điểm cấp quyền"
    : new Intl.DateTimeFormat("vi-VN", { dateStyle: "medium" }).format(date);
}

export default function SchoolStaffManager({
  schoolId,
  canView,
  canManage,
  demoPreview = false,
}: SchoolStaffManagerProps) {
  const queryClient = useQueryClient();
  const staffQuery = useListSchoolStaff(schoolId, {
    query: {
      enabled: !demoPreview && canView && schoolId > 0,
      queryKey: getListSchoolStaffQueryKey(schoolId),
      retry: false,
      refetchOnWindowFocus: true,
    },
  });
  const addStaff = useAddSchoolStaff();
  const updateRole = useUpdateSchoolStaffRole();
  const revokeStaff = useRevokeSchoolStaff();
  const [demoMembers, setDemoMembers] = useState(DEMO_STAFF);
  const [email, setEmail] = useState("");
  const [newRole, setNewRole] = useState<SchoolStaffRole>("ADMISSION_OFFICER");
  const [roleDrafts, setRoleDrafts] = useState<Record<string, SchoolStaffRole | "">>({});
  const [actionError, setActionError] = useState("");
  const [actionStatus, setActionStatus] = useState("");

  const members = demoPreview ? demoMembers : staffQuery.data?.members ?? [];
  const memberCountLabel = !demoPreview && staffQuery.isLoading
    ? "Đang tải"
    : !demoPreview && staffQuery.isError
      ? "Không tải được"
      : `${members.length} nhân sự`;
  const adminCount = useMemo(
    () => members.filter(member => member.roles.includes("SCHOOL_ADMIN")).length,
    [members],
  );
  const busy = addStaff.isPending || updateRole.isPending || revokeStaff.isPending;

  const refreshMembers = async () => {
    await queryClient.invalidateQueries({ queryKey: getListSchoolStaffQueryKey(schoolId) });
  };

  const handleAdd = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setActionError("");
    setActionStatus("");
    const normalizedEmail = email.trim().toLocaleLowerCase("en-US");
    if (!normalizedEmail) return;

    if (demoPreview) {
      if (demoMembers.some(member => member.email?.toLocaleLowerCase("en-US") === normalizedEmail)) {
        setActionError("Email này đã có trong danh sách minh họa.");
        return;
      }
      const member: SchoolStaffMember = {
        userId: `demo-${normalizedEmail.replace(/[^a-z0-9]+/g, "-")}`,
        email: normalizedEmail,
        fullName: "Nhân sự minh họa",
        roles: [newRole],
        createdAt: new Date().toISOString(),
      };
      setDemoMembers(current => [...current, member]);
      setEmail("");
      setActionStatus("Đã cập nhật danh sách minh họa trong trang này; chưa lưu lên máy chủ.");
      return;
    }

    try {
      await addStaff.mutateAsync({ schoolId, data: { email: normalizedEmail, role: newRole } });
      await refreshMembers();
      setEmail("");
      setActionStatus("Đã cấp quyền và lưu vào danh sách nhân sự của trường.");
    } catch (error) {
      setActionError(errorMessage(error));
    }
  };

  const handleRoleChange = async (member: SchoolStaffMember) => {
    const role = roleDrafts[member.userId];
    if (!role) return;
    setActionError("");
    setActionStatus("");

    if (demoPreview) {
      setDemoMembers(current => current.map(item =>
        item.userId === member.userId ? { ...item, roles: [role] } : item,
      ));
      setRoleDrafts(current => ({ ...current, [member.userId]: "" }));
      setActionStatus("Đã cập nhật vai trò minh họa trong trang này; chưa lưu lên máy chủ.");
      return;
    }

    try {
      await updateRole.mutateAsync({ schoolId, userId: member.userId, data: { role } });
      await refreshMembers();
      setRoleDrafts(current => ({ ...current, [member.userId]: "" }));
      setActionStatus("Đã cập nhật vai trò nhân sự.");
    } catch (error) {
      setActionError(errorMessage(error));
    }
  };

  const handleRevoke = async (member: SchoolStaffMember) => {
    const displayName = member.fullName || member.email || "nhân sự này";
    if (!window.confirm(`Thu hồi toàn bộ quyền của ${displayName} tại trường?`)) return;
    setActionError("");
    setActionStatus("");

    if (demoPreview) {
      setDemoMembers(current => current.filter(item => item.userId !== member.userId));
      setActionStatus("Đã xóa nhân sự khỏi danh sách minh họa trong trang này; chưa lưu lên máy chủ.");
      return;
    }

    try {
      await revokeStaff.mutateAsync({ schoolId, userId: member.userId });
      await refreshMembers();
      setActionStatus("Đã thu hồi quyền truy cập của nhân sự.");
    } catch (error) {
      setActionError(errorMessage(error));
    }
  };

  return (
    <section
      className="mt-8 space-y-5"
      aria-labelledby="school-staff-title"
      data-testid="section-school-staff"
    >
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-[#dce7e5] pb-4">
        <div>
          <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-[#e3d9eb] bg-[#f4eff7] px-3 py-1 text-[10px] font-semibold uppercase tracking-[.12em] text-[#705a81]">
            <Shield className="h-3.5 w-3.5" aria-hidden="true" />
            Quyền theo membership của trường
          </div>
          <h2 id="school-staff-title" className="font-display text-xl font-bold text-[#203c45]">
            Nhân sự và phân quyền
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-[#72858a]">
            Vai trò được tải từ quyền đã lưu. Mọi thay đổi thật đều được API kiểm tra và ghi nhật ký.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dce5e1] bg-white px-3 py-1.5 text-xs font-semibold text-[#55716b]">
          <UsersRound className="h-3.5 w-3.5" aria-hidden="true" />
          {memberCountLabel}
        </span>
      </header>

      {demoPreview && (
        <div
          className="rounded-xl border border-[#ead9b1] bg-[#fffaf0] px-4 py-3 text-xs leading-5 text-[#735c2e]"
          role="note"
          data-testid="status-school-staff-demo"
        >
          <strong>Bản xem thử:</strong> danh sách bên dưới là dữ liệu minh họa. Thao tác chỉ đổi giao diện mẫu trong trang này, không tải hay sửa dữ liệu trường thật.
        </div>
      )}

      <div className="rounded-2xl border border-[#e0e9e7] bg-white p-5 md:p-6">
        <div className="mb-4 flex items-center gap-2">
          <div className="rounded-lg bg-[#eaf4f1] p-2 text-[#317d73]">
            <Shield className="h-4 w-4" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#203c45]">Vai trò và phạm vi quyền</h3>
            <p className="text-xs text-[#819198]">Quyền nền tảng không thể cấp hoặc thu hồi tại đây.</p>
          </div>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {ROLE_OPTIONS.map(role => (
            <div key={role.value} className="rounded-xl border border-[#edf1ef] bg-[#fbfdfc] p-3">
              <p className="text-xs font-semibold text-[#344b56]">{role.label}</p>
              <p className="mt-1 text-[11px] leading-5 text-[#788a8e]">{role.permissions}</p>
            </div>
          ))}
        </div>
      </div>

      {canManage && (
        <form
          onSubmit={handleAdd}
          className="grid gap-3 rounded-2xl border border-[#d6e5e1] bg-[#f4f8f6] p-4 md:grid-cols-[minmax(0,1fr)_220px_auto] md:items-end"
          data-testid="form-add-school-staff"
        >
          <div className="space-y-1.5">
            <label htmlFor="school-staff-email" className="text-xs font-semibold text-[#344b56]">
              Email tài khoản đã đăng ký
            </label>
            <Input
              id="school-staff-email"
              type="email"
              autoComplete="email"
              required
              maxLength={254}
              value={email}
              onChange={event => setEmail(event.target.value)}
              placeholder="ten@truong.edu.vn"
              className="h-10 rounded-xl border-[#dbe5e6] bg-white"
              data-testid="input-school-staff-email"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="school-staff-role" className="text-xs font-semibold text-[#344b56]">
              Vai trò cấp mới
            </label>
            <select
              id="school-staff-role"
              value={newRole}
              onChange={event => setNewRole(event.target.value as SchoolStaffRole)}
              className="h-10 w-full rounded-xl border border-[#dbe5e6] bg-white px-3 text-sm text-[#344b56] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#176f69]/30"
              data-testid="select-school-staff-role"
            >
              {ROLE_OPTIONS.map(role => <option key={role.value} value={role.value}>{role.label}</option>)}
            </select>
          </div>
          <Button
            type="submit"
            disabled={busy || !canManage}
            className="h-10 gap-2 rounded-xl bg-[#176f69] text-white hover:bg-[#125c57]"
            data-testid="button-add-school-staff"
          >
            {addStaff.isPending ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <UserPlus className="h-4 w-4" aria-hidden="true" />}
            Cấp quyền
          </Button>
          <p className="text-[11px] leading-5 text-[#748681] md:col-span-3">
            Email phải thuộc tài khoản Clerk đã đăng ký và xác minh. Chưa hỗ trợ gửi lời mời cho email chưa có tài khoản.
          </p>
        </form>
      )}

      {!canManage && !demoPreview && (
        <p className="rounded-xl border border-[#e8dfce] bg-[#faf5e9] px-4 py-3 text-xs leading-5 text-[#806b45]" role="note">
          Bạn có thể xem danh sách và phạm vi quyền; chỉ quản trị viên trường mới được thay đổi nhân sự.
        </p>
      )}

      {(actionError || staffQuery.isError) && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#ead2c8] bg-[#fff8f4] p-4 text-sm text-[#8f4734]" role="alert" data-testid="status-school-staff-error">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p>{actionError || errorMessage(staffQuery.error)}</p>
            {!demoPreview && staffQuery.isError && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => staffQuery.refetch()}
                className="mt-2 border-[#dfc3b6] bg-white text-[#754b3e]"
                data-testid="button-retry-school-staff"
              >
                Thử tải lại
              </Button>
            )}
          </div>
        </div>
      )}

      {actionStatus && (
        <p className="flex items-start gap-2 rounded-xl border border-[#dce9e5] bg-[#f4f8f6] px-4 py-3 text-xs leading-5 text-[#52706c]" role="status" data-testid="status-school-staff-success">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          {actionStatus}
        </p>
      )}

      {!demoPreview && staffQuery.isLoading && (
        <div className="space-y-2" aria-label="Đang tải nhân sự" data-testid="status-school-staff-loading">
          {[1, 2].map(item => <div key={item} className="h-20 animate-pulse rounded-xl bg-[#e6efed]" />)}
        </div>
      )}

      {!demoPreview && !staffQuery.isLoading && !staffQuery.isError && members.length === 0 && (
        <div className="rounded-2xl border border-dashed border-[#cbdad6] bg-white px-5 py-8 text-center" data-testid="status-school-staff-empty">
          <UsersRound className="mx-auto h-7 w-7 text-[#78928b]" aria-hidden="true" />
          <h3 className="mt-2 text-sm font-semibold text-[#344b56]">Chưa có nhân sự được cấp quyền</h3>
          <p className="mt-1 text-xs text-[#819198]">Cấp vai trò cho tài khoản đã đăng ký để bắt đầu phân quyền.</p>
        </div>
      )}

      {(demoPreview || (!staffQuery.isLoading && !staffQuery.isError)) && members.length > 0 && (
        <div className="overflow-hidden rounded-2xl border border-[#e0e9e7] bg-white" data-testid="list-school-staff">
          {members.map((member, index) => {
            const currentRole = member.roles.length === 1 ? member.roles[0] : "";
            const selectedRole = roleDrafts[member.userId] ?? currentRole;
            const lastAdmin = member.roles.includes("SCHOOL_ADMIN") && adminCount <= 1;
            const changed = Boolean(selectedRole) && (member.roles.length !== 1 || selectedRole !== member.roles[0]);
            return (
              <article
                key={member.userId}
                className={`grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_minmax(220px,auto)] sm:items-center sm:p-5 ${
                  index > 0 ? "border-t border-[#edf1ef]" : ""
                }`}
                data-testid={`row-school-staff-${index + 1}`}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f0eaf5] text-sm font-semibold text-[#725783]">
                    {(member.fullName || member.email || "?").slice(0, 1).toLocaleUpperCase("vi-VN")}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-[#344b56]">
                      {member.fullName || "Tài khoản nhân sự"}
                    </p>
                    <p className="mt-0.5 break-all text-xs text-[#819198]">{member.email || "Email không còn khả dụng"}</p>
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {member.roles.map(role => (
                        <span key={role} className="rounded-full border border-[#e3d9eb] bg-[#f4eff7] px-2 py-0.5 text-[10px] font-semibold text-[#705a81]">
                          {ROLE_LABELS[role]}
                        </span>
                      ))}
                    </div>
                    <p className="mt-2 text-[10px] text-[#9aa5a4]">Được cấp quyền {formatDate(member.createdAt)}</p>
                  </div>
                </div>

                {canManage && (
                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <select
                      value={selectedRole}
                      onChange={event => setRoleDrafts(current => ({
                        ...current,
                        [member.userId]: event.target.value as SchoolStaffRole | "",
                      }))}
                      aria-label={`Chọn vai trò cho ${member.fullName || member.email || "nhân sự"}`}
                      className="h-9 min-w-[170px] rounded-lg border border-[#dbe5e6] bg-white px-2.5 text-xs text-[#344b56]"
                      data-testid={`select-school-staff-role-${index + 1}`}
                    >
                      {member.roles.length !== 1 && <option value="">Chọn vai trò mới</option>}
                      {ROLE_OPTIONS.map(role => <option key={role.value} value={role.value}>{role.label}</option>)}
                    </select>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      disabled={!changed || lastAdmin && selectedRole !== "SCHOOL_ADMIN" || busy}
                      onClick={() => void handleRoleChange(member)}
                      className="h-9 rounded-lg border-[#d9e2df] px-3 text-xs text-[#386b63]"
                      data-testid={`button-save-school-staff-role-${index + 1}`}
                    >
                      {updateRole.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : "Lưu vai trò"}
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      disabled={lastAdmin || busy}
                      onClick={() => void handleRevoke(member)}
                      className="h-9 rounded-lg px-2.5 text-xs text-[#9a5145] hover:bg-[#fff2ed]"
                      data-testid={`button-revoke-school-staff-${index + 1}`}
                    >
                      Thu hồi
                    </Button>
                    {lastAdmin && (
                      <span className="basis-full text-right text-[10px] text-[#9a5145]">
                        Trường cần giữ lại ít nhất một quản trị viên.
                      </span>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
