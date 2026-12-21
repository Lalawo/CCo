import { useMemo, useState } from "react";
import { Check, Circle, RotateCcw } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { useJobIndustries } from "@/hooks/use-job-industries";
import { usePublishedDesignContent } from "@/lib/design-content";
import { publicationLabel, publicContentQueryState, withPublicationFields } from "@/lib/content-publication";
import { DiscoveryFrame, isApprovedPublishedRecord, PublishedPreviews, SourceHint } from "./shared";
import { CareerLibrarySection } from "../career-library/CareerLibraryPage";

const generalSteps = [
  "Viết ra điều mình tò mò, thích làm và muốn đóng góp.",
  "Chọn hai lĩnh vực để tìm hiểu bằng nguồn đáng tin cậy.",
  "Đọc mô tả chương trình học và kỹ năng nền tảng cần có.",
  "Trao đổi với giáo viên, cố vấn học tập hoặc người làm nghề.",
  "Thử một dự án nhỏ, hoạt động ngoại khóa hoặc trải nghiệm phù hợp.",
  "Ghi lại điều đã học và cập nhật lựa chọn tiếp theo.",
];

export default function CareerPath() {
  const { data: industries = [], isLoading, isError, error } = useJobIndustries();
  const [slug, setSlug] = useState("");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const guidesQuery = usePublishedDesignContent(["career-path", "industry-guide"]);
  const publicationState = publicContentQueryState(guidesQuery);
  const guides = guidesQuery.records.filter(isApprovedPublishedRecord).map(withPublicationFields);
  const industry = industries.find(item => item.slug === slug);
  const customPath = useMemo(() => guides.find(record => record.kind === "career-path" && record.metadata.contentType !== "article" && record.metadata.careerSection !== "opportunity" && (!slug || record.metadata.industrySlug === slug)), [guides, slug]);
  const guideSteps = useMemo(() => {
    if (!customPath?.metadata.steps) return null;
    try {
      const parsed: unknown = JSON.parse(customPath.metadata.steps);
      return Array.isArray(parsed) && parsed.every(step => typeof step === "string" && step.trim()) ? parsed as string[] : null;
    } catch { return null; }
  }, [customPath]);
  const steps = guideSteps?.length ? guideSteps : generalSteps;
  const toggle = (id: string) => setChecked(previous => ({ ...previous, [id]: !previous[id] }));
  const doneCount = steps.filter((_, index) => checked[String(index)]).length;
  return <PublicLayout><DiscoveryFrame eyebrow="Từ ý tưởng đến bước tiếp theo" title="Lộ trình của bạn, từng bước một" intro="Chọn một ngành trong danh mục, sau đó xây dựng kế hoạch tự khám phá. Đây là checklist học tập và định hướng chung, không phải lộ trình đảm bảo có việc làm hay mức thu nhập.">
    <div className="grid gap-6 lg:grid-cols-[.7fr_1.3fr]">
      <section className="rounded-3xl border border-[#e1e6ed] bg-white p-6">
        <p className="text-xs font-bold uppercase tracking-[.15em] text-[#ba1c36]">Điểm xuất phát</p><h2 className="mt-1 text-xl font-bold">Chọn lĩnh vực quan tâm</h2>
         {isLoading ? <div className="mt-5 h-12 animate-pulse rounded-xl bg-[#f0f2f5]" /> : isError ? <p role="alert" className="mt-4 text-sm text-red-700">Không tải được danh mục ngành nghề: {error instanceof Error ? error.message : "Vui lòng thử lại."}</p> : <select data-testid="select-path-industry" value={slug} onChange={e => { setSlug(e.target.value); setChecked({}); }} className="mt-5 w-full rounded-xl border border-[#dfe5ec] bg-white px-4 py-3 text-sm outline-none focus:border-[#ba1c36]"><option value="">Lộ trình khám phá chung</option>{industries.filter(i => i.active).map(item => <option key={item.slug} value={item.slug}>{item.label}</option>)}</select>}
        <div className="mt-5 rounded-2xl bg-[#f1f5f8] p-4"><p className="text-sm font-bold">Bạn không cần có ngay câu trả lời cuối cùng.</p><p className="mt-1 text-sm leading-6 text-[#677589]">Chia lựa chọn thành những bước nhỏ có thể kiểm chứng và thay đổi theo trải nghiệm.</p></div>
        {industry && <div className="mt-5 rounded-2xl border border-[#f1d8bb] bg-[#fff8ef] p-4"><span className="text-xs font-bold uppercase tracking-wide text-[#a85a19]">Lĩnh vực tham khảo</span><p className="mt-1 text-lg font-bold">{industry.label}</p><p className="mt-1 text-xs text-[#806b55]">Danh mục có {industry.count} tin ghi nhận; không phải dự báo tuyển dụng.</p></div>}
        <button onClick={() => setChecked({})} data-testid="button-reset-path" className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#627084] hover:text-[#ba1c36]"><RotateCcw className="h-4 w-4" /> Bỏ dấu hoàn thành</button>
      </section>
      <section className="rounded-3xl bg-[#172235] p-6 text-white sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#ffc27d]">Kế hoạch cá nhân</p><h2 className="mt-1 text-2xl font-bold">{industry ? `Khám phá ${industry.label}` : "Khám phá học tập & nghề nghiệp"}</h2>{customPath && <p className="mt-2 text-xs text-[#c4cfdb]">{publicationLabel(customPath, "editorial")}: {customPath.title}</p>}</div><span className="rounded-full bg-white/10 px-3 py-1.5 text-xs font-semibold">{doneCount} / {steps.length} hoàn tất</span></div>
        <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/10"><div className="h-full rounded-full bg-[#f2a64a] transition-all" style={{ width: `${(doneCount / steps.length) * 100}%` }} /></div>
        {publicationState.loading && <p role="status" className="mt-4 rounded-lg bg-white/10 p-3 text-xs text-[#d5dce5]">Đang tải tài liệu tham khảo đã xuất bản; checklist chung vẫn dùng được.</p>}
        {publicationState.error && <p role="alert" className="mt-4 rounded-lg border border-amber-200/30 bg-amber-100/10 p-3 text-xs text-[#f7dba9]">{publicationState.error}{publicationState.retry && <button type="button" onClick={publicationState.retry} className="ml-2 underline">Thử tải lại</button>}</p>}
        {customPath?.summary && <p className="mt-4 text-sm leading-6 text-[#c9d2dd]">{customPath.summary}</p>}
        <ol className="mt-5 space-y-2">{steps.map((step, index) => <li key={`${step}-${index}`}><label className={`flex cursor-pointer gap-4 rounded-2xl border p-4 transition ${checked[String(index)] ? "border-[#f2a64a]/60 bg-[#f2a64a]/10" : "border-white/10 bg-white/[.04] hover:bg-white/[.08]"}`}><input type="checkbox" data-testid={`checkbox-path-step-${index + 1}`} checked={!!checked[String(index)]} onChange={() => toggle(String(index))} className="sr-only" />{checked[String(index)] ? <Check className="mt-0.5 h-5 w-5 shrink-0 text-[#ffc27d]" /> : <Circle className="mt-0.5 h-5 w-5 shrink-0 text-[#aeb9c7]" />}<span><span className="text-[10px] font-bold uppercase tracking-[.12em] text-[#ffc27d]">Bước {index + 1}</span><span className={`mt-1 block text-sm leading-6 ${checked[String(index)] ? "text-[#d8dfe7] line-through" : "text-white"}`}>{step}</span></span></label></li>)}</ol>
        {doneCount === steps.length && <p className="mt-4 rounded-xl bg-[#1d7058]/35 p-4 text-sm font-semibold text-[#c5f3df]" data-testid="status-path-complete">Bạn đã hoàn thành kế hoạch mẫu. Hãy chọn một việc nhỏ để thực hiện tiếp theo.</p>}
      </section>
    </div>
    <PublishedPreviews kinds={["career-path", "industry-guide"]} title="Lộ trình và hướng dẫn ngành nghề đã xuất bản" filter={record => record.metadata.contentType !== "article" && record.metadata.careerSection !== "opportunity" && (!slug || record.metadata.industrySlug === slug)} />
    <CareerLibrarySection section="roadmap" />
    <SourceHint />
  </DiscoveryFrame></PublicLayout>;
}