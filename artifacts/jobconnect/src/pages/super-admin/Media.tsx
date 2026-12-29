import { useState } from "react";
import SuperAdminLayout from "@/components/layout/SuperAdminLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Image, Video, FileText, Upload, Search, Grid, List, Trash2, Download, Tag, Archive, MoreHorizontal, Bot, Camera, Star, School, Building2, X, Check } from "lucide-react";

const FOLDERS = [
  { id: "all",           label: "Tất cả",            icon: Grid,      count: 1284 },
  { id: "images",        label: "Hình ảnh",           icon: Image,     count: 842 },
  { id: "videos",        label: "Video",              icon: Video,     count: 48 },
  { id: "documents",     label: "Tài liệu",           icon: FileText,  count: 156 },
  { id: "banners",       label: "Banner",             icon: Star,      count: 64 },
  { id: "company-tour",  label: "Company Tour",       icon: Camera,    count: 124 },
  { id: "career-fair",   label: "Career Fair",        icon: Star,      count: 88 },
  { id: "school-logos",  label: "School Logos",       icon: School,    count: 152 },
  { id: "company-logos", label: "Company Logos",      icon: Building2, count: 340 },
  { id: "ai-generated",  label: "AI Generated",       icon: Bot,       count: 72 },
];

type MediaFile = {
  id: string; name: string; type: "image"|"video"|"doc"; size: string; created: string; tags: string[]; creator: string;
};

const MOCK_FILES: MediaFile[] = [
  { id: "f1",  name: "fpt-software-logo.png",        type: "image", size: "24 KB", created: "05/06/2026", tags: ["logo","company"],       creator: "Admin" },
  { id: "f2",  name: "vng-hq-tour-2026.jpg",         type: "image", size: "2.4 MB", created: "04/06/2026", tags: ["tour","gallery"],       creator: "Admin" },
  { id: "f3",  name: "career-fair-banner-q2.jpg",    type: "image", size: "1.8 MB", created: "03/06/2026", tags: ["banner","event"],       creator: "Sales" },
  { id: "f4",  name: "careerconnect-homepage-hero.jpg", type: "image", size: "3.2 MB", created: "02/06/2026", tags: ["hero","homepage"],      creator: "Admin" },
  { id: "f5",  name: "internship-guide-2026.pdf",    type: "doc",   size: "1.2 MB", created: "01/06/2026", tags: ["doc","internship"],     creator: "HR" },
  { id: "f6",  name: "company-tour-intro.mp4",       type: "video", size: "48 MB",  created: "30/05/2026", tags: ["video","tour"],         creator: "Admin" },
  { id: "f7",  name: "default-company-logo.png",     type: "image", size: "8 KB",   created: "29/05/2026", tags: ["default","logo"],       creator: "System" },
  { id: "f8",  name: "vingroup-campus-2026.jpg",     type: "image", size: "1.6 MB", created: "28/05/2026", tags: ["tour","campus"],        creator: "Admin" },
  { id: "f9",  name: "dhbk-hn-logo.png",             type: "image", size: "32 KB",  created: "27/05/2026", tags: ["school","logo"],        creator: "School Admin" },
  { id: "f10", name: "ai-cover-letter-bg.jpg",       type: "image", size: "860 KB", created: "26/05/2026", tags: ["ai","background"],     creator: "AI" },
  { id: "f11", name: "career-fair-agenda.pdf",       type: "doc",   size: "480 KB", created: "25/05/2026", tags: ["doc","career-fair"],   creator: "Admin" },
  { id: "f12", name: "bosch-tour-highlight.mp4",     type: "video", size: "120 MB", created: "24/05/2026", tags: ["video","tour","highlight"], creator: "Admin" },
];

const TYPE_ICON: Record<string, React.FC<{ className?: string }>> = { image: Image, video: Video, doc: FileText };
const TYPE_COLOR: Record<string, string> = { image: "text-blue-500 bg-blue-50", video: "text-rose-500 bg-rose-50", doc: "text-amber-500 bg-amber-50" };

