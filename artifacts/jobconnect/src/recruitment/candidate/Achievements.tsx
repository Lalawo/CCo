import { useState } from "react";
import { Link } from "wouter";
import { Award, Check, CheckCircle2, Circle, Copy, Flame, Lock, UserPlus } from "lucide-react";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAchievements, useCandidateActions, useFollowedCompanies, useReferral } from "../api";
import { Empty, ErrorNote, Logo, PageTitle, Spinner, inputClass, usePortalHref } from "../shared";

export default function CandidateAchievements() {
  return <CandidateLayout><Content /></CandidateLayout>;
}

function Content() {
  const ph = usePortalHref();
  const achievements = useAchievements();
  const followed = useFollowedCompanies();
  if (achievements.isLoading) return <Spinner />;
  if (achievements.isError || !achievements.data) return <ErrorNote error={achievements.error} onRetry={() => achievements.refetch()} />;
  const a = achievements.data;
  const earned = a.badges.filter((b) => b.earned).length;
  const todo = a.steps.filter((s) => !s.done);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <PageTitle title="Thành tích & mời bạn" subtitle="Mọi con số ở đây được tính từ hoạt động thật của bạn trên CareerConnect." />

      <div className="grid gap-4 md:grid-cols-3">
        <section className="rounded-2xl border border-orange-200 bg-orange-50 p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-orange-800"><Flame className="h-4 w-4" />Chuỗi ngày hoạt động</p>
          <p className="mt-2 text-3xl font-extrabold text-orange-900">{a.streakDays} <span className="text-base font-semibold">ngày</span></p>
          <p className="mt-1 text-sm text-orange-800">Kỷ lục của bạn: {a.bestStreakDays} ngày. Mỗi ngày ghé xem việc mới để giữ chuỗi.</p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="flex items-center gap-2 text-sm font-semibold text-slate-700"><Award className="h-4 w-4" />Huy hiệu</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{earned}<span className="text-base font-semibold text-slate-500"> / {a.badges.length}</span></p>
          <p className="mt-1 text-sm text-slate-600">Huy hiệu mở khi bạn hoàn thành hoạt động tương ứng.</p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-sm font-semibold text-slate-700">Mức hoàn thiện hồ sơ</p>
          <p className="mt-2 text-3xl font-extrabold text-slate-900">{a.completeness}%</p>
          <div className="mt-2 h-2 rounded-full bg-slate-100" role="progressbar" aria-valuenow={a.completeness} aria-valuemin={0} aria-valuemax={100}><div className="h-2 rounded-full bg-emerald-500" style={{ width: `${a.completeness}%` }} /></div>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-bold text-slate-900">{todo.length ? `Còn ${todo.length} bước để hoàn thiện hồ sơ` : "Hồ sơ đã hoàn thiện"}</h2>
          {todo.length > 0 && <Button asChild size="sm"><Link href={ph("/candidate/profile")}>Cập nhật hồ sơ</Link></Button>}
        </div>
        <ul className="grid gap-1.5 text-sm sm:grid-cols-2">
          {a.steps.map((s) => <li key={s.key} className={`flex items-center gap-2 ${s.done ? "text-emerald-700" : "text-slate-600"}`}>{s.done ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <Circle className="h-4 w-4 shrink-0" />}{s.label}</li>)}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 font-bold text-slate-900">Huy hiệu</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {a.badges.map((b) => (
            <li key={b.key} className={`rounded-2xl border p-4 ${b.earned ? "border-emerald-200 bg-emerald-50" : "border-slate-200 bg-white"}`}>
              <p className="flex items-center gap-2 font-semibold text-slate-900">
                <span className={`flex h-8 w-8 items-center justify-center rounded-full ${b.earned ? "bg-emerald-600 text-white" : "bg-slate-100 text-slate-400"}`}>{b.earned ? <Check className="h-4 w-4" /> : <Lock className="h-4 w-4" />}</span>{b.title}
              </p>
              <p className="mt-1.5 text-sm text-slate-600">{b.description}</p>
              {!b.earned && b.target > 1 && <>
                <div className="mt-2 h-1.5 rounded-full bg-slate-100"><div className="h-1.5 rounded-full bg-slate-400" style={{ width: `${(b.current / b.target) * 100}%` }} /></div>
                <p className="mt-1 text-xs text-slate-500">{b.current} / {b.target}</p>
              </>}
            </li>
          ))}
        </ul>
      </section>

      <ReferralCard />

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-bold text-slate-900">Doanh nghiệp đang theo dõi</h2>
        {followed.isLoading ? <Spinner /> : !followed.data?.length
          ? <Empty title="Bạn chưa theo dõi doanh nghiệp nào" hint="Theo dõi để nhận thông báo ngay khi doanh nghiệp đăng tin mới." action={<Button asChild variant="outline" size="sm"><Link href="/doanh-nghiep">Khám phá doanh nghiệp</Link></Button>} />
          : <ul className="grid gap-2 sm:grid-cols-2">{followed.data.map((c) => (
              <li key={c.id}><Link href={`/doanh-nghiep/${c.id}`} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3 hover:bg-slate-50"><Logo src={c.logo} name={c.name} /><span className="min-w-0"><span className="block truncate font-semibold text-slate-900">{c.name}</span><span className="block truncate text-xs text-slate-500">{c.industry} · {c.province}</span></span></Link></li>
            ))}</ul>}
      </section>
    </div>
  );
}

