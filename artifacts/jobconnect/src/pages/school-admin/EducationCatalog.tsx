import { Link } from "wouter";
import { useMemo, useState } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { useQuery } from "@tanstack/react-query";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { HUTECH_SCHOOL_ID } from "@/data/hutech-admissions";
import SchoolEducationTree from "./SchoolEducationTree";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  useEducationCreate,
  educationJson,
  useEducationCycles,
  useEducationMethods,
  useEducationOverview,
  useEducationPrograms,
  useEducationQuotas,
  useEducationUnits,
  type EducationCycle,
  type EducationCampus,
  type EducationMethod,
  type EducationProgram,
  type EducationQuota,
  type EducationUnit,
} from "@/hooks/use-education-catalog";
import {
  AlertCircle, BookOpen, Building2, Check, Database, FileCheck2, FileUp,
  Layers3, Plus, RefreshCw, Search, ShieldCheck, SlidersHorizontal,
  Target, X,
} from "lucide-react";

const STATUS_VI: Record<string, string> = { active: "Đang dùng", inactive: "Ngừng dùng", draft: "Bản nháp", open: "Đang mở", published: "Đã công bố", closed: "Đã đóng", archived: "Lưu trữ" };

type Panel = "units" | "programs" | "cycles" | "methods" | "quotas" | null;
type UnitForm = { unitCode: string; unitName: string; unitType: string };
type ProgramForm = {
  programCode: string; programName: string; degreeLevel: string; unitId: string;
  hierarchyLevel: string; parentProgramId: string; catalogCode: string; programVersion: string;
  campusId: string; effectiveFrom: string; effectiveTo: string; sourceUrl: string; sourceTitle: string; sourceDate: string;
};
type CycleForm = { admissionYear: string; cycleName: string; status: string; sourceUrl: string; sourceDate: string; verificationStatus: string };
type MethodForm = { methodCode: string; methodName: string; description: string; sourceUrl: string; sourceDate: string; verificationStatus: string };
type QuotaForm = {
  programId: string; methodId: string; quota: string; minimumScore: string; thresholdType: string;
  combinationCode: string; publicationScope: string; tuitionAmount: string; tuitionPeriod: string;
  scholarshipDetails: string; sourceUrl: string; sourceTitle: string; sourceDate: string; sourceExcerpt: string;
  verificationStatus: string; reviewStatus: string;
};
type ProgramImportPreview = { rows: Array<{ rowNumber: number; programCode: string; programName: string; errors: string[]; valid: boolean }>; validCount: number; errorCount: number };
type ImportedProgram = {
  programCode: string; programName: string; hierarchyLevel: number; catalogCode?: string;
  parentProgramCode?: string; parentProgramVersion?: string; programVersion: string; degreeLevel: string;
  unitId?: string; campusId?: string; effectiveFrom?: string; effectiveTo?: string;
  sourceUrl?: string; sourceTitle?: string; sourceDate?: string;
};

const programCsvHeaders = ["programCode", "programName", "hierarchyLevel", "catalogCode", "parentProgramCode", "parentProgramVersion", "programVersion", "degreeLevel", "unitId", "campusId", "effectiveFrom", "effectiveTo", "sourceUrl", "sourceTitle", "sourceDate"];
function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = []; let cell = ""; let quoted = false;
  for (let index = 0; index < text.length; index++) {
    const char = text[index]!;
    if (char === '"' && quoted && text[index + 1] === '"') { cell += '"'; index++; }
    else if (char === '"') quoted = !quoted;
    else if (char === "," && !quoted) { row.push(cell.trim()); cell = ""; }
    else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[index + 1] === "\n") index++;
      row.push(cell.trim()); cell = "";
      if (row.some(value => value !== "")) rows.push(row);
      row = [];
    } else cell += char;
  }
  row.push(cell.trim());
  if (row.some(value => value !== "")) rows.push(row);
  return rows;
}

const selectClass = "h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 outline-none focus:border-[#d9647f] focus:ring-2 focus:ring-[#fbe3e9]";
const inputClass = "bg-white border-slate-200 rounded-lg";
const labelClass = "text-xs font-semibold uppercase tracking-wide text-slate-500";

function errorText(error: unknown) {
  const message = error instanceof Error ? error.message : "Không thể hoàn tất yêu cầu.";
  return message;
}

function isForbidden(error: unknown) {
  return /403|forbidden|không có quyền|quyền truy cập/i.test(errorText(error));
}

function EmptyState({ label }: { label: string }) {
  return <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 py-12 text-center text-sm text-slate-400" data-testid={`empty-${label}`}>
    <Database className="mx-auto mb-2 h-7 w-7 text-slate-300" />
    Chưa có {label} trong dữ liệu của trường.
  </div>;
}

function QueryState({ query, label }: { query: { isLoading: boolean; isError: boolean; error: unknown; refetch: () => unknown }; label: string }) {
  if (query.isLoading) return <div className="space-y-3 py-4" data-testid={`loading-${label}`}><div className="h-10 animate-pulse rounded-xl bg-slate-100" /><div className="h-10 animate-pulse rounded-xl bg-slate-100" /><div className="h-10 animate-pulse rounded-xl bg-slate-100" /></div>;
  if (query.isError) return <div className="rounded-2xl border border-rose-100 bg-rose-50 p-5" data-testid={`error-${label}`}><div className="flex gap-3"><AlertCircle className="mt-0.5 h-5 w-5 text-rose-500" /><div><p className="font-semibold text-rose-800">Không tải được {label}</p><p className="mt-1 text-sm text-rose-700">{isForbidden(query.error) ? "Tài khoản chưa được cấp quyền quản lý dữ liệu trường này." : errorText(query.error)}</p><Button size="sm" variant="outline" className="mt-3 border-rose-200 text-rose-700" onClick={() => query.refetch()} data-testid={`button-retry-${label}`}><RefreshCw className="h-3.5 w-3.5" />Thử lại</Button></div></div></div>;
  return null;
}

