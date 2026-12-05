import { useMemo, useState } from "react";
import { AlertCircle, ArrowDown, BookOpen, CalendarClock, Check, CheckCheck, ChevronLeft, ChevronRight, Clock3, History, Layers3, Pencil, Plus, RotateCcw, Search, Send, Trash2, UsersRound, X } from "lucide-react";
import { CAREER_SECTIONS, type CareerSection } from "@/data/career-library";
import AdminDesignFrame from "../AdminDesignFrame";
import LegacyPage from "../DiscoveryManagement/CareerDiscovery";
import { useAdminDesignState } from "../useAdminDesignState";
import CareerArticleEditor from "./CareerArticleEditor";
import "./career-workspace.css";
import {
  appendHistory, formatCareerDate, getQualityIssues, getSectionLabel, isCareerWorkspaceState,
  makeInitialCareerWorkspace, searchCareerEdition, transitionCareerArticle, type CareerEdition,
  type CareerWorkspaceState, type EditorialStatus,
} from "./career-workspace-domain";

const PAGE_SIZE = 8;
const statusLabels: Record<EditorialStatus, string> = {
  draft: "Bản nháp", review: "Chờ duyệt · minh họa", approved: "Đã duyệt · minh họa",
  revision: "Cần chỉnh sửa", rejected: "Không duyệt · minh họa", published: "Đang hiển thị · minh họa",
};
const audiences = ["Học sinh THPT", "Học sinh THPT và sinh viên", "Học sinh THPT và gia đình", "Học sinh THPT và người đồng hành", "Sinh viên"];
type DraftFields = Pick<CareerEdition, "title" | "summary" | "body" | "section" | "audience" | "tags" | "editor" | "scheduledFor" | "lastChecked">;

