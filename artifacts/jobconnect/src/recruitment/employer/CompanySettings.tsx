import { useEffect, useState } from "react";
import { Link } from "wouter";
import { BadgeCheck, ExternalLink, Star, Users } from "lucide-react";
import EmployerAdminLayout from "@/components/layout/EmployerAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useCompanyProfile, useEmployerActions, useMeta, type CompanyProfile, type CompanyProfileInput } from "../api";
import { ErrorNote, Field, Logo, PageTitle, Spinner, formatDate, inputClass } from "../shared";
import { COMPANY_SIZES, canAdmin, useCompany } from "./company";

type Form = Record<keyof CompanyProfileInput, string>;
const toForm = (c: CompanyProfile): Form => ({
  name: c.name, industry: c.industry, subIndustry: c.subIndustry ?? "", province: c.province, address: c.address ?? "", website: c.website ?? "",
  logo: c.logo ?? "", coverImage: c.coverImage ?? "", description: c.description, size: c.size, establishedYear: c.establishedYear ?? "",
  contactName: c.contactName ?? "", contactPhone: c.contactPhone ?? "", contactEmail: c.contactEmail ?? "",
});

export default function EmployerCompanySettings() {
  return <EmployerAdminLayout><Content /></EmployerAdminLayout>;
}

function Content() {
  const company = useCompany();
  const profile = useCompanyProfile(company.companyId);
  const { data: meta } = useMeta();
  const actions = useEmployerActions(company.companyId);
  const { toast } = useToast();
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  useEffect(() => { if (profile.data && !form) setForm(toForm(profile.data)); }, [profile.data, form]);

  if (profile.isError) return <ErrorNote error={profile.error} onRetry={() => profile.refetch()} />;
  if (!form || !profile.data) return <Spinner />;
  const c = profile.data;
  const editable = canAdmin(company.role);
  const input = (key: keyof Form) => ({ value: form[key], disabled: !editable, onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [key]: e.target.value }) });
  const filled = (["logo", "website", "address", "establishedYear", "contactName", "contactPhone", "contactEmail"] as const).filter((k) => form[k].trim()).length + (form.description.trim().length >= 200 ? 1 : 0);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const f = form!;
    const problems: typeof errors = {};
    if (f.name.trim().length < 2) problems.name = "Nhập tên doanh nghiệp.";
    if (!f.industry) problems.industry = "Chọn ngành nghề.";
    if (!f.province) problems.province = "Chọn tỉnh thành.";
    if (!f.size) problems.size = "Chọn quy mô.";
    if (f.description.trim().length < 20) problems.description = "Giới thiệu tối thiểu 20 ký tự.";
    if (f.website && !/^https?:\/\/.+\..+/.test(f.website)) problems.website = "Website cần bắt đầu bằng http:// hoặc https://";
    for (const key of ["logo", "coverImage"] as const) if (f[key] && !/^https:\/\/.+\..+/.test(f[key]) && !(key === "logo" && /^\/logos\/[a-z0-9/-]+\.png$/.test(f[key]))) problems[key] = "Dán đường dẫn ảnh bắt đầu bằng https://";
    if (f.establishedYear && !/^(18|19|20)\d{2}$/.test(f.establishedYear)) problems.establishedYear = "Năm gồm 4 chữ số.";
    if (f.contactPhone && !/^[0-9+\s().-]{8,20}$/.test(f.contactPhone)) problems.contactPhone = "Số điện thoại không hợp lệ.";
    if (f.contactEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.contactEmail)) problems.contactEmail = "Email không hợp lệ.";
    setErrors(problems);
    if (Object.keys(problems).length) { toast({ title: "Vui lòng kiểm tra các trường được đánh dấu", variant: "destructive" }); return; }
    const orNull = (v: string) => v.trim() || null;
    actions.saveCompany.mutate({
      name: f.name.trim(), industry: f.industry, subIndustry: orNull(f.subIndustry), province: f.province, address: orNull(f.address), website: orNull(f.website),
      logo: orNull(f.logo), coverImage: orNull(f.coverImage), description: f.description.trim(), size: f.size, establishedYear: orNull(f.establishedYear),
      contactName: orNull(f.contactName), contactPhone: orNull(f.contactPhone), contactEmail: orNull(f.contactEmail),
    }, {
      onSuccess: (saved) => toast({ title: saved.resubmitted ? "Đã lưu và gửi xét duyệt lại" : "Đã lưu hồ sơ doanh nghiệp" }),
      onError: (err) => toast({ title: "Không lưu được hồ sơ", description: err.message, variant: "destructive" }),
    });
  }

  const statusText = c.status === "active" ? "Đã xác minh" : c.status === "inactive" ? "Chưa được chấp nhận" : c.reviewDecision && c.reviewDecision !== "approved" ? "Cần bổ sung thông tin" : "Đang chờ xác minh";
  return (
    <form onSubmit={submit} className="mx-auto max-w-4xl space-y-5" noValidate>
      <PageTitle title="Hồ sơ doanh nghiệp" subtitle="Thông tin này hiển thị trên trang công ty và trong mọi tin tuyển dụng của bạn."
        actions={<Button asChild variant="outline" size="sm"><Link href={`/doanh-nghiep/${c.id}`}><ExternalLink className="mr-1 h-4 w-4" />Xem trang công khai</Link></Button>} />

      <section className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
        <Logo src={form.logo || null} name={form.name} />
        <div className="min-w-0 flex-1">
          <p className="font-bold text-slate-900">{c.name}</p>
          <p className="text-sm text-slate-500">Mã số thuế {c.taxCode ?? "chưa có"} · <span className={c.status === "active" ? "inline-flex items-center gap-1 font-medium text-emerald-700" : "font-medium text-amber-700"}>{c.status === "active" && <BadgeCheck className="h-4 w-4" />}{statusText}</span>{c.reviewedAt ? ` · ${formatDate(c.reviewedAt)}` : ""}</p>
          <p className="mt-1 flex flex-wrap gap-4 text-sm text-slate-600"><span className="inline-flex items-center gap-1"><Users className="h-4 w-4" />{c.followers} người theo dõi</span><span className="inline-flex items-center gap-1"><Star className="h-4 w-4" />{c.reviews} đánh giá đã duyệt</span></p>
        </div>
        <p className="text-sm text-slate-500">Thông tin bổ sung: {filled}/8 mục</p>
      </section>
      {!editable && <p className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-600">Chỉ Chủ sở hữu và Quản trị viên sửa được hồ sơ doanh nghiệp.</p>}

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-bold text-slate-900">Thông tin chung</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Tên doanh nghiệp" required error={errors.name}><input className={inputClass} maxLength={200} {...input("name")} /></Field>
          <Field label="Mã số thuế" hint="Muốn đổi mã số thuế, hãy liên hệ CareerConnect."><input className={inputClass} value={c.taxCode ?? ""} disabled readOnly /></Field>
          <Field label="Ngành nghề" required error={errors.industry}><select className={inputClass} {...input("industry")}><option value="">Chọn ngành</option>{[...new Set([form.industry, ...(meta?.industries.map((i) => i.label) ?? [])])].filter(Boolean).map((i) => <option key={i} value={i}>{i}</option>)}</select></Field>
          <Field label="Lĩnh vực chi tiết"><input className={inputClass} maxLength={120} {...input("subIndustry")} placeholder="VD: Phần mềm kế toán" /></Field>
          <Field label="Tỉnh / thành phố" required error={errors.province}><select className={inputClass} {...input("province")}><option value="">Chọn tỉnh thành</option>{[...new Set([form.province, ...(meta?.provinces.map((p) => p.name) ?? [])])].filter(Boolean).map((p) => <option key={p} value={p}>{p}</option>)}</select></Field>
          <Field label="Quy mô nhân sự" required error={errors.size}><select className={inputClass} {...input("size")}><option value="">Chọn quy mô</option>{[...new Set([form.size, ...COMPANY_SIZES])].filter(Boolean).map((s) => <option key={s} value={s}>{s} người</option>)}</select></Field>
          <div className="sm:col-span-2"><Field label="Địa chỉ trụ sở"><input className={inputClass} maxLength={300} {...input("address")} /></Field></div>
          <Field label="Năm thành lập" error={errors.establishedYear}><input className={inputClass} inputMode="numeric" maxLength={4} {...input("establishedYear")} /></Field>
          <Field label="Website" error={errors.website}><input className={inputClass} inputMode="url" placeholder="https://" {...input("website")} /></Field>
        </div>
        <div className="mt-3"><Field label="Giới thiệu doanh nghiệp" required error={errors.description} hint={`${form.description.length}/5000 · Nên viết từ 200 ký tự: sản phẩm, văn hóa, lý do nên gia nhập.`}><textarea rows={7} maxLength={5000} className={inputClass} {...input("description")} /></Field></div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-bold text-slate-900">Hình ảnh</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Đường dẫn logo" error={errors.logo} hint="Ảnh vuông, nền sáng, tối thiểu 200×200."><input className={inputClass} inputMode="url" placeholder="https://" {...input("logo")} /></Field>
          <Field label="Đường dẫn ảnh bìa" error={errors.coverImage} hint="Tỷ lệ ngang khoảng 4:1."><input className={inputClass} inputMode="url" placeholder="https://" {...input("coverImage")} /></Field>
        </div>
        {form.coverImage && /^https:\/\//.test(form.coverImage) && <img src={form.coverImage} alt="Ảnh bìa xem trước" className="mt-3 h-32 w-full rounded-xl object-cover" />}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-1 font-bold text-slate-900">Người liên hệ tuyển dụng</h2>
        <p className="mb-3 text-sm text-slate-500">Chỉ CareerConnect dùng để xác minh và hỗ trợ; không hiển thị công khai.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Họ tên"><input className={inputClass} maxLength={120} autoComplete="name" {...input("contactName")} /></Field>
          <Field label="Điện thoại" error={errors.contactPhone}><input className={inputClass} inputMode="tel" autoComplete="tel" {...input("contactPhone")} /></Field>
          <Field label="Email" error={errors.contactEmail}><input className={inputClass} inputMode="email" autoComplete="email" {...input("contactEmail")} /></Field>
        </div>
      </section>

      {editable && (
        <div className="sticky bottom-0 -mx-4 flex items-center justify-end gap-2 border-t border-slate-200 bg-white/95 px-4 py-3 backdrop-blur md:-mx-6 md:px-6">
          {c.status !== "active" && c.reviewDecision && c.reviewDecision !== "approved" && <span className="mr-auto text-xs text-amber-700">Lưu sẽ gửi hồ sơ xét duyệt lại.</span>}
          <Button type="button" variant="ghost" onClick={() => { setForm(toForm(c)); setErrors({}); }}>Hoàn tác</Button>
          <Button type="submit" disabled={actions.saveCompany.isPending}>{actions.saveCompany.isPending ? "Đang lưu…" : "Lưu hồ sơ"}</Button>
        </div>
      )}
    </form>
  );
}
