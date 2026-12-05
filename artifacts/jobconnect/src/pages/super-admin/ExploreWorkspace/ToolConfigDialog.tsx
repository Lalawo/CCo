import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Check, ExternalLink, Info, Save, X } from "lucide-react";
import type { ExploreToolConfig } from "./explore-workspace-state";
import { previewToolDescription, previewToolHelpText, TOOL_META, validateTool } from "./explore-workspace-state";
import { Link } from "wouter";

type Props = {
  tool: ExploreToolConfig;
  onClose: () => void;
  onSave: (tool: ExploreToolConfig) => void;
};

const fieldClass = "mt-1.5 w-full rounded-xl border border-[#dce7e2] bg-[#fffefa] px-3.5 py-2.5 text-sm text-[#183335] outline-none transition focus:border-[#167e73] focus:ring-2 focus:ring-[#167e73]/10";
const labelClass = "block text-xs font-bold text-[#435a59]";

export default function ToolConfigDialog({ tool, onClose, onSave }: Props) {
  const [draft, setDraft] = useState<ExploreToolConfig>(() => ({
    ...tool,
    description: previewToolDescription(tool),
    helpText: previewToolHelpText(tool),
  }));
  const [submitted, setSubmitted] = useState(false);
  const dialogRef = useRef<HTMLElement>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const issues = useMemo(() => validateTool(draft), [draft]);
  const update = <K extends keyof ExploreToolConfig>(key: K, value: ExploreToolConfig[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const firstField = dialogRef.current?.querySelector<HTMLElement>("input:not([type=checkbox]), textarea, select");
    firstField?.focus();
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
      <section ref={dialogRef} tabIndex={-1} role="dialog" aria-modal="true" aria-labelledby="tool-editor-title" className="max-h-[94dvh] w-full max-w-2xl overflow-y-auto rounded-t-[26px] border border-[#dce7e2] bg-[#f8faf6] shadow-[0_24px_80px_-24px_rgba(13,42,38,.38)] sm:rounded-[26px]" data-testid="dialog-tool-editor">
        <header className="sticky top-0 z-10 flex items-start justify-between gap-4 border-b border-[#e2ebe6] bg-[#f8faf6]/95 px-5 py-4 backdrop-blur sm:px-7">
          <div>
            <p className="text-[10px] font-extrabold uppercase tracking-[.18em] text-[#167e73]">Thiết lập bản xem trước</p>
            <h2 id="tool-editor-title" className="mt-1 font-display text-xl font-extrabold tracking-tight text-[#183335]">Chỉnh công cụ</h2>
            <p className="mt-1 text-xs text-[#647777]">Thay đổi được lưu trên trình duyệt này, không đổi trang công khai.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-xl p-2 text-[#647777] hover:bg-[#eaf1ed]" data-testid="button-close-tool-editor"><X className="h-4 w-4" /></button>
        </header>
        <form onSubmit={(event) => { event.preventDefault(); setSubmitted(true); if (!issues.length) onSave(draft); }} className="grid gap-6 p-5 sm:p-7 md:grid-cols-[1.2fr_.8fr]">
          <div className="space-y-4">
            <label className={labelClass}>Tên hiển thị
              <input value={draft.title} onChange={(event) => update("title", event.target.value)} maxLength={70} className={fieldClass} data-testid={`input-tool-title-${tool.id}`} />
            </label>
            <label className={labelClass}>Mô tả
              <textarea value={draft.description} onChange={(event) => update("description", event.target.value)} maxLength={240} rows={3} className={`${fieldClass} resize-y leading-5`} data-testid={`input-tool-description-${tool.id}`} />
            </label>
            <label className={labelClass}>Hướng dẫn ngắn
              <textarea value={draft.helpText} onChange={(event) => update("helpText", event.target.value)} maxLength={240} rows={3} className={`${fieldClass} resize-y leading-5`} data-testid={`input-tool-help-${tool.id}`} />
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className={labelClass}>Thứ tự hiển thị
                <select value={draft.order} onChange={(event) => update("order", Number(event.target.value))} className={fieldClass} data-testid={`select-tool-order-${tool.id}`}>
                  {[1, 2, 3, 4].map((order) => <option key={order} value={order}>{order} · vị trí</option>)}
                </select>
              </label>
              <label className={labelClass}>Số mục đối chiếu
                <select value={draft.compareLimit} onChange={(event) => update("compareLimit", Number(event.target.value))} className={fieldClass} data-testid={`select-tool-limit-${tool.id}`}>
                  {[1, 2, 3].map((limit) => <option key={limit} value={limit}>{limit} mục</option>)}
                </select>
              </label>
            </div>
            <label className={labelClass}>Nguồn hiển thị mặc định
              <select value={draft.source} onChange={(event) => update("source", event.target.value as ExploreToolConfig["source"])} className={fieldClass} data-testid={`select-tool-source-${tool.id}`}>
                <option value="catalog">Danh mục hiện có</option>
                <option value="catalog-and-guides">Danh mục và hướng dẫn</option>
              </select>
            </label>
            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#ead8c9] bg-[#fff8f2] p-3.5 text-sm" data-testid={`label-tool-availability-${tool.id}`}>
              <input type="checkbox" checked={draft.available} onChange={(event) => update("available", event.target.checked)} className="mt-0.5 h-4 w-4 accent-[#167e73]" data-testid={`checkbox-tool-available-${tool.id}`} />
              <span><span className="block font-bold text-[#3c5552]">Hiện trong bản xem trước</span><span className="mt-1 block text-xs leading-5 text-[#7b7770]">Đây chỉ là trạng thái minh họa cục bộ, không thay đổi khả năng truy cập trang công khai.</span></span>
            </label>
          </div>
          <aside className="space-y-3">
            <div className="rounded-2xl border border-[#dce7e2] bg-[#eaf3ee] p-4">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#167e73]"><Info className="h-4 w-4" /> Nguồn thật của trang</div>
              <p className="mt-2 text-sm font-bold text-[#234441]">{TOOL_META[tool.id].sourceLabel}</p>
              <ul className="mt-3 space-y-2">{TOOL_META[tool.id].capabilities.map((item) => <li key={item} className="flex gap-2 text-xs leading-5 text-[#536966]"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#167e73]" />{item}</li>)}</ul>
            </div>
            <div className="rounded-2xl border border-[#e6e9db] bg-[#fffefa] p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-[#7b8b87]">Kiểm tra cấu hình</p>
              {issues.length === 0
                ? <p className="mt-2 flex items-center gap-2 text-xs font-bold text-[#37755f]"><Check className="h-3.5 w-3.5" />Tên, mô tả, thứ tự và giới hạn hợp lệ</p>
                : <div className="mt-2 space-y-1 text-xs text-[#a0493b]">{issues.map((issue) => <p key={issue} className="flex gap-2"><AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />{issue}</p>)}</div>}
              <div className="mt-3 border-t border-[#edf0e8] pt-3">
                <p className="text-[10px] font-bold text-[#72857d]">Lưu ý độ phủ từ trang hiện tại</p>
                <ul className="mt-2 space-y-1.5">{TOOL_META[tool.id].coverage.filter((item) => item.state !== "Có").map((item) => <li key={item.label} className="text-[10px] leading-4 text-[#7e8176]"><span className="font-bold text-[#9b7545]">{item.state} · {item.label}.</span> {item.note}</li>)}</ul>
              </div>
            </div>
            <div className="rounded-2xl border border-[#dce7e2] bg-white p-4">
              <p className="text-[10px] font-extrabold uppercase tracking-[.14em] text-[#7b8b87]">Trang hiện tại</p>
              <p className="mt-2 break-all font-mono text-xs text-[#42605c]">{TOOL_META[tool.id].path}</p>
              <Link href={TOOL_META[tool.id].path} target="_blank" className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#167e73] hover:underline" data-testid={`link-open-public-${tool.id}`}>Mở trang công khai <ExternalLink className="h-3.5 w-3.5" /></Link>
            </div>
            <div className="rounded-xl border border-[#dfe9e3] bg-white px-3.5 py-3 text-xs leading-5 text-[#697c78]">Tên, mô tả và trạng thái sửa ở đây là bản nháp trình bày, không ghi lên cấu hình máy chủ.</div>
          </aside>
          {submitted && issues.length > 0 && <div role="alert" className="rounded-xl border border-[#efd3c8] bg-[#fff5ef] p-3 text-xs leading-5 text-[#94543f] md:col-span-2">{issues.map((issue) => <p key={issue}>{issue}</p>)}</div>}
          <footer className="flex flex-col-reverse gap-2 border-t border-[#e2ebe6] pt-4 sm:flex-row sm:justify-end md:col-span-2">
            <button type="button" onClick={onClose} className="rounded-xl border border-[#dce7e2] bg-white px-4 py-2.5 text-sm font-bold text-[#566b68] hover:bg-[#f4f8f5]" data-testid="button-cancel-tool-edit">Hủy</button>
            <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#167e73] px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#116c63]" data-testid={`button-save-tool-${tool.id}`}><Save className="h-4 w-4" />Lưu bản xem trước</button>
          </footer>
        </form>
      </section>
    </div>,
    document.body,
  );
}