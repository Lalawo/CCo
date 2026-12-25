import { Badge } from "@/components/ui/badge";
import type { MatchInfo, MatchTier } from "./api";

export const TIER_LABEL: Record<MatchTier, string> = { strong: "Rất phù hợp", good: "Phù hợp", possible: "Có thể phù hợp" };
const TIER_CLASS: Record<MatchTier, string> = {
  strong: "border-0 bg-emerald-100 text-emerald-800",
  good: "border-0 bg-sky-100 text-sky-800",
  possible: "border-0 bg-slate-100 text-slate-700",
};

export function TierBadge({ tier }: { tier: MatchTier }) {
  return <Badge className={TIER_CLASS[tier]}>{TIER_LABEL[tier]}</Badge>;
}

/** Why a posting and a profile were matched, in words. We show reasons and gaps, never a percentage. */
export function MatchNote({ match }: { match: Pick<MatchInfo, "tier" | "reasons" | "gaps"> }) {
  return (
    <div className="mt-2 space-y-1 text-xs">
      <div className="flex flex-wrap items-center gap-1.5">
        <TierBadge tier={match.tier} />
        {match.reasons.slice(0, 3).map((r) => <span key={r} className="text-emerald-800">✓ {r}</span>)}
      </div>
      {match.gaps.length > 0 && <p className="text-slate-500">Cần lưu ý: {match.gaps.slice(0, 2).join(" · ")}</p>}
    </div>
  );
}
