import { useEffect, useMemo, useRef, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AlertCircle, ArrowUpRight, Building2, Check, CheckCircle2, Globe2,
  Landmark, Loader2, MapPin, Phone, RotateCcw, Save, ShieldCheck,
  UsersRound,
} from "lucide-react";
import { useForm } from "react-hook-form";
import {
  getGetSchoolProfileQueryKey,
  useGetSchoolProfile,
  useUpdateSchoolProfile,
  type SchoolProfile,
  type SchoolProfileInput,
} from "@workspace/api-client-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import SchoolAccessGate from "@/components/school-admin/SchoolAccessGate";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ImageInput, { isImageAddress } from "@/components/ImageInput";
import { Form } from "@/components/ui/form";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import SchoolOrganizationRecords from "@/pages/school-admin/SchoolOrganizationRecords";
import SchoolEvidenceAttachments from "@/components/school-admin/SchoolEvidenceAttachments";
import SchoolStaffManager from "@/components/school-admin/SchoolStaffManager";
import { Link } from "wouter";

type ProfileFormValues = {
  name: string;
  code: string;
  region: string;
  taxCode: string;
  province: string;
  address: string;
  website: string;
  logo: string;
  coverImage: string;
  description: string;
  type: string;
  ownership: string;
  establishedYear: string;
  studentCount: string;
  studentCountNote: string;
  contactName: string;
  contactPhone: string;
  faculties: string;
  businessPartnerships: string;
  verificationSource: string;
  verificationDate: string;
  verificationLevel: string;
  profileVerificationStatus: "unverified" | "verified" | "needs_review";
};

const toFormValues = (profile: SchoolProfile): ProfileFormValues => ({
  name: profile.name ?? "",
  code: profile.code ?? "",
  region: profile.region ?? "",
  taxCode: profile.taxCode ?? "",
  province: profile.province ?? "",
  address: profile.address ?? "",
  website: profile.website ?? "",
  logo: profile.logo ?? "",
  coverImage: profile.coverImage ?? "",
  description: profile.description ?? "",
  type: profile.type ?? "",
  ownership: profile.ownership ?? "",
  establishedYear: profile.establishedYear ?? "",
  studentCount: profile.studentCount == null ? "" : String(profile.studentCount),
  studentCountNote: profile.studentCountNote ?? "",
  contactName: profile.contactName ?? "",
  contactPhone: profile.contactPhone ?? "",
  faculties: profile.faculties ?? "",
  businessPartnerships: profile.businessPartnerships ?? "",
  verificationSource: profile.verificationSource ?? "",
  verificationDate: profile.verificationDate ?? "",
  verificationLevel: profile.verificationLevel ?? "",
  profileVerificationStatus: profile.profileVerificationStatus ?? "unverified",
});

const nullable = (value: string) => value.trim() || null;

const DEMO_SCHOOL_PROFILE: SchoolProfile = {
  id: 0,
  name: "Trường Đại học Minh Họa",
  code: "DEMO",
  region: "Miền Bắc",
  taxCode: null,
  province: "Hà Nội",
  address: "12 đường Minh Họa, quận Cầu Giấy",
  website: null,
  logo: null,
  coverImage: null,
  description: "Hồ sơ minh họa để xem giao diện quản lý. Đây không phải thông tin của một trường có thật.",
  type: "Đại học",
  ownership: "Công lập",
  establishedYear: "2000",
  studentCount: 18000,
  studentCountNote: "Số liệu ví dụ",
  contactName: "Đầu mối minh họa",
  contactPhone: "0000000000",
  faculties: "Khoa Công nghệ thông tin\nKhoa Kinh tế\nKhoa Ngôn ngữ",
  businessPartnerships: "Ví dụ minh họa về hợp tác thực tập và tuyển dụng.",
  verificationSource: null,
  verificationDate: null,
  verificationLevel: null,
  profileVerificationStatus: "unverified",
  updatedAt: "2026-10-24T00:00:00.000Z",
};

