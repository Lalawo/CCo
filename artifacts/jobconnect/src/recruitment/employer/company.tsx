import { createContext, useContext, useState } from "react";
import { AlertTriangle, Building2, Clock } from "lucide-react";
import { Link } from "wouter";
import ImageInput, { isImageAddress } from "@/components/ImageInput";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useCompanyProfile, useEmployerActions, useMeta, type Me, type OwnerRef } from "../api";
import { Field, inputClass } from "../shared";

export type CurrentCompany = Me["companies"][number];
const CompanyContext = createContext<CurrentCompany | null>(null);
export const CompanyProvider = CompanyContext.Provider;

/** The company the signed-in user is acting for. Membership is re-checked by the API on every call. */
export function useCompany(): CurrentCompany {
  const company = useContext(CompanyContext);
  if (!company) throw new Error("useCompany must be used inside EmployerAdminLayout");
  return company;
}
export const canRecruit = (role: string) => ["OWNER", "ADMIN", "RECRUITER"].includes(role);
export const canReview = (role: string) => role !== "VIEWER";
export const canAdmin = (role: string) => ["OWNER", "ADMIN"].includes(role);
export const ROLE_LABEL: Record<string, string> = { OWNER: "Chủ sở hữu", ADMIN: "Quản trị viên", RECRUITER: "Chuyên viên tuyển dụng", HIRING_MANAGER: "Quản lý tuyển dụng", VIEWER: "Chỉ xem" };

/**
 * The company or school whose postings a screen manages. The employer portal derives it from the
 * current company; the school portal provides it explicitly through OwnerProvider.
 */
export type PostingOwner = OwnerRef & { name: string; verified: boolean; blocked: boolean; canRecruit: boolean; canReview: boolean; base: string; Layout: React.ComponentType<{ children: React.ReactNode }> | null };
const OwnerContext = createContext<PostingOwner | null>(null);
export const OwnerProvider = OwnerContext.Provider;
export function usePostingOwner(): PostingOwner {
  const explicit = useContext(OwnerContext);
  const company = useContext(CompanyContext);
  if (explicit) return explicit;
  if (!company) throw new Error("usePostingOwner needs a company or an OwnerProvider");
  return {
    type: "company", id: company.companyId, name: company.name, verified: company.status === "active", blocked: company.status === "inactive",
    canRecruit: canRecruit(company.role), canReview: canReview(company.role), base: "/employer", Layout: null,
  };
}

export const COMPANY_SIZES = ["1-9", "10-49", "50-199", "200-499", "500-999", "1000-4999", "5000+"];
const SIZES = ["1-9", "10-49", "50-199", "200-499", "500-999", "1000-4999", "5000+"];

/** Verification state of the current company, with the reviewer's note when something has to be fixed. */
export function PendingBanner() {
  const company = useCompany();
  const profile = useCompanyProfile(company.companyId);
  const note = profile.data?.reviewNote;
  const rejected = company.status === "inactive";
  const needsInfo = !rejected && !!profile.data?.reviewDecision && profile.data.reviewDecision !== "approved";
  if (rejected || needsInfo) {
    return (
      <div className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-800">
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <div>
          <p className="font-semibold">{rejected ? "Hồ sơ doanh nghiệp chưa được chấp nhận" : "CareerConnect cần bạn bổ sung thông tin doanh nghiệp"}</p>
          {note && <p className="mt-0.5">Ghi chú: {note}</p>}
          <p className="mt-1">{rejected ? "Bạn chưa đăng được tin. " : ""}Cập nhật thông tin rồi lưu lại để gửi xét duyệt lần nữa. <Link href="/employer/settings" className="font-semibold underline">Mở hồ sơ doanh nghiệp</Link></p>
        </div>
      </div>
    );
  }
  return (
    <div className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
      <Clock className="mt-0.5 h-4 w-4 shrink-0" />
      <p>Doanh nghiệp đang chờ CareerConnect xác minh mã số thuế. Bạn vẫn soạn được tin tuyển dụng; tin sẽ hiển thị công khai sau khi được duyệt. <Link href="/employer/settings" className="font-semibold underline">Hoàn thiện hồ sơ doanh nghiệp</Link> giúp việc xác minh nhanh hơn.</p>
    </div>
  );
}

