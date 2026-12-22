import { Link } from "wouter";
import PublicLayout from "@/components/layout/PublicLayout";
import { useWebsite } from "@/hooks/use-website";

export default function WebsitePage({ slug }: { slug: string }) {
  const website = useWebsite();
  const page = website.data?.document.pages.find(page => page.slug === slug && page.status === "published");
  return <PublicLayout>
    {website.isLoading ? <p role="status" className="p-12 text-center">Đang tải nội dung…</p>
      : website.isError ? <div role="alert" className="mx-auto max-w-3xl p-12"><h1 className="text-xl font-bold">Chưa tải được nội dung</h1><button type="button" onClick={() => website.refetch()} className="mt-4 text-rose-700 underline">Thử lại</button></div>
      : page ? <article className="mx-auto max-w-4xl px-5 py-12 sm:px-8" data-testid="website-published-page">
        <Link href="/" className="text-sm text-brand-700">Trang chủ</Link>
        <h1 className="mt-5 font-display text-3xl font-bold text-slate-900 sm:text-4xl">{page.title}</h1>
        {page.summary && <p className="mt-4 whitespace-pre-line text-lg leading-8 text-slate-500">{page.summary}</p>}
        <div className="mt-8 whitespace-pre-wrap break-words text-base leading-8 text-slate-700" data-testid="website-page-body">{page.body}</div>
      </article>
      : <section className="mx-auto max-w-3xl px-5 py-20 text-center"><h1 className="text-2xl font-bold">Trang chưa được xuất bản hoặc không tồn tại</h1><Link href="/" className="mt-5 inline-block text-brand-700 underline">Trở về trang chủ</Link></section>}
  </PublicLayout>;
}