function FormError({ error }: { error: unknown }) {
  if (!error) return null;
  return <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700" data-testid="status-form-error">{isForbidden(error) ? "Bạn cần quyền quản trị trường để ghi dữ liệu." : errorText(error)}</div>;
}

export default function EducationCatalog() {
  const access = useSchoolAdminSchool();
  // Chờ biết trường của tài khoản rồi mới tải, để không gọi nhầm danh mục trường mẫu.
  const schoolId = access.isLoading ? 0 : access.schoolId || HUTECH_SCHOOL_ID;
  const canEditCatalog = access.schoolId === schoolId && access.roles.some(role => ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"].includes(role));
  const canEditAdmissions = canEditCatalog || (access.schoolId === schoolId && access.roles.includes("ADMISSION_OFFICER"));
  const canReviewQuotas = access.schoolId === schoolId && access.roles.some(role => ["SYSTEM_ADMIN", "SUPER_ADMIN"].includes(role));
  const [cycleId, setCycleId] = useState("");
  const [panel, setPanel] = useState<Panel>(null);
  const [search, setSearch] = useState("");
  const [showBulkImport, setShowBulkImport] = useState(false);
  const [bulkCsv, setBulkCsv] = useState("");
  const [bulkRows, setBulkRows] = useState<ImportedProgram[]>([]);
  const [bulkPreview, setBulkPreview] = useState<ProgramImportPreview | null>(null);
  const [bulkError, setBulkError] = useState("");
  const [bulkPending, setBulkPending] = useState(false);
  const [quotaReviewPending, setQuotaReviewPending] = useState("");
  const [quotaReviewError, setQuotaReviewError] = useState("");
  const overview = useEducationOverview(schoolId);
  const unitsQuery = useEducationUnits(schoolId);
  const programsQuery = useEducationPrograms(schoolId);
  const cyclesQuery = useEducationCycles(schoolId);
  const methodsQuery = useEducationMethods(schoolId, cycleId);
  const quotasQuery = useEducationQuotas(schoolId, cycleId);
  const campusesQuery = useQuery({
    queryKey: ["education", schoolId, "campuses"],
    queryFn: () => educationJson<EducationCampus[]>(`/schools/${schoolId}/campuses`),
    enabled: schoolId > 0,
  });

  const createUnit = useEducationCreate<UnitForm & Record<string, unknown>>(schoolId, "/units");
  const createProgram = useEducationCreate<Record<string, unknown>>(schoolId, "/programs");
  const createCycle = useEducationCreate<Record<string, unknown>>(schoolId, "/cycles");
  const createMethod = useEducationCreate<Record<string, unknown>>(schoolId, `/cycles/${cycleId}/methods`);
  const createQuota = useEducationCreate<Record<string, unknown>>(schoolId, `/cycles/${cycleId}/quotas`);

  const unitForm = useForm<UnitForm>({ defaultValues: { unitCode: "", unitName: "", unitType: "Khoa" } });
  const programForm = useForm<ProgramForm>({ defaultValues: { programCode: "", programName: "", degreeLevel: "Đại học", unitId: "", hierarchyLevel: "4", parentProgramId: "", catalogCode: "", programVersion: "1", campusId: "", effectiveFrom: "", effectiveTo: "", sourceUrl: "", sourceTitle: "", sourceDate: "" } });
  const cycleForm = useForm<CycleForm>({ defaultValues: { admissionYear: String(new Date().getFullYear()), cycleName: "", status: "draft", sourceUrl: "", sourceDate: "", verificationStatus: "unverified" } });
  const methodForm = useForm<MethodForm>({ defaultValues: { methodCode: "", methodName: "", description: "", sourceUrl: "", sourceDate: "", verificationStatus: "unverified" } });
  const quotaForm = useForm<QuotaForm>({ defaultValues: { programId: "", methodId: "", quota: "", minimumScore: "", thresholdType: "", combinationCode: "", publicationScope: "", tuitionAmount: "", tuitionPeriod: "", scholarshipDetails: "", sourceUrl: "", sourceTitle: "", sourceDate: "", sourceExcerpt: "", verificationStatus: "unverified", reviewStatus: "pending" } });

  const units = (unitsQuery.data ?? []) as EducationUnit[];
  const programs = (programsQuery.data ?? []) as EducationProgram[];
  const cycles = (cyclesQuery.data ?? []) as EducationCycle[];
  const methods = (methodsQuery.data ?? []) as EducationMethod[];
  const quotas = (quotasQuery.data ?? []) as EducationQuota[];
  const campuses = campusesQuery.data ?? [];
  const selectedSchool = access.school ?? overview.data?.school;
  const selectedCycle = cycles.find(c => c.id === cycleId);
  const normalizedSearch = search.trim().toLowerCase();
  const match = (values: unknown[]) => !normalizedSearch || values.some(v => String(v ?? "").toLowerCase().includes(normalizedSearch));

  const resetPanel = () => {
    setPanel(null);
    unitForm.reset(); programForm.reset(); cycleForm.reset(); methodForm.reset(); quotaForm.reset();
  };
  const submitUnit = unitForm.handleSubmit(async data => {
    await createUnit.mutateAsync({
      ...data, status: "active", sourceReference: null,
      verificationStatus: "unverified", effectiveFrom: null, effectiveTo: null,
    });
    unitForm.reset(); setPanel(null);
  });
  const submitProgram = programForm.handleSubmit(async data => {
    await createProgram.mutateAsync({
      ...data, hierarchyLevel: Number(data.hierarchyLevel), unitId: data.unitId || null,
      campusId: data.campusId || null, parentProgramId: data.parentProgramId || null,
      catalogCode: data.catalogCode || null, effectiveFrom: data.effectiveFrom || null,
      effectiveTo: data.effectiveTo || null, sourceUrl: data.sourceUrl || null,
      sourceTitle: data.sourceTitle || null, sourceDate: data.sourceDate || null,
      verificationStatus: data.sourceUrl && data.sourceDate ? "needs_review" : "unverified",
    });
    programForm.reset(); setPanel(null);
  });
  const submitCycle = cycleForm.handleSubmit(async data => { await createCycle.mutateAsync({
    admissionYear: Number(data.admissionYear), cycleName: data.cycleName.trim(), status: data.status || undefined,
    sourceUrl: data.sourceUrl || null, sourceDate: data.sourceDate || null,
    verificationStatus: data.verificationStatus,
  }); cycleForm.reset(); setPanel(null); });
  const submitMethod = methodForm.handleSubmit(async data => { await createMethod.mutateAsync({
    ...data, description: data.description.trim() || null, sourceUrl: data.sourceUrl || null,
    sourceDate: data.sourceDate || null,
  }); methodForm.reset(); setPanel(null); });
  const submitQuota = quotaForm.handleSubmit(async data => { await createQuota.mutateAsync({
    programId: data.programId, methodId: data.methodId,
    quota: data.quota === "" ? null : Number(data.quota),
    minimumScore: data.minimumScore === "" ? null : Number(data.minimumScore),
    thresholdType: data.thresholdType || null, combinationCode: data.combinationCode || null,
    publicationScope: data.publicationScope || null, tuitionAmount: data.tuitionAmount === "" ? null : Number(data.tuitionAmount),
    tuitionPeriod: data.tuitionPeriod || null, scholarshipDetails: data.scholarshipDetails || null,
    sourceUrl: data.sourceUrl || null, sourceTitle: data.sourceTitle || null, sourceDate: data.sourceDate || null,
    sourceExcerpt: data.sourceExcerpt || null, verificationStatus: data.verificationStatus,
    reviewStatus: "pending",
  }); quotaForm.reset(); setPanel(null); });

  const previewBulkImport = async () => {
    setBulkError(""); setBulkPreview(null);
    const rows = parseCsvRows(bulkCsv);
    if (rows.length < 2) { setBulkError("Dán tiêu đề và ít nhất một dòng dữ liệu CSV."); return; }
    const headers = rows[0]!.map(value => value.replace(/^\uFEFF/, ""));
    if (headers.length !== programCsvHeaders.length || headers.some((header, index) => header !== programCsvHeaders[index])) {
      setBulkError(`Tiêu đề cột phải theo đúng thứ tự: ${programCsvHeaders.join(", ")}`); return;
    }
    if (rows.slice(1).some(row => row.length !== headers.length)) { setBulkError("Số cột của một hoặc nhiều dòng không khớp tiêu đề."); return; }
    const parsedRows = rows.slice(1).map(values => Object.fromEntries(headers.map((header, index) => [header, values[index] ?? ""]))) as unknown as ImportedProgram[];
    setBulkRows(parsedRows);
    setBulkPending(true);
    try {
      const preview = await educationJson<ProgramImportPreview>(`/schools/${schoolId}/programs/import/preview`, {
        method: "POST", body: JSON.stringify({ rows: parsedRows }),
      });
      setBulkPreview(preview);
    } catch (error) { setBulkError(errorText(error)); }
    finally { setBulkPending(false); }
  };
  const commitBulkImport = async () => {
    if (!bulkPreview || bulkPreview.errorCount > 0 || !bulkRows.length) return;
    setBulkPending(true); setBulkError("");
    try {
      await educationJson<{ importedCount: number }>(`/schools/${schoolId}/programs/import`, {
        method: "POST", body: JSON.stringify({ rows: bulkRows }),
      });
      await programsQuery.refetch();
      await overview.refetch();
      setBulkCsv(""); setBulkRows([]); setBulkPreview(null); setShowBulkImport(false);
    } catch (error) { setBulkError(errorText(error)); }
    finally { setBulkPending(false); }
  };
  const reviewQuota = async (quotaId: string, reviewStatus: "approved" | "rejected") => {
    setQuotaReviewPending(quotaId); setQuotaReviewError("");
    try {
      await educationJson(`/schools/${schoolId}/cycles/${cycleId}/quotas/${quotaId}/review`, {
        method: "POST", body: JSON.stringify({
          reviewStatus,
          verificationStatus: reviewStatus === "approved" ? "verified" : "needs_review",
        }),
      });
      await quotasQuery.refetch();
    } catch (error) { setQuotaReviewError(errorText(error)); }
    finally { setQuotaReviewPending(""); }
  };

  const filteredUnits = useMemo(() => units.filter(x => match([x.unitCode, x.unitName, x.unitType, x.status])), [units, normalizedSearch]);
  const filteredPrograms = useMemo(() => programs.filter(x => match([x.programCode, x.programName, x.catalogCode, x.degreeLevel, x.fieldName, x.programVersion, x.hierarchyLevel])), [programs, normalizedSearch]);
  const filteredCycles = useMemo(() => cycles.filter(x => match([x.admissionYear, x.cycleName, x.status, x.source])), [cycles, normalizedSearch]);

  if (!access.isAuthLoaded || (access.isSignedIn && access.isPending)) {
    return <SchoolAdminLayout><div className="mx-auto max-w-3xl py-10 text-sm text-slate-500">Đang tải Khoa & Ngành...</div></SchoolAdminLayout>;
  }

  const cards = [
    { key: "units" as const, title: "Đơn vị đào tạo", count: overview.data?.counts.units ?? units.length, icon: Building2, tone: "violet" },
    { key: "programs" as const, title: "Chương trình", count: overview.data?.counts.programs ?? programs.length, icon: BookOpen, tone: "teal" },
    { key: "cycles" as const, title: "Đợt tuyển sinh", count: overview.data?.counts.cycles ?? cycles.length, icon: Layers3, tone: "amber" },
    { key: "quotas" as const, title: "Dòng chỉ tiêu", count: overview.data?.counts.quotas ?? quotas.length, icon: Target, tone: "rose" },
  ];
  const statColors: Record<string, string> = { violet: "bg-[#fdf3f5] text-[#bd1e46]", teal: "bg-teal-50 text-teal-600", amber: "bg-amber-50 text-amber-600", rose: "bg-rose-50 text-rose-600" };

  return <SchoolAdminLayout><div className="mx-auto max-w-7xl space-y-6">
    <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div><p className="text-xs font-bold uppercase tracking-[0.2em] text-[#bd1e46]">Trường / Khoa & Ngành</p><h1 className="mt-2 text-3xl font-bold tracking-tight text-slate-900">Khoa & Ngành</h1><p className="mt-1 text-sm text-slate-500">Đơn vị, chương trình đào tạo và các nhánh tuyển sinh của trường bạn.</p></div>
      <div className="rounded-2xl border border-[#fbe3e9] bg-white px-4 py-3 text-sm font-semibold text-[#a3193c]" data-testid="school-identity">{selectedSchool?.name} {selectedSchool?.code ? `· ${selectedSchool.code}` : ""}</div>
    </header>
    {canEditAdmissions && <p className="rounded-2xl border border-[#e6e8ed] bg-white px-4 py-3 text-sm text-[#475467]">Đợt tuyển sinh, phương thức, chỉ tiêu và học phí nay khai ở <Link href="/school-admin/admissions" className="font-semibold text-[#bd1e46] hover:underline">Đợt & hồ sơ tuyển sinh</Link>, có mẫu sẵn và nhập cả bảng một lần.</p>}
    <div className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900" data-testid="notice-data-provenance"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" /><div><p className="font-semibold">{canEditCatalog ? "Kiểm tra nguồn trước khi công bố" : "Đang xem danh mục trường mẫu · chỉ đọc"}</p><p className="mt-0.5 text-amber-800/80">{canEditCatalog ? `Danh mục có thể gồm bản ghi nhập chưa xác minh. Bản ghi tạo tại đây lưu cho ${selectedSchool?.name ?? "trường của bạn"}; không sử dụng thông tin demo làm dữ liệu chính thức.` : `Hiển thị dữ liệu danh mục công khai của ${selectedSchool?.name ?? "HUTECH"}. Không cần đăng nhập để xem; không thể sửa hoặc xem hồ sơ cá nhân nếu chưa được cấp quyền. Dữ liệu nhập chưa xác minh không phải thông tin công bố chính thức.`}</p></div></div>
    <QueryState query={overview} label="trường đang xem" />
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{cards.map(card => { const Icon = card.icon; const editable = card.key === "quotas" ? canEditAdmissions : canEditCatalog; return <div key={card.key} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-left shadow-sm"><span className={`flex h-10 w-10 items-center justify-center rounded-xl ${statColors[card.tone]}`}><Icon className="h-5 w-5" /></span><span><strong className="block text-xl text-slate-900">{card.count}</strong><span className="text-xs text-slate-500">{card.title}</span></span>{editable && <button type="button" className="ml-auto rounded-lg px-2 py-1 text-xs font-semibold text-[#a3193c] hover:bg-[#fdf3f5]" onClick={() => setPanel(card.key)} data-testid={`card-${card.key}`}>Thêm</button>}</div>; })}</div>
    <SchoolEducationTree schoolName={selectedSchool?.name ?? "Trường của bạn"} units={units} programs={programs} cycles={cycles} methods={methods} quotas={quotas} selectedCycleId={cycleId} onSelectCycle={setCycleId} />
    <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm md:flex-row md:items-center"><div className="relative flex-1"><Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" /><Input className="pl-9" placeholder="Tìm mã, tên, ngành hoặc trạng thái..." value={search} onChange={e => setSearch(e.target.value)} data-testid="input-search-catalog" /></div><div className="flex items-center gap-2 text-xs text-slate-500"><SlidersHorizontal className="h-4 w-4" />{selectedCycle ? `Đang xem: ${selectedCycle.cycleName}` : "Chọn đợt để xem phương thức và chỉ tiêu"}</div></div>
    <div className="grid gap-6 xl:grid-cols-[1fr_1fr]">
      <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"><SectionTitle title="Đơn vị đào tạo" count={filteredUnits.length} action={canEditCatalog ? () => setPanel("units") : undefined} /><QueryState query={unitsQuery} label="đơn vị đào tạo" />{!unitsQuery.isLoading && !unitsQuery.isError && (filteredUnits.length ? <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr className="border-b text-xs uppercase tracking-wide text-slate-400"><th className="pb-3">Mã</th><th className="pb-3">Tên đơn vị</th><th className="pb-3">Loại</th><th className="pb-3">Trạng thái</th></tr></thead><tbody className="divide-y">{filteredUnits.map(x => <tr key={x.id} data-testid={`row-unit-${x.id}`}><td className="py-3 font-mono text-xs text-[#a3193c]">{x.unitCode}</td><td className="py-3 font-medium text-slate-800">{x.unitName}</td><td className="py-3 text-slate-500">{x.unitType}</td><td className="py-3"><Badge variant="outline">{STATUS_VI[x.status] ?? x.status}</Badge></td></tr>)}</tbody></table></div> : <div className="mt-4"><EmptyState label="đơn vị đào tạo" /></div>)}</section>
       <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm">
         <div className="flex flex-wrap items-start justify-between gap-2">
           <SectionTitle title="Chương trình đào tạo" count={filteredPrograms.length} action={canEditCatalog ? () => setPanel("programs") : undefined} />
           {canEditCatalog && <Button size="sm" variant="outline" onClick={() => { setBulkError(""); setBulkPreview(null); setShowBulkImport(true); }} data-testid="button-program-import"><FileUp className="h-4 w-4" />Nhập CSV</Button>}
         </div>
         <QueryState query={programsQuery} label="chương trình" />
         {!programsQuery.isLoading && !programsQuery.isError && (filteredPrograms.length ? <div className="mt-4 space-y-2">{filteredPrograms.map(x => {
           const parent = programs.find(program => program.id === x.parentProgramId);
           const campus = campuses.find(item => item.id === x.campusId);
           return <div key={x.id} className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 px-3 py-3" data-testid={`row-program-${x.id}`}>
             <div className="min-w-0"><p className="truncate font-medium text-slate-800">{x.programName}</p>
               <p className="mt-0.5 text-xs text-slate-500"><span className="font-mono text-[#a3193c]">{x.programCode}</span> · Cấp {x.hierarchyLevel} · Phiên bản {x.programVersion} · {x.degreeLevel}</p>
               <p className="text-xs text-slate-500">Mã chuẩn: {x.catalogCode || "Chưa gắn"} · Cha: {parent?.programName || "—"} · Cơ sở: {campus?.name || "Chưa gắn"}</p>
               <p className="text-xs text-slate-500">Hiệu lực: {x.effectiveFrom || "Chưa công bố"} – {x.effectiveTo || "Chưa công bố"} · Xác minh: {x.verificationStatus === "verified" ? "Đã xác minh" : "Chưa xác minh"}</p>
             </div><Badge variant="outline">{STATUS_VI[x.status] ?? x.status}</Badge>
           </div>;
         })}</div> : <div className="mt-4"><EmptyState label="chương trình đào tạo" /></div>)}
         {showBulkImport && <div className="mt-5 rounded-2xl border border-[#efb8c5] bg-[#fdf3f5]/50 p-4" data-testid="panel-program-import">
           <div className="flex flex-wrap items-start justify-between gap-2"><div><h3 className="font-bold text-slate-900">Nhập nhiều chương trình từ CSV</h3><p className="mt-1 text-xs text-slate-600">Mỗi dòng là một cấp trong cây. Dòng cha phải đứng trước dòng con; nhập mã cha và phiên bản nếu mã đó có nhiều phiên bản.</p></div><Button size="sm" variant="ghost" onClick={() => { setShowBulkImport(false); setBulkPreview(null); setBulkError(""); }}>Đóng</Button></div>
           <p className="mt-3 break-all rounded-lg bg-white px-3 py-2 font-mono text-[10px] text-slate-600">{programCsvHeaders.join(",")}</p>
           <div className="mt-3 flex flex-wrap items-center gap-2"><label className="cursor-pointer rounded-lg border bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50">Chọn tệp CSV<input type="file" accept=".csv,text/csv" className="sr-only" onChange={async event => {
             const file = event.target.files?.[0]; if (!file) return;
             try { setBulkCsv(await file.text()); setBulkPreview(null); setBulkError(""); } catch { setBulkError("Không đọc được tệp CSV."); }
             event.target.value = "";
           }} /></label><span className="text-xs text-slate-500">hoặc dán CSV bên dưới</span></div>
           <textarea rows={6} value={bulkCsv} onChange={event => { setBulkCsv(event.target.value); setBulkPreview(null); setBulkError(""); }} className="mt-2 w-full rounded-lg border border-slate-200 bg-white p-3 font-mono text-xs" placeholder={`${programCsvHeaders.join(",")}\nL01,Lĩnh vực mẫu,1,STD-01,,,,Đại học,,,,,,,`} />
           {bulkError && <p role="alert" className="mt-2 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{bulkError}</p>}
           <div className="mt-3 flex flex-wrap gap-2"><Button size="sm" variant="outline" disabled={bulkPending || !bulkCsv.trim()} onClick={() => void previewBulkImport()}><FileCheck2 className="h-4 w-4" />{bulkPending && !bulkPreview ? "Đang kiểm tra…" : "Xem trước & kiểm tra"}</Button>
             {bulkPreview && <span className={`self-center text-xs font-semibold ${bulkPreview.errorCount ? "text-rose-700" : "text-emerald-700"}`}>{bulkPreview.validCount} hợp lệ · {bulkPreview.errorCount} lỗi</span>}
             {bulkPreview && bulkPreview.errorCount === 0 && <Button size="sm" disabled={bulkPending || !bulkPreview.rows.length} onClick={() => void commitBulkImport()}>{bulkPending ? "Đang ghi…" : `Ghi ${bulkPreview.validCount} dòng`}</Button>}
           </div>
           {bulkPreview && <div className="mt-3 max-h-56 space-y-2 overflow-auto">{bulkPreview.rows.map(row => <div key={row.rowNumber} className={`rounded-lg border p-2 text-xs ${row.valid ? "border-emerald-100 bg-white" : "border-rose-200 bg-rose-50"}`}><strong>Dòng {row.rowNumber + 1}: {row.programCode} · {row.programName}</strong>{row.errors.length > 0 && <ul className="mt-1 list-disc pl-5">{row.errors.map((error, index) => <li key={index}>{error}</li>)}</ul>}</div>)}</div>}
         </div>}
       </section>
       <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"><SectionTitle title="Đợt tuyển sinh" count={filteredCycles.length} action={canEditCatalog ? () => setPanel("cycles") : undefined} /><QueryState query={cyclesQuery} label="đợt tuyển sinh" />{!cyclesQuery.isLoading && !cyclesQuery.isError && (filteredCycles.length ? <div className="mt-4 space-y-2">{filteredCycles.map(x => <button key={x.id} className={`flex w-full items-center justify-between rounded-xl border px-3 py-3 text-left ${cycleId === x.id ? "border-[#efb8c5] bg-[#fdf3f5]" : "border-slate-100 bg-slate-50 hover:border-[#efb8c5]"}`} onClick={() => setCycleId(x.id)} data-testid={`row-cycle-${x.id}`}><div><p className="font-semibold text-slate-800">{x.cycleName}</p><p className="mt-0.5 text-xs text-slate-500">{x.admissionYear} · Nguồn: {x.sourceUrl || x.source || "Chưa ghi nhận"} · {x.sourceDate || "Chưa ghi ngày nguồn"}</p></div><Badge variant="outline">{x.verificationStatus === "verified" ? "Đã xác minh" : x.status}</Badge></button>)}</div> : <div className="mt-4"><EmptyState label="đợt tuyển sinh" /></div>)}</section>
        <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-bold text-slate-900">Phương thức & chỉ tiêu</h2><p className="mt-1 text-xs text-slate-500">{selectedCycle ? `${selectedCycle.admissionYear} · ${selectedCycle.cycleName}` : "Chưa chọn đợt tuyển sinh"}</p></div>{canEditAdmissions && <div className="flex gap-2"><Button size="sm" variant="outline" disabled={!cycleId} onClick={() => setPanel("methods")} data-testid="button-add-method"><Plus className="h-3.5 w-3.5" />Phương thức</Button><Button size="sm" disabled={!cycleId} onClick={() => setPanel("quotas")} data-testid="button-add-quota"><Plus className="h-3.5 w-3.5" />Chỉ tiêu</Button></div>}</div>{quotaReviewError && <p role="alert" className="mt-3 rounded-lg bg-rose-50 p-2 text-xs text-rose-700">{quotaReviewError}</p>}{!cycleId ? <div className="mt-5 rounded-2xl bg-slate-50 px-5 py-10 text-center text-sm text-slate-400">Chọn một đợt tuyển sinh để xem dữ liệu.</div> : <><QueryState query={methodsQuery} label="phương thức" />{!methodsQuery.isLoading && !methodsQuery.isError && (methods.length ? <div className="mt-4 space-y-2">{methods.filter(x => match([x.methodCode, x.methodName, x.description])).map(x => <div key={x.id} className="rounded-xl border border-slate-100 p-3" data-testid={`row-method-${x.id}`}><p className="font-medium text-slate-800">{x.methodName}</p><p className="text-xs text-slate-500"><span className="font-mono text-[#a3193c]">{x.methodCode}</span>{x.description ? ` · ${x.description}` : ""}</p><p className="text-xs text-slate-500">Nguồn: {x.sourceUrl || "Chưa ghi"} · {x.sourceDate || "Chưa ghi ngày"}</p></div>)}</div> : <div className="mt-4"><EmptyState label="phương thức tuyển sinh" /></div>)}<div className="mt-5 border-t border-slate-100 pt-4"><p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-400">Chỉ tiêu, điểm, học phí và học bổng theo đợt</p><QueryState query={quotasQuery} label="chỉ tiêu" />{!quotasQuery.isLoading && !quotasQuery.isError && (quotas.length ? <div className="space-y-2">{quotas.filter(x => match([x.programId, x.methodId, x.quota, x.minimumScore, x.thresholdType, x.combinationCode, x.publicationScope])).map(x => <div key={x.id} className="rounded-xl bg-slate-50 px-3 py-3 text-sm" data-testid={`row-quota-${x.id}`}><div className="flex flex-wrap justify-between gap-2"><span className="font-medium text-slate-700">{programs.find(p => p.id === x.programId)?.programName ?? x.programId} · {methods.find(m => m.id === x.methodId)?.methodName ?? ""}{x.combinationCode ? ` · ${x.combinationCode}` : ""}</span><span className="font-semibold text-slate-800">{x.quota ?? "Chưa công bố"} chỉ tiêu · {x.minimumScore ?? "Chưa công bố"} điểm</span></div><p className="mt-1 text-xs text-slate-500">Phạm vi: {x.publicationScope || "Chưa ghi"} · Học phí: {x.tuitionAmount ?? "Chưa công bố"}{x.tuitionPeriod ? ` / ${x.tuitionPeriod}` : ""} · Học bổng: {x.scholarshipDetails || "Chưa công bố"}</p><p className="mt-1 text-xs text-slate-500">Nguồn: {x.sourceUrl || "Chưa ghi"} · {x.sourceDate || "Chưa ghi ngày"} · Xác minh: {x.verificationStatus} · Duyệt: {x.reviewStatus}</p>{x.sourceExcerpt && <p className="mt-1 line-clamp-3 text-xs text-slate-600"><span className="font-semibold">{x.sourceTitle || "Trích đoạn nguồn"}:</span> {x.sourceExcerpt}</p>}{canReviewQuotas && x.reviewStatus === "pending" && <div className="mt-2 flex gap-2"><Button size="sm" variant="outline" disabled={quotaReviewPending === x.id} onClick={() => void reviewQuota(x.id, "rejected")}>Từ chối</Button><Button size="sm" disabled={quotaReviewPending === x.id || !x.sourceUrl?.startsWith("https://") || !x.sourceDate || !x.sourceExcerpt?.trim()} onClick={() => void reviewQuota(x.id, "approved")}>{quotaReviewPending === x.id ? "Đang duyệt…" : "Duyệt"}</Button></div>}</div>)}</div> : <EmptyState label="chỉ tiêu" />)}</div></>}</section>
    </div>
     {panel && (panel === "methods" || panel === "quotas" ? canEditAdmissions : canEditCatalog) && <CreatePanel panel={panel} onClose={resetPanel} unitForm={unitForm} programForm={programForm} cycleForm={cycleForm} methodForm={methodForm} quotaForm={quotaForm} submitUnit={submitUnit} submitProgram={submitProgram} submitCycle={submitCycle} submitMethod={submitMethod} submitQuota={submitQuota} pending={[createUnit, createProgram, createCycle, createMethod, createQuota][["units", "programs", "cycles", "methods", "quotas"].indexOf(panel)].isPending} errors={[createUnit, createProgram, createCycle, createMethod, createQuota][["units", "programs", "cycles", "methods", "quotas"].indexOf(panel)].error} units={units} programs={programs} methods={methods} campuses={campuses} />}
  </div></SchoolAdminLayout>;
}

function SectionTitle({ title, count, action }: { title: string; count: number; action?: () => void }) {
  return <div className="flex items-center justify-between"><div><h2 className="font-bold text-slate-900">{title}</h2><p className="mt-1 text-xs text-slate-500">{count} bản ghi</p></div>{action && <Button variant="ghost" size="sm" className="text-[#bd1e46]" onClick={action} data-testid={`button-add-${title}`}><Plus className="h-4 w-4" />Thêm</Button>}</div>;
}

type PanelProps = {
  panel: Exclude<Panel, null>; onClose: () => void; pending: boolean; errors: unknown;
  unitForm: ReturnType<typeof useForm<UnitForm>>; programForm: ReturnType<typeof useForm<ProgramForm>>; cycleForm: ReturnType<typeof useForm<CycleForm>>; methodForm: ReturnType<typeof useForm<MethodForm>>; quotaForm: ReturnType<typeof useForm<QuotaForm>>;
  submitUnit: () => void; submitProgram: () => void; submitCycle: () => void; submitMethod: () => void; submitQuota: () => void;
  units: EducationUnit[]; programs: EducationProgram[]; methods: EducationMethod[]; campuses: EducationCampus[];
};

function CreatePanel({ panel, onClose, pending, errors, unitForm, programForm, cycleForm, methodForm, quotaForm, submitUnit, submitProgram, submitCycle, submitMethod, submitQuota, units, programs, methods, campuses }: PanelProps) {
  const titles: Record<Exclude<Panel, null>, string> = { units: "Thêm đơn vị đào tạo", programs: "Thêm chương trình đào tạo", cycles: "Thêm đợt tuyển sinh", methods: "Thêm phương thức tuyển sinh", quotas: "Thêm cấu hình chỉ tiêu" };
  const formMap = { units: unitForm, programs: programForm, cycles: cycleForm, methods: methodForm, quotas: quotaForm };
  const submitMap = { units: submitUnit, programs: submitProgram, cycles: submitCycle, methods: submitMethod, quotas: submitQuota };
  const form = formMap[panel];
  const level = Number(programForm.watch("hierarchyLevel"));
  const parentCandidates = programs.filter(program => program.hierarchyLevel === level - 1);
  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/40 p-0 sm:items-center sm:p-5" onClick={onClose}><div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white shadow-2xl sm:rounded-3xl" onClick={e => e.stopPropagation()}><div className="flex items-start justify-between border-b border-slate-100 px-6 py-5"><div><p className="text-xs font-bold uppercase tracking-[0.16em] text-[#bd1e46]">Tạo bản ghi</p><h2 className="mt-1 text-xl font-bold text-slate-900">{titles[panel]}</h2></div><button onClick={onClose} className="rounded-lg p-2 text-slate-400 hover:bg-slate-100" data-testid="button-close-create"><X className="h-5 w-5" /></button></div><FormProvider {...(form as any)}><form onSubmit={submitMap[panel]} className="space-y-4 p-6">
    {panel === "units" && <><Field label="Mã đơn vị" name="unitCode" register={unitForm.register} required /><Field label="Tên đơn vị" name="unitName" register={unitForm.register} required /><SelectField label="Loại đơn vị" name="unitType" register={unitForm.register} options={["Khoa", "Viện", "Trung tâm", "Bộ môn"]} /></>}
    {panel === "programs" && <>
      <SelectField label="Cấp phân loại (1–5)" name="hierarchyLevel" register={programForm.register} options={["1", "2", "3", "4", "5"]} labels={["1 · Lĩnh vực", "2 · Ngành", "3 · Chuyên ngành", "4 · Chương trình", "5 · Hướng/chương trình chi tiết"]} />
      {level > 1 && <SelectField label="Cấp cha" name="parentProgramId" register={programForm.register} options={["", ...parentCandidates.map(x => x.id)]} labels={["Chọn cấp cha", ...parentCandidates.map(x => `${x.programCode} · ${x.programName} · v${x.programVersion}`)]} required />}
      <Field label="Mã do trường công bố" name="programCode" register={programForm.register} required />
      <Field label="Tên do trường công bố" name="programName" register={programForm.register} required />
      <Field label="Mã danh mục chuẩn độc lập" name="catalogCode" register={programForm.register} required={false} />
      <Field label="Phiên bản chương trình" name="programVersion" register={programForm.register} required />
      <SelectField label="Bậc đào tạo" name="degreeLevel" register={programForm.register} options={["Đại học", "Cao đẳng", "Thạc sĩ", "Tiến sĩ"]} />
      <SelectField label="Đơn vị phụ trách" name="unitId" register={programForm.register} options={["", ...units.map(x => x.id)]} labels={["Chưa gắn", ...units.map(x => `${x.unitCode} · ${x.unitName}`)]} />
      <SelectField label="Cơ sở đào tạo" name="campusId" register={programForm.register} options={["", ...campuses.map(x => x.id)]} labels={["Chưa gắn", ...campuses.map(x => `${x.name}${x.code ? ` · ${x.code}` : ""}`)]} />
      <Field label="Hiệu lực từ" name="effectiveFrom" type="date" register={programForm.register} required={false} />
      <Field label="Hiệu lực đến" name="effectiveTo" type="date" register={programForm.register} required={false} />
      <Field label="URL nguồn chính thức" name="sourceUrl" type="url" register={programForm.register} required={false} />
      <Field label="Tiêu đề nguồn" name="sourceTitle" register={programForm.register} required={false} />
      <Field label="Ngày nguồn" name="sourceDate" type="date" register={programForm.register} required={false} />
      <p className="sm:col-span-2 text-xs text-slate-500">Thiếu nguồn hoặc ngày nguồn thì bản ghi giữ trạng thái chưa xác minh. Không tự điền hiệu lực nếu trường chưa công bố.</p>
    </>}
    {panel === "cycles" && <>
      <Field label="Năm tuyển sinh" name="admissionYear" type="number" register={cycleForm.register} required />
      <Field label="Tên đợt" name="cycleName" register={cycleForm.register} required />
      <SelectField label="Trạng thái đợt" name="status" register={cycleForm.register} options={["draft", "active", "closed"]} labels={["Bản nháp", "Đang mở", "Đã đóng"]} />
      <Field label="URL nguồn" name="sourceUrl" type="url" register={cycleForm.register} required={false} />
      <Field label="Ngày nguồn" name="sourceDate" type="date" register={cycleForm.register} required={false} />
      <SelectField label="Xác minh" name="verificationStatus" register={cycleForm.register} options={["unverified", "needs_review", "not_published"]} labels={["Chưa xác minh", "Cần rà soát", "Chưa công bố"]} />
    </>}
    {panel === "methods" && <>
      <Field label="Mã phương thức" name="methodCode" register={methodForm.register} required />
      <Field label="Tên phương thức" name="methodName" register={methodForm.register} required />
      <Field label="Mô tả (không bắt buộc)" name="description" register={methodForm.register} required={false} />
      <Field label="URL nguồn" name="sourceUrl" type="url" register={methodForm.register} required={false} />
      <Field label="Ngày nguồn" name="sourceDate" type="date" register={methodForm.register} required={false} />
      <SelectField label="Xác minh" name="verificationStatus" register={methodForm.register} options={["unverified", "needs_review", "not_published"]} labels={["Chưa xác minh", "Cần rà soát", "Chưa công bố"]} />
    </>}
    {panel === "quotas" && <>
      <SelectField label="Chương trình" name="programId" register={quotaForm.register} options={programs.filter(x => x.hierarchyLevel >= 4).map(x => x.id)} labels={programs.filter(x => x.hierarchyLevel >= 4).map(x => `${x.programCode} · ${x.programName} · v${x.programVersion}`)} required />
      <SelectField label="Phương thức" name="methodId" register={quotaForm.register} options={methods.map(x => x.id)} labels={methods.map(x => `${x.methodCode} · ${x.methodName}`)} required />
      <Field label="Chỉ tiêu (để trống nếu chưa công bố)" name="quota" type="number" register={quotaForm.register} required={false} />
      <Field label="Điểm sàn/ngưỡng (để trống nếu chưa công bố)" name="minimumScore" type="number" step="0.001" register={quotaForm.register} required={false} />
      <Field label="Tổ hợp môn (nếu áp dụng)" name="combinationCode" register={quotaForm.register} required={false} />
      <Field label="Phạm vi công bố (cơ sở/đối tượng/điều kiện)" name="publicationScope" register={quotaForm.register} required={false} />
      <Field label="Học phí" name="tuitionAmount" type="number" step="0.01" register={quotaForm.register} required={false} />
      <Field label="Kỳ tính học phí" name="tuitionPeriod" register={quotaForm.register} required={false} />
      <TextareaField label="Học bổng/điều kiện" name="scholarshipDetails" register={quotaForm.register} />
      <Field label="URL nguồn chính thức" name="sourceUrl" type="url" register={quotaForm.register} required={false} />
      <Field label="Tiêu đề nguồn" name="sourceTitle" register={quotaForm.register} required={false} />
      <Field label="Ngày nguồn" name="sourceDate" type="date" register={quotaForm.register} required={false} />
      <TextareaField label="Trích đoạn nguồn" name="sourceExcerpt" register={quotaForm.register} />
      <SelectField label="Xác minh" name="verificationStatus" register={quotaForm.register} options={["unverified", "needs_review", "not_published"]} labels={["Chưa xác minh", "Cần rà soát", "Chưa công bố"]} />
      <p className="sm:col-span-2 text-xs text-slate-500">Các ô để trống được lưu là chưa có thông tin, không thay bằng số liệu năm trước.</p>
    </>}
    <FormError error={errors} /><div className="flex justify-end gap-2 border-t border-slate-100 pt-4"><Button type="button" variant="outline" onClick={onClose} data-testid="button-cancel-create">Hủy</Button><Button type="submit" disabled={pending} className="bg-[#bd1e46] hover:bg-[#a3193c]" data-testid="button-submit-create">{pending ? "Đang lưu..." : <><Check className="h-4 w-4" />Lưu bản ghi</>}</Button></div>
  </form></FormProvider></div></div>;
}

function Field({ label, name, register, type = "text", required, step }: { label: string; name: string; register: (name: any, options?: any) => any; type?: string; required?: boolean; step?: string }) {
  return <label className="block"><span className={labelClass}>{label}{required && <span className="text-rose-500"> *</span>}</span><Input className={`mt-1.5 ${inputClass}`} type={type} step={step} {...register(name, required ? { required: "Trường này không được để trống" } : {})} data-testid={`input-${name}`} /></label>;
}

function TextareaField({ label, name, register }: { label: string; name: string; register: (name: any, options?: any) => any }) {
  return <label className="block sm:col-span-2"><span className={labelClass}>{label}</span><textarea rows={3} maxLength={3000} className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white p-3 text-sm" {...register(name)} data-testid={`textarea-${name}`} /></label>;
}

function SelectField({ label, name, register, options, labels, required }: { label: string; name: string; register: (name: any, options?: any) => any; options: string[]; labels?: string[]; required?: boolean }) {
  return <label className="block"><span className={labelClass}>{label}{required && <span className="text-rose-500"> *</span>}</span><select className={`${selectClass} mt-1.5`} {...register(name, required ? { required: "Vui lòng chọn giá trị" } : {})} data-testid={`select-${name}`}>{options.map((option, index) => <option key={`${option}-${index}`} value={option}>{labels?.[index] ?? option}</option>)}</select></label>;
}