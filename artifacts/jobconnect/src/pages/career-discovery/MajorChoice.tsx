import { useMemo, useState } from "react";
import { Link } from "wouter";
import { ArrowRight, GraduationCap, MapPin } from "lucide-react";
import { useListSchools, getListSchoolsQueryKey } from "@workspace/api-client-react";
import { useEducationPrograms } from "@/hooks/use-education-catalog";
import PublicLayout from "@/components/layout/PublicLayout";
import { DiscoveryFrame, EmptyState, PublishedPreviews, SearchBox, SourceHint } from "./shared";
import { CareerLibrarySection } from "../career-library/CareerLibraryPage";

export default function MajorChoice() {
  const { data: schools = [], isLoading: loadingSchools, isError: schoolError, refetch: refetchSchools } = useListSchools({}, { query: { queryKey: getListSchoolsQueryKey({}) } });
  const [schoolId, setSchoolId] = useState<number>(0);
  const [query, setQuery] = useState("");
  const [activeProgram, setActiveProgram] = useState("");
  const selectedSchool = schools.find(school => school.id === schoolId);
  const { data: programs = [], isLoading: loadingPrograms, isError: programError, error, refetch } = useEducationPrograms(schoolId);
  const filtered = useMemo(() => programs.filter(program => `${program.programName} ${program.programCode} ${program.fieldName || ""}`.toLocaleLowerCase("vi").includes(query.toLocaleLowerCase("vi"))), [programs, query]);
  const currentProgram = programs.find(program => program.programCode === activeProgram);
  const schoolMatchesRecord = (record: { schoolId?: number; schoolName?: string }) => {
    if (!record.schoolId && !record.schoolName) return true;
    if (record.schoolId) return record.schoolId === schoolId;
    return !!selectedSchool && record.schoolName === selectedSchool.name;
  };
  const currentProgramPreview = (record: { metadata: Record<string, string>; schoolId?: number; schoolName?: string }) =>
    schoolMatchesRecord(record) && (!currentProgram || record.metadata.programCode === currentProgram.programCode);
  return <PublicLayout><DiscoveryFrame eyebrow="Tìm ngành học từ dữ liệu thật" title="Chọn ngành bằng những câu hỏi tốt hơn" intro="Tra cứu chương trình đào tạo trong danh mục hiện có của trường. Hãy đối chiếu nội dung học, môi trường và mục tiêu của mình — sở thích không đồng nghĩa đủ điều kiện tuyển sinh.">
    <div className="grid gap-6 lg:grid-cols-[.78fr_1.22fr]">
      <section className="rounded-3xl border border-[#e1e6ed] bg-white p-6">
        <p className="text-xs font-bold uppercase tracking-[.15em] text-[#ba1c36]">Bước 1</p><h2 className="mt-1 text-xl font-bold">Chọn trường để xem danh mục</h2>
        {loadingSchools ? <div className="mt-5 h-12 animate-pulse rounded-xl bg-[#f0f2f5]" /> : schoolError ? <div role="alert" className="mt-4 text-sm text-red-700"><p>Không thể tải danh sách trường.</p><button onClick={() => void refetchSchools()} className="mt-2 font-bold underline">Thử tải lại</button></div> : <label className="mt-5 block"><span className="mb-2 block text-sm font-semibold">Trường học</span><select data-testid="select-major-school" value={schoolId || ""} onChange={e => { setSchoolId(Number(e.target.value)); setQuery(""); setActiveProgram(""); }} className="w-full rounded-xl border border-[#dfe5ec] bg-white px-4 py-3 text-sm outline-none focus:border-[#ba1c36]"><option value="">Chọn trường</option>{schools.map(school => <option key={school.id} value={school.id}>{school.name}</option>)}</select></label>}
        <div className="mt-5 rounded-2xl bg-[#fff7f2] p-4"><p className="text-sm font-bold text-[#854714]">Đừng chỉ chọn theo tên ngành</p><p className="mt-1 text-sm leading-6 text-[#81674f]">Đọc chương trình, xem học phần và hỏi về trải nghiệm học tập. Dữ liệu tuyển sinh/điểm chuẩn không được suy ra từ sở thích.</p></div>
        {selectedSchool && <Link href={`/truong-hoc/${selectedSchool.id}`} className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#ba1c36]">Thông tin trường <ArrowRight className="h-4 w-4" /></Link>}
      </section>
      <section className="rounded-3xl bg-[#172235] p-6 text-white sm:p-8">
        <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#ffc27d]">Bước 2</p><h2 className="mt-1 text-2xl font-bold">{selectedSchool ? selectedSchool.name : "Chương trình đào tạo"}</h2>{selectedSchool && <p className="mt-2 flex items-center gap-1.5 text-sm text-[#bdc8d5]"><MapPin className="h-4 w-4" />{selectedSchool.province || "Địa điểm chưa cập nhật"}</p>}</div><span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white/10 text-[#ffc27d]"><GraduationCap className="h-6 w-6" /></span></div>
        {!schoolId ? <div className="mt-8 rounded-2xl border border-white/15 bg-white/[.06] p-5 text-sm leading-6 text-[#c9d2dd]">Chọn một trường để tải danh mục chương trình. Chưa có chương trình tuyển sinh nào được khẳng định tại bước này.</div> : loadingPrograms ? <div className="mt-6 space-y-2">{[1,2,3].map(i => <div key={i} className="h-20 animate-pulse rounded-xl bg-white/10" />)}</div> : programError ? <div role="alert" className="mt-6 rounded-2xl border border-red-300/30 bg-red-400/10 p-5 text-sm"><p>Không thể tải chương trình: {error instanceof Error ? error.message : "Vui lòng thử lại."}</p><button onClick={() => void refetch()} className="mt-3 font-bold text-[#ffc27d]">Tải lại danh mục</button></div> : programs.length === 0 ? <div className="mt-6 rounded-2xl border border-white/15 bg-white/[.06] p-5 text-sm leading-6 text-[#c9d2dd]">Chưa có dữ liệu chương trình của trường này trong danh mục.</div> : <><div className="mt-6 flex items-center justify-between gap-3"><p className="text-sm text-[#c9d2dd]">{filtered.length} / {programs.length} chương trình</p><span className="text-xs text-[#aeb9c7]">Danh mục thực tế · chưa xác nhận tuyển sinh năm này</span></div><div className="mt-4"><SearchBox value={query} onChange={setQuery} placeholder="Tìm tên ngành, mã ngành..." /></div><div className="mt-4 max-h-[460px] space-y-2 overflow-auto pr-1">{filtered.map(program => <button key={program.id} type="button" onClick={() => setActiveProgram(program.programCode)} data-testid={`card-program-${program.id}`} className={`block w-full rounded-2xl border p-4 text-left transition ${activeProgram === program.programCode ? "border-[#f2a64a] bg-white/10" : "border-white/10 bg-white/[.06] hover:border-white/25"}`}><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-lg font-bold">{program.programName}</p><p className="mt-1 text-xs text-[#bdc8d5]">{program.programCode} · {program.fieldName || "Lĩnh vực chưa cập nhật"} · {program.degreeLevel}</p></div><span className="rounded-full bg-white/10 px-2.5 py-1 text-[10px] text-[#d4dce5]">Danh mục hiện có</span></div></button>)}</div>{filtered.length === 0 && <p className="mt-5 text-sm text-[#c9d2dd]">Không tìm thấy chương trình khớp từ khóa.</p>}</>}
      </section>
    </div>
    <PublishedPreviews kinds={["major-guide", "major", "program"]} title={currentProgram ? `Thông tin tham khảo: ${currentProgram.programName}` : selectedSchool ? `Hướng dẫn đã xuất bản của ${selectedSchool.name}` : "Hướng dẫn chọn ngành đã xuất bản"} filter={currentProgramPreview} />
    <CareerLibrarySection section="major" />
    <SourceHint />
  </DiscoveryFrame></PublicLayout>;
}