import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "wouter";
import { BookOpen, Check, CircleHelp, FilePlus2, Search, ShieldCheck } from "lucide-react";
import { CAREER_SECTIONS, careerLibraryArticles, type CareerLibraryArticle, type CareerSection } from "@/data/career-library";
import { discoveryErrorMessage, type DesignContentRecord, useDesignContent } from "@/lib/design-content";
import { careerArticleToDraft } from "./career-content-import";

type ImportFeedback = {
  principalId: string;
  total: number;
  completed: number;
  failed: Record<string, string>;
};

const CAREER_KINDS = new Set(["self-discovery", "industry-guide", "major-guide", "career-path"]);
const searchText = (value: string) => value.trim().toLocaleLowerCase("vi");
const isCareerRecord = (record: DesignContentRecord) => CAREER_KINDS.has(record.kind);

function matchesSearch(article: CareerLibraryArticle, term: string) {
  return !term || searchText([article.title, article.summary, article.body, article.audience, article.tags.join(" ")].join(" ")).includes(term);
}

function matchesRecord(record: DesignContentRecord, term: string) {
  return !term || searchText([record.title, record.summary, record.body, record.tags.join(" "), record.metadata.audience ?? ""].join(" ")).includes(term);
}

function terminalAccessFailure(error: unknown) {
  const status = error && typeof error === "object" && "status" in error
    ? (error as { status?: unknown }).status
    : undefined;
  return status === 401 || status === 403;
}

