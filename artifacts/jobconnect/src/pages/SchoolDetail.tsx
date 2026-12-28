import { useGetSchool, getGetSchoolQueryKey, useListInternships, getListInternshipsQueryKey } from "@workspace/api-client-react";
import BrandAvatar from "@/components/public/BrandAvatar";
import SchoolCover from "@/components/public/SchoolCover";
import { useParams, Link } from "wouter";
import { UpcomingEvents } from "@/recruitment/EventsPage";
import PublicLayout from "@/components/layout/PublicLayout";
import { Building2, CalendarDays, ChevronRight, Clock, Compass, Globe, GraduationCap, Landmark, MapPin, Scale, Target, Users, Wallet, BookOpen } from "lucide-react";
import HutechOverview from "@/components/schools/HutechOverview";
import { HUTECH_SCHOOL_ID } from "@/data/hutech-admissions";
import { shortMethod, tuitionText, viDate } from "@/components/admissions/AdmissionCycleView";
import { useSchoolAdmissions } from "@/recruitment/admissions";
import { DetailHero, DetailLayout, DetailSection, DetailText, FactList, SideCard, heroPrimary, heroSecondary } from "@/components/public/Detail";
import { usePageView } from "@/recruitment/tracking";

const EXPLORE_LINKS = [
  { label: "Ngành học đang tuyển sinh", href: "/nganh-hoc", icon: BookOpen },
  { label: "Tra cứu điểm chuẩn", href: "/diem-chuan", icon: Target },
  { label: "So sánh với trường khác", href: "/so-sanh/truong-hoc", icon: Scale },
];

