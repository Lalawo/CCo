import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import { ArrowLeft, ArrowRight, BookOpen, Clock3, ExternalLink, Search, Sparkles } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import { CAREER_SECTIONS, careerLibraryArticles, type CareerSection } from "@/data/career-library";
import { safeContentUrl, usePublishedDesignContent } from "@/lib/design-content";
import { DiscoveryFrame } from "../career-discovery/shared";
import { projectCareerLibraryArticles, type ProjectedCareerArticle } from "./projection";

const sectionIds = CAREER_SECTIONS.map(section => section.id);
const toolLinks: Record<CareerSection, { label: string; href: string }> = {
  self: { label: "Thử bài khám phá bản thân", href: "/dinh-huong/ban-than" },
  industry: { label: "Khám phá ngành nghề", href: "/dinh-huong/nganh-nghe" },
  major: { label: "Tra cứu ngành học", href: "/dinh-huong/chon-nganh" },
  roadmap: { label: "Lập lộ trình khám phá", href: "/dinh-huong/lo-trinh" },
  opportunity: { label: "Xem cơ hội công khai", href: "/dinh-huong/co-hoi" },
};
const PAGE_SIZE = 9;
const sectionInfo = (id: CareerSection) => CAREER_SECTIONS.find(section => section.id === id)!;

function ArticleBody({ body }: { body: string }) {
  const normalized = body.includes("\n\n") ? body : `BÀI ĐỌC\n${body}\n\nBÀI TẬP GỢI Ý\nViết một câu hỏi bạn muốn kiểm chứng. Chọn một bước nhỏ và một nguồn đáng tin cậy để tìm hiểu thêm. Ghi lại điều đã học, không cần vội kết luận.`;
  return <div className="space-y-6">
    {normalized.split(/\n\n+/).map((block, index) => {
      const lines = block.split("\n");
      const first = lines[0];
      if (/^(BẮT ĐẦU|NHÌN RÕ|THỬ MỘT BƯỚC|BÀI TẬP|CÂU HỎI|LƯU Ý|NGUYÊN TẮC|CÁCH TIẾN HÀNH|THỰC HÀNH|GIỚI HẠN|BƯỚC TIẾP THEO)/.test(first)) {
        return <section key={index}><h2 className="mb-2 text-lg font-extrabold text-[#172235]">{first}</h2><p className="whitespace-pre-line text-[15px] leading-7 text-[#536174]">{lines.slice(1).join("\n")}</p></section>;
      }
      return <p key={index} className="whitespace-pre-line text-[15px] leading-7 text-[#536174]">{block}</p>;
    })}
  </div>;
}

function ArticleCard({ article }: { article: ProjectedCareerArticle }) {
  return <Link href={`/dinh-huong/thu-vien/${article.slug}`} data-testid={`card-library-article-${article.slug}`} className="group flex h-full flex-col rounded-2xl border border-[#e2e7ed] bg-white p-5 transition hover:-translate-y-0.5 hover:border-[#c6a0a7] hover:shadow-[0_16px_36px_-28px_rgba(23,34,53,.5)]">
    <div className="flex items-center justify-between gap-3"><span className="rounded-full bg-[#fff3e8] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#a85a19]">{sectionInfo(article.section).label}</span><span className="inline-flex items-center gap-1 text-xs text-[#8190a1]"><Clock3 className="h-3.5 w-3.5" />{article.readingMinutes} phút</span></div>
    <h3 className="mt-4 text-lg font-extrabold leading-6 text-[#172235] group-hover:text-[#0047d1]">{article.title}</h3>
    <p className="mt-2 flex-1 text-sm leading-6 text-[#69778a]">{article.summary}</p>
    <div className="mt-4 flex flex-wrap gap-1.5">{article.tags.slice(0, 3).map(tag => <span key={tag} className="rounded-full bg-[#f2f4f7] px-2.5 py-1 text-[10px] font-medium text-[#667386]">{tag}</span>)}</div>
    <span className={`mt-3 inline-flex w-fit rounded-full px-2.5 py-1 text-[10px] font-bold ${article.edition ? "bg-[#e8f3ee] text-[#28715d]" : "bg-[#f2f4f7] text-[#617084]"}`}>{article.edition ? "Phiên bản CMS đã xuất bản" : "Bài tham khảo gốc"}</span>
    <span className="mt-5 inline-flex items-center gap-2 text-sm font-bold text-[#172235]">Đọc bài <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" /></span>
  </Link>;
}

