import { useState } from "react";
import { Link } from "wouter";
import { BadgeCheck, Mail, Phone, Search } from "lucide-react";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { SCHOOL_ADMIN_ROUTES } from "@/components/layout/school-admin-navigation";
import { Button } from "@/components/ui/button";
import { useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { useSchoolPartners } from "@/recruitment/api";
import { Empty, ErrorNote, PageTitle, Spinner, formatDate, inputClass } from "@/recruitment/shared";

/** Doanh nghiệp đối tác: chỉ gồm nơi đã nhận, đang chờ nhận hoặc đã báo chỉ tiêu nhận sinh viên của trường. */
export default function SchoolAdminCompanies() {
  return <SchoolAdminLayout><Content /></SchoolAdminLayout>;
}

function Content() {
  const { schoolId, isSignedIn, isPending } = useSchoolAdminSchool();
  const partners = useSchoolPartners(schoolId ?? 0);
  const [q, setQ] = useState("");

  if (!isSignedIn) return <Empty title="Đăng nhập bằng tài khoản quản trị trường để xem doanh nghiệp đối tác" />;
  if (isPending || partners.isLoading) return <Spinner />;
  if (!schoolId) return <Empty title="Tài khoản chưa gắn với trường nào" />;
  if (partners.isError || !partners.data) return <ErrorNote error={partners.error} onRetry={() => partners.refetch()} />;
  const all = partners.data.items;
  const shown = all.filter((c) => `${c.name} ${c.industry ?? ""}`.toLowerCase().includes(q.trim().toLowerCase()));

  return (
    <div className="mx-auto max-w-6xl">
      <PageTitle title="Doanh nghiệp đối tác" subtitle="Tổng hợp từ thỏa thuận thực tập và chỉ tiêu doanh nghiệp gửi cho các đợt của trường."
        actions={<Button asChild size="sm" variant="outline"><Link href={SCHOOL_ADMIN_ROUTES.internships}>Sinh viên thực tập</Link></Button>} />
      {all.length === 0 ? (
        <Empty title="Chưa có doanh nghiệp nào nhận sinh viên của trường"
          hint="Khi sinh viên khai nơi thực tập hoặc doanh nghiệp gửi chỉ tiêu cho đợt của trường, doanh nghiệp sẽ hiện ở đây."
          action={<Button asChild size="sm"><Link href={SCHOOL_ADMIN_ROUTES.internships}>Mở đợt thực tập</Link></Button>} />
      ) : <>
        {all.length > 6 && <label className="relative mb-4 block max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-[#98a2b3]" />
          <input aria-label="Tìm doanh nghiệp" className={`${inputClass} pl-9`} placeholder="Tên hoặc lĩnh vực" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>}
        {shown.length === 0 && <Empty title="Không có doanh nghiệp phù hợp" />}
        <ul className="grid gap-4 md:grid-cols-2">
          {shown.map((c) => (
            <li key={c.companyId ?? c.name} className="rounded-2xl border border-[#e6e8ed] bg-white p-5">
              <h2 className="flex flex-wrap items-center gap-2 font-display text-base font-bold text-[#141d2f]">
                {c.companyId ? <Link href={`/doanh-nghiep/${c.companyId}`} className="hover:text-[#bd1e46]">{c.name}</Link> : c.name}
                {c.verified && <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700"><BadgeCheck className="h-4 w-4" />Đã xác minh</span>}
              </h2>
              <p className="text-sm text-[#667085]">{c.companyId ? c.industry ?? "Chưa khai lĩnh vực" : "Chưa có trên CareerConnect, do sinh viên khai"}</p>
              <dl className="mt-4 grid grid-cols-4 gap-2 text-center">
                {([["Đang thực tập", c.current], ["Đã xong", c.completed], ["Chờ duyệt", c.pending], ["Chỉ tiêu mở", c.openSlots]] as const).map(([label, n]) => (
                  <div key={label} className="flex flex-col-reverse rounded-lg bg-[#f8f9fb] px-1 py-2"><dt className="text-[11px] text-[#667085]">{label}</dt><dd className="font-display text-lg font-bold">{n}</dd></div>
                ))}
              </dl>
              {c.contactName && <div className="mt-4 text-sm text-[#475467]">
                <p>Người hướng dẫn gần nhất: <strong className="text-[#141d2f]">{c.contactName}</strong></p>
                <p className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                  {c.contactEmail && <a className="inline-flex items-center gap-1.5 break-all hover:text-[#bd1e46]" href={`mailto:${c.contactEmail}`}><Mail className="h-4 w-4 shrink-0" />{c.contactEmail}</a>}
                  {c.contactPhone && <a className="inline-flex items-center gap-1.5 hover:text-[#bd1e46]" href={`tel:${c.contactPhone}`}><Phone className="h-4 w-4 shrink-0" />{c.contactPhone}</a>}
                </p>
              </div>}
              <p className="mt-3 text-xs text-[#667085]">Hoạt động gần nhất {formatDate(c.lastActivityAt)}</p>
            </li>
          ))}
        </ul>
      </>}
    </div>
  );
}
