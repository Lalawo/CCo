import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { BellPlus, ChevronLeft, ChevronRight, Search, SlidersHorizontal, X } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import {
  useCandidateActions, useJobSearch, useMeta, useSavedIds, useSession, useSuggest,
  type Kind, type Level, type SearchParams, type WorkMode,
} from "./api";
import { Empty, ErrorNote, LEVEL_LABEL, PostingCard, Spinner, WORK_MODE_LABEL, inputClass } from "./shared";

const SALARY_OPTIONS = [10, 15, 20, 30, 50];
const EXPERIENCE_OPTIONS: [number, string][] = [[0, "Chưa có kinh nghiệm"], [1, "Đến 1 năm"], [3, "Đến 3 năm"], [5, "Đến 5 năm"]];
const POSTED_OPTIONS: [number, string][] = [[1, "24 giờ qua"], [7, "7 ngày qua"], [30, "30 ngày qua"]];
const ints = (value: string | null) => (value ? value.split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0) : []);

/** The URL is the single source of truth, so every search is shareable, bookmarkable and indexable. */
function readParams(search: string, kind: Kind): SearchParams {
  const s = new URLSearchParams(search);
  return {
    kind,
    q: s.get("q")?.trim() || undefined,
    provinceIds: ints(s.get("tinh")),
    industryIds: ints(s.get("nganh")),
    levels: (s.get("cap-bac")?.split(",").filter((l) => l in LEVEL_LABEL) ?? []) as Level[],
    workModes: (s.get("hinh-thuc")?.split(",").filter((m) => m in WORK_MODE_LABEL) ?? []) as WorkMode[],
    salaryMin: Number(s.get("luong")) > 0 ? Number(s.get("luong")) * 1_000_000 : undefined,
    maxExperience: s.get("kinh-nghiem") != null && s.get("kinh-nghiem") !== "" ? Number(s.get("kinh-nghiem")) : undefined,
    postedWithinDays: Number(s.get("dang-trong")) || undefined,
    internshipTrack: s.get("loai") || undefined,
    companyId: Number(s.get("cong-ty")) || undefined,
    sort: (["newest", "salary_desc", "relevance"].includes(s.get("sap-xep") ?? "") ? s.get("sap-xep") : undefined) as SearchParams["sort"],
    page: Math.max(1, Number(s.get("trang")) || 1),
    pageSize: 20,
  };
}

