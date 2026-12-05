import type { ReactNode } from "react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Building2,
  GraduationCap,
  Layers3,
  Plus,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";

export type SectionKey = "units" | "programs" | "cohorts" | "classes" | "students";

type TrainingRow = {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  preview?: boolean;
};

type TrainingManagementViewProps = {
  schoolName: string;
  preview: boolean;
  activeSection: SectionKey;
  onSectionChange: (key: SectionKey) => void;
  rows: TrainingRow[];
  loading: boolean;
  error?: string;
  onRetry?: () => void;
  onAdd: (key: SectionKey) => void;
  addForm?: ReactNode;
  notice?: string;
  emptyMessage?: string;
};

const sections: Array<{
  key: SectionKey;
  title: string;
  eyebrow: string;
  description: string;
  icon: typeof Building2;
}> = [
  {
    key: "units",
    title: "Khoa / Viện",
    eyebrow: "01",
    description: "Đơn vị phụ trách đào tạo",
    icon: Building2,
  },
  {
    key: "programs",
    title: "Ngành / Chương trình",
    eyebrow: "02",
    description: "Các chương trình đang quản lý",
    icon: BookOpen,
  },
  {
    key: "cohorts",
    title: "Khóa tuyển sinh",
    eyebrow: "03",
    description: "Kỳ và khóa tiếp nhận người học",
    icon: Layers3,
  },
  {
    key: "classes",
    title: "Lớp",
    eyebrow: "04",
    description: "Nhóm lớp theo chương trình",
    icon: GraduationCap,
  },
  {
    key: "students",
    title: "Sinh viên",
    eyebrow: "05",
    description: "Hồ sơ người học của trường",
    icon: Users,
  },
];

