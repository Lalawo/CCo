import { useEffect, useState } from "react";
import { Link } from "wouter";
import { SignIn, useAuth } from "@clerk/react";
import { BriefcaseBusiness, GraduationCap, LockKeyhole, School, ShieldCheck, UserRound } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { ClerkAppearance } from "@/pages/Auth";
import { dialogCallbackTarget, gateFor, resolveGateDestination, type GateTarget } from "@/lib/auth-gate";

const ICONS = { employer: BriefcaseBusiness, school: School, candidate: UserRound, student: GraduationCap, admin: ShieldCheck };
const SIGN_UP_TYPE: Partial<Record<GateTarget["audience"], string>> = { employer: "employer", school: "school", candidate: "candidate", student: "student" };

/**
 * Catches clicks on links into a workspace (post a job, employer, school, candidate…). Signed-in
 * visitors go straight through; everyone else gets a sign-in dialog and lands on the page they
 * wanted afterwards.
 */
export default function SignInGate() {
  const { isLoaded, isSignedIn } = useAuth();
  const [pending, setPending] = useState<{ path: string; gate: GateTarget } | null>(null);

  useEffect(() => {
    const target = dialogCallbackTarget(window.location.hash);
    if (target) window.location.replace(`${import.meta.env.BASE_URL.replace(/\/$/, "")}${target}`);
  }, []);

  useEffect(() => {
    if (!isLoaded || isSignedIn) return;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest?.("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank" || anchor.origin !== window.location.origin) return;
      const path = `${anchor.pathname}${anchor.search}`;
      const gate = gateFor(path);
      if (!gate) return;
      event.preventDefault();
      event.stopPropagation();
      setPending({ path, gate });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [isLoaded, isSignedIn]);

  if (!pending) return null;
  const destination = resolveGateDestination(pending.path);
  const next = encodeURIComponent(destination);
  const Icon = ICONS[pending.gate.audience];
  const type = SIGN_UP_TYPE[pending.gate.audience];
  const signUpUrl = `/sign-up?${type ? `type=${type}&` : ""}next=${next}`;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) setPending(null); }}>
      <DialogContent className="max-h-[92dvh] max-w-[440px] overflow-y-auto rounded-[24px] border-0 p-0 [&>button]:text-white [&>button]:opacity-80" data-testid="dialog-sign-in-gate">
        <div className="relative overflow-hidden rounded-t-[24px] bg-[#0b1220] px-6 pb-5 pt-6 text-white">
          <div aria-hidden className="absolute -right-10 -top-12 h-40 w-40 rounded-full bg-[#bd1e46]/40 blur-2xl" />
          <span className="relative flex h-11 w-11 items-center justify-center rounded-2xl bg-white/10 ring-1 ring-white/15"><Icon className="h-5 w-5" /></span>
          <DialogTitle className="relative mt-3 font-display text-xl font-bold">{pending.gate.title}</DialogTitle>
          <DialogDescription className="relative mt-1 text-[13px] leading-6 text-white/70">{pending.gate.hint}</DialogDescription>
        </div>
        <div className="px-4 pb-5 pt-4">
          <SignIn routing="hash" forceRedirectUrl={`/auth/complete?next=${next}`} signUpForceRedirectUrl={`/auth/complete?flow=signup&next=${next}`} signUpUrl={signUpUrl} appearance={ClerkAppearance()} />
          <p className="mt-3 flex items-center justify-center gap-1.5 text-center text-xs text-[#667085]">
            <LockKeyhole className="h-3.5 w-3.5" />Chưa có tài khoản?
            <Link href={signUpUrl} onClick={() => setPending(null)} className="font-semibold text-[#bd1e46] hover:underline" data-testid="link-gate-sign-up">Đăng ký miễn phí</Link>
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}
