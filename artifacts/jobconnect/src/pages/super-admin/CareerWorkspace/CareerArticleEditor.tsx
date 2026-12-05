import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { CAREER_SECTIONS, type CareerSection } from "@/data/career-library";
import type { CareerEdition } from "./career-workspace-domain";

type ArticleDraft = Pick<CareerEdition, "title" | "summary" | "body" | "section" | "audience" | "tags" | "editor" | "scheduledFor" | "lastChecked">;
type Props = { article?: CareerEdition; onClose: () => void; onSave: (draft: ArticleDraft) => void };
const blankDraft: ArticleDraft = {
  title: "", summary: "", body: "", section: "self", audience: "Học sinh THPT",
  tags: [], editor: "Lan Nguyễn", scheduledFor: "", lastChecked: new Date().toISOString().slice(0, 10),
};

export default function CareerArticleEditor({ article, onClose, onSave }: Props) {
  const [draft, setDraft] = useState<ArticleDraft>(blankDraft);
  const [tagInput, setTagInput] = useState("");
  useEffect(() => {
    setDraft(article ? {
      title: article.title, summary: article.summary, body: article.body, section: article.section,
      audience: article.audience, tags: [...article.tags], editor: article.editor,
      scheduledFor: article.scheduledFor, lastChecked: article.lastChecked,
    } : blankDraft);
  }, [article]);
  const update = <K extends keyof ArticleDraft>(key: K, value: ArticleDraft[K]) => setDraft(current => ({ ...current, [key]: value }));
  const addTag = () => {
    const next = tagInput.trim();
    if (next && !draft.tags.some(tag => tag.toLocaleLowerCase("vi") === next.toLocaleLowerCase("vi"))) update("tags", [...draft.tags, next]);
    setTagInput("");
  };
  const valid = draft.title.trim().length > 0 && draft.summary.trim().length > 0 && draft.body.trim().length > 0 && draft.audience.trim().length > 0;
  return <div className="cw-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) onClose(); }}>
    <section className="cw-editor cw-modal" role="dialog" aria-modal="true" aria-labelledby="article-editor-title">
      <header className="cw-modal-head">
        <div><span className="cw-eyebrow">Không gian biên tập</span><h2 id="article-editor-title">{article ? "Chỉnh sửa bài viết" : "Tạo bài viết mới"}</h2></div>
        <button type="button" className="cw-icon-button" aria-label="Đóng biểu mẫu" data-testid="button-close-editor" onClick={onClose}><X size={18} /></button>
      </header>
      <form onSubmit={event => { event.preventDefault(); if (valid) onSave({ ...draft, title: draft.title.trim(), summary: draft.summary.trim(), body: draft.body.trim(), tags: draft.tags.map(tag => tag.trim()).filter(Boolean) }); }}>
        <div className="cw-form-grid">
          <label className="cw-field cw-span-2"><span>Tiêu đề</span><input autoFocus value={draft.title} onChange={event => update("title", event.target.value)} data-testid="input-article-title" required /></label>
          <label className="cw-field"><span>Mục nội dung</span><select value={draft.section} onChange={event => update("section", event.target.value as CareerSection)} data-testid="select-article-section">{CAREER_SECTIONS.map(section => <option key={section.id} value={section.id}>{section.label}</option>)}</select></label>
          <label className="cw-field"><span>Người biên tập</span><select value={draft.editor} onChange={event => update("editor", event.target.value)} data-testid="select-article-editor">{["Lan Nguyễn", "Minh Trần", "Hà Phạm", "Mai Lê"].map(name => <option key={name}>{name}</option>)}</select></label>
          <label className="cw-field cw-span-2"><span>Tóm tắt</span><textarea rows={2} value={draft.summary} onChange={event => update("summary", event.target.value)} data-testid="input-article-summary" required /></label>
          <label className="cw-field cw-span-2"><span>Nội dung đầy đủ</span><textarea className="cw-body-input" rows={10} value={draft.body} onChange={event => update("body", event.target.value)} data-testid="input-article-body" required /></label>
          <label className="cw-field"><span>Người đọc chính</span><input value={draft.audience} onChange={event => update("audience", event.target.value)} data-testid="input-article-audience" required /></label>
          <div className="cw-field"><span>Chủ đề</span><div className="cw-tag-entry"><input aria-label="Thêm chủ đề" value={tagInput} onChange={event => setTagInput(event.target.value)} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); addTag(); } }} placeholder="Nhập rồi nhấn Enter" data-testid="input-article-tag" /><button type="button" onClick={addTag} className="cw-tag-add" data-testid="button-add-article-tag">Thêm</button></div><div className="cw-tags">{draft.tags.map(tag => <button type="button" key={tag} className="cw-tag removable" onClick={() => update("tags", draft.tags.filter(item => item !== tag))} aria-label={`Xóa chủ đề ${tag}`}>{tag} ×</button>)}</div></div>
          <label className="cw-field"><span>Ngày dự kiến cập nhật</span><input type="date" value={draft.scheduledFor} onChange={event => update("scheduledFor", event.target.value)} data-testid="input-article-schedule" /></label>
          <label className="cw-field"><span>Ngày rà soát gần nhất</span><input type="date" value={draft.lastChecked} onChange={event => update("lastChecked", event.target.value)} data-testid="input-article-checked-date" /></label>
        </div>
        <footer className="cw-modal-actions"><button type="button" className="cw-button secondary" onClick={onClose} data-testid="button-cancel-editor">Hủy</button><button type="submit" className="cw-button primary" disabled={!valid} data-testid="button-save-article">{article ? "Lưu thay đổi" : "Tạo bản nháp"}</button></footer>
      </form>
    </section>
  </div>;
}