function PreviewPill({ small = false }: { small?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 font-semibold text-violet-700 ${
        small ? "px-2 py-1 text-[10px]" : "px-2.5 py-1.5 text-xs"
      }`}
      data-testid="status-preview"
    >
      <ShieldCheck className={small ? "h-3 w-3" : "h-3.5 w-3.5"} />
      Bản xem trước
    </span>
  );
}

function LoadingRows() {
  return (
    <div className="space-y-3" data-testid="loading-training-rows" aria-label="Đang tải dữ liệu">
      {[1, 2, 3].map((item) => (
        <div
          key={item}
          className="h-[68px] animate-pulse rounded-2xl border border-slate-100 bg-slate-50"
        />
      ))}
    </div>
  );
}

export default function TrainingManagementView({
  schoolName,
  preview,
  activeSection,
  onSectionChange,
  rows,
  loading,
  error,
  onRetry,
  onAdd,
  addForm,
  notice,
  emptyMessage,
}: TrainingManagementViewProps) {
  const active = sections.find((section) => section.key === activeSection) ?? sections[0];
  const ActiveIcon = active.icon;

  return (
    <SchoolAdminLayout>
      <div className="mx-auto max-w-7xl space-y-6">
        <header className="relative overflow-hidden rounded-[28px] border border-violet-100 bg-[linear-gradient(120deg,#fff_0%,#f7f3ff_60%,#eee8ff_100%)] px-5 py-6 shadow-sm sm:px-8 sm:py-8">
          <div className="absolute -right-16 -top-20 h-52 w-52 rounded-full border-[24px] border-violet-100/70" />
          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-600">
                Trường / Quản lý đào tạo
              </p>
              <h1 className="mt-2 max-w-2xl text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
                Cấu trúc đào tạo
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-6 text-slate-600">
                Tìm đúng đơn vị, chương trình và hồ sơ người học của{" "}
                <span className="font-semibold text-slate-800">{schoolName}</span>.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              {preview && <PreviewPill />}
              <span className="rounded-full border border-slate-200 bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-500">
                5 khu vực dữ liệu
              </span>
            </div>
          </div>
        </header>

        {(preview || notice) && (
          <div
            className="flex items-start gap-3 rounded-2xl border border-violet-200 bg-violet-50/80 px-4 py-3.5 text-sm text-violet-950"
            data-testid="notice-training-access"
          >
            <ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />
            <div className="leading-6">
              <p className="font-semibold">
                {preview ? "Bạn đang xem dữ liệu công khai" : "Không gian quản lý của trường"}
              </p>
              <p className="text-violet-900/75">
                {notice ??
                  (preview
                     ? "Dữ liệu danh mục công khai là dữ liệu thật, chưa mặc định đã xác minh. Nút Thêm tạo bản nháp tạm trong phiên xem thử, không ghi vào trường."
                    : "Bạn có thể mở từng khu vực để xem bản ghi và bắt đầu thêm dữ liệu đào tạo.")}
              </p>
            </div>
          </div>
        )}

        <div className="grid gap-6 lg:grid-cols-[minmax(260px,0.78fr)_minmax(0,1.5fr)] lg:items-start">
          <nav
            className="space-y-2 rounded-3xl border border-slate-200 bg-white p-2.5 shadow-sm"
            aria-label="Các khu vực quản lý đào tạo"
          >
            <div className="px-3 pb-2 pt-2">
              <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-400">Danh mục</p>
              <p className="mt-1 text-sm text-slate-500">Chọn một khu vực để xem bản ghi</p>
            </div>
            {sections.map((section) => {
              const Icon = section.icon;
              const selected = section.key === activeSection;
              return (
                <section
                  key={section.key}
                  className={`rounded-2xl border p-3 transition-colors ${
                    selected
                      ? "border-violet-200 bg-violet-50/80"
                      : "border-transparent bg-slate-50/70 hover:border-slate-200 hover:bg-white"
                  }`}
                  data-testid={`section-${section.key}`}
                >
                  <div className="flex items-start gap-3">
                    <button
                      type="button"
                      onClick={() => onSectionChange(section.key)}
                      className="flex min-w-0 flex-1 items-start gap-3 text-left"
                      data-testid={`button-section-${section.key}`}
                      aria-current={selected ? "page" : undefined}
                    >
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                          selected ? "bg-violet-600 text-white" : "bg-white text-slate-500"
                        }`}
                      >
                        <Icon className="h-4 w-4" />
                      </span>
                      <span className="min-w-0">
                        <span className="flex items-center gap-2 text-[11px] font-bold tracking-[0.15em] text-violet-500">
                          {section.eyebrow}
                          {selected && <ArrowRight className="h-3 w-3" />}
                        </span>
                        <span className="mt-0.5 block truncate font-semibold text-slate-800">{section.title}</span>
                        <span className="mt-0.5 block truncate text-xs text-slate-500">{section.description}</span>
                      </span>
                    </button>
                    <button
                      type="button"
                       onClick={() => onAdd(section.key)}
                      className="mt-1 inline-flex shrink-0 items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-violet-700 hover:bg-violet-100"
                      data-testid={`button-add-${section.key}`}
                      aria-label={`Thêm ${section.title}`}
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>Thêm</span>
                    </button>
                  </div>
                </section>
              );
            })}
          </nav>

          <section className="min-w-0 rounded-3xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6" data-testid="training-records-panel">
            <div className="flex flex-col gap-4 border-b border-slate-100 pb-5 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
                  <ActiveIcon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-xs font-bold uppercase tracking-[0.16em] text-violet-500">Đang xem</p>
                  <h2 className="mt-1 text-xl font-bold text-slate-950">{active.title}</h2>
                  <p className="mt-1 text-sm text-slate-500">{active.description}</p>
                </div>
              </div>
              <Button
                type="button"
                 onClick={() => onAdd(activeSection)}
                className="w-full bg-violet-600 text-white shadow-sm hover:bg-violet-700 sm:w-auto"
                data-testid={`button-add-active-${activeSection}`}
              >
                <Plus className="h-4 w-4" />
                Thêm {active.title}
              </Button>
            </div>

             {addForm && <div id="training-add-form" className="border-b border-slate-100 py-5" data-testid="training-add-form">{addForm}</div>}
             <div className="pt-5">
              {loading ? (
                <LoadingRows />
              ) : error ? (
                <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5" data-testid="error-training-rows">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                    <div>
                      <p className="font-semibold text-rose-900">Không tải được {active.title.toLowerCase()}</p>
                      <p className="mt-1 text-sm leading-6 text-rose-800/80">{error}</p>
                      {onRetry && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={onRetry}
                          className="mt-4 border-rose-200 bg-white text-rose-700 hover:bg-rose-100"
                          data-testid="button-retry-training"
                        >
                          <RefreshCw className="h-4 w-4" />
                          Thử lại
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ) : rows.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-5 py-14 text-center" data-testid="empty-training-rows">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-300 shadow-sm">
                    <ActiveIcon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-4 font-semibold text-slate-800">Chưa có bản ghi</h3>
                  <p className="mx-auto mt-1 max-w-sm text-sm leading-6 text-slate-500">
                     {emptyMessage ?? "Khu vực này chưa có dữ liệu để hiển thị. Bắt đầu bằng cách thêm bản ghi đầu tiên."}
                  </p>
                  <Button
                    type="button"
                    variant="outline"
                     onClick={() => onAdd(activeSection)}
                    className="mt-5 border-violet-200 text-violet-700 hover:bg-violet-50"
                    data-testid={`button-add-empty-${activeSection}`}
                  >
                    <Plus className="h-4 w-4" />
                    Thêm bản ghi
                  </Button>
                </div>
              ) : (
                <div className="space-y-2" data-testid={`list-training-${activeSection}`}>
                  {rows.map((row) => (
                    <article
                      key={row.id}
                      className="flex items-center gap-3 rounded-2xl border border-slate-100 bg-slate-50/70 px-4 py-3.5 transition-colors hover:border-violet-100 hover:bg-violet-50/40"
                      data-testid={`row-training-${row.id}`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="truncate font-semibold text-slate-800" data-testid={`text-training-title-${row.id}`}>
                            {row.title}
                          </h3>
                           {row.preview && <PreviewPill small />}
                        </div>
                        {row.subtitle && <p className="mt-1 truncate text-sm text-slate-500">{row.subtitle}</p>}
                      </div>
                      {row.meta && <span className="hidden shrink-0 text-xs font-medium text-slate-500 sm:block">{row.meta}</span>}
                    </article>
                  ))}
                </div>
              )}
            </div>
          </section>
        </div>
      </div>
    </SchoolAdminLayout>
  );
}