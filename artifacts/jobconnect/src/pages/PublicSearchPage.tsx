import { useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { Link, useLocation } from "wouter";
import {
  getListCompaniesQueryKey,
  getListInternshipsQueryKey,
  getListJobsQueryKey,
  getListSchoolsQueryKey,
  useListCompanies,
  useListInternships,
  useListJobs,
  useListSchools,
} from "@workspace/api-client-react";
import { ArrowRight, BriefcaseBusiness, Building2, GraduationCap, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem } from "@/components/ui/form";
import PublicLayout from "@/components/layout/PublicLayout";

type SearchKind = "job" | "internship" | "company" | "school";
type SearchFormValues = { keyword: string };
type PreviewItem = { id: string; title: string; subtitle: string; href: string };

const SEARCH_OPTIONS: Array<{ value: SearchKind; label: string; path: string }> = [
  { value: "job", label: "Việc làm", path: "/viec-lam" },
  { value: "internship", label: "Thực tập", path: "/thuc-tap" },
  { value: "company", label: "Doanh nghiệp", path: "/doanh-nghiep" },
  { value: "school", label: "Trường học", path: "/truong-hoc" },
];

function initialKeyword() {
  return new URLSearchParams(window.location.search).get("q")?.trim() ?? "";
}

export default function PublicSearchPage() {
  const [, navigate] = useLocation();
  const [kind, setKind] = useState<SearchKind>("job");
  const form = useForm<SearchFormValues>({ defaultValues: { keyword: initialKeyword() } });
  const keyword = form.watch("keyword").trim();
  const query = keyword || undefined;

  const jobParams = { search: query, limit: 8 };
  const internshipParams = { search: query, limit: 8 };
  const companyParams = { search: query, limit: 8 };
  const schoolParams = { search: query };
  const jobs = useListJobs(jobParams, {
    query: { enabled: kind === "job" && Boolean(query), queryKey: getListJobsQueryKey(jobParams) },
  });
  const internships = useListInternships(internshipParams, {
    query: { enabled: kind === "internship" && Boolean(query), queryKey: getListInternshipsQueryKey(internshipParams) },
  });
  const companies = useListCompanies(companyParams, {
    query: { enabled: kind === "company" && Boolean(query), queryKey: getListCompaniesQueryKey(companyParams) },
  });
  const schools = useListSchools(schoolParams, {
    query: { enabled: kind === "school" && Boolean(query), queryKey: getListSchoolsQueryKey(schoolParams) },
  });

  const activeQuery = kind === "job" ? jobs
    : kind === "internship" ? internships
    : kind === "company" ? companies
    : schools;
  const previewItems = useMemo<PreviewItem[]>(() => {
    if (kind === "job") {
      return (jobs.data ?? []).slice(0, 5).map(item => ({
        id: String(item.id),
        title: item.title,
        subtitle: item.companyName || item.schoolName || "Thông tin đơn vị chưa cập nhật",
        href: `/viec-lam/${item.id}`,
      }));
    }
    if (kind === "internship") {
      return (internships.data ?? []).slice(0, 5).map(item => ({
        id: String(item.id),
        title: item.title,
        subtitle: item.companyName,
        href: `/thuc-tap/${item.id}`,
      }));
    }
    if (kind === "company") {
      return (companies.data ?? []).slice(0, 5).map(item => ({
        id: String(item.id),
        title: item.name,
        subtitle: [item.industry, item.province].filter(Boolean).join(" · "),
        href: `/doanh-nghiep/${item.id}`,
      }));
    }
    return (schools.data ?? []).slice(0, 5).map(item => ({
      id: String(item.id),
      title: item.name,
      subtitle: [item.type, item.province].filter(Boolean).join(" · "),
      href: `/truong-hoc/${item.id}`,
    }));
  }, [companies.data, internships.data, jobs.data, kind, schools.data]);

  function navigateToCatalog(values: SearchFormValues) {
    const option = SEARCH_OPTIONS.find(item => item.value === kind);
    if (!option) return;
    const params = new URLSearchParams();
    const trimmed = values.keyword.trim();
    if (trimmed) params.set("q", trimmed);
    navigate(`${option.path}${params.size ? `?${params.toString()}` : ""}`);
  }

  const hasSearch = Boolean(keyword);
  const kindLabel = SEARCH_OPTIONS.find(option => option.value === kind)?.label.toLocaleLowerCase() ?? "kết quả";

  return (
    <PublicLayout>
      <main className="min-h-[60vh] bg-slate-50">
        <section className="border-b border-slate-200 bg-white">
          <div className="container mx-auto px-4 py-12">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.15em] text-red-600">CareerConnect</p>
            <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Tìm kiếm cơ hội</h1>
            <p className="mt-3 max-w-2xl text-slate-600">Tìm trong danh mục việc làm, thực tập, doanh nghiệp hoặc trường học hiện có trên CareerConnect.</p>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(navigateToCatalog)} className="mt-7 flex max-w-4xl flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-3 shadow-sm sm:flex-row">
                <FormField
                  control={form.control}
                  name="keyword"
                  render={({ field }) => (
                    <FormItem className="flex min-h-12 min-w-0 flex-1 items-center gap-3 space-y-0 rounded-xl bg-slate-50 px-4">
                      <Search className="h-5 w-5 shrink-0 text-slate-400" aria-hidden="true" />
                      <FormControl>
                        <input
                          {...field}
                          aria-label="Từ khóa tìm kiếm"
                          data-testid="input-public-search-keyword"
                          placeholder="Nhập vị trí, tên đơn vị hoặc từ khóa..."
                          className="w-full bg-transparent text-sm text-slate-900 outline-none placeholder:text-slate-400"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                <label className="flex min-h-12 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm text-slate-600">
                  <span className="sr-only">Loại danh mục</span>
                  <select
                    aria-label="Loại danh mục tìm kiếm"
                    data-testid="select-public-search-type"
                    value={kind}
                    onChange={event => setKind(event.target.value as SearchKind)}
                    className="min-w-36 bg-transparent text-slate-800 outline-none"
                  >
                    {SEARCH_OPTIONS.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
                  </select>
                </label>
                <Button type="submit" data-testid="button-public-search-submit" className="min-h-12 rounded-xl bg-red-600 px-6 text-white hover:bg-red-700">
                  Tìm kiếm
                </Button>
              </form>
            </Form>
            <p className="mt-3 text-xs leading-5 text-slate-500">Kết quả xem trước được lấy từ danh mục API theo loại đã chọn; thông tin có thể thay đổi và chưa hàm ý đã được xác minh.</p>
          </div>
        </section>

        <section className="container mx-auto px-4 py-9" aria-live="polite">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-slate-900">Kết quả {kindLabel}</h2>
              <p className="mt-1 text-sm text-slate-500">{hasSearch ? `Xem trước cho “${keyword}” từ danh mục hiện có.` : "Nhập từ khóa để xem các kết quả phù hợp."}</p>
            </div>
            {hasSearch && (
              <Link href={`${SEARCH_OPTIONS.find(option => option.value === kind)?.path}?q=${encodeURIComponent(keyword)}`} className="inline-flex items-center gap-1 text-sm font-semibold text-red-700 hover:text-red-800">
                Xem toàn bộ danh mục <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>

          {!hasSearch ? (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center text-slate-600">
              <Search className="mx-auto mb-3 h-9 w-9 text-slate-300" />
              <p className="font-medium">Bắt đầu bằng một từ khóa tìm kiếm.</p>
            </div>
          ) : activeQuery.isLoading ? (
            <div className="space-y-3" role="status" aria-label="Đang tải kết quả tìm kiếm">
              {[1, 2, 3].map(index => <div key={index} className="h-20 animate-pulse rounded-xl bg-white shadow-sm" />)}
            </div>
          ) : activeQuery.isError ? (
            <div role="alert" data-testid="status-public-search-error" className="rounded-2xl border border-red-200 bg-white px-6 py-10 text-center text-red-700">
              <p className="font-semibold">Không thể tải kết quả từ danh mục {kindLabel}.</p>
              <p className="mt-2 text-sm">{activeQuery.error instanceof Error ? activeQuery.error.message : "Vui lòng thử lại sau."}</p>
            </div>
          ) : previewItems.length === 0 ? (
            <div data-testid="status-public-search-empty" className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center text-slate-600">
              {kind === "job" ? <BriefcaseBusiness className="mx-auto mb-3 h-9 w-9 text-slate-300" />
                : kind === "company" ? <Building2 className="mx-auto mb-3 h-9 w-9 text-slate-300" />
                : <GraduationCap className="mx-auto mb-3 h-9 w-9 text-slate-300" />}
              <p className="font-semibold text-slate-800">Không tìm thấy kết quả trong danh mục hiện tại.</p>
              <p className="mt-1 text-sm">Thử từ khóa khác hoặc chọn loại danh mục khác.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {previewItems.map(item => (
                <Link
                  key={`${kind}-${item.id}`}
                  href={item.href}
                  data-testid={`link-public-search-result-${item.id}`}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition-colors hover:border-red-200 hover:bg-red-50/30 sm:p-5"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-slate-900">{item.title}</span>
                    <span className="mt-1 block truncate text-sm text-slate-500">{item.subtitle}</span>
                  </span>
                  <ArrowRight className="h-5 w-5 shrink-0 text-red-600" />
                </Link>
              ))}
            </div>
          )}
        </section>
      </main>
    </PublicLayout>
  );
}