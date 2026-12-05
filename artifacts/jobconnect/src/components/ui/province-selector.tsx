import { useState, useRef, useEffect, useCallback } from "react";
import { MapPin, Search, X, Check, ChevronDown, Globe } from "lucide-react";
import { PROVINCES, REGIONS, type Province } from "@/data/provinces";

type Props = {
  value: string[];
  onChange: (provinces: string[]) => void;
  multiple?: boolean;
  placeholder?: string;
  allowNationwide?: boolean;
  maxSelect?: number;
  className?: string;
};

export function ProvinceSelector({
  value = [],
  onChange,
  multiple = true,
  placeholder = "Chọn tỉnh thành...",
  allowNationwide = false,
  maxSelect,
  className = "",
}: Props) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [nationwide, setNationwide] = useState(value.includes("__nationwide__"));
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    function handler(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  const filtered = search.trim()
    ? PROVINCES.filter(p => p.name.toLowerCase().includes(search.toLowerCase()))
    : PROVINCES;

  const isSelected = (name: string) => value.includes(name);

  const toggle = useCallback((name: string) => {
    if (nationwide) return;
    if (!multiple) {
      onChange(isSelected(name) ? [] : [name]);
      setOpen(false);
      return;
    }
    if (isSelected(name)) {
      onChange(value.filter(v => v !== name));
    } else {
      if (maxSelect && value.length >= maxSelect) return;
      onChange([...value, name]);
    }
  }, [value, multiple, nationwide, maxSelect, onChange]);

  const toggleRegion = useCallback((regionId: Province["region"]) => {
    const regionProvinces = PROVINCES.filter(p => p.region === regionId).map(p => p.name);
    const allSelected = regionProvinces.every(n => value.includes(n));
    if (allSelected) {
      onChange(value.filter(v => !regionProvinces.includes(v)));
    } else {
      const toAdd = regionProvinces.filter(n => !value.includes(n));
      const combined = [...value, ...toAdd];
      onChange(maxSelect ? combined.slice(0, maxSelect) : combined);
    }
  }, [value, maxSelect, onChange]);

  const clearAll = () => { onChange([]); setNationwide(false); };

  const handleNationwide = () => {
    const next = !nationwide;
    setNationwide(next);
    onChange(next ? ["__nationwide__"] : []);
  };

  const displayValue = () => {
    if (nationwide) return null;
    if (value.length === 0) return null;
    return value;
  };

  const displayCount = value.filter(v => v !== "__nationwide__").length;

  return (
    <div ref={ref} className={`relative ${className}`}>
      {/* Trigger */}
      <div
        onClick={() => setOpen(o => !o)}
        className="min-h-[42px] w-full border border-input rounded-xl px-3 py-2 bg-white cursor-pointer flex items-start gap-2 hover:border-blue-400 transition-colors"
      >
        <MapPin className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
        <div className="flex-1 flex flex-wrap gap-1.5 min-w-0">
          {nationwide ? (
            <span className="flex items-center gap-1 bg-blue-100 text-blue-700 text-xs font-semibold px-2 py-0.5 rounded-lg">
              <Globe className="w-3 h-3" />Toàn quốc
            </span>
          ) : displayValue()?.length ? (
            <>
              {displayValue()!.slice(0, 4).map(name => (
                <span key={name} className="flex items-center gap-1 bg-slate-100 text-slate-700 text-xs font-medium px-2 py-0.5 rounded-lg">
                  {name}
                  <button onClick={e => { e.stopPropagation(); toggle(name); }}
                    className="text-slate-400 hover:text-red-500 transition-colors">
                    <X className="w-3 h-3" />
                  </button>
                </span>
              ))}
              {displayValue()!.length > 4 && (
                <span className="bg-blue-100 text-blue-700 text-xs font-bold px-2 py-0.5 rounded-lg">
                  +{displayValue()!.length - 4}
                </span>
              )}
            </>
          ) : (
            <span className="text-slate-400 text-sm">{placeholder}</span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {displayCount > 0 && !nationwide && (
            <button onClick={e => { e.stopPropagation(); clearAll(); }}
              className="p-0.5 hover:bg-slate-100 rounded-md">
              <X className="w-3.5 h-3.5 text-slate-400" />
            </button>
          )}
          <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
        </div>
      </div>

      {/* Dropdown */}
      {open && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1.5 bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden">
          {/* Search */}
          <div className="p-3 border-b border-slate-100">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder="Tìm tỉnh thành..."
                className="w-full pl-9 pr-3 py-2 text-sm border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent"
                autoFocus
              />
              {search && <button onClick={() => setSearch("")} className="absolute right-3 top-1/2 -translate-y-1/2"><X className="w-3.5 h-3.5 text-slate-400" /></button>}
            </div>
          </div>

          <div className="max-h-72 overflow-y-auto">
            {/* Toàn quốc option */}
            {allowNationwide && !search && (
              <div className="px-3 py-2 border-b border-slate-100">
                <button onClick={handleNationwide}
                  className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${nationwide ? "bg-blue-600 text-white" : "hover:bg-blue-50 text-slate-700 border border-slate-200"}`}>
                  <Globe className="w-4 h-4" />
                  <span className="flex-1 text-left">Toàn quốc</span>
                  {nationwide && <Check className="w-4 h-4" />}
                </button>
              </div>
            )}

            {/* Search results (no grouping) */}
            {search ? (
              <div className="p-2 grid grid-cols-2 gap-1">
                {filtered.length === 0 && (
                  <p className="col-span-2 text-center py-4 text-sm text-slate-400">Không tìm thấy</p>
                )}
                {filtered.map(p => {
                  const region = REGIONS.find(r => r.id === p.region)!;
                  const sel = isSelected(p.name);
                  return (
                    <button key={p.id} onClick={() => toggle(p.name)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl text-sm transition-all text-left ${sel ? "bg-blue-600 text-white font-semibold" : "hover:bg-slate-50 text-slate-700"}`}>
                      <span className={`w-2 h-2 rounded-full shrink-0 ${sel ? "bg-white/70" : region.color.replace("text-","bg-")}`} />
                      <span className="flex-1 truncate">{p.name}</span>
                      {sel && <Check className="w-3.5 h-3.5 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            ) : (
              /* Grouped by region */
              REGIONS.map(region => {
                const regionProvinces = PROVINCES.filter(p => p.region === region.id);
                const allSelected = regionProvinces.every(p => value.includes(p.name));
                const someSelected = regionProvinces.some(p => value.includes(p.name));
                return (
                  <div key={region.id} className="border-b border-slate-50 last:border-0">
                    <div className="flex items-center gap-2 px-3 py-2 bg-slate-50/80">
                      <span className={`text-xs font-bold ${region.color}`}>{region.label}</span>
                      {multiple && (
                        <button onClick={() => toggleRegion(region.id)}
                          className={`ml-auto text-xs px-2 py-0.5 rounded-lg font-medium transition-all ${allSelected ? "bg-blue-100 text-blue-700" : someSelected ? "bg-slate-200 text-slate-600" : "text-slate-400 hover:bg-slate-200"}`}>
                          {allSelected ? "Bỏ chọn" : "Chọn tất cả"}
                        </button>
                      )}
                    </div>
                    <div className="p-1.5 grid grid-cols-2">
                      {regionProvinces.map(p => {
                        const sel = isSelected(p.name);
                        return (
                          <button key={p.id} onClick={() => toggle(p.name)}
                            className={`flex items-center gap-2 px-3 py-1.5 rounded-xl text-sm transition-all text-left ${sel ? "bg-blue-600 text-white font-semibold" : "hover:bg-slate-50 text-slate-700"} ${nationwide ? "opacity-40 cursor-not-allowed" : ""}`}
                            disabled={nationwide}>
                            <span className={`w-2 h-2 rounded-full shrink-0 ${sel ? "bg-white/70" : region.bg.split(" ")[0].replace("bg-","bg-").replace("50","400")}`} />
                            <span className="flex-1 truncate">{p.name}</span>
                            {sel && <Check className="w-3.5 h-3.5 shrink-0" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="px-3 py-2.5 border-t border-slate-100 flex items-center justify-between bg-slate-50/60">
            <span className="text-xs text-slate-400">
              {nationwide ? "Toàn quốc" : displayCount > 0 ? `Đã chọn ${displayCount} tỉnh thành` : "Chưa chọn tỉnh thành nào"}
            </span>
            <div className="flex gap-2">
              {(displayCount > 0 || nationwide) && (
                <button onClick={clearAll} className="text-xs text-red-500 hover:text-red-700 font-medium">Bỏ chọn</button>
              )}
              <button onClick={() => setOpen(false)}
                className="text-xs bg-blue-600 hover:bg-blue-500 text-white px-3 py-1 rounded-lg font-medium">
                Xong
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/** Lightweight single-select variant for forms */
export function ProvincePicker({
  value,
  onChange,
  placeholder = "Chọn tỉnh thành...",
  className = "",
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <ProvinceSelector
      value={value ? [value] : []}
      onChange={vals => onChange(vals[0] ?? "")}
      multiple={false}
      placeholder={placeholder}
      className={className}
    />
  );
}
