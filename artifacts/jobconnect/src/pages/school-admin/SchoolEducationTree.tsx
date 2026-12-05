import { Link } from "wouter";
import type { ReactNode } from "react";
import {
  ArrowDown,
  ArrowRight,
  BookOpen,
  Building2,
  ChevronRight,
  ClipboardList,
  GraduationCap,
  Landmark,
  Layers3,
  Link2,
  Users,
} from "lucide-react";
import type {
  EducationCycle,
  EducationMethod,
  EducationProgram,
  EducationQuota,
  EducationUnit,
} from "@/hooks/use-education-catalog";

type SchoolEducationTreeProps = {
  schoolName: string;
  units: EducationUnit[];
  programs: EducationProgram[];
  cycles: EducationCycle[];
  methods: EducationMethod[];
  quotas: EducationQuota[];
  selectedCycleId: string;
  onSelectCycle: (id: string) => void;
};

const workflow = (view: string) => `/school-admin/education/workflow?view=${view}`;
const governance = (view: string) => `/school-admin/education/governance?view=${view}`;

function BranchLabel({
  icon: Icon,
  children,
  count,
  tone = "violet",
}: {
  icon: typeof Building2;
  children: ReactNode;
  count?: number;
  tone?: "violet" | "teal" | "amber";
}) {
  const tones = {
    violet: "border-violet-200 bg-violet-50 text-violet-800",
    teal: "border-teal-200 bg-teal-50 text-teal-800",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
  };
  return (
    <div className={`flex items-center gap-2 rounded-xl border px-3 py-2.5 text-sm font-bold ${tones[tone]}`}>
      <Icon className="h-4 w-4 shrink-0 opacity-70" aria-hidden="true" />
      <span>{children}</span>
      {typeof count === "number" && (
        <span className="ml-auto rounded-full bg-white/80 px-2 py-0.5 text-xs font-semibold tabular-nums">
          {count}
        </span>
      )}
    </div>
  );
}

function DownstreamLink({
  href,
  children,
  icon: Icon = ChevronRight,
  muted = false,
}: {
  href: string;
  children: ReactNode;
  icon?: typeof ChevronRight;
  muted?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group flex min-h-10 items-center gap-2 rounded-lg border px-3 py-2 text-sm transition-colors ${
        muted
          ? "border-slate-200 bg-slate-50 text-slate-700 hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800"
          : "border-violet-100 bg-white text-slate-700 shadow-sm hover:border-violet-300 hover:bg-violet-50 hover:text-violet-800"
      }`}
      data-testid={`link-tree-${String(children).toLowerCase().replace(/\s+/g, "-")}`}
    >
      <Icon className="h-4 w-4 shrink-0 text-violet-400 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      <span>{children}</span>
      <Link2 className="ml-auto h-3.5 w-3.5 text-slate-300 group-hover:text-violet-400" aria-hidden="true" />
    </Link>
  );
}

function ProgramList({
  unit,
  programs,
}: {
  unit?: EducationUnit;
  programs: EducationProgram[];
}) {
  const unitPrograms = programs.filter((program) => (unit ? program.unitId === unit.id : !program.unitId));
  if (!unitPrograms.length) return null;
  return (
    <div className="ml-3 border-l border-dashed border-violet-200 pl-3 sm:ml-5 sm:pl-4">
      <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
        <BookOpen className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
        NGÀNH/CHƯƠNG TRÌNH
        <span className="font-mono text-[11px] text-slate-400">{unitPrograms.length}</span>
      </div>
      <div className="space-y-1.5">
        {unitPrograms.map((program) => (
          <div key={program.id} className="rounded-lg border border-slate-200 bg-white px-3 py-2" data-testid={`tree-program-${program.id}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <span className="text-sm font-semibold text-slate-800">{program.programName}</span>
              <span className="font-mono text-[11px] text-violet-600">{program.programCode}</span>
            </div>
            <p className="mt-0.5 text-xs text-slate-500">
              {program.degreeLevel}
              {program.fieldName ? ` · ${program.fieldName}` : ""}
            </p>
          </div>
        ))}
      </div>
       <DownstreamLink href={workflow("academic")} icon={Users} muted>
        SINH VIÊN
      </DownstreamLink>
    </div>
  );
}

