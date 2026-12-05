import { useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link } from "wouter";
import { useListSchools, getListSchoolsQueryKey } from "@workspace/api-client-react";
import { ArrowDownUp, ArrowRight, BookOpen, CalendarDays, ChevronRight, ExternalLink, Filter, GraduationCap, Info, Search, Sparkles, X } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { usePublishedDesignContent, safeContentUrl, type DesignContentKind, type DesignContentRecord } from "@/lib/design-content";
import { contentOrigin, isVerifiedSharedContent, publicationLabel, publicContentQueryState, withPublicationFields, type PublishedContentRecord } from "@/lib/content-publication";
import { useEducationCycles, useEducationMethods, useEducationPrograms, useEducationQuotas } from "@/hooks/use-education-catalog";

export type DiscoveryMode = "majors" | "programs" | "methods" | "combinations" | "quotas" | "calendar" | "scholarships" | "conversion" | "news";

const CONFIG: Record<DiscoveryMode, { title: string; eyebrow: string; description: string; kind: DesignContentKind; icon: typeof GraduationCap; action: string }> = {
  majors: { title: "Tìm ngành học phù hợp", eyebrow: "Bản đồ lựa chọn", description: "Khám phá lĩnh vực đào tạo theo tên ngành, trường và thông tin chương trình hiện có.", kind: "major", icon: GraduationCap, action: "Xem thông tin ngành" },
  programs: { title: "Chương trình đào tạo", eyebrow: "Học gì, ở đâu?", description: "Tra cứu chương trình và bậc đào tạo trong danh mục trường học; dữ liệu có thể chưa đầy đủ.", kind: "program", icon: BookOpen, action: "Xem chương trình" },
  methods: { title: "Phương thức tuyển sinh", eyebrow: "Hiểu cách xét tuyển", description: "Xem các phương thức gắn với chu kỳ và trường đã có dữ liệu. Không suy diễn phương thức cho năm mới.", kind: "method", icon: ArrowDownUp, action: "Chi tiết phương thức" },
  combinations: { title: "Tổ hợp xét tuyển", eyebrow: "Môn học · mã tổ hợp", description: "Mã môn dưới đây là tài liệu tham khảo chung. Chỉ thông tin gắn trường/năm mới thể hiện việc trường có sử dụng.", kind: "combination", icon: Filter, action: "Chi tiết tổ hợp" },
  quotas: { title: "Chỉ tiêu tuyển sinh", eyebrow: "Theo trường và chu kỳ", description: "Chỉ hiển thị chỉ tiêu có trong danh mục hoặc nội dung đã xuất bản; ô trống không có nghĩa trường không tuyển.", kind: "quota", icon: GraduationCap, action: "Xem chi tiết" },
  calendar: { title: "Lịch tuyển sinh", eyebrow: "Các mốc cần nhớ", description: "Sắp xếp mốc thời gian từ gần đến xa. Nội dung đã duyệt hoặc bản xem trước được gắn nhãn theo nguồn; hãy kiểm tra thông báo chính thức.", kind: "calendar", icon: CalendarDays, action: "Xem mốc lịch" },
  scholarships: { title: "Học bổng", eyebrow: "Cơ hội hỗ trợ học tập", description: "Tra cứu nội dung đã xuất bản với trạng thái và nguồn riêng. Luôn đối chiếu điều kiện, hạn nộp và thông báo chính thức của đơn vị cấp học bổng.", kind: "scholarship", icon: Sparkles, action: "Xem điều kiện" },
  conversion: { title: "Quy đổi điểm", eyebrow: "Chỉ tra bảng có nguồn", description: "Tra cứu chính xác theo bảng quy đổi đã nhập cho đúng trường và năm. Không nội suy, không dùng công thức chung.", kind: "conversion", icon: ArrowDownUp, action: "Tra cứu điểm" },
  news: { title: "Tin tuyển sinh", eyebrow: "Cập nhật từ nội dung công khai", description: "Tìm và đọc thông tin tuyển sinh đã được biên tập. Bản thiết kế không thay thế thông báo của nhà trường.", kind: "news", icon: BookOpen, action: "Đọc tin" },
};
const SUBJECTS = [
  { code: "A00", subjects: "Toán · Vật lí · Hóa học" }, { code: "A01", subjects: "Toán · Vật lí · Tiếng Anh" },
  { code: "B00", subjects: "Toán · Hóa học · Sinh học" }, { code: "C00", subjects: "Ngữ văn · Lịch sử · Địa lí" },
  { code: "D01", subjects: "Toán · Ngữ văn · Tiếng Anh" },
];
const inputClass = "w-full rounded-xl border border-[#dfe3e9] bg-white px-3.5 py-2.5 text-sm text-[#172235] outline-none transition focus:border-[#ba1c36] focus:ring-2 focus:ring-[#ba1c36]/10";
const CATALOG_MODES: DiscoveryMode[] = ["majors", "programs", "methods", "quotas"];

type ScorePoint = { from: number; to: number };
type MappingCheck = { points: ScorePoint[]; reason?: string };
function mappingFingerprint(record: PublishedContentRecord) {
  return JSON.stringify({ kind: record.kind, title: record.title, summary: record.summary, body: record.body, status: record.status, schoolId: record.schoolId, schoolName: record.schoolName, year: record.year, sourceUrl: record.sourceUrl, metadata: record.metadata, tags: record.tags, updatedAt: record.updatedAt, origin: record.origin, version: record.version, reviewStatus: record.reviewStatus, verificationStatus: record.verificationStatus, sourceDate: record.sourceDate, sourceLevel: record.sourceLevel, evidence: record.evidence, reviewedAt: record.reviewedAt });
}
function mappingSetFingerprint(records: PublishedContentRecord[], schoolId: number, year: number) {
  return JSON.stringify(records.filter((record) => record.kind === "conversion" && record.schoolId === schoolId && record.year === year).map(mappingFingerprint).sort());
}