export default function JobSearchPage({ kind = "job" }: { kind?: Kind }) {
  const basePath = kind === "internship" ? "/thuc-tap" : "/viec-lam";
  const search = useSearch();
  const [, navigate] = useLocation();
  const params = useMemo(() => readParams(search, kind), [search, kind]);
  const { data: meta } = useMeta();
  const result = useJobSearch(params);
  const { isSignedIn } = useSession();
  const savedIds = useSavedIds();
  const actions = useCandidateActions();
  const { toast } = useToast();
  const [keyword, setKeyword] = useState(params.q ?? "");
  const [showSuggest, setShowSuggest] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [debounced, setDebounced] = useState(keyword);
  const boxRef = useRef<HTMLDivElement>(null);
  const suggest = useSuggest(showSuggest ? debounced : "");

  useEffect(() => setKeyword(params.q ?? ""), [params.q]);
  useEffect(() => { const t = setTimeout(() => setDebounced(keyword), 250); return () => clearTimeout(t); }, [keyword]);
  useEffect(() => {
    const close = (e: MouseEvent) => { if (!boxRef.current?.contains(e.target as Node)) setShowSuggest(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  function update(changes: Record<string, string | number | (string | number)[] | undefined>, keepPage = false) {
    const s = new URLSearchParams(search);
    for (const [key, value] of Object.entries(changes)) {
      const text = Array.isArray(value) ? value.join(",") : value == null ? "" : String(value);
      if (text) s.set(key, text); else s.delete(key);
    }
    if (!keepPage) s.delete("trang");
    const query = s.toString();
    navigate(`${basePath}${query ? `?${query}` : ""}`);
    if (!keepPage) window.scrollTo({ top: 0 });
  }
  const toggle = <T extends string | number>(key: string, list: T[], value: T) =>
    update({ [key]: list.includes(value) ? list.filter((v) => v !== value) : [...list, value] });

  const activeCount = (params.provinceIds?.length ?? 0) + (params.industryIds?.length ?? 0) + (params.levels?.length ?? 0) + (params.workModes?.length ?? 0)
    + (params.salaryMin ? 1 : 0) + (params.maxExperience != null ? 1 : 0) + (params.postedWithinDays ? 1 : 0);
  const saved = new Set(savedIds.data ?? []);
  const total = result.data?.total ?? 0;
  const pageCount = Math.min(Math.ceil(total / 20), 100);
  const page = params.page ?? 1;

  function toggleSave(publicId: string) {
    if (!isSignedIn) { navigate(`/sign-in?redirect_url=${encodeURIComponent(basePath + (search ? `?${search}` : ""))}`); return; }
    actions.toggleSaved.mutate({ publicId, saved: !saved.has(publicId) }, { onError: (e) => toast({ title: "Không lưu được", description: e.message, variant: "destructive" }) });
  }

  function createAlert() {
    if (!isSignedIn) { navigate("/sign-in"); return; }
    const provinceName = meta?.provinces.find((p) => p.id === params.provinceIds?.[0])?.name;
    actions.createAlert.mutate({
      name: [params.q, provinceName].filter(Boolean).join(" · ") || (kind === "internship" ? "Thực tập mới" : "Việc làm mới"),
      frequency: "daily", active: true,
      criteria: { q: params.q, kind, provinceId: params.provinceIds?.[0], industryId: params.industryIds?.[0], level: params.levels?.[0], workMode: params.workModes?.[0], salaryMin: params.salaryMin },
    }, {
      onSuccess: () => toast({ title: "Đã tạo thông báo việc làm", description: "Quản lý tại Tài khoản → Thông báo việc làm." }),
      onError: (e) => toast({ title: "Không tạo được thông báo", description: e.message, variant: "destructive" }),
    });
  }

  const chip = (active: boolean) => `rounded-full border px-3 py-1 text-xs transition-colors ${active ? "border-[#bd1e49] bg-[#bd1e49] text-white" : "border-slate-300 bg-white text-slate-700 hover:border-slate-400"}`;
  const filters = (
    <div className="space-y-5 text-sm">
      <fieldset>
        <legend className="mb-2 font-semibold text-slate-800">Tỉnh / thành phố</legend>
        <select className={inputClass} value="" onChange={(e) => e.target.value && toggle("tinh", params.provinceIds ?? [], Number(e.target.value))} aria-label="Thêm tỉnh thành">
          <option value="">Chọn tỉnh thành…</option>
          {meta?.provinces.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
        </select>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {params.provinceIds?.map((id) => <button key={id} type="button" className={chip(true)} onClick={() => toggle("tinh", params.provinceIds ?? [], id)}>{meta?.provinces.find((p) => p.id === id)?.name ?? id} ✕</button>)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold text-slate-800">Ngành nghề</legend>
        <select className={inputClass} value="" onChange={(e) => e.target.value && toggle("nganh", params.industryIds ?? [], Number(e.target.value))} aria-label="Thêm ngành nghề">
          <option value="">Chọn ngành nghề…</option>
          {meta?.industries.map((i) => <option key={i.id} value={i.id}>{i.label}</option>)}
        </select>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {params.industryIds?.map((id) => <button key={id} type="button" className={chip(true)} onClick={() => toggle("nganh", params.industryIds ?? [], id)}>{meta?.industries.find((i) => i.id === id)?.label ?? id} ✕</button>)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="mb-2 font-semibold text-slate-800">Mức lương tối thiểu</legend>
        <div className="flex flex-wrap gap-1.5">
          {SALARY_OPTIONS.map((m) => <button key={m} type="button" className={chip(params.salaryMin === m * 1_000_000)} onClick={() => update({ luong: params.salaryMin === m * 1_000_000 ? undefined : m })}>Từ {m} triệu</button>)}
        </div>
      </fieldset>
      {kind === "job" && (
        <fieldset>
          <legend className="mb-2 font-semibold text-slate-800">Cấp bậc</legend>
          <div className="flex flex-wrap gap-1.5">
            {(Object.keys(LEVEL_LABEL) as Level[]).filter((l) => l !== "intern").map((l) => <button key={l} type="button" className={chip(!!params.levels?.includes(l))} onClick={() => toggle("cap-bac", params.levels ?? [], l)}>{LEVEL_LABEL[l]}</button>)}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="mb-2 font-semibold text-slate-800">Hình thức làm việc</legend>
        <div className="flex flex-wrap gap-1.5">
          {(Object.keys(WORK_MODE_LABEL) as WorkMode[]).map((m) => <button key={m} type="button" className={chip(!!params.workModes?.includes(m))} onClick={() => toggle("hinh-thuc", params.workModes ?? [], m)}>{WORK_MODE_LABEL[m]}</button>)}
        </div>
      </fieldset>
      {kind === "job" ? (
        <fieldset>
          <legend className="mb-2 font-semibold text-slate-800">Kinh nghiệm yêu cầu</legend>
          <div className="flex flex-wrap gap-1.5">
            {EXPERIENCE_OPTIONS.map(([years, label]) => <button key={years} type="button" className={chip(params.maxExperience === years)} onClick={() => update({ "kinh-nghiem": params.maxExperience === years ? undefined : String(years) })}>{label}</button>)}
          </div>
        </fieldset>
      ) : (
        <fieldset>
          <legend className="mb-2 font-semibold text-slate-800">Loại thực tập</legend>
          <div className="flex flex-wrap gap-1.5">
            <button type="button" className={chip(params.internshipTrack === "employment")} onClick={() => update({ loai: params.internshipTrack === "employment" ? undefined : "employment" })}>Thực tập trải nghiệm</button>
            <button type="button" className={chip(params.internshipTrack === "graduation_project")} onClick={() => update({ loai: params.internshipTrack === "graduation_project" ? undefined : "graduation_project" })}>Thực tập tốt nghiệp</button>
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend className="mb-2 font-semibold text-slate-800">Thời gian đăng</legend>
        <div className="flex flex-wrap gap-1.5">
          {POSTED_OPTIONS.map(([days, label]) => <button key={days} type="button" className={chip(params.postedWithinDays === days)} onClick={() => update({ "dang-trong": params.postedWithinDays === days ? undefined : days })}>{label}</button>)}
        </div>
      </fieldset>
      {activeCount > 0 && <Button variant="outline" size="sm" className="w-full" onClick={() => navigate(`${basePath}${params.q ? `?q=${encodeURIComponent(params.q)}` : ""}`)}><X className="mr-1 h-3.5 w-3.5" />Xóa {activeCount} bộ lọc</Button>}
    </div>
  );

  return (
    <PublicLayout>
      <section className="border-b border-slate-200 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 px-4 py-8 text-white">
        <div className="mx-auto max-w-6xl">
          <h1 className="font-display text-3xl font-extrabold tracking-tight">{kind === "internship" ? "Cơ hội thực tập" : "Tìm việc làm"}</h1>
          <p className="mt-1 text-sm text-slate-300">Gõ có dấu hoặc không dấu đều được: “ke toan”, “lap trinh vien react”…</p>
          <form className="mt-4 flex gap-2" role="search" onSubmit={(e) => { e.preventDefault(); setShowSuggest(false); update({ q: keyword.trim() || undefined, "sap-xep": undefined }); }}>
            <div className="relative flex-1" ref={boxRef}>
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input value={keyword} onChange={(e) => { setKeyword(e.target.value); setShowSuggest(true); }} onFocus={() => setShowSuggest(true)}
                placeholder="Chức danh, kỹ năng hoặc từ khóa" aria-label="Từ khóa tìm kiếm" autoComplete="off"
                className="h-11 w-full rounded-xl border-0 bg-white pl-9 pr-3 text-sm text-slate-900 outline-none focus:ring-2 focus:ring-[#c51e4b]" />
              {showSuggest && suggest.data && (suggest.data.titles.length > 0 || suggest.data.companies.length > 0) && (
                <div className="absolute left-0 right-0 top-12 z-20 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-sm text-slate-800 shadow-lg">
                  {suggest.data.titles.map((title) => (
                    <button key={title} type="button" className="flex w-full items-center gap-2 px-3 py-2 text-left hover:bg-slate-50" onClick={() => { setShowSuggest(false); update({ q: title }); }}>
                      <Search className="h-3.5 w-3.5 text-slate-400" />{title}
                    </button>
                  ))}
                  {suggest.data.companies.map((c) => (
                    <Link key={c.id} href={`/doanh-nghiep/${c.id}`} className="flex items-center gap-2 border-t border-slate-100 px-3 py-2 hover:bg-slate-50">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-500">Công ty</span>{c.name}
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <Button type="submit" className="h-11 rounded-xl bg-[#c51e4b] px-6 font-bold text-white hover:bg-[#a91840]">Tìm kiếm</Button>
          </form>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-6 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:block"><div className="sticky top-20 rounded-2xl border border-slate-200 bg-white p-4">{filters}</div></aside>
        <main>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm text-slate-600" aria-live="polite">
              {result.isLoading ? "Đang tìm…" : <><strong className="text-slate-900">{result.data?.totalIsCapped ? "Hơn 10.000" : total.toLocaleString("vi-VN")}</strong> {kind === "internship" ? "vị trí thực tập" : "việc làm"}{params.q ? <> cho “{params.q}”</> : null}</>}
            </p>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setShowFilters((v) => !v)}><SlidersHorizontal className="mr-1.5 h-3.5 w-3.5" />Bộ lọc{activeCount ? ` (${activeCount})` : ""}</Button>
              <Button variant="outline" size="sm" onClick={createAlert} disabled={actions.createAlert.isPending}><BellPlus className="mr-1.5 h-3.5 w-3.5" />Nhận thông báo</Button>
              <select aria-label="Sắp xếp" className="h-8 rounded-lg border border-slate-300 bg-white px-2 text-xs" value={params.sort ?? (params.q ? "relevance" : "newest")} onChange={(e) => update({ "sap-xep": e.target.value })}>
                {params.q && <option value="relevance">Phù hợp nhất</option>}
                <option value="newest">Mới nhất</option>
                <option value="salary_desc">Lương cao nhất</option>
              </select>
            </div>
          </div>
          {showFilters && <div className="mb-4 rounded-2xl border border-slate-200 bg-white p-4 lg:hidden">{filters}</div>}

          {result.isLoading ? <Spinner label="Đang tìm việc phù hợp…" />
            : result.isError ? <ErrorNote error={result.error} onRetry={() => result.refetch()} />
            : result.data!.items.length === 0 ? (
              <Empty title="Chưa có tin phù hợp với tìm kiếm này" hint="Thử bỏ bớt bộ lọc, dùng từ khóa ngắn hơn, hoặc bật thông báo để nhận tin ngay khi có việc mới."
                action={<Button variant="outline" onClick={() => navigate(basePath)}>Xem tất cả tin</Button>} />
            ) : (
              <div className={`space-y-3 transition-opacity ${result.isPlaceholderData ? "opacity-60" : ""}`}>
                {result.data!.items.map((posting) => <PostingCard key={posting.publicId} posting={posting} saved={saved.has(posting.publicId)} onToggleSave={() => toggleSave(posting.publicId)} />)}
              </div>
            )}

          {pageCount > 1 && (
            <nav className="mt-6 flex items-center justify-center gap-3 text-sm" aria-label="Phân trang">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => { update({ trang: page - 1 > 1 ? page - 1 : undefined }, true); window.scrollTo({ top: 0 }); }}><ChevronLeft className="h-4 w-4" />Trước</Button>
              <span className="text-slate-600">Trang {page} / {pageCount}</span>
              <Button variant="outline" size="sm" disabled={page >= pageCount} onClick={() => { update({ trang: page + 1 }, true); window.scrollTo({ top: 0 }); }}>Sau<ChevronRight className="h-4 w-4" /></Button>
            </nav>
          )}
        </main>
      </div>
    </PublicLayout>
  );
}