export default function SuperAdminMedia() {
  const [activeFolder, setActiveFolder] = useState("all");
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"grid"|"list">("grid");
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [files, setFiles] = useState(MOCK_FILES);
  const [selectedFile, setSelectedFile] = useState<MediaFile | null>(null);
  const { toast } = useToast();

  const filtered = files.filter(f => {
    if (activeFolder === "company-logos") return f.tags.includes("logo") && f.tags.includes("company");
    if (activeFolder === "school-logos") return f.tags.includes("school") || f.tags.includes("logo") && f.tags.includes("school");
    if (activeFolder === "banners") return f.tags.includes("banner");
    if (activeFolder === "images") return f.type === "image";
    if (activeFolder === "videos") return f.type === "video";
    if (activeFolder === "documents") return f.type === "doc";
    if (activeFolder === "company-tour") return f.tags.includes("tour");
    if (activeFolder === "career-fair") return f.tags.includes("career-fair");
    if (activeFolder === "ai-generated") return f.tags.includes("ai");
    return true;
  }).filter(f => !search || f.name.toLowerCase().includes(search.toLowerCase()) || f.tags.some(t => t.includes(search.toLowerCase())));

  const toggleCheck = (id: string) => {
    const n = new Set(checked);
    n.has(id) ? n.delete(id) : n.add(id);
    setChecked(n);
  };

  const deleteChecked = () => {
    setFiles(prev => prev.filter(f => !checked.has(f.id)));
    toast({ title: `Đã xóa ${checked.size} file` });
    setChecked(new Set());
  };

  return (
    <SuperAdminLayout>
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h1 className="text-2xl font-bold text-slate-800">Thư viện Media</h1>
            <p className="text-slate-500 text-sm mt-0.5">Quản lý toàn bộ hình ảnh, video và tài liệu của hệ thống</p>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" className="gap-1.5 rounded-xl" onClick={() => toast({ title: "Bulk Upload", description: "Mở trình tải lên hàng loạt..." })}><Upload className="w-4 h-4" />Bulk Upload</Button>
            <Button size="sm" className="bg-blue-600 hover:bg-blue-500 gap-1.5 rounded-xl" onClick={() => toast({ title: "Tải file lên", description: "Mở dialog chọn file..." })}><Upload className="w-4 h-4" />Tải lên</Button>
          </div>
        </div>

        <div className="flex flex-col gap-5 lg:flex-row">
          {/* Sidebar */}
          <div className="w-full shrink-0 lg:w-52">
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden mb-4">
              <div className="px-3 py-2.5 border-b border-slate-50"><p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Thư mục</p></div>
              <div className="grid grid-cols-2 lg:block">{FOLDERS.map(folder => {
                const Icon = folder.icon;
                const active = activeFolder === folder.id;
                return (
                  <button key={folder.id} onClick={() => setActiveFolder(folder.id)}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-sm transition-all ${active ? "bg-blue-600 text-white" : "hover:bg-slate-50 text-slate-700"}`}>
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="flex-1 text-left">{folder.label}</span>
                    <span className={`text-xs font-bold ${active ? "text-white/70" : "text-slate-400"}`}>{folder.count}</span>
                  </button>
                );
              })}</div>
            </div>

            {/* Upload zone */}
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-4 text-center hover:border-blue-400 hover:bg-blue-50/30 transition-all cursor-pointer">
              <Upload className="w-6 h-6 mx-auto mb-2 text-slate-300" />
              <p className="text-xs text-slate-400 font-medium">Kéo thả file vào đây</p>
              <p className="text-xs text-slate-300 mt-0.5">PNG, JPG, PDF, MP4</p>
            </div>
          </div>

          {/* Main content */}
          <div className="flex-1 min-w-0">
            {/* Toolbar */}
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-3 mb-4 flex flex-wrap items-center gap-3">
              <div className="relative min-w-[180px] flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <Input value={search} onChange={e => setSearch(e.target.value)} className="pl-9 rounded-xl" placeholder="Tìm kiếm file, tags..." />
              </div>
              <div className="flex items-center gap-1 border border-slate-200 rounded-xl p-1">
                <button onClick={() => setViewMode("grid")} className={`p-1.5 rounded-lg transition-all ${viewMode === "grid" ? "bg-slate-800 text-white" : "text-slate-400 hover:bg-slate-100"}`}><Grid className="w-4 h-4" /></button>
                <button onClick={() => setViewMode("list")} className={`p-1.5 rounded-lg transition-all ${viewMode === "list" ? "bg-slate-800 text-white" : "text-slate-400 hover:bg-slate-100"}`}><List className="w-4 h-4" /></button>
              </div>
              {checked.size > 0 && (
                <div className="flex items-center gap-2 bg-slate-800 text-white rounded-xl px-3 py-1.5">
                  <span className="text-sm font-medium">Đã chọn {checked.size}</span>
                  <button onClick={() => toast({ title: "Download", description: `Đang tải xuống ${checked.size} file...` })} className="p-1 hover:bg-white/20 rounded-lg"><Download className="w-3.5 h-3.5" /></button>
                  <button onClick={() => toast({ title: "Gắn tags", description: "Mở form gắn tag..." })} className="p-1 hover:bg-white/20 rounded-lg"><Tag className="w-3.5 h-3.5" /></button>
                  <button onClick={() => toast({ title: "Nén file", description: `Đang nén ${checked.size} file...` })} className="p-1 hover:bg-white/20 rounded-lg"><Archive className="w-3.5 h-3.5" /></button>
                  <button onClick={deleteChecked} className="p-1 hover:bg-red-500/50 rounded-lg"><Trash2 className="w-3.5 h-3.5" /></button>
                  <button onClick={() => setChecked(new Set())}><X className="w-4 h-4" /></button>
                </div>
              )}
            </div>

            {/* Grid view */}
            {viewMode === "grid" && (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-3">
                {filtered.map(file => {
                  const TypeIcon = TYPE_ICON[file.type];
                  const isChecked = checked.has(file.id);
                  return (
                    <div key={file.id}
                      className={`bg-white rounded-2xl border shadow-sm overflow-hidden cursor-pointer group transition-all ${isChecked ? "border-blue-400 ring-2 ring-blue-200" : "border-slate-100 hover:border-slate-200 hover:shadow-md"}`}
                      onClick={() => setSelectedFile(file)}>
                      <div className="relative aspect-square bg-slate-50 flex items-center justify-center">
                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${TYPE_COLOR[file.type]}`}>
                          <TypeIcon className="w-6 h-6" />
                        </div>
                        <div className="absolute top-2 left-2">
                          <input type="checkbox" checked={isChecked} className="w-4 h-4 accent-blue-600"
                            onClick={e => e.stopPropagation()} onChange={() => toggleCheck(file.id)} />
                        </div>
                        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-all">
                          <button className="p-1 bg-white/90 rounded-lg shadow-sm" onClick={e => { e.stopPropagation(); toast({ title: "Thêm tùy chọn", description: file.name }); }}>
                            <MoreHorizontal className="w-3.5 h-3.5 text-slate-600" />
                          </button>
                        </div>
                      </div>
                      <div className="p-2">
                        <p className="text-xs font-medium text-slate-700 truncate">{file.name}</p>
                        <p className="text-xs text-slate-400 mt-0.5">{file.size}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* List view */}
            {viewMode === "list" && (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
                <table className="w-full text-sm">
                  <thead><tr className="bg-slate-50 border-b border-slate-100 text-xs text-slate-500">
                    <th className="px-4 py-3 w-8"><input type="checkbox" className="w-4 h-4 accent-slate-800"
                      checked={filtered.length > 0 && filtered.every(f => checked.has(f.id))}
                      onChange={() => {
                        const all = filtered.every(f => checked.has(f.id));
                        if (all) setChecked(new Set()); else setChecked(new Set(filtered.map(f => f.id)));
                      }} /></th>
                    <th className="text-left px-4 py-3 font-medium">Tên file</th>
                    <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Tags</th>
                    <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Kích thước</th>
                    <th className="text-left px-4 py-3 font-medium hidden lg:table-cell">Ngày tạo</th>
                    <th className="text-left px-4 py-3 font-medium hidden xl:table-cell">Người tạo</th>
                    <th className="px-4 py-3"></th>
                  </tr></thead>
                  <tbody className="divide-y divide-slate-50">
                    {filtered.map(file => {
                      const TypeIcon = TYPE_ICON[file.type];
                      return (
                        <tr key={file.id} className={`transition-colors cursor-pointer ${checked.has(file.id) ? "bg-blue-50/50" : "hover:bg-slate-50/50"}`} onClick={() => setSelectedFile(file)}>
                          <td className="px-4 py-3" onClick={e => e.stopPropagation()}>
                            <input type="checkbox" className="w-4 h-4 accent-slate-800" checked={checked.has(file.id)} onChange={() => toggleCheck(file.id)} />
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2.5">
                              <div className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${TYPE_COLOR[file.type]}`}>
                                <TypeIcon className="w-4 h-4" />
                              </div>
                              <span className="font-medium text-slate-700 truncate max-w-[180px]">{file.name}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 hidden md:table-cell">
                            <div className="flex flex-wrap gap-1">
                              {file.tags.slice(0,2).map(tag => <span key={tag} className="text-xs bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-md">{tag}</span>)}
                            </div>
                          </td>
                          <td className="px-4 py-3 hidden lg:table-cell text-xs text-slate-500">{file.size}</td>
                          <td className="px-4 py-3 hidden lg:table-cell text-xs text-slate-400">{file.created}</td>
                          <td className="px-4 py-3 hidden xl:table-cell text-xs text-slate-400">{file.creator}</td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-1 justify-end">
                              <button onClick={e => { e.stopPropagation(); toast({ title: "Download", description: file.name }); }} className="p-1.5 hover:bg-slate-100 rounded-lg"><Download className="w-3.5 h-3.5 text-slate-400" /></button>
                              <button onClick={e => { e.stopPropagation(); setFiles(prev => prev.filter(f => f.id !== file.id)); toast({ title: `Đã xóa ${file.name}` }); }} className="p-1.5 hover:bg-red-100 rounded-lg"><Trash2 className="w-3.5 h-3.5 text-red-400" /></button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {filtered.length === 0 && (
                  <div className="text-center py-10 text-slate-400"><Image className="w-8 h-8 mx-auto mb-2 opacity-30" /><p className="text-sm">Không tìm thấy file nào</p></div>
                )}
              </div>
            )}

            <div className="mt-3 text-xs text-slate-400 text-center">{filtered.length} file · {FOLDERS.find(f => f.id === activeFolder)?.label}</div>
          </div>
        </div>

        {/* File detail panel */}
        {selectedFile && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-end md:items-center justify-end md:justify-end p-4" onClick={() => setSelectedFile(null)}>
            <div className="bg-white rounded-2xl shadow-2xl w-full md:w-80 p-5" onClick={e => e.stopPropagation()}>
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-slate-800">Chi tiết file</h3>
                <button onClick={() => setSelectedFile(null)} className="p-1.5 hover:bg-slate-100 rounded-lg"><X className="w-4 h-4 text-slate-400" /></button>
              </div>
              <div className={`w-full aspect-square rounded-2xl flex items-center justify-center mb-4 ${TYPE_COLOR[selectedFile.type]}`}>
                {(() => { const T = TYPE_ICON[selectedFile.type]; return <T className="w-16 h-16 opacity-60" />; })()}
              </div>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between"><span className="text-slate-400">Tên file</span><span className="font-medium text-slate-700 truncate ml-2 max-w-[160px]">{selectedFile.name}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Kích thước</span><span className="font-medium text-slate-700">{selectedFile.size}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Ngày tạo</span><span className="font-medium text-slate-700">{selectedFile.created}</span></div>
                <div className="flex justify-between"><span className="text-slate-400">Người tạo</span><span className="font-medium text-slate-700">{selectedFile.creator}</span></div>
                <div><span className="text-slate-400 block mb-1">Tags</span>
                  <div className="flex flex-wrap gap-1">{selectedFile.tags.map(t => <span key={t} className="text-xs bg-slate-100 text-slate-600 px-2 py-0.5 rounded-lg">{t}</span>)}</div>
                </div>
              </div>
              <div className="flex gap-2 mt-4">
                <Button size="sm" variant="outline" className="flex-1 gap-1.5 rounded-xl" onClick={() => toast({ title: "Download", description: selectedFile.name })}><Download className="w-3.5 h-3.5" />Tải xuống</Button>
                <Button size="sm" className="flex-1 gap-1.5 rounded-xl bg-blue-600 hover:bg-blue-500" onClick={() => { navigator.clipboard?.writeText(`/media/${selectedFile.name}`); toast({ title: "Đã copy đường dẫn" }); }}>Copy URL</Button>
              </div>
            </div>
          </div>
        )}
      </div>
    </SuperAdminLayout>
  );
}