function dateLabel(value?: string) {
  if (!value) return "Chưa có dữ liệu";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : new Intl.DateTimeFormat("vi-VN", { day: "2-digit", month: "2-digit", year: "numeric" }).format(date);
}
function recordDate(r: DesignContentRecord) { return r.metadata.startsAt || r.metadata.deadline || r.metadata.date || ""; }
function checkMapping(record: DesignContentRecord): MappingCheck {
  if (!Number.isSafeInteger(record.schoolId) || !record.schoolId || !Number.isSafeInteger(record.year) || !record.year) return { points: [], reason: "Thiếu trường hoặc năm tuyển sinh." };
  if (!safeContentUrl(record.sourceUrl)) return { points: [], reason: "Thiếu nguồn http(s) hợp lệ." };
  const scaleFrom = Number(record.metadata.scaleFrom);
  const scaleTo = Number(record.metadata.scaleTo);
  if (!Number.isFinite(scaleFrom) || scaleFrom <= 0 || !Number.isFinite(scaleTo) || scaleTo <= 0) return { points: [], reason: "Thang điểm phải là số hữu hạn lớn hơn 0." };
  let raw: unknown;
  try { raw = JSON.parse(record.metadata.points || ""); } catch { return { points: [], reason: "Danh sách điểm không phải JSON hợp lệ." }; }
  if (!Array.isArray(raw) || raw.length === 0) return { points: [], reason: "Bảng phải có ít nhất một cặp điểm." };
  const seen = new Set<number>();
  const points: ScorePoint[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object" || Array.isArray(item)) return { points: [], reason: "Mỗi dòng cần có điểm đầu vào và điểm quy đổi dạng số." };
    const candidate = item as Record<string, unknown>;
    if (typeof candidate.from !== "number" || typeof candidate.to !== "number" || !Number.isFinite(candidate.from) || !Number.isFinite(candidate.to) || candidate.from < 0 || candidate.to < 0) return { points: [], reason: "Bảng có điểm không hữu hạn hoặc nhỏ hơn 0." };
    if (seen.has(candidate.from)) return { points: [], reason: `Điểm đầu vào ${candidate.from} bị lặp; bảng không được dùng.` };
    seen.add(candidate.from);
    points.push({ from: candidate.from, to: candidate.to });
  }
  return { points };
}
function useCatalog(schoolId: number, year: number) {
  const cyclesQuery = useEducationCycles(schoolId);
  const cycles = cyclesQuery.data ?? [];
  const cycle = cycles.find((item) => item.admissionYear === year);
  const programsQuery = useEducationPrograms(schoolId);
  const methodsQuery = useEducationMethods(schoolId, cycle?.id);
  const quotasQuery = useEducationQuotas(schoolId, cycle?.id);
  return { cyclesQuery, programsQuery, methodsQuery, quotasQuery, cycle };
}

