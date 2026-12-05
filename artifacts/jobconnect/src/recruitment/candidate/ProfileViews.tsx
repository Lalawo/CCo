import { Link } from "wouter";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { useProfileViews } from "../api";
import { Empty, ErrorNote, Logo, PageTitle, Spinner, formatDate, usePortalHref } from "../shared";

export default function CandidateProfileViews() {
  return <CandidateLayout><Content /></CandidateLayout>;
}

function Content() {
  const ph = usePortalHref();
  const views = useProfileViews();
  return (
    <div className="mx-auto max-w-3xl">
      <PageTitle title="Nhà tuyển dụng xem hồ sơ" subtitle="Các doanh nghiệp đã mở hồ sơ của bạn trong 90 ngày qua." />
      {views.isLoading ? <Spinner /> : views.isError ? <ErrorNote error={views.error} onRetry={() => views.refetch()} /> : !views.data?.length ? (
        <Empty title="Chưa có nhà tuyển dụng nào xem hồ sơ" hint="Hồ sơ đầy đủ và trạng thái “Đang tìm việc” giúp bạn được tìm thấy nhiều hơn." action={<Button asChild size="sm"><Link href={ph("/candidate/profile")}>Cập nhật hồ sơ</Link></Button>} />
      ) : (
        <ul className="space-y-3">
          {views.data.map((v) => (
            <li key={v.companyId} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4">
              <Logo src={v.companyLogo} name={v.companyName} />
              <div className="min-w-0 flex-1">
                <Link href={`/doanh-nghiep/${v.companyId}`} className="font-bold text-slate-900 hover:underline">{v.companyName}</Link>
                <p className="text-xs text-slate-500">{v.views} lượt xem · gần nhất {formatDate(v.lastViewedAt)}</p>
              </div>
              <Button asChild variant="outline" size="sm"><Link href={`/viec-lam?cong-ty=${v.companyId}`}>Việc đang tuyển</Link></Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
