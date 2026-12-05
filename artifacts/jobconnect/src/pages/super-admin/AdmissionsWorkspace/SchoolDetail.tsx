import { useState } from "react";
import { CalendarDays, CircleAlert, GraduationCap, Landmark, Pencil, X } from "lucide-react";
import { admissionsDemoYear, type DemoUniversity } from "@/data/admissions-demo";
import type { SchoolWorkspace } from "./admissions-workspace-state";

const money = (value: number) => new Intl.NumberFormat("vi-VN").format(value) + " ₫";

export function SchoolDetail({
  school, row, onClose, onReview, onPublish, onFollowUp, onNote, onEdit,
}: {
  school: DemoUniversity;
  row: SchoolWorkspace;
  onClose: () => void;
  onReview: (decision: SchoolWorkspace["review"]) => void;
  onPublish: () => void;
  onFollowUp: (value: SchoolWorkspace["followUp"]) => void;
  onNote: (value: string) => void;
  onEdit: (title: string, summary: string) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(row.title);
  const [summary, setSummary] = useState(row.summary);

  return (
    <div className="fixed inset-0 z-[60] flex justify-end bg-[#102820]/35 backdrop-blur-[2px]" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <aside aria-label={`Chi tiết ${school.name}`} className="flex h-full w-full max-w-[760px] flex-col overflow-hidden bg-[#fbfaf6] shadow-2xl">
        <header className="flex items-start justify-between gap-4 border-b border-[#e5e1d8] px-5 py-4 sm:px-8">
          <div className="min-w-0">
            <p className="text-[11px] font-bold uppercase tracking-[.16em] text-[#927447]">Hồ sơ minh họa · {school.shortCode}</p>
            <h2 className="mt-1 font-display text-xl font-semibold leading-tight text-[#19352c] sm:text-2xl">{school.name}</h2>
            <p className="mt-1 text-sm text-[#73776d]">{school.province} · {school.region} · {school.ownership}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng chi tiết" data-testid="button-close-school-detail" className="rounded-full p-2 text-[#53655a] hover:bg-[#efede6]"><X className="h-5 w-5" /></button>
        </header>
        <div className="flex-1 overflow-y-auto px-5 py-5 sm:px-8">
          <div className="mb-5 rounded-xl border border-[#e8d7ae] bg-[#f8f0dc] px-4 py-3 text-sm leading-6 text-[#655532]">
            <span className="font-semibold">Dữ liệu giả định, chưa xác minh.</span> Bản ghi và tin tuyển sinh {admissionsDemoYear} dùng tên trường để minh họa giao diện; không phải thông báo do trường phát hành. Không có nguồn chính thức đính kèm.
          </div>
          <div className="flex flex-wrap items-center gap-2 border-b border-[#e5e1d8] pb-5">
            <span className="rounded-full bg-[#f2e6cb] px-3 py-1 text-xs font-bold text-[#745d2d]">{row.review === "pending" ? "Chờ xem xét" : row.review === "approved" ? "Đã duyệt · minh họa" : row.review === "changes" ? "Yêu cầu bổ sung · minh họa" : "Từ chối · minh họa"}</span>
            <span className={`rounded-full px-3 py-1 text-xs font-bold ${row.published ? "bg-[#e0eee6] text-[#2d6247]" : "bg-[#ecebe5] text-[#65675f]"}`}>{row.published ? "Đang hiển thị · minh họa" : "Chưa hiển thị"}</span>
            {row.edited && <span className="rounded-full bg-[#f2e9e1] px-3 py-1 text-xs font-bold text-[#8b5a39]">Đã chỉnh sửa cục bộ</span>}
          </div>
          <section className="py-5">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div><p className="text-xs font-bold uppercase tracking-[.14em] text-[#927447]">Tin tuyển sinh</p><h3 className="mt-1 text-lg font-semibold text-[#19352c]">{row.title}</h3></div>
              <button type="button" onClick={() => setEditing((value) => !value)} data-testid="button-edit-admissions-news" className="inline-flex shrink-0 items-center gap-2 rounded-lg border border-[#d9d4c8] bg-white px-3 py-2 text-sm font-semibold text-[#375448] hover:border-[#829889]"><Pencil className="h-4 w-4" />{editing ? "Đóng sửa" : "Sửa tin"}</button>
            </div>
            {editing ? (
              <form onSubmit={(event) => { event.preventDefault(); onEdit(title.trim(), summary.trim()); setEditing(false); }} className="space-y-3 rounded-xl border border-[#d8d5ca] bg-white p-4">
                <label className="block text-sm font-medium text-[#49594e]">Tiêu đề
                  <input value={title} onChange={(event) => setTitle(event.target.value)} maxLength={300} required data-testid="input-news-title" className="mt-1.5 w-full rounded-lg border border-[#d7d7ce] bg-[#fffefa] px-3 py-2.5 text-sm text-[#233b30] outline-none focus:border-[#6e8a75]" />
                </label>
                <label className="block text-sm font-medium text-[#49594e]">Tóm tắt
                  <textarea value={summary} onChange={(event) => setSummary(event.target.value)} maxLength={1000} rows={3} required data-testid="input-news-summary" className="mt-1.5 w-full resize-y rounded-lg border border-[#d7d7ce] bg-[#fffefa] px-3 py-2.5 text-sm leading-6 text-[#233b30] outline-none focus:border-[#6e8a75]" />
                </label>
                <button type="submit" data-testid="button-save-news-edit" className="rounded-lg bg-[#24533e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#193f2e]">Lưu chỉnh sửa và đưa về chờ xem xét</button>
              </form>
            ) : (
              <>
                <p className="text-sm leading-6 text-[#6d7169]">{row.summary}</p>
                <p className="mt-2 text-xs text-[#92938a]">Ngày ghi trong dữ liệu minh họa: {school.news.date}</p>
                <div className="mt-4 space-y-3">
                  {school.news.paragraphs.map((paragraph, index) => <p key={index} className="text-sm leading-7 text-[#404c43]">{paragraph}</p>)}
                </div>
              </>
            )}
          </section>
          <section className="border-t border-[#e5e1d8] py-5">
            <h3 className="flex items-center gap-2 text-base font-semibold text-[#19352c]"><GraduationCap className="h-4 w-4 text-[#927447]" />Chương trình minh họa</h3>
            <div className="mt-3 divide-y divide-[#e9e5dc] rounded-xl border border-[#e5e1d8] bg-white">
              {school.programs.map((program) => <div key={program.id} className="grid gap-1 px-4 py-3 sm:grid-cols-[1fr_auto] sm:items-center">
                <div><p className="font-semibold text-[#33473a]">{program.name}</p><p className="mt-1 text-xs text-[#75786e]">{program.degree} · {program.durationYears} năm · Tổ hợp {program.combinations.join(", ")}</p><p className="mt-1 text-xs text-[#8a6c39]">Điểm sàn {program.floorScore} · điểm chuẩn minh họa {program.cutoffScore}</p></div>
                <p className="text-xs leading-5 text-[#75786e] sm:text-right">{program.quota} chỉ tiêu giả định<br />{money(program.tuitionAnnualVnd)}/năm</p>
              </div>)}
            </div>
          </section>
          <section className="grid gap-5 border-t border-[#e5e1d8] py-5 sm:grid-cols-2">
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-[#19352c]"><Landmark className="h-4 w-4 text-[#927447]" />Phương thức minh họa</h3>
              <div className="mt-3 space-y-3">{school.methods.map((method) => <div key={method.id} className="rounded-xl border border-[#e5e1d8] bg-white p-3">
                <p className="text-sm font-semibold text-[#33473a]">{method.name}</p><p className="mt-1 text-xs leading-5 text-[#73776d]">{method.description}</p><p className="mt-1 text-xs leading-5 text-[#73776d]">{method.eligibility}</p><p className="mt-2 text-xs font-medium text-[#8a6c39]">{method.weightPercent}% · {method.quota} chỉ tiêu giả định</p>
              </div>)}</div>
            </div>
            <div>
              <h3 className="flex items-center gap-2 text-base font-semibold text-[#19352c]"><CalendarDays className="h-4 w-4 text-[#927447]" />Lịch và học bổng minh họa</h3>
              <div className="mt-3 space-y-2">{school.calendar.map((item) => <div key={item.id} className="rounded-xl border border-[#e5e1d8] bg-white p-3">
                <p className="text-sm font-semibold text-[#33473a]">{item.label}</p><p className="mt-1 text-xs text-[#73776d]">{item.startDate} — {item.endDate}</p><p className="mt-1 text-xs leading-5 text-[#73776d]">{item.description}</p>
              </div>)}</div>
              <div className="mt-3 rounded-xl border border-[#e5e1d8] bg-white p-3"><p className="text-xs font-bold uppercase tracking-wide text-[#927447]">Học bổng minh họa</p>{school.scholarships.map((item) => <div key={item.id} className="mt-2"><p className="text-sm font-semibold text-[#48564b]">{item.title} · {money(item.amountVnd)}</p><p className="mt-1 text-xs leading-5 text-[#73776d]">{item.condition}</p></div>)}</div>
            </div>
          </section>
          <section className="border-t border-[#e5e1d8] py-5">
            <h3 className="text-base font-semibold text-[#19352c]">Quy đổi điểm giả định</h3>
            <p className="mt-1 text-xs leading-5 text-[#73776d]">{school.conversion.method}</p>
            <div className="mt-3 overflow-hidden rounded-lg border border-[#e5e1d8] bg-white">
              <div className="grid grid-cols-2 bg-[#f6f4ed] px-3 py-2 text-[10px] font-bold uppercase tracking-wide text-[#777b71]"><span>Thang {school.conversion.sourceScale}</span><span>Thang {school.conversion.targetScale}</span></div>
              {school.conversion.rows.map((item) => <div key={item.source} className="grid grid-cols-2 border-t border-[#eeece5] px-3 py-2 text-xs text-[#536056]"><span>{item.source}</span><span>{item.target}</span></div>)}
            </div>
          </section>
          <section className="border-t border-[#e5e1d8] py-5">
            <h3 className="text-base font-semibold text-[#19352c]">Theo dõi làm rõ thông tin</h3>
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" onClick={() => onFollowUp(row.followUp === "contact" ? "none" : "contact")} data-testid="button-follow-up" className={`rounded-lg border px-3 py-2 text-sm font-semibold ${row.followUp === "contact" ? "border-[#d9c28f] bg-[#f8f0dc] text-[#735b2b]" : "border-[#d9d4c8] bg-white text-[#526458]"}`}>{row.followUp === "contact" ? "Đang cần liên hệ" : "Đánh dấu cần liên hệ"}</button>
              <button type="button" onClick={() => onFollowUp(row.followUp === "complete" ? "none" : "complete")} data-testid="button-follow-up-complete" className={`rounded-lg border px-3 py-2 text-sm font-semibold ${row.followUp === "complete" ? "border-[#a9c9b4] bg-[#e8f1eb] text-[#356549]" : "border-[#d9d4c8] bg-white text-[#526458]"}`}>{row.followUp === "complete" ? "Đã hoàn tất làm rõ" : "Đánh dấu đã làm rõ"}</button>
            </div>
            <label className="mt-4 block text-sm font-medium text-[#49594e]">Ghi chú nội bộ
              <textarea value={row.note} onChange={(event) => onNote(event.target.value)} maxLength={2000} rows={3} data-testid="textarea-school-note" placeholder="Ghi chú phục vụ rà soát trong bản thiết kế này…" className="mt-1.5 w-full resize-y rounded-lg border border-[#d7d7ce] bg-white px-3 py-2.5 text-sm leading-6 text-[#233b30] outline-none focus:border-[#6e8a75]" />
            </label>
          </section>
        </div>
        <footer className="flex flex-wrap gap-2 border-t border-[#e5e1d8] bg-[#f7f5ef] px-5 py-4 sm:px-8">
          {row.review === "pending" && <button type="button" onClick={() => onReview("approved")} data-testid="button-review-approve" className="rounded-lg bg-[#24533e] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#193f2e]">Duyệt minh họa</button>}
          {row.review === "pending" && <button type="button" onClick={() => onReview("changes")} data-testid="button-review-request-changes" className="rounded-lg border border-[#d9c28f] bg-[#fffaf0] px-4 py-2.5 text-sm font-semibold text-[#735b2b] hover:bg-[#f8f0dc]">Yêu cầu bổ sung</button>}
          {row.review !== "rejected" && <button type="button" onClick={() => onReview("rejected")} data-testid="button-review-reject" className="rounded-lg border border-[#e2c4bc] bg-white px-4 py-2.5 text-sm font-semibold text-[#8b4b3c] hover:bg-[#fbefeb]">Từ chối minh họa</button>}
          {row.review === "approved" && <button type="button" onClick={onPublish} data-testid="button-toggle-publication" className="rounded-lg border border-[#a9c9b4] bg-[#e8f1eb] px-4 py-2.5 text-sm font-semibold text-[#356549] hover:bg-[#dbeadf]">{row.published ? "Rút hiển thị minh họa" : "Hiển thị minh họa"}</button>}
          {row.review !== "pending" && <button type="button" onClick={() => onReview("pending")} data-testid="button-reset-review" className="inline-flex items-center gap-1 rounded-lg px-3 py-2.5 text-sm font-semibold text-[#58675b] hover:bg-white"><CircleAlert className="h-4 w-4" />Đưa về chờ xem xét</button>}
        </footer>
      </aside>
    </div>
  );
}