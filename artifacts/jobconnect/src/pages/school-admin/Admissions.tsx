import { useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { Copy, History, MessageCircleQuestion, Pencil, Plus, Trash2 } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { SCHOOL_ADMIN_ROUTES } from "@/components/layout/school-admin-navigation";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { useToast } from "@/hooks/use-toast";
import { Empty, ErrorNote, Field, inputClass, PageTitle, Spinner } from "@/recruitment/shared";
import { useSchoolCycles, type SchoolCycle } from "@/recruitment/admissions";
import { useEditorActions } from "@/recruitment/admission-editor";
import { CYCLE_TEMPLATES } from "@/recruitment/admission-templates";
import Workspace, { STEPS, type StepKey } from "./admission-workspace/Workspace";
import { primary } from "./admission-workspace/ui";
import LinkLegacySeasons from "./LinkLegacySeasons";
import LegacyAdmissionSeasons from "./LegacyAdmissionSeasons";

const isPublic = (c: SchoolCycle) => !!c.publishedAt || ["open", "published", "active"].includes(c.status);

/** Tuyển sinh của trường (ADS-15): danh sách đợt, tạo đợt từ mẫu, và bàn làm việc từng đợt theo ?dot= và ?buoc=. */
export default function SchoolAdminAdmissions() {
  const params = new URLSearchParams(useSearch());
  const [, navigate] = useLocation();
  const { schoolId, isLoading, error, refetch } = useSchoolAdminSchool();
  const cycleId = params.get("dot");
  const step = (STEPS.find((s) => s.key === params.get("buoc"))?.key ?? "thong-tin") as StepKey;
  if (params.get("xem") === "mua-cu") return <LegacyAdmissionSeasons />;
  return (
    <SchoolAdminLayout>
      {isLoading ? <Spinner /> : error || !schoolId ? <ErrorNote error={error ?? new Error("Tài khoản chưa được gắn với trường nào.")} onRetry={() => void refetch()} />
        : cycleId ? <Workspace key={cycleId} schoolId={schoolId} cycleId={cycleId} step={step} onStep={(s) => navigate(`${SCHOOL_ADMIN_ROUTES.admissions}?dot=${cycleId}&buoc=${s}`)} />
          : <CycleList schoolId={schoolId} onOpen={(id, s = "thong-tin") => navigate(`${SCHOOL_ADMIN_ROUTES.admissions}?dot=${id}&buoc=${s}`)} />}
    </SchoolAdminLayout>
  );
}

function CycleList({ schoolId, onOpen }: { schoolId: number; onOpen: (id: string, step?: StepKey) => void }) {
  const cycles = useSchoolCycles(schoolId);
  const { removeCycle } = useEditorActions(schoolId);
  const { toast } = useToast();
  const [create, setCreate] = useState<{ copy?: SchoolCycle } | null>(null);
  const [removing, setRemoving] = useState<SchoolCycle | null>(null);
  if (cycles.isLoading) return <Spinner />;
  if (!cycles.data) return <ErrorNote error={cycles.error} onRetry={() => void cycles.refetch()} />;
  const { cycles: rows, legacySeasons } = cycles.data;
  const unlinked = legacySeasons.filter((s) => !s.admissionCycleId);
  return (
    <div>
      <PageTitle title="Tuyển sinh" subtitle="Mỗi đợt gồm phương thức, chỉ tiêu từng ngành, học phí, lịch và điểm. Công bố xong thì hiện ngay trên trang tuyển sinh của trường."
        actions={<Button className={primary} onClick={() => setCreate({})}><Plus className="mr-1.5 h-4 w-4" />Tạo đợt tuyển sinh</Button>} />
      {!rows.length ? <Empty title="Trường chưa có đợt tuyển sinh" hint="Bắt đầu từ mẫu đại học hoặc cao đẳng chính quy: phương thức, lịch, hồ sơ và câu hỏi thường gặp đã soạn sẵn, bạn chỉ sửa phần riêng của trường." action={<Button className={primary} onClick={() => setCreate({})}>Tạo từ mẫu</Button>} /> : (
        <ul className="space-y-3">{rows.map((c) => (
          <li key={c.id} className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0"><div className="flex flex-wrap items-center gap-2"><button type="button" onClick={() => onOpen(c.id)} className="text-left font-bold text-[#141d2f] hover:text-[#bd1e46]">{c.cycleName}</button><span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${isPublic(c) ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{isPublic(c) ? "Đang công bố" : "Bản nháp"}</span></div><p className="text-sm text-[#667085]">Năm {c.admissionYear}</p></div>
              <div className="flex flex-wrap gap-1.5">
                <Button size="sm" variant="outline" onClick={() => onOpen(c.id)}><Pencil className="mr-1.5 h-4 w-4" />Mở</Button>
                <Button size="sm" variant="ghost" onClick={() => setCreate({ copy: c })}><Copy className="mr-1.5 h-4 w-4" />Sao chép sang năm mới</Button>
                {!isPublic(c) && <Button size="icon" variant="ghost" className="h-9 w-9" aria-label={`Xóa ${c.cycleName}`} onClick={() => setRemoving(c)}><Trash2 className="h-4 w-4" /></Button>}
              </div>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-3 sm:grid-cols-4 lg:grid-cols-7">{([
              ["Phương thức", c.methods, "phuong-thuc"], ["Chỉ tiêu", c.quota, "nganh"], ["Điểm công khai", c.publishedScores, "diem"], ["Hỏi tư vấn", c.inquiries], ["Hồ sơ", c.applied], ["Trúng tuyển", c.admitted], ["Nhập học", c.enrolled],
            ] as [string, number, StepKey?][]).map(([label, n, target]) => <div key={label}><dt className="text-xs text-[#667085]">{label}</dt><dd className="text-lg font-bold tabular-nums text-[#141d2f]">{target ? <button type="button" className="hover:text-[#bd1e46]" onClick={() => onOpen(c.id, target)}>{n.toLocaleString("vi-VN")}</button> : n.toLocaleString("vi-VN")}</dd></div>)}</dl>
          </li>
        ))}</ul>
      )}
      <div className="mt-5 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold text-[#475467]">
        <Link href={SCHOOL_ADMIN_ROUTES.admissionInquiries} className="inline-flex items-center gap-1.5 hover:text-[#bd1e46]"><MessageCircleQuestion className="h-4 w-4" />Câu hỏi tư vấn</Link>
        {legacySeasons.length > 0 && <Link href={`${SCHOOL_ADMIN_ROUTES.admissions}?xem=mua-cu`} className="inline-flex items-center gap-1.5 hover:text-[#bd1e46]"><History className="h-4 w-4" />Dữ liệu mùa cũ ({legacySeasons.length})</Link>}
      </div>
      {unlinked.length > 0 && rows.length > 0 && <LinkLegacySeasons schoolId={schoolId} seasons={unlinked} cycles={rows} />}

      <Dialog open={!!create} onOpenChange={(v) => !v && setCreate(null)}><DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-2xl">{create && <CreateCycle schoolId={schoolId} copy={create.copy} onDone={(id) => { setCreate(null); onOpen(id); }} />}</DialogContent></Dialog>
      <Dialog open={!!removing} onOpenChange={(v) => !v && setRemoving(null)}><DialogContent>
        <DialogHeader><DialogTitle>Xóa bản nháp này?</DialogTitle><DialogDescription>“{removing?.cycleName}” cùng phương thức và chỉ tiêu trong đợt sẽ bị xóa hẳn. Danh mục ngành của trường không đổi.</DialogDescription></DialogHeader>
        <div className="flex justify-end gap-2"><Button variant="outline" onClick={() => setRemoving(null)}>Giữ lại</Button><Button className={primary} disabled={removeCycle.isPending} onClick={() => removeCycle.mutate(removing!.id, { onSuccess: () => { setRemoving(null); toast({ title: "Đã xóa bản nháp" }); }, onError: (e) => { setRemoving(null); toast({ title: "Chưa xóa được", description: e.message, variant: "destructive" }); } })}>Xóa bản nháp</Button></div>
      </DialogContent></Dialog>
    </div>
  );
}