export function CompanyOnboarding() {
  const { data: meta } = useMeta();
  const actions = useEmployerActions(0);
  const { toast } = useToast();
  const [form, setForm] = useState({ name: "", taxCode: "", industry: "", province: "", size: "", website: "", address: "", contactPhone: "", description: "", logo: "", coverImage: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const problems: Record<string, string> = {};
    if (form.name.trim().length < 2) problems.name = "Nhập tên doanh nghiệp.";
    if (!/^\d{10}(-\d{3})?$/.test(form.taxCode.trim())) problems.taxCode = "Mã số thuế gồm 10 số, hoặc 10 số kèm -3 số chi nhánh.";
    if (!form.industry) problems.industry = "Chọn ngành nghề.";
    if (!form.province) problems.province = "Chọn tỉnh thành.";
    if (!form.size) problems.size = "Chọn quy mô.";
    if (form.description.trim().length < 20) problems.description = "Giới thiệu tối thiểu 20 ký tự.";
    if (form.website && !/^https?:\/\/.+\..+/.test(form.website)) problems.website = "Website cần bắt đầu bằng http:// hoặc https://";
    for (const key of ["logo", "coverImage"] as const) if (form[key] && !isImageAddress(form[key])) problems[key] = "Chọn ảnh từ máy hoặc dán đường dẫn bắt đầu bằng https://";
    setErrors(problems);
    if (Object.keys(problems).length) return;
    actions.registerCompany.mutate({ ...form, taxCode: form.taxCode.trim(), website: form.website || null, address: form.address || null, contactPhone: form.contactPhone || null, logo: form.logo || null, coverImage: form.coverImage || null }, {
      onSuccess: () => toast({ title: "Đã gửi hồ sơ doanh nghiệp", description: "Bạn có thể bắt đầu soạn tin tuyển dụng ngay." }),
      onError: (err) => toast({ title: "Chưa đăng ký được doanh nghiệp", description: err.message, variant: "destructive" }),
    });
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-6" noValidate>
      <div className="mb-4 flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#fdf0f3] text-[#bd1e46]"><Building2 className="h-5 w-5" /></span>
        <div><h1 className="text-lg font-extrabold text-slate-900">Đăng ký doanh nghiệp</h1><p className="text-sm text-slate-500">Tài khoản của bạn chưa thuộc doanh nghiệp nào. Nếu công ty đã có trên CareerConnect, hãy nhờ quản trị viên mời bạn bằng email đăng nhập.</p></div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Tên doanh nghiệp" required error={errors.name}><input className={inputClass} value={form.name} onChange={set("name")} maxLength={200} autoComplete="organization" /></Field>
        <Field label="Mã số thuế" required error={errors.taxCode} hint="Dùng để xác minh doanh nghiệp."><input className={inputClass} value={form.taxCode} onChange={set("taxCode")} inputMode="numeric" /></Field>
        <Field label="Ngành nghề" required error={errors.industry}><select className={inputClass} value={form.industry} onChange={set("industry")}><option value="">Chọn ngành</option>{meta?.industries.map((i) => <option key={i.id} value={i.label}>{i.label}</option>)}</select></Field>
        <Field label="Tỉnh / thành phố" required error={errors.province}><select className={inputClass} value={form.province} onChange={set("province")}><option value="">Chọn tỉnh thành</option>{meta?.provinces.map((p) => <option key={p.id} value={p.name}>{p.name}</option>)}</select></Field>
        <Field label="Quy mô nhân sự" required error={errors.size}><select className={inputClass} value={form.size} onChange={set("size")}><option value="">Chọn quy mô</option>{SIZES.map((s) => <option key={s} value={s}>{s} người</option>)}</select></Field>
        <Field label="Website" error={errors.website}><input className={inputClass} value={form.website} onChange={set("website")} placeholder="https://" inputMode="url" /></Field>
        <Field label="Địa chỉ"><input className={inputClass} value={form.address} onChange={set("address")} maxLength={300} /></Field>
        <Field label="Điện thoại liên hệ"><input className={inputClass} value={form.contactPhone} onChange={set("contactPhone")} inputMode="tel" /></Field>
      </div>
      <div className="mt-3"><Field label="Giới thiệu doanh nghiệp" required error={errors.description}><textarea rows={4} className={inputClass} value={form.description} onChange={set("description")} maxLength={5000} /></Field></div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <ImageInput kind="logo" label="Logo doanh nghiệp" value={form.logo} onChange={(logo) => setForm((f) => ({ ...f, logo }))} error={errors.logo} />
        <ImageInput kind="cover" label="Ảnh bìa" value={form.coverImage} onChange={(coverImage) => setForm((f) => ({ ...f, coverImage }))} error={errors.coverImage} />
      </div>
      <p className="mt-2 text-xs text-slate-500">Logo và ảnh bìa hiện trên trang công ty, danh sách doanh nghiệp và mọi tin tuyển dụng của bạn.</p>
      <Button type="submit" className="mt-4 w-full" disabled={actions.registerCompany.isPending}>{actions.registerCompany.isPending ? "Đang gửi…" : "Đăng ký doanh nghiệp"}</Button>
    </form>
  );
}
