import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link, useParams } from "wouter";
import { ArrowRight, BookOpen, CalendarDays, ChevronRight, Clock, Search, Tag } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import PageHero from "@/components/public/PageHero";
import ScrollRow from "@/components/public/ScrollRow";
import {
  BLOG_CATEGORIES, findCategory, findPost, findSubCategory, formatBlogDate, sortedPosts,
  type BlogCategory, type BlogPost,
} from "@/data/blog";

function usePageTitle(title: string) {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} | CareerConnect Blog`;
    return () => { document.title = previous; };
  }, [title]);
}

function Breadcrumbs({ items }: { items: { label: string; href?: string }[] }) {
  return (
    <nav aria-label="Đường dẫn" className="flex flex-wrap items-center gap-1 text-xs text-[#7a8495]">
      {items.map((item, i) => (
        <span key={i} className="inline-flex items-center gap-1">
          {i > 0 && <ChevronRight className="h-3 w-3" />}
          {item.href ? <Link href={item.href} className="hover:text-[#bd1e46]">{item.label}</Link> : <span className="text-[#39445a]">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}

function BlogTabs({ active }: { active?: string }) {
  return (
    <div className="border-b border-[#e7e9ee] bg-white">
      <ScrollRow nowrap className="mx-auto max-w-7xl gap-1 px-3 sm:px-8" data-testid="blog-category-tabs">
        <TabLink href="/blog" active={!active}>Tất cả</TabLink>
        {BLOG_CATEGORIES.map(c => <TabLink key={c.slug} href={`/blog/chuyen-muc/${c.slug}`} active={active === c.slug}>{c.name}</TabLink>)}
      </ScrollRow>
    </div>
  );
}

function TabLink({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return <Link href={href} aria-current={active ? "page" : undefined} className={`whitespace-nowrap border-b-2 px-3 py-3 text-[13px] font-semibold transition ${active ? "border-[#bd1e46] text-[#bd1e46]" : "border-transparent text-[#4a556b] hover:text-[#bd1e46]"}`}>{children}</Link>;
}

function Cover({ post, tall = false }: { post: BlogPost; tall?: boolean }) {
  const cat = findCategory(post.category)!;
  const sub = findSubCategory(post.category, post.subCategory);
  return (
    <div className={`relative flex ${tall ? "h-44 sm:h-64" : "h-24 w-28 shrink-0 sm:h-44 sm:w-auto"} items-end overflow-hidden rounded-[20px] p-3 sm:p-4 text-white shadow-[0_18px_40px_-28px_rgba(16,32,72,.6)] transition duration-500 group-hover:-translate-y-1`} style={{ background: coverArt(post.title, cat.accent) }}>
      <svg aria-hidden className="absolute -right-8 -top-8 h-44 w-44 text-white/15 transition duration-700 group-hover:rotate-45" viewBox="0 0 100 100" fill="none"><circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="1" /><circle cx="50" cy="50" r="30" stroke="currentColor" strokeWidth="1" strokeDasharray="3 5" /><path d="M50 4v92M4 50h92" stroke="currentColor" strokeWidth=".6" /></svg>
      <BookOpen className="absolute left-4 top-4 h-6 w-6 opacity-40" />
      <span className={`${tall ? "" : "hidden sm:inline"} rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold backdrop-blur`}>{sub?.name ?? cat.name}</span>
    </div>
  );
}

/** Each post gets its own light spot on the category hue, so covers feel hand-made without stock photos. */
function coverArt(title: string, accent: string) {
  const seed = [...title].reduce((sum, char) => sum + char.charCodeAt(0), 0);
  return `radial-gradient(circle at ${20 + (seed % 60)}% ${10 + ((seed >> 3) % 50)}%, rgba(255,255,255,.35), transparent 42%), radial-gradient(circle at 100% 100%, #ff6a5e44, transparent 45%), linear-gradient(135deg, ${accent} 0%, #0f1a33 100%)`;
}

function PostMeta({ post }: { post: BlogPost }) {
  return (
    <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#7a8495]">
      <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" />{formatBlogDate(post.publishedAt)}</span>
      <span className="inline-flex items-center gap-1"><Clock className="h-3.5 w-3.5" />{post.readMinutes} phút đọc</span>
    </div>
  );
}

function PostCard({ post }: { post: BlogPost }) {
  return (
    <Link href={`/blog/${post.slug}`} className="group flex gap-3.5 sm:flex-col sm:gap-3" data-testid={`blog-card-${post.slug}`}>
      <Cover post={post} />
      <div className="min-w-0">
        <p className="text-[11px] font-bold uppercase tracking-wider text-[#bd1e46]">{findCategory(post.category)?.name}</p>
        <h3 className="mt-0.5 line-clamp-3 text-[15px] font-bold leading-snug sm:mt-1 sm:line-clamp-none text-[#172235] group-hover:text-[#bd1e46]">{post.title}</h3>
        <p className="mt-1.5 hidden text-[13px] leading-6 text-[#5b6577] sm:line-clamp-2">{post.excerpt}</p>
        <div className="mt-2"><PostMeta post={post} /></div>
      </div>
    </Link>
  );
}

function PostRow({ post }: { post: BlogPost }) {
  return (
    <Link href={`/blog/${post.slug}`} className="group flex gap-3 rounded-lg p-2 hover:bg-[#f7f8fa]">
      <span className="mt-1 h-12 w-12 shrink-0 rounded-xl" style={{ background: coverArt(post.title, findCategory(post.category)?.accent ?? "#bd1e46") }} />
      <span>
        <span className="line-clamp-2 text-[13px] font-semibold leading-5 text-[#172235] group-hover:text-[#bd1e46]">{post.title}</span>
        <span className="mt-1 block text-[11px] text-[#7a8495]">{formatBlogDate(post.publishedAt)}</span>
      </span>
    </Link>
  );
}

function Sidebar({ exclude }: { exclude?: string }) {
  const latest = sortedPosts().filter(p => p.slug !== exclude).slice(0, 5);
  return (
    <aside className="space-y-6">
      <section className="cc-card p-5">
        <h2 className="mb-3 text-sm font-bold text-[#172235]">Chuyên mục</h2>
        <ul className="space-y-3">
          {BLOG_CATEGORIES.map(c => (
            <li key={c.slug}>
              <Link href={`/blog/chuyen-muc/${c.slug}`} className="flex items-center justify-between text-[13px] font-semibold text-[#29364e] hover:text-[#bd1e46]">
                {c.name}<span className="text-[11px] font-normal text-[#8b94a3]">{sortedPosts().filter(p => p.category === c.slug).length}</span>
              </Link>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {c.children.map(s => <Link key={s.slug} href={`/blog/chuyen-muc/${c.slug}/${s.slug}`} className="rounded-full bg-[#f5f6f8] px-2.5 py-1 text-[11px] text-[#4a556b] hover:bg-[#f8f0f2] hover:text-[#bd1e46]">{s.name}</Link>)}
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className="cc-card p-5">
        <h2 className="mb-2 text-sm font-bold text-[#172235]">Bài viết mới</h2>
        <div className="space-y-1">{latest.map(p => <PostRow key={p.slug} post={p} />)}</div>
      </section>
      <section className="rounded-xl bg-[#10182c] p-5 text-white">
        <p className="text-sm font-bold">Sẵn sàng ứng tuyển?</p>
        <p className="mt-1 text-xs leading-5 text-white/70">Hàng nghìn việc làm và cơ hội thực tập đang chờ bạn trên CareerConnect.</p>
        <Link href="/viec-lam" className="mt-3 inline-flex items-center gap-1 rounded-md bg-[#c51e4b] px-3 py-2 text-xs font-semibold">Tìm việc ngay <ArrowRight className="h-3.5 w-3.5" /></Link>
      </section>
    </aside>
  );
}

function Hero({ title, description, crumbs, children }: { title: string; description: string; crumbs: { label: string; href?: string }[]; children?: ReactNode }) {
  return (
    <PageHero containerClassName="mx-auto max-w-7xl px-5 sm:px-8" crumbs={crumbs} title={title} description={description}>
      {children}
    </PageHero>
  );
}

export function BlogHome() {
  usePageTitle("Blog hướng nghiệp và việc làm");
  const [query, setQuery] = useState("");
  const posts = sortedPosts();
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q ? posts.filter(p => `${p.title} ${p.excerpt} ${p.tags.join(" ")}`.toLowerCase().includes(q)) : null;
  }, [query, posts]);
  const featured = posts.filter(p => p.featured);
  const [lead, ...others] = featured;

  return (
    <PublicLayout>
      <Hero title="CareerConnect Blog" description="Cẩm nang tìm việc, phát triển sự nghiệp, kiến thức ngành nghề và tuyển dụng, do Ban biên tập CareerConnect thực hiện." crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Blog" }]}>
        <label className="flex h-12 max-w-xl items-center gap-2 rounded-xl bg-white px-3">
          <Search className="h-4 w-4 text-[#8b94a3]" />
          <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Tìm bài viết: CV, phỏng vấn, lương..." className="w-full bg-transparent text-[15px] text-slate-900 outline-none placeholder:text-slate-400" data-testid="input-blog-search" />
        </label>
      </Hero>
      <BlogTabs />
      <div className="mx-auto max-w-7xl px-5 py-8 sm:px-8">
        {filtered ? (
          <section>
            <h2 className="mb-4 text-lg font-bold text-[#172235]">{filtered.length} kết quả cho “{query}”</h2>
            <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">{filtered.map(p => <PostCard key={p.slug} post={p} />)}</div>
          </section>
        ) : (
          <div className="grid gap-10 lg:grid-cols-[1fr_320px]">
            <div className="space-y-9 sm:space-y-12">
              {lead && (
                <section className="grid gap-6 md:grid-cols-[1.3fr_1fr]">
                  <Link href={`/blog/${lead.slug}`} className="group">
                    <Cover post={lead} tall />
                    <p className="mt-3 text-[11px] font-bold uppercase tracking-wider text-[#bd1e46]">Nổi bật</p>
                    <h2 className="mt-1 text-xl font-extrabold leading-snug text-[#172235] group-hover:text-[#bd1e46]">{lead.title}</h2>
                    <p className="mt-2 text-sm leading-6 text-[#5b6577]">{lead.excerpt}</p>
                    <div className="mt-2"><PostMeta post={lead} /></div>
                  </Link>
                  <div className="space-y-1 divide-y divide-[#eceef2]">{others.map(p => <PostRow key={p.slug} post={p} />)}</div>
                </section>
              )}
              {BLOG_CATEGORIES.map(c => <CategorySection key={c.slug} category={c} />)}
            </div>
            <Sidebar />
          </div>
        )}
      </div>
    </PublicLayout>
  );
}

function CategorySection({ category }: { category: BlogCategory }) {
  const posts = sortedPosts().filter(p => p.category === category.slug).slice(0, 3);
  return (
    <section data-testid={`blog-section-${category.slug}`}>
      <div className="mb-4 flex items-end justify-between gap-3 border-b border-[#eceef2] pb-2">
        <div>
          <h2 className="text-lg font-extrabold text-[#172235]"><span className="mr-2 inline-block h-4 w-1 rounded" style={{ background: category.accent }} />{category.name}</h2>
          <div className="mt-1 hidden flex-wrap gap-x-3 text-xs sm:flex text-[#7a8495]">
            {category.children.map(s => <Link key={s.slug} href={`/blog/chuyen-muc/${category.slug}/${s.slug}`} className="hover:text-[#bd1e46]">{s.name}</Link>)}
          </div>
        </div>
        <Link href={`/blog/chuyen-muc/${category.slug}`} className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#bd1e46]">Xem tất cả <ArrowRight className="h-3.5 w-3.5" /></Link>
      </div>
      <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">{posts.map(p => <PostCard key={p.slug} post={p} />)}</div>
    </section>
  );
}

export function BlogCategoryPage() {
  const { category: catSlug = "", sub: subSlug } = useParams<{ category: string; sub?: string }>();
  const category = findCategory(catSlug);
  const sub = subSlug ? findSubCategory(catSlug, subSlug) : undefined;
  usePageTitle(sub?.name ?? category?.name ?? "Không tìm thấy chuyên mục");
  if (!category || (subSlug && !sub)) return <BlogNotFound what="chuyên mục" />;

  const posts = sortedPosts().filter(p => p.category === category.slug && (!sub || p.subCategory === sub.slug));
  const crumbs = [{ label: "Trang chủ", href: "/" }, { label: "Blog", href: "/blog" }, sub ? { label: category.name, href: `/blog/chuyen-muc/${category.slug}` } : { label: category.name }, ...(sub ? [{ label: sub.name }] : [])];
  return (
    <PublicLayout>
      <Hero title={sub?.name ?? category.name} description={sub?.description ?? category.description} crumbs={crumbs}>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/blog/chuyen-muc/${category.slug}`} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${!sub ? "bg-[#bd1e46] text-white" : "bg-white text-[#4a556b] ring-1 ring-[#e2e5eb]"}`}>Tất cả</Link>
          {category.children.map(s => (
            <Link key={s.slug} href={`/blog/chuyen-muc/${category.slug}/${s.slug}`} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${sub?.slug === s.slug ? "bg-[#bd1e46] text-white" : "bg-white text-[#4a556b] ring-1 ring-[#e2e5eb] hover:text-[#bd1e46]"}`}>{s.name}</Link>
          ))}
        </div>
      </Hero>
      <BlogTabs active={category.slug} />
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-8 sm:px-8 lg:grid-cols-[1fr_320px]">
        <div>
          <p className="mb-4 text-sm text-[#5b6577]">{posts.length} bài viết</p>
          {posts.length
            ? <div className="grid gap-6 sm:grid-cols-2">{posts.map(p => <PostCard key={p.slug} post={p} />)}</div>
            : <p className="rounded-lg bg-[#f7f8fa] p-6 text-sm text-[#5b6577]">Chuyên mục đang được cập nhật bài viết.</p>}
        </div>
        <Sidebar />
      </div>
    </PublicLayout>
  );
}

export function BlogPostPage() {
  const { slug = "" } = useParams<{ slug: string }>();
  const post = findPost(slug);
  usePageTitle(post?.title ?? "Không tìm thấy bài viết");
  if (!post) return <BlogNotFound what="bài viết" />;
  const category = findCategory(post.category)!;
  const sub = findSubCategory(post.category, post.subCategory)!;
  const related = sortedPosts().filter(p => p.category === post.category && p.slug !== post.slug).slice(0, 3);

  return (
    <PublicLayout>
      <PageHero
        compact
        containerClassName="mx-auto max-w-7xl px-5 sm:px-8"
        crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Blog", href: "/blog" }, { label: category.name, href: `/blog/chuyen-muc/${category.slug}` }, { label: sub.name, href: `/blog/chuyen-muc/${category.slug}/${sub.slug}` }]}
        eyebrow={category.name}
        title={post.title}
        description={<span className="text-sm"><span className="font-semibold text-white">{post.author}</span> · {formatBlogDate(post.publishedAt)} · {post.readMinutes} phút đọc</span>}
      />
      <BlogTabs active={category.slug} />
      <div className="mx-auto grid max-w-7xl gap-10 px-5 py-8 sm:px-8 lg:grid-cols-[1fr_320px]">
        <article data-testid="blog-article">
          <Cover post={post} tall />
          <p className="mt-6 border-l-4 border-[#bd1e46] pl-4 text-[15px] font-medium leading-7 text-[#29364e]">{post.excerpt}</p>
          <nav className="mt-6 rounded-xl bg-[#f7f8fa] p-4">
            <p className="text-xs font-bold uppercase tracking-wider text-[#7a8495]">Nội dung bài viết</p>
            <ol className="mt-2 list-decimal space-y-1 pl-5 text-[13px] text-[#29364e]">
              {post.sections.map((s, i) => <li key={i}><a href={`#muc-${i + 1}`} className="hover:text-[#bd1e46]">{s.heading}</a></li>)}
            </ol>
          </nav>
          {post.sections.map((s, i) => (
            <section key={i} id={`muc-${i + 1}`} className="mt-7">
              <h2 className="text-lg font-bold text-[#172235]">{i + 1}. {s.heading}</h2>
              {s.paragraphs.map((t, j) => <p key={j} className="mt-2 text-[15px] leading-7 text-[#3a465b]">{t}</p>)}
              {s.bullets && <ul className="mt-2 list-disc space-y-1.5 pl-5 text-[15px] leading-7 text-[#3a465b]">{s.bullets.map((b, j) => <li key={j}>{b}</li>)}</ul>}
            </section>
          ))}
          <div className="mt-8 flex flex-wrap items-center gap-2 border-t border-[#eceef2] pt-4">
            <Tag className="h-4 w-4 text-[#8b94a3]" />
            {post.tags.map(t => <span key={t} className="rounded-full bg-[#f5f6f8] px-2.5 py-1 text-[11px] text-[#4a556b]">{t}</span>)}
          </div>
          <div className="mt-6 flex flex-col gap-3 rounded-xl bg-[#f8f0f2] p-5 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm font-semibold text-[#29364e]">Áp dụng ngay: tìm việc làm và thực tập phù hợp trên CareerConnect.</p>
            <Link href="/viec-lam" className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#c51e4b] px-3 py-2 text-xs font-semibold text-white">Xem việc làm <ArrowRight className="h-3.5 w-3.5" /></Link>
          </div>
          {related.length > 0 && (
            <section className="mt-10">
              <h2 className="mb-4 text-lg font-extrabold text-[#172235]">Bài viết liên quan</h2>
              <div className="grid gap-5 sm:grid-cols-2 sm:gap-6 lg:grid-cols-3">{related.map(p => <PostCard key={p.slug} post={p} />)}</div>
            </section>
          )}
        </article>
        <Sidebar exclude={post.slug} />
      </div>
    </PublicLayout>
  );
}

function BlogNotFound({ what }: { what: string }) {
  return (
    <PublicLayout>
      <div className="mx-auto max-w-xl px-5 py-20 text-center">
        <h1 className="text-2xl font-extrabold text-[#172235]">Không tìm thấy {what}</h1>
        <p className="mt-2 text-sm text-[#5b6577]">Đường dẫn có thể đã thay đổi hoặc nội dung đã được gỡ.</p>
        <Link href="/blog" className="mt-5 inline-flex items-center gap-1 rounded-md bg-[#c51e4b] px-4 py-2 text-sm font-semibold text-white">Về trang Blog <ArrowRight className="h-4 w-4" /></Link>
      </div>
    </PublicLayout>
  );
}
