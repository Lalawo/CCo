import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, CircleAlert, ExternalLink } from "lucide-react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import AdmissionCycleView, { ApplyCard } from "@/components/admissions/AdmissionCycleView";
import { SCHOOL_ADMIN_ROUTES } from "@/components/layout/school-admin-navigation";
import { ErrorNote, Spinner } from "@/recruitment/shared";
import { asPublicCycle, publishedOnly, useEditorActions, useEditorCycle, useEditorPrograms, useEditorScores, type EditorPayload } from "@/recruitment/admission-editor";
import { InfoStep, ScheduleStep } from "./InfoStep";
import MethodsStep from "./MethodsStep";
import QuotaStep from "./QuotaStep";
import ScoreGrid from "./ScoreGrid";
import { primary } from "./ui";

export const STEPS = [
  { key: "thong-tin", label: "Thông tin chung" }, { key: "phuong-thuc", label: "Phương thức" }, { key: "nganh", label: "Ngành và chỉ tiêu" },
  { key: "lich", label: "Lịch và hồ sơ" }, { key: "diem", label: "Điểm sàn, điểm chuẩn" }, { key: "cong-bo", label: "Xem trước và công bố" },
] as const;
export type StepKey = (typeof STEPS)[number]["key"];

/** Bàn làm việc của một đợt. Bước đã mở vẫn nằm trong trang để chữ đang gõ dở không mất khi đổi bước. */
export default function Workspace({ schoolId, cycleId, step, onStep }: { schoolId: number; cycleId: string; step: StepKey; onStep: (step: StepKey) => void }) {
  const query = useEditorCycle(schoolId, cycleId);
  const [dirty, setDirty] = useState<Partial<Record<StepKey, boolean>>>({});
  const [opened, setOpened] = useState<Set<StepKey>>(new Set([step]));
  useEffect(() => { setOpened((s) => new Set([...s, step])); window.scrollTo({ top: 0 }); }, [step]);
  const anyDirty = Object.values(dirty).some(Boolean);
  useEffect(() => {
    if (!anyDirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [anyDirty]);
  if (query.isLoading) return <Spinner />;
  if (!query.data) return <ErrorNote error={query.error} onRetry={() => void query.refetch()} />;
  const data = query.data;
  const { cycle } = data;
  const d = cycle.details;
  const done: Record<StepKey, boolean> = {
    "thong-tin": !!cycle.startDate && !!cycle.endDate && !!d.audience && !!(d.hotline || d.email), "phuong-thuc": data.methods.length > 0, nganh: data.quotas.some((q) => (q.quota ?? 0) > 0),
    lich: !!d.milestones?.some((m) => m.date) && !!d.documents?.length, diem: false, "cong-bo": cycle.isPublic,
  };
  const next = () => onStep(STEPS[Math.min(STEPS.findIndex((s) => s.key === step) + 1, STEPS.length - 1)]!.key);
  const props = (key: StepKey) => ({ schoolId, data, onDirty: (v: boolean) => setDirty((s) => (s[key] === v ? s : { ...s, [key]: v })), onNext: next });
  const pane = (key: StepKey, node: React.ReactNode) => opened.has(key) && <div key={key} hidden={step !== key}>{node}</div>;
  return (
    <div>
      <Link href={SCHOOL_ADMIN_ROUTES.admissions} className="inline-flex items-center gap-1.5 text-sm font-medium text-[#667085] hover:text-[#bd1e46]"><ArrowLeft className="h-4 w-4" />Các đợt tuyển sinh</Link>
      <div className="mb-4 mt-2 flex flex-wrap items-center gap-3">
        <h1 className="text-xl font-extrabold text-[#141d2f]">{cycle.cycleName}</h1>
        <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${cycle.isPublic ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>{cycle.isPublic ? "Đang công bố" : "Bản nháp"}</span>
        {cycle.isPublic && <a href={`/tuyen-sinh/${schoolId}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-[#bd1e46] hover:underline">Xem trang công khai<ExternalLink className="h-3.5 w-3.5" /></a>}
      </div>
      {cycle.isPublic && step !== "cong-bo" && <p className="mb-4 text-sm text-[#667085]">Đợt đang công bố nên thay đổi hiện ra ngoài ngay khi lưu.</p>}
      <nav aria-label="Các bước" className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-[#e6e8ed] bg-white p-1.5 [scrollbar-width:none]">
        {STEPS.map((s, i) => (
          <button key={s.key} type="button" aria-current={step === s.key ? "step" : undefined} onClick={() => onStep(s.key)} className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold ${step === s.key ? "bg-[#141d2f] text-white" : "text-[#475467] hover:bg-[#f6f7f9]"}`}>
            {done[s.key] ? <CheckCircle2 className={`h-4 w-4 ${step === s.key ? "text-white" : "text-emerald-600"}`} aria-label="Đã đủ" /> : <span className={`flex h-5 w-5 items-center justify-center rounded-full text-xs ${step === s.key ? "bg-white/20" : "bg-[#eef0f3]"}`}>{i + 1}</span>}
            {s.label}{dirty[s.key] && <span className="h-2 w-2 rounded-full bg-amber-500" title="Chưa lưu"><span className="sr-only">Chưa lưu</span></span>}
          </button>
        ))}
      </nav>
      {pane("thong-tin", <InfoStep {...props("thong-tin")} />)}
      {pane("phuong-thuc", <MethodsStep {...props("phuong-thuc")} />)}
      {pane("nganh", <QuotaStep {...props("nganh")} />)}
      {pane("lich", <ScheduleStep {...props("lich")} />)}
      {pane("diem", <ScoreGrid schoolId={schoolId} year={cycle.admissionYear > new Date().getFullYear() ? cycle.admissionYear - 1 : cycle.admissionYear} methods={data.methods} cycle={cycle} onDirty={props("diem").onDirty} />)}
      {step === "cong-bo" && <PublishStep schoolId={schoolId} data={data} unsaved={STEPS.filter((s) => dirty[s.key]).map((s) => s.label)} />}
    </div>
  );
}

function PublishStep({ schoolId, data, unsaved }: { schoolId: number; data: EditorPayload; unsaved: string[] }) {
  const programs = useEditorPrograms(schoolId);
  const scores = useEditorScores(schoolId);
  const { publish } = useEditorActions(schoolId);
  const { toast } = useToast();
  const live = data.cycle.isPublic;
  const d = data.cycle.details;
  const tips = [
    !data.cycle.applyUrl && "trang đăng ký xét tuyển", !d.intro && "giới thiệu", !d.highlights?.length && "điểm nổi bật", !d.scholarships && "học bổng", !d.milestones?.some((m) => m.date) && "ngày của các mốc lịch",
    !data.quotas.some((q) => q.tuitionAmount != null) && "học phí", !d.faqs?.length && "câu hỏi thường gặp",
  ].filter(Boolean);
  const run = () => publish.mutate({ id: data.cycle.id, publish: !live }, {
    onSuccess: () => toast({ title: live ? "Đã gỡ khỏi trang công khai" : "Đã công bố đợt tuyển sinh", description: live ? "Nội dung vẫn còn, bạn công bố lại lúc nào cũng được." : "Thí sinh xem được ngay trên trang tuyển sinh." }),
    onError: (e) => toast({ title: "Chưa công bố được", description: e.message, variant: "destructive" }),
  });
  const cycle = asPublicCycle(data, programs.data ?? []);
  return (
    <div className="space-y-4">
      <section className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-[#e6e8ed] bg-white p-5">
        <div className="min-w-0 flex-1 space-y-2 text-sm">
          <h2 className="text-base font-bold text-[#141d2f]">{live ? "Đợt đang hiện trên trang công khai" : data.issues.length ? `Còn ${data.issues.length} mục cần hoàn thành` : "Đủ điều kiện công bố"}</h2>
          {data.issues.map((i) => <p key={i} className="flex gap-2 text-[#1d2939]"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#bd1e46]" />{i}</p>)}
          {unsaved.length > 0 && <p className="text-amber-800">Chưa lưu ở bước: {unsaved.join(", ")}. Bản xem trước chỉ gồm phần đã lưu.</p>}
          {tips.length > 0 && <p className="text-[#667085]">Nên bổ sung để thí sinh dễ quyết định: {tips.join(", ")}.</p>}
        </div>
        <Button type="button" variant={live ? "outline" : "default"} className={live ? "" : primary} disabled={publish.isPending || programs.isLoading || (!live && data.issues.length > 0)} onClick={run}>{live ? "Gỡ khỏi trang công khai" : "Công bố đợt tuyển sinh"}</Button>
      </section>
      <p className="px-1 text-sm font-medium text-[#667085]">Bản xem trước, giống trang thí sinh sẽ thấy</p>
      <div className="grid gap-4 rounded-3xl bg-[#eef0f3] p-3 sm:p-5 xl:grid-cols-[1fr_300px]">
        <div className="min-w-0"><AdmissionCycleView cycle={cycle} scores={publishedOnly(scores.data?.rows ?? [])} /></div>
        <aside className="order-first xl:order-none"><ApplyCard cycle={cycle} /></aside>
      </div>
    </div>
  );
}
