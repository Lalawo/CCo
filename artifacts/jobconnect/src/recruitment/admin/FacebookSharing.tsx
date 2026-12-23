import { useMemo, useState, type ReactNode } from "react";
import { ChevronDown, Copy, Download, ExternalLink, Facebook, Pencil, Plus, Sparkles } from "lucide-react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ToastAction } from "@/components/ui/toast";
import { useToast } from "@/hooks/use-toast";
import { useJobFunctions, useMeta } from "../api";
import { parseGroupList, type GroupDraft } from "../group-detect";
import { Empty, ErrorNote, PageTitle, Spinner, formatDateTime, formatSalary, inputClass, timeAgo } from "../shared";
import {
  usePageBoard, useShareQueue, useShareStats, useSocialActions, useSocialGroups,
  type PageBoard, type PagePosting, type PageSettings, type QueueGroup, type QueuePosting, type SocialGroup,
} from "../social";
import PagePostPicker from "./PagePostPicker";

type Tab = "queue" | "groups" | "page" | "stats";
const TABS: [Tab, string][] = [["queue", "Hàng chờ đăng group"], ["groups", "Group của tôi"], ["page", "Fanpage"], ["stats", "Hiệu quả"]];
const card = "rounded-2xl border border-slate-200 bg-white";
const pill = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm font-medium ${on ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"}`;

/** Shares approved postings: the Page by API once an admin picked the text, the groups by hand because Facebook allows no software to post there. */
export default function FacebookSharing() {
  const [tab, setTab] = useState<Tab>("queue");
  return (
    <SuperAdminLayout>
      <div className="mx-auto max-w-5xl">
        <PageTitle title="Đăng tin Facebook" subtitle="Tin đã duyệt được chia đúng group theo tỉnh thành, ngành nghề và loại tin." />
        <div className="mb-4 flex flex-wrap gap-2" role="tablist">
          {TABS.map(([key, label]) => <button key={key} role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={pill(tab === key)}>{label}</button>)}
        </div>
        {tab === "queue" ? <QueueTab openGroups={() => setTab("groups")} /> : tab === "groups" ? <GroupsTab /> : tab === "page" ? <PageTab /> : <StatsTab />}
      </div>
    </SuperAdminLayout>
  );
}

// ── Queue ────────────────────────────────────────────────────────────────────
function QueueTab({ openGroups }: { openGroups: () => void }) {
  const queue = useShareQueue();
  const [view, setView] = useState<"posting" | "group">("posting");
  const [province, setProvince] = useState("");
  /** Pairs whose group was opened: they now wait for the admin to say whether the post went up. */
  const [opened, setOpened] = useState<Set<string>>(new Set());
  if (queue.isLoading) return <Spinner />;
  if (!queue.data) return <ErrorNote error={queue.error} onRetry={() => queue.refetch()} />;
  const { groups, truncated } = queue.data;
  if (!groups.length) return <Empty title="Chưa có group nào" hint="Dán danh sách group bạn đang quản trị, hệ thống sẽ tự nhận ra tỉnh thành từ tên group." action={<Button onClick={openGroups}><Plus className="mr-1 h-4 w-4" />Thêm group</Button>} />;
  if (!queue.data.postings.length) return <Empty title="Đã đăng hết" hint="Tin mới được duyệt và khớp với group của bạn sẽ hiện ở đây." />;

  const provinces = [...new Map(queue.data.postings.filter((p) => p.provinceId).map((p) => [String(p.provinceId), p.provinceName!])).entries()].sort((a, b) => a[1].localeCompare(b[1], "vi"));
  const postings = queue.data.postings.filter((p) => !province || String(p.provinceId ?? "") === province);
  const row = (posting: QueuePosting, group: QueueGroup, label: "posting" | "group") => {
    const key = `${posting.publicId}:${group.id}`;
    return <ShareRow key={key} posting={posting} group={group} label={label} opened={opened.has(key)} onOpened={() => setOpened((s) => new Set(s).add(key))} />;
  };
  return (
    <>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <button className={pill(view === "posting")} aria-pressed={view === "posting"} onClick={() => setView("posting")}>Xem theo tin</button>
        <button className={pill(view === "group")} aria-pressed={view === "group"} onClick={() => setView("group")}>Xem theo group</button>
        <select className={`${inputClass} !w-auto`} value={province} onChange={(e) => setProvince(e.target.value)} aria-label="Lọc theo tỉnh thành">
          <option value="">Tất cả tỉnh thành</option>
          {provinces.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
        </select>
      </div>
      <p className="mb-4 rounded-xl bg-slate-100 px-4 py-3 text-sm text-slate-700">
        Bấm <strong>Chép và mở group</strong>, dán vào ô viết bài rồi đăng. Khi quay lại đây, bấm <strong>Đã đăng</strong>. Facebook không cho phần mềm tự đăng vào group.
      </p>
      {truncated && <p className="mb-4 text-sm text-amber-700">Đang hiện các tin mới nhất. Tin cũ hơn sẽ hiện khi bạn xử lý bớt.</p>}
      {view === "posting"
        ? <ul className="space-y-3">{postings.map((p) => <PostingGroups key={p.publicId} posting={p} rows={p.groups.map((g) => groups.find((x) => x.id === g.groupId)).filter((g) => g !== undefined).map((g) => row(p, g, "group"))} />)}</ul>
        : <GroupPostings groups={groups} postings={postings} row={(p, g) => row(p, g, "posting")} />}
    </>
  );
}

const ROWS_SHOWN = 5;
function Rows({ rows }: { rows: ReactNode[] }) {
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className="divide-y divide-slate-100">{all ? rows : rows.slice(0, ROWS_SHOWN)}</ul>
      {!all && rows.length > ROWS_SHOWN && <button className="mt-1 text-sm font-medium text-[#bd1e49] hover:underline" onClick={() => setAll(true)}>Xem thêm {rows.length - ROWS_SHOWN}</button>}
    </>
  );
}

const facts = (p: { owner: string; provinceName: string | null; salaryMin: number | null; salaryMax: number | null; publishedAt: string }) =>
  [p.owner, p.provinceName ?? "Không ghi tỉnh thành", formatSalary(p), timeAgo(p.publishedAt)].join(" · ");

function PostingGroups({ posting, rows }: { posting: QueuePosting; rows: ReactNode[] }) {
  const [preview, setPreview] = useState(false);
  return (
    <li className={`${card} p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1 basis-56">
          <a href={posting.path} target="_blank" rel="noreferrer" className="font-bold text-slate-900 hover:text-[#bd1e49]">{posting.title}</a>
          <p className="text-sm text-slate-600">{facts(posting)}</p>
        </div>
        <div className="flex flex-wrap gap-1">
          {posting.pagePostUrl && <Button asChild size="sm" variant="outline"><a href={posting.pagePostUrl} target="_blank" rel="noreferrer"><ExternalLink className="mr-1 h-4 w-4" />Bài trên Fanpage</a></Button>}
          <Button size="sm" variant="ghost" aria-expanded={preview} onClick={() => setPreview(!preview)}>Nội dung<ChevronDown className={`ml-1 h-4 w-4 transition-transform ${preview ? "rotate-180" : ""}`} /></Button>
        </div>
      </div>
      {preview && (
        <div className="mt-3 grid gap-3 rounded-xl bg-slate-50 p-3 md:grid-cols-2">
          <p className="whitespace-pre-line text-sm text-slate-700">{posting.caption.replace("{link}", "(link riêng của từng group)")}</p>
          <CardImage posting={posting} />
        </div>
      )}
      <div className="mt-2 border-t border-slate-100 pt-1"><Rows rows={rows} /></div>
    </li>
  );
}

const cardUrl = (publicId: string) => `/api/v2/share-cards/${publicId}.png`;
function CardImage({ posting }: { posting: { publicId: string; slug: string; title: string } }) {
  return (
    <div>
      <img src={cardUrl(posting.publicId)} alt={`Ảnh thẻ tin ${posting.title}`} width={1200} height={630} loading="lazy" className="h-auto w-full rounded-lg border border-slate-200" />
      <a href={cardUrl(posting.publicId)} download={`${posting.slug}.png`} className="mt-1.5 inline-flex items-center gap-1 text-sm font-medium text-[#bd1e49] hover:underline"><Download className="h-4 w-4" />Tải ảnh</a>
    </div>
  );
}

function GroupPostings({ groups, postings, row }: { groups: QueueGroup[]; postings: QueuePosting[]; row: (p: QueuePosting, g: QueueGroup) => ReactNode }) {
  const lists = groups.map((g) => ({ group: g, items: postings.filter((p) => p.groups.some((x) => x.groupId === g.id)) })).filter((l) => l.items.length);
  if (!lists.length) return <Empty title="Không có tin nào cho bộ lọc này" />;
  return (
    <ul className="space-y-3">
      {lists.map(({ group, items }) => (
        <li key={group.id} className={`${card} p-4`}>
          <p className="font-bold text-slate-900">{group.name}</p>
          <p className="mb-1 text-sm text-slate-600">{items.length} tin chờ đăng · <Today group={group} /></p>
          <Rows rows={items.map((p) => row(p, group))} />
        </li>
      ))}
    </ul>
  );
}

const Today = ({ group }: { group: QueueGroup }) =>
  <span className={group.postedToday >= group.dailyLimit ? "font-medium text-amber-700" : ""}>hôm nay {group.postedToday}/{group.dailyLimit} bài{group.postedToday >= group.dailyLimit ? ", nên để mai" : ""}</span>;

function ShareRow({ posting, group, label, opened, onOpened }: { posting: QueuePosting; group: QueueGroup; label: "posting" | "group"; opened: boolean; onOpened: () => void }) {
  const actions = useSocialActions();
  const { toast } = useToast();
  const link = posting.groups.find((g) => g.groupId === group.id)!.link;
  const pair = { publicId: posting.publicId, groupId: group.id };
  async function copyAndOpen() {
    try { await navigator.clipboard.writeText(posting.caption.replace("{link}", () => link)); }
    catch { toast({ title: "Trình duyệt chưa cho chép", description: "Hãy cho phép trang này dùng bộ nhớ tạm rồi bấm lại.", variant: "destructive" }); return; }
    onOpened();
    // Without "noopener" in the features, because that makes window.open always return null.
    const tab = window.open(group.url, "_blank");
    if (tab) tab.opener = null;
    toast(tab ? { title: "Đã chép nội dung", description: `Dán vào ô viết bài của "${group.name}".` }
      : { title: "Đã chép nội dung", description: "Trình duyệt chặn cửa sổ mới, bấm nút bên cạnh để mở group.", action: <ToastAction altText="Mở group" asChild><a href={group.url} target="_blank" rel="noreferrer">Mở group</a></ToastAction> });
  }
  const mark = (status: "posted" | "skipped") => actions.mark.mutate({ ...pair, status }, {
    onSuccess: () => toast({ title: status === "posted" ? "Đã ghi nhận bài đăng" : "Đã bỏ qua", description: group.name, action: <ToastAction altText="Hoàn tác" onClick={() => actions.undo.mutate(pair)}>Hoàn tác</ToastAction> }),
    onError: (e) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }),
  });
  return (
    <li className="flex flex-wrap items-center justify-between gap-2 py-2.5">
      <div className="min-w-0 flex-1 basis-56 text-sm">
        {label === "group"
          ? <><p className="font-medium text-slate-900">{group.name}</p><p className="text-xs text-slate-500"><Today group={group} /></p></>
          : <><a href={posting.path} target="_blank" rel="noreferrer" className="font-medium text-slate-900 hover:text-[#bd1e49]">{posting.title}</a><p className="text-xs text-slate-500">{facts(posting)}</p></>}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Button size="sm" variant={opened ? "outline" : "default"} onClick={copyAndOpen}><Copy className="mr-1 h-4 w-4" />{opened ? "Chép lại" : "Chép và mở group"}</Button>
        {opened && <Button size="sm" disabled={actions.mark.isPending} onClick={() => mark("posted")}>Đã đăng</Button>}
        <Button size="sm" variant="ghost" disabled={actions.mark.isPending} onClick={() => mark("skipped")}>Bỏ qua</Button>
      </div>
    </li>
  );
}

// ── Groups ───────────────────────────────────────────────────────────────────
function useTargets() {
  const meta = useMeta();
  const functions = useJobFunctions();
  const provinces = meta.data?.provinces ?? [];
  const fields = functions.data?.groups ?? [];
  const names = (g: GroupDraft) => [
    g.provinceIds.length ? g.provinceIds.map((id) => provinces.find((p) => p.id === id)?.name).filter(Boolean).join(", ") : "Toàn quốc",
    g.areaKeywords.length ? `chỉ tin có nhắc ${g.areaKeywords.join(", ")}` : null,
    g.functionIds.length ? g.functionIds.map((id) => fields.find((f) => f.id === id)?.label).filter(Boolean).join(", ") : "mọi ngành",
    g.kinds.length === 1 ? (g.kinds[0] === "internship" ? "chỉ tin thực tập" : "chỉ tin việc làm") : null,
  ].filter(Boolean).join(" · ");
  return { provinces, fields, names, ready: !!meta.data && !!functions.data, error: meta.error ?? functions.error };
}

function GroupsTab() {
  const groups = useSocialGroups();
  const targets = useTargets();
  const [editing, setEditing] = useState<SocialGroup | null>(null);
  if (groups.isLoading || (!targets.ready && !targets.error)) return <Spinner />;
  if (!groups.data || !targets.ready) return <ErrorNote error={groups.error ?? targets.error} onRetry={() => groups.refetch()} />;
  return (
    <div className="space-y-5">
      <AddGroups targets={targets} />
      {groups.data.length > 0 && (
        <section className={card}>
          <h2 className="border-b border-slate-100 px-4 py-3 font-bold text-slate-900">{groups.data.length} group</h2>
          <ul className="divide-y divide-slate-100">
            {groups.data.map((g) => (
              <li key={g.id} className={`flex flex-wrap items-center justify-between gap-2 px-4 py-3 ${g.active ? "" : "opacity-60"}`}>
                <div className="min-w-0 flex-1 basis-56">
                  <a href={g.url} target="_blank" rel="noreferrer" className="font-medium text-slate-900 hover:text-[#bd1e49]">{g.name}</a>
                  <p className="text-sm text-slate-600">{targets.names(g)} · tối đa {g.dailyLimit} bài/ngày{g.active ? "" : " · đang tắt"}</p>
                </div>
                <Button size="sm" variant="outline" onClick={() => setEditing(g)}><Pencil className="mr-1 h-4 w-4" />Sửa</Button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {editing && <EditGroup key={editing.id} group={editing} targets={targets} onClose={() => setEditing(null)} />}
    </div>
  );
}

function AddGroups({ targets }: { targets: ReturnType<typeof useTargets> }) {
  const { addGroups } = useSocialActions();
  const { toast } = useToast();
  const [text, setText] = useState("");
  const { groups, unreadable } = useMemo(() => parseGroupList(text, targets.provinces, targets.fields), [text, targets.provinces, targets.fields]);
  return (
    <section className={`${card} p-4`}>
      <label htmlFor="group-list" className="font-bold text-slate-900">Thêm nhiều group một lần</label>
      <p className="mb-2 text-sm text-slate-600">Mỗi dòng một group, gồm tên và link. Tỉnh thành, ngành nghề được đoán từ tên, bạn sửa lại được sau khi thêm.</p>
      <textarea id="group-list" rows={5} className={inputClass} value={text} onChange={(e) => setText(e.target.value)}
        placeholder={"Việc làm Hà Nội - https://www.facebook.com/groups/...\nViệc làm Bình Dương - https://www.facebook.com/groups/..."} />
      {groups.length > 0 && (
        <ul className="mt-3 max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200" data-testid="group-preview">
          {groups.map((g) => <li key={g.url} className="px-3 py-2 text-sm"><span className="font-medium text-slate-900">{g.name}</span><span className="block text-slate-600">{targets.names(g)}</span></li>)}
        </ul>
      )}
      {unreadable.length > 0 && <p className="mt-2 text-sm text-amber-700">Chưa thấy link group ở: {unreadable.slice(0, 3).join("; ")}{unreadable.length > 3 ? ` và ${unreadable.length - 3} dòng khác` : ""}</p>}
      <div className="mt-3 flex justify-end">
        <Button disabled={!groups.length || groups.length > 300 || addGroups.isPending} onClick={() => addGroups.mutate(groups, {
          onSuccess: (r) => { setText(""); toast({ title: `Đã thêm ${r.added} group`, description: r.existing ? `${r.existing} group đã có sẵn trong danh sách.` : undefined }); },
          onError: (e) => toast({ title: "Chưa thêm được", description: e.message, variant: "destructive" }),
        })}>{groups.length > 300 ? "Tối đa 300 group mỗi lần" : `Thêm ${groups.length || ""} group`}</Button>
      </div>
    </section>
  );
}

function Choices({ legend, hint, options, value, onChange }: { legend: string; hint: string; options: { id: number; label: string }[]; value: number[]; onChange: (v: number[]) => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-medium text-slate-900">{legend}</legend>
      <p className="mb-1.5 text-xs text-slate-500">{value.length ? `Đã chọn ${value.length}` : hint}</p>
      <div className="grid max-h-40 grid-cols-1 gap-x-3 overflow-y-auto rounded-lg border border-slate-200 p-2 sm:grid-cols-2">
        {options.map((o) => (
          <label key={o.id} className="flex items-center gap-2 py-1 text-sm text-slate-700">
            <input type="checkbox" className="h-4 w-4 accent-[#bd1e49]" checked={value.includes(o.id)} onChange={(e) => onChange(e.target.checked ? [...value, o.id] : value.filter((v) => v !== o.id))} />{o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function EditGroup({ group, targets, onClose }: { group: SocialGroup; targets: ReturnType<typeof useTargets>; onClose: () => void }) {
  const { saveGroup } = useSocialActions();
  const { toast } = useToast();
  const [g, setG] = useState(group);
  const [areas, setAreas] = useState(group.areaKeywords.join(", "));
  const set = (patch: Partial<SocialGroup>) => setG((v) => ({ ...v, ...patch }));
  const save = () => saveGroup.mutate({ id: g.id, name: g.name, url: g.url, provinceIds: g.provinceIds, functionIds: g.functionIds, kinds: g.kinds, dailyLimit: g.dailyLimit, active: g.active, areaKeywords: areas.split(",").map((s) => s.trim()).filter(Boolean) }, {
    onSuccess: () => { toast({ title: "Đã lưu group" }); onClose(); },
    onError: (e) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }),
  });
  const field = "mb-1 block text-sm font-medium text-slate-900";
  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[90vh] max-w-xl overflow-y-auto">
        <DialogHeader><DialogTitle>Sửa group</DialogTitle><DialogDescription>Tin khớp tất cả điều kiện dưới đây sẽ vào hàng chờ của group.</DialogDescription></DialogHeader>
        <div className="space-y-4">
          <label className="block"><span className={field}>Tên group</span><input className={inputClass} value={g.name} onChange={(e) => set({ name: e.target.value })} /></label>
          <label className="block"><span className={field}>Link group</span><input className={inputClass} value={g.url} onChange={(e) => set({ url: e.target.value })} /></label>
          <Choices legend="Tỉnh thành" hint="Chưa chọn: nhận tin toàn quốc" options={targets.provinces.map((p) => ({ id: p.id, label: p.name }))} value={g.provinceIds} onChange={(provinceIds) => set({ provinceIds })} />
          <label className="block"><span className={field}>Chỉ nhận tin có nhắc đến khu vực</span><input className={inputClass} value={areas} onChange={(e) => setAreas(e.target.value)} placeholder="Ví dụ: Vũng Tàu, Bà Rịa" />
            <span className="mt-1 block text-xs text-slate-500">Dùng cho group của tỉnh cũ đã sáp nhập hoặc một huyện. Cách nhau bằng dấu phẩy, để trống nếu không cần.</span></label>
          <Choices legend="Ngành nghề" hint="Chưa chọn: nhận mọi ngành" options={targets.fields.map((f) => ({ id: f.id, label: f.label }))} value={g.functionIds} onChange={(functionIds) => set({ functionIds })} />
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><span className={field}>Loại tin</span>
              <select className={inputClass} value={g.kinds.length === 1 ? g.kinds[0] : ""} onChange={(e) => set({ kinds: e.target.value ? [e.target.value as "job" | "internship"] : [] })}>
                <option value="">Việc làm và thực tập</option><option value="job">Chỉ việc làm</option><option value="internship">Chỉ thực tập</option>
              </select></label>
            <label className="block"><span className={field}>Số bài tối đa mỗi ngày</span><input type="number" min={1} max={50} className={inputClass} value={g.dailyLimit} onChange={(e) => set({ dailyLimit: Number(e.target.value) })} /></label>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" className="h-4 w-4 accent-[#bd1e49]" checked={g.active} onChange={(e) => set({ active: e.target.checked })} />Đưa tin vào hàng chờ của group này</label>
        </div>
        <DialogFooter><Button variant="ghost" onClick={onClose}>Hủy</Button><Button disabled={saveGroup.isPending} onClick={save}>Lưu</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────
function PageTab() {
  const board = usePageBoard();
  if (board.isLoading) return <Spinner />;
  if (!board.data) return <ErrorNote error={board.error} onRetry={() => board.refetch()} />;
  return (
    <div className="space-y-5">
      <Connection board={board.data} />
      <AiStatus board={board.data} />
      <details className="group">
        <summary className="flex cursor-pointer list-none items-center gap-1 text-sm font-medium text-slate-700 hover:text-slate-900">Cài đặt soạn bài và lịch đăng<ChevronDown className="h-4 w-4 transition-transform group-open:rotate-180" /></summary>
        <div className="mt-3"><PageSettingsForm key={JSON.stringify(board.data.settings)} settings={board.data.settings} aiConfigured={board.data.aiConfigured} /></div>
      </details>
      <PagePostings board={board.data} />
    </div>
  );
}

function Connection({ board }: { board: PageBoard }) {
  const { testPage } = useSocialActions();
  if (!board.configured) return (
    <section className={`${card} p-4 text-sm text-slate-700`}>
      <h2 className="mb-2 font-bold text-slate-900">Kết nối Fanpage</h2>
      <ol className="list-decimal space-y-1.5 pl-5">
        <li>Vào <a className="font-medium text-[#bd1e49] hover:underline" href="https://developers.facebook.com/apps" target="_blank" rel="noreferrer">Meta for Developers</a>, tạo ứng dụng bằng tài khoản đang quản trị Fanpage và chuyển ứng dụng sang chế độ Live. Ở chế độ phát triển, bài đăng chỉ bạn nhìn thấy.</li>
        <li>Cấp quyền <code>pages_manage_posts</code>, <code>pages_read_engagement</code>, <code>pages_show_list</code> và lấy mã truy cập dài hạn của Fanpage.</li>
        <li>Trên máy chủ, thêm hai biến môi trường <code>FACEBOOK_PAGE_ID</code> và <code>FACEBOOK_PAGE_ACCESS_TOKEN</code>, rồi triển khai lại.</li>
      </ol>
      <p className="mt-2">Hàng chờ đăng group dùng được ngay, không cần bước này.</p>
    </section>
  );
  return (
    <section className={`${card} flex flex-wrap items-center justify-between gap-3 p-4 text-sm`}>
      <div className="min-w-0 flex-1">
        <h2 className="font-bold text-slate-900">Kết nối Fanpage</h2>
        {testPage.data ? <p className="text-emerald-700">Kết nối tốt: {testPage.data.name}</p>
          : testPage.error || board.settings.lastError ? <p className="text-red-700">{testPage.error?.message ?? `Facebook báo lỗi: ${board.settings.lastError}${board.settings.pagePaused ? " Các bài đã xếp lịch đang tạm dừng cho tới khi kết nối lại." : ""}`}</p>
          : <p className="text-slate-600">Đã khai báo mã Fanpage trên máy chủ.</p>}
      </div>
      <Button size="sm" variant="outline" disabled={testPage.isPending} onClick={() => testPage.mutate()}>{testPage.isPending ? "Đang kiểm tra…" : "Kiểm tra kết nối"}</Button>
    </section>
  );
}

function AiStatus({ board }: { board: PageBoard }) {
  if (board.aiConfigured && !board.settings.aiError) return null;
  return (
    <section className={`${card} p-4 text-sm`}>
      <h2 className="font-bold text-slate-900">AI soạn bài</h2>
      {board.aiConfigured ? <p className="text-red-700">{board.settings.aiError}</p> : (
        <p className="mt-1 text-slate-700">Mỗi tin đã có 3 mẫu ghép từ nội dung tin. Muốn AI viết tự nhiên hơn mà không mất phí, hãy tạo khóa Gemini tại <a className="font-medium text-[#bd1e49] hover:underline" href="https://aistudio.google.com/apikey" target="_blank" rel="noreferrer">Google AI Studio</a> (không bật thanh toán), thêm biến môi trường <code>GEMINI_API_KEY</code> trên máy chủ rồi triển khai lại.</p>
      )}
    </section>
  );
}

function PageSettingsForm({ settings, aiConfigured }: { settings: PageSettings; aiConfigured: boolean }) {
  const { savePage } = useSocialActions();
  const { toast } = useToast();
  const [s, setS] = useState<PageSettings>({ autoDraft: settings.autoDraft, pageDailyLimit: settings.pageDailyLimit, pageGapMinutes: settings.pageGapMinutes, footer: settings.footer });
  const set = (patch: Partial<PageSettings>) => setS((v) => ({ ...v, ...patch }));
  return (
    <section className={`${card} space-y-4 p-4`}>
      <label className={`flex items-start gap-2 ${aiConfigured ? "" : "opacity-60"}`}>
        <input type="checkbox" className="mt-1 h-4 w-4 accent-[#bd1e49]" disabled={!aiConfigured} checked={s.autoDraft} onChange={(e) => set({ autoDraft: e.target.checked })} />
        <span><span className="font-bold text-slate-900">AI viết sẵn 3 mẫu cho tin mới</span><span className="block text-sm text-slate-600">Viết cho tin được duyệt trong 3 ngày gần nhất. Bài chỉ lên Fanpage sau khi bạn chọn mẫu.</span></span>
      </label>
      <p className="text-sm text-slate-600">Bài đã xếp lịch được đăng lần lượt từ 7 giờ đến 22 giờ, theo hai giới hạn dưới đây.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-slate-900">Tối đa mỗi ngày<input type="number" min={1} max={50} className={`${inputClass} mt-1`} value={s.pageDailyLimit} onChange={(e) => set({ pageDailyLimit: Number(e.target.value) })} /></label>
        <label className="block text-sm font-medium text-slate-900">Cách nhau ít nhất (phút)<input type="number" min={5} max={1440} className={`${inputClass} mt-1`} value={s.pageGapMinutes} onChange={(e) => set({ pageGapMinutes: Number(e.target.value) })} /></label>
      </div>
      <label className="block text-sm font-medium text-slate-900">Dòng thêm cuối mỗi bài (cả Fanpage và group)<textarea rows={2} maxLength={500} className={`${inputClass} mt-1`} value={s.footer ?? ""} onChange={(e) => set({ footer: e.target.value })} placeholder="Ví dụ: Hotline tư vấn, link Zalo…" /></label>
      <div className="flex justify-end"><Button disabled={savePage.isPending} onClick={() => savePage.mutate({ ...s, footer: s.footer?.trim() || null }, {
        onSuccess: () => toast({ title: "Đã lưu cài đặt" }), onError: (e) => toast({ title: "Chưa lưu được", description: e.message, variant: "destructive" }),
      })}>Lưu cài đặt</Button></div>
    </section>
  );
}

function PagePostings({ board }: { board: PageBoard }) {
  const { unqueue } = useSocialActions();
  const { toast } = useToast();
  const [open, setOpen] = useState<PagePosting | null>(null);
  if (!board.postings.length) return <Empty title="Chưa có tin nào để đăng" hint="Tin của doanh nghiệp và trường được duyệt trong 21 ngày gần nhất sẽ hiện ở đây." />;
  return (
    <section className={card}>
      <h2 className="border-b border-slate-100 px-4 py-3 font-bold text-slate-900">Tin gần đây</h2>
      <ul className="divide-y divide-slate-100">
        {board.postings.map((p) => (
          <li key={p.publicId} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
            <div className="min-w-0 flex-1 basis-56 text-sm">
              <a href={p.path} target="_blank" rel="noreferrer" className="font-medium text-slate-900 hover:text-[#bd1e49]">{p.title}</a>
              <p className="text-slate-600">{facts(p)}</p>
              {p.status === "failed" && <p className="text-red-700">{p.error}</p>}
            </div>
            {p.status === "posted" ? <a href={p.url ?? undefined} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline"><Facebook className="h-4 w-4" />Đã đăng {p.sharedAt ? formatDateTime(p.sharedAt) : ""}</a>
              : p.status === "publishing" ? <span className="text-sm text-slate-500">Đang đăng…</span>
              : p.status === "queued" ? (
                <div className="flex items-center gap-1 text-sm text-slate-700">Đang chờ tới lượt
                  <Button size="sm" variant="ghost" disabled={unqueue.isPending} onClick={() => unqueue.mutate(p.publicId, { onError: (e) => toast({ title: "Chưa hủy được", description: e.message, variant: "destructive" }) })}>Hủy lịch</Button>
                </div>
              ) : <Button size="sm" variant="outline" onClick={() => setOpen(p)}>{p.drafts ? <Sparkles className="mr-1 h-4 w-4" /> : <Pencil className="mr-1 h-4 w-4" />}{p.drafts ? "Chọn mẫu AI viết" : "Chọn mẫu"}</Button>}
          </li>
        ))}
      </ul>
      {open && <PagePostPicker posting={open} pageReady={board.configured} onClose={() => setOpen(null)} />}
    </section>
  );
}

// ── Results ──────────────────────────────────────────────────────────────────
function StatsTab() {
  const stats = useShareStats();
  if (stats.isLoading) return <Spinner />;
  if (!stats.data) return <ErrorNote error={stats.error} onRetry={() => stats.refetch()} />;
  return (
    <section className={card}>
      <h2 className="px-4 pt-3 font-bold text-slate-900">30 ngày gần nhất</h2>
      <p className="px-4 pb-3 text-sm text-slate-600">Tính theo link riêng của từng nơi đăng. Ứng viên mở link rồi nộp hồ sơ trong cùng lần truy cập thì được tính cho nơi đó.</p>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[480px] text-sm">
          <thead className="border-y border-slate-200 bg-slate-50 text-left text-xs text-slate-500"><tr><th className="px-4 py-2.5">Nơi đăng</th><th className="px-3 py-2.5 text-right">Bài đăng</th><th className="px-3 py-2.5 text-right">Lượt mở tin</th><th className="px-4 py-2.5 text-right">Hồ sơ ứng tuyển</th></tr></thead>
          <tbody className="divide-y divide-slate-100 tabular-nums">
            {stats.data.map((s) => <tr key={s.source}><td className="px-4 py-2.5 font-medium text-slate-900">{s.name}</td><td className="px-3 py-2.5 text-right">{s.posts}</td><td className="px-3 py-2.5 text-right">{s.visits}</td><td className="px-4 py-2.5 text-right">{s.applications}</td></tr>)}
          </tbody>
        </table>
      </div>
    </section>
  );
}
