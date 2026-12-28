import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link, useParams } from "wouter";
import { BookOpen, Globe, GraduationCap, MapPin, Target, Users } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import BrandAvatar from "@/components/public/BrandAvatar";
import { DETAIL_CONTAINER, DetailHero, DetailLayout, DetailSection, heroPrimary, heroSecondary } from "@/components/public/Detail";
import AdmissionCycleView, { ApplyCard, shortMethod, viDate } from "@/components/admissions/AdmissionCycleView";
import AdmissionInquiryForm from "@/recruitment/AdmissionInquiryForm";
import { useSchoolAdmissions, type PublicCycle, type PublicScore } from "@/recruitment/admissions";
import { usePageView } from "@/recruitment/tracking";
import HutechAdmissionDetail from "./HutechAdmissionDetail";
import { HUTECH_SCHOOL_ID } from "@/data/hutech-admissions";

type LegacyAdmission = {
  schoolName: string; province: string; description: string; contactPhone: string | null; website: string | null; seasonName: string; quota: number; startDate: string; endDate: string;
  methods: { method: string; quota: number }[]; timeline: { date: string; event: string }[];
};

/** Trang tuyển sinh của một trường. Đợt trường đã công bố là nguồn chính; mùa cũ chỉ hiện khi trường chưa có đợt nào (ADS-11). */
export default function AdmissionDetail() {
  const { id } = useParams<{ id: string }>();
  const schoolId = Number(id);
  const valid = Number.isInteger(schoolId) && schoolId > 0;
  const overview = useSchoolAdmissions(valid ? schoolId : null);
  usePageView("school", overview.data?.school ? schoolId : null);
  const [cycleId, setCycleId] = useState<string>();
  const hasCycle = !!overview.data?.cycles.length;
  const legacy = useQuery<LegacyAdmission | null>({
    queryKey: ["public-admission", schoolId],
    queryFn: async () => {
      const response = await fetch(`/api/admissions/${schoolId}`);
      if (response.status === 404) return null;
      if (!response.ok) throw new Error("Không tải được mùa tuyển sinh");
      return response.json();
    },
    enabled: valid && !overview.isLoading && !hasCycle, retry: false,
  });

  if (overview.isLoading || legacy.isLoading) return <PublicLayout><div className={`${DETAIL_CONTAINER} py-10`}><div className="h-96 animate-pulse rounded-2xl bg-slate-100" /></div></PublicLayout>;
  if (!hasCycle && schoolId === HUTECH_SCHOOL_ID) return <HutechAdmissionDetail />;
  const { school, cycles = [], scores = [], programs = [] } = overview.data ?? {};
  if (!school) return (
    <PublicLayout><div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="font-semibold text-[#1d2939]">{overview.isError && valid ? "Chưa tải được thông tin tuyển sinh." : "Không tìm thấy trường."}</p>
      <Link href="/tuyen-sinh" className="mt-3 inline-block text-sm font-semibold text-[#bd1e46] hover:underline">Về danh sách tuyển sinh</Link>
    </div></PublicLayout>
  );
  const cycle = cycles.find((c) => c.id === cycleId) ?? cycles[0];
  const old = cycle ? null : legacy.data ?? null;
  const cutoffYear = scores.length ? Math.max(...scores.map((s) => s.admissionYear)) : null;
  const programCount = new Set(cycle?.quotas.map((q) => q.programId)).size;

  return (
    <PublicLayout>
      <DetailHero
        crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Tuyển sinh", href: "/tuyen-sinh" }, { label: school.name }]}
        logo={<BrandAvatar name={school.name} src={school.logo} kind="school" className="h-14 w-14" />}
        title={school.name}
        subtitle={cycle ? cycle.cycleName : old ? old.seasonName : "Trường chưa công bố đợt tuyển sinh"}
        chips={[
          { icon: MapPin, label: school.province || "Chưa cập nhật" },
          ...(cycle ? [
            { icon: Users, label: `${cycle.totalQuota.toLocaleString("vi-VN")} chỉ tiêu`, tone: "brand" as const },
            { icon: BookOpen, label: `${programCount} ngành` }, { icon: GraduationCap, label: `${cycle.methods.length} phương thức` },
          ] : []),
          ...(cutoffYear ? [{ icon: Target, label: `Có điểm chuẩn ${cutoffYear}` }] : []),
        ]}
        actions={<>
          {cycle?.applyUrl && <a href={cycle.applyUrl} target="_blank" rel="noreferrer" className={heroPrimary}>Đăng ký xét tuyển</a>}
          <a href="#hoi-tu-van" className={cycle?.applyUrl ? heroSecondary : heroPrimary}>Hỏi tư vấn tuyển sinh</a>
          {school.website && <a href={school.website} target="_blank" rel="noopener noreferrer" className={heroSecondary}><Globe className="h-4 w-4" />Website trường</a>}
        </>}
      />
      {cycle && <SectionNav cycle={cycle} />}
      <DetailLayout
        aside={<>
          {cycle && <ApplyCard cycle={cycle} phone={school.contactPhone} />}
          <div id="hoi-tu-van" className="scroll-mt-28"><AdmissionInquiryForm schoolId={schoolId} programs={programs} methods={cycle?.methods ?? []} /></div>
          <Link href={`/truong-hoc/${schoolId}`} className="block rounded-2xl border border-[#e6e8ed] bg-white p-4 text-sm font-semibold text-[#1d2939] hover:border-[#bd1e46] hover:text-[#bd1e46]">Xem hồ sơ {school.name}</Link>
        </>}
      >
        {cycles.length > 1 && (
          <div className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]" role="tablist" aria-label="Đợt tuyển sinh">
            {cycles.map((c) => <button key={c.id} type="button" role="tab" aria-selected={c.id === cycle?.id} onClick={() => setCycleId(c.id)}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold ${c.id === cycle?.id ? "border-[#141d2f] bg-[#141d2f] text-white" : "border-[#d9dde5] bg-white text-[#475467] hover:border-[#bd1e46]"}`}>{c.cycleName}{c.cycleName.includes(String(c.admissionYear)) ? "" : ` · ${c.admissionYear}`}</button>)}
          </div>
        )}
        {cycle ? <AdmissionCycleView key={cycle.id} cycle={cycle} scores={scores} /> : old ? <LegacySeason data={old} /> : (
          <DetailSection title="Thông tin tuyển sinh"><p className="text-sm leading-6 text-[#475467]">Trường chưa công bố đợt tuyển sinh trên CareerConnect. Bạn vẫn gửi được câu hỏi cho phòng tuyển sinh ở bên cạnh.</p></DetailSection>
        )}
        {!cycle && scores.length > 0 && <ScoreList scores={scores} />}
        {scores.length > 0 && <Link href="/diem-chuan" className="inline-block px-1 text-sm font-semibold text-[#bd1e46] hover:underline">Tra cứu điểm chuẩn mọi trường</Link>}
      </DetailLayout>
    </PublicLayout>
  );
}

function SectionNav({ cycle }: { cycle: PublicCycle }) {
  const d = cycle.details;
  const items = [
    ["phuong-thuc", "Phương thức", cycle.methods.length], ["nganh", "Ngành và học phí", 1], ["lich", "Lịch", d.milestones?.length], ["dieu-kien", "Điều kiện", d.audience], ["ho-so", "Hồ sơ", d.documents?.length],
    ["hoc-bong", "Học bổng", d.scholarships], ["hoi-dap", "Hỏi đáp", d.faqs?.length],
  ].filter((i) => !!i[2]);
  return (
    <nav aria-label="Mục trong trang" className="border-b border-[#e6e8ed] bg-white">
      <div className={`${DETAIL_CONTAINER} flex gap-1 overflow-x-auto [scrollbar-width:none]`}>
        {items.map(([id, label]) => <a key={String(id)} href={`#${id}`} className="shrink-0 border-b-2 border-transparent px-3 py-3 text-sm font-semibold text-[#475467] hover:border-[#bd1e46] hover:text-[#bd1e46]">{label}</a>)}
      </div>
    </nav>
  );
}

function LegacySeason({ data }: { data: LegacyAdmission }) {
  return (
    <>
      <p role="note" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">Thông tin mùa cũ do trường tự khai, CareerConnect chưa xác minh. Hãy hỏi phòng tuyển sinh trước khi quyết định.</p>
      <DetailSection title={data.seasonName}><p className="text-sm text-[#475467]">Thời gian: <strong>{viDate(data.startDate)} đến {viDate(data.endDate)}</strong>. Chỉ tiêu: <strong>{data.quota.toLocaleString("vi-VN")}</strong>.</p></DetailSection>
      {data.methods.length > 0 && <DetailSection title="Phương thức tuyển sinh"><ul className="divide-y divide-[#eef0f3]">{data.methods.map((m) => <li key={m.method} className="flex justify-between gap-3 py-2.5 text-sm"><span>{m.method}</span><strong className="text-[#bd1e46]">{m.quota.toLocaleString("vi-VN")}</strong></li>)}</ul></DetailSection>}
      {data.timeline.length > 0 && <DetailSection title="Lịch tuyển sinh"><ul className="space-y-2 text-sm">{data.timeline.map((t) => <li key={`${t.date}-${t.event}`} className="flex gap-3"><span className="w-24 shrink-0 text-[#667085]">{viDate(t.date)}</span>{t.event}</li>)}</ul></DetailSection>}
    </>
  );
}

function ScoreList({ scores }: { scores: PublicScore[] }) {
  return (
    <DetailSection title="Điểm đã công bố">
      <ul className="divide-y divide-[#eef0f3] text-sm">{scores.slice(0, 40).map((s, i) => (
        <li key={i} className="flex justify-between gap-3 py-2.5"><span><span className="font-medium text-[#1d2939]">{s.programName}</span><span className="block text-xs text-[#667085]">{s.scoreType === "FLOOR" ? "Điểm sàn" : "Điểm chuẩn"} {s.admissionYear} · {shortMethod(s.methodLabel)}{s.combinationCode ? ` · ${s.combinationCode}` : ""}</span></span><strong className="tabular-nums text-[#bd1e46]">{s.score?.toLocaleString("vi-VN") ?? "Chưa có"}</strong></li>
      ))}</ul>
    </DetailSection>
  );
}
