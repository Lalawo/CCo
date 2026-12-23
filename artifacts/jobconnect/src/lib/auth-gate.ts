// Which public links need an account, and where the visitor lands once signed in.
export type GateTarget = { audience: "employer" | "school" | "candidate" | "student" | "admin"; title: string; hint: string };

const GATES: Array<[RegExp, GateTarget]> = [
  [/^\/(dang-tin|employer)(\/|$|\?)/, { audience: "employer", title: "Đăng nhập để tuyển dụng", hint: "Đăng tin, quản lý hồ sơ ứng viên và lịch phỏng vấn trong không gian nhà tuyển dụng." }],
  [/^\/school-admin(\/|$|\?)/, { audience: "school", title: "Đăng nhập không gian nhà trường", hint: "Quản lý trang trường, xác thực học vấn và theo dõi việc làm của sinh viên." }],
  [/^\/candidate(\/|$|\?)/, { audience: "candidate", title: "Đăng nhập không gian ứng viên", hint: "Theo dõi đơn ứng tuyển, hồ sơ và việc làm đã lưu." }],
  [/^\/student(\/|$|\?)/, { audience: "student", title: "Đăng nhập không gian sinh viên", hint: "Hồ sơ sinh viên, thực tập và lộ trình nghề nghiệp của bạn." }],
  [/^\/super-admin(\/|$|\?)/, { audience: "admin", title: "Đăng nhập quản trị", hint: "Khu vực dành cho quản trị viên nền tảng." }],
];

/** Returns the gate for an in-app path, or null when anyone may open it. */
export function gateFor(path: string): GateTarget | null {
  return GATES.find(([pattern]) => pattern.test(path))?.[1] ?? null;
}

/** Only same-site relative paths may be used as a post-login destination. */
export function safeNext(value: string | null | undefined): string | null {
  if (!value || !value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return null;
  return value;
}

/** `/dang-tin` is a shortcut; send people straight to the real page after login. */
export const resolveGateDestination = (path: string) => (path.startsWith("/dang-tin") ? "/employer/jobs/create" : path);


/** Where to go after sign-in: `?next=`, Clerk's `redirect_url`, or the `next` inside the address Clerk carries through Google and back. */
export function nextFromSearch(search: string, origin: string): string | null {
  const params = new URLSearchParams(search);
  const direct = safeNext(params.get("next")) ?? safeNext(params.get("redirect_url"));
  if (direct) return direct;
  for (const name of ["sign_in_force_redirect_url", "sign_up_force_redirect_url"]) {
    const value = params.get(name);
    if (!value) continue;
    try {
      const url = new URL(value, origin);
      const next = url.origin === origin ? safeNext(url.searchParams.get("next")) : null;
      if (next) return next;
    } catch { /* not an address: ignore */ }
  }
  return null;
}

/**
 * The sign-in dialog opens over any page, so Google returns to that page with `#/sso-callback?...`, where the dialog
 * is closed and nothing finishes the sign-in. The full sign-in page can finish it.
 */
export function dialogCallbackTarget(hash: string): string | null {
  const match = /^#\/sso-callback(\?.*)?$/.exec(hash);
  return match ? `/sign-in/sso-callback${match[1] ?? ""}` : null;
}