function ReferralCard() {
  const referral = useReferral();
  const actions = useCandidateActions();
  const { toast } = useToast();
  const [code, setCode] = useState("");
  if (referral.isLoading) return <Spinner />;
  if (!referral.data?.code) return null;
  const r = referral.data;
  const link = `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, "")}/sign-up?ref=${r.code}`;
  const copy = async (text: string, what: string) => {
    try { await navigator.clipboard.writeText(text); toast({ title: `Đã sao chép ${what}` }); }
    catch { toast({ title: "Không sao chép được", description: "Hãy chọn và sao chép thủ công.", variant: "destructive" }); }
  };
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <h2 className="flex items-center gap-2 font-bold text-slate-900"><UserPlus className="h-4 w-4" />Mời bạn bè</h2>
      <p className="mt-1 text-sm text-slate-600">Bạn đã mời được <strong className="text-slate-900">{r.invited}</strong> người. Gửi liên kết hoặc mã bên dưới; bạn của bạn nhập mã trong 7 ngày đầu sau khi tạo tài khoản.</p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <code className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-lg font-bold tracking-widest text-slate-900">{r.code}</code>
        <Button variant="outline" size="sm" onClick={() => copy(r.code!, "mã giới thiệu")}><Copy className="mr-1 h-4 w-4" />Sao chép mã</Button>
        <Button variant="outline" size="sm" onClick={() => copy(link, "liên kết mời")}><Copy className="mr-1 h-4 w-4" />Sao chép liên kết</Button>
      </div>
      {r.canClaim && (
        <form className="mt-4 flex flex-wrap items-end gap-2 border-t border-slate-100 pt-4" onSubmit={(e) => {
          e.preventDefault();
          actions.claimReferral.mutate(code.trim().toUpperCase(), {
            onSuccess: (res) => { toast({ title: `Đã ghi nhận lời mời của ${res.inviterName}` }); setCode(""); },
            onError: (err) => toast({ title: "Không ghi nhận được mã", description: err.message, variant: "destructive" }),
          });
        }}>
          <label className="text-sm"><span className="mb-1 block font-medium text-slate-700">Bạn được ai mời? Nhập mã của họ</span><input className={`${inputClass} w-48 uppercase tracking-widest`} maxLength={8} value={code} onChange={(e) => setCode(e.target.value)} placeholder="8 ký tự" /></label>
          <Button type="submit" size="sm" disabled={code.trim().length !== 8 || actions.claimReferral.isPending}>Xác nhận</Button>
        </form>
      )}
    </section>
  );
}