export default function CareerContentManagement() {
  const content = useDesignContent();
  const { records, access, principalId, adminError, isLoading, saveRecord } = content;
  const canManageShared = access === "authorized";
  const [activeSection, setActiveSection] = useState<CareerSection>("self");
  const [search, setSearch] = useState("");
  const [selectedArticleId, setSelectedArticleId] = useState(careerLibraryArticles[0]?.id ?? "");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const [sessionCreated, setSessionCreated] = useState<{ principalId: string; ids: Set<string> } | null>(null);
  const [importFeedback, setImportFeedback] = useState<ImportFeedback | null>(null);
  const [importing, setImporting] = useState(false);
  const [actionError, setActionError] = useState("");
  const [actionErrorPrincipalId, setActionErrorPrincipalId] = useState<string | null>(null);
  const currentAccessRef = useRef({ principalId, canManageShared });
  currentAccessRef.current = { principalId, canManageShared };
  const batchIdRef = useRef(0);

  useEffect(() => {
    batchIdRef.current += 1;
    setSelectedIds(new Set());
    setSessionCreated(null);
    setImportFeedback(null);
    setImporting(false);
    setActionError("");
    setActionErrorPrincipalId(null);
  }, [principalId, canManageShared]);

  const isCurrentAuthorizedPrincipal = (candidate: string) =>
    currentAccessRef.current.canManageShared && currentAccessRef.current.principalId === candidate;

  // The hook switches to published-only data when authorization is not current.
  // Gate private rows again here so retained observer data can never be rendered.
  const cmsRecords = useMemo(() => records.filter(record =>
    record.origin === "shared" &&
    isCareerRecord(record) &&
    (canManageShared || record.status === "published")
  ), [records, canManageShared]);
  const privateCmsRecords = canManageShared ? cmsRecords : [];
  const publicCmsRecords = canManageShared ? [] : cmsRecords.filter(record => record.status === "published");
  const importedLibraryIds = useMemo(() => new Set([
    ...privateCmsRecords.map(record => record.metadata.libraryId).filter((id): id is string => !!id),
    ...(canManageShared && sessionCreated?.principalId === principalId ? [...sessionCreated.ids] : []),
  ]), [privateCmsRecords, sessionCreated, canManageShared, principalId]);
  const term = searchText(search);
  const sectionArticles = useMemo(() => careerLibraryArticles.filter(article =>
    article.section === activeSection && matchesSearch(article, term)
  ), [activeSection, term]);
  const visibleCmsRecords = useMemo(() => (canManageShared ? privateCmsRecords : publicCmsRecords).filter(record =>
    (!record.metadata.careerSection || record.metadata.careerSection === activeSection) && matchesRecord(record, term)
  ), [canManageShared, privateCmsRecords, publicCmsRecords, activeSection, term]);
  const articleForPreview = careerLibraryArticles.find(article => article.id === selectedArticleId) ?? sectionArticles[0];
  const cmsDraftCount = canManageShared ? privateCmsRecords.filter(record => record.status === "draft").length : null;
  const cmsPublishedCount = canManageShared
    ? privateCmsRecords.filter(record => record.status === "published").length
    : publicCmsRecords.length;
  const duplicateCount = canManageShared
    ? careerLibraryArticles.filter(article => importedLibraryIds.has(article.id)).length
    : null;
  const currentFeedback = canManageShared && principalId && importFeedback?.principalId === principalId
    ? importFeedback
    : null;
  const visibleActionError = canManageShared && actionErrorPrincipalId === principalId ? actionError : "";

  const importArticles = async (requestedIds: string[]) => {
    const operationPrincipalId = principalId;
    if (!operationPrincipalId || !canManageShared || isLoading || adminError || importing) return;
    const batchId = ++batchIdRef.current;
    const queue = careerLibraryArticles.filter(article =>
      requestedIds.includes(article.id) && !importedLibraryIds.has(article.id)
    );
    if (!queue.length) {
      setActionErrorPrincipalId(operationPrincipalId);
      setActionError("Các mục đã chọn đều đã có phiên bản CMS hoặc không còn trong thư viện.");
      return;
    }
    setActionErrorPrincipalId(operationPrincipalId);
    setActionError("");
    setImporting(true);
    setImportFeedback({ principalId: operationPrincipalId, total: queue.length, completed: 0, failed: {} });
    let completed = 0;
    const failed: Record<string, string> = {};
    for (const article of queue) {
      if (!isCurrentAuthorizedPrincipal(operationPrincipalId) || batchIdRef.current !== batchId) {
        if (batchIdRef.current === batchId) {
          setImportFeedback(null);
          setSelectedIds(new Set());
          setImporting(false);
        }
        return;
      }
      try {
        const payload = careerArticleToDraft(article);
        // saveRecord uses the existing Clerk-authenticated, server-authorized CMS API.
        await saveRecord(payload);
        if (!isCurrentAuthorizedPrincipal(operationPrincipalId) || batchIdRef.current !== batchId) {
          if (batchIdRef.current === batchId) {
            setImportFeedback(null);
            setSelectedIds(new Set());
            setImporting(false);
          }
          return;
        }
        completed += 1;
        setSessionCreated(current => {
          const ids = current?.principalId === operationPrincipalId ? new Set(current.ids) : new Set<string>();
          ids.add(article.id);
          return { principalId: operationPrincipalId, ids };
        });
        setSelectedIds(current => {
          const next = new Set(current);
          next.delete(article.id);
          return next;
        });
        setImportFeedback({ principalId: operationPrincipalId, total: queue.length, completed, failed: { ...failed } });
      } catch (failure) {
        if (terminalAccessFailure(failure) || !isCurrentAuthorizedPrincipal(operationPrincipalId) || batchIdRef.current !== batchId) {
          if (batchIdRef.current === batchId) {
            setImportFeedback(null);
            setSelectedIds(new Set());
            setActionError("");
            setActionErrorPrincipalId(null);
            setImporting(false);
          }
          return;
        }
        failed[article.id] = discoveryErrorMessage(failure);
        setImportFeedback({ principalId: operationPrincipalId, total: queue.length, completed, failed: { ...failed } });
      }
    }
    if (isCurrentAuthorizedPrincipal(operationPrincipalId) && batchIdRef.current === batchId) {
      setImporting(false);
      if (Object.keys(failed).length) {
        setActionError(`Đã nhập ${completed}/${queue.length} bản nháp. Các mục lỗi vẫn được chọn để có thể thử lại.`);
      } else {
        setActionError("");
      }
    }
  };

  const visibleSelectedCount = sectionArticles.filter(article =>
    selectedIds.has(article.id) && !importedLibraryIds.has(article.id)
  ).length;
  const retryIds = Object.keys(currentFeedback?.failed ?? {});

  return <section className="mx-auto max-w-7xl space-y-5 pb-8" aria-labelledby="career-library-title">
    <header className="rounded-3xl bg-[#172235] p-6 text-white shadow-[0_18px_42px_rgba(23,34,53,.14)] md:p-8">
      <div className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
        <div className="max-w-3xl">
          <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-rose-200"><BookOpen className="h-4 w-4" />Nội dung hướng nghiệp</div>
          <h1 id="career-library-title" className="text-3xl font-extrabold tracking-tight md:text-4xl">Thư viện nội dung nghề nghiệp</h1>
          <p className="mt-3 text-sm leading-6 text-slate-200">Duyệt bài viết nền tảng theo năm nhóm nội dung, xem toàn văn và nhập những bài phù hợp thành bản nháp CMS dùng chung.</p>
        </div>
        <Link href="/dinh-huong/ban-than" className="inline-flex shrink-0 items-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-bold text-white hover:bg-white/10">
          <BookOpen className="h-4 w-4" />Xem khu vực hướng nghiệp
        </Link>
      </div>
    </header>

    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4" aria-label="Thống kê riêng từng nguồn">
      <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold text-slate-500">Thư viện gốc · tham khảo</p><p className="mt-1 text-2xl font-extrabold text-[#172235]">{careerLibraryArticles.length}</p><p className="text-xs text-slate-500">Bài viết tĩnh, không phải CMS</p></div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold text-slate-500">CMS · bản nháp</p><p className="mt-1 text-2xl font-extrabold text-amber-800">{cmsDraftCount ?? "—"}</p><p className="text-xs text-slate-500">{canManageShared ? "Bản dùng chung chờ xử lý" : "Chỉ hiển thị cho quản trị viên được máy chủ xác nhận"}</p></div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold text-slate-500">{canManageShared ? "CMS · đã xuất bản" : "CMS · công khai"}</p><p className="mt-1 text-2xl font-extrabold text-emerald-800">{cmsPublishedCount}</p><p className="text-xs text-slate-500">{canManageShared ? "Bản dùng chung đang được xuất bản" : "Khách chỉ xem được nội dung công khai"}</p></div>
      <div className="rounded-2xl border border-slate-200 bg-white p-4"><p className="text-xs font-semibold text-slate-500">Thư viện đã có bản CMS</p><p className="mt-1 text-2xl font-extrabold text-indigo-800">{duplicateCount ?? "—"}</p><p className="text-xs text-slate-500">{canManageShared ? "Đối chiếu metadata.libraryId trong CMS" : "Chỉ quản trị viên được ủy quyền mới xem được"}</p></div>
    </div>

    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div role="tablist" aria-label="Năm danh mục thư viện nghề nghiệp" className="flex flex-wrap gap-2">
          {CAREER_SECTIONS.map(section => {
            const count = careerLibraryArticles.filter(article => article.section === section.id).length;
            return <button key={section.id} type="button" role="tab" aria-selected={activeSection === section.id}
              onClick={() => { setActiveSection(section.id); setSelectedArticleId(careerLibraryArticles.find(article => article.section === section.id)?.id ?? ""); setSelectedIds(new Set()); }}
              data-testid={`tab-career-library-${section.id}`}
              className={`rounded-xl px-3.5 py-2.5 text-sm font-bold transition ${activeSection === section.id ? "bg-[#005aff] text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}>
              {section.label}<span className="ml-2 rounded-full bg-black/10 px-2 py-0.5 text-xs">{count}</span>
            </button>;
          })}
        </div>
        <label className="relative block lg:w-80"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={event => setSearch(event.target.value)} data-testid="input-career-library-search" placeholder="Tìm bài viết, nội dung, thẻ…" className="w-full rounded-xl border border-slate-200 bg-[#fffdfa] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#005aff] focus:ring-2 focus:ring-rose-100" /></label>
      </div>
      <p className="mt-3 text-sm text-slate-500">{CAREER_SECTIONS.find(section => section.id === activeSection)?.description}</p>
    </div>

    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(360px,.9fr)]">
      <section className="min-w-0 space-y-3" aria-label="Bài viết thư viện">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm font-bold text-[#172235]">Bài viết gốc · {sectionArticles.length} bài</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" disabled={!canManageShared || isLoading || !!adminError || importing || !sectionArticles.some(article => !importedLibraryIds.has(article.id))}
              onClick={() => setSelectedIds(current => {
                const selectable = sectionArticles.filter(article => !importedLibraryIds.has(article.id));
                const allSelected = selectable.length > 0 && selectable.every(article => current.has(article.id));
                const next = new Set(current);
                selectable.forEach(article => allSelected ? next.delete(article.id) : next.add(article.id));
                return next;
              })}
              data-testid="button-select-visible-career-articles"
              className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 disabled:opacity-40">
              {visibleSelectedCount > 0 && visibleSelectedCount === sectionArticles.filter(article => !importedLibraryIds.has(article.id)).length ? "Bỏ chọn mục hiển thị" : "Chọn mục hiển thị"}
            </button>
            <button type="button" disabled={!canManageShared || isLoading || !!adminError || importing || !selectedIds.size}
              onClick={() => void importArticles([...selectedIds])}
              data-testid="button-import-selected-career-articles"
              className="inline-flex items-center gap-2 rounded-xl bg-[#172235] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#243754] disabled:opacity-40">
              <FilePlus2 className="h-4 w-4" />{importing ? "Đang nhập tuần tự…" : `Nhập lựa chọn · ${selectedIds.size}`}
            </button>
            {retryIds.length > 0 && canManageShared && !importing && <button type="button" disabled={isLoading || !!adminError}
              onClick={() => void importArticles(retryIds)}
              data-testid="button-retry-career-import-failures"
              className="rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs font-bold text-amber-950 disabled:opacity-40">Thử lại lỗi · {retryIds.length}</button>}
          </div>
        </div>
        {isLoading && <p role="status" className="rounded-xl bg-slate-100 p-3 text-sm text-slate-600">Đang tải danh sách CMS và xác nhận quyền truy cập…</p>}
        {adminError && canManageShared && <p role="alert" className="rounded-xl bg-rose-50 p-3 text-sm text-rose-800">Không tải được danh sách quản trị mới nhất; tạm khóa nhập để tránh tạo bản trùng. {adminError}</p>}
        {currentFeedback && <div role="status" data-testid="status-career-import-progress" className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-950">
          <p className="font-bold">Đã nhập {currentFeedback.completed}/{currentFeedback.total} bản nháp · {Object.keys(currentFeedback.failed).length} mục lỗi.</p>
          <p className="mt-1 text-xs leading-5">Các bài được tạo qua CMS dùng chung và không tự động duyệt hay xuất bản.</p>
          {Object.entries(currentFeedback.failed).map(([id, message]) => <p key={id} className="mt-1 text-xs text-rose-800">{careerLibraryArticles.find(article => article.id === id)?.title}: {message}</p>)}
        </div>}
        {visibleActionError && <p role="alert" data-testid="status-career-import-error" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-900">{visibleActionError}</p>}
        <div className="space-y-2">
          {sectionArticles.map(article => {
            const duplicate = importedLibraryIds.has(article.id);
            return <article key={article.id} className={`rounded-2xl border bg-white p-4 transition ${selectedArticleId === article.id ? "border-[#005aff] shadow-sm" : "border-slate-200 hover:border-slate-300"}`}>
              <div className="flex items-start gap-3">
                {canManageShared && <input type="checkbox" aria-label={`Chọn ${article.title} để nhập`} checked={selectedIds.has(article.id)} disabled={duplicate || importing || isLoading || !!adminError}
                  onChange={() => setSelectedIds(current => {
                    const next = new Set(current);
                    if (next.has(article.id)) next.delete(article.id);
                    else next.add(article.id);
                    return next;
                  })}
                  data-testid={`checkbox-career-article-${article.id}`}
                  className="mt-1 h-4 w-4 accent-[#005aff] disabled:opacity-40" />}
                <button type="button" onClick={() => setSelectedArticleId(article.id)} className="min-w-0 flex-1 text-left" aria-pressed={selectedArticleId === article.id}>
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#172235]">{article.title}</span>
                    {duplicate && <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-bold text-emerald-900">Đã có CMS</span>}
                  </span>
                  <span className="mt-1 block text-sm leading-5 text-slate-600">{article.summary}</span>
                  <span className="mt-2 flex flex-wrap gap-1.5">{article.tags.map(tag => <span key={tag} className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] text-slate-600">{tag}</span>)}</span>
                </button>
              </div>
            </article>;
          })}
          {!sectionArticles.length && <p className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">Không có bài viết phù hợp với từ khóa.</p>}
        </div>
      </section>

      <div className="min-w-0 space-y-5">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Xem trước toàn văn">
          {articleForPreview ? <>
            <div className="flex items-center justify-between gap-3"><span className="rounded-full bg-rose-50 px-3 py-1 text-xs font-bold text-[#0047d1]">Bài gốc · {articleForPreview.readingMinutes} phút</span><span className="text-xs text-slate-500">{articleForPreview.audience}</span></div>
            <h2 className="mt-4 text-xl font-extrabold leading-7 text-[#172235]">{articleForPreview.title}</h2>
            <p className="mt-2 text-sm font-medium leading-6 text-slate-600">{articleForPreview.summary}</p>
            <div className="mt-4 max-h-[480px] overflow-y-auto whitespace-pre-wrap rounded-xl bg-[#fffdfa] p-4 text-sm leading-7 text-slate-700">{articleForPreview.body}</div>
          </> : <p className="text-sm text-slate-500">Chọn một bài viết để xem toàn văn.</p>}
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm" aria-label="Phiên bản CMS dùng chung">
          <div className="flex items-start justify-between gap-3">
            <div><h2 className="font-extrabold text-[#172235]">Phiên bản CMS riêng</h2><p className="mt-1 text-xs leading-5 text-slate-500">{canManageShared ? `${privateCmsRecords.length} nội dung hướng nghiệp dùng chung` : `${publicCmsRecords.length} nội dung đã xuất bản công khai`}</p></div>
            <span className="rounded-xl bg-slate-100 p-2 text-slate-700"><ShieldCheck className="h-4 w-4" /></span>
          </div>
          {!canManageShared && <p className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50 p-3 text-xs leading-5 text-indigo-950">Chế độ xem công khai: bản nháp và lịch sử CMS không được gửi hoặc hiển thị. Đăng nhập bằng Clerk để yêu cầu máy chủ xác nhận membership SUPER_ADMIN.</p>}
          <div className="mt-3 space-y-2">
            {visibleCmsRecords.slice(0, 8).map(record => <article key={record.id} className="rounded-xl border border-slate-200 p-3">
              <div className="flex flex-wrap items-center gap-2"><p className="min-w-0 flex-1 text-sm font-bold text-[#172235]">{record.title}</p><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${record.status === "published" ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"}`}>{record.status === "published" ? "Đã xuất bản" : "Bản nháp"}</span></div>
              <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600">{record.summary}</p>
              {canManageShared && <p className="mt-1 text-[10px] text-slate-500">Duyệt: {record.reviewStatus === "approved" ? "đã duyệt" : record.reviewStatus === "rejected" ? "bị từ chối" : "chờ duyệt"} · chỉnh sửa, xóa và lịch sử ở CMS bên dưới.</p>}
            </article>)}
            {!visibleCmsRecords.length && <p className="rounded-xl bg-slate-50 p-4 text-center text-xs text-slate-500">{canManageShared ? "Chưa có bản CMS trong danh mục này." : "Chưa có bài CMS công khai trong danh mục này."}</p>}
            {visibleCmsRecords.length > 8 && <p className="text-center text-xs text-slate-500">Đang hiển thị 8 / {visibleCmsRecords.length} mục. Bộ lọc và tìm kiếm áp dụng cho cả hai nguồn.</p>}
          </div>
        </section>
      </div>
    </div>

    <section className="rounded-2xl border border-indigo-200 bg-indigo-50 p-5 text-sm leading-6 text-indigo-950">
      <h2 className="flex items-center gap-2 font-extrabold"><CircleHelp className="h-4 w-4" />Hai nguồn, một quy trình biên tập được kiểm soát</h2>
      <div className="mt-3 grid gap-4 md:grid-cols-3">
        <p><strong>Thư viện gốc:</strong> 30 bài viết tham khảo tĩnh, khách có thể đọc. Nhập CMS sẽ tạo một bản riêng, không sửa hay xóa bài gốc.</p>
        <p><strong>Bản CMS:</strong> Chỉ quản trị viên SUPER_ADMIN do API xác nhận mới nhập nội dung. Mỗi bài được tạo thành bản nháp; nhập không đồng nghĩa với duyệt hoặc xuất bản.</p>
        <p><strong>Tiếp tục quy trình:</strong> Chỉnh sửa, xem lịch sử, xóa, duyệt và xuất bản qua CMS hướng nghiệp bên dưới. Rút bản CMS khỏi xuất bản không ảnh hưởng bài gốc trong thư viện.</p>
      </div>
      {canManageShared && <p className="mt-3 flex items-center gap-2 text-xs font-semibold text-indigo-900"><Check className="h-4 w-4" />Đã được API xác nhận quyền quản trị cho phiên hiện tại.</p>}
    </section>
  </section>;
}