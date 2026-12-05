import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Save, Trash2, X } from "lucide-react";
import type { ExploreToolId, Guide } from "./explore-workspace-state";
import { isValidGuide, TOOL_META } from "./explore-workspace-state";

type Props = { guide: Guide | null; initialTool: ExploreToolId; onClose: () => void; onSave: (guide: Guide) => void; onDelete?: (guide: Guide) => void };
const inputClass = "mt-1.5 w-full rounded-xl border border-[#dce7e2] bg-[#fffefa] px-3.5 py-2.5 text-sm text-[#183335] outline-none focus:border-[#167e73] focus:ring-2 focus:ring-[#167e73]/10";

export default function GuideEditorDialog({ guide, initialTool, onClose, onSave, onDelete }: Props) {
  const [draft, setDraft] = useState<Guide>(guide ?? { id: `guide-${Date.now()}`, tool: initialTool, title: "", summary: "", body: "" });
  const [error, setError] = useState("");
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const change = (key: keyof Guide, value: string) => setDraft((current) => ({ ...current, [key]: value }));
  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    dialogRef.current?.querySelector<HTMLElement>("input, textarea, select")?.focus();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])'));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previousFocus?.focus();
    };
  }, []);
  return createPortal(
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-[#102b2a]/45 p-0 backdrop-blur-[3px] sm:items-center sm:p-5" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="guide-editor-title" className="max-h-[94dvh] w-full max-w-xl overflow-y-auto rounded-t-[26px] border border-[#dce7e2] bg-[#f8faf6] shadow-[0_24px_80px_-24px_rgba(13,42,38,.38)] sm:rounded-[26px]" data-testid="dialog-guide-editor">
        <header className="flex items-start justify-between gap-4 border-b border-[#e2ebe6] px-5 py-4 sm:px-7">
          <div><p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#167e73]">Thư viện trợ giúp cục bộ</p><h2 id="guide-editor-title" className="mt-1 font-display text-xl font-extrabold tracking-tight text-[#183335]">{guide ? "Sửa hướng dẫn" : "Viết hướng dẫn"}</h2></div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-xl p-2 text-[#647777] hover:bg-[#eaf1ed]" data-testid="button-close-guide-editor"><X className="h-4 w-4" /></button>
        </header>
        <form className="space-y-4 p-5 sm:p-7" onSubmit={(event) => { event.preventDefault(); if (!isValidGuide(draft)) { setError("Kiểm tra tiêu đề, nội dung và giới hạn ký tự trước khi lưu."); return; } onSave(draft); }}>
          <label className="block text-xs font-bold text-[#435a59]">Công cụ
            <select value={draft.tool} onChange={(event) => change("tool", event.target.value as ExploreToolId)} className={inputClass} data-testid="select-guide-tool">{Object.values(TOOL_META).map((meta) => <option key={meta.path} value={meta.path === "/so-sanh/truong-hoc" ? "schools" : meta.path === "/so-sanh/nganh" ? "majors" : meta.path === "/so-sanh/chuong-trinh" ? "programs" : "map"}>{meta.sourceLabel === "Danh mục trường" ? "So sánh trường" : meta.path === "/so-sanh/nganh" ? "So sánh ngành" : meta.path === "/so-sanh/chuong-trinh" ? "So sánh chương trình" : "Bản đồ trường"}</option>)}</select>
          </label>
          <label className="block text-xs font-bold text-[#435a59]">Tiêu đề
            <input value={draft.title} maxLength={100} onChange={(event) => change("title", event.target.value)} className={inputClass} data-testid="input-guide-title" />
          </label>
          <label className="block text-xs font-bold text-[#435a59]">Tóm tắt
            <input value={draft.summary} maxLength={240} onChange={(event) => change("summary", event.target.value)} className={inputClass} data-testid="input-guide-summary" />
          </label>
          <label className="block text-xs font-bold text-[#435a59]">Nội dung
            <textarea value={draft.body} maxLength={1500} rows={7} onChange={(event) => change("body", event.target.value)} className={`${inputClass} resize-y leading-6`} data-testid="input-guide-body" />
          </label>
          <div className="flex items-start gap-2 rounded-xl border border-[#dce7e2] bg-[#edf4ef] p-3 text-xs leading-5 text-[#5c716b]"><BookOpen className="mt-0.5 h-4 w-4 shrink-0 text-[#167e73]" />Nội dung gợi ý do người biên tập viết; không phải thông báo tuyển sinh hay thông tin xác minh của trường.</div>
          {error && <p role="alert" className="text-xs font-semibold text-[#a0493b]">{error}</p>}
          <footer className="flex flex-col-reverse gap-2 border-t border-[#e2ebe6] pt-4 sm:flex-row sm:items-center sm:justify-between">
            {guide && onDelete ? <button type="button" onClick={() => onDelete(draft)} className="inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold text-[#a24f42] hover:bg-[#fff0eb]" data-testid={`button-delete-guide-${guide.id}`}><Trash2 className="h-4 w-4" />Xóa hướng dẫn</button> : <span />}
            <div className="flex flex-col-reverse gap-2 sm:flex-row">
              <button type="button" onClick={onClose} className="rounded-xl border border-[#dce7e2] bg-white px-4 py-2.5 text-sm font-bold text-[#566b68] hover:bg-[#f4f8f5]" data-testid="button-cancel-guide-edit">Hủy</button>
              <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#167e73] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#116c63]" data-testid="button-save-guide"><Save className="h-4 w-4" />Lưu hướng dẫn</button>
            </div>
          </footer>
        </form>
      </section>
    </div>,
    document.body,
  );
}