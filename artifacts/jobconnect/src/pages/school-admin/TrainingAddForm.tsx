import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Form } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import OfficialMajorPicker from "@/components/education/OfficialMajorPicker";
import type { SectionKey } from "./TrainingManagementView";

export type TrainingFormValues = {
  unitCode: string;
  unitName: string;
  unitType: string;
  programCode: string;
  programName: string;
  degreeLevel: string;
  fieldCode: string;
  fieldName: string;
  unitId: string;
  cohortCode: string;
  cohortName: string;
  admissionYear: string;
  programId: string;
  classCode: string;
  className: string;
  cohortId: string;
  enrollmentId: string;
  studentCode: string;
  email: string;
  major: string;
};

export type TrainingOption = { value: string; label: string };

type Props = {
  section: SectionKey;
  draftMode: boolean;
  units: TrainingOption[];
  programs: TrainingOption[];
  cohorts: TrainingOption[];
  enrollments: TrainingOption[];
  pending: boolean;
  error: string;
  onSave: (values: TrainingFormValues) => Promise<void>;
  onCancel: () => void;
};

const titles: Record<SectionKey, string> = {
  units: "Thêm Khoa / Viện",
  programs: "Thêm Ngành / Chương trình",
  cohorts: "Thêm Khóa tuyển sinh",
  classes: "Thêm Lớp",
  students: "Thêm Sinh viên",
};

function Field({ label, name, register, required = true, type = "text", hint }: {
  label: string;
  name: keyof TrainingFormValues;
  register: ReturnType<typeof useForm<TrainingFormValues>>["register"];
  required?: boolean;
  type?: string;
  hint?: string;
}) {
  return <label className="block space-y-1.5 text-sm font-medium text-slate-700">
    <span>{label}</span>
    <Input type={type} {...register(name, { required })} required={required} min={type === "number" ? 1900 : undefined} className="border-slate-200" data-testid={`input-training-${name}`} />
    {hint && <span className="block text-xs font-normal text-slate-500">{hint}</span>}
  </label>;
}

