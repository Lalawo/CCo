import { Link } from "wouter";
import CandidateLayout from "@/components/layout/CandidateLayout";
import { useMyInquiries, INQUIRY_STAGE_LABEL, INQUIRY_STAGE_STYLE } from "../admissions";
import { Empty, ErrorNote, PageTitle, Spinner, formatDate, formatDateTime } from "../shared";

/** ADS-13: câu hỏi tư vấn tuyển sinh của tôi và trả lời của trường. */
export default function CandidateAdmissionInquiries() {
  const inquiries = useMyInquiries();
  return (
    <CandidateLayout>
      <div className="mx-auto max-w-3xl">
        <PageTitle title="Tư vấn của tôi" subtitle="Câu hỏi tuyển sinh bạn đã gửi cho các trường và trả lời của trường." />
        {inquiries.isLoading ? <Spinner /> : inquiries.isError ? <ErrorNote error={inquiries.error} onRetry={() => inquiries.refetch()} /> : !inquiries.data?.length ? (
          <Empty title="Bạn chưa gửi câu hỏi tư vấn nào" hint="Mở trang tuyển sinh của một trường và bấm “Hỏi tư vấn tuyển sinh”." action={<Link href="/tuyen-sinh" className="text-sm font-semibold text-violet-700 hover:underline">Xem tuyển sinh</Link>} />
        ) : (
          <ul className="space-y-3">
            {inquiries.data.map((item) => (
              <li key={item.publicId} className="rounded-2xl border border-slate-200 bg-white p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <Link href={`/tuyen-sinh/${item.schoolId}`} className="font-semibold text-slate-900 hover:underline">{item.schoolName}</Link>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${INQUIRY_STAGE_STYLE[item.stage]}`}>{INQUIRY_STAGE_LABEL[item.stage]}</span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">Gửi {formatDateTime(item.createdAt)}{item.interest ? ` · ${item.interest}` : ""}</p>
                {item.question && <p className="mt-2 whitespace-pre-line rounded-xl bg-slate-50 p-3 text-sm text-slate-800">{item.question}</p>}
                {item.reply ? (
                  <div className="mt-2 rounded-xl border border-emerald-100 bg-emerald-50/60 p-3 text-sm">
                    <p className="text-xs font-semibold text-emerald-800">Trường trả lời {item.repliedAt ? formatDate(item.repliedAt) : ""}</p>
                    <p className="mt-1 whitespace-pre-line text-slate-800">{item.reply}</p>
                  </div>
                ) : <p className="mt-2 text-xs text-slate-500">Trường chưa trả lời. Bạn sẽ nhận thông báo khi có trả lời.</p>}
              </li>
            ))}
          </ul>
        )}
      </div>
    </CandidateLayout>
  );
}
