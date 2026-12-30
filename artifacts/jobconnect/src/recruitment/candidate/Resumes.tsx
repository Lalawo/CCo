import { useState } from "react";
import { ExternalLink, FileText, Pencil, Plus, Printer, Star, Trash2 } from "lucide-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { useCandidateActions, useProfile, useResumes, type FullProfile, type Resume } from "../api";
import { UploadCvButton, fileSize, myCvUrl } from "../workflows";
import { Empty, ErrorNote, Field, PageTitle, Spinner, formatDate, inputClass } from "../shared";

/** CV content kept as plain structured text: safe to store, render and print. */
type CvData = { fullName: string; headline: string; contact: string; summary: string; experience: string; education: string; skills: string };
const EMPTY: CvData = { fullName: "", headline: "", contact: "", summary: "", experience: "", education: "", skills: "" };
const SECTIONS: [keyof CvData, string, number][] = [["summary", "Mục tiêu nghề nghiệp", 3], ["experience", "Kinh nghiệm làm việc", 8], ["education", "Học vấn", 4], ["skills", "Kỹ năng", 3]];

function fromProfile(p: FullProfile): CvData {
  return {
    fullName: p.user.fullName, headline: p.profile?.headline ?? "", contact: [p.user.email, p.user.phone].filter(Boolean).join(" · "), summary: p.profile?.summary ?? "",
    experience: p.experiences.map((e) => `${e.title} – ${e.companyName} (${e.startDate.slice(0, 7)} – ${e.endDate ? e.endDate.slice(0, 7) : "nay"})${e.description ? `\n${e.description}` : ""}`).join("\n\n"),
    education: p.educations.map((e) => `${e.schoolName}${e.major ? ` – ${e.major}` : ""}${e.endYear ? ` (${e.endYear})` : ""}${e.gpa ? ` · GPA ${e.gpa}/${e.gpaScale ?? 4}` : ""}`).join("\n"),
    skills: p.skills.map((s) => s.name).join(", "),
  };
}

function Preview({ data, template }: { data: CvData; template: string }) {
  const accent = template === "modern" ? "text-[#bd1e49] border-[#bd1e49]" : template === "compact" ? "text-slate-900 border-slate-900" : "text-violet-700 border-violet-700";
  return (
    <div id="cv-print" className={`rounded-xl border border-slate-200 bg-white p-6 text-slate-800 ${template === "compact" ? "text-xs" : "text-sm"}`}>
      <h2 className={`text-2xl font-extrabold ${accent.split(" ")[0]}`}>{data.fullName || "Họ và tên"}</h2>
      {data.headline && <p className="font-medium text-slate-600">{data.headline}</p>}
      {data.contact && <p className="mt-1 text-xs text-slate-500">{data.contact}</p>}
      {SECTIONS.map(([key, label]) => data[key] && (
        <section key={key} className="mt-4">
          <h3 className={`mb-1 border-b pb-0.5 text-xs font-bold uppercase tracking-wide ${accent}`}>{label}</h3>
          <p className="whitespace-pre-line leading-6">{data[key]}</p>
        </section>
      ))}
    </div>
  );
}

export default function CandidateResumes() {
  return <CandidateLayout><Content /></CandidateLayout>;
}