const toPayload = (values: ProfileFormValues): SchoolProfileInput => ({
  name: values.name.trim(),
  code: nullable(values.code),
  region: nullable(values.region),
  taxCode: nullable(values.taxCode),
  province: values.province.trim(),
  address: nullable(values.address),
  website: nullable(values.website),
  logo: nullable(values.logo),
  coverImage: nullable(values.coverImage),
  description: values.description.trim(),
  type: values.type.trim(),
  ownership: nullable(values.ownership),
  establishedYear: nullable(values.establishedYear),
  studentCount: values.studentCount.trim() === "" ? null : Number(values.studentCount),
  studentCountNote: nullable(values.studentCountNote),
  contactName: nullable(values.contactName),
  contactPhone: nullable(values.contactPhone),
  faculties: nullable(values.faculties),
  businessPartnerships: nullable(values.businessPartnerships),
  verificationSource: nullable(values.verificationSource),
  verificationDate: nullable(values.verificationDate),
  verificationLevel: nullable(values.verificationLevel),
  profileVerificationStatus: values.profileVerificationStatus,
});

function Field({
  label,
  name,
  register,
  error,
  hint,
  required,
  ...inputProps
}: {
  label: string;
  name: keyof ProfileFormValues;
  register: ReturnType<typeof useForm<ProfileFormValues>>["register"];
  error?: string;
  hint?: string;
  required?: boolean;
  type?: string;
  placeholder?: string;
  inputMode?: "text" | "numeric" | "tel" | "url";
  maxLength?: number;
}) {
  const id = `school-profile-${name}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-semibold text-[#344b56]">
        {label}{required && <span className="ml-1 text-[#b25137]" aria-hidden="true">*</span>}
      </label>
      <Input
        id={id}
        data-testid={`input-${name}`}
        aria-invalid={Boolean(error)}
        className="h-11 rounded-xl border-[#dbe5e6] bg-[#fbfdfc] px-3.5 text-sm shadow-none focus-visible:ring-[#167d78]/25"
        {...inputProps}
        {...register(name, {
          ...(required ? { required: `${label} là thông tin bắt buộc.` } : {}),
          ...(name === "studentCount" ? {
            validate: (value) => value.trim() === "" || (Number.isFinite(Number(value)) && Number(value) >= 0) || "Nhập số lượng hợp lệ, từ 0 trở lên.",
          } : {}),
        })}
      />
      {hint && !error && <p className="text-xs leading-5 text-[#819198]">{hint}</p>}
      {error && <p className="text-xs font-medium text-[#a94735]" role="alert" data-testid={`error-${name}`}>{error}</p>}
    </div>
  );
}

function TextAreaField({
  label,
  name,
  register,
  error,
  hint,
  rows = 4,
}: {
  label: string;
  name: keyof ProfileFormValues;
  register: ReturnType<typeof useForm<ProfileFormValues>>["register"];
  error?: string;
  hint?: string;
  rows?: number;
}) {
  const id = `school-profile-${name}`;
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-[13px] font-semibold text-[#344b56]">{label}</label>
      <Textarea
        id={id}
        data-testid={`input-${name}`}
        rows={rows}
        aria-invalid={Boolean(error)}
        className="min-h-28 resize-y rounded-xl border-[#dbe5e6] bg-[#fbfdfc] px-3.5 py-3 text-sm leading-6 shadow-none focus-visible:ring-[#167d78]/25"
        {...register(name)}
      />
      {hint && !error && <p className="text-xs leading-5 text-[#819198]">{hint}</p>}
      {error && <p className="text-xs font-medium text-[#a94735]" role="alert" data-testid={`error-${name}`}>{error}</p>}
    </div>
  );
}

function ProfileSkeleton() {
  return (
    <div className="animate-pulse space-y-5" aria-label="Đang tải hồ sơ trường" data-testid="status-profile-loading">
      <div className="h-36 rounded-2xl bg-[#e6efed]" />
      <div className="h-72 rounded-2xl bg-white" />
      <div className="h-56 rounded-2xl bg-white" />
    </div>
  );
}

function formatUpdatedAt(value: string) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Chưa có thông tin thời điểm cập nhật";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

export default function SchoolAdminSettings() {
  const access = useSchoolAdminSchool();
  const schoolId = access.schoolId;
  const canEditProfile = access.roles.some(role => ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"].includes(role));
  const canManageStaff = canEditProfile;
  const profileQuery = useGetSchoolProfile(schoolId, {
    query: {
      enabled: schoolId > 0 && access.isSignedIn && !access.isError && canEditProfile,
      queryKey: getGetSchoolProfileQueryKey(schoolId),
    },
  });
  const updateProfile = useUpdateSchoolProfile();
  const queryClient = useQueryClient();
  const [saveSucceeded, setSaveSucceeded] = useState(false);
  const initializedForId = useRef<number | null>(null);
  const isDemoPreview = access.isAuthLoaded && !access.isSignedIn;
  const currentProfile = profileQuery.data ?? (isDemoPreview ? DEMO_SCHOOL_PROFILE : undefined);
  const form = useForm<ProfileFormValues>({
    defaultValues: {
      name: "", code: "", region: "", taxCode: "", province: "", address: "",
      website: "", logo: "", coverImage: "", description: "", type: "", ownership: "",
      establishedYear: "", studentCount: "", studentCountNote: "",
      contactName: "", contactPhone: "", faculties: "", businessPartnerships: "",
      verificationSource: "", verificationDate: "", verificationLevel: "", profileVerificationStatus: "unverified",
    },
    mode: "onBlur",
  });
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty },
  } = form;

  useEffect(() => {
    if (currentProfile && initializedForId.current !== schoolId) {
      initializedForId.current = schoolId;
      reset(toFormValues(currentProfile));
    }
  }, [currentProfile, reset, schoolId]);

  const schoolName = currentProfile?.name ?? access.school?.name ?? "Trường học";
  const monogram = useMemo(
    () => schoolName.split(/\s+/).filter(Boolean).slice(-2).map((part) => part[0]).join("").toLocaleUpperCase("vi-VN") || "TH",
    [schoolName],
  );
  const savedAt = !isDemoPreview && profileQuery.data?.updatedAt ? formatUpdatedAt(profileQuery.data.updatedAt) : null;

  const submit = async (values: ProfileFormValues) => {
    if (schoolId <= 0 || !access.isSignedIn || isDemoPreview || !canEditProfile) return;
    if (values.profileVerificationStatus === "verified" && !values.verificationSource.trim()) {
      form.setError("verificationSource", { message: "Cần ghi nguồn tham chiếu trước khi xác minh hồ sơ." });
      return;
    }
    // An address saved long ago may be in an older form; only a new one is checked.
    const wrong = (["logo", "coverImage"] as const).filter((key) => values[key] && values[key] !== (currentProfile?.[key] ?? "") && !isImageAddress(values[key]));
    for (const key of wrong) form.setError(key, { message: "Chọn ảnh từ máy hoặc dán đường dẫn bắt đầu bằng https://" });
    if (wrong.length) return;
    setSaveSucceeded(false);
    try {
      const updated = await updateProfile.mutateAsync({
        schoolId,
        data: toPayload(values),
      });
      reset(toFormValues(updated));
      queryClient.setQueryData(getGetSchoolProfileQueryKey(schoolId), updated);
      await queryClient.invalidateQueries({ queryKey: getGetSchoolProfileQueryKey(schoolId) });
      await queryClient.invalidateQueries({ queryKey: ["education", "me", "school"] }); // logo in the menu
      setSaveSucceeded(true);
    } catch {
      setSaveSucceeded(false);
    }
  };

  const resetChanges = () => {
    if (currentProfile) {
      reset(toFormValues(currentProfile));
      setSaveSucceeded(false);
    }
  };

  return (
    <SchoolAdminLayout>
      <div className="mx-auto max-w-6xl pb-12">
        {!isDemoPreview && <SchoolAccessGate access={access} />}
        {(isDemoPreview || (access.isAuthLoaded && access.isSignedIn && !access.isPending && access.school && !access.isError)) && (
          <section className="space-y-6" aria-labelledby="settings-title">
            <header className="flex flex-col gap-5 border-b border-[#dce7e5] pb-6 md:flex-row md:items-end md:justify-between">
              <div>
                <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-[#cfe3df] bg-[#edf6f3] px-3 py-1.5 text-xs font-semibold tracking-wide text-[#27746d]">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  HỒ SƠ DÙNG CHUNG
                </div>
                <h1 id="settings-title" className="font-display text-3xl font-bold tracking-tight text-[#183641] md:text-[2.2rem]">
                  Thông tin trường
                </h1>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#667a80]">
                  Cập nhật hồ sơ chính thức mà sinh viên và nhà tuyển dụng nhìn thấy trên CareerConnect.vn.
                </p>
              </div>
              <div className="flex items-center gap-2 text-xs text-[#72858b]" data-testid="status-profile-scope">
                <span className="h-2 w-2 rounded-full bg-[#278b72]" />
                {isDemoPreview ? "Bản xem thử, không có dữ liệu trường thật" : `Đang chỉnh sửa hồ sơ của ${access.school?.name ?? schoolName}`}
              </div>
            </header>

            {!isDemoPreview && access.roles.length > 0 && !canEditProfile && (
              <div className="rounded-xl border border-[#e8dfce] bg-[#faf5e9] px-4 py-3 text-sm leading-6 text-[#806b45]" role="note" data-testid="status-school-profile-read-only">
                Vai trò hiện tại không được chỉnh sửa hồ sơ tổ chức. Bạn vẫn có thể xem danh sách nhân sự và phạm vi quyền được cấp.
              </div>
            )}

            {isDemoPreview && (
              <div className="rounded-2xl border border-[#ead9b1] bg-[#fffaf0] px-5 py-4 text-sm leading-6 text-[#735c2e]" role="note" data-testid="status-demo-preview">
                <strong className="font-semibold">Bản xem thử:</strong> thông tin bên dưới chỉ là dữ liệu minh họa, không lấy từ hồ sơ trường thật và không thể lưu.{" "}
                <Link href="/sign-in" className="font-semibold underline underline-offset-2" data-testid="link-school-sign-in">
                  Đăng nhập bằng tài khoản trường
                </Link>{" "}
                để chỉnh sửa dữ liệu được cấp quyền.
              </div>
            )}

            {!isDemoPreview && profileQuery.isLoading && <ProfileSkeleton />}

            {!isDemoPreview && !profileQuery.isLoading && profileQuery.isError && (
              <div className="rounded-2xl border border-[#ead2c8] bg-[#fff8f4] p-6" role="alert" data-testid="status-profile-error">
                <div className="flex items-start gap-3">
                  <div className="rounded-xl bg-[#f7e7df] p-2 text-[#a9573d]"><AlertCircle className="h-5 w-5" /></div>
                  <div className="flex-1">
                    <h2 className="font-display text-lg font-bold text-[#56382e]">Không tải được hồ sơ trường</h2>
                    <p className="mt-1 text-sm leading-6 text-[#795f56]">
                      {profileQuery.error instanceof Error ? profileQuery.error.message : "Đã xảy ra lỗi khi kết nối. Thử tải lại hồ sơ."}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-4 rounded-xl border-[#dfc3b6] bg-white text-[#754b3e] hover:bg-[#fff1e9]"
                      data-testid="button-retry-profile"
                      onClick={() => profileQuery.refetch()}
                    >
                      Thử tải lại
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {!profileQuery.isLoading && !profileQuery.isError && currentProfile && (
              <Form {...form}>
                <form onSubmit={handleSubmit(submit)} className="space-y-6" noValidate>
                  <fieldset disabled={isDemoPreview || !canEditProfile} className="m-0 min-w-0 space-y-6 border-0 p-0">
                  <section className="relative overflow-hidden rounded-2xl border border-[#d6e5e1] bg-[#f0f7f4] p-5 md:p-7" data-testid="card-school-identity">
                    <div className="pointer-events-none absolute -right-10 -top-20 h-56 w-56 rounded-full border-[1px] border-[#d5e6e1]" />
                    <div className="pointer-events-none absolute -right-2 -top-12 h-40 w-40 rounded-full border-[1px] border-[#d5e6e1]" />
                    <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
                      <div className="flex h-[76px] w-[76px] shrink-0 items-center justify-center overflow-hidden rounded-[22px] border border-[#c7ddd6] bg-white text-xl font-bold tracking-wide text-[#24736b] shadow-sm">
                        {form.watch("logo") ? (
                          <img src={form.watch("logo")} alt={`Logo ${schoolName}`} className="h-full w-full object-contain" data-testid="img-school-logo" />
                        ) : monogram}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-display text-xl font-bold text-[#183641]" data-testid="text-school-name">{schoolName}</h2>
                          {currentProfile.code && (
                            <span className="rounded-md border border-[#d5e3df] bg-white/80 px-2 py-1 font-mono text-[11px] font-medium text-[#617a78]" data-testid="text-school-code">
                              {currentProfile.code}
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-sm text-[#61777d]" data-testid="text-school-location">
                          {[currentProfile.province, currentProfile.region].filter(Boolean).join(" · ") || "Chưa bổ sung địa điểm"}
                        </p>
                        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-[#71858a]">
                          <span className="inline-flex items-center gap-1.5"><Building2 className="h-3.5 w-3.5" />Hồ sơ tổ chức</span>
                          {savedAt && <span data-testid="text-profile-updated">Cập nhật lần cuối {savedAt}</span>}
                        </div>
                      </div>
                      <div className="hidden items-center gap-2 rounded-xl border border-[#d2e2dd] bg-white/70 px-3 py-2 text-xs font-medium text-[#54736f] sm:flex">
                        {isDemoPreview ? (
                          <>
                            <ShieldCheck className="h-4 w-4 text-[#a4733d]" />
                            Đăng nhập để chỉnh sửa
                          </>
                        ) : (
                          <>
                            <CheckCircle2 className="h-4 w-4 text-[#328676]" />
                            Lưu thay đổi để cập nhật
                          </>
                        )}
                      </div>
                    </div>
                  </section>

                  <section className="rounded-2xl border border-[#e0e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(28,65,67,0.035)] md:p-7">
                    <div className="mb-6 flex items-start gap-3 border-b border-[#edf1ef] pb-5">
                      <div className="rounded-xl bg-[#edf3f7] p-2.5 text-[#50758a]"><ShieldCheck className="h-5 w-5" /></div>
                      <div>
                        <h2 className="font-display text-lg font-bold text-[#203c45]">Nguồn và xác minh hồ sơ</h2>
                        <p className="mt-1 text-sm text-[#788a8e]">Ghi rõ nguồn tham chiếu; trạng thái xác minh không tự động công bố thông tin.</p>
                      </div>
                    </div>
                    <div className="grid gap-5 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <label htmlFor="school-profile-profileVerificationStatus" className="block text-[13px] font-semibold text-[#344b56]">Trạng thái xác minh</label>
                        <select id="school-profile-profileVerificationStatus" className="h-11 w-full rounded-xl border border-[#dbe5e6] bg-[#fbfdfc] px-3.5 text-sm" {...register("profileVerificationStatus")}>
                          <option value="unverified">Chưa xác minh</option>
                          <option value="needs_review">Cần rà soát</option>
                          <option value="verified">Đã xác minh</option>
                        </select>
                      </div>
                      <Field label="Ngày đối chiếu" name="verificationDate" register={register} type="date" />
                      <Field label="Mức / loại kiểm chứng" name="verificationLevel" register={register} placeholder="Ví dụ: nguồn chính thức" maxLength={100} />
                      <div className="sm:col-span-2">
                        <Field label="Nguồn tham chiếu (URL hoặc tên văn bản)" name="verificationSource" register={register} placeholder="Đường dẫn website chính thức hoặc số hiệu văn bản" maxLength={1000} />
                      </div>
                    </div>
                  </section>

                  <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
                    <div className="min-w-0 space-y-6">
                      <section className="rounded-2xl border border-[#e0e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(28,65,67,0.035)] md:p-7">
                        <div className="mb-6 flex items-start gap-3 border-b border-[#edf1ef] pb-5">
                          <div className="rounded-xl bg-[#eaf4f1] p-2.5 text-[#317d73]"><Landmark className="h-5 w-5" /></div>
                          <div>
                            <h2 className="font-display text-lg font-bold text-[#203c45]">Nhận diện và pháp lý</h2>
                            <p className="mt-1 text-sm text-[#788a8e]">Tên gọi và thông tin nền tảng của cơ sở đào tạo.</p>
                          </div>
                        </div>
                        <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
                          <Field label="Tên trường" name="name" required register={register} error={errors.name?.message} placeholder="Tên chính thức của trường" maxLength={200} />
                          <Field label="Mã trường" name="code" register={register} error={errors.code?.message} placeholder="Ví dụ: BKA" maxLength={32} />
                          <Field label="Loại hình trường" name="type" required register={register} error={errors.type?.message} placeholder="Đại học, cao đẳng..." maxLength={100} />
                          <Field label="Hình thức sở hữu" name="ownership" register={register} error={errors.ownership?.message} placeholder="Công lập, tư thục..." maxLength={100} />
                          <Field label="Mã số thuế" name="taxCode" register={register} error={errors.taxCode?.message} placeholder="Mã số thuế của trường" maxLength={32} />
                          <Field label="Năm thành lập" name="establishedYear" register={register} error={errors.establishedYear?.message} placeholder="Ví dụ: 1956" maxLength={20} />
                          <Field label="Khu vực" name="region" register={register} error={errors.region?.message} placeholder="Miền Bắc, miền Trung..." maxLength={100} />
                          <Field label="Tỉnh / thành phố" name="province" required register={register} error={errors.province?.message} placeholder="Tỉnh hoặc thành phố" maxLength={160} />
                          <div className="sm:col-span-2">
                            <Field label="Địa chỉ" name="address" register={register} error={errors.address?.message} placeholder="Số nhà, đường, quận/huyện" maxLength={500} />
                          </div>
                          <Field label="Website chính thức" name="website" register={register} error={errors.website?.message} placeholder="https://..." inputMode="url" maxLength={300} />
                          <ImageInput kind="logo" label="Logo trường" value={form.watch("logo")} disabled={isDemoPreview || !canEditProfile} error={errors.logo?.message}
                            onChange={(value) => form.setValue("logo", value, { shouldDirty: true })} />
                          <div>
                            <ImageInput kind="cover" label="Ảnh trường (khuôn viên, cổng trường)" value={form.watch("coverImage")} disabled={isDemoPreview || !canEditProfile} error={errors.coverImage?.message}
                              onChange={(value) => form.setValue("coverImage", value, { shouldDirty: true })} />
                            <p className="mt-1.5 text-xs text-[#788a8e]">Ảnh hiện dưới logo trên thẻ trường ở trang Trường học. Chưa có ảnh thì hệ thống vẽ hình minh họa theo tên trường.</p>
                          </div>
                        </div>
                      </section>

                      <section className="rounded-2xl border border-[#e0e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(28,65,67,0.035)] md:p-7">
                        <div className="mb-6 flex items-start gap-3 border-b border-[#edf1ef] pb-5">
                          <div className="rounded-xl bg-[#edf3f7] p-2.5 text-[#50758a]"><UsersRound className="h-5 w-5" /></div>
                          <div>
                            <h2 className="font-display text-lg font-bold text-[#203c45]">Giới thiệu và đào tạo</h2>
                            <p className="mt-1 text-sm text-[#788a8e]">Bối cảnh đào tạo giúp người học và doanh nghiệp hiểu rõ hơn về trường.</p>
                          </div>
                        </div>
                        <div className="space-y-5">
                          <TextAreaField label="Giới thiệu trường" name="description" register={register} error={errors.description?.message} hint="Tối đa 4.000 ký tự." rows={5} />
                          <div className="grid gap-5 sm:grid-cols-2">
                            <Field label="Quy mô sinh viên" name="studentCount" register={register} error={errors.studentCount?.message} placeholder="Nhập số lượng" inputMode="numeric" />
                            <Field label="Ghi chú quy mô" name="studentCountNote" register={register} error={errors.studentCountNote?.message} placeholder="Ví dụ: số liệu năm học 2024–2025" maxLength={500} />
                          </div>
                          <p className="rounded-xl border border-[#dce9e5] bg-[#f7faf9] px-4 py-3 text-sm leading-6 text-[#61777d]">
                            Khoa, viện và đơn vị được quản lý thành từng hồ sơ riêng ở phần bên dưới để lưu mã, trạng thái, nguồn tham chiếu và lịch sử cập nhật.
                          </p>
                          <TextAreaField label="Hợp tác doanh nghiệp" name="businessPartnerships" register={register} error={errors.businessPartnerships?.message} hint="Mô tả ngắn gọn các lĩnh vực hoặc hình thức hợp tác." rows={4} />
                        </div>
                      </section>

                      <section className="rounded-2xl border border-[#e0e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(28,65,67,0.035)] md:p-7">
                        <div className="mb-6 flex items-start gap-3 border-b border-[#edf1ef] pb-5">
                          <div className="rounded-xl bg-[#f8f1e9] p-2.5 text-[#a4733d]"><Phone className="h-5 w-5" /></div>
                          <div>
                            <h2 className="font-display text-lg font-bold text-[#203c45]">Thông tin liên hệ chính</h2>
                            <p className="mt-1 text-sm text-[#788a8e]">Thông tin chung trên hồ sơ trường; thêm các đầu mối theo từng vai trò ở phần bên dưới.</p>
                          </div>
                        </div>
                        <div className="grid gap-5 sm:grid-cols-2">
                          <Field label="Người phụ trách" name="contactName" register={register} error={errors.contactName?.message} placeholder="Họ và tên" maxLength={160} />
                          <Field label="Số điện thoại liên hệ" name="contactPhone" register={register} error={errors.contactPhone?.message} placeholder="Số điện thoại" inputMode="tel" maxLength={32} />
                        </div>
                      </section>
                    </div>

                    <aside className="space-y-4">
                      <div className="rounded-2xl border border-[#d8e6e2] bg-[#f4f8f6] p-5">
                        <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#67817d]">Trạng thái biểu mẫu</p>
                        {isDemoPreview ? (
                          <div className="mt-3 flex items-start gap-2.5" role="status" data-testid="status-demo-read-only">
                            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#a4733d]" />
                            <p className="text-sm font-medium leading-5 text-[#745127]">Chỉ xem được trong chế độ minh họa. Không có thay đổi nào được gửi lên máy chủ.</p>
                          </div>
                        ) : isDirty ? (
                          <div className="mt-3 flex items-start gap-2.5" role="status" data-testid="status-unsaved-edits">
                            <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#c7853d]" />
                            <div>
                              <p className="text-sm font-semibold text-[#745127]">Có thay đổi chưa lưu</p>
                              <p className="mt-1 text-xs leading-5 text-[#8a7455]">Thông tin chỉ được cập nhật sau khi bạn lưu.</p>
                            </div>
                          </div>
                        ) : saveSucceeded ? (
                          <div className="mt-3 flex items-start gap-2.5" role="status" data-testid="status-save-success">
                            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#328676]" />
                            <div>
                              <p className="text-sm font-semibold text-[#2b6f61]">Đã lưu hồ sơ</p>
                              <p className="mt-1 text-xs leading-5 text-[#66847e]">Thông tin trường đã được cập nhật.</p>
                            </div>
                          </div>
                        ) : (
                          <div className="mt-3 flex items-start gap-2.5" role="status" data-testid="status-profile-current">
                            <Check className="mt-0.5 h-4 w-4 shrink-0 text-[#328676]" />
                            <p className="text-sm font-medium text-[#52706c]">Mọi thay đổi đã được lưu.</p>
                          </div>
                        )}
                        {updateProfile.isError && (
                          <p className="mt-4 rounded-xl border border-[#ead2c8] bg-[#fff8f4] p-3 text-xs leading-5 text-[#8f4734]" role="alert" data-testid="status-save-error">
                            {updateProfile.error instanceof Error ? updateProfile.error.message : "Không thể lưu thay đổi. Vui lòng thử lại."}
                          </p>
                        )}
                        <div className="mt-5 space-y-2">
                          <Button
                            type="submit"
                            className="h-11 w-full gap-2 rounded-xl bg-[#176f69] font-semibold text-white hover:bg-[#125c57] disabled:cursor-not-allowed disabled:opacity-50"
                            disabled={isDemoPreview || !canEditProfile || !isDirty || updateProfile.isPending}
                            data-testid="button-save-profile"
                          >
                            {updateProfile.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                            {isDemoPreview ? "Đăng nhập để lưu" : !canEditProfile ? "Chỉ xem hồ sơ" : updateProfile.isPending ? "Đang lưu..." : "Lưu hồ sơ"}
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            onClick={resetChanges}
                            disabled={isDemoPreview || !canEditProfile || !isDirty || updateProfile.isPending}
                            className="h-10 w-full gap-2 rounded-xl text-[#647b7c] hover:bg-[#eaf1ef] hover:text-[#284d4b]"
                            data-testid="button-reset-profile"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />Hoàn tác thay đổi
                          </Button>
                        </div>
                      </div>
                      <div className="rounded-2xl border border-[#e5eae7] bg-white p-5">
                        <p className="text-sm font-semibold text-[#345059]">Thông tin được chia sẻ</p>
                        <p className="mt-2 text-xs leading-5 text-[#7a8a8d]">
                          Hồ sơ này đại diện cho trường trên nền tảng. Hãy kiểm tra kỹ tên, địa chỉ và đầu mối liên hệ trước khi lưu.
                        </p>
                        <div className="mt-4 space-y-3 border-t border-[#edf1ef] pt-4">
                          <div className="flex items-start gap-2.5 text-xs text-[#738589]">
                            <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#48877c]" />
                            <span data-testid="text-profile-province">{currentProfile.province || "Chưa có tỉnh / thành phố"}</span>
                          </div>
                          <div className="flex items-start gap-2.5 text-xs text-[#738589]">
                            <Globe2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#48877c]" />
                            <span className="break-all" data-testid="text-profile-website">{currentProfile.website || "Chưa có website"}</span>
                          </div>
                        </div>
                        {!isDemoPreview && currentProfile.website && (
                          <a
                            href={currentProfile.website.startsWith("http") ? currentProfile.website : `https://${currentProfile.website}`}
                            target="_blank"
                            rel="noreferrer"
                            className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-[#27746d] hover:text-[#155b55]"
                            data-testid="link-school-website"
                          >
                            Mở website trường <ArrowUpRight className="h-3.5 w-3.5" />
                          </a>
                        )}
                      </div>
                    </aside>
                  </div>
                  </fieldset>
                </form>
              </Form>
            )}
            {!isDemoPreview && access.isAuthLoaded && access.isSignedIn && !access.isPending && access.school && !access.isError && schoolId > 0 && (
              <>
                <SchoolEvidenceAttachments
                  schoolId={schoolId}
                  entityType="school_profile"
                  entityId={null}
                  canEdit={canEditProfile}
                />
                <SchoolOrganizationRecords schoolId={schoolId} canEdit={canEditProfile} />
              </>
            )}
            {isDemoPreview && (
              <SchoolStaffManager
                schoolId={0}
                canView
                canManage
                demoPreview
              />
            )}
            {!isDemoPreview && access.isAuthLoaded && access.isSignedIn && !access.isPending && access.school && !access.isError && access.roles.length > 0 && (
              <SchoolStaffManager
                schoolId={schoolId}
                canView
                canManage={canManageStaff}
              />
            )}
          </section>
        )}
      </div>
    </SchoolAdminLayout>
  );
}
