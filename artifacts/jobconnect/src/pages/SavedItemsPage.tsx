import { Link } from "wouter";
import { ArrowRight, Bookmark, BriefcaseBusiness, Building2, GraduationCap, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import PublicLayout from "@/components/layout/PublicLayout";
import { useSavedItems, type SavedItem, type SavedItemKind } from "@/hooks/use-saved-items";

const KIND_LABELS: Record<SavedItemKind, string> = {
  job: "Việc làm",
  internship: "Thực tập",
  school: "Trường học",
  company: "Doanh nghiệp",
};

function ItemIcon({ kind }: { kind: SavedItemKind }) {
  if (kind === "job") return <BriefcaseBusiness className="h-5 w-5" />;
  if (kind === "internship") return <GraduationCap className="h-5 w-5" />;
  if (kind === "company") return <Building2 className="h-5 w-5" />;
  return <GraduationCap className="h-5 w-5" />;
}

function SavedItemCard({ item, onRemove }: { item: SavedItem; onRemove: () => void }) {
  return (
    <article data-testid={`card-saved-item-${item.kind}-${item.id}`} className="flex flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
        <ItemIcon kind={item.kind} />
      </div>
      <div className="min-w-0 flex-1">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">{KIND_LABELS[item.kind]}</span>
        <h2 className="mt-1 truncate font-bold text-slate-900">{item.title}</h2>
        {item.subtitle && <p className="mt-1 truncate text-sm text-slate-500">{item.subtitle}</p>}
      </div>
      <div className="flex shrink-0 items-center gap-2">
        <Button variant="outline" size="sm" asChild className="rounded-xl">
          <Link href={item.href} data-testid={`link-saved-item-${item.kind}-${item.id}`}>
            Xem chi tiết <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={`Xóa ${item.title} khỏi danh sách đã lưu`}
          data-testid={`button-remove-saved-item-${item.kind}-${item.id}`}
          onClick={onRemove}
          className="text-slate-500 hover:bg-red-50 hover:text-red-700"
        >
          <Trash2 className="h-4 w-4" />
        </Button>
      </div>
    </article>
  );
}

export default function SavedItemsPage() {
  const { items, remove, clear } = useSavedItems();

  return (
    <PublicLayout>
      <main className="min-h-[60vh] bg-slate-50">
        <section className="border-b border-slate-200 bg-white">
          <div className="container mx-auto px-4 py-10">
            <p className="mb-3 text-sm font-semibold uppercase tracking-[0.15em] text-red-600">CareerConnect</p>
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">Đã lưu</h1>
                <p className="mt-3 max-w-2xl text-slate-600">Danh sách cơ hội và hồ sơ công khai bạn đã đánh dấu trên thiết bị này.</p>
              </div>
              {items.length > 0 && (
                <Button
                  type="button"
                  variant="outline"
                  data-testid="button-clear-saved-items"
                  onClick={clear}
                  className="rounded-xl border-slate-300 text-slate-700 hover:border-red-200 hover:text-red-700"
                >
                  <Trash2 className="mr-2 h-4 w-4" /> Xóa tất cả
                </Button>
              )}
            </div>
            <p className="mt-4 inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600">
              <Bookmark className="h-4 w-4 text-red-600" />
              Chỉ lưu trên thiết bị này; không đồng bộ với tài khoản CareerConnect.
            </p>
          </div>
        </section>

        <section className="container mx-auto px-4 py-9" aria-live="polite">
          {items.length === 0 ? (
            <div data-testid="status-saved-items-empty" className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center">
              <Bookmark className="mx-auto mb-4 h-10 w-10 text-slate-300" />
              <h2 className="text-xl font-bold text-slate-900">Chưa có mục nào được lưu trên thiết bị này</h2>
              <p className="mx-auto mt-2 max-w-lg text-sm leading-6 text-slate-600">Khi bạn đánh dấu việc làm trên danh sách hoặc trang chi tiết, mục đó sẽ xuất hiện ở đây. Danh sách này không đại diện cho dữ liệu lưu ở tài khoản.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Button asChild className="rounded-xl bg-[#c51e4b] text-white hover:bg-[#a91840]">
                  <Link href="/viec-lam">Khám phá việc làm</Link>
                </Button>
                <Button asChild variant="outline" className="rounded-xl">
                  <Link href="/thuc-tap">Khám phá thực tập</Link>
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="mb-4 text-sm text-slate-500"><span className="font-semibold text-slate-800">{items.length}</span> mục được lưu trên thiết bị này</p>
              {items.map(item => (
                <SavedItemCard
                  key={`${item.kind}:${item.id}`}
                  item={item}
                  onRemove={() => remove(item.kind, item.id)}
                />
              ))}
            </div>
          )}
        </section>
      </main>
    </PublicLayout>
  );
}