export function DiscoveryPage({ mode }: { mode: DiscoveryMode }) {
  const config = CONFIG[mode];
  const Icon = config.icon;
  const catalogMode = CATALOG_MODES.includes(mode);
  const requiresSchoolYear = catalogMode || mode === "conversion";
  const currentYear = new Date().getFullYear();
  const [schoolId, setSchoolId] = useState("");
  const [year, setYear] = useState(String(currentYear));
  const [search, setSearch] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [combinationCode, setCombinationCode] = useState("");
  const [converted, setConverted] = useState<{ value: number; recordId: string; fingerprint: string; setFingerprint: string } | null>(null);
  const [conversionAttempted, setConversionAttempted] = useState(false);
  const [conversionNotice, setConversionNotice] = useState("");
  const conversionForm = useForm<{ score: string; scale: string }>({ defaultValues: { score: "", scale: "" } });
  const schoolParams = {};
  const schoolsQuery = useListSchools(schoolParams, { query: { queryKey: getListSchoolsQueryKey(schoolParams) } });
  const schoolNumber = Number(schoolId) || 0;
  const { cyclesQuery, programsQuery, methodsQuery, quotasQuery, cycle } = useCatalog(schoolNumber, Number(year));
  const contentQuery = usePublishedDesignContent();
  const publicationState = publicContentQueryState(contentQuery);
  const publishedRecords = contentQuery.records.map(withPublicationFields);
  const allRecords = publishedRecords.filter((record) => record.kind === config.kind);
  const cycleYears = (cyclesQuery.data ?? []).map((item) => item.admissionYear).filter(Number.isSafeInteger);
  const publishedYears = allRecords.map((item) => item.year).filter((value): value is number => Number.isSafeInteger(value));
  const years = [...new Set([currentYear, ...cycleYears, ...publishedYears])].sort((a, b) => b - a);
  const scoped = useMemo(() => allRecords.filter((r) => (!schoolId || !r.schoolId || r.schoolId === schoolNumber) && (!year || !r.year || r.year === Number(year))), [allRecords, schoolId, schoolNumber, year]);
  const filtered = useMemo(() => scoped.filter((r) => [r.title, r.summary, r.body, r.schoolName, r.metadata.programCode, r.metadata.methodCode, r.metadata.code, ...r.tags].join(" ").toLocaleLowerCase("vi").includes(search.trim().toLocaleLowerCase("vi")) && (mode !== "combinations" || !combinationCode || r.metadata.code === combinationCode)), [scoped, search, mode, combinationCode]);
  const officialPrograms = programsQuery.data ?? [];
  const officialMethods = methodsQuery.data ?? [];
  const officialQuotas = quotasQuery.data ?? [];
  const referenceMatches = SUBJECTS.filter((item) => `${item.code} ${item.subjects}`.toLowerCase().includes(search.toLowerCase()));
  const busy = mode === "majors" || mode === "programs" ? programsQuery.isLoading : mode === "methods" ? cyclesQuery.isLoading || methodsQuery.isLoading : mode === "quotas" ? cyclesQuery.isLoading || quotasQuery.isLoading : false;
  const catalogError = mode === "majors" || mode === "programs" ? programsQuery.error : mode === "methods" ? methodsQuery.error || cyclesQuery.error : mode === "quotas" ? quotasQuery.error || cyclesQuery.error : null;
  const catalogReady = !!schoolId && Number.isSafeInteger(Number(year)) && Number(year) > 0;
  const liveExpanded = expandedId ? publishedRecords.find((record) => record.id === expandedId) : undefined;
  const resultRecord = converted ? publishedRecords.find((record) => record.id === converted.recordId) : undefined;
  const currentMappingSetFingerprint = converted ? mappingSetFingerprint(publishedRecords, schoolNumber, Number(year)) : "";
  const resultState = converted ? publicationState.loading || publicationState.error ? "checking" : !resultRecord || resultRecord.kind !== "conversion" ? "removed" : mappingFingerprint(resultRecord) !== converted.fingerprint || currentMappingSetFingerprint !== converted.setFingerprint ? "changed" : "current" : "none";

  useEffect(() => {
    if (!converted || resultState === "current" || resultState === "none" || resultState === "checking") return;
    setConverted(null);
    setConversionNotice(resultState === "removed" ? "Bảng quy đổi đã bị gỡ hoặc chuyển về bản nháp; kết quả cũ đã bị xóa." : "Bảng quy đổi đã được cập nhật; kết quả cũ đã bị xóa. Hãy tra cứu lại.");
  }, [converted, resultState]);

  const runConversion = (values: { score: string; scale: string }) => {
    setConverted(null);
    setConversionAttempted(true);
    const numeric = Number(values.score);
    const sourceScale = Number(values.scale);
    setConversionNotice("");
    if (!schoolId || !Number.isSafeInteger(Number(year)) || !Number.isFinite(numeric) || numeric < 0 || !Number.isFinite(sourceScale) || sourceScale <= 0) return;
    if (publicationState.loading) {
      setConversionNotice("Đang tải các bảng quy đổi đã xuất bản. Vui lòng đợi tải xong rồi tra cứu.");
      return;
    }
    if (publicationState.error) {
      setConversionNotice("Không thể kiểm tra đầy đủ các bảng quy đổi đã xuất bản do lỗi tải nội dung. Hãy thử tải lại trước khi tra cứu.");
      return;
    }
    const candidates = allRecords.filter((record) => record.schoolId === schoolNumber && record.year === Number(year));
    const checks = candidates.map((record) => ({ record, check: checkMapping(record) }));
    const matched = checks.find(({ record, check }) => Number(record.metadata.scaleFrom) === sourceScale && !check.reason && check.points.some((point) => point.from === numeric));
    if (matched) {
      const exact = matched.check.points.find((point) => point.from === numeric);
      if (exact) setConverted({ value: exact.to, recordId: matched.record.id, fingerprint: mappingFingerprint(matched.record), setFingerprint: mappingSetFingerprint(publishedRecords, schoolNumber, Number(year)) });
      return;
    }
    if (checks.some(({ check }) => !!check.reason)) setConversionNotice("Có bảng quy đổi không hợp lệ trong dữ liệu đã chọn; các bảng đó bị bỏ qua. Kiểm tra nguồn, thang điểm, cặp điểm hữu hạn và mã điểm đầu vào không trùng.");
    else setConversionNotice("Chưa có điểm khớp chính xác trong bảng của trường/năm/thang đã chọn. Không nội suy hoặc áp dụng công thức thay thế.");
  };

  return (
    <PublicLayout>
      <main className="min-h-[75vh] bg-[#fafbfc] text-[#172235]">
        <section className="relative overflow-hidden bg-[#172235] px-5 py-10 text-white sm:py-14">
          <div className="absolute -right-16 -top-28 h-72 w-72 rounded-full border-[38px] border-white/[.035]" />
          <div className="absolute bottom-0 right-[18%] h-24 w-24 rotate-12 border border-[#e7a34b]/40" />
          <div className="relative mx-auto max-w-6xl">
            <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.19em] text-[#f3b55e]"><Icon className="h-4 w-4" />{config.eyebrow}</div>
            <h1 className="mt-3 max-w-3xl font-display text-3xl font-bold tracking-[-.04em] sm:text-[2.65rem]">{config.title}</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#c3cbd6]">{config.description}</p>
            <div className="mt-7 flex flex-wrap gap-2">
              <Link href="/truong-hoc" className="inline-flex items-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs font-bold text-[#172235] hover:bg-[#f5e9ec]">Danh mục trường <ArrowRight className="h-3.5 w-3.5" /></Link>
              <Link href="/diem-chuan" className="inline-flex items-center gap-2 rounded-lg border border-white/20 px-3.5 py-2 text-xs font-semibold text-white hover:bg-white/10">Điểm chuẩn có nguồn</Link>
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4 py-7 sm:px-6 lg:py-9">
          <section className="rounded-2xl border border-[#e6e8ed] bg-white p-4 shadow-[0_8px_28px_-24px_rgba(23,34,53,.38)] sm:p-5">
            <div className="mb-4 flex items-center gap-2 text-sm font-bold"><Filter className="h-4 w-4 text-[#ba1c36]" />Lọc thông tin <span className="ml-auto text-[10px] font-medium text-[#818a98]">Dữ liệu phụ thuộc trường và năm đang chọn</span></div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.35fr_.8fr_1.5fr]">
              <label className="text-[11px] font-semibold text-[#596477]">Trường
                <select data-testid="select-admission-school" className={`${inputClass} mt-1`} value={schoolId} onChange={(e) => { setSchoolId(e.target.value); setConverted(null); setConversionAttempted(false); setConversionNotice(""); }}>
                  <option value="">{schoolsQuery.isLoading ? "Đang tải trường…" : schoolsQuery.isError ? "Không tải được danh sách trường" : requiresSchoolYear ? "Chọn trường" : "Tất cả trường"}</option>
                  {(schoolsQuery.data ?? []).map((school) => <option key={school.id} value={school.id}>{school.name}</option>)}
                </select>
              </label>
              <label className="text-[11px] font-semibold text-[#596477]">Năm tuyển sinh
                <select data-testid="select-admission-year" className={`${inputClass} mt-1`} value={year} onChange={(e) => { setYear(e.target.value); setConverted(null); setConversionAttempted(false); setConversionNotice(""); }}>
                  <option value="">{requiresSchoolYear ? "Chọn năm" : "Tất cả năm"}</option>{years.map((y) => <option key={y} value={y}>{y}</option>)}
                </select>
              </label>
              <label className="text-[11px] font-semibold text-[#596477]">Tìm trong nội dung
                <span className="relative mt-1 block"><Search className="absolute left-3 top-3 h-4 w-4 text-[#8791a0]" /><input data-testid="input-admission-search" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tên ngành, mã, nội dung…" className={`${inputClass} pl-9`} /></span>
              </label>
            </div>
            {catalogMode && <p className="mt-3 text-[11px] leading-5 text-[#778191]">Danh mục trường chỉ tải sau khi chọn đủ trường và năm. Nội dung biên tập đã xuất bản, nếu có, được hiển thị riêng bên dưới và không đại diện cho dữ liệu catalog của trường.</p>}
            {mode === "combinations" && <label className="mt-3 block max-w-xs text-[11px] font-semibold text-[#596477]">Lọc theo mã tổ hợp
              <select data-testid="select-combination-code" className={`${inputClass} mt-1`} value={combinationCode} onChange={(e) => setCombinationCode(e.target.value)}><option value="">Tất cả mã</option>{SUBJECTS.map((s) => <option key={s.code} value={s.code}>{s.code}</option>)}</select>
            </label>}
          </section>

          <div className="mt-5 flex flex-col gap-3 rounded-xl border border-[#f1d9df] bg-[#fff8f9] px-4 py-3 sm:flex-row sm:items-center">
            <Info className="h-4 w-4 shrink-0 text-[#ba1c36]" />
            <p className="text-xs leading-5 text-[#66535a]">Danh mục trường phản ánh các bản ghi thực tế hiện có, không xác nhận trường tuyển sinh ngành/mã trong năm đang chọn. Nội dung máy chủ đã được duyệt sẽ có nhãn riêng; chỉ nội dung cục bộ trong môi trường phát triển là bản xem trước chưa xác minh. Hãy kiểm tra nguồn nhà trường trước khi quyết định.</p>
            {(mode === "majors" || mode === "programs") && <p className="mt-2 text-xs leading-5 text-[#66535a]" data-testid="text-catalog-year-scope">Danh mục ngành/chương trình chưa phân tách theo năm. Bộ lọc năm áp dụng cho nội dung biên tập, không xác nhận một chương trình được tuyển sinh trong năm đó.</p>}
          </div>
          {publicationState.loading && <div role="status" className="mt-4 rounded-xl border border-[#dfe3e9] bg-white p-4 text-sm text-[#596477]">Đang tải nội dung tuyển sinh đã xuất bản…</div>}
          {publicationState.error && <div role="alert" className="mt-4 rounded-xl border border-[#f0c6ce] bg-[#fff5f6] p-4 text-sm text-[#8f263c]">{publicationState.error}{publicationState.retry && <button type="button" onClick={publicationState.retry} className="ml-2 font-bold underline">Thử tải lại</button>}</div>}
          {schoolsQuery.isError && <div role="alert" className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#f0c6ce] bg-[#fff5f6] p-3 text-xs text-[#8f263c]"><span>Không tải được danh sách trường. {(schoolsQuery.error as Error).message}</span><button onClick={() => schoolsQuery.refetch()} className="font-bold underline">Thử tải lại</button></div>}

          {mode === "conversion" && <Form {...conversionForm}><form onSubmit={conversionForm.handleSubmit(runConversion)} className="mt-5 rounded-2xl border border-[#e6e8ed] bg-white p-4 sm:p-5">
            <h2 className="font-display text-lg font-bold">Tra cứu bảng quy đổi có nguồn</h2>
            <p className="mt-1 text-xs leading-5 text-[#727d8d]">Cần bản quy đổi đã công bố, gắn trường, năm, nguồn và đúng thang điểm. Chỉ dò khớp chính xác.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <FormField control={conversionForm.control} name="score" rules={{ required: "Nhập điểm cần tra cứu.", validate: (value) => Number.isFinite(Number(value)) && Number(value) >= 0 || "Điểm phải là số hữu hạn không âm." }} render={({ field }) => <FormItem><FormLabel className="text-xs font-semibold text-[#596477]">Điểm đầu vào</FormLabel><FormControl><Input {...field} onChange={(event) => { field.onChange(event); setConverted(null); setConversionAttempted(false); setConversionNotice(""); }} data-testid="input-conversion-score" type="number" min="0" step="any" className={inputClass} placeholder="Ví dụ 8.5" /></FormControl><FormMessage /></FormItem>} />
              <FormField control={conversionForm.control} name="scale" rules={{ required: "Nhập thang điểm.", validate: (value) => Number.isFinite(Number(value)) && Number(value) > 0 || "Thang điểm phải là số hữu hạn lớn hơn 0." }} render={({ field }) => <FormItem><FormLabel className="text-xs font-semibold text-[#596477]">Thang điểm đầu vào</FormLabel><FormControl><Input {...field} onChange={(event) => { field.onChange(event); setConverted(null); setConversionAttempted(false); setConversionNotice(""); }} data-testid="input-conversion-scale" type="number" min="0.000001" step="any" className={inputClass} placeholder="Ví dụ 10" /></FormControl><FormMessage /></FormItem>} />
              <button data-testid="button-conversion-lookup" className="mt-auto rounded-xl bg-[#ba1c36] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#9f1830]">Tra cứu chính xác</button>
            </div>
            {converted && resultState === "current" && resultRecord ? <div className="mt-4 rounded-xl bg-[#f2f6f4] p-4" aria-live="polite"><div className="flex flex-wrap items-center justify-between gap-2"><p className="text-xs text-[#53645c]">Kết quả theo đúng bảng · {resultRecord.schoolName || `Trường ${resultRecord.schoolId}`} · {resultRecord.year}</p><span className="rounded-full bg-white px-2 py-1 text-[10px] font-bold text-[#53645c]">{publicationLabel(resultRecord)}</span></div><strong className="mt-1 block text-2xl text-[#176b60]">{converted.value}</strong><SourceLink record={resultRecord} /><PublicationProof record={resultRecord} /></div> : conversionNotice ? <p role="status" className="mt-3 rounded-lg border border-[#f1d9df] bg-[#fff8f9] p-3 text-xs leading-5 text-[#8a5360]">{conversionNotice}</p> : resultState === "checking" ? <p role="status" className="mt-3 text-xs text-[#8a5360]">Đang chờ nội dung quy đổi đã xuất bản tải/khôi phục; kết quả cũ tạm thời không hiển thị.</p> : conversionAttempted && <p role="status" className="mt-3 text-xs text-[#8a5360]">{!schoolId ? "Hãy chọn trường để tra bảng quy đổi." : !year ? "Hãy chọn năm tuyển sinh để tra bảng quy đổi." : "Chưa tìm thấy điểm khớp chính xác trong bảng đã chọn."}</p>}
          </form></Form>}

          {mode === "combinations" && <section className="mt-6">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2"><div><p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#ba1c36]">Tham khảo chung</p><h2 className="mt-1 font-display text-xl font-bold">Một số mã tổ hợp quen thuộc</h2></div><span className="text-xs text-[#778191]">Không xác nhận đang được trường sử dụng</span></div>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{referenceMatches.filter((x) => !combinationCode || x.code === combinationCode).map((x) => <article key={x.code} className="rounded-xl border border-[#e4e7ec] bg-white p-4"><div className="flex justify-between"><strong className="text-lg text-[#ba1c36]">{x.code}</strong><span className="rounded-full bg-[#fff2e2] px-2 py-1 text-[10px] font-bold text-[#a86c24]">Tham khảo chung</span></div><p className="mt-2 text-sm text-[#4e596b]">{x.subjects}</p></article>)}</div>
          </section>}

            {mode !== "conversion" && mode !== "combinations" && (
            <section className="mt-7">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#ba1c36]">{config.eyebrow}</p><h2 className="mt-1 font-display text-xl font-bold">{catalogMode ? (mode === "majors" ? "Danh mục ngành học" : mode === "programs" ? "Chương trình đào tạo" : mode === "methods" ? "Phương thức tuyển sinh" : "Chỉ tiêu tuyển sinh") : mode === "calendar" ? "Mốc lịch được chia sẻ" : "Kết quả phù hợp"}</h2></div><p className="text-xs text-[#778191]">{catalogMode && !catalogReady ? "Chọn trường và năm để tải danh mục" : `${(catalogMode ? (mode === "majors" || mode === "programs" ? officialPrograms.length : mode === "methods" ? officialMethods.length : officialQuotas.length) : filtered.length)} mục trong dữ liệu hiện có`}</p></div>
              {catalogMode && !catalogReady ? <EmptyState title="Chọn trường và năm" message="Danh mục trường không hỗ trợ tra cứu tổng hợp. Hãy chọn một trường cùng năm tuyển sinh cụ thể để xem dữ liệu có sẵn." /> :
              (mode === "methods" || mode === "quotas") && cyclesQuery.isSuccess && !cycle ? <EmptyState title={`Chưa có chu kỳ ${year} trong danh mục`} message="Không có chu kỳ được trả về cho trường/năm đã chọn. Điều này không xác nhận trường chưa tuyển sinh; hãy kiểm tra đề án chính thức." /> :
              busy ? <div className="grid gap-3 sm:grid-cols-2">{[1,2,3,4].map((i) => <div key={i} className="h-32 animate-pulse rounded-xl bg-[#eef0f3]" />)}</div> :
                <>
                  {catalogError && <div role="alert" className="mb-4 flex justify-between rounded-xl border border-[#f0c6ce] bg-[#fff5f6] p-4 text-sm text-[#8f263c]"><span>Không tải được danh mục trường: {(catalogError as Error).message}</span><button className="font-bold underline" onClick={() => mode === "methods" ? (cyclesQuery.isError ? cyclesQuery.refetch() : methodsQuery.refetch()) : mode === "quotas" ? (cyclesQuery.isError ? cyclesQuery.refetch() : quotasQuery.refetch()) : programsQuery.refetch()}>Thử lại</button></div>}
                   {(mode === "majors" || mode === "programs") && officialPrograms.filter((p) => `${p.programName} ${p.programCode} ${p.fieldName ?? ""}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi"))).map((p) => <article key={p.id} className="mb-3 rounded-xl border border-[#e3e6eb] bg-white p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-[10px] font-bold uppercase tracking-wider text-[#a16a26]">Danh mục thực tế · không xác nhận tuyển sinh năm này</p><h3 className="mt-1 font-display text-lg font-bold">{p.programName}</h3><p className="mt-1 text-xs text-[#6c7788]">{p.programCode} · {p.fieldName || "Chưa có lĩnh vực"} · {p.degreeLevel}</p></div><Link href="/truong-hoc" className="rounded-lg border border-[#e3e6eb] px-3 py-2 text-xs font-semibold hover:border-[#ba1c36]">Khám phá trường <ChevronRight className="inline h-3.5 w-3.5" /></Link></div></article>)}
                  {mode === "methods" && officialMethods.filter((m) => `${m.methodCode} ${m.methodName} ${m.description ?? ""}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi"))).map((m) => <article key={m.id} className="mb-3 rounded-xl border border-[#e3e6eb] bg-white p-4"><p className="text-[10px] font-bold uppercase tracking-wider text-[#a16a26]">Chu kỳ {cycle?.admissionYear ?? year} · dữ liệu danh mục</p><h3 className="mt-1 font-display text-lg font-bold">{m.methodName}</h3><p className="text-xs text-[#6c7788]">Mã {m.methodCode} · {m.description || "Chưa có mô tả"}</p></article>)}
                  {mode === "quotas" && officialQuotas.filter((q) => { const p = officialPrograms.find((x) => x.id === q.programId); return `${p?.programName ?? ""} ${p?.programCode ?? ""}`.toLocaleLowerCase("vi").includes(search.toLocaleLowerCase("vi")); }).map((q) => { const p = officialPrograms.find((x) => x.id === q.programId); const m = officialMethods.find((x) => x.id === q.methodId); return <article key={q.id} className="mb-3 grid gap-3 rounded-xl border border-[#e3e6eb] bg-white p-4 sm:grid-cols-[1fr_auto] sm:items-center"><div><h3 className="font-display font-bold">{p?.programName || "Chương trình chưa gắn tên"}</h3><p className="mt-1 text-xs text-[#6c7788]">{m?.methodName || "Phương thức chưa rõ"} · Chu kỳ {cycle?.admissionYear ?? year}</p></div><div className="text-left sm:text-right"><strong className="text-xl text-[#ba1c36]">{q.quota == null ? "Chưa có dữ liệu" : q.quota.toLocaleString("vi-VN")}</strong><p className="text-[10px] text-[#7d8794]">chỉ tiêu trong danh mục</p></div></article>; })}
                   {mode === "calendar" && filtered.length === 0 && !publicationState.loading && !publicationState.error && <EmptyState title="Chưa có lịch được chia sẻ" message="Chưa có dữ liệu lịch tuyển sinh phù hợp. Hãy kiểm tra thông báo chính thức từ trường." />}
                  {!catalogMode && (mode === "calendar" ? [...filtered].sort((a, b) => (recordDate(a) || "9999").localeCompare(recordDate(b) || "9999")) : filtered).map((r, i) => <RecordCard key={r.id} record={r} index={i} action={config.action} onOpen={(record) => setExpandedId(record.id)} />)}
                   {!catalogMode && mode === "scholarships" && filtered.length === 0 && !publicationState.loading && !publicationState.error && <EmptyState title="Chưa có học bổng phù hợp" message="Hiện chưa có nội dung học bổng được biên tập từ máy chủ hoặc bản xem trước cục bộ. Không có dữ liệu không đồng nghĩa không có cơ hội." />}
                   {mode === "news" && filtered.length === 0 && !publicationState.loading && !publicationState.error && <EmptyState title="Chưa có tin phù hợp" message="Hãy thử đổi từ khóa hoặc kiểm tra lại sau khi có nội dung được công bố." />}
                   {(mode === "majors" || mode === "programs") && catalogReady && officialPrograms.length === 0 && <EmptyState title="Danh mục chương trình đang trống" message="Chưa có chương trình trong danh mục cho trường đang chọn. Dữ liệu chưa đầy đủ không phải bằng chứng trường không đào tạo ngành này." />}
                  {mode === "methods" && catalogReady && officialMethods.length === 0 && <EmptyState title="Chưa có phương thức trong chu kỳ này" message="Chưa có phương thức trong chu kỳ đã chọn. Hãy xác nhận phương án trực tiếp trên trang tuyển sinh của trường." />}
                  {mode === "quotas" && catalogReady && officialQuotas.length === 0 && <EmptyState title="Chưa có chỉ tiêu trong danh mục" message="Chưa có chỉ tiêu cho trường/năm đã chọn. Hãy kiểm tra đề án tuyển sinh chính thức." />}
                </>}
            </section>
          )}
            {catalogMode && <section className="mt-7">
              <div className="mb-4"><p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#ba1c36]">Nguồn riêng · không phải catalog trường</p><h2 className="mt-1 font-display text-xl font-bold">Nội dung biên tập đã xuất bản</h2><p className="mt-1 text-xs text-[#778191]">Nội dung máy chủ được duyệt trước khi công khai; bản xem trước cục bộ chỉ có trong môi trường phát triển và luôn chưa xác minh. Nội dung có thể chưa gắn với trường hoặc năm đang lọc.</p></div>
              {filtered.length ? filtered.map((r, i) => <RecordCard key={r.id} record={r} index={i} action={config.action} onOpen={(record) => setExpandedId(record.id)} />) : publicationState.loading || publicationState.error ? null : <EmptyState title="Chưa có nội dung biên tập" message="Không có nội dung máy chủ đã duyệt hoặc bản xem trước cục bộ phù hợp bộ lọc. Dữ liệu catalog bên trên được truy vấn riêng theo trường và năm." />}
            </section>}

          {mode === "conversion" && filtered.length > 0 && <section className="mt-6"><h2 className="mb-3 font-display text-lg font-bold">Bảng quy đổi đã xuất bản</h2>{filtered.map((r, i) => <RecordCard key={r.id} record={r} index={i} action={config.action} onOpen={(record) => setExpandedId(record.id)} />)}</section>}
          {mode === "combinations" && filtered.length > 0 && <section className="mt-6"><h2 className="mb-3 font-display text-lg font-bold">Thông tin theo trường / năm</h2>{filtered.map((r, i) => <RecordCard key={r.id} record={r} index={i} action={config.action} onOpen={(record) => setExpandedId(record.id)} />)}</section>}

          <section className="mt-8 grid gap-3 sm:grid-cols-3">
            <Related href="/nganh-hoc" title="Khám phá ngành" text="Tìm hiểu các lĩnh vực đào tạo" />
            <Related href="/quy-doi-diem" title="Bảng quy đổi điểm" text="Chỉ tra cứu bảng có nguồn" />
            <Related href="/tin-tuyen-sinh" title="Tin tuyển sinh" text="Đọc nội dung được chia sẻ" />
          </section>
        </div>
      </main>
      {expandedId && <DetailDialog record={liveExpanded} onClose={() => setExpandedId(null)} />}
    </PublicLayout>
  );
}

function parsePoints(raw?: string): { from: number; to: number }[] {
  try {
    const points: unknown = JSON.parse(raw || "");
    if (!Array.isArray(points) || points.length === 0) return [];
    const seen = new Set<number>();
    const clean: ScorePoint[] = [];
    for (const item of points) {
      if (!item || typeof item !== "object" || Array.isArray(item)) return [];
      const candidate = item as Record<string, unknown>;
      if (typeof candidate.from !== "number" || typeof candidate.to !== "number" || !Number.isFinite(candidate.from) || !Number.isFinite(candidate.to) || candidate.from < 0 || candidate.to < 0 || seen.has(candidate.from)) return [];
      seen.add(candidate.from);
      clean.push({ from: candidate.from, to: candidate.to });
    }
    return clean;
  } catch { return []; }
}
function EmptyState({ title, message }: { title: string; message: string }) {
  return <div className="rounded-2xl border border-dashed border-[#d8dde5] bg-white px-5 py-12 text-center"><span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[#f3f4f6] text-[#778191]"><BookOpen className="h-5 w-5" /></span><h3 className="mt-3 font-display font-bold">{title}</h3><p className="mx-auto mt-1 max-w-lg text-sm leading-6 text-[#747f8f]">{message}</p><Link href="/truong-hoc" className="mt-4 inline-flex items-center gap-1 text-xs font-bold text-[#ba1c36]">Tìm trường <ArrowRight className="h-3.5 w-3.5" /></Link></div>;
}
function RecordCard({ record, index, action, onOpen }: { record: PublishedContentRecord; index: number; action: string; onOpen: (record: PublishedContentRecord) => void }) {
  const date = recordDate(record);
  return <article data-testid={`card-admission-record-${record.id}`} className="mb-3 rounded-xl border border-[#e3e6eb] bg-white p-4 transition hover:border-[#cdd2db] sm:p-5">
    <div className="flex gap-3">
      <div className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#fff3e4] text-sm font-bold text-[#a16a26] sm:flex">{String(index + 1).padStart(2, "0")}</div>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2"><span className="rounded-full bg-[#fff2e2] px-2 py-1 text-[10px] font-bold text-[#9b6422]">{publicationLabel(record)}</span>{record.year && <span className="text-[11px] text-[#748092]">{record.year}</span>}</div>
        <h3 className="mt-2 font-display text-lg font-bold leading-snug">{record.title}</h3>
        <p className="mt-1 text-xs text-[#6c7788]">{[record.schoolName, record.metadata.programCode, record.metadata.methodCode, record.metadata.code].filter(Boolean).join(" · ") || "Chưa gắn trường / mã"}</p>
        {record.summary && <p className="mt-2 max-w-3xl text-sm leading-6 text-[#596477]">{record.summary}</p>}
        {(record.kind === "major" || record.kind === "program") && <p className="mt-2 text-xs text-[#596477]">{[record.metadata.programCode, record.metadata.fieldName, record.metadata.degreeLevel].filter(Boolean).join(" · ") || "Chưa có dữ liệu mã ngành / bậc đào tạo"}</p>}
        {record.kind === "method" && <p className="mt-2 text-xs text-[#596477]">Mã phương thức: {record.metadata.methodCode || "Chưa có dữ liệu"}</p>}
        {record.kind === "combination" && <p className="mt-2 text-xs text-[#596477]">Mã {record.metadata.code || "chưa có"}{record.metadata.subjects ? ` · ${record.metadata.subjects}` : ""}</p>}
        {record.kind === "quota" && <p className="mt-2 text-xs text-[#596477]">Chỉ tiêu: {record.metadata.value || "Chưa có dữ liệu"}{record.metadata.methodCode ? ` · Phương thức ${record.metadata.methodCode}` : ""}</p>}
        {record.kind === "calendar" && <p className="mt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#ba1c36]"><CalendarDays className="h-3.5 w-3.5" />{dateLabel(record.metadata.startsAt || record.metadata.deadline)}{record.metadata.endsAt ? ` – ${dateLabel(record.metadata.endsAt)}` : ""}</p>}
        {record.kind === "scholarship" && <p className="mt-2 text-xs text-[#596477]">{record.metadata.amount || "Mức hỗ trợ: Chưa có dữ liệu"} · Hạn: {dateLabel(record.metadata.deadline)}</p>}
        {record.kind === "conversion" && checkMapping(record).reason && <p role="status" className="mt-2 rounded-lg bg-[#fff4f4] px-3 py-2 text-xs font-semibold text-[#9b263d]">Bảng không hợp lệ, không dùng để quy đổi: {checkMapping(record).reason}</p>}
        <div className="mt-4 flex flex-wrap gap-2"><button data-testid={`button-open-record-${record.id}`} onClick={() => onOpen(record)} className="inline-flex items-center gap-1 rounded-lg bg-[#172235] px-3 py-2 text-xs font-bold text-white hover:bg-[#283b59]">{action}<ChevronRight className="h-3.5 w-3.5" /></button><SourceLink record={record} /></div>
      </div>
    </div>
  </article>;
}
function SourceLink({ record }: { record: PublishedContentRecord }) {
  const url = safeContentUrl(record.sourceUrl);
  return url ? <a data-testid={`link-source-${record.id}`} href={url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 rounded-lg border border-[#e3e6eb] px-3 py-2 text-xs font-semibold text-[#536074] hover:border-[#ba1c36]">Nguồn tham khảo <ExternalLink className="h-3 w-3" /></a> : <span className="self-center text-[11px] text-[#8a5360]">Chưa có nguồn liên kết</span>;
}
function DetailDialog({ record, onClose }: { record?: PublishedContentRecord; onClose: () => void }) {
  if (!record) return <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#111827]/55 p-0 sm:items-center sm:p-5" role="presentation">
    <section role="dialog" aria-modal="true" aria-labelledby="discovery-detail-removed" className="w-full max-w-lg rounded-t-2xl bg-white p-6 shadow-2xl sm:rounded-2xl">
      <h2 id="discovery-detail-removed" className="font-display text-xl font-bold">Nội dung không còn được xuất bản</h2>
      <p className="mt-2 text-sm leading-6 text-[#657083]">Bản ghi này đã bị xóa hoặc chuyển về bản nháp. Chi tiết cũ không còn hiển thị.</p>
      <button onClick={onClose} className="mt-5 rounded-lg bg-[#172235] px-4 py-2 text-xs font-bold text-white">Đóng</button>
    </section>
  </div>;
  return <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#111827]/55 p-0 sm:items-center sm:p-5" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="presentation">
    <section role="dialog" aria-modal="true" aria-labelledby="discovery-detail-title" className="max-h-[88dvh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-7">
      <header className="flex items-start justify-between gap-4"><div><span className="rounded-full bg-[#fff2e2] px-2.5 py-1 text-[10px] font-bold text-[#9b6422]">{publicationLabel(record)}</span><h2 id="discovery-detail-title" className="mt-3 font-display text-2xl font-bold">{record.title}</h2><p className="mt-1 text-xs text-[#758092]">{record.schoolName || "Chưa gắn trường"}{record.year ? ` · ${record.year}` : ""}</p></div><button aria-label="Đóng chi tiết" data-testid="button-close-record" onClick={onClose} className="rounded-full p-2 hover:bg-[#f1f2f4]"><X className="h-5 w-5" /></button></header>
      {record.summary && <p className="mt-5 font-medium leading-6 text-[#465267]">{record.summary}</p>}
      <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-[#5d6879]">{record.body || "Chưa có thông tin chi tiết."}</p>
      {(record.kind === "major" || record.kind === "program") && <dl className="mt-5 grid gap-3 rounded-xl bg-[#f7f8fa] p-4 sm:grid-cols-3"><DetailField label="Mã chương trình" value={record.metadata.programCode} /><DetailField label="Lĩnh vực" value={record.metadata.fieldName} /><DetailField label="Bậc đào tạo" value={record.metadata.degreeLevel} /></dl>}
      {record.kind === "method" && <div className="mt-5 rounded-xl bg-[#f7f8fa] p-4 text-sm">Mã phương thức: <strong>{record.metadata.methodCode || "Chưa có dữ liệu"}</strong></div>}
      {record.kind === "combination" && <div className="mt-5 rounded-xl bg-[#f7f8fa] p-4 text-sm"><strong>Tổ hợp {record.metadata.code || "Chưa có dữ liệu"}</strong><p className="mt-1">{record.metadata.subjects || "Chưa có thông tin môn học."}</p></div>}
      {record.kind === "quota" && <div className="mt-5 rounded-xl bg-[#f7f8fa] p-4 text-sm">Chỉ tiêu <strong>{record.metadata.value || "Chưa có dữ liệu"}</strong><p className="mt-1 text-xs text-[#6c7788]">Phương thức {record.metadata.methodCode || "chưa rõ"}</p></div>}
      {record.kind === "scholarship" && <dl className="mt-5 grid gap-3 rounded-xl bg-[#f7f8fa] p-4 sm:grid-cols-2"><DetailField label="Mức hỗ trợ" value={record.metadata.amount} /><DetailField label="Hạn nộp" value={dateLabel(record.metadata.deadline)} /><DetailField label="Điều kiện" value={record.metadata.eligibility} /><DetailField label="Mã ngành" value={record.metadata.programCode} /></dl>}
      {record.kind === "calendar" && <div className="mt-5 rounded-xl bg-[#f7f8fa] p-4 text-sm"><strong>Mốc thời gian</strong><p className="mt-2">Bắt đầu: {dateLabel(record.metadata.startsAt)}</p><p>Kết thúc: {dateLabel(record.metadata.endsAt)}</p></div>}
      {record.kind === "scholarship" && safeContentUrl(record.metadata.applyUrl) && <a href={safeContentUrl(record.metadata.applyUrl)} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#ba1c36] px-4 py-2.5 text-xs font-bold text-white hover:bg-[#9f1830]">Mở trang đăng ký <ExternalLink className="h-3.5 w-3.5" /></a>}
      {record.kind === "conversion" && <div className="mt-5 rounded-xl bg-[#f7f8fa] p-4"><strong className="text-sm">Bảng điểm khớp chính xác</strong>{checkMapping(record).reason ? <p role="alert" className="mt-2 text-xs leading-5 text-[#9b263d]">Bảng không hợp lệ, không dùng để tính: {checkMapping(record).reason}</p> : <div className="mt-2 grid grid-cols-2 gap-2">{parsePoints(record.metadata.points).map((p) => <div key={`${p.from}-${p.to}`} className="rounded-lg border border-[#e5e8ed] bg-white p-2 text-sm">{p.from} <ArrowRight className="mx-1 inline h-3 w-3" /> {p.to}</div>)}</div>}</div>}
      <PublicationProof record={record} />
      {record.tags.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{record.tags.map((tag) => <span key={tag} className="rounded-full bg-[#f0f2f5] px-2.5 py-1 text-[11px] text-[#657083]">{tag}</span>)}</div>}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0f3] pt-4"><p className="text-[11px] text-[#7a8492]">{contentOrigin(record) === "preview" ? "Bản xem trước cục bộ, chưa xác minh." : isVerifiedSharedContent(record) ? "Bản ghi đã được duyệt và có bằng chứng xác minh bên trên." : "Bản ghi đã được duyệt để công khai; việc duyệt không đồng nghĩa xác minh tuyển sinh chính thức."}</p><div className="flex gap-2"><SourceLink record={record} /><button onClick={onClose} className="rounded-lg bg-[#172235] px-4 py-2 text-xs font-bold text-white">Đóng</button></div></div>
    </section>
  </div>;
}
function DetailField({ label, value }: { label: string; value?: string }) { return <div><dt className="text-[10px] font-bold uppercase tracking-wider text-[#818a98]">{label}</dt><dd className="mt-1 text-sm font-medium text-[#28364a]">{value || "Chưa có dữ liệu"}</dd></div>; }
function Related({ href, title, text }: { href: string; title: string; text: string }) { return <Link href={href} className="group flex items-center justify-between rounded-xl border border-[#e3e6eb] bg-white p-4 hover:border-[#c9a3ac]"><span><strong className="block text-sm">{title}</strong><span className="mt-1 block text-xs text-[#788293]">{text}</span></span><ArrowRight className="h-4 w-4 text-[#ba1c36] transition-transform group-hover:translate-x-1" /></Link>; }

function sourceLevelLabel(value?: string | null) {
  if (value === "school") return "Nhà trường";
  if (value === "ministry") return "Bộ / cơ quan quản lý";
  if (value === "official_document") return "Văn bản chính thức";
  return value || undefined;
}

function PublicationProof({ record }: { record: PublishedContentRecord }) {
  if (!isVerifiedSharedContent(record)) return null;
  return <section aria-label="Nguồn và bằng chứng đã xác minh" className="mt-5 rounded-xl border border-[#d5e7df] bg-[#f2f8f5] p-4">
    <h3 className="text-xs font-bold uppercase tracking-wide text-[#176b60]">Nguồn và bằng chứng đã xác minh</h3>
    <dl className="mt-3 grid gap-3 sm:grid-cols-2">
      <DetailField label="Ngày của nguồn" value={record.sourceDate ? dateLabel(record.sourceDate) : undefined} />
      <DetailField label="Cấp nguồn" value={sourceLevelLabel(record.sourceLevel)} />
      <DetailField label="Ngày duyệt" value={record.reviewedAt ? dateLabel(record.reviewedAt) : undefined} />
    </dl>
    <div className="mt-3"><p className="text-[10px] font-bold uppercase tracking-wider text-[#557469]">Bằng chứng chính xác</p><blockquote className="mt-1 whitespace-pre-wrap border-l-2 border-[#7db3a0] pl-3 text-sm leading-6 text-[#344f45]">{record.evidence || "Chưa có trích dẫn bằng chứng được cung cấp."}</blockquote></div>
  </section>;
}