import { useState } from "react";
import { Sparkles, UserPlus } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { Empty, ErrorNote, PageTitle, Spinner, inputClass } from "@/recruitment/shared";
import { SCHEDULE_LABEL, formatDay, formatVnd, useAllocation, useSchoolTerms, useSchoolWorkActions, type Offer } from "@/recruitment/internships";
import { ConfirmationLinkNote, useQueryParam } from "./internship-shared";

const TIER = { strong: ["Rất phù hợp", "bg-emerald-50 text-emerald-700"], good: ["Phù hợp", "bg-sky-50 text-sky-700"], possible: ["Có thể", "bg-slate-100 text-slate-600"] } as const;

/** Phân bổ theo chỉ tiêu (đường C): sinh viên nhờ trường ghép, chỉ tiêu doanh nghiệp khai, gợi ý ghép. */
export default function InternshipAllocationPage() {
  return <SchoolAdminLayout><Content /></SchoolAdminLayout>;
}

function Content() {
  const { schoolId, isSignedIn, isPending } = useSchoolAdminSchool();
  const terms = useSchoolTerms(schoolId);
  const [term, setTerm] = useQueryParam("term", "");
  const usable = terms.data?.filter((t) => t.allowedRoutes.includes("school_assigned") && t.status !== "archived") ?? [];
  const current = term || usable[0]?.publicId || "";
  const board = useAllocation(schoolId, current);
  const actions = useSchoolWorkActions(schoolId);
  const { toast } = useToast();
  const [selected, setSelected] = useState<string | null>(null);
  const [link, setLink] = useState<{ url: string; delivery: "sent" | "not_configured" | "failed" } | null>(null);

  if (!isSignedIn) return <Empty title="Đăng nhập bằng tài khoản quản trị trường" />;
  if (isPending || terms.isLoading) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" />;
  if (!usable.length) return <Empty title="Chưa có đợt nào cho phép trường phân bổ" hint="Khi tạo đợt, chọn hình thức Nhờ trường phân bổ." />;

  const data = board.data;
  const offer = data?.offers.find((o) => o.publicId === selected) ?? null;
  const suggestions = data?.suggestions.find((s) => s.offerPublicId === selected)?.matches ?? [];
  const assign = (registrationPublicId: string, o: Offer) => actions.allocate.mutate({ registrationPublicId, offerPublicId: o.publicId }, {
    onSuccess: (r) => { setLink({ url: r.confirmationUrl, delivery: r.emailDelivery }); toast({ title: `Đã phân bổ vào ${o.companyName}`, description: "Người hướng dẫn nhận link xác nhận." }); },
    onError: (e) => toast({ title: "Chưa phân bổ được", description: e.message, variant: "destructive" }),
  });
  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Phân bổ thực tập theo chỉ tiêu" subtitle="Chọn một chỉ tiêu của doanh nghiệp, xem gợi ý và ghép sinh viên. Doanh nghiệp xác nhận từng sinh viên qua email."
        actions={<select aria-label="Đợt" className={`${inputClass} w-auto min-w-56`} value={current} onChange={(e) => { setTerm(e.target.value); setSelected(null); }}>{usable.map((t) => <option key={t.publicId} value={t.publicId}>{t.name}</option>)}</select>} />
      {link && <ConfirmationLinkNote url={link.url} delivery={link.delivery} onClose={() => setLink(null)} />}
      {board.isLoading ? <Spinner /> : board.isError ? <ErrorNote error={board.error} onRetry={() => board.refetch()} /> : !data ? null : (
        <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
          <section>
            <h2 className="mb-2 text-sm font-semibold text-[#141d2f]">Chỉ tiêu doanh nghiệp ({data.offers.length})</h2>
            {!data.offers.length ? <Empty title="Chưa có doanh nghiệp nào khai chỉ tiêu" hint="Doanh nghiệp khai ở mục Thực tập sinh, thẻ Chỉ tiêu theo đợt của trường." /> : (
              <ul className="space-y-2">
                {data.offers.map((o) => {
                  const full = o.filled >= o.slots || o.status !== "open";
                  return (
                    <li key={o.publicId}>
                      <button type="button" onClick={() => setSelected(o.publicId)} aria-pressed={selected === o.publicId}
                        className={`w-full rounded-xl border p-3 text-left text-sm ${selected === o.publicId ? "border-[#bd1e46] bg-[#fdf0f3]" : "border-[#e6e8ed] bg-white"} ${full ? "opacity-60" : ""}`}>
                        <div className="flex items-start justify-between gap-2"><p className="font-semibold text-[#141d2f]">{o.companyName}{!o.companyVerified && <span className="ml-1 text-xs font-normal text-amber-700">(chưa xác minh)</span>}</p><span className="font-display font-bold">{o.filled}/{o.slots}</span></div>
                        <p>{o.position}</p>
                        <p className="text-xs text-[#667085]">{o.majors.length ? o.majors.join(", ") : "Mọi ngành"} · {formatDay(o.startDate)} – {formatDay(o.endDate)} · {SCHEDULE_LABEL[o.workSchedule]} · {formatVnd(o.stipendVnd)}</p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
          <section>
            <h2 className="mb-2 text-sm font-semibold text-[#141d2f]">Sinh viên chờ phân bổ ({data.candidates.length})</h2>
            {!data.candidates.length ? <Empty title="Không còn sinh viên nào chờ phân bổ" hint="Sinh viên chọn Nhờ trường phân bổ và đủ điều kiện sẽ hiện ở đây." /> : (
              <>
                {offer && suggestions.length > 0 && <p className="mb-2 flex items-center gap-1 text-xs text-[#667085]"><Sparkles className="h-3.5 w-3.5 text-[#bd1e46]" />Xếp theo mức phù hợp với {offer.companyName}</p>}
                <ul className="space-y-2">
                  {(offer && suggestions.length ? suggestions.map((m) => ({ m, c: data.candidates.find((c) => c.publicId === m.registrationPublicId) })).filter((x) => x.c) : data.candidates.map((c) => ({ m: null, c }))).map(({ m, c }) => (
                    <li key={c!.publicId} className="rounded-xl border border-[#e6e8ed] bg-white p-3 text-sm">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-[#141d2f]">{c!.fullName} <span className="font-normal text-[#667085]">· {c!.studentCode ?? "—"} · {c!.major ?? "chưa rõ ngành"}{c!.gpa ? ` · TB ${c!.gpa}` : ""}</span></p>
                          <p className="text-xs text-[#667085]">Rảnh {formatDay(c!.availableFrom)} – {formatDay(c!.availableTo)} · {SCHEDULE_LABEL[c!.workSchedule]}{c!.remoteOk ? " · nhận làm từ xa" : ""}</p>
                          {m && <p className="mt-1 text-xs"><span className={`mr-1 rounded-full px-2 py-0.5 font-semibold ${TIER[m.tier][1]}`}>{TIER[m.tier][0]}</span>{[...m.reasons, ...m.gaps.map((g) => `Lưu ý: ${g}`)].join(" · ")}</p>}
                        </div>
                        {offer && <Button size="sm" disabled={actions.allocate.isPending || offer.filled >= offer.slots || offer.status !== "open"} onClick={() => assign(c!.publicId, offer)}><UserPlus className="mr-1 h-3.5 w-3.5" />Ghép</Button>}
                      </div>
                    </li>
                  ))}
                </ul>
                {!offer && <p className="mt-2 text-xs text-[#667085]">Chọn một chỉ tiêu bên trái để xem gợi ý và ghép.</p>}
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