function CareerWorkspaceContent() {
  const { state, setState, reset, storageError } = useAdminDesignState<CareerWorkspaceState>("career", makeInitialCareerWorkspace, isCareerWorkspaceState);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sectionFilter, setSectionFilter] = useState<CareerSection | "all">("all");
  const [audienceFilter, setAudienceFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editorTarget, setEditorTarget] = useState<CareerEdition | null | undefined>(undefined);
  const [confirm, setConfirm] = useState<"reset" | "delete" | null>(null);
  const articles = state.articles;
  const selected = articles.find(item => item.id === selectedId) ?? null;
  const count = (status: EditorialStatus) => articles.filter(article => article.status === status).length;

  const filteredArticles = useMemo(() => articles.filter(article =>
    (statusFilter === "all" || article.status === statusFilter) &&
    (sectionFilter === "all" || article.section === sectionFilter) &&
    (audienceFilter === "all" || article.audience === audienceFilter) &&
    searchCareerEdition(article, query)
  ), [articles, statusFilter, sectionFilter, audienceFilter, query]);
  const pageCount = Math.max(1, Math.ceil(filteredArticles.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageArticles = filteredArticles.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const actionable = useMemo(() => articles.flatMap(article => getQualityIssues(article).map(issue => ({ article, issue }))), [articles]);
  const overdueCount = articles.filter(article => getQualityIssues(article).includes("Cần rà soát thông tin")).length;
  const audiencesInUse = [...new Set(articles.map(article => article.audience).filter(Boolean))];
  const maxSection = Math.max(1, ...CAREER_SECTIONS.map(section => articles.filter(article => article.section === section.id).length));

  const patchArticle = (id: string, recipe: (article: CareerEdition) => CareerEdition) => setState(current => ({
    ...current, articles: current.articles.map(article => article.id === id ? recipe(article) : article),
  }));
  const saveArticle = (draft: DraftFields) => {
    if (editorTarget) {
      patchArticle(editorTarget.id, article => {
        const editedPublished = article.status === "published";
        const next = appendHistory({ ...article, ...draft, status: editedPublished || article.status !== "draft" ? "draft" : article.status }, "Cập nhật bản biên tập", editedPublished ? "Bài đang hiển thị được đưa về bản nháp để rà soát lại." : "Nội dung, phân loại hoặc lịch biên tập đã thay đổi.");
        return next;
      });
    } else {
      const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const article: CareerEdition = {
        id, originalId: null, ...draft, status: "draft", updatedAt: new Date().toISOString().slice(0, 10),
        history: [{ id: `h-${Date.now()}`, at: new Date().toISOString().slice(0, 10), action: "Tạo bản nháp", note: "Bài viết mới trong không gian biên tập." }],
      };
      setState(current => ({ ...current, articles: [article, ...current.articles] }));
      setSelectedId(id);
    }
    setEditorTarget(undefined);
  };
  const transition = (article: CareerEdition, status: EditorialStatus, action: string, note = "") =>
    patchArticle(article.id, current => transitionCareerArticle(current, status, action, note));
  const submitForReview = (article: CareerEdition) => transition(article, "review", "Gửi duyệt", "Bài được đưa vào hàng chờ kiểm duyệt.");
  const decideReview = (article: CareerEdition, outcome: "approved" | "revision" | "rejected") => {
    const action = outcome === "approved" ? "Duyệt bài" : outcome === "revision" ? "Yêu cầu chỉnh sửa" : "Không duyệt";
    transition(article, outcome, action);
  };
  const publish = (article: CareerEdition) => transition(article, "published", "Mô phỏng xuất bản", "Chỉ thay đổi trạng thái trong không gian biên tập trên trình duyệt.");
  const unpublish = (article: CareerEdition) => transition(article, "draft", "Đưa về bản nháp", "Bài không còn ở trạng thái đang hiển thị trong bản mô phỏng.");
  const deleteArticle = () => {
    if (!selectedId) return;
    setState(current => ({ ...current, articles: current.articles.filter(article => article.id !== selectedId) }));
    setSelectedId(null);
    setConfirm(null);
  };
  const resetWorkspace = () => {
    setSelectedId(null);
    setEditorTarget(undefined);
    setConfirm(null);
    reset();
  };
  const isDirtyNeedsReview = (article: CareerEdition) => article.status === "draft" || article.status === "revision" || article.status === "rejected";

  return <div className="career-workspace" data-testid="career-workspace">
    <div className="cw-shell">
      <header className="cw-hero">
        <div className="cw-hero-top">
          <div>
            <span className="cw-kicker"><BookOpen size={14} /> Nội dung hướng nghiệp</span>
            <h1>Biên tập hành trình nghề nghiệp</h1>
            <p>Quản lý chất lượng bài đọc theo từng chặng: hiểu bản thân, khám phá ngành nghề, chọn ngành học, lập lộ trình và tìm cơ hội trải nghiệm.</p>
          </div>
          <div className="cw-hero-action">
            <div className="cw-edition-count"><strong>{articles.length}</strong><span>bản biên tập</span></div>
            <button type="button" className="cw-button primary" onClick={() => setEditorTarget(null)} data-testid="button-create-career-article"><Plus size={15} />Tạo bài viết</button>
          </div>
        </div>
      </header>

      <section className="cw-overview" aria-label="Tổng quan biên tập">
        <article className="cw-stat" data-testid="metric-career-all"><span className="cw-stat-mark"><Layers3 size={16} /></span><div className="cw-stat-label">Tổng bài trong không gian này</div><div className="cw-stat-value"><strong>{articles.length}</strong><span>bài</span></div><div className="cw-stat-note">Gồm bản sao thư viện tham khảo và bài viết mới</div></article>
        <article className="cw-stat" data-testid="metric-career-review"><span className="cw-stat-mark"><Clock3 size={16} /></span><div className="cw-stat-label">Đang chờ duyệt</div><div className="cw-stat-value"><strong>{count("review")}</strong><span>bài</span></div><div className="cw-stat-note">Cần quyết định biên tập trước khi xuất bản</div></article>
        <article className="cw-stat" data-testid="metric-career-published"><span className="cw-stat-mark"><CheckCheck size={16} /></span><div className="cw-stat-label">Đang hiển thị</div><div className="cw-stat-value"><strong>{count("published")}</strong><span>bài</span></div><div className="cw-stat-note">Trạng thái mô phỏng, không thay đổi nội dung công khai</div></article>
        <article className="cw-stat" data-testid="metric-career-quality"><span className="cw-stat-mark"><AlertCircle size={16} /></span><div className="cw-stat-label">Cần rà soát cập nhật</div><div className="cw-stat-value"><strong>{overdueCount}</strong><span>bài</span></div><div className="cw-stat-note">Mốc rà soát gần nhất đã quá 120 ngày</div></article>
      </section>

      <div className="cw-layout">
        <section className="cw-main-panel" aria-label="Danh sách bài biên tập">
          <div className="cw-panel-heading"><div><span className="cw-eyebrow">Ban biên tập · Hướng nghiệp</span><h2>Hàng biên tập</h2><p>Theo dõi nội dung, trạng thái duyệt và người đọc chính.</p></div><button type="button" className="cw-button subtle" onClick={() => setConfirm("reset")} data-testid="button-reset-career-workspace"><RotateCcw size={13} />Đặt lại bản mẫu</button></div>
          <div className="cw-toolbar">
            <label className="cw-search"><Search size={15} /><input value={query} onChange={event => { setQuery(event.target.value); setPage(1); }} placeholder="Tìm tiêu đề, nội dung, chủ đề…" aria-label="Tìm bài viết hướng nghiệp" data-testid="input-career-search" /></label>
            <select className="cw-select" value={statusFilter} onChange={event => { setStatusFilter(event.target.value); setPage(1); }} aria-label="Lọc theo trạng thái" data-testid="filter-career-status">
              <option value="all">Mọi trạng thái</option>{Object.entries(statusLabels).map(([key, label]) => <option value={key} key={key}>{label}</option>)}
            </select>
            <select className="cw-select" value={audienceFilter} onChange={event => { setAudienceFilter(event.target.value); setPage(1); }} aria-label="Lọc theo người đọc" data-testid="filter-career-audience">
              <option value="all">Mọi người đọc</option>{audiencesInUse.map(audience => <option key={audience} value={audience}>{audience}</option>)}
            </select>
          </div>
          <div className="cw-section-tabs" role="tablist" aria-label="Lọc theo chặng hướng nghiệp">
            <button type="button" className="cw-tab" role="tab" aria-selected={sectionFilter === "all"} onClick={() => { setSectionFilter("all"); setPage(1); }} data-testid="tab-career-section-all">Tất cả <small>{articles.length}</small></button>
            {CAREER_SECTIONS.map(section => {
              const sectionCount = articles.filter(article => article.section === section.id).length;
              return <button type="button" key={section.id} className="cw-tab" role="tab" aria-selected={sectionFilter === section.id} onClick={() => { setSectionFilter(section.id); setPage(1); }} data-testid={`tab-career-section-${section.id}`}>{section.label}<small>{sectionCount}</small></button>;
            })}
          </div>
          <div className="cw-list-meta"><span><strong>{filteredArticles.length}</strong> bài phù hợp</span><span>{sectionFilter === "all" ? "Toàn bộ hành trình" : getSectionLabel(sectionFilter)}</span></div>
          <div className="cw-article-list">
            {pageArticles.map(article => {
              const issues = getQualityIssues(article);
              return <article key={article.id} className="cw-article-row" data-testid={`row-career-article-${article.id}`}>
                <div>
                  <button type="button" className="cw-article-title" onClick={() => setSelectedId(article.id)} data-testid={`button-open-career-article-${article.id}`}>{article.title}</button>
                  <p className="cw-article-summary">{article.summary}</p>
                  <div className="cw-article-meta"><span>{getSectionLabel(article.section)}</span><i className="cw-dot" /><span>{article.audience}</span><i className="cw-dot" /><span>{article.editor}</span>{issues.length > 0 && <><i className="cw-dot" /><span>{issues.length} mục cần xem</span></>}</div>
                </div>
                <div className="cw-row-actions"><span className={`cw-status ${article.status}`}>{statusLabels[article.status]}</span><button type="button" className="cw-icon-button" aria-label={`Chỉnh sửa ${article.title}`} onClick={() => setEditorTarget(article)} data-testid={`button-edit-career-article-${article.id}`}><Pencil size={14} /></button></div>
              </article>;
            })}
            {!pageArticles.length && <div className="cw-empty"><Search size={21} style={{ margin: "0 auto 9px", opacity: .55 }} /><strong>Chưa tìm thấy bài phù hợp</strong><div>Thử đổi từ khóa hoặc bộ lọc để xem nội dung khác.</div></div>}
          </div>
          <footer className="cw-pager"><span>Trang {currentPage} / {pageCount} · {filteredArticles.length} bài</span><div className="cw-pager-controls"><button type="button" className="cw-icon-button" aria-label="Trang trước" disabled={currentPage <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} data-testid="button-career-page-prev"><ChevronLeft size={16} /></button><button type="button" className="cw-icon-button" aria-label="Trang sau" disabled={currentPage >= pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))} data-testid="button-career-page-next"><ChevronRight size={16} /></button></div></footer>
        </section>

        <aside className="cw-aside" aria-label="Phân tích nội dung">
          <section className="cw-aside-panel">
            <span className="cw-eyebrow">Độ phủ nội dung</span><h2>Năm chặng hướng nghiệp</h2><p className="cw-aside-intro">Số bài theo từng chặng, tính từ các bản đang có trong không gian biên tập.</p>
            <div className="cw-coverage-list">{CAREER_SECTIONS.map(section => {
              const sectionArticles = articles.filter(article => article.section === section.id);
              return <div className="cw-coverage-item" key={section.id} data-testid={`coverage-career-section-${section.id}`}><span className="cw-coverage-label">{section.label}</span><span className="cw-coverage-count">{sectionArticles.length} bài</span><div className="cw-coverage-track"><div className="cw-coverage-fill" style={{ width: `${Math.max(0, sectionArticles.length / maxSection * 100)}%` }} /></div></div>;
            })}</div>
            <hr className="cw-divider" />
            <div className="cw-legend"><div className="cw-legend-row"><span>Đã duyệt hoặc đang hiển thị</span><strong>{count("approved") + count("published")}</strong></div><div className="cw-legend-row"><span>Cần duyệt hoặc chỉnh sửa</span><strong>{count("review") + count("revision")}</strong></div></div>
            <hr className="cw-divider" />
            <div className="cw-legend-row" style={{ marginBottom: 9 }}><span><UsersRound size={12} style={{ verticalAlign: "-2px", marginRight: 5 }} />Độ phủ theo người đọc</span><strong>{audiencesInUse.length} nhóm</strong></div>
            <div className="cw-coverage-list">{audiencesInUse.map(audience => <div className="cw-legend-row" key={audience} data-testid={`coverage-career-audience-${audience.replace(/\s+/g, "-").toLowerCase()}`}><span>{audience}</span><strong>{articles.filter(article => article.audience === audience).length}</strong></div>)}</div>
          </section>
          <section className="cw-aside-panel">
            <span className="cw-eyebrow">Chất lượng & cập nhật</span><h2>Việc cần chú ý</h2><p className="cw-aside-intro">{actionable.length} dấu hiệu cần xem qua {articles.length} bài; các gợi ý được tính trực tiếp từ nội dung và ngày rà soát.</p>
            <div className="cw-issue-list">
              <div className="cw-issue"><CalendarClock size={14} /><span><strong>{overdueCount} bài</strong> chưa rà soát trong hơn 120 ngày.</span></div>
              <div className="cw-issue"><AlertCircle size={14} /><span><strong>{articles.filter(article => article.summary.trim().length < 70).length} bài</strong> có phần giới thiệu ngắn hơn 70 ký tự.</span></div>
              <div className="cw-issue"><BookOpen size={14} /><span><strong>{articles.filter(article => article.body.trim().length < 500).length} bài</strong> có nội dung dưới 500 ký tự.</span></div>
            </div>
            <p className="cw-storage">Dữ liệu được lưu trong trình duyệt này. Mọi thay đổi là minh họa biên tập, không tác động đến trang nội dung dành cho người đọc.</p>
            {storageError && <div className="cw-storage-error" role="alert" data-testid="status-career-storage-error">{storageError}<button type="button" className="cw-button secondary" style={{ marginTop: 8 }} onClick={() => setConfirm("reset")} data-testid="button-recover-career-storage">Khôi phục bản mẫu</button></div>}
          </section>
          <section className="cw-aside-panel">
            <span className="cw-eyebrow">Quy trình gợi ý</span><h2>Từ bản nháp đến người đọc</h2>
            <div className="cw-issue-list">
              <div className="cw-issue"><span className="cw-status draft">1</span><span>Biên tập nội dung, nhóm người đọc và chặng phù hợp.</span></div>
              <div className="cw-issue"><span className="cw-status review">2</span><span>Gửi duyệt để nhóm biên tập quyết định.</span></div>
              <div className="cw-issue"><span className="cw-status approved">3</span><span>Chỉ bài đã duyệt mới có thể mô phỏng xuất bản.</span></div>
            </div>
          </section>
        </aside>
      </div>
    </div>

    {selected && <div className="cw-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setSelectedId(null); }}>
      <section className="cw-modal cw-detail" role="dialog" aria-modal="true" aria-labelledby="career-detail-title">
        <div className="cw-detail-head"><span className={`cw-status ${selected.status}`} data-testid={`detail-status-${selected.id}`}>{statusLabels[selected.status]}</span><button type="button" className="cw-icon-button" aria-label="Đóng chi tiết" onClick={() => setSelectedId(null)} data-testid="button-close-career-detail"><X size={18} /></button></div>
        <span className="cw-eyebrow">{getSectionLabel(selected.section)} · {selected.audience}</span>
        <h2 id="career-detail-title" data-testid={`detail-title-${selected.id}`}>{selected.title}</h2>
        <p className="cw-detail-summary">{selected.summary}</p>
        <div className="cw-tags">{selected.tags.map(tag => <span className="cw-tag" key={tag}>{tag}</span>)}</div>
        {getQualityIssues(selected).length > 0 && <div className="cw-warning"><AlertCircle size={15} /><span>{getQualityIssues(selected).join(" · ")}</span></div>}
        <div className="cw-detail-content" data-testid={`detail-body-${selected.id}`}>{selected.body}</div>
        <div className="cw-article-meta" style={{ marginBottom: 14 }}><span>Biên tập: {selected.editor}</span><i className="cw-dot" /><span>Rà soát: {formatCareerDate(selected.lastChecked)}</span><i className="cw-dot" /><span>Dự kiến: {formatCareerDate(selected.scheduledFor)}</span></div>
        <div className="cw-detail-actions">
          <button type="button" className="cw-button secondary" onClick={() => setEditorTarget(selected)} data-testid="button-edit-detail"><Pencil size={13} />Chỉnh sửa</button>
          {isDirtyNeedsReview(selected) && <button type="button" className="cw-button primary" onClick={() => submitForReview(selected)} data-testid="button-submit-review"><Send size={13} />Gửi duyệt</button>}
          {selected.status === "review" && <>
            <button type="button" className="cw-button primary" onClick={() => decideReview(selected, "approved")} data-testid="button-approve-article"><Check size={13} />Duyệt</button>
            <button type="button" className="cw-button secondary" onClick={() => decideReview(selected, "revision")} data-testid="button-request-revision">Yêu cầu chỉnh sửa</button>
            <button type="button" className="cw-button secondary" onClick={() => decideReview(selected, "rejected")} data-testid="button-reject-article">Không duyệt</button>
          </>}
          {selected.status === "approved" && <button type="button" className="cw-button primary" onClick={() => publish(selected)} data-testid="button-simulate-publish"><ArrowDown size={13} />Mô phỏng xuất bản</button>}
          {selected.status === "published" && <button type="button" className="cw-button secondary" onClick={() => unpublish(selected)} data-testid="button-return-to-draft">Đưa về bản nháp</button>}
          <button type="button" className="cw-button subtle" onClick={() => setConfirm("delete")} data-testid="button-delete-career-article"><Trash2 size={13} />Xóa bản này</button>
        </div>
        <hr className="cw-divider" />
        <h3 style={{ margin: "0 0 12px", color: "#3b5145", font: "600 17px Georgia,serif" }}><History size={14} style={{ verticalAlign: "-2px", marginRight: 6 }} />Lịch sử biên tập trên trình duyệt</h3>
        <div>{selected.history.slice(0, 6).map(entry => <div className="cw-history-line" key={entry.id}><strong>{entry.action}</strong><span>{formatCareerDate(entry.at.slice(0, 10))}{entry.note ? ` · ${entry.note}` : ""}</span></div>)}</div>
      </section>
    </div>}
    {editorTarget !== undefined && <CareerArticleEditor article={editorTarget ?? undefined} onClose={() => setEditorTarget(undefined)} onSave={saveArticle} />}
    {confirm && <div className="cw-modal-backdrop" role="presentation"><section className="cw-modal cw-confirm" role="alertdialog" aria-modal="true" aria-labelledby="confirm-career-title">
      <span className="cw-eyebrow">{confirm === "reset" ? "Đặt lại không gian" : "Xóa bản biên tập"}</span>
      <h2 id="confirm-career-title">{confirm === "reset" ? "Khôi phục bộ nội dung ban đầu?" : "Xóa bài viết này?"}</h2>
      <p>{confirm === "reset" ? "Các chỉnh sửa, bài mới và lịch sử trong trình duyệt này sẽ mất. Thư viện bài viết gốc vẫn được giữ nguyên." : "Bản biên tập cùng lịch sử cục bộ của bài này sẽ bị xóa. Bài tham khảo gốc không bị ảnh hưởng."}</p>
      <div className="cw-modal-actions"><button type="button" className="cw-button secondary" onClick={() => setConfirm(null)} data-testid="button-cancel-career-confirm">Giữ lại</button><button type="button" className="cw-button primary" onClick={confirm === "reset" ? resetWorkspace : deleteArticle} data-testid="button-confirm-career-action">{confirm === "reset" ? "Khôi phục bản mẫu" : "Xóa bản biên tập"}</button></div>
    </section></div>}
  </div>;
}

export default function CareerWorkspace() {
  return <AdminDesignFrame moduleId="career" title="Không gian biên tập hướng nghiệp" description="Điều phối nội dung, kiểm duyệt và độ phủ theo hành trình nghề nghiệp." legacyPage={<LegacyPage />}>
    <CareerWorkspaceContent />
  </AdminDesignFrame>;
}