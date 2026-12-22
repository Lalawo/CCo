import { useState } from "react";
import { Check, ChevronDown, ChevronRight, Minus, Search } from "lucide-react";
import type { JobFunction, JobFunctionGroup } from "./api";

/**
 * Ngành nghề in two levels: a group (e.g. "Kế Toán/Kiểm Toán") and its specialisations. A selected
 * group id means "every specialisation in it"; picking some specialisations stores just those ids.
 * "columns": groups on the left, the hovered group's specialisations on the right (filter bar dropdown).
 * "stacked": groups that expand in place (narrow drawer, mobile).
 */
const fold = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

export function functionSummary(groups: JobFunctionGroup[] | undefined, selected: number[]): string | undefined {
  if (!selected.length || !groups) return undefined;
  const first = selected[0];
  const label = groups.find((g) => g.id === first)?.label ?? groups.flatMap((g) => g.children).find((c) => c.id === first)?.label ?? "…";
  return `${label}${selected.length > 1 ? ` +${selected.length - 1}` : ""}`;
}

export function toggleGroup(group: JobFunctionGroup, selected: number[]): number[] {
  const childIds = new Set(group.children.map((c) => c.id));
  const rest = selected.filter((id) => id !== group.id && !childIds.has(id));
  return selected.includes(group.id) ? rest : [...rest, group.id];
}

export function toggleChild(group: JobFunctionGroup, child: JobFunction, selected: number[]): number[] {
  if (selected.includes(group.id)) return [...selected.filter((id) => id !== group.id), ...group.children.filter((c) => c.id !== child.id).map((c) => c.id)];
  if (selected.includes(child.id)) return selected.filter((id) => id !== child.id);
  const next = [...selected, child.id];
  const all = group.children.every((c) => next.includes(c.id));
  return all ? [...next.filter((id) => !group.children.some((c) => c.id === id)), group.id] : next;
}

function Box({ state }: { state: "on" | "off" | "some" }) {
  return (
    <span aria-hidden className={`grid h-[18px] w-[18px] shrink-0 place-items-center rounded border ${state === "off" ? "border-slate-300 bg-white" : "border-[#bd1e49] bg-[#bd1e49] text-white"}`}>
      {state === "on" && <Check className="h-3 w-3" strokeWidth={3} />}
      {state === "some" && <Minus className="h-3 w-3" strokeWidth={3} />}
    </span>
  );
}

const Count = ({ n }: { n: number }) => <span className="ml-1 text-[#e0533d]">({n.toLocaleString("vi-VN")})</span>;

