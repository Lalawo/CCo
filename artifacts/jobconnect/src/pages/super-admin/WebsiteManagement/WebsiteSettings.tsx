import { useEffect, useMemo, useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import {
  AlertTriangle, ArrowDown, ArrowUp, Check, ChevronRight, ExternalLink, FileText,
  Globe2, LayoutGrid, LoaderCircle, Menu as MenuIcon, Plus, Quote, RefreshCw, Save,
  Trash2, WandSparkles,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { clearSiteFeaturePreview, hasSiteFeaturePreview, setSiteFeaturePreview, useSiteFeatures, type SiteFeatures } from "@/hooks/use-site-features";
import { PUBLIC_MENU_GROUPS, type PublicMenuItem } from "@/lib/public-navigation";
import type { WebsiteMenu, WebsiteMenuFeature, WebsiteTestimonial } from "@workspace/api-client-react";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { useWebsiteEditor, getErrorMessage, type EditorTab } from "./website-api";
import { applyTestimonialEdit, canApproveTestimonial } from "./testimonial-utils";
import { HeroImagesEditor, heroImagesInvalid } from "./HeroImagesEditor";

const tabs: { id: EditorTab; label: string; icon: typeof MenuIcon }[] = [
  { id: "menus", label: "Điều hướng", icon: MenuIcon },
  { id: "home", label: "Trang chủ", icon: LayoutGrid },
  { id: "testimonials", label: "Lời chứng thực", icon: Quote },
  { id: "footer", label: "Chân trang", icon: FileText },
  { id: "modules", label: "Module", icon: Globe2 },
];

const destinations: [string, string][] = (() => {
  const routes: [string, string][] = [];
  const visit = (item: PublicMenuItem) => {
    if (item.href) routes.push([item.label, item.href]);
    item.children?.forEach(visit);
  };
  PUBLIC_MENU_GROUPS.forEach((group) => group.items.forEach(visit));
  [["Trang chủ", "/"], ["Tuyển sinh", "/tuyen-sinh"], ["Đăng nhập", "/login"], ["Đăng ký", "/register"]].forEach((route) => {
    if (!routes.some(([, href]) => href === route[1])) routes.push(route as [string, string]);
  });
  return routes.filter((route, index) => routes.findIndex((item) => item[1] === route[1]) === index);
})();
const featureOptions: { value: WebsiteMenuFeature; label: string }[] = [
  { value: null, label: "Không gắn module" },
  { value: "companyTourVisible", label: "Company Tour" },
  { value: "careerFairVisible", label: "Career Fair" },
  { value: "developmentVisible", label: "Phát triển" },
];
const idForMenu = () => typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `menu-${Date.now()}`;
const testimonialStatusName: Record<WebsiteTestimonial["status"], string> = {
  draft: "Bản nháp",
  approved: "Đã duyệt",
  hidden: "Đã ẩn",
};

function findDepth(menus: WebsiteMenu[], id: string | null): number {
  if (!id) return 0;
  const item = menus.find((menu) => menu.id === id);
  return item ? 1 + findDepth(menus, item.parentId) : 0;
}

function menuDescendants(menus: WebsiteMenu[], id: string): Set<string> {
  const result = new Set([id]);
  let changed = true;
  while (changed) {
    changed = false;
    menus.forEach((item) => {
      if (item.parentId && result.has(item.parentId) && !result.has(item.id)) {
        result.add(item.id);
        changed = true;
      }
    });
  }
  return result;
}

function reorderSibling(menus: WebsiteMenu[], id: string, direction: -1 | 1) {
  const siblings = menus.filter((item) => item.parentId === menus.find((entry) => entry.id === id)?.parentId);
  const current = siblings.findIndex((item) => item.id === id);
  const next = current + direction;
  if (current < 0 || next < 0 || next >= siblings.length) return menus;
  const reordered = [...siblings];
  [reordered[current], reordered[next]] = [reordered[next], reordered[current]];
  const ids = reordered.map((item) => item.id);
  let cursor = 0;
  return menus.map((item) => item.parentId === reordered[0]?.parentId ? reordered[cursor++] : item);
}

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return <label className="block space-y-1.5"><span className="text-sm font-semibold text-[#25334a]">{label}</span>{children}{hint && <span className="block text-xs leading-5 text-[#718096]">{hint}</span>}</label>;
}

export default function WebsiteSettings() {
  const [activeTab, setActiveTab] = useState<EditorTab>("menus");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmReload, setConfirmReload] = useState(false);
  const [menuEditorId, setMenuEditorId] = useState<string | null>(null);
  const [testimonialEditCapture, setTestimonialEditCapture] = useState<{ scope: string; value: WebsiteTestimonial } | null>(null);
  const [successMessage, setSuccessMessage] = useState("");
  const [previewOverridesActive, setPreviewOverridesActive] = useState(hasSiteFeaturePreview);
  const { toast } = useToast();
  const editor = useWebsiteEditor();
  const { document } = editor;
  const testimonialEditor = testimonialEditCapture?.scope === editor.scopeKey ? testimonialEditCapture.value : null;
  const queryClient = useQueryClient();
  const { data: features, isLoading: featuresLoading, isError: featuresError, refetch: refetchFeatures } = useSiteFeatures();
  useEffect(() => {
    if (editor.canManage && clearSiteFeaturePreview()) {
      setPreviewOverridesActive(false);
      void queryClient.invalidateQueries({ queryKey: ["site-features"] });
    }
  }, [editor.canManage, queryClient]);

  const toggleFeature = (change: { endpoint: string; enabled: boolean; label: string; key: keyof SiteFeatures }) => {
    if (editor.canManage) {
      const { key: _key, ...mutation } = change;
      featureMutation.mutate(mutation);
      return;
    }
    setSiteFeaturePreview(change.key, change.enabled);
    setPreviewOverridesActive(true);
    queryClient.setQueryData<SiteFeatures>(["site-features"], (current) =>
      current ? { ...current, [change.key]: change.enabled } : current,
    );
    toast({
      title: `Đã ${change.enabled ? "bật" : "tắt"} bản xem trước: ${change.label}`,
      description: "Thay đổi chỉ áp dụng trong phiên trình duyệt này, chưa lưu vào website.",
    });
  };

  const featureMutation = useMutation({
    mutationFn: async ({ endpoint, enabled, label }: { endpoint: string; enabled: boolean; label: string }) => {
      const response = await fetch(`/api/admin/site-features/${endpoint}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      });
      if (!response.ok) throw new Error(`Không thể cập nhật ${label} (${response.status})`);
      return response.json() as Promise<Partial<SiteFeatures>>;
    },
    onSuccess: (data, variables) => {
      queryClient.setQueryData(["site-features"], (current: SiteFeatures | undefined) => ({ ...current, ...data }));
      toast({ title: `${variables.label}: đã cập nhật`, description: "Trạng thái module đã được đồng bộ với website và các portal." });
    },
    onError: (error: Error) => toast({ title: "Cập nhật thất bại", description: error.message, variant: "destructive" }),
  });
  const editableMenu = document?.menus.find((menu) => menu.id === menuEditorId);
  const deleteTargets = confirmDeleteId && document ? menuDescendants(document.menus, confirmDeleteId) : new Set<string>();
  const dirtyLabel = editor.dirty ? "Thay đổi chưa lưu" : "Đã đồng bộ";
  const validInternalLinks = document ? new Set([...destinations.map(([, href]) => href), ...document.pages.filter((page) => page.status !== "archived").map((page) => `/trang/${page.slug}`)]) : new Set<string>();
  const unsafeDestination = document && [...document.menus.map((menu) => menu.href), document.home.ctaHref]
    .some((href) => href !== null && href !== undefined && !/^https:\/\/[^/]+/i.test(href) && !validInternalLinks.has(href));
  const invalidHomeSearchSuggestions = Boolean(document?.home.searchSuggestions.some((term) => !term.trim()));
  const invalidHeroImages = heroImagesInvalid(document?.home.heroImages);

  const updateMenu = (id: string, patch: Partial<WebsiteMenu>) =>
    editor.setDoc((current) => ({ ...current, menus: current.menus.map((menu) => menu.id === id ? { ...menu, ...patch } : menu) }));
  const updateHomeSearchSuggestion = (index: number, term: string) =>
    editor.setDoc((current) => ({
      ...current,
      home: {
        ...current.home,
        searchSuggestions: current.home.searchSuggestions.map((item, itemIndex) => itemIndex === index ? term : item),
      },
    }));
  const removeHomeSearchSuggestion = (index: number) =>
    editor.setDoc((current) => ({
      ...current,
      home: { ...current.home, searchSuggestions: current.home.searchSuggestions.filter((_, itemIndex) => itemIndex !== index) },
    }));
  const addHomeSearchSuggestion = () => editor.setDoc((current) => {
    if (current.home.searchSuggestions.length >= 5) return current;
    return { ...current, home: { ...current.home, searchSuggestions: [...current.home.searchSuggestions, ""] } };
  });
  const testimonials = document?.testimonials ?? [];
  const openTestimonialEditor = (value: WebsiteTestimonial) =>
    setTestimonialEditCapture({ scope: editor.scopeKey, value: structuredClone(value) });
  const updateTestimonialEditor = (patch: Partial<WebsiteTestimonial>) =>
    setTestimonialEditCapture((current) => current?.scope === editor.scopeKey
      ? { ...current, value: applyTestimonialEdit(current.value, patch) }
      : current);
  const addTestimonial = () => {
    if (testimonials.length >= 50) return;
    openTestimonialEditor({
      id: idForMenu(), quote: "", name: "", role: "", source: "",
      consentConfirmed: false, status: "draft",
    });
  };
  const updateTestimonialStatus = (testimonial: WebsiteTestimonial, status: WebsiteTestimonial["status"]) => {
    if (status === "approved" && !canApproveTestimonial(testimonial)) {
      toast({
        title: "Chưa thể duyệt lời chứng thực",
        description: "Cần có nội dung, tên hiển thị, nguồn xác minh và xác nhận đồng ý.",
        variant: "destructive",
      });
      return;
    }
    editor.setDoc((current) => ({
      ...current,
      testimonials: current.testimonials.map((item) => item.id === testimonial.id ? { ...item, status } : item),
    }));
  };
  const saveTestimonialEditor = () => {
    if (!testimonialEditor) return;
    if (testimonialEditor.status === "approved" && !canApproveTestimonial(testimonialEditor)) {
      toast({
        title: "Chưa thể duyệt lời chứng thực",
        description: "Cần có nội dung, tên hiển thị, nguồn xác minh và xác nhận đồng ý.",
        variant: "destructive",
      });
      return;
    }
    editor.setDoc((current) => ({
      ...current,
      testimonials: current.testimonials.some((item) => item.id === testimonialEditor.id)
        ? current.testimonials.map((item) => item.id === testimonialEditor.id ? testimonialEditor : item)
        : [...current.testimonials, testimonialEditor],
    }));
    setTestimonialEditCapture(null);
  };
  const save = async () => {
    setSuccessMessage("");
    if (!editor.canManage || editor.stale || unsafeDestination || invalidHomeSearchSuggestions || invalidHeroImages) return;
    const ok = await editor.commit();
    if (ok) {
      setSuccessMessage("Bản nháp website đã được lưu.");
      toast({ title: "Đã lưu bản nháp", description: "Thay đổi được lưu trên máy chủ, chưa hiển thị công khai." });
    } else toast({ title: "Không thể lưu bản nháp", description: getErrorMessage(editor.getCommitError() ?? editor.saveError), variant: "destructive" });
  };
  const publish = async () => {
    setSuccessMessage("");
    if (unsafeDestination || editor.stale || invalidHomeSearchSuggestions || invalidHeroImages) return;
    const ok = await editor.commit(true);
    if (ok) {
      setSuccessMessage("Phiên bản mới đã được xuất bản.");
      toast({ title: "Đã xuất bản website", description: "Nội dung công khai đã được cập nhật." });
    } else toast({ title: "Xuất bản thất bại", description: getErrorMessage(editor.getCommitError() ?? editor.publishError ?? editor.saveError), variant: "destructive" });
  };
  const menus = document?.menus ?? [];
  const parents = useMemo(() => menus.filter((menu) => findDepth(menus, menu.id) < 2), [menus]);

  return (
    <div className="mx-auto max-w-[1180px] space-y-5 px-4 pb-10 pt-5 md:px-7">
      <header className="flex flex-col gap-4 border-b border-[#dfe5ed] pb-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <div className="mb-2 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.15em] text-[#b5323e]">
            <span className="h-px w-6 bg-[#b5323e]" /> Website CMS
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-[#14243d] md:text-[28px]">Cài đặt website</h1>
          <p className="mt-1 max-w-xl text-sm text-[#69788d]">Quản lý điều hướng, nội dung trang chủ và những module đang hiển thị.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className={`mr-1 flex items-center gap-2 text-xs font-medium ${editor.dirty ? "text-[#a05a21]" : "text-[#577267]"}`}>
            <span className={`h-2 w-2 rounded-full ${editor.dirty ? "bg-[#dc8b3f]" : "bg-[#5b9a7a]"}`} />
            {dirtyLabel}{editor.adminQuery.data && <span className="text-[#8b96a5]">· rev {editor.adminQuery.data.revision}</span>}
          </div>
          <Button variant="outline" size="sm" data-testid="button-reload-website" onClick={() => editor.dirty ? setConfirmReload(true) : editor.replaceFromServer()} disabled={!document} className="gap-2 border-[#d7dee8] text-[#394b63]">
            <RefreshCw className="h-4 w-4" /> Tải lại
          </Button>
          <Button size="sm" data-testid="button-save-website" onClick={save} disabled={!editor.canManage || !editor.dirty || editor.isBusy || editor.stale || Boolean(unsafeDestination) || invalidHomeSearchSuggestions || invalidHeroImages} className="gap-2 bg-[#14243d] text-white hover:bg-[#223958]">
            {editor.saving ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />} Lưu nháp
          </Button>
          <Button size="sm" data-testid="button-publish-website" onClick={publish} disabled={!editor.canManage || editor.isBusy || editor.stale || Boolean(unsafeDestination) || invalidHomeSearchSuggestions || invalidHeroImages || (!editor.dirty && editor.adminQuery.data?.publishedRevision === editor.adminQuery.data?.revision)} className="gap-2 bg-[#b5323e] text-white hover:bg-[#982a35]">
            <Globe2 className="h-4 w-4" /> Xuất bản
          </Button>
        </div>
      </header>

      {!editor.canManage && (
        <div className="flex flex-col gap-3 rounded-xl border border-[#ead5b8] bg-[#fff8ed] px-4 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between" data-testid="status-admin-access">
          <div>
            <p className="font-semibold text-[#745126]">{editor.adminQuery.isLoading ? "Đang kiểm tra quyền quản trị" : "Chế độ xem trước — chưa được lưu"}</p>
            <p className="mt-0.5 text-[#846f53]">{editor.adminQuery.isLoading ? "Bản nháp riêng tư chỉ hiển thị sau khi máy chủ xác nhận quyền Super Admin." : "Bạn có thể thử chỉnh sửa, nhưng chỉ Super Admin đã được xác thực mới lưu hoặc xuất bản được."}</p>
          </div>
          <Link href="/sign-in" className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[#9b3b36] underline decoration-[#dfb2a7] underline-offset-4" data-testid="link-super-admin-signin">Đăng nhập Super Admin <ChevronRight className="h-4 w-4" /></Link>
        </div>
      )}
      {editor.adminQuery.isError && (
        <div className="flex items-start gap-2 rounded-lg border border-[#efd5d2] bg-[#fff7f6] p-3 text-sm text-[#8b3d39]" data-testid="status-admin-error">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{getErrorMessage(editor.adminQuery.error)} Bản xem bên dưới lấy từ phiên bản công khai; nội dung nháp riêng tư không được hiển thị.</span>
        </div>
      )}
      {(editor.stale || unsafeDestination) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#efd5d2] bg-[#fff7f6] p-3 text-sm text-[#8b3d39]" data-testid="status-website-blocked">
          <span>{editor.stale ? "Bản nháp trên máy chủ đã thay đổi. Nội dung đang sửa được giữ lại; hãy tải lại trước khi tiếp tục để tránh ghi đè." : "Địa chỉ chưa được hỗ trợ. Chỉ dùng tuyến công khai trong danh sách, trang CMS hoặc URL HTTPS."}</span>
          {editor.stale && <Button variant="outline" size="sm" onClick={() => setConfirmReload(true)} className="border-[#dbb5b2]">Tải bản mới và bỏ chỉnh sửa</Button>}
        </div>
      )}
      {invalidHomeSearchSuggestions && (
        <p className="rounded-lg border border-[#efd5d2] bg-[#fff7f6] p-3 text-sm text-[#8b3d39]" role="alert" data-testid="status-home-search-invalid">
          Hãy điền hoặc xóa từ khóa gợi ý đang để trống trước khi lưu hay xuất bản.
        </p>
      )}
      {invalidHeroImages && (
        <p className="rounded-lg border border-[#efd5d2] bg-[#fff7f6] p-3 text-sm text-[#8b3d39]" role="alert" data-testid="status-home-hero-images-invalid">
          Đường dẫn ảnh slide phải bắt đầu bằng https:// hoặc /. Sửa hoặc xóa trước khi lưu hay xuất bản.
        </p>
      )}
      {(editor.saveError || editor.publishError) && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#efd5d2] bg-[#fff7f6] p-3 text-sm text-[#8b3d39]" data-testid="status-save-error">
          <span>{getErrorMessage(editor.saveError ?? editor.publishError)}</span>
          <Button variant="outline" size="sm" onClick={() => editor.adminQuery.refetch()} className="border-[#dbb5b2]">Kiểm tra phiên bản mới</Button>
        </div>
      )}
      {successMessage && <p className="rounded-lg border border-[#cfe5d9] bg-[#f1faf5] px-3 py-2 text-sm font-medium text-[#28664c]" role="status" data-testid="status-website-saved">{successMessage}</p>}
      {editor.adminQuery.isLoading && editor.publicQuery.isLoading ? (
        <div className="space-y-3" aria-label="Đang tải nội dung website">
          <div className="h-12 animate-pulse rounded-xl bg-[#e9edf2]" />
          <div className="h-64 animate-pulse rounded-xl bg-[#e9edf2]" />
        </div>
      ) : !document ? (
        <div className="rounded-xl border border-[#dfe5ed] bg-[#f7f9fb] p-10 text-center">
          <Globe2 className="mx-auto mb-3 h-8 w-8 text-[#8593a5]" />
          <p className="font-semibold text-[#263750]">Chưa tải được nội dung website</p>
          <p className="mt-1 text-sm text-[#6d7a8c]">Kiểm tra kết nối rồi tải lại để tiếp tục.</p>
          <Button variant="outline" onClick={() => { void editor.publicQuery.refetch(); void editor.adminQuery.refetch(); }} className="mt-4 gap-2"><RefreshCw className="h-4 w-4" /> Thử lại</Button>
        </div>
      ) : (
        <>
          <nav className="flex gap-1 overflow-x-auto rounded-xl border border-[#dfe5ed] bg-[#f4f6f8] p-1.5" aria-label="Cài đặt website">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return <button key={tab.id} onClick={() => setActiveTab(tab.id)} data-testid={`tab-website-${tab.id}`} className={`flex shrink-0 items-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === tab.id ? "bg-white text-[#182a45] shadow-sm ring-1 ring-[#dfe5ed]" : "text-[#718095] hover:bg-white/70 hover:text-[#344760]"}`}><Icon className="h-4 w-4" />{tab.label}</button>;
            })}
          </nav>

          {activeTab === "menus" && (
            <section className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_340px]">
              <div className="overflow-hidden rounded-xl border border-[#dfe5ed] bg-white">
                <div className="flex flex-col justify-between gap-3 border-b border-[#e7ebf0] px-5 py-4 sm:flex-row sm:items-center">
                  <div><h2 className="font-bold text-[#1c2e48]">Menu website</h2><p className="mt-0.5 text-xs text-[#778497]">{menus.length}/200 mục · tối đa 3 cấp · kéo thứ tự bằng nút lên/xuống</p></div>
                  <Button size="sm" data-testid="button-create-menu" disabled={menus.length >= 200} onClick={() => {
                    if (menus.length >= 200) return;
                    const fresh: WebsiteMenu = { id: idForMenu(), parentId: null, label: "Mục mới", href: destinations[0]?.[1] ?? null, visible: true, feature: null };
                    editor.setDoc((current) => ({ ...current, menus: [...current.menus, fresh] }));
                    setMenuEditorId(fresh.id);
                  }} className="gap-2 bg-[#14243d] hover:bg-[#243a59]"><Plus className="h-4 w-4" /> Thêm mục</Button>
                </div>
                <div className="divide-y divide-[#edf0f4]">
                  {menus.length === 0 ? <div className="px-6 py-12 text-center"><MenuIcon className="mx-auto mb-3 h-8 w-8 text-[#aab4c0]" /><p className="font-semibold text-[#33445b]">Menu đang trống</p><p className="mt-1 text-sm text-[#8490a0]">Tạo mục đầu tiên để bắt đầu điều hướng.</p></div> :
                    menus.map((item, index) => {
                      const depth = findDepth(menus, item.id) - 1;
                      const siblingIndexes = menus.map((m, i) => m.parentId === item.parentId ? i : -1).filter((i) => i >= 0);
                      const pos = siblingIndexes.indexOf(index);
                      return (
                        <div key={item.id} className="group flex min-h-[68px] items-center gap-2 px-3 py-2.5 hover:bg-[#fafbfc] sm:gap-3 sm:px-5" style={{ paddingLeft: `${20 + depth * 24}px` }} data-testid={`row-menu-${item.id}`}>
                          {depth > 0 && <span className="h-7 w-px bg-[#d8e0e8]" />}
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2"><span className={`truncate text-sm font-semibold ${item.visible ? "text-[#293b53]" : "text-[#939eab]"}`}>{item.label}</span>{item.href === null && <span className="rounded bg-[#eef1f5] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[#69788d]">Nhóm</span>}{item.feature && <span className="rounded bg-[#f9e8e8] px-1.5 py-0.5 text-[10px] font-semibold text-[#a03a43]">{featureOptions.find((f) => f.value === item.feature)?.label}</span>}</div>
                            <p className="mt-0.5 truncate font-mono text-[11px] text-[#8a96a5]">{item.href ?? "Chỉ nhóm mục con"}</p>
                          </div>
                          <span className={`hidden rounded-full px-2 py-1 text-[10px] font-semibold sm:inline-flex ${item.visible ? "bg-[#edf6f1] text-[#39775b]" : "bg-[#f0f1f3] text-[#8490a0]"}`}>{item.visible ? "Hiện" : "Ẩn"}</span>
                          <div className="flex items-center gap-0.5">
                            <button aria-label="Di chuyển lên" data-testid={`button-menu-up-${item.id}`} disabled={pos === 0} onClick={() => editor.setDoc((current) => ({ ...current, menus: reorderSibling(current.menus, item.id, -1) }))} className="rounded p-1.5 text-[#78879a] hover:bg-[#edf1f5] disabled:opacity-30"><ArrowUp className="h-4 w-4" /></button>
                            <button aria-label="Di chuyển xuống" data-testid={`button-menu-down-${item.id}`} disabled={pos === siblingIndexes.length - 1} onClick={() => editor.setDoc((current) => ({ ...current, menus: reorderSibling(current.menus, item.id, 1) }))} className="rounded p-1.5 text-[#78879a] hover:bg-[#edf1f5] disabled:opacity-30"><ArrowDown className="h-4 w-4" /></button>
                            <button aria-label={item.visible ? "Ẩn mục menu" : "Hiện mục menu"} data-testid={`button-menu-visibility-${item.id}`} onClick={() => updateMenu(item.id, { visible: !item.visible })} className={`rounded px-2 py-1 text-[11px] font-semibold sm:hidden ${item.visible ? "text-[#39775b]" : "text-[#8490a0]"}`}>{item.visible ? "Ẩn" : "Hiện"}</button>
                            <button aria-label="Chỉnh sửa mục menu" data-testid={`button-edit-menu-${item.id}`} onClick={() => setMenuEditorId(item.id)} className="rounded p-1.5 text-[#53677f] hover:bg-[#edf1f5]"><WandSparkles className="h-4 w-4" /></button>
                            <button aria-label="Xóa mục menu" data-testid={`button-delete-menu-${item.id}`} onClick={() => setConfirmDeleteId(item.id)} className="rounded p-1.5 text-[#a15959] hover:bg-[#fff0ef]"><Trash2 className="h-4 w-4" /></button>
                          </div>
                        </div>
                      );
                    })}
                </div>
                {menus.length > 0 && <div className="border-t border-[#edf0f4] bg-[#fafbfc] px-5 py-3 text-xs text-[#778497]">Thứ tự của các mục trong cùng cấp được lưu theo thứ tự hiển thị ở đây.</div>}
              </div>
              <aside className="h-fit rounded-xl border border-[#dfe5ed] bg-[#f5f7f9] p-5">
                <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-lg bg-[#e4eaf1] text-[#344a65]"><MenuIcon className="h-4 w-4" /></div>
                <h3 className="font-bold text-[#20334e]">Menu và nội dung</h3>
                <p className="mt-2 text-sm leading-6 text-[#6e7d90]">Liên kết tới trang có sẵn, trang nội dung tuỳ chỉnh hoặc địa chỉ HTTPS. Xoá mục nhóm sẽ hỏi xác nhận và chỉ xoá các mục menu bên dưới — không xoá trang nội dung.</p>
                <div className="mt-4 rounded-lg border border-[#dfe5ed] bg-white p-3 text-xs leading-5 text-[#718095]">
                  <p className="font-bold text-[#3d506a]">Quản lý trang nội dung</p>
                  <p className="mt-1">Tạo trang giới thiệu, chính sách hoặc nội dung riêng rồi liên kết trực tiếp vào menu.</p>
                  <Link href="/super-admin/website-content" className="mt-2 inline-flex items-center gap-1 font-semibold text-[#a43640] hover:underline" data-testid="link-website-pages">Mở CMS trang <ExternalLink className="h-3.5 w-3.5" /></Link>
                </div>
              </aside>
            </section>
          )}

          {activeTab === "home" && (
            <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="rounded-xl border border-[#dfe5ed] bg-white p-5 sm:p-6">
                <div className="mb-5 border-b border-[#e8edf2] pb-4"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#b5323e]">Trang chủ · Hero</p><h2 className="mt-1 text-lg font-bold text-[#1c2e48]">Thông điệp mở đầu</h2></div>
                <div className="space-y-5">
                  <Field label="Tiêu đề chính"><Input data-testid="input-home-title" maxLength={200} value={document.home.title} onChange={(e) => editor.setDoc((current) => ({ ...current, home: { ...current.home, title: e.target.value } }))} /></Field>
                  <Field label="Cụm từ nhấn mạnh" hint="Được lưu cùng tiêu đề để giao diện công khai có thể tô điểm cụm từ này."><Input data-testid="input-home-accent" maxLength={200} value={document.home.accent} onChange={(e) => editor.setDoc((current) => ({ ...current, home: { ...current.home, accent: e.target.value } }))} /></Field>
                  <Field label="Mô tả phụ"><textarea data-testid="input-home-subtitle" maxLength={1000} rows={3} value={document.home.subtitle} onChange={(e) => editor.setDoc((current) => ({ ...current, home: { ...current.home, subtitle: e.target.value } }))} className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring" /></Field>
                  <div className="space-y-2" data-testid="editor-home-search-suggestions">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <span className="text-sm font-semibold text-[#25334a]">Từ khóa tìm kiếm gợi ý</span>
                      <span className="text-xs text-[#718095]">Tối đa 5 từ khóa, mỗi từ tối đa 40 ký tự.</span>
                    </div>
                    <div className="space-y-2">
                      {document.home.searchSuggestions.map((term, index) => (
                        <div key={`home-search-suggestion-${index}`} className="flex items-center gap-2">
                          <Input
                            data-testid={`input-home-search-suggestion-${index}`}
                            aria-label={`Từ khóa gợi ý ${index + 1}`}
                            maxLength={40}
                            value={term}
                            onChange={(event) => updateHomeSearchSuggestion(index, event.target.value)}
                          />
                          <Button
                            type="button"
                            size="sm"
                            variant="outline"
                            aria-label={`Xóa từ khóa gợi ý ${index + 1}`}
                            data-testid={`button-remove-home-search-suggestion-${index}`}
                            onClick={() => removeHomeSearchSuggestion(index)}
                            className="shrink-0"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      ))}
                    </div>
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      data-testid="button-add-home-search-suggestion"
                      disabled={document.home.searchSuggestions.length >= 5}
                      onClick={addHomeSearchSuggestion}
                    >
                      <Plus className="mr-2 h-4 w-4" /> Thêm từ khóa
                    </Button>
                  </div>
                  <HeroImagesEditor value={document.home.heroImages} onChange={(heroImages) => editor.setDoc((current) => ({ ...current, home: { ...current.home, heroImages } }))} />
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nhãn nút CTA"><Input data-testid="input-home-cta-text" maxLength={80} value={document.home.ctaText} onChange={(e) => editor.setDoc((current) => ({ ...current, home: { ...current.home, ctaText: e.target.value } }))} /></Field>
                    <Field label="Đường dẫn CTA"><DestinationInput testId="input-home-cta-href" value={document.home.ctaHref} onChange={(href) => editor.setDoc((current) => ({ ...current, home: { ...current.home, ctaHref: href } }))} pages={document.pages} /></Field>
                  </div>
                  <p className="text-xs text-[#8490a0]">Các trường này cập nhật bản nháp chung. Lưu và xuất bản để áp dụng lên website công khai.</p>
                </div>
              </div>
              <aside className="h-fit rounded-xl bg-[#172944] p-5 text-white">
                <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#e6a3a3]">Xem nhanh · bản nháp</p>
                <div className="mt-6 border-l-2 border-[#c14a54] pl-4"><h3 className="text-xl font-bold leading-tight">{document.home.title || "Tiêu đề trang chủ"}</h3><p className="mt-1 font-semibold text-[#edb2ae]">{document.home.accent}</p></div>
                {document.home.subtitle && <p className="mt-4 whitespace-pre-line text-sm leading-6 text-[#c3cedb]">{document.home.subtitle}</p>}
                <div className="mt-4" data-testid="preview-home-search-suggestions">
                  <p className="text-[10px] font-semibold text-[#aab9ca]">Từ khóa gợi ý</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {document.home.searchSuggestions.filter((term) => term.trim()).map((term, index) => <span key={`${term}-${index}`} className="rounded-full bg-white/10 px-2 py-1 text-[10px] text-[#e3e9f1]">{term}</span>)}
                    {document.home.searchSuggestions.every((term) => !term.trim()) && <span className="text-[10px] text-[#97a8bd]">Chưa có từ khóa</span>}
                  </div>
                </div>
                <span className="mt-5 inline-flex rounded-md bg-[#b5323e] px-4 py-2 text-sm font-bold">{document.home.ctaText || "Nút hành động"}</span>
                <p className="mt-3 break-all font-mono text-[10px] text-[#97a8bd]">{document.home.ctaHref}</p>
              </aside>
            </section>
          )}

          {activeTab === "testimonials" && (
            <section className="space-y-4" data-testid="section-testimonial-admin">
              <div className="flex flex-col justify-between gap-3 rounded-xl border border-[#dfe5ed] bg-white px-5 py-4 sm:flex-row sm:items-center">
                <div>
                  <h2 className="font-bold text-[#1c2e48]">Lời chứng thực trên trang chủ</h2>
                  <p className="mt-1 text-sm text-[#748196]">Chỉ nội dung đã có nguồn và đồng ý sử dụng mới được duyệt. Lưu nháp rồi xuất bản để cập nhật trang chủ.</p>
                </div>
                <Button
                  size="sm"
                  data-testid="button-add-testimonial"
                  disabled={testimonials.length >= 50}
                  onClick={addTestimonial}
                  className="shrink-0 gap-2 bg-[#14243d] hover:bg-[#243a59]"
                >
                  <Plus className="h-4 w-4" /> Thêm lời chứng thực
                </Button>
              </div>
              {testimonials.length === 0 ? (
                <div className="rounded-xl border border-dashed border-[#d8e0e8] bg-[#f7f9fb] px-6 py-12 text-center">
                  <Quote className="mx-auto mb-3 h-8 w-8 text-[#aab4c0]" />
                  <p className="font-semibold text-[#33445b]">Chưa có lời chứng thực</p>
                  <p className="mx-auto mt-1 max-w-lg text-sm leading-6 text-[#8490a0]">Thêm chia sẻ thực tế, ghi nguồn xác minh và xác nhận quyền sử dụng trước khi duyệt.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {testimonials.map((testimonial) => (
                    <article key={testimonial.id} className="rounded-xl border border-[#dfe5ed] bg-white p-4 sm:p-5" data-testid={`row-testimonial-${testimonial.id}`}>
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${
                              testimonial.status === "approved" ? "bg-[#eaf5ef] text-[#39775b]"
                                : testimonial.status === "hidden" ? "bg-[#eff1f3] text-[#738092]"
                                  : "bg-[#fff5e9] text-[#986326]"
                            }`}>{testimonialStatusName[testimonial.status]}</span>
                            <span className="text-xs text-[#7a8797]">
                              {testimonial.source?.trim() ? "Đã ghi nguồn" : "Thiếu nguồn"} · {testimonial.consentConfirmed ? "Đã xác nhận đồng ý" : "Chưa xác nhận đồng ý"}
                            </span>
                          </div>
                          <blockquote className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#34425a]">
                            {testimonial.quote || "Chưa nhập nội dung lời chứng thực."}
                          </blockquote>
                          <p className="mt-3 text-xs font-semibold text-[#263750]">
                            {testimonial.name || "Chưa nhập tên hiển thị"}
                            {testimonial.role && <span className="font-normal text-[#7a8797]"> · {testimonial.role}</span>}
                          </p>
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2 sm:justify-end">
                          <Button size="sm" variant="outline" data-testid={`button-edit-testimonial-${testimonial.id}`} onClick={() => openTestimonialEditor(testimonial)} className="gap-1.5">
                            <WandSparkles className="h-3.5 w-3.5" /> Chỉnh sửa
                          </Button>
                          {testimonial.status === "approved" ? (
                            <Button size="sm" variant="outline" data-testid={`button-hide-testimonial-${testimonial.id}`} onClick={() => updateTestimonialStatus(testimonial, "hidden")} className="border-[#e4caca] text-[#a34646] hover:bg-[#fff5f4]">
                              Ẩn khỏi trang chủ
                            </Button>
                          ) : (
                            <Button
                              size="sm"
                              data-testid={`button-approve-testimonial-${testimonial.id}`}
                              disabled={!canApproveTestimonial(testimonial)}
                              onClick={() => updateTestimonialStatus(testimonial, "approved")}
                              className="bg-[#237353] hover:bg-[#1d6045]"
                            >
                              Duyệt
                            </Button>
                          )}
                        </div>
                      </div>
                      {testimonial.status !== "approved" && !canApproveTestimonial(testimonial) && (
                        <p className="mt-3 text-xs text-[#9a6c38]">Để duyệt, cần có nội dung, tên hiển thị, nguồn xác minh và xác nhận đồng ý.</p>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>
          )}

          {activeTab === "footer" && (
            <section className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
              <div className="rounded-xl border border-[#dfe5ed] bg-white p-5 sm:p-6">
                <div className="mb-5 border-b border-[#e8edf2] pb-4"><p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#b5323e]">Chân trang</p><h2 className="mt-1 text-lg font-bold text-[#1c2e48]">Thông tin cuối trang</h2></div>
                <div className="space-y-5">
                  <Field label="Giới thiệu"><textarea data-testid="input-footer-intro" maxLength={1000} rows={5} value={document.footer.intro} onChange={(e) => editor.setDoc((current) => ({ ...current, footer: { ...current.footer, intro: e.target.value } }))} className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring" /></Field>
                  <Field label="Copyright"><Input data-testid="input-footer-copyright" maxLength={200} value={document.footer.copyright} onChange={(e) => editor.setDoc((current) => ({ ...current, footer: { ...current.footer, copyright: e.target.value } }))} /></Field>
                  <div className="rounded-lg border border-dashed border-[#d8e0e8] bg-[#f7f9fb] p-3 text-xs leading-5 text-[#718095]">Thông tin hotline, email và địa chỉ chưa thuộc dữ liệu WebsiteDocument của API; các trường này không được giả lập tại đây.</div>
                </div>
              </div>
              <aside className="h-fit rounded-xl border border-[#dfe5ed] bg-[#f5f7f9] p-5">
                <p className="text-[10px] font-bold uppercase tracking-[.15em] text-[#718095]">Xem nhanh</p>
                <div className="mt-4 rounded-lg bg-[#172944] p-4 text-white">
                  <p className="text-sm leading-6 text-[#d0d9e4]">{document.footer.intro}</p>
                  <div className="mt-5 border-t border-white/15 pt-3 text-xs text-[#aab9ca]">{document.footer.copyright}</div>
                </div>
              </aside>
            </section>
          )}

          {activeTab === "modules" && (
            <section className="space-y-3">
              <div className="rounded-xl border border-[#dfe5ed] bg-white px-5 py-4">
                <h2 className="font-bold text-[#1c2e48]">Trạng thái module website</h2>
                <p className="mt-1 text-sm text-[#748196]">{editor.canManage ? "Các công tắc cập nhật ngay trên máy chủ và đồng bộ tới website, các portal." : "Bật hoặc tắt để thử giao diện các module. Bản xem trước được giữ trong phiên trình duyệt; chưa thay đổi website công khai."}</p>
              </div>
              {!editor.canManage && <div className="rounded-lg border border-[#eadcae] bg-[#fff9e8] px-4 py-3 text-sm text-[#745a19]" data-testid="status-module-preview-only">Chế độ xem trước: các công tắc bên dưới chỉ thay đổi giao diện trong phiên này. Đăng nhập Super Admin để cập nhật trạng thái thật.</div>}
              {!editor.canManage && previewOverridesActive && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#d9e3f0] bg-[#f6f9fc] px-4 py-3 text-sm text-[#465b73]" data-testid="status-module-preview-changed"><span>Đang xem cấu hình thử nghiệm; trạng thái website thật chưa thay đổi.</span><Button size="sm" variant="outline" onClick={() => { clearSiteFeaturePreview(); setPreviewOverridesActive(false); void queryClient.invalidateQueries({ queryKey: ["site-features"] }); }}>Khôi phục cấu hình thật</Button></div>}
              {featuresError && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#efd5d2] bg-[#fff7f6] p-3 text-sm text-[#8b3d39]" data-testid="status-feature-load-error"><span>Không tải được trạng thái module; công tắc đang bị khoá để tránh ghi đè trạng thái chưa biết.</span><Button size="sm" variant="outline" onClick={() => refetchFeatures()}>Thử lại</Button></div>}
              <FeatureToggle title="Company Tour" description="Ẩn/hiện điểm đến Company Tour trên website và các portal liên quan." enabled={features?.companyTourVisible === true} loaded={Boolean(features)} loading={featuresLoading || featuresError} pending={featureMutation.isPending} onToggle={(enabled) => toggleFeature({ endpoint: "company-tour", enabled, label: "Company Tour", key: "companyTourVisible" })} testId="toggle-company-tour" />
              <FeatureToggle title="Career Fair" description="Ẩn/hiện Career Fair và trang sự kiện ở các portal." enabled={features?.careerFairVisible === true} loaded={Boolean(features)} loading={featuresLoading || featuresError} pending={featureMutation.isPending} onToggle={(enabled) => toggleFeature({ endpoint: "career-fair", enabled, label: "Career Fair", key: "careerFairVisible" })} testId="toggle-career-fair" />
              <FeatureToggle title="Phát triển · Learning Hub & AI" description="Điều khiển nhóm tính năng Phát triển cho website, người học và AI Engine." enabled={features?.developmentVisible === true} loaded={Boolean(features)} loading={featuresLoading || featuresError} pending={featureMutation.isPending} onToggle={(enabled) => toggleFeature({ endpoint: "development", enabled, label: "Phát triển", key: "developmentVisible" })} testId="toggle-development" />
              <FeatureToggle title="Social Marketing" description="Hiển thị Social Marketing trong portal doanh nghiệp, trường học và Super Admin." enabled={features?.socialMarketingVisible === true} loaded={Boolean(features)} loading={featuresLoading || featuresError} pending={featureMutation.isPending} onToggle={(enabled) => toggleFeature({ endpoint: "social-marketing", enabled, label: "Social Marketing", key: "socialMarketingVisible" })} testId="toggle-social-marketing" />
            </section>
          )}
        </>
      )}

      <Dialog open={Boolean(menuEditorId)} onOpenChange={(open) => !open && setMenuEditorId(null)}>
        <DialogContent className="sm:max-w-[540px]">
          <DialogHeader><DialogTitle>{editableMenu ? "Chỉnh sửa mục menu" : "Mục menu"}</DialogTitle><DialogDescription>Liên kết đến một tuyến đường công khai, trang CMS hoặc địa chỉ HTTPS.</DialogDescription></DialogHeader>
          {editableMenu && document && <div className="space-y-4 py-1">
            <Field label="Tên mục"><Input data-testid="input-menu-label" maxLength={80} value={editableMenu.label} onChange={(e) => updateMenu(editableMenu.id, { label: e.target.value })} /></Field>
            <Field label="Vị trí trong cây"><select data-testid="select-menu-parent" value={editableMenu.parentId ?? "root"} onChange={(e) => {
              const parentId = e.target.value === "root" ? null : e.target.value;
              if (parentId && (parentId === editableMenu.id || menuDescendants(document.menus, editableMenu.id).has(parentId))) return;
              const depth = parentId ? findDepth(document.menus, parentId) : 0;
              if (depth <= 1) updateMenu(editableMenu.id, { parentId });
            }} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
              <option value="root">Cấp đầu</option>{parents.filter((parent) => parent.id !== editableMenu.id && !menuDescendants(document.menus, editableMenu.id).has(parent.id)).map((parent) => <option key={parent.id} value={parent.id}>{parent.label}</option>)}
            </select><span className="block text-xs text-[#718095]">Tối đa 3 cấp; mục cấp 3 không thể có mục con.</span></Field>
            <Field label="Đích đến"><DestinationInput testId="input-menu-destination" value={editableMenu.href ?? ""} onChange={(href) => updateMenu(editableMenu.id, { href: href || null })} pages={document.pages} allowGroup onGroup={() => updateMenu(editableMenu.id, { href: null })} /></Field>
            <Field label="Liên kết module"><select data-testid="select-menu-feature" value={editableMenu.feature ?? "none"} onChange={(e) => updateMenu(editableMenu.id, { feature: e.target.value === "none" ? null : e.target.value as WebsiteMenuFeature })} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">{featureOptions.map((feature) => <option key={feature.value ?? "none"} value={feature.value ?? "none"}>{feature.label}</option>)}</select></Field>
            <div className="flex items-center justify-between rounded-lg border border-[#e3e8ee] bg-[#f7f9fb] px-3 py-2.5"><div><p className="text-sm font-semibold text-[#33445b]">Hiển thị mục này</p><p className="text-xs text-[#7a8797]">Ẩn khỏi điều hướng công khai</p></div><Switch data-testid="toggle-menu-visible" checked={editableMenu.visible} onCheckedChange={(visible) => updateMenu(editableMenu.id, { visible })} /></div>
          </div>}
          <DialogFooter><Button variant="outline" onClick={() => setMenuEditorId(null)}>Đóng</Button><Button onClick={() => setMenuEditorId(null)} className="bg-[#14243d] hover:bg-[#243a59]"><Check className="mr-2 h-4 w-4" /> Xong</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(confirmDeleteId)} onOpenChange={(open) => !open && setConfirmDeleteId(null)}>
        <DialogContent className="sm:max-w-[430px]">
          <DialogHeader><DialogTitle>Xoá mục menu?</DialogTitle><DialogDescription>{deleteTargets.size > 1 ? `Mục này có ${deleteTargets.size - 1} mục con. Toàn bộ nhánh menu sẽ bị gỡ; các trang CMS vẫn được giữ nguyên.` : "Mục này sẽ bị gỡ khỏi điều hướng; nội dung trang sẽ không bị xoá."}</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setConfirmDeleteId(null)}>Huỷ</Button><Button data-testid="button-confirm-delete-menu" variant="destructive" onClick={() => {
            if (confirmDeleteId) editor.setDoc((current) => ({ ...current, menus: current.menus.filter((menu) => !deleteTargets.has(menu.id)) }));
            setConfirmDeleteId(null);
          }}><Trash2 className="mr-2 h-4 w-4" /> Xoá nhánh menu</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={Boolean(testimonialEditor)} onOpenChange={(open) => !open && setTestimonialEditCapture(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[640px]">
          <DialogHeader>
            <DialogTitle>{testimonials.some((item) => item.id === testimonialEditor?.id) ? "Chỉnh sửa lời chứng thực" : "Thêm lời chứng thực"}</DialogTitle>
            <DialogDescription>Thông tin nguồn và quyền sử dụng chỉ dành cho quản trị viên; trang chủ chỉ nhận nội dung đã duyệt.</DialogDescription>
          </DialogHeader>
          {testimonialEditor && (
            <div className="space-y-4 py-1">
              <Field label="Nội dung lời chứng thực">
                <textarea
                  data-testid="input-testimonial-quote"
                  maxLength={1200}
                  rows={5}
                  value={testimonialEditor.quote}
                  onChange={(event) => updateTestimonialEditor({ quote: event.target.value })}
                  className="w-full resize-y rounded-md border border-input bg-background px-3 py-2 text-sm leading-6 outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Tên hiển thị">
                  <Input data-testid="input-testimonial-name" maxLength={120} value={testimonialEditor.name} onChange={(event) => updateTestimonialEditor({ name: event.target.value })} />
                </Field>
                <Field label="Vai trò hoặc đơn vị (tuỳ chọn)">
                  <Input data-testid="input-testimonial-role" maxLength={160} value={testimonialEditor.role} onChange={(event) => updateTestimonialEditor({ role: event.target.value })} />
                </Field>
              </div>
              <Field label="Nguồn xác minh" hint="Ghi nguồn hoặc nơi lưu xác nhận. Thông tin này không hiển thị trên trang chủ.">
                <Input data-testid="input-testimonial-source" maxLength={500} value={testimonialEditor.source ?? ""} onChange={(event) => updateTestimonialEditor({ source: event.target.value })} />
              </Field>
              <label className="flex items-start gap-3 rounded-lg border border-[#e3e8ee] bg-[#f7f9fb] p-3">
                <input
                  type="checkbox"
                  data-testid="toggle-testimonial-consent"
                  checked={testimonialEditor.consentConfirmed === true}
                  onChange={(event) => updateTestimonialEditor({ consentConfirmed: event.target.checked })}
                  className="mt-1 h-4 w-4 rounded border-[#bac4d0] accent-[#237353]"
                />
                <span>
                  <span className="block text-sm font-semibold text-[#33445b]">Đã xác nhận đồng ý sử dụng</span>
                  <span className="mt-1 block text-xs leading-5 text-[#718095]">Chỉ đánh dấu sau khi đã xác nhận quyền đăng tải nội dung và tên hiển thị.</span>
                </span>
              </label>
              <Field label="Trạng thái" hint="Thay đổi chỉ nằm trong bản nháp cho đến khi Super Admin xuất bản website.">
                <select
                  data-testid="select-testimonial-status"
                  value={testimonialEditor.status}
                  onChange={(event) => updateTestimonialEditor({ status: event.target.value as WebsiteTestimonial["status"] })}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="draft">Bản nháp</option>
                  <option value="approved" disabled={!canApproveTestimonial(testimonialEditor) && testimonialEditor.status !== "approved"}>Đã duyệt</option>
                  <option value="hidden">Đã ẩn</option>
                </select>
              </Field>
              {testimonialEditor.status === "approved" && !canApproveTestimonial(testimonialEditor) && (
                <p className="rounded-lg border border-[#efd5d2] bg-[#fff7f6] p-3 text-sm text-[#8b3d39]" role="alert">Không thể duyệt khi thiếu nội dung, tên hiển thị, nguồn xác minh hoặc xác nhận đồng ý.</p>
              )}
              <p className="text-xs leading-5 text-[#718095]">Sau khi ghi nội dung vào biểu mẫu, dùng nút “Lưu nháp” hoặc “Xuất bản” ở đầu trang để áp dụng.</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setTestimonialEditCapture(null)}>Huỷ</Button>
            <Button data-testid="button-save-testimonial-editor" onClick={saveTestimonialEditor} disabled={!testimonialEditor || (testimonialEditor.status === "approved" && !canApproveTestimonial(testimonialEditor))} className="bg-[#14243d] hover:bg-[#243a59]">
              <Check className="mr-2 h-4 w-4" /> Ghi vào biểu mẫu
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={confirmReload} onOpenChange={setConfirmReload}>
        <DialogContent className="sm:max-w-[420px]">
          <DialogHeader><DialogTitle>Tải bản website mới?</DialogTitle><DialogDescription>Các chỉnh sửa chưa lưu trong biểu mẫu này sẽ bị bỏ. Bạn có thể huỷ để giữ nguyên nội dung đang làm.</DialogDescription></DialogHeader>
          <DialogFooter><Button variant="outline" onClick={() => setConfirmReload(false)}>Giữ chỉnh sửa</Button><Button data-testid="button-confirm-reload-website" onClick={() => { editor.replaceFromServer(); setConfirmReload(false); }}>Tải phiên bản mới</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DestinationInput({ value, onChange, pages, testId, allowGroup = false, onGroup }: { value: string; onChange: (value: string) => void; pages: { id: string; slug: string; title: string; status?: string }[]; testId: string; allowGroup?: boolean; onGroup?: () => void }) {
  const [kind, setKind] = useState(() => value.startsWith("https://") ? "external" : value.startsWith("/trang/") ? "page" : value ? "route" : "route");
  const availablePages = pages.filter((page) => page.status !== "archived");
  const selectedPage = availablePages.find((page) => value === `/trang/${page.slug}`);
  const listedRoute = destinations.some(([, path]) => path === value);
  const invalid = kind === "external" && value !== "" && !/^https:\/\/[^/]+/i.test(value);
  return <div className="space-y-2">
    <select aria-label="Loại liên kết" value={kind} onChange={(e) => { setKind(e.target.value); if (e.target.value === "group") onGroup?.(); else if (e.target.value === "page") onChange(pages[0] ? `/trang/${pages[0].slug}` : ""); else if (e.target.value === "route") onChange(destinations[0][1]); else onChange(""); }} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm" data-testid={`${testId}-kind`}>
      <option value="route">Tuyến đường có sẵn</option><option value="page">Trang nội dung CMS</option><option value="external">Đường dẫn HTTPS</option>{allowGroup && <option value="group">Chỉ làm nhóm</option>}
    </select>
    {kind === "route" && <select aria-label="Chọn tuyến đường" data-testid={testId} value={value} onChange={(e) => onChange(e.target.value)} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">{!value && <option value="" disabled>Chọn tuyến đường</option>}{!listedRoute && value && <option disabled value={value}>Tuyến đường hiện tại chưa có trong danh sách</option>}{destinations.map(([label, path]) => <option key={path} value={path}>{label} · {path}</option>)}</select>}
    {kind === "page" && <select aria-label="Chọn trang CMS" data-testid={testId} value={selectedPage?.id ?? ""} onChange={(e) => { const page = availablePages.find((p) => p.id === e.target.value); onChange(page ? `/trang/${page.slug}` : ""); }} className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"><option value="">Chọn trang nội dung</option>{availablePages.map((page) => <option key={page.id} value={page.id}>{page.title} · /trang/{page.slug}</option>)}</select>}
    {kind === "page" && availablePages.length === 0 && <p className="text-xs text-[#9a6c38]">Chưa có trang CMS khả dụng. <Link href="/super-admin/website-content" className="underline">Tạo trang mới</Link></p>}
    {kind === "external" && <><Input data-testid={testId} value={value} onChange={(e) => onChange(e.target.value)} placeholder="https://example.vn/trang" inputMode="url" /><p className={`text-xs ${invalid ? "text-[#a4373c]" : "text-[#7b8797]"}`}>{invalid ? "Chỉ chấp nhận liên kết HTTPS an toàn." : "Liên kết ngoài phải bắt đầu bằng https://."}</p></>}
    {kind === "group" && <p className="text-xs text-[#718095]">Mục nhóm chỉ dùng để chứa các mục con.</p>}
  </div>;
}

function FeatureToggle({ title, description, enabled, loaded, loading, pending, onToggle, testId }: { title: string; description: string; enabled: boolean; loaded: boolean; loading: boolean; pending: boolean; onToggle: (enabled: boolean) => void; testId: string }) {
  return <div className="flex items-center justify-between gap-5 rounded-xl border border-[#dfe5ed] bg-white px-5 py-4">
    <div><div className="flex items-center gap-2"><h3 className="font-semibold text-[#263750]">{title}</h3><span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${!loaded ? "bg-[#eff1f3] text-[#738092]" : enabled ? "bg-[#eaf5ef] text-[#39775b]" : "bg-[#eff1f3] text-[#738092]"}`}>{!loaded ? "Chưa tải" : enabled ? "Đang hiện" : "Đang ẩn"}</span></div><p className="mt-1 text-sm text-[#748196]">{description}</p></div>
    <Switch data-testid={testId} checked={enabled} disabled={loading || pending || !loaded} onCheckedChange={onToggle} />
  </div>;
}