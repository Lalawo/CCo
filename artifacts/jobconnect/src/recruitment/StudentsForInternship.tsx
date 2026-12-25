import { useState } from "react";
import { Link } from "wouter";
import { ArrowRight, BadgeCheck, Search } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import PageHero from "@/components/public/PageHero";
import { Button } from "@/components/ui/button";
import { Empty, ErrorNote, Spinner, inputClass } from "./shared";
import { SCHEDULE_LABEL } from "./internships";
import { PURPOSE_LABEL } from "./internship-requests";
import { Skills } from "./internship-listing-ui";
import { placeText, useListingPreview } from "./internship-listings";
import { SampleListingCards, SampleSection, useInternshipSamples } from "./internship-samples";

/** Trang công khai cho doanh nghiệp (INT-22): tóm tắt ẩn danh của những sinh viên đã cho phép hiện. */
export default function StudentsForInternship() {
  const [draft, setDraft] = useState("");
  const [q, setQ] = useState("");
  const list = useListingPreview(q || undefined);
  const data = list.data;
  const samples = useInternshipSamples().data?.listings ?? [];
  const search = (value: string) => { setDraft(value); setQ(value); };
  return (
    <PublicLayout>
      <PageHero crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Thực tập", href: "/thuc-tap" }, { label: "Sinh viên đang tìm nơi" }]} eyebrow="Dành cho doanh nghiệp" title="Sinh viên đang tìm nơi thực tập"
        description="Xem nhanh các bạn muốn làm gì và biết gì. Doanh nghiệp đã xác minh đọc được đơn đầy đủ kèm CV và gửi lời mời, không mất phí.">
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/employer/internship-students" className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#bd1e46] px-6 text-sm font-bold text-white hover:bg-[#a91840]">Xem đơn và CV<ArrowRight className="h-4 w-4" /></Link>
          <Link href="/student/internship-listing" className="inline-flex h-12 items-center rounded-xl border border-white/20 px-6 text-sm font-semibold text-white hover:bg-white/10">Tôi là sinh viên, đăng đơn</Link>
        </div>
      </PageHero>
      <div className="mx-auto w-full max-w-6xl px-4 py-10 sm:px-6">
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); setQ(draft.trim()); }}>
          <input aria-label="Ngành, kỹ năng hoặc mảng việc" className={inputClass} value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Ngành, kỹ năng hoặc mảng việc" /><Button type="submit"><Search className="mr-1.5 h-4 w-4" />Tìm</Button>
        </form>
        {!!data?.majors.length && <div className="mt-3 flex flex-wrap gap-2">{q && <button type="button" onClick={() => search("")} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm">Bỏ lọc</button>}{data.majors.map((m) => <button key={m.major} type="button" onClick={() => search(m.major)} className="rounded-full border border-slate-200 bg-white px-3 py-1 text-sm hover:border-[#bd1e46]">{m.major} ({m.n})</button>)}</div>}
        <div className="mt-6">
          {list.isLoading ? <Spinner /> : list.isError ? <ErrorNote error={list.error} onRetry={() => list.refetch()} /> : !data?.items.length ? (
            <Empty title={q ? "Chưa có bản tóm tắt nào khớp" : "Chưa có sinh viên nào chọn hiện công khai"} hint="Trang này chỉ hiện các bạn đã cho phép. Đăng nhập bằng tài khoản doanh nghiệp đã xác minh để xem đủ đơn, hoặc đăng tin để sinh viên tìm đến."
              action={<div className="flex flex-wrap justify-center gap-2"><Button asChild size="sm"><Link href="/employer/internship-students">Vào không gian doanh nghiệp</Link></Button><Button asChild size="sm" variant="outline"><Link href="/employer/jobs/create">Đăng tin thực tập</Link></Button></div>} />
          ) : (
            <ul className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">{data.items.map((l, i) => (
              <li key={i} className="flex flex-col rounded-2xl border border-[#e6e8ed] bg-white p-5">
                <h2 className="font-semibold text-[#141d2f]">{l.position}</h2>
                <p className="text-sm text-[#475467]">Ngành {l.major}{l.studyYear ? ` · năm ${l.studyYear}` : ""}</p>
                {l.verifiedBySchool && <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-emerald-700"><BadgeCheck className="h-3.5 w-3.5" />Trường xác nhận</p>}
                <div className="mt-3"><Skills items={l.skills} max={6} /></div>
                <p className="mt-3 text-xs leading-5 text-[#667085]">{PURPOSE_LABEL[l.purpose]}<br />{SCHEDULE_LABEL[l.workSchedule]}, từ tháng {l.startMonth.split("-").reverse().join("/")}, {l.weeks} tuần<br />{placeText(l)}</p>
              </li>
            ))}</ul>
          )}
        </div>
        {samples.length > 0 && !q && <SampleSection title="Một đơn xin thực tập gồm những gì" note="Các đơn dưới đây do CareerConnect viết để doanh nghiệp hình dung nội dung sẽ nhận được. Đây không phải sinh viên thật và không nhận lời mời."><SampleListingCards items={samples} /></SampleSection>}
        <section className="mt-10 rounded-2xl border border-[#f3c4d1] bg-[#fdf0f3] p-6">
          <h2 className="font-display text-xl font-bold text-[#141d2f]">Mời sinh viên trong ba bước</h2>
          <ol className="mt-3 grid gap-4 text-sm text-[#344054] sm:grid-cols-3">
            <li><strong>1. Xác minh công ty.</strong> Khai mã số thuế và hồ sơ. Việc này bảo vệ CV của sinh viên.</li>
            <li><strong>2. Khai nhu cầu.</strong> Ghi ngành nhận hoặc đăng tin thực tập, hệ thống xếp đơn phù hợp và nói rõ lý do.</li>
            <li><strong>3. Gửi lời mời.</strong> Sinh viên đồng ý thì hai bên nhắn tin, công ty nhận kèm điều kiện, nhà trường duyệt trên cùng hồ sơ.</li>
          </ol>
        </section>
      </div>
    </PublicLayout>
  );
}
