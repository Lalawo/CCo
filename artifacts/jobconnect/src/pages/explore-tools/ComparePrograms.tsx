import { useMemo, useState } from "react";
import { useListSchools, getListSchoolsQueryKey } from "@workspace/api-client-react";
import { useEducationPrograms, useEducationUnits, type EducationProgram, type EducationUnit } from "@/hooks/use-education-catalog";
import { usePublishedDesignContent, safeContentUrl, type DesignContentKind, type DesignContentRecord } from "@/lib/design-content";
import { publicationLabel, publicContentQueryState, withPublicationFields } from "@/lib/content-publication";
import { BookOpen, Check, Plus, Search, X } from "lucide-react";
import ExploreFrame, { MissingValue } from "./ExploreFrame";

type School = { id: number; code?: string | null; name: string; province?: string | null };
type CompareMode = "major" | "program";

const missing = <MissingValue />;
const programValue = (value: string | null | undefined) => value?.trim() ? value : missing;

function PreviewSupplement({ kind, selectedSchools, records }: { kind: DesignContentKind; selectedSchools: School[]; records: DesignContentRecord[] }) {
  const candidates = records.filter((record) => !record.schoolId || selectedSchools.some((school) => school.id === record.schoolId));
  const publicCandidates = candidates.map(withPublicationFields);
  const [chosen, setChosen] = useState<string[]>([]);
  const active = publicCandidates.filter((record) => chosen.includes(record.id));
  const toggle = (id: string) => setChosen((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  if (!candidates.length) return null;
  return (
    <section className="mt-6 rounded-2xl border border-[#ead7bd] bg-[#fffaf3] p-4 sm:p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
         <div><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#a45c21]">Nội dung biên tập tham khảo</p><h2 className="mt-1 font-display text-lg font-bold text-[#172235]">Ghi chú bổ sung</h2><p className="mt-1 max-w-2xl text-xs leading-5 text-[#777064]">Có thể gồm nội dung đã duyệt từ máy chủ hoặc bản xem trước cục bộ. Không phải dữ liệu tuyển sinh chính thức.</p></div>
        <span className="rounded-full border border-[#e6cda9] bg-white px-2.5 py-1 text-xs font-semibold text-[#87501d]">{active.length} đã thêm</span>
      </div>
      <div className="mt-4 grid gap-2 sm:grid-cols-2">
        {publicCandidates.map((record) => {
          const isChosen = chosen.includes(record.id);
          return <button key={record.id} type="button" onClick={() => toggle(record.id)} aria-pressed={isChosen} className={`flex items-start gap-3 rounded-xl border p-3 text-left transition ${isChosen ? "border-[#c57b36] bg-white" : "border-[#eee1cf] bg-[#fffdf9] hover:border-[#d6a36a]"}`} data-testid={`button-toggle-preview-${record.id}`}>
            <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border ${isChosen ? "border-[#ba1c36] bg-[#ba1c36] text-white" : "border-[#c6b8a4] text-transparent"}`}><Check className="h-3 w-3" /></span>
            <span className="min-w-0"><span className="block text-sm font-semibold text-[#30394a]">{record.title}</span><span className="mt-1 block text-xs text-[#7b7469]">{record.schoolName || selectedSchools.find((school) => school.id === record.schoolId)?.name || "Chưa gắn trường"}{record.metadata.programCode ? ` · ${record.metadata.programCode}` : ""}</span>{record.summary && <span className="mt-1 block text-xs leading-5 text-[#6b665e]">{record.summary}</span>}</span>
          </button>;
        })}
      </div>
      {active.length > 0 && <div className="mt-4 space-y-2" aria-live="polite">
        {active.map((record) => <article key={record.id} className="rounded-xl border border-[#eee1cf] bg-white p-3">
          <div className="flex items-start justify-between gap-3"><div><span className="text-[10px] font-bold uppercase tracking-wider text-[#a45c21]">{publicationLabel(record, "editorial")}</span><h3 className="mt-1 text-sm font-bold text-[#30394a]">{record.title}</h3></div><button aria-label={`Bỏ ghi chú ${record.title}`} onClick={() => toggle(record.id)} className="rounded-md p-1 text-[#78808a] hover:bg-[#f8edef] hover:text-[#ba1c36]" data-testid={`button-remove-preview-${record.id}`}><X className="h-4 w-4" /></button></div>
          {record.body && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-[#596273]">{record.body}</p>}
          {record.sourceUrl && safeContentUrl(record.sourceUrl) && <a href={safeContentUrl(record.sourceUrl)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs font-semibold text-[#a45c21] underline">Mở nguồn đã nhập</a>}
          <p className="mt-2 text-xs leading-5 text-[#788292]">{record.origin === "shared" ? "Ghi chú biên tập đã duyệt để tham khảo; không phải dữ liệu chính thức của trường." : "Bản xem trước cục bộ trong môi trường phát triển; chưa được xác minh."}</p>
        </article>)}
      </div>}
      <span className="sr-only">{kind === "major" ? "Nội dung ngành học" : "Nội dung chương trình"}</span>
    </section>
  );
}

function CompareProgramExplorer({ mode }: { mode: CompareMode }) {
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<School[]>([]);
  const schoolParams = {};
  const schoolQuery = useListSchools(schoolParams, { query: { queryKey: getListSchoolsQueryKey(schoolParams) } });
  const schools = (schoolQuery.data ?? []) as School[];
  const options = schools.filter((school) => !selected.some((item) => item.id === school.id) && (!search || `${school.name} ${school.code ?? ""} ${school.province ?? ""}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")))).slice(0, 35);

  const resultOne = useEducationPrograms(selected[0]?.id ?? 0);
  const resultTwo = useEducationPrograms(selected[1]?.id ?? 0);
  const resultThree = useEducationPrograms(selected[2]?.id ?? 0);
  const results = [resultOne, resultTwo, resultThree];
  const unitsOne = useEducationUnits(selected[0]?.id ?? 0);
  const unitsTwo = useEducationUnits(selected[1]?.id ?? 0);
  const unitsThree = useEducationUnits(selected[2]?.id ?? 0);
  const unitResults = [unitsOne, unitsTwo, unitsThree];
  const units = unitResults.map((result) => result.data ?? []);
  const programs = results.map((result) => result.data ?? []);
  const isLoading = results.some((result, index) => !!selected[index] && result.isLoading);
  const failure = results.find((result, index) => !!selected[index] && result.isError);
  const kind: DesignContentKind = mode === "major" ? "major" : "program";
  const previewContent = usePublishedDesignContent(kind);
  const publicationState = publicContentQueryState(previewContent);
  const title = mode === "major" ? "So sánh ngành học" : "So sánh chương trình đào tạo";
  const description = mode === "major"
    ? "Đối chiếu lĩnh vực đào tạo thực tế giữa các trường. Ngành được nhóm theo tên lĩnh vực; mã ngành vẫn hiển thị riêng để giữ đúng khác biệt."
    : "Xem các mã chương trình và đơn vị đào tạo đang được công khai từ danh mục. Không tự thêm học phí, điều kiện hay điểm xét tuyển.";
  const keys = useMemo(() => {
    const values = programs.flatMap((items) => items.map((item) => mode === "major" ? item.fieldName?.trim() : item.programCode?.trim())).filter((value): value is string => !!value);
    return [...new Set(values)].sort((a, b) => a.localeCompare(b, "vi"));
  }, [mode, programs]);
  const removeSchool = (id: number) => setSelected((current) => current.filter((item) => item.id !== id));
  const addSchool = (school: School) => setSelected((current) => current.length < 3 ? [...current, school] : current);

  return (
    <ExploreFrame tool={mode === "major" ? "majors" : "programs"} eyebrow="Danh mục giáo dục" title={title} description={description}>
      <section className="rounded-2xl border border-[#e2e6ec] bg-white p-4 shadow-[0_8px_25px_-22px_rgba(23,34,53,.35)] sm:p-5">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div><h2 className="font-display text-lg font-bold text-[#172235]">Trường cần đối chiếu</h2><p className="mt-1 text-xs text-[#737d8c]">Chọn tối đa 3 trường · {selected.length}/3</p></div>
          <label className="relative block w-full md:max-w-sm"><Search className="absolute left-3 top-3 h-4 w-4 text-[#8a93a1]" /><input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm trường theo tên hoặc tỉnh" className="h-10 w-full rounded-lg border border-[#dfe3e9] bg-[#fbfcfd] pl-9 pr-3 text-sm outline-none focus:border-[#ba1c36]" data-testid="input-search-program-schools" /></label>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {selected.map((school) => <span key={school.id} className="inline-flex items-center gap-2 rounded-lg border border-[#e1e5eb] bg-[#f8f9fb] px-3 py-2 text-xs font-semibold text-[#39445a]">{school.name}<button onClick={() => removeSchool(school.id)} aria-label={`Bỏ ${school.name}`} className="rounded p-0.5 text-[#818b99] hover:bg-[#f9edf0] hover:text-[#ba1c36]" data-testid={`button-remove-program-school-${school.id}`}><X className="h-3.5 w-3.5" /></button></span>)}
          {!selected.length && <span className="text-sm text-[#8a93a1]">Chưa chọn trường.</span>}
        </div>
        <div className="mt-3 flex flex-wrap gap-2">
          {schoolQuery.isLoading ? <span className="text-xs text-[#838d9c]">Đang tải danh mục trường…</span> : schoolQuery.isError ? <div role="alert" className="flex items-center gap-3 text-sm text-[#a12d40]">Không tải được trường.<button onClick={() => schoolQuery.refetch()} className="underline" data-testid="button-retry-program-schools">Thử lại</button></div> : options.slice(0, 10).map((school) => <button key={school.id} type="button" disabled={selected.length >= 3} onClick={() => addSchool(school)} className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#d3d9e2] px-3 py-1.5 text-xs font-medium text-[#566174] hover:border-[#ba1c36] hover:text-[#ba1c36] disabled:opacity-40" data-testid={`button-add-program-school-${school.id}`}><Plus className="h-3 w-3" />{school.name}</button>)}
          {!schoolQuery.isLoading && !schoolQuery.isError && search && options.length === 0 && <p className="text-xs text-[#7d8795]">Không tìm thấy trường chưa được chọn.</p>}
        </div>
      </section>
      <section className="mt-5 overflow-hidden rounded-2xl border border-[#e2e6ec] bg-white shadow-[0_8px_25px_-22px_rgba(23,34,53,.35)]">
        <div className="flex items-center justify-between border-b border-[#e9ecf1] px-4 py-4 sm:px-5"><div><h2 className="font-display text-lg font-bold text-[#172235]">{mode === "major" ? "Các lĩnh vực đào tạo" : "Các mã chương trình"}</h2><p className="mt-1 text-xs text-[#737d8c]">{mode === "major" ? "Lĩnh vực nhóm từ fieldName; programCode không bị gộp mất." : "Mã chương trình là định danh; không phải tên ngành."}</p></div><BookOpen className="h-5 w-5 text-[#ba1c36]" /></div>
        {!selected.length ? <div className="px-5 py-14 text-center"><BookOpen className="mx-auto h-8 w-8 text-[#a8b0bc]" /><p className="mt-3 text-sm font-semibold text-[#39445a]">Chọn trường để tải danh mục chương trình</p><p className="mt-1 text-xs text-[#818b99]">Danh sách sẽ chỉ phản ánh các bản ghi thực tế sẵn có.</p></div>
          : isLoading ? <div className="space-y-2 p-4" aria-label="Đang tải chương trình">{[1, 2, 3].map((n) => <div key={n} className="h-12 animate-pulse rounded-lg bg-[#f0f2f5]" />)}</div>
          : failure ? <div role="alert" className="flex items-center justify-between gap-3 p-5 text-sm text-[#a12d40]"><span>Không thể tải chương trình cho {selected[results.indexOf(failure)]?.name}.</span><button onClick={() => failure.refetch()} className="rounded-md border border-[#efc6cd] px-3 py-1.5 text-xs font-semibold" data-testid="button-retry-programs">Thử lại</button></div>
          : !keys.length ? <div className="px-5 py-14 text-center"><p className="font-semibold text-[#39445a]">Chưa có dữ liệu đối chiếu</p><p className="mt-1 text-sm text-[#818b99]">Không có {mode === "major" ? "fieldName" : "programCode"} trong các bản ghi chương trình của trường đã chọn.</p></div>
          : <div className="overflow-x-auto"><table className="w-full min-w-[570px] border-collapse text-left text-sm">
            <thead><tr className="bg-[#fafbfc]"><th className="w-44 border-b border-[#e8ebf0] px-4 py-3 text-[11px] uppercase tracking-wider text-[#818b99]">{mode === "major" ? "Lĩnh vực (fieldName)" : "Mã chương trình"}</th>{selected.map((school) => <th key={school.id} className="border-b border-[#e8ebf0] px-4 py-3 text-xs font-bold text-[#354156]">{school.name}<span className="mt-1 block font-normal text-[#838d9c]">{school.province || "Tỉnh chưa rõ"}</span></th>)}</tr></thead>
            <tbody>{keys.map((key) => <tr key={key} className="border-b border-[#edf0f3] last:border-0"><th className="px-4 py-3 align-top text-sm font-bold text-[#273348]">{key}</th>{selected.map((school, schoolIndex) => {
              const matching = programs[schoolIndex].filter((program) => (mode === "major" ? program.fieldName?.trim() === key : program.programCode?.trim() === key));
              return <td key={school.id} className="min-w-[190px] px-4 py-3 align-top">{matching.length ? <div className="space-y-3">{matching.map((program) => <ProgramCell key={program.id} program={program} units={units[schoolIndex]} />)}</div> : <span className="text-xs text-[#9aa2ad]">Không có bản ghi trong danh mục</span>}</td>;
            })}</tr>)}</tbody>
          </table></div>}
        <p className="border-t border-[#e9ecf1] bg-[#fafbfc] px-4 py-3 text-xs leading-5 text-[#788292]">Tên chương trình, mã và đơn vị hiển thị theo danh mục công khai. Không suy ra học phí, điều kiện tuyển sinh, chỉ tiêu hoặc điểm chuẩn.</p>
      </section>
      {publicationState.loading && <p role="status" className="mt-4 rounded-lg border border-[#dfe3e9] bg-white px-4 py-3 text-xs text-[#606a7a]">Đang tải ghi chú đã xuất bản…</p>}
      {publicationState.error && <p role="alert" className="mt-4 rounded-lg border border-[#efdfc7] bg-[#fff9f0] px-4 py-3 text-xs text-[#795a34]">{publicationState.error}{publicationState.retry && <button type="button" onClick={publicationState.retry} className="ml-2 font-bold underline">Thử tải lại</button>}</p>}
      {!publicationState.loading && <PreviewSupplement kind={kind} selectedSchools={selected} records={previewContent.records} />}
    </ExploreFrame>
  );
}

export default function CompareMajorsPage() {
  return <CompareProgramExplorer mode="major" />;
}

export function CompareProgramsPage() {
  return <CompareProgramExplorer mode="program" />;
}

function ProgramCell({ program, units }: { program: EducationProgram; units: EducationUnit[] }) {
  const unit = units.find((item) => item.id === program.unitId);
  return <div className="rounded-lg border border-[#e8ebf0] bg-white p-3">
    <p className="text-sm font-semibold leading-5 text-[#30394a]">{program.programName || "Chưa có tên chương trình"}</p>
    <dl className="mt-2 space-y-1.5 text-xs">
      <div className="flex justify-between gap-3"><dt className="text-[#818b99]">Mã</dt><dd className="text-right font-medium text-[#495568]">{programValue(program.programCode)}</dd></div>
      <div className="flex justify-between gap-3"><dt className="text-[#818b99]">Bậc</dt><dd className="text-right text-[#495568]">{programValue(program.degreeLevel)}</dd></div>
      <div className="flex justify-between gap-3"><dt className="text-[#818b99]">Đơn vị</dt><dd className="text-right text-[#495568]">{unit ? `${unit.unitName} · ${unit.unitType}` : program.unitId ? `Mã đơn vị ${program.unitId} · Chưa có tên đơn vị` : missing}</dd></div>
      <div className="flex justify-between gap-3"><dt className="text-[#818b99]">Trạng thái</dt><dd className="text-right text-[#495568]">{programValue(program.status)}</dd></div>
    </dl>
  </div>;
}