export function CareerLibrarySection({ section }: { section: CareerSection }) {
  const publicationQuery = usePublishedDesignContent();
  const projectedArticles = useMemo(() => projectCareerLibraryArticles(publicationQuery.error ? [] : publicationQuery.records), [publicationQuery.error, publicationQuery.records]);
  const items = projectedArticles.filter(article => article.section === section)
    .sort((a, b) => Number("edition" in b && b.edition) - Number("edition" in a && a.edition));
  return <section aria-label={`Thư viện: ${sectionInfo(section).label}`} className="mt-10 rounded-3xl border border-[#e4e8ee] bg-[#fffaf5] p-5 sm:p-7">
    <div className="flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#005aff]">Thư viện nghề nghiệp · bài tham khảo và phiên bản CMS</p><h2 className="mt-1 text-xl font-extrabold">{sectionInfo(section).label}: đọc để tìm câu hỏi tốt hơn</h2><p className="mt-1 text-sm text-[#69778a]">{sectionInfo(section).description} · {items.length} bài</p></div><Link href={`/dinh-huong/thu-vien?section=${section}`} className="inline-flex items-center gap-2 rounded-xl bg-[#172235] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#283950]">Mở thư viện <ArrowRight className="h-4 w-4" /></Link></div>
    {publicationQuery.error && <p role="alert" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">Không tải được ấn bản CMS: {publicationQuery.error} Bài tham khảo gốc vẫn có sẵn và không bị thay thế.{publicationQuery.refetch && <button type="button" onClick={() => void publicationQuery.refetch()} className="ml-1 font-bold underline">Thử lại</button>}</p>}
    {publicationQuery.isLoading && <p role="status" className="mt-4 text-xs text-[#718096]">Đang kiểm tra các ấn bản đã duyệt; bài tham khảo gốc vẫn hiển thị.</p>}
    <div className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">{items.map(article => <ArticleCard key={article.id} article={article} />)}</div>
  </section>;
}

export default function CareerLibraryPage() {
  const [location, navigate] = useLocation();
  const search = useSearch();
  const publicationQuery = usePublishedDesignContent();
  const articles = useMemo(() => projectCareerLibraryArticles(publicationQuery.error ? [] : publicationQuery.records), [publicationQuery.error, publicationQuery.records]);
  const cmsEditions = articles.filter(article => "edition" in article && article.edition);
  const params = useMemo(() => new URLSearchParams(search), [search]);
  const detailSlug = location.split("?")[0].startsWith("/dinh-huong/thu-vien/") ? decodeURIComponent(location.split("?")[0].slice("/dinh-huong/thu-vien/".length)) : "";
  const article = detailSlug ? articles.find(item => item.slug === detailSlug) : undefined;
  const sectionParam = params.get("section");
  const selectedSection: CareerSection | "all" = sectionParam === "all" ? "all" : sectionIds.includes(sectionParam as CareerSection) ? sectionParam as CareerSection : "all";
  const [query, setQuery] = useState(params.get("q") || "");
  const [audience, setAudience] = useState(params.get("audience") || "all");
  const [page, setPage] = useState(1);
  useEffect(() => {
    document.title = article ? `${article.title} | Thư viện hướng nghiệp CareerConnect` : "Thư viện hướng nghiệp | CareerConnect";
    let description = document.querySelector('meta[name="description"]');
    if (!description) { description = document.createElement("meta"); description.setAttribute("name", "description"); document.head.appendChild(description); }
    description.setAttribute("content", article?.summary || "Thư viện bài đọc giáo dục độc lập về hiểu mình, ngành nghề, ngành học, lộ trình và cơ hội nghề nghiệp.");
  }, [article]);
  useEffect(() => setPage(1), [selectedSection, query, audience]);
  const scopedArticles = useMemo(() => selectedSection === "all" ? articles : articles.filter(item => item.section === selectedSection), [selectedSection, articles]);
  const audiences = useMemo(() => [...new Set(scopedArticles.map(item => item.audience))], [scopedArticles]);
  const filtered = useMemo(() => scopedArticles.filter(item => (audience === "all" || item.audience === audience) && (!query.trim() || `${item.title} ${item.summary} ${item.tags.join(" ")}`.toLocaleLowerCase("vi").includes(query.trim().toLocaleLowerCase("vi")))), [scopedArticles, audience, query]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visible = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const related = article ? articles.filter(item => item.section === article.section && item.slug !== article.slug).slice(0, 3) : [];
  const updateSection = (id: CareerSection | "all") => {
    const next = new URLSearchParams(search);
    next.set("section", id);
    navigate(`/dinh-huong/thu-vien?${next.toString()}`);
  };
  const frameIntro = "Ba mươi bài đọc thực hành để biến băn khoăn thành câu hỏi và bước tìm hiểu cụ thể. Đây là thư viện giáo dục được biên soạn độc lập, không phải dữ liệu CMS đã duyệt hoặc xác minh.";
  if (detailSlug && !article) return <PublicLayout><DiscoveryFrame eyebrow="Thư viện hướng nghiệp" title="Không tìm thấy bài viết" intro="Đường dẫn có thể đã thay đổi. Bạn vẫn có thể tiếp tục đọc các bài tham khảo trong thư viện."><Link href="/dinh-huong/thu-vien" className="inline-flex items-center gap-2 rounded-xl bg-[#172235] px-5 py-3 text-sm font-bold text-white"><ArrowLeft className="h-4 w-4" />Trở lại thư viện</Link></DiscoveryFrame></PublicLayout>;
  if (article) return <PublicLayout><DiscoveryFrame eyebrow={`${sectionInfo(article.section).label} · ${article.readingMinutes} phút đọc`} title={article.title} intro={article.summary}>
    <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_300px]">
      <article className="rounded-3xl border border-[#e2e7ed] bg-white p-6 sm:p-9" data-testid="article-library-detail">
        <div className="mb-7 flex flex-wrap items-center gap-2 border-b border-[#edf0f3] pb-5 text-xs"><span className={`rounded-full px-3 py-1.5 font-bold ${article.edition ? "bg-[#e8f3ee] text-[#28715d]" : "bg-[#fff3e8] text-[#a85a19]"}`}>{article.edition ? "Phiên bản CMS đã xuất bản" : "Bài tham khảo gốc"}</span><span className="text-[#8591a0]">{article.edition ? `Bản biên tập CMS · mã thư viện ${article.metadata.libraryId}` : "Nội dung giáo dục được biên soạn độc lập, không phải bản CMS đã duyệt"}</span></div>
        {publicationQuery.error && <p role="alert" className="mb-6 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs leading-5 text-amber-900"><strong>Không thể xác nhận trạng thái ấn bản CMS.</strong> {publicationQuery.error} Bài tham khảo gốc vẫn là nguồn độc lập.</p>}
        <ArticleBody body={article.body} />
        {article.sourceUrl && safeContentUrl(article.sourceUrl) && <a href={safeContentUrl(article.sourceUrl)} target="_blank" rel="noopener noreferrer" className="mt-6 inline-flex items-center gap-2 text-sm font-bold text-[#005aff]">Mở nguồn của ấn bản <ExternalLink className="h-4 w-4" /></a>}
        {article.edition && article.originalReference && <section className="mt-8 rounded-2xl border border-[#e1e6ed] bg-[#f8fafc] p-5"><p className="text-xs font-bold uppercase tracking-[.13em] text-[#005aff]">Lớp nội dung riêng biệt</p><h2 className="mt-1 text-lg font-extrabold">Bài tham khảo gốc · không bị CMS ghi đè</h2><p className="mt-1 text-sm leading-6 text-[#687589]">Bản CMS phía trên là ấn bản đang xuất bản. Bài tham khảo gốc bên dưới được giữ nguyên; nếu ấn bản CMS được rút khỏi xuất bản, trang tự trở về bản này.</p><div className="mt-4 border-t border-[#e2e7ed] pt-4"><ArticleBody body={article.originalReference.body} /></div></section>}
        {!article.edition && <p className="mt-8 rounded-2xl border border-[#f0dfc8] bg-[#fffaf3] p-4 text-sm leading-6 text-[#765c3d]">Bạn đang đọc bản tham khảo gốc, độc lập với CMS. Phiên bản CMS chỉ xuất hiện khi đang được xuất bản; bản gốc vẫn sẵn có nếu phiên bản đó được rút.</p>}
        <div className="mt-8 rounded-2xl border border-[#f0dfc8] bg-[#fffaf3] p-4 text-sm leading-6 text-[#765c3d]">Nội dung mang tính giáo dục và gợi mở, không phải lời khuyên chuyên môn, kết luận năng lực hay bảo đảm tuyển sinh/việc làm. Hãy kiểm tra các yêu cầu hiện hành tại nguồn chính thức có liên quan.</div>
      </article>
      <aside className="space-y-4">
        <section className="rounded-3xl bg-[#172235] p-6 text-white"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#ffc27d]">Tiếp tục khám phá</p><h2 className="mt-2 text-xl font-bold">{toolLinks[article.section].label}</h2><p className="mt-2 text-sm leading-6 text-[#c9d2dd]">Dùng công cụ công khai làm bước thực hành tiếp theo. Nội dung thư viện vẫn độc lập với tài liệu CMS.</p><Link href={toolLinks[article.section].href} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#f2a64a] px-4 py-3 text-sm font-extrabold text-[#172235]">{toolLinks[article.section].label}<ArrowRight className="h-4 w-4" /></Link></section>
        <Link href={`/dinh-huong/thu-vien?section=${article.section}`} className="block rounded-2xl border border-[#e1e6ed] bg-white p-4 text-sm font-bold text-[#172235] hover:border-[#005aff]"><ArrowLeft className="mr-2 inline h-4 w-4" />Các bài trong mục {sectionInfo(article.section).label}</Link>
      </aside>
    </div>
    <section className="mt-10"><div className="mb-4 flex items-end justify-between"><div><p className="text-xs font-bold uppercase tracking-[.15em] text-[#005aff]">Đọc tiếp</p><h2 className="mt-1 text-2xl font-extrabold">Cùng chủ đề</h2></div><Link href="/dinh-huong/thu-vien" className="text-sm font-bold text-[#005aff]">Toàn bộ thư viện</Link></div><div className="grid gap-3 md:grid-cols-3">{related.map(item => <ArticleCard key={item.id} article={item} />)}</div></section>
  </DiscoveryFrame></PublicLayout>;
  return <PublicLayout><DiscoveryFrame eyebrow="Thư viện hướng nghiệp" title="Tìm hiểu trước. Chọn bước tiếp theo." intro={frameIntro}>
    {publicationQuery.error && <div role="alert" className="mb-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-900" data-testid="status-library-cms-error"><strong>Không tải được các ấn bản CMS.</strong> {publicationQuery.error} Thư viện tham khảo gốc vẫn hoạt động riêng và không bị thay thế.{publicationQuery.refetch && <button type="button" onClick={() => void publicationQuery.refetch()} className="ml-2 font-bold underline">Thử tải lại</button>}</div>}
    {publicationQuery.isLoading && <p role="status" className="mb-5 rounded-xl border border-[#dfe5ec] bg-white p-3 text-xs text-[#687589]">Đang kiểm tra ấn bản CMS đã xuất bản; 30 bài tham khảo gốc vẫn sẵn sàng.</p>}
    <div className="mb-7 rounded-3xl bg-[#172235] p-6 text-white sm:flex sm:items-end sm:justify-between sm:gap-8 sm:p-8"><div className="max-w-2xl"><p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.17em] text-[#ffc27d]"><Sparkles className="h-4 w-4" />Tham khảo độc lập</p><h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">Đọc để đặt câu hỏi. Trải nghiệm để hiểu thêm.</h2><p className="mt-2 text-sm leading-6 text-[#c9d2dd]">30 bài tham khảo gốc · {cmsEditions.length} ấn bản CMS đang xuất bản · 5 chủ đề.</p></div><Link href={toolLinks[selectedSection === "all" ? "self" : selectedSection].href} className="mt-5 inline-flex shrink-0 items-center gap-2 rounded-xl bg-[#f2a64a] px-5 py-3 text-sm font-extrabold text-[#172235] sm:mt-0">{toolLinks[selectedSection === "all" ? "self" : selectedSection].label}<ArrowRight className="h-4 w-4" /></Link></div>
    <nav aria-label="Chủ đề thư viện" className="mb-6 flex gap-2 overflow-x-auto pb-2"><button type="button" data-testid="tab-library-all" aria-pressed={selectedSection === "all"} onClick={() => updateSection("all")} className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-bold transition ${selectedSection === "all" ? "bg-[#172235] text-white" : "border border-[#dfe5ec] bg-white text-[#617084] hover:border-[#005aff] hover:text-[#005aff]"}`}>Tất cả <span className="ml-2 text-xs opacity-65">{articles.length}</span></button>{sectionIds.map(id => <button key={id} type="button" data-testid={`tab-library-${id}`} aria-pressed={selectedSection === id} onClick={() => updateSection(id)} className={`shrink-0 rounded-full px-4 py-2.5 text-sm font-bold transition ${selectedSection === id ? "bg-[#172235] text-white" : "border border-[#dfe5ec] bg-white text-[#617084] hover:border-[#005aff] hover:text-[#005aff]"}`}>{sectionInfo(id).label}<span className="ml-2 text-xs opacity-65">{articles.filter(item => item.section === id).length}</span></button>)}</nav>
    <section className="rounded-3xl border border-[#e1e6ed] bg-white p-5 sm:p-6">
      <div className="grid gap-3 md:grid-cols-[1fr_300px]">
        <label className="flex items-center gap-3 rounded-xl border border-[#dfe5ec] px-4 py-3 focus-within:border-[#005aff]"><Search className="h-4 w-4 text-[#8a96a6]" /><input data-testid="input-library-search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Tìm theo tiêu đề, tóm tắt hoặc thẻ..." className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-[#9aa5b3]" /></label>
        <label className="flex items-center gap-2 rounded-xl border border-[#dfe5ec] px-4"><span className="shrink-0 text-xs font-semibold text-[#718096]">Đối tượng</span><select data-testid="select-library-audience" value={audience} onChange={event => setAudience(event.target.value)} className="min-w-0 flex-1 bg-transparent py-3 text-sm outline-none"><option value="all">Tất cả</option>{audiences.map(item => <option key={item} value={item}>{item}</option>)}</select></label>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-b border-[#edf0f3] pb-4"><div><p className="text-xl font-extrabold">{selectedSection === "all" ? "Tất cả chủ đề" : sectionInfo(selectedSection).label}</p><p className="mt-1 text-sm text-[#718096]">{selectedSection === "all" ? "Duyệt bài tham khảo gốc và các ấn bản CMS đã xuất bản." : sectionInfo(selectedSection).description}</p></div><span className="rounded-full bg-[#f3f5f7] px-3 py-1.5 text-xs font-bold text-[#58677a]" data-testid="status-library-count">{filtered.length} bài · {filtered.filter(item => item.edition).length} bản CMS</span></div>
      {visible.length ? <div className="mt-5 grid gap-3 md:grid-cols-2 lg:grid-cols-3">{visible.map(item => <ArticleCard key={item.id} article={item} />)}</div> : <div className="mt-5 rounded-2xl border border-dashed border-[#d5dce5] bg-[#fafbfd] px-6 py-12 text-center"><BookOpen className="mx-auto h-8 w-8 text-[#005aff]" /><h3 className="mt-3 font-bold">Chưa có bài khớp bộ lọc</h3><p className="mt-1 text-sm text-[#718096]">Thử một từ khóa khác hoặc xem toàn bộ bài trong chủ đề.</p><button type="button" onClick={() => { setQuery(""); setAudience("all"); }} className="mt-4 rounded-xl border border-[#dce2e9] px-4 py-2 text-sm font-bold hover:border-[#005aff]">Xóa bộ lọc</button></div>}
      {filtered.length > PAGE_SIZE && <nav aria-label="Phân trang thư viện" className="mt-6 flex items-center justify-between border-t border-[#edf0f3] pt-4"><button type="button" disabled={page <= 1} onClick={() => setPage(value => Math.max(1, value - 1))} className="rounded-xl border border-[#dce2e9] px-4 py-2 text-sm font-semibold disabled:opacity-40">Trước</button><span className="text-xs font-semibold text-[#718096]">Trang {page} / {pageCount}</span><button type="button" disabled={page >= pageCount} onClick={() => setPage(value => Math.min(pageCount, value + 1))} className="rounded-xl border border-[#dce2e9] px-4 py-2 text-sm font-semibold disabled:opacity-40">Tiếp</button></nav>}
    </section>
    <p className="mt-5 rounded-2xl border border-[#f0dfc8] bg-[#fffaf3] p-4 text-xs leading-5 text-[#765c3d]">Toàn bộ thư viện là tài liệu giáo dục tham khảo được biên soạn độc lập, không phải tài liệu đã được CMS duyệt hoặc xác minh. Dữ liệu CMS xuất bản (nếu có) và bản xem trước phát triển được hiển thị riêng trên từng công cụ; chúng không thay thế thư viện này hay nguồn chính thức.</p>
  </DiscoveryFrame></PublicLayout>;
}