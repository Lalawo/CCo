import { Link } from "wouter";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { Button } from "@/components/ui/button";
import { useCandidateActions, useSavedJobs } from "../api";
import { Empty, ErrorNote, PageTitle, PostingCard, Spinner, postingHref } from "../shared";

export default function CandidateSavedJobs() {
  return <CandidateLayout><Content /></CandidateLayout>;
}

function Content() {
  const saved = useSavedJobs();
  const actions = useCandidateActions();
  return (
    <div className="mx-auto max-w-4xl">
      <PageTitle title="Việc làm đã lưu" subtitle="Danh sách được đồng bộ theo tài khoản, dùng được trên mọi thiết bị." actions={<Button asChild size="sm"><Link href="/viec-lam">Tìm thêm việc làm</Link></Button>} />
      {saved.isLoading ? <Spinner /> : saved.isError ? <ErrorNote error={saved.error} onRetry={() => saved.refetch()} /> : !saved.data?.length ? (
        <Empty title="Bạn chưa lưu việc làm nào" hint="Bấm biểu tượng đánh dấu trên tin tuyển dụng để lưu lại và ứng tuyển sau." action={<Button asChild size="sm"><Link href="/viec-lam">Khám phá việc làm</Link></Button>} />
      ) : (
        <div className="space-y-3">
          {saved.data.map((posting) => (
            <PostingCard key={posting.publicId} posting={posting} saved onToggleSave={() => actions.toggleSaved.mutate({ publicId: posting.publicId, saved: false })}
              footer={<div className="mt-3">{posting.expired
                ? <Button asChild size="sm" variant="outline"><Link href={postingHref(posting)}>Xem lại tin</Link></Button>
                : <Button asChild size="sm"><Link href={postingHref(posting)}>Xem & ứng tuyển</Link></Button>}</div>} />
          ))}
        </div>
      )}
    </div>
  );
}