export default function SchoolDetail() {
  const { id } = useParams<{ id: string }>();
  const schoolId = Number(id);
  const { data: school, isLoading } = useGetSchool(schoolId, { query: { queryKey: getGetSchoolQueryKey(schoolId) } });
  usePageView("school", school?.id);
  const { data: availableInternships } = useListInternships({ limit: 100 }, { query: { queryKey: getListInternshipsQueryKey({ limit: 100 }) } });
  const internships = availableInternships?.filter(internship => internship.schoolId === schoolId) ?? [];

  if (isLoading) {
    return <PublicLayout><div className="mx-auto max-w-6xl px-4 py-10"><div className="h-96 animate-pulse rounded-2xl bg-slate-100" /></div></PublicLayout>;
  }

  if (!school) {
    return (
      <PublicLayout>
        <div className="mx-auto max-w-xl px-4 py-20 text-center">
          <p className="font-semibold text-[#1d2939]">Không tìm thấy trường.</p>
          <Link href="/truong-hoc" className="mt-3 inline-block text-sm font-semibold text-[#bd1e46] hover:underline">Về danh sách trường</Link>
        </div>
      </PublicLayout>
    );
  }

  const isHutech = school.code ? school.code === "DKC" : schoolId === HUTECH_SCHOOL_ID;
  const students = isHutech ? "Chưa xác minh" : school.studentCount ? school.studentCount.toLocaleString("vi-VN") : "Chưa cập nhật";
  const logo = <BrandAvatar name={school.name} src={school.logo} kind="school" className="h-14 w-14" />;

  return (
    <PublicLayout>
      <DetailHero
        crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Tuyển sinh", href: "/tuyen-sinh" }, { label: "Trường học", href: "/truong-hoc" }, { label: school.name }]}
        logo={logo}
        title={school.name}
        subtitle={[school.type, school.ownership, school.code ? `Mã trường ${school.code}` : null].filter(Boolean).join(" · ")}
        chips={[
          { icon: MapPin, label: school.province || "Chưa cập nhật" },
          { icon: Users, label: `${students} sinh viên` },
          ...(school.establishedYear ? [{ icon: CalendarDays, label: `Thành lập ${school.establishedYear}` }] : []),
        ]}
        actions={<>
          <Link href={`/tuyen-sinh/${school.id}`} className={heroPrimary}><GraduationCap className="h-4 w-4" />Thông tin tuyển sinh</Link>
          {school.website && <a href={school.website} target="_blank" rel="noopener noreferrer" className={heroSecondary}><Globe className="h-4 w-4" />Website trường</a>}
        </>}
      />

      <DetailLayout
        aside={<>
          <SideCard title="Thông tin trường">
            <FactList items={[
              { icon: Landmark, label: "Loại hình", value: [school.type, school.ownership].filter(Boolean).join(" · ") || "Chưa cập nhật" },
              { icon: MapPin, label: "Địa chỉ", value: school.address || school.province || "Chưa cập nhật" },
              { icon: CalendarDays, label: "Năm thành lập", value: school.establishedYear || "Chưa cập nhật" },
              { icon: Users, label: "Số sinh viên", value: students },
              { icon: Globe, label: "Website", value: school.website ? <a href={school.website} target="_blank" rel="noopener noreferrer" className="break-all text-[#bd1e46] hover:underline">{school.website.replace(/^https?:\/\//, "")}</a> : "Chưa cập nhật" },
            ]} />
          </SideCard>
          <SideCard title="Khám phá thêm">
            <ul className="-mx-2 space-y-1">
              {[{ label: "So sánh trên Bản đồ 360°", href: `/dinh-huong/ban-do-360?truong=${schoolId}`, icon: Compass }, ...EXPLORE_LINKS].map(({ label, href, icon: Icon }) => (
                <li key={href}>
                  <Link href={href} className="flex items-center gap-3 rounded-xl px-2 py-2 text-sm font-medium text-[#344054] hover:bg-[#f6f7f9] hover:text-[#bd1e46]">
                    <Icon className="h-4 w-4 text-[#bd1e46]" />{label}<ChevronRight className="ml-auto h-4 w-4 text-[#c0c6d0]" />
                  </Link>
                </li>
              ))}
            </ul>
          </SideCard>
        </>}
      >
        <DetailSection title="Giới thiệu" icon={Building2}>{school.coverImage && <SchoolCover name={school.name} src={school.coverImage} className="mb-4 aspect-[21/9]" />}<DetailText text={school.description} empty="Trường chưa cập nhật phần giới thiệu." /></DetailSection>

        <AdmissionSummary schoolId={school.id} />

        <UpcomingEvents schoolId={school.id} />

        {isHutech && <HutechOverview />}

        <DetailSection title={`Cơ hội thực tập từ trường${internships.length ? ` (${internships.length})` : ""}`} icon={GraduationCap}>
          {internships.length === 0 ? (
            <p className="text-sm text-[#667085]">Trường chưa đăng cơ hội thực tập. <Link href="/thuc-tap" className="font-semibold text-[#bd1e46] hover:underline">Xem tất cả thực tập</Link></p>
          ) : (
            <div className="space-y-3">
              {internships.map((internship) => (
                <Link key={internship.id} href={`/thuc-tap/${internship.id}`} className="group flex items-start justify-between gap-3 rounded-xl border border-[#e6e8ed] p-4 transition hover:border-[#e3a3b4] hover:bg-[#fff7f9]">
                  <div className="min-w-0">
                    <h3 className="text-[15px] font-semibold text-[#1d2939] group-hover:text-[#bd1e46]">{internship.title}</h3>
                    {internship.companyName && <p className="mt-0.5 text-sm text-[#667085]">{internship.companyName}</p>}
                    <div className="mt-2 flex flex-wrap gap-2 text-xs">
                      {internship.duration && <span className="inline-flex items-center gap-1 rounded-full bg-[#f2f4f7] px-2.5 py-1 text-[#475467]"><Clock className="h-3 w-3" />{internship.duration}</span>}
                      {internship.stipend ? <span className="inline-flex items-center gap-1 rounded-full bg-[#fdf0f3] px-2.5 py-1 font-semibold text-[#bd1e46]"><Wallet className="h-3 w-3" />{internship.stipend.toLocaleString("vi-VN")} đ/tháng</span> : null}
                    </div>
                  </div>
                  <span className="shrink-0 text-sm font-semibold text-[#bd1e46]">Xem chi tiết</span>
                </Link>
              ))}
            </div>
          )}
        </DetailSection>
      </DetailLayout>
    </PublicLayout>
  );
}

/** Tóm tắt đợt tuyển sinh trường đang công bố; chưa có đợt nào thì không hiện mục này. */
function AdmissionSummary({ schoolId }: { schoolId: number }) {
  const cycle = useSchoolAdmissions(schoolId).data?.cycles[0];
  if (!cycle) return null;
  const fees = cycle.quotas.filter((q) => q.tuitionAmount != null).sort((a, b) => a.tuitionAmount! - b.tuitionAmount!);
  const facts = [
    ["Chỉ tiêu", cycle.totalQuota.toLocaleString("vi-VN")], ["Ngành tuyển", String(new Set(cycle.quotas.map((q) => q.programId)).size)],
    ["Học phí từ", fees[0] ? tuitionText(fees[0].tuitionAmount!, fees[0].tuitionPeriod) : "Chưa công bố"], ["Hạn hồ sơ", viDate(cycle.endDate) || "Chưa công bố"],
  ];
  return (
    <DetailSection title={cycle.cycleName} icon={GraduationCap} action={<Link href={`/tuyen-sinh/${schoolId}`} className="shrink-0 text-sm font-semibold text-[#bd1e46] hover:underline">Xem đầy đủ</Link>}>
      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">{facts.map(([label, value]) => <div key={label} className="rounded-xl bg-[#f8f9fb] p-3"><dt className="text-xs text-[#667085]">{label}</dt><dd className="mt-0.5 font-bold text-[#141d2f]">{value}</dd></div>)}</dl>
      <ul className="mt-4 flex flex-wrap gap-2">{cycle.methods.map((m) => <li key={m.id} className="rounded-full bg-[#fdf0f3] px-3 py-1 text-xs font-semibold text-[#bd1e46]">{shortMethod(m.name)}</li>)}</ul>
    </DetailSection>
  );
}
