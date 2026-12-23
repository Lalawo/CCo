import { useState } from "react";
import { Link2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdmissionActions, type LegacySeason, type SchoolCycle } from "@/recruitment/admissions";

/** ADS-11: nối mùa tuyển sinh cũ về một đợt, để câu hỏi tư vấn và số liệu đi chung một chỗ. */
export default function LinkLegacySeasons({ schoolId, seasons, cycles }: { schoolId: number; seasons: LegacySeason[]; cycles: SchoolCycle[] }) {
  const { linkSeason } = useSchoolAdmissionActions(schoolId);
  const { toast } = useToast();
  const [choice, setChoice] = useState<Record<number, string>>({});
  return (
    <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
      <p className="text-sm font-semibold text-amber-950">Mùa tuyển sinh cũ chưa nối với đợt nào</p>
      <p className="mb-3 text-xs text-amber-900">Nối về một đợt để câu hỏi tư vấn và số liệu đi chung một chỗ.</p>
      <ul className="space-y-2">
        {seasons.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-2 text-sm">
            <span className="min-w-[180px] font-medium text-slate-800">{s.name}</span>
            <select aria-label={`Đợt nối với ${s.name}`} className="h-8 rounded-md border bg-white px-2 text-sm" value={choice[s.id] ?? ""} onChange={(e) => setChoice({ ...choice, [s.id]: e.target.value })}>
              <option value="">Chọn đợt…</option>
              {cycles.map((c) => <option key={c.id} value={c.id}>{c.cycleName} ({c.admissionYear})</option>)}
            </select>
            <Button size="sm" variant="outline" className="h-8 gap-1" disabled={!choice[s.id] || linkSeason.isPending}
              onClick={() => linkSeason.mutate({ seasonId: s.id, cycleId: choice[s.id]! }, {
                onSuccess: (r) => toast({ title: "Đã nối mùa tuyển sinh", description: r.inquiriesMoved ? `${r.inquiriesMoved} câu hỏi tư vấn chuyển sang đợt mới.` : undefined }),
                onError: (e) => toast({ title: "Không nối được", description: (e as Error).message, variant: "destructive" }),
              })}><Link2 className="h-3.5 w-3.5" />Nối</Button>
          </li>
        ))}
      </ul>
    </div>
  );
}
