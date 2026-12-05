import { useUser } from "@clerk/react";
import { Link } from "wouter";
import { AlertCircle, Loader2, RefreshCw, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";

export default function SchoolAccessGate({ access }: { access: ReturnType<typeof useSchoolAdminSchool> }) {
  const { user } = useUser();
  if (!access.isAuthLoaded || (access.isSignedIn && access.isPending)) {
    return <div className="mx-auto flex max-w-xl items-center gap-3 rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-600">
      <Loader2 className="h-5 w-5 animate-spin text-violet-600" />Đang kiểm tra trường được cấp quyền...
    </div>;
  }
  if (!access.isSignedIn) {
    return <div className="mx-auto max-w-xl rounded-2xl border border-amber-200 bg-white p-6" role="alert">
      <ShieldAlert className="h-7 w-7 text-amber-600" />
      <h1 className="mt-3 text-xl font-bold text-slate-900">Cần đăng nhập tài khoản trường</h1>
      <p className="mt-2 text-sm text-slate-600">Portal School Admin chỉ hiển thị dữ liệu trường gắn với phiên Clerk của bạn. Tài khoản dùng thử không cấp quyền truy cập dữ liệu giáo dục.</p>
      <Link href="/sign-in" className="mt-4 inline-flex rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-500">Đăng nhập tài khoản trường</Link>
    </div>;
  }
  if (access.isError || !access.school) {
    return <div className="mx-auto max-w-xl rounded-2xl border border-rose-200 bg-white p-6" role="alert">
      <AlertCircle className="h-7 w-7 text-rose-600" />
      <h1 className="mt-3 text-xl font-bold text-slate-900">Chưa xác định được trường của bạn</h1>
      <p className="mt-2 text-sm text-slate-600">{access.error instanceof Error ? access.error.message : "Không thể tải quyền trường. Vui lòng thử lại."}</p>
      {user?.id && <p className="mt-3 break-all rounded-xl bg-slate-50 px-3 py-2 font-mono text-xs text-slate-700">Mã Clerk để người vận hành cấp quyền: {user.id}</p>}
      <Button variant="outline" className="mt-4" onClick={() => access.refetch()}><RefreshCw className="h-4 w-4" />Thử lại</Button>
    </div>;
  }
  return null;
}