export default function SchoolEducationTree({
  schoolName,
  units,
  programs,
  cycles,
  methods,
  quotas,
  selectedCycleId,
  onSelectCycle,
}: SchoolEducationTreeProps) {
  const selectedCycle = cycles.find((cycle) => cycle.id === selectedCycleId);
  const selectedMethods = methods.filter((method) => method.admissionCycleId === selectedCycleId);
  const selectedQuotas = quotas.filter((quota) => quota.admissionCycleId === selectedCycleId);
  const unassignedPrograms = programs.filter((program) => !program.unitId);

  return (
    <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm" aria-labelledby="education-tree-title">
      <div className="border-b border-slate-100 bg-gradient-to-br from-violet-50 via-white to-slate-50 px-5 py-5 sm:px-7">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-violet-500">Bản đồ dữ liệu trường</p>
            <h2 id="education-tree-title" className="mt-1.5 flex items-center gap-2 text-xl font-bold tracking-tight text-slate-900">
              <Landmark className="h-5 w-5 text-violet-600" aria-hidden="true" />
              Quan hệ giáo dục
            </h2>
            <p className="mt-1 max-w-2xl text-sm text-slate-500">
              {schoolName} · Các bản ghi dưới đây phản ánh dữ liệu hiện có, không mặc định là đã xác minh.
            </p>
          </div>
          <span className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-500">
            {units.length} đơn vị · {programs.length} chương trình · {cycles.length} đợt
          </span>
        </div>
      </div>

      <div className="grid gap-5 p-4 sm:p-6 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="min-w-0">
          <BranchLabel icon={Landmark} count={1}>TRƯỜNG</BranchLabel>
           <div className="ml-3 mt-3 max-h-[620px] space-y-3 overflow-y-auto border-l-2 border-violet-100 pl-3 pr-2 sm:ml-5 sm:pl-5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.12em] text-slate-500">
              <Building2 className="h-3.5 w-3.5 text-violet-500" aria-hidden="true" />
              ĐƠN VỊ/KHOA/VIỆN
              <span className="font-mono text-[11px] text-slate-400">{units.length}</span>
            </div>
            {units.map((unit) => (
              <div key={unit.id} className="space-y-2" data-testid={`tree-unit-${unit.id}`}>
                <div className="rounded-xl border border-violet-200 bg-violet-50/60 px-3 py-2.5">
                  <p className="text-sm font-semibold text-slate-800">{unit.unitName}</p>
                  <p className="mt-0.5 text-xs text-violet-700">{unit.unitCode} · {unit.unitType}</p>
                </div>
                <ProgramList unit={unit} programs={programs} />
              </div>
            ))}
            {unassignedPrograms.length > 0 && (
              <div className="space-y-2" data-testid="tree-unit-unassigned">
                <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 py-2.5">
                  <p className="text-sm font-semibold text-slate-700">Chưa gán đơn vị</p>
                  <p className="mt-0.5 text-xs text-slate-500">Các chương trình chưa có liên kết đơn vị</p>
                </div>
                <ProgramList programs={programs} />
              </div>
            )}
             <DownstreamLink href={workflow("academic")} icon={Users}>
              SINH VIÊN
            </DownstreamLink>
          </div>
        </div>

        <div className="min-w-0">
          <BranchLabel icon={Layers3} count={cycles.length} tone="amber">ĐỢT TUYỂN SINH</BranchLabel>
          <div className="ml-3 mt-3 space-y-3 border-l-2 border-amber-100 pl-3 sm:ml-5 sm:pl-5">
            {cycles.length === 0 ? (
              <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">Chưa có đợt tuyển sinh.</p>
            ) : (
              cycles.map((cycle) => (
                <button
                  key={cycle.id}
                  type="button"
                  onClick={() => onSelectCycle(cycle.id)}
                  className={`w-full rounded-xl border p-3 text-left transition-colors ${selectedCycleId === cycle.id ? "border-amber-300 bg-amber-50 shadow-sm" : "border-slate-200 bg-white hover:border-amber-200 hover:bg-amber-50/40"}`}
                  data-testid={`button-tree-cycle-${cycle.id}`}
                  aria-pressed={selectedCycleId === cycle.id}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-semibold text-slate-800">{cycle.cycleName}</span>
                    <span className="font-mono text-xs text-amber-700">{cycle.admissionYear}</span>
                  </div>
                   <p className="mt-1 text-xs text-slate-500">
                     {cycle.status}{selectedCycleId === cycle.id ? ` · ${selectedMethods.length} phương thức · ${selectedQuotas.length} dòng chỉ tiêu` : " · Chọn để xem phương thức và chỉ tiêu"}
                   </p>
                </button>
              ))
            )}
            {selectedCycle && (
              <div className="space-y-2 rounded-2xl border border-amber-200 bg-amber-50/50 p-3" data-testid={`tree-selected-cycle-${selectedCycle.id}`}>
                <p className="text-xs font-bold uppercase tracking-[0.12em] text-amber-800">Đang chọn · {selectedCycle.cycleName}</p>
                <BranchLabel icon={ClipboardList} count={selectedMethods.length} tone="teal">PHƯƠNG THỨC</BranchLabel>
                {selectedMethods.length > 0 && (
                   <ul className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-teal-100 bg-white/70 p-2" aria-label="Phương thức của đợt tuyển sinh">
                    {selectedMethods.map((method) => (
                      <li key={method.id} className="flex items-baseline gap-2 text-xs text-slate-700" data-testid={`tree-method-${method.id}`}>
                        <span className="font-mono text-teal-700">{method.methodCode}</span>
                        <span>{method.methodName}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <BranchLabel icon={GraduationCap} count={selectedQuotas.length} tone="teal">CHỈ TIÊU</BranchLabel>
                {selectedQuotas.length > 0 && (
                   <ul className="max-h-48 space-y-1 overflow-y-auto rounded-lg border border-teal-100 bg-white/70 p-2" aria-label="Chỉ tiêu của đợt tuyển sinh">
                    {selectedQuotas.map((quota) => (
                      <li key={quota.id} className="flex items-baseline justify-between gap-2 text-xs text-slate-700" data-testid={`tree-quota-${quota.id}`}>
                        <span className="truncate">{programs.find((program) => program.id === quota.programId)?.programName ?? quota.programId}</span>
                         <span className="shrink-0 font-semibold text-teal-700">{quota.quota ?? "Chưa xác minh"}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
             <DownstreamLink href={workflow("admissions")} icon={Users}>THÍ SINH</DownstreamLink>
            <div className="grid gap-2 sm:grid-cols-2">
               <DownstreamLink href={workflow("admissions")}>NGUYỆN VỌNG</DownstreamLink>
               <DownstreamLink href={workflow("admissions")}>KẾT QUẢ XÉT TUYỂN</DownstreamLink>
               <DownstreamLink href={workflow("success")}>NHẬP HỌC</DownstreamLink>
               <DownstreamLink href={workflow("academic")} icon={Users}>SINH VIÊN</DownstreamLink>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-5 sm:px-6">
        <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-slate-500">
          <ArrowDown className="h-4 w-4 text-violet-500" aria-hidden="true" />
          DÒNG ĐỜI HỌC TẬP
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
           <DownstreamLink href={workflow("academic")} icon={Layers3}>KHÓA TUYỂN SINH</DownstreamLink>
           <DownstreamLink href={workflow("academic")} icon={ArrowRight}>LỚP</DownstreamLink>
           <DownstreamLink href={workflow("academic")} icon={ClipboardList}>ĐĂNG KÝ HỌC PHẦN</DownstreamLink>
           <DownstreamLink href={workflow("academic")} icon={BookOpen}>ĐIỂM</DownstreamLink>
           <DownstreamLink href={governance("finance")} icon={Landmark}>HỌC PHÍ</DownstreamLink>
           <DownstreamLink href={governance("finance")} icon={ArrowRight}>LỊCH SỬ TRẠNG THÁI</DownstreamLink>
        </div>
      </div>
    </section>
  );
}