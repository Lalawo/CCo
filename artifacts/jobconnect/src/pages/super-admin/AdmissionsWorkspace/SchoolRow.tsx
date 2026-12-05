import { ArrowUpRight, CalendarDays, MapPin, MessageSquareText } from "lucide-react";
import type { DemoUniversity } from "@/data/admissions-demo";
import type { SchoolWorkspace } from "./admissions-workspace-state";

const statusStyle: Record<SchoolWorkspace["review"], string> = {
  pending: "bg-[#f8f0dc] text-[#735b2b]",
  approved: "bg-[#e7f0e8] text-[#356549]",
  changes: "bg-[#f4e9dc] text-[#875b31]",
  rejected: "bg-[#f8e9e5] text-[#914f40]",
};
const statusLabel: Record<SchoolWorkspace["review"], string> = {
  pending: "Chờ xem xét", approved: "Đã duyệt", changes: "Cần bổ sung", rejected: "Từ chối",
};

export function SchoolRow({ school, row, selected, onSelect, onOpen }: {
  school: DemoUniversity;
  row: SchoolWorkspace;
  selected: boolean;
  onSelect: () => void;
  onOpen: () => void;
}) {
  return (
    <article data-testid={`row-school-${school.id}`} className="group grid grid-cols-[auto_1fr_auto] items-start gap-3 border-b border-[#eeece5] px-4 py-4 transition-colors hover:bg-[#fbfaf6] sm:grid-cols-[auto_minmax(0,1fr)_160px_160px_auto] sm:items-center sm:px-5">
      <input type="checkbox" checked={selected} onChange={onSelect} aria-label={`Chọn ${school.name}`} data-testid={`checkbox-school-${school.id}`} className="mt-1 h-4 w-4 accent-[#24533e] sm:mt-0" />
      <button type="button" onClick={onOpen} data-testid={`button-open-school-${school.id}`} className="min-w-0 text-left">
        <span className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-semibold text-[#263f32] group-hover:text-[#1d5b3e]">{school.name}</span>
          <ArrowUpRight className="hidden h-3.5 w-3.5 shrink-0 text-[#9b997e] group-hover:block" />
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#85867d]">
          <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{school.province}</span>
          <span>{school.shortCode}</span>
          <span className="inline-flex items-center gap-1"><CalendarDays className="h-3 w-3" />{school.programs.length} ngành minh họa</span>
        </span>
      </button>
      <span className={`col-start-2 w-fit rounded-full px-2.5 py-1 text-[11px] font-bold sm:col-start-auto ${statusStyle[row.review]}`}>{statusLabel[row.review]} · minh họa</span>
      <span className={`col-start-2 inline-flex items-center gap-1 text-xs font-medium sm:col-start-auto ${row.followUp === "contact" ? "text-[#8a6530]" : row.followUp === "complete" ? "text-[#3f7654]" : "text-[#9a9b92]"}`}>
        <MessageSquareText className="h-3.5 w-3.5" />{row.followUp === "contact" ? "Cần liên hệ" : row.followUp === "complete" ? "Đã làm rõ" : "Chưa ghi chú"}
      </span>
      <button type="button" onClick={onOpen} data-testid={`button-open-details-${school.id}`} className="col-start-3 row-start-1 row-span-3 self-center rounded-lg border border-[#dfddd4] bg-white px-3 py-2 text-xs font-semibold text-[#536457] hover:border-[#9cae9f] hover:text-[#214b36] sm:col-start-auto sm:row-span-1">
        Chi tiết
      </button>
    </article>
  );
}