function Pick({ label, name, options, register, required = true }: {
  label: string;
  name: keyof TrainingFormValues;
  options: TrainingOption[];
  register: ReturnType<typeof useForm<TrainingFormValues>>["register"];
  required?: boolean;
}) {
  return <label className="block space-y-1.5 text-sm font-medium text-slate-700">
    <span>{label}</span>
    <select {...register(name, { required })} required={required} className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm" data-testid={`select-training-${name}`}>
      <option value="">{required ? "Chọn mục liên kết" : "Không gán"}</option>
      {options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
    </select>
    {required && !options.length && <span className="block text-xs font-normal text-amber-700">Cần thêm dữ liệu ở mục trước trước khi tiếp tục.</span>}
  </label>;
}

export default function TrainingAddForm({ section, draftMode, units, programs, cohorts, enrollments, pending, error, onSave, onCancel }: Props) {
  useEffect(() => {
    const frame = requestAnimationFrame(() => document.getElementById("training-add-form")?.scrollIntoView({ behavior: "smooth", block: "start" }));
    return () => cancelAnimationFrame(frame);
  }, []);
  const form = useForm<TrainingFormValues>({
    defaultValues: {
      unitCode: "", unitName: "", unitType: "Khoa", programCode: "", programName: "",
      degreeLevel: "Đại học", fieldCode: "", fieldName: "", unitId: "", cohortCode: "", cohortName: "",
      admissionYear: String(new Date().getFullYear()), programId: "", classCode: "",
      className: "", cohortId: "", enrollmentId: "", studentCode: "", email: "", major: "",
    },
  });
  const register = form.register;

  return <div className="rounded-2xl border border-violet-200 bg-violet-50/50 p-4 sm:p-5" data-testid={`form-training-${section}`}>
    <div className="mb-4 flex items-start justify-between gap-2">
      <div>
        <h3 className="text-lg font-bold text-slate-900">{titles[section]}</h3>
        <p className="mt-1 text-xs text-slate-600">{draftMode ? "Bản nháp chỉ tồn tại trong phiên này; tải lại trang sẽ mất. Không nhập thông tin cá nhân thật." : "Lưu vào dữ liệu trường đã được cấp quyền."}</p>
      </div>
      <Button type="button" variant="ghost" size="sm" onClick={onCancel} data-testid="button-cancel-training">Đóng</Button>
    </div>
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSave)} className="grid gap-4 sm:grid-cols-2">
        {section === "units" && <>
          <Field label="Mã đơn vị" name="unitCode" register={register} />
          <Field label="Tên Khoa / Viện" name="unitName" register={register} />
          <label className="block space-y-1.5 text-sm font-medium text-slate-700"><span>Loại đơn vị</span><select {...register("unitType")} className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm" data-testid="select-training-unitType"><option value="Khoa">Khoa</option><option value="Viện">Viện</option><option value="Trung tâm">Trung tâm</option><option value="Bộ môn">Bộ môn</option></select></label>
        </>}
        {section === "programs" && <>
          <Field label="Mã ngành / chương trình" name="programCode" register={register} />
          <Field label="Tên ngành / chương trình" name="programName" register={register} />
          <label className="block space-y-1.5 text-sm font-medium text-slate-700"><span>Bậc đào tạo</span><select {...register("degreeLevel")} className="h-10 w-full rounded-md border border-slate-200 bg-white px-3 text-sm" data-testid="select-training-degreeLevel"><option>Đại học</option><option>Cao đẳng</option><option>Thạc sĩ</option><option>Tiến sĩ</option></select></label>
          <Field label="Mã lĩnh vực cha (không bắt buộc)" name="fieldCode" register={register} required={false} />
          <Field label="Lĩnh vực cha (không bắt buộc)" name="fieldName" register={register} required={false} />
          <OfficialMajorPicker
            degreeLevel={form.watch("degreeLevel")}
            onSelect={record => {
              form.setValue("programCode", record.code, { shouldDirty: true, shouldValidate: true });
              form.setValue("programName", record.name, { shouldDirty: true, shouldValidate: true });
              form.setValue("degreeLevel", record.degreeLevel, { shouldDirty: true });
              form.setValue("fieldCode", record.parentCode ?? "", { shouldDirty: true });
              form.setValue("fieldName", record.parentName, { shouldDirty: true });
            }}
          />
          <Pick label="Khoa / Viện phụ trách (tùy chọn)" name="unitId" options={units} register={register} required={false} />
        </>}
        {section === "cohorts" && <>
          <Field label="Mã khóa" name="cohortCode" register={register} />
          <Field label="Tên khóa" name="cohortName" register={register} />
          <Field label="Năm tuyển sinh" name="admissionYear" type="number" register={register} />
          <Pick label="Ngành / Chương trình" name="programId" options={programs} register={register} />
        </>}
        {section === "classes" && <>
          <Field label="Mã lớp" name="classCode" register={register} />
          <Field label="Tên lớp" name="className" register={register} />
          <Pick label="Khóa tuyển sinh" name="cohortId" options={cohorts} register={register} />
        </>}
        {section === "students" && <>
          {!draftMode && <Pick label="Hồ sơ nhập học hợp lệ" name="enrollmentId" options={enrollments} register={register} />}
          <Field label={draftMode ? "Mã sinh viên thử nghiệm" : "Mã sinh viên"} name="studentCode" register={register} />
          {!draftMode && <Field label="Email của thí sinh" name="email" type="email" register={register} />}
          <Field label="Ngành học" name="major" register={register} />
        </>}
        {error && <p className="sm:col-span-2 rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700" role="alert" data-testid="error-training-save">{error}</p>}
        <div className="flex gap-2 sm:col-span-2">
          <Button type="submit" disabled={pending} className="bg-violet-600 hover:bg-violet-700" data-testid="button-submit-training">{pending ? "Đang lưu..." : draftMode ? "Thêm bản nháp" : "Lưu vào trường"}</Button>
          <Button type="button" variant="outline" onClick={onCancel}>Hủy</Button>
        </div>
      </form>
    </Form>
  </div>;
}