function Content() {
  const resumes = useResumes();
  const profile = useProfile();
  const actions = useCandidateActions();
  const { toast } = useToast();
  const [editing, setEditing] = useState<{ id?: number; title: string; template: string; data: CvData } | null>(null);
  const fail = (e: Error) => toast({ title: "Thao tác không thành công", description: e.message, variant: "destructive" });

  function save() {
    if (!editing) return;
    if (!editing.title.trim()) { toast({ title: "Vui lòng đặt tên cho CV", variant: "destructive" }); return; }
    const payload = { title: editing.title.trim(), template: editing.template, data: editing.data as unknown as Record<string, unknown> };
    const done = { onSuccess: () => { setEditing(null); toast({ title: "Đã lưu CV" }); }, onError: fail };
    if (editing.id) actions.updateResume.mutate({ id: editing.id, ...payload }, done); else actions.createResume.mutate(payload, done);
  }
  const open = (r: Resume) => setEditing({ id: r.id, title: r.title, template: r.template, data: { ...EMPTY, ...(r.data as Partial<CvData>) } });
  const create = () => setEditing({ title: "CV của tôi", template: "classic", data: profile.data ? fromProfile(profile.data) : EMPTY });

  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title="CV của tôi" subtitle="Tải lên CV có sẵn (PDF, Word, tối đa 5 MB) hoặc tạo CV từ hồ sơ. CV mặc định được dùng khi ứng tuyển nhanh. Tối đa 10 CV, trong đó 5 tệp."
        actions={<div className="flex flex-wrap gap-2"><UploadCvButton disabled={(resumes.data?.length ?? 0) >= 10} /><Button size="sm" onClick={create} disabled={(resumes.data?.length ?? 0) >= 10}><Plus className="mr-1 h-4 w-4" />Tạo CV từ hồ sơ</Button></div>} />
      {resumes.isLoading ? <Spinner /> : resumes.isError ? <ErrorNote error={resumes.error} onRetry={() => resumes.refetch()} /> : !resumes.data?.length ? (
        <Empty title="Bạn chưa có CV nào" hint="Tải lên tệp CV bạn đã có, hoặc để hệ thống điền sẵn từ hồ sơ cá nhân rồi chỉnh sửa theo từng vị trí." action={<div className="flex flex-wrap justify-center gap-2"><UploadCvButton /><Button size="sm" onClick={create}>Tạo CV từ hồ sơ</Button></div>} />
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {resumes.data.map((r) => (
            <li key={r.id} className="rounded-2xl border border-slate-200 bg-white p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fdf0f3] text-[#bd1e46]"><FileText className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-slate-900">{r.title}</p>
                  <p className="text-xs text-slate-500">{r.file ? `${r.file.contentType === "application/pdf" ? "PDF" : "Word"} · ${fileSize(r.file.size)} · tải lên` : "Cập nhật"} {formatDate(r.updatedAt)}</p>
                </div>
                {r.isDefault && <Badge className="border-0 bg-amber-100 text-amber-800">Mặc định</Badge>}
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {r.fileId ? <Button asChild size="sm" variant="outline"><a href={myCvUrl(r.fileId)} target="_blank" rel="noopener"><ExternalLink className="mr-1 h-3.5 w-3.5" />Xem tệp</a></Button>
                  : <Button size="sm" variant="outline" onClick={() => open(r)}><Pencil className="mr-1 h-3.5 w-3.5" />Sửa & xem</Button>}
                {!r.isDefault && <Button size="sm" variant="ghost" onClick={() => actions.setDefaultResume.mutate(r.id, { onError: fail })}><Star className="mr-1 h-3.5 w-3.5" />Đặt mặc định</Button>}
                <Button size="sm" variant="ghost" className="text-red-600" onClick={() => window.confirm(`Xóa CV “${r.title}”? Các đơn đã nộp vẫn giữ bản đã gửi.`) && actions.deleteResume.mutate(r.id, { onError: fail })}><Trash2 className="mr-1 h-3.5 w-3.5" />Xóa</Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="max-h-[92vh] max-w-5xl overflow-y-auto">
          <DialogHeader><DialogTitle>{editing?.id ? "Chỉnh sửa CV" : "Tạo CV mới"}</DialogTitle><DialogDescription>Nội dung bên trái, bản xem trước bên phải. Dùng “In / Lưu PDF” để xuất file.</DialogDescription></DialogHeader>
          {editing && (
            <div className="grid gap-5 lg:grid-cols-2">
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Tên CV" required><input className={inputClass} value={editing.title} maxLength={120} onChange={(e) => setEditing({ ...editing, title: e.target.value })} /></Field>
                  <Field label="Mẫu"><select className={inputClass} value={editing.template} onChange={(e) => setEditing({ ...editing, template: e.target.value })}><option value="classic">Cổ điển</option><option value="modern">Hiện đại</option><option value="compact">Gọn 1 trang</option></select></Field>
                </div>
                <Field label="Họ và tên"><input className={inputClass} value={editing.data.fullName} onChange={(e) => setEditing({ ...editing, data: { ...editing.data, fullName: e.target.value } })} /></Field>
                <Field label="Chức danh"><input className={inputClass} value={editing.data.headline} onChange={(e) => setEditing({ ...editing, data: { ...editing.data, headline: e.target.value } })} /></Field>
                <Field label="Liên hệ"><input className={inputClass} value={editing.data.contact} onChange={(e) => setEditing({ ...editing, data: { ...editing.data, contact: e.target.value } })} /></Field>
                {SECTIONS.map(([key, label, rows]) => <Field key={key} label={label}><textarea rows={rows} className={inputClass} maxLength={8000} value={editing.data[key]} onChange={(e) => setEditing({ ...editing, data: { ...editing.data, [key]: e.target.value } })} /></Field>)}
              </div>
              <Preview data={editing.data} template={editing.template} />
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => window.print()}><Printer className="mr-1.5 h-4 w-4" />In / Lưu PDF</Button>
            <Button variant="outline" onClick={() => setEditing(null)}>Đóng</Button>
            <Button onClick={save} disabled={actions.createResume.isPending || actions.updateResume.isPending}>Lưu CV</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