function CreateCycle({ schoolId, copy, onDone }: { schoolId: number; copy?: SchoolCycle; onDone: (id: string) => void }) {
  const { createCycle } = useEditorActions(schoolId);
  const nextYear = copy ? copy.admissionYear + 1 : new Date().getFullYear() + (new Date().getMonth() >= 8 ? 1 : 0);
  const [year, setYear] = useState(nextYear);
  const [template, setTemplate] = useState(CYCLE_TEMPLATES[0]!.key);
  const [name, setName] = useState<string | null>(null);
  const picked = CYCLE_TEMPLATES.find((t) => t.key === template)!;
  const suggested = copy ? (copy.cycleName.includes(String(copy.admissionYear)) ? copy.cycleName.replaceAll(String(copy.admissionYear), String(year)) : copy.cycleName) : picked.build(year).cycleName;
  const cycleName = name ?? suggested;
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const { details, methods } = picked.build(year);
    createCycle.mutate({ cycleName: cycleName.trim(), admissionYear: year, ...(copy ? { copyFrom: copy.id } : { details, methods }) }, { onSuccess: (r) => onDone(r.cycle.id) });
  };
  return (
    <form onSubmit={submit} className="space-y-4">
      <DialogHeader><DialogTitle>{copy ? "Sao chép đợt tuyển sinh" : "Tạo đợt tuyển sinh"}</DialogTitle><DialogDescription>{copy ? `Lấy phương thức, chỉ tiêu, học phí, hồ sơ của “${copy.cycleName}”. Ngày tháng để trống cho bạn điền lại.` : "Chọn mẫu gần nhất. Chỗ có “____” là phần riêng của trường cần điền trước khi công bố."}</DialogDescription></DialogHeader>
      {!copy && <div className="grid gap-2 sm:grid-cols-2" role="radiogroup" aria-label="Mẫu đợt tuyển sinh">{CYCLE_TEMPLATES.map((t) => (
        <button key={t.key} type="button" role="radio" aria-checked={template === t.key} onClick={() => setTemplate(t.key)} className={`rounded-xl border p-3.5 text-left ${template === t.key ? "border-[#bd1e46] bg-[#fdf3f5]" : "border-[#e6e8ed] hover:border-[#e3a3b4]"}`}><span className="block font-bold text-[#141d2f]">{t.name}</span><span className="text-sm text-[#667085]">{t.hint}</span></button>
      ))}</div>}
      <div className="grid gap-4 sm:grid-cols-[120px_1fr]">
        <Field label="Năm" required><input type="number" min={2000} max={2100} required className={inputClass} value={year || ""} onChange={(e) => setYear(Number(e.target.value))} /></Field>
        <Field label="Tên đợt" required><input required minLength={3} maxLength={200} className={inputClass} value={cycleName} onChange={(e) => setName(e.target.value)} /></Field>
      </div>
      {createCycle.error && <ErrorNote error={createCycle.error} />}
      <div className="flex justify-end"><Button type="submit" className={primary} disabled={createCycle.isPending}>{createCycle.isPending ? "Đang tạo…" : copy ? "Sao chép" : "Tạo đợt"}</Button></div>
    </form>
  );
}
