import { useEffect, useMemo, useState } from "react";
import { Link } from "wouter";
import {
  Archive, ArrowUpRight, Check, CirclePlus, Eye, FileText, Globe2,
  Pencil, Plus, RefreshCw, Save, Search, Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import type { WebsiteDocument, WebsitePage } from "@workspace/api-client-react";
import { useWebsiteEditor, getErrorMessage, makePage, makePageSlug } from "./website-api";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { useToast } from "@/hooks/use-toast";

type PageStatus = WebsitePage["status"] | "all";
type ScopedValue<T> = { scope: string; value: T };

const statusName: Record<WebsitePage["status"], string> = { draft: "Bản nháp", published: "Sẵn sàng xuất bản", archived: "Đã lưu trữ" };

function unlinkPageDestination(document: WebsiteDocument, page: WebsitePage): WebsiteDocument {
  const href = `/trang/${page.slug}`;
  return {
    ...document,
    menus: document.menus.map((menu) => {
      if (menu.href !== href) return menu;
      const hasChildren = document.menus.some((candidate) => candidate.parentId === menu.id);
      return { ...menu, href: null, visible: hasChildren ? menu.visible : false };
    }),
    home: document.home.ctaHref === href ? { ...document.home, ctaHref: "/viec-lam" } : document.home,
  };
}

export default function WebsitePages() {
  const editor = useWebsiteEditor();
  const { document } = editor;
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<PageStatus>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingCapture, setEditingCapture] = useState<ScopedValue<WebsitePage> | null>(null);
  const [deleteCapture, setDeleteCapture] = useState<ScopedValue<WebsitePage> | null>(null);
  const [archiveCapture, setArchiveCapture] = useState<ScopedValue<WebsitePage> | null>(null);
  const [confirmReloadScope, setConfirmReloadScope] = useState<string | null>(null);
  const [previewCapture, setPreviewCapture] = useState<ScopedValue<WebsitePage> | null>(null);
  const [feedback, setFeedback] = useState("");
  // Dialog payloads may contain private CMS content. Gate synchronously by the current
  // principal/authorization mode, then clear the retained objects after the gate changes.
  const editing = editingCapture?.scope === editor.scopeKey ? editingCapture.value : null;
  const confirmDelete = deleteCapture?.scope === editor.scopeKey ? deleteCapture.value : null;
  const confirmArchive = archiveCapture?.scope === editor.scopeKey ? archiveCapture.value : null;
  const previewPage = previewCapture?.scope === editor.scopeKey ? previewCapture.value : null;
  const confirmReload = confirmReloadScope === editor.scopeKey;
  const page = document?.pages.find((entry) => entry.id === selectedId) ?? null;
  const publishedDoc = editor.publicQuery.data?.document;
  const currentPublishedPage = page && page.status === "published"
    ? publishedDoc?.pages.find((entry) => entry.id === page.id && entry.slug === page.slug && entry.status === "published")
    : null;
  const filteredPages = useMemo(() => (document?.pages ?? []).filter((entry) =>
    (filter === "all" || entry.status === filter) &&
    `${entry.title} ${entry.slug} ${entry.summary}`.toLocaleLowerCase().includes(search.toLocaleLowerCase()),
  ), [document, filter, search]);

  useEffect(() => {
    setEditingCapture(null);
    setDeleteCapture(null);
    setArchiveCapture(null);
    setPreviewCapture(null);
    setSelectedId(null);
    setConfirmReloadScope(null);
  }, [editor.scopeKey]);
  const setEditing = (value: WebsitePage | null) => setEditingCapture(value ? { scope: editor.scopeKey, value } : null);
  const setConfirmDelete = (value: WebsitePage | null) => setDeleteCapture(value ? { scope: editor.scopeKey, value } : null);
  const setPreviewPage = (value: WebsitePage | null) => setPreviewCapture(value ? { scope: editor.scopeKey, value } : null);
  const setConfirmReload = (open: boolean) => setConfirmReloadScope(open ? editor.scopeKey : null);

  const openEditor = (target: WebsitePage) => {
    setSelectedId(target.id);
    setEditing(structuredClone(target));
  };
  const cancelEditing = () => {
    if (editing && !document?.pages.some((entry) => entry.id === editing.id)) setSelectedId(null);
    setEditing(null);
  };
  const updateEditing = (patch: Partial<WebsitePage>) => setEditingCapture((current) =>
    current?.scope === editor.scopeKey ? { ...current, value: { ...current.value, ...patch } } : current,
  );
  const updatePage = (id: string, patch: Partial<WebsitePage>) => editor.setDoc((current) => ({
    ...current,
    pages: current.pages.map((entry) => entry.id === id ? { ...entry, ...patch } : entry),
  }));
  const archivePage = (id: string) => editor.setDoc((current) => {
    const target = current.pages.find((entry) => entry.id === id);
    if (!target) return current;
    const next = { ...current, pages: current.pages.map((entry) => entry.id === id ? { ...entry, status: "archived" as const } : entry) };
    return unlinkPageDestination(next, target);
  });
  const save = async () => {
    setFeedback("");
    const ok = await editor.commit();
    if (ok) {
      setFeedback("Bản nháp website đã được lưu trên máy chủ.");
      toast({ title: "Đã lưu bản nháp", description: "Nội dung chưa được xuất bản công khai." });
    } else toast({ title: "Không thể lưu bản nháp", description: getErrorMessage(editor.getCommitError() ?? editor.saveError), variant: "destructive" });
  };
  const publish = async () => {
    setFeedback("");
    const ok = await editor.commit(true);
    if (ok) {
      setFeedback("Phiên bản hiện tại đã được xuất bản.");
      toast({ title: "Xuất bản thành công", description: "Phiên bản công khai đã được cập nhật." });
    } else toast({ title: "Xuất bản thất bại", description: getErrorMessage(editor.getCommitError() ?? editor.publishError ?? editor.saveError), variant: "destructive" });
  };
  const commitEditing = () => {
    if (!editing || !document) return;
    const slug = makePageSlug(editing.slug);
    if (!editing.title.trim() || !slug) {
      toast({ title: "Thông tin chưa hợp lệ", description: "Tiêu đề và slug không được để trống.", variant: "destructive" });
      return;
    }
    const duplicate = document.pages.some((entry) => entry.id !== editing.id && entry.slug === slug);
    if (duplicate) {
      toast({ title: "Slug đã được sử dụng", description: "Mỗi trang cần một đường dẫn riêng biệt.", variant: "destructive" });
      return;
    }
    editor.setDoc((current) => {
      const original = current.pages.find((entry) => entry.id === editing.id);
      let next: WebsiteDocument = original
        ? { ...current, pages: current.pages.map((entry) => entry.id === editing.id ? { ...editing, slug } : entry) }
        : { ...current, pages: [...current.pages, { ...editing, slug }] };
      if (original && original.slug !== slug && editing.status !== "archived") {
        const oldHref = `/trang/${original.slug}`;
        const newHref = `/trang/${slug}`;
        next = {
          ...next,
          menus: next.menus.map((menu) => menu.href === oldHref ? { ...menu, href: newHref } : menu),
          home: next.home.ctaHref === oldHref ? { ...next.home, ctaHref: newHref } : next.home,
        };
      }
      if (editing.status === "archived") next = unlinkPageDestination(next, original ?? { ...editing, slug });
      return next;
    });
    setEditing(null);
  };
  const createPage = () => {
    if ((document?.pages.length ?? 0) >= 200) return;
    const existing = new Set((document?.pages ?? []).map((entry) => entry.slug));
    let number = (document?.pages.length ?? 0) + 1;
    while (existing.has(makePageSlug(`Trang mới ${number}`))) number += 1;
    const fresh = makePage(`Trang mới ${number}`);
    openEditor(fresh);
  };
  const confirmRemove = () => {
    if (!confirmDelete) return;
    editor.setDoc((current) => {
      const unlinked = unlinkPageDestination(current, confirmDelete);
      return { ...unlinked, pages: unlinked.pages.filter((entry) => entry.id !== confirmDelete.id) };
    });
    if (selectedId === confirmDelete.id) setSelectedId(null);
    setConfirmDelete(null);
  };

  const main = !document && editor.publicQuery.isLoading && editor.adminQuery.isLoading
    ? <div className="mx-auto max-w-[1180px] space-y-3 px-5 py-8"><div className="h-12 animate-pulse rounded-xl bg-[#e9edf2]" /><div className="h-72 animate-pulse rounded-xl bg-[#e9edf2]" /></div>
    : !document
      ? <div className="mx-auto max-w-2xl px-5 py-20 text-center"><FileText className="mx-auto mb-3 h-9 w-9 text-[#9aa7b6]" /><h2 className="font-bold text-[#263750]">Không thể tải trang nội dung</h2><p className="mt-1 text-sm text-[#718095]">Hãy thử tải lại dữ liệu công khai hoặc xác thực quyền quản trị.</p><Button variant="outline" className="mt-4 gap-2" onClick={() => { void editor.adminQuery.refetch(); void editor.publicQuery.refetch(); }}><RefreshCw className="h-4 w-4" /> Thử lại</Button></div>
      : (
      <div className="mx-auto max-w-[1180px] space-y-5 px-4 pb-10 pt-5 md:px-7">
        <header className="flex flex-col gap-4 border-b border-[#dfe5ed] pb-5 lg:flex-row lg:items-end lg:justify-between">
          <div><Link href="/super-admin/content-settings" className="mb-2 inline-flex items-center gap-1 text-xs font-semibold text-[#365ba0] hover:underline">Cài đặt website <ArrowUpRight className="h-3.5 w-3.5" /></Link>
            <h1 className="text-2xl font-bold tracking-tight text-[#14243d] md:text-[28px]">Trang nội dung</h1>
            <p className="mt-1 text-sm text-[#69788d]">Biên tập trang riêng, liên kết vào điều hướng và xuất bản cùng phiên bản website.</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`mr-1 flex items-center gap-2 text-xs font-medium ${editor.dirty ? "text-[#a05a21]" : "text-[#577267]"}`}><span className={`h-2 w-2 rounded-full ${editor.dirty ? "bg-[#dc8b3f]" : "bg-[#5b9a7a]"}`} />{editor.dirty ? "Thay đổi chưa lưu" : "Đã đồng bộ"}{editor.adminQuery.data && ` · rev ${editor.adminQuery.data.revision}`}</span>
            <Button variant="outline" size="sm" data-testid="button-reload-pages" onClick={() => editor.dirty ? setConfirmReload(true) : editor.replaceFromServer()} className="gap-2"><RefreshCw className="h-4 w-4" /> Tải lại</Button>
            <Button size="sm" data-testid="button-save-pages" onClick={save} disabled={!editor.canManage || !editor.dirty || editor.isBusy || editor.stale} className="gap-2 bg-[#14243d] hover:bg-[#243a59]"><Save className="h-4 w-4" /> Lưu nháp</Button>
            <Button size="sm" data-testid="button-publish-pages" onClick={publish} disabled={!editor.canManage || editor.isBusy || editor.stale || (!editor.dirty && editor.adminQuery.data?.publishedRevision === editor.adminQuery.data?.revision)} className="gap-2 bg-[#2f5fb8] hover:bg-[#27509b]"><Globe2 className="h-4 w-4" /> Xuất bản</Button>
          </div>
        </header>
        {!editor.canManage && <div className="flex flex-col gap-2 rounded-xl border border-[#ead5b8] bg-[#fff8ed] px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between" data-testid="status-pages-access"><div><p className="font-semibold text-[#745126]">Chế độ xem trước — chưa được lưu</p><p className="mt-0.5 text-[#846f53]">Bản nháp riêng tư không được hiển thị. Chỉnh sửa tại đây chỉ là thử nghiệm cục bộ cho phiên này.</p></div><Link href="/sign-in" className="font-semibold text-[#9b3b36] underline underline-offset-4" data-testid="link-pages-signin">Đăng nhập Super Admin</Link></div>}
        {editor.adminQuery.isError && <p className="rounded-lg border border-[#efd5d2] bg-[#f3f7ff] p-3 text-sm text-[#8b3d39]" data-testid="status-pages-admin-error">{getErrorMessage(editor.adminQuery.error)} Hiển thị phiên bản công khai nếu có.</p>}
        {editor.stale && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#efd5d2] bg-[#f3f7ff] p-3 text-sm text-[#8b3d39]" data-testid="status-pages-stale"><span>Bản nháp đã thay đổi trên máy chủ. Nội dung của bạn được giữ nguyên; tải phiên bản mới trước khi lưu để tránh ghi đè.</span><Button size="sm" variant="outline" onClick={() => setConfirmReload(true)}>Tải bản mới và bỏ chỉnh sửa</Button></div>}
        {(editor.saveError || editor.publishError) && <p className="rounded-lg border border-[#efd5d2] bg-[#f3f7ff] p-3 text-sm text-[#8b3d39]" data-testid="status-pages-save-error">{getErrorMessage(editor.saveError ?? editor.publishError)}</p>}
        {feedback && <p className="rounded-lg border border-[#cfe5d9] bg-[#f1faf5] px-3 py-2 text-sm font-medium text-[#28664c]" role="status">{feedback}</p>}
        <div className="grid gap-5 xl:grid-cols-[minmax(360px,.9fr)_minmax(0,1.1fr)]">
          <section className="overflow-hidden rounded-xl border border-[#dfe5ed] bg-white">
            <div className="space-y-3 border-b border-[#e7ebf0] p-4">
              <div className="flex items-start justify-between gap-3"><div><h2 className="font-bold text-[#1c2e48]">Thư viện trang</h2><p className="mt-0.5 text-xs text-[#778497]">{document.pages.length}/200 trang trong bản nháp chung</p></div><Button size="sm" data-testid="button-create-page" disabled={document.pages.length >= 200} onClick={createPage} className="shrink-0 gap-1.5 bg-[#14243d] hover:bg-[#243a59]"><Plus className="h-4 w-4" /> Tạo trang</Button></div>
              <div className="relative"><Search className="absolute left-3 top-2.5 h-4 w-4 text-[#98a4b1]" /><Input data-testid="input-search-pages" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm theo tên hoặc slug" className="pl-9" /></div>
              <div className="flex flex-wrap gap-1.5">{(["all", "draft", "published", "archived"] as const).map((status) => <button key={status} onClick={() => setFilter(status)} data-testid={`filter-page-${status}`} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${filter === status ? "bg-[#172944] text-white" : "bg-[#f0f3f6] text-[#69788d] hover:bg-[#e7ebf0]"}`}>{status === "all" ? `Tất cả (${document.pages.length})` : `${statusName[status]} (${document.pages.filter((entry) => entry.status === status).length})`}</button>)}</div>
            </div>
            <div className="max-h-[620px] divide-y divide-[#edf0f4] overflow-y-auto">
              {filteredPages.length === 0 ? <div className="px-6 py-12 text-center"><FileText className="mx-auto mb-3 h-8 w-8 text-[#aab4c0]" /><p className="font-semibold text-[#33445b]">{document.pages.length ? "Không tìm thấy trang" : "Chưa có trang nội dung"}</p><p className="mt-1 text-sm text-[#8490a0]">Tạo trang đầu tiên để thêm thông tin riêng cho website.</p></div> : filteredPages.map((entry) => {
                const isPublishedLive = publishedDoc?.pages.some((item) => item.id === entry.id && item.slug === entry.slug && item.status === "published");
                return <button key={entry.id} data-testid={`card-page-${entry.id}`} onClick={() => setSelectedId(entry.id)} className={`block w-full px-4 py-4 text-left transition-colors hover:bg-[#fafbfc] ${entry.id === selectedId ? "bg-[#f6f8fb] shadow-[inset_3px_0_0_#2f5fb8]" : ""}`}>
                  <div className="flex items-start justify-between gap-3"><div className="min-w-0"><p className="truncate font-semibold text-[#293b53]">{entry.title || "Chưa đặt tiêu đề"}</p><p className="mt-1 truncate font-mono text-[11px] text-[#8995a4]">/trang/{entry.slug || "slug"}</p></div><span className={`shrink-0 rounded-full px-2 py-1 text-[10px] font-bold ${entry.status === "published" && isPublishedLive ? "bg-[#eaf5ef] text-[#39775b]" : entry.status === "published" ? "bg-[#fbf1df] text-[#9a6c38]" : entry.status === "archived" ? "bg-[#eff1f3] text-[#788494]" : "bg-[#edf1f6] text-[#5b6d83]"}`}>{entry.status === "published" && !isPublishedLive ? "Chờ xuất bản" : statusName[entry.status]}</span></div>
                  {entry.summary && <p className="mt-2 line-clamp-2 text-xs leading-5 text-[#7a8797]">{entry.summary}</p>}
                </button>;
              })}
            </div>
          </section>

          <section className="min-h-[440px] rounded-xl border border-[#dfe5ed] bg-white">
            {page ? <>
              <div className="flex flex-col gap-3 border-b border-[#e7ebf0] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0"><p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#2f5fb8]">Chi tiết trang</p><h2 className="mt-1 truncate font-bold text-[#1c2e48]">{page.title || "Chưa đặt tiêu đề"}</h2></div>
                <div className="flex flex-wrap gap-1.5">
                  <Button variant="outline" size="sm" data-testid={`button-preview-page-${page.id}`} onClick={() => setPreviewPage(page)} className="gap-1.5"><Eye className="h-4 w-4" /> Xem thử</Button>
                  <Button variant="outline" size="sm" data-testid={`button-edit-page-${page.id}`} onClick={() => openEditor(page)} className="gap-1.5"><Pencil className="h-4 w-4" /> Sửa</Button>
                  {page.status !== "archived" && <Button variant="outline" size="sm" data-testid={`button-archive-page-${page.id}`} onClick={() => setArchiveCapture({ scope: editor.scopeKey, value: page })} className="gap-1.5 text-[#68778a]"><Archive className="h-4 w-4" /> Lưu trữ</Button>}
                  <Button variant="outline" size="sm" data-testid={`button-delete-page-${page.id}`} onClick={() => setConfirmDelete(page)} className="gap-1.5 text-[#4667a5]"><Trash2 className="h-4 w-4" /> Xoá</Button>
                </div>
              </div>
              <div className="space-y-5 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg bg-[#f5f7f9] px-3.5 py-3">
                  <div><p className="font-mono text-sm text-[#354962]">/trang/{page.slug}</p><p className="mt-1 text-xs text-[#7c8999]">{page.status === "published" ? currentPublishedPage ? "Đường dẫn này đang có trên phiên bản công khai." : "Đường dẫn chỉ khả dụng sau khi xuất bản bản nháp." : "Trang chưa xuất hiện trên website công khai."}</p></div>
                  {currentPublishedPage ? <a href={`/trang/${currentPublishedPage.slug}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#39775b]" data-testid={`link-live-page-${page.id}`}>Mở trang công khai <ArrowUpRight className="h-3.5 w-3.5" /></a> : <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#8995a4]"><Globe2 className="h-3.5 w-3.5" /> Chưa công khai</span>}
                </div>
                <div><p className="text-xs font-bold uppercase tracking-wide text-[#8390a0]">Tóm tắt</p><p className="mt-1.5 text-sm leading-6 text-[#43546a]">{page.summary || "Chưa có phần tóm tắt."}</p></div>
                <div><div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wide text-[#8390a0]">Nội dung</p><span className="text-[11px] text-[#94a0ae]">{page.body.length.toLocaleString()} ký tự · văn bản thuần</span></div><div className="mt-2 max-h-[320px] overflow-y-auto whitespace-pre-wrap rounded-lg border border-[#e6ebf0] bg-[#fbfcfd] p-4 text-sm leading-7 text-[#43546a]">{page.body || <span className="text-[#9ba6b2]">Chưa có nội dung.</span>}</div></div>
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#edf0f4] pt-4">
                  <div className="text-xs text-[#8490a0]">Trạng thái bản nháp: <strong className="text-[#4b5d74]">{statusName[page.status]}</strong></div>
                  {page.status === "draft" && <Button size="sm" data-testid={`button-mark-published-${page.id}`} onClick={() => updatePage(page.id, { status: "published" })} className="gap-2 bg-[#2f5fb8] hover:bg-[#27509b]"><Check className="h-4 w-4" /> Đưa vào lần xuất bản kế tiếp</Button>}
                  {page.status === "archived" && <Button size="sm" variant="outline" data-testid={`button-restore-page-${page.id}`} onClick={() => updatePage(page.id, { status: "draft" })}>Khôi phục bản nháp</Button>}
                </div>
                <Link href="/super-admin/content-settings" className="inline-flex items-center gap-1 text-xs font-semibold text-[#335ca7] hover:underline" data-testid={`link-page-menu-settings-${page.id}`}>Liên kết trang này vào menu trong Cài đặt website <ArrowUpRight className="h-3.5 w-3.5" /></Link>
              </div>
            </> : <div className="flex min-h-[440px] flex-col items-center justify-center px-6 text-center"><div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#eef2f6] text-[#65778e]"><FileText className="h-5 w-5" /></div><h2 className="mt-4 font-bold text-[#293b53]">Chọn một trang để biên tập</h2><p className="mt-1 max-w-sm text-sm leading-6 text-[#8490a0]">Tạo mới hoặc chọn trang trong danh sách để xem nội dung, trạng thái xuất bản và đường dẫn thực tế.</p><Button variant="outline" onClick={createPage} disabled={document.pages.length >= 200} className="mt-4 gap-2"><CirclePlus className="h-4 w-4" /> Tạo trang đầu tiên</Button></div>}
          </section>
        </div>
        <div className="rounded-lg border border-[#e5e9ee] bg-[#f7f9fb] px-4 py-3 text-xs leading-5 text-[#718095]">Trang được lưu trong cùng bản nháp website. Thay đổi trạng thái sang “Đã xuất bản” chỉ có hiệu lực với khách truy cập sau khi bấm <strong>Xuất bản</strong>. Lưu trữ hoặc xoá trang sẽ gỡ liên kết khỏi CTA/menu; menu lá được ẩn, còn nhóm có mục con được giữ lại. Bản xem thử hiển thị văn bản thuần, không thực thi HTML hoặc script.</div>
      </div>
      );

  return <SuperAdminLayout>
    {main}
    <Dialog open={Boolean(editing)} onOpenChange={(open) => !open && cancelEditing()}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-[720px]">
        <DialogHeader><DialogTitle>{editing && document?.pages.some((entry) => entry.id === editing.id) ? "Chỉnh sửa trang" : "Tạo trang nội dung"}</DialogTitle><DialogDescription>Nội dung văn bản thuần. Thay đổi được áp dụng vào bản nháp khi chọn “Lưu thay đổi” bên dưới.</DialogDescription></DialogHeader>
        {editing && <div className="space-y-4 py-1">
          <label className="block space-y-1.5"><span className="text-sm font-semibold text-[#25334a]">Tiêu đề</span><Input data-testid="input-page-title" maxLength={160} value={editing.title} onChange={(e) => {
            const title = e.target.value;
            updateEditing({ title, ...(editing.slug === makePageSlug(editing.title) ? { slug: makePageSlug(title) } : {}) });
          }} /></label>
          <label className="block space-y-1.5"><span className="text-sm font-semibold text-[#25334a]">Slug URL</span><div className="flex items-center rounded-md border border-input"><span className="shrink-0 pl-3 font-mono text-xs text-[#8995a4]">/trang/</span><input data-testid="input-page-slug" value={editing.slug} onChange={(e) => updateEditing({ slug: makePageSlug(e.target.value) })} className="h-10 min-w-0 flex-1 bg-transparent px-2 font-mono text-sm outline-none" /></div><span className="block text-xs text-[#718095]">Chỉ chữ thường, số và dấu gạch ngang. URL công khai chỉ mở khi trang đã được xuất bản.</span></label>
          <label className="block space-y-1.5"><span className="text-sm font-semibold text-[#25334a]">Tóm tắt</span><textarea data-testid="input-page-summary" maxLength={500} rows={3} value={editing.summary} onChange={(e) => updateEditing({ summary: e.target.value })} className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring" /><span className="text-xs text-[#8995a4]">{editing.summary.length}/500</span></label>
          <label className="block space-y-1.5"><span className="text-sm font-semibold text-[#25334a]">Nội dung trang</span><textarea data-testid="input-page-body" maxLength={100000} rows={12} value={editing.body} onChange={(e) => updateEditing({ body: e.target.value })} placeholder="Nhập nội dung văn bản thuần…" className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring" /><span className="text-xs text-[#8995a4]">{editing.body.length.toLocaleString()}/100,000 ký tự · HTML và script sẽ hiển thị dưới dạng văn bản.</span></label>
          <label className="block space-y-1.5"><span className="text-sm font-semibold text-[#25334a]">Trạng thái</span><select data-testid="select-page-status" value={editing.status} onChange={(e) => updateEditing({ status: e.target.value as WebsitePage["status"] })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="draft">Bản nháp</option><option value="published">Đưa vào lần xuất bản kế tiếp</option><option value="archived">Lưu trữ</option></select><span className="block text-xs text-[#718095]">Cần xuất bản toàn bộ website để thay đổi trạng thái có hiệu lực công khai.</span></label>
        </div>}
        <DialogFooter><Button variant="outline" onClick={cancelEditing}>Huỷ</Button><Button data-testid="button-save-page-edit" onClick={commitEditing} className="bg-[#14243d] hover:bg-[#243a59]"><Check className="mr-2 h-4 w-4" /> Lưu thay đổi</Button></DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={Boolean(confirmDelete)} onOpenChange={(open) => !open && setConfirmDelete(null)}>
      <DialogContent className="sm:max-w-[440px]"><DialogHeader><DialogTitle>Xoá trang nội dung?</DialogTitle><DialogDescription>“{confirmDelete?.title}” sẽ bị xoá khỏi bản nháp. Liên kết tới trang sẽ bị gỡ, menu lá được ẩn và nhóm có mục con sẽ được giữ lại. Phiên bản công khai hiện tại giữ nguyên cho đến khi bạn xuất bản.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setConfirmDelete(null)}>Huỷ</Button><Button data-testid="button-confirm-delete-page" variant="destructive" onClick={confirmRemove}><Trash2 className="mr-2 h-4 w-4" /> Xoá trang</Button></DialogFooter></DialogContent>
    </Dialog>
    <Dialog open={Boolean(confirmArchive)} onOpenChange={(open) => !open && setArchiveCapture(null)}>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader><DialogTitle>Lưu trữ trang nội dung?</DialogTitle><DialogDescription>“{confirmArchive?.title}” sẽ được lưu trữ trong bản nháp. Liên kết tới trang sẽ bị gỡ, menu lá được ẩn và nhóm có mục con được giữ lại. Website công khai chỉ thay đổi khi bạn xuất bản.</DialogDescription></DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setArchiveCapture(null)}>Huỷ</Button>
          <Button data-testid="button-confirm-archive-page" onClick={() => { if (confirmArchive) archivePage(confirmArchive.id); setArchiveCapture(null); }}><Archive className="mr-2 h-4 w-4" /> Lưu trữ trang</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    <Dialog open={confirmReload} onOpenChange={setConfirmReload}>
      <DialogContent className="sm:max-w-[420px]"><DialogHeader><DialogTitle>Tải bản website mới?</DialogTitle><DialogDescription>Các chỉnh sửa chưa lưu trên trang này sẽ bị bỏ. Huỷ thao tác để tiếp tục làm việc trên nội dung hiện tại.</DialogDescription></DialogHeader><DialogFooter><Button variant="outline" onClick={() => setConfirmReload(false)}>Giữ chỉnh sửa</Button><Button data-testid="button-confirm-reload-pages" onClick={() => { editor.replaceFromServer(); setConfirmReload(false); }}>Tải phiên bản mới</Button></DialogFooter></DialogContent>
    </Dialog>
    <Dialog open={Boolean(previewPage)} onOpenChange={(open) => !open && setPreviewPage(null)}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[760px]">
        <DialogHeader><DialogTitle>{previewPage?.title || "Xem thử trang"}</DialogTitle><DialogDescription>Bản xem thử cục bộ của nội dung đang sửa. Chưa phải trang công khai.</DialogDescription></DialogHeader>
        {previewPage && <article className="py-2"><p className="mb-5 font-mono text-xs text-[#8190a2]">/trang/{previewPage.slug}</p>{previewPage.summary && <p className="mb-6 border-l-2 border-[#2f5fb8] pl-4 text-base leading-7 text-[#52647a]">{previewPage.summary}</p>}<div className="whitespace-pre-wrap break-words text-sm leading-7 text-[#394b62]">{previewPage.body || "Chưa có nội dung."}</div></article>}
        <DialogFooter><Button onClick={() => setPreviewPage(null)}>Đóng bản xem thử</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  </SuperAdminLayout>;
}