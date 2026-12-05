import { useState, type FormEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  createSchoolCampus,
  createSchoolContact,
  createSchoolUnit,
  getGetSchoolProfileHistoryQueryKey,
  getListSchoolCampusesQueryKey,
  getListSchoolContactsQueryKey,
  getListSchoolUnitsQueryKey,
  getSchoolProfileHistory,
  listSchoolCampuses,
  listSchoolContacts,
  listSchoolUnits,
  updateSchoolCampus,
  updateSchoolContact,
  updateSchoolUnit,
  type SchoolCampus,
  type SchoolCampusInput,
  type SchoolContact,
  type SchoolContactInput,
  type SchoolProfileAuditEntry,
  type SchoolUnit,
  type SchoolUnitInput,
} from "@workspace/api-client-react";
import { Building2, Clock3, Pencil, Plus, RotateCcw, Save, ShieldCheck } from "lucide-react";
import SchoolEvidenceAttachments from "@/components/school-admin/SchoolEvidenceAttachments";
import SchoolOrganizationImport from "./SchoolOrganizationImport";

type SchoolOrganizationRecordsProps = { schoolId: number; canEdit: boolean };
type VerificationStatus = "unverified" | "verified" | "needs_review";
type ActiveEditor = { kind: "campus" | "unit" | "contact"; id?: string } | null;

const inputClass = "h-10 w-full rounded-xl border border-[#dbe5e6] bg-[#fbfdfc] px-3 text-sm text-[#344b56] outline-none focus:border-[#57958b] focus:ring-2 focus:ring-[#167d78]/15";
const areaClass = "min-h-20 w-full rounded-xl border border-[#dbe5e6] bg-[#fbfdfc] px-3 py-2.5 text-sm text-[#344b56] outline-none focus:border-[#57958b] focus:ring-2 focus:ring-[#167d78]/15";
const cardClass = "rounded-2xl border border-[#e0e9e7] bg-white p-5 shadow-[0_8px_24px_rgba(28,65,67,0.035)] md:p-7";

const emptyCampus = (): SchoolCampusInput => ({
  name: "", code: null, address: null, province: null, phone: null, website: null,
  sourceReference: null, verificationStatus: "unverified",
});
const emptyUnit = (): SchoolUnitInput => ({
  unitCode: "", unitName: "", unitType: "Khoa", status: "active",
  sourceReference: null, verificationStatus: "unverified", effectiveFrom: null, effectiveTo: null,
});
const emptyContact = (): SchoolContactInput => ({
  contactType: "Tổng đài", name: "", title: null, email: null, phone: null,
  sourceReference: null, verificationStatus: "unverified",
});
const optional = (value: string) => value.trim() || null;
const statusLabel: Record<VerificationStatus, string> = {
  unverified: "Chưa xác minh",
  verified: "Đã xác minh",
  needs_review: "Cần rà soát",
};

function recordName(record: SchoolProfileAuditEntry) {
  const details = record.afterJson ?? record.beforeJson;
  if (!details) return record.entityId;
  const value = details["fileName"] ?? details["name"] ?? details["unitName"] ?? details["contactType"];
  return typeof value === "string" ? value : record.entityId;
}

function RecordCard({ children, title, count, onAdd, canEdit, error }: {
  children: ReactNode;
  title: string;
  count: number;
  onAdd: () => void;
  canEdit: boolean;
  error?: string;
}) {
  return (
    <section className={cardClass}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-bold text-[#203c45]">{title}</h2>
          <p className="mt-1 text-xs text-[#788a8e]">{count} bản ghi · nguồn và xác minh được lưu riêng</p>
        </div>
        {canEdit && <button type="button" onClick={onAdd} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#176f69] px-3.5 text-sm font-semibold text-white hover:bg-[#125c57]">
          <Plus className="h-4 w-4" />Thêm
        </button>}
      </div>
      {error && <p className="mb-3 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700" role="alert">{error}</p>}
      {children}
    </section>
  );
}

function InputField({ label, value, onChange, type = "text", required = false }: {
  label: string; value: string; onChange: (value: string) => void; type?: string; required?: boolean;
}) {
  return <label className="block space-y-1.5 text-xs font-semibold text-[#526970]">
    <span>{label}{required && <span className="ml-1 text-rose-600">*</span>}</span>
    <input className={inputClass} type={type} value={value} required={required} onChange={event => onChange(event.target.value)} />
  </label>;
}

function SelectVerification({ value, onChange }: {
  value: VerificationStatus; onChange: (value: VerificationStatus) => void;
}) {
  return <label className="block space-y-1.5 text-xs font-semibold text-[#526970]">
    <span>Trạng thái xác minh</span>
    <select className={inputClass} value={value} onChange={event => onChange(event.target.value as VerificationStatus)}>
      <option value="unverified">Chưa xác minh</option>
      <option value="needs_review">Cần rà soát</option>
      <option value="verified">Đã xác minh</option>
    </select>
  </label>;
}

export default function SchoolOrganizationRecords({ schoolId, canEdit }: SchoolOrganizationRecordsProps) {
  const client = useQueryClient();
  const [active, setActive] = useState<ActiveEditor>(null);
  const [campusForm, setCampusForm] = useState<SchoolCampusInput>(emptyCampus);
  const [unitForm, setUnitForm] = useState<SchoolUnitInput>(emptyUnit);
  const [contactForm, setContactForm] = useState<SchoolContactInput>(emptyContact);
  const [notice, setNotice] = useState("");

  const campuses = useQuery({
    queryKey: getListSchoolCampusesQueryKey(schoolId),
    queryFn: () => listSchoolCampuses(schoolId),
    enabled: schoolId > 0,
    refetchOnMount: "always",
  });
  const units = useQuery({
    queryKey: getListSchoolUnitsQueryKey(schoolId),
    queryFn: () => listSchoolUnits(schoolId),
    enabled: schoolId > 0,
    refetchOnMount: "always",
  });
  const contacts = useQuery({
    queryKey: getListSchoolContactsQueryKey(schoolId),
    queryFn: () => listSchoolContacts(schoolId),
    enabled: schoolId > 0,
    refetchOnMount: "always",
  });
  const history = useQuery({
    queryKey: getGetSchoolProfileHistoryQueryKey(schoolId),
    queryFn: () => getSchoolProfileHistory(schoolId),
    enabled: schoolId > 0,
    refetchOnMount: "always",
  });

  const invalidate = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: getListSchoolCampusesQueryKey(schoolId) }),
      client.invalidateQueries({ queryKey: getListSchoolUnitsQueryKey(schoolId) }),
      client.invalidateQueries({ queryKey: getListSchoolContactsQueryKey(schoolId) }),
      client.invalidateQueries({ queryKey: getGetSchoolProfileHistoryQueryKey(schoolId) }),
    ]);
  };
  const saveCampus = useMutation({
    mutationFn: ({ id, input }: { id?: string; input: SchoolCampusInput }) =>
      id ? updateSchoolCampus(schoolId, input, { id }) : createSchoolCampus(schoolId, input),
    onSuccess: async () => { await invalidate(); setActive(null); setNotice("Đã lưu thông tin cơ sở."); },
  });
  const saveUnit = useMutation({
    mutationFn: ({ id, input }: { id?: string; input: SchoolUnitInput }) =>
      id ? updateSchoolUnit(schoolId, id, input) : createSchoolUnit(schoolId, input),
    onSuccess: async () => { await invalidate(); setActive(null); setNotice("Đã lưu thông tin đơn vị."); },
  });
  const saveContact = useMutation({
    mutationFn: ({ id, input }: { id?: string; input: SchoolContactInput }) =>
      id ? updateSchoolContact(schoolId, input, { id }) : createSchoolContact(schoolId, input),
    onSuccess: async () => { await invalidate(); setActive(null); setNotice("Đã lưu đầu mối liên hệ."); },
  });
  const startCampus = (row?: SchoolCampus) => {
    setNotice("");
    setCampusForm(row ? {
      name: row.name, code: row.code, address: row.address, province: row.province,
      phone: row.phone, website: row.website, sourceReference: row.sourceReference,
      verificationStatus: row.verificationStatus,
    } : emptyCampus());
    setActive({ kind: "campus", id: row?.id });
  };
  const startUnit = (row?: SchoolUnit) => {
    setNotice("");
    setUnitForm(row ? {
      unitCode: row.unitCode, unitName: row.unitName, unitType: row.unitType,
      status: row.status, sourceReference: row.sourceReference,
      verificationStatus: row.verificationStatus, effectiveFrom: row.effectiveFrom, effectiveTo: row.effectiveTo,
    } : emptyUnit());
    setActive({ kind: "unit", id: row?.id });
  };
  const startContact = (row?: SchoolContact) => {
    setNotice("");
    setContactForm(row ? {
      contactType: row.contactType, name: row.name, title: row.title, email: row.email,
      phone: row.phone, sourceReference: row.sourceReference, verificationStatus: row.verificationStatus,
    } : emptyContact());
    setActive({ kind: "contact", id: row?.id });
  };

  const submitCampus = async (event: FormEvent) => {
    event.preventDefault();
    if (!active || active.kind !== "campus") return;
    if (campusForm.verificationStatus === "verified" && !campusForm.sourceReference?.trim()) {
      setNotice("Cần nhập nguồn tham chiếu trước khi đánh dấu cơ sở đã xác minh.");
      return;
    }
    setNotice("");
    try { await saveCampus.mutateAsync({ id: active.id, input: campusForm }); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Không thể lưu cơ sở."); }
  };
  const submitUnit = async (event: FormEvent) => {
    event.preventDefault();
    if (!active || active.kind !== "unit") return;
    if (unitForm.verificationStatus === "verified" && !unitForm.sourceReference?.trim()) {
      setNotice("Cần nhập nguồn tham chiếu trước khi đánh dấu đơn vị đã xác minh.");
      return;
    }
    setNotice("");
    try { await saveUnit.mutateAsync({ id: active.id, input: unitForm }); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Không thể lưu đơn vị."); }
  };
  const submitContact = async (event: FormEvent) => {
    event.preventDefault();
    if (!active || active.kind !== "contact") return;
    if (contactForm.verificationStatus === "verified" && !contactForm.sourceReference?.trim()) {
      setNotice("Cần nhập nguồn tham chiếu trước khi đánh dấu đầu mối đã xác minh.");
      return;
    }
    setNotice("");
    try { await saveContact.mutateAsync({ id: active.id, input: contactForm }); }
    catch (error) { setNotice(error instanceof Error ? error.message : "Không thể lưu đầu mối liên hệ."); }
  };

  const isLoading = campuses.isLoading || units.isLoading || contacts.isLoading;
  const error = campuses.error || units.error || contacts.error;
  const saving = saveCampus.isPending || saveUnit.isPending || saveContact.isPending;
  const source = (value: string | null) => value
    ? <a href={value.startsWith("http") ? value : undefined} target={value.startsWith("http") ? "_blank" : undefined} rel="noreferrer" className="break-all text-[#27746d] underline underline-offset-2">{value}</a>
    : <span className="text-[#9aa8aa]">Chưa có nguồn tham chiếu</span>;
  const verification = (value: VerificationStatus) => <span className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${value === "verified" ? "bg-emerald-50 text-emerald-700" : value === "needs_review" ? "bg-amber-50 text-amber-800" : "bg-slate-100 text-slate-600"}`}>{statusLabel[value]}</span>;
  const editButton = (onClick: () => void) => canEdit && <button type="button" onClick={onClick} className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-[#27746d] hover:bg-[#edf6f3]"><Pencil className="h-3.5 w-3.5" />Sửa</button>;
  const sharedEditorFields = (value: VerificationStatus, onStatusChange: (status: VerificationStatus) => void, sourceValue: string | null, onSourceChange: (value: string | null) => void) => (
    <>
      <SelectVerification value={value} onChange={onStatusChange} />
      <label className="block space-y-1.5 text-xs font-semibold text-[#526970] sm:col-span-2">
        <span>Nguồn tham chiếu (URL hoặc tên văn bản)</span>
        <input className={inputClass} value={sourceValue ?? ""} onChange={event => onSourceChange(optional(event.target.value))} placeholder="Website chính thức, quyết định thành lập..." />
      </label>
    </>
  );

  return (
    <div className="mt-7 space-y-5" data-testid="school-organization-records">
      <div className="flex items-start gap-3">
        <div className="rounded-xl bg-[#edf6f3] p-2.5 text-[#317d73]"><Building2 className="h-5 w-5" /></div>
        <div>
          <h2 className="font-display text-xl font-bold text-[#203c45]">Cơ sở, đơn vị và đầu mối</h2>
          <p className="mt-1 text-sm text-[#788a8e]">Mỗi bản ghi được lưu riêng theo trường, kèm nguồn xác minh và lịch sử chỉnh sửa. Không nhập mật khẩu, token hoặc khóa bí mật.</p>
        </div>
      </div>

      {isLoading && <div className={cardClass} role="status">Đang tải dữ liệu cơ sở, đơn vị và đầu mối…</div>}
      {error && <div className="rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800" role="alert">
        <p className="font-semibold">Không tải được thông tin tổ chức</p>
        <p className="mt-1">{error instanceof Error ? error.message : "Đã xảy ra lỗi khi đọc dữ liệu."}</p>
        <button type="button" className="mt-3 font-semibold underline" onClick={() => { void campuses.refetch(); void units.refetch(); void contacts.refetch(); }}>Thử tải lại</button>
      </div>}
      {notice && <div className={`rounded-xl border px-4 py-3 text-sm ${/không thể|cần nhập|failed|error/i.test(notice) ? "border-rose-200 bg-rose-50 text-rose-800" : "border-[#cfe3df] bg-[#edf6f3] text-[#27746d]"}`} role="status">{notice}</div>}
      {canEdit && schoolId > 0 && (
        <SchoolOrganizationImport
          schoolId={schoolId}
          campuses={campuses.data ?? []}
          units={units.data ?? []}
          onImported={() => { void invalidate(); }}
        />
      )}

      {!isLoading && !error && <>
        <RecordCard title="Cơ sở đào tạo" count={campuses.data?.length ?? 0} canEdit={canEdit} onAdd={() => startCampus()} error={undefined}>
          {active?.kind === "campus" && <form onSubmit={submitCampus} className="mb-5 grid gap-3 rounded-xl border border-[#d8e6e2] bg-[#f7faf9] p-4 sm:grid-cols-2">
            <InputField label="Tên cơ sở" value={campusForm.name} required onChange={value => setCampusForm({ ...campusForm, name: value })} />
            <InputField label="Mã cơ sở" value={campusForm.code ?? ""} onChange={value => setCampusForm({ ...campusForm, code: optional(value) })} />
            <InputField label="Tỉnh / thành phố" value={campusForm.province ?? ""} onChange={value => setCampusForm({ ...campusForm, province: optional(value) })} />
            <InputField label="Điện thoại" value={campusForm.phone ?? ""} onChange={value => setCampusForm({ ...campusForm, phone: optional(value) })} />
            <InputField label="Website" value={campusForm.website ?? ""} type="url" onChange={value => setCampusForm({ ...campusForm, website: optional(value) })} />
            <InputField label="Địa chỉ" value={campusForm.address ?? ""} onChange={value => setCampusForm({ ...campusForm, address: optional(value) })} />
            {sharedEditorFields(campusForm.verificationStatus, verificationStatus => setCampusForm({ ...campusForm, verificationStatus }), campusForm.sourceReference, value => setCampusForm({ ...campusForm, sourceReference: value }))}
            <EditorActions saving={saving} cancel={() => setActive(null)} />
          </form>}
          <div className="divide-y divide-[#edf1ef]">
            {(campuses.data ?? []).map(row => <div key={row.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-semibold text-[#304b53]">{row.name}{row.code ? <span className="ml-2 font-mono text-xs text-[#72858b]">{row.code}</span> : null}</p>
                  <p className="mt-1 text-xs text-[#738589]">{[row.address, row.province, row.phone].filter(Boolean).join(" · ") || "Chưa có địa chỉ hoặc số liên hệ"}</p>
                  <p className="mt-2 text-xs">{source(row.sourceReference)}</p>
                </div><div className="flex items-center gap-2">{verification(row.verificationStatus)}{editButton(() => startCampus(row))}</div>
              </div>
              <SchoolEvidenceAttachments schoolId={schoolId} entityType="school_campus" entityId={row.id} canEdit={canEdit} />
            </div>)}
            {!campuses.data?.length && <p className="py-5 text-center text-sm text-[#89999b]">Chưa có cơ sở riêng. Địa chỉ chính được lưu trong hồ sơ trường.</p>}
          </div>
        </RecordCard>

        <RecordCard title="Khoa, viện và đơn vị" count={units.data?.length ?? 0} canEdit={canEdit} onAdd={() => startUnit()} error={undefined}>
          {active?.kind === "unit" && <form onSubmit={submitUnit} className="mb-5 grid gap-3 rounded-xl border border-[#d8e6e2] bg-[#f7faf9] p-4 sm:grid-cols-2">
            <InputField label="Mã đơn vị" value={unitForm.unitCode} required onChange={value => setUnitForm({ ...unitForm, unitCode: value })} />
            <InputField label="Tên đơn vị" value={unitForm.unitName} required onChange={value => setUnitForm({ ...unitForm, unitName: value })} />
            <InputField label="Loại đơn vị" value={unitForm.unitType} required onChange={value => setUnitForm({ ...unitForm, unitType: value })} />
            <label className="block space-y-1.5 text-xs font-semibold text-[#526970]"><span>Trạng thái hoạt động</span><select className={inputClass} value={unitForm.status} onChange={event => setUnitForm({ ...unitForm, status: event.target.value })}><option value="active">Đang hoạt động</option><option value="inactive">Ngừng hoạt động</option></select></label>
            <InputField label="Ngày hiệu lực từ" value={unitForm.effectiveFrom ?? ""} type="date" onChange={value => setUnitForm({ ...unitForm, effectiveFrom: optional(value) })} />
            <InputField label="Ngày hiệu lực đến" value={unitForm.effectiveTo ?? ""} type="date" onChange={value => setUnitForm({ ...unitForm, effectiveTo: optional(value) })} />
            {sharedEditorFields(unitForm.verificationStatus, verificationStatus => setUnitForm({ ...unitForm, verificationStatus }), unitForm.sourceReference, value => setUnitForm({ ...unitForm, sourceReference: value }))}
            <EditorActions saving={saving} cancel={() => setActive(null)} />
          </form>}
          <div className="divide-y divide-[#edf1ef]">
            {(units.data ?? []).map(row => <div key={row.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-semibold text-[#304b53]">{row.unitName}<span className="ml-2 font-mono text-xs text-[#72858b]">{row.unitCode}</span></p>
                  <p className="mt-1 text-xs text-[#738589]">{row.unitType} · {row.status === "active" ? "Đang hoạt động" : row.status}</p>
                  <p className="mt-2 text-xs">{source(row.sourceReference)}</p>
                </div><div className="flex items-center gap-2">{verification(row.verificationStatus)}{editButton(() => startUnit(row))}</div>
              </div>
              <SchoolEvidenceAttachments schoolId={schoolId} entityType="school_unit" entityId={row.id} canEdit={canEdit} />
            </div>)}
            {!units.data?.length && <p className="py-5 text-center text-sm text-[#89999b]">Chưa có khoa, viện hoặc đơn vị được nhập.</p>}
          </div>
        </RecordCard>

        <RecordCard title="Đầu mối liên hệ" count={contacts.data?.length ?? 0} canEdit={canEdit} onAdd={() => startContact()} error={undefined}>
          {active?.kind === "contact" && <form onSubmit={submitContact} className="mb-5 grid gap-3 rounded-xl border border-[#d8e6e2] bg-[#f7faf9] p-4 sm:grid-cols-2">
            <InputField label="Loại đầu mối" value={contactForm.contactType} required onChange={value => setContactForm({ ...contactForm, contactType: value })} />
            <InputField label="Họ và tên" value={contactForm.name} required onChange={value => setContactForm({ ...contactForm, name: value })} />
            <InputField label="Chức vụ" value={contactForm.title ?? ""} onChange={value => setContactForm({ ...contactForm, title: optional(value) })} />
            <InputField label="Email công việc" value={contactForm.email ?? ""} type="email" onChange={value => setContactForm({ ...contactForm, email: optional(value) })} />
            <InputField label="Số điện thoại" value={contactForm.phone ?? ""} type="tel" onChange={value => setContactForm({ ...contactForm, phone: optional(value) })} />
            {sharedEditorFields(contactForm.verificationStatus, verificationStatus => setContactForm({ ...contactForm, verificationStatus }), contactForm.sourceReference, value => setContactForm({ ...contactForm, sourceReference: value }))}
            <EditorActions saving={saving} cancel={() => setActive(null)} />
          </form>}
          <div className="divide-y divide-[#edf1ef]">
            {(contacts.data ?? []).map(row => <div key={row.id} className="py-4 first:pt-0 last:pb-0">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-semibold text-[#304b53]">{row.name}<span className="ml-2 text-xs font-medium text-[#72858b]">{row.contactType}</span></p>
                  <p className="mt-1 text-xs text-[#738589]">{[row.title, row.email, row.phone].filter(Boolean).join(" · ") || "Chưa có thông tin liên hệ"}</p>
                  <p className="mt-2 text-xs">{source(row.sourceReference)}</p>
                </div><div className="flex items-center gap-2">{verification(row.verificationStatus)}{editButton(() => startContact(row))}</div>
              </div>
              <SchoolEvidenceAttachments schoolId={schoolId} entityType="school_contact" entityId={row.id} canEdit={canEdit} />
            </div>)}
            {!contacts.data?.length && <p className="py-5 text-center text-sm text-[#89999b]">Chưa có đầu mối liên hệ riêng.</p>}
          </div>
        </RecordCard>

        <section className={cardClass}>
          <div className="mb-4 flex items-center gap-2">
            <Clock3 className="h-4 w-4 text-[#52867c]" />
            <h2 className="font-display text-lg font-bold text-[#203c45]">Lịch sử cập nhật hồ sơ</h2>
          </div>
          {history.isLoading ? <p className="text-sm text-[#89999b]">Đang tải lịch sử…</p>
            : history.isError ? <p className="text-sm text-rose-700" role="alert">{history.error instanceof Error ? history.error.message : "Không tải được lịch sử."}</p>
              : history.data?.length ? <ol className="space-y-3">
                {history.data.map(entry => <li key={entry.id} className="flex gap-3 rounded-xl bg-[#f7faf9] p-3">
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#52867c]" />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#304b53]">{entityLabel(entry.entityType)} · {recordName(entry)}</p>
                    <p className="mt-0.5 text-xs text-[#77898d]">{entry.action === "UPLOAD" ? "Tải tài liệu lên" : entry.action === "CREATE" ? "Tạo mới" : "Cập nhật"} · {new Date(entry.createdAt).toLocaleString("vi-VN")}</p>
                    <details className="mt-2 text-xs text-[#667a80]"><summary className="cursor-pointer font-semibold">Xem dữ liệu trước / sau</summary>
                      <pre className="mt-2 max-h-48 overflow-auto whitespace-pre-wrap rounded-lg bg-white p-2">{JSON.stringify({ before: entry.beforeJson, after: entry.afterJson }, null, 2)}</pre>
                    </details>
                  </div>
                </li>)}
              </ol> : <p className="text-sm text-[#89999b]">Chưa có thay đổi được ghi nhận.</p>}
        </section>
      </>}
    </div>
  );
}

function EditorActions({ saving, cancel }: { saving: boolean; cancel: () => void }) {
  return <div className="flex gap-2 sm:col-span-2">
    <button type="submit" disabled={saving} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#176f69] px-4 text-sm font-semibold text-white hover:bg-[#125c57] disabled:opacity-50"><Save className="h-4 w-4" />Lưu</button>
    <button type="button" disabled={saving} onClick={cancel} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#dbe5e6] px-4 text-sm font-semibold text-[#526970] hover:bg-white disabled:opacity-50"><RotateCcw className="h-4 w-4" />Hủy</button>
  </div>;
}

function entityLabel(value: string) {
  return ({
    school_profile: "Hồ sơ trường",
    school_campus: "Cơ sở",
    school_unit: "Đơn vị",
    school_contact: "Đầu mối liên hệ",
    school_evidence: "Tài liệu minh chứng",
  } as Record<string, string>)[value] ?? value;
}