export default function JobFunctionPicker({ groups, selected, onChange, layout = "columns" }: {
  groups: JobFunctionGroup[]; selected: number[]; onChange: (ids: number[]) => void; layout?: "columns" | "stacked";
}) {
  const [text, setText] = useState("");
  const [activeId, setActiveId] = useState<number | null>(() => groups.find((g) => selected.includes(g.id) || g.children.some((c) => selected.includes(c.id)))?.id ?? groups[0]?.id ?? null);
  const [open, setOpen] = useState<Set<number>>(new Set());
  const groupState = (g: JobFunctionGroup): "on" | "off" | "some" => (selected.includes(g.id) ? "on" : g.children.some((c) => selected.includes(c.id)) ? "some" : "off");
  const childOn = (g: JobFunctionGroup, c: JobFunction) => selected.includes(g.id) || selected.includes(c.id);

  const search = (
    <div className="relative mb-2">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
      <input value={text} onChange={(e) => setText(e.target.value)} placeholder="Tìm kiếm ngành nghề" aria-label="Tìm kiếm ngành nghề"
        className="h-10 w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 text-sm outline-none focus:border-[#bd1e49] focus:ring-2 focus:ring-[#bd1e49]/15" />
    </div>
  );

  // While searching: one flat list of matching groups and specialisations.
  if (text.trim()) {
    const t = fold(text.trim());
    const hits = groups.flatMap((g) => [
      ...(fold(g.label).includes(t) ? [{ key: `g${g.id}`, label: g.label, hint: "Tất cả chuyên môn", count: g.count, state: groupState(g), pick: () => onChange(toggleGroup(g, selected)) }] : []),
      ...g.children.filter((c) => fold(c.label).includes(t)).map((c) => ({ key: `c${c.id}`, label: c.label, hint: g.label, count: c.count, state: (childOn(g, c) ? "on" : "off") as "on" | "off", pick: () => onChange(toggleChild(g, c, selected)) })),
    ]);
    return (
      <div>
        {search}
        <div className="max-h-80 overflow-y-auto">
          {hits.length === 0 && <p className="px-2 py-4 text-sm text-slate-500">Không có ngành nghề phù hợp</p>}
          {hits.map((h) => (
            <button key={h.key} type="button" onClick={h.pick} className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm hover:bg-slate-50">
              <Box state={h.state} />
              <span className="min-w-0 flex-1"><span className="text-slate-800">{h.label}</span><Count n={h.count} /><span className="block truncate text-xs text-slate-400">{h.hint}</span></span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  if (layout === "stacked") {
    return (
      <div>
        {search}
        <div className="space-y-0.5">
          {groups.map((g) => {
            const expanded = open.has(g.id);
            return (
              <div key={g.id}>
                <div className="flex items-center gap-1 rounded-md hover:bg-slate-50">
                  <button type="button" onClick={() => onChange(toggleGroup(g, selected))} className="flex min-w-0 flex-1 items-center gap-2.5 px-2 py-2 text-left text-sm">
                    <Box state={groupState(g)} /><span className="min-w-0 flex-1 text-slate-800">{g.label}<Count n={g.count} /></span>
                  </button>
                  {g.children.length > 0 && (
                    <button type="button" aria-expanded={expanded} aria-label={`${expanded ? "Thu gọn" : "Mở"} ${g.label}`} className="rounded-md p-2 text-slate-400 hover:text-slate-700"
                      onClick={() => setOpen((s) => { const n = new Set(s); if (n.has(g.id)) n.delete(g.id); else n.add(g.id); return n; })}>
                      <ChevronDown className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`} />
                    </button>
                  )}
                </div>
                {expanded && (
                  <div className="mb-1 ml-7 border-l border-slate-200 pl-2">
                    {g.children.map((c) => (
                      <button key={c.id} type="button" onClick={() => onChange(toggleChild(g, c, selected))} className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-slate-50">
                        <Box state={childOn(g, c) ? "on" : "off"} /><span className="text-slate-700">{c.label}<Count n={c.count} /></span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const active = groups.find((g) => g.id === activeId) ?? groups[0];
  return (
    <div>
      {search}
      <div className="grid grid-cols-[1fr_1fr] gap-3">
        <div className="max-h-80 overflow-y-auto border-r border-slate-200 pr-2" role="listbox" aria-label="Nhóm ngành nghề">
          {groups.map((g) => (
            <div key={g.id} onMouseEnter={() => setActiveId(g.id)}
              className={`flex items-center rounded-md ${active?.id === g.id ? "bg-slate-100" : "hover:bg-slate-50"}`}>
              <button type="button" onClick={() => onChange(toggleGroup(g, selected))} className="flex min-w-0 flex-1 items-center gap-2.5 px-2 py-2.5 text-left text-sm" aria-pressed={groupState(g) === "on"}>
                <Box state={groupState(g)} /><span className="min-w-0 flex-1 truncate text-slate-800" title={g.label}>{g.label}<Count n={g.count} /></span>
              </button>
              {g.children.length > 0 && (
                <button type="button" onClick={() => setActiveId(g.id)} aria-label={`Xem chuyên môn ${g.label}`} className="rounded-full p-1.5 text-slate-400 hover:bg-white hover:text-slate-700">
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        <div className="max-h-80 overflow-y-auto">
          {active && (
            <>
              <p className="px-2 pb-1.5 pt-1 text-sm font-bold text-slate-900">{active.label}</p>
              <button type="button" onClick={() => onChange(toggleGroup(active, selected))} className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm hover:bg-slate-50">
                <Box state={selected.includes(active.id) ? "on" : "off"} /><span className="text-slate-800">Tất cả</span>
              </button>
              {active.children.map((c) => (
                <button key={c.id} type="button" onClick={() => onChange(toggleChild(active, c, selected))} className="flex w-full items-center gap-2.5 rounded-md px-2 py-2 text-left text-sm hover:bg-slate-50">
                  <Box state={childOn(active, c) ? "on" : "off"} /><span className="text-slate-700">{c.label}<Count n={c.count} /></span>
                </button>
              ))}
              {active.children.length === 0 && <p className="px-2 py-2 text-sm text-slate-500">Nhóm này chưa chia chuyên môn.</p>}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
