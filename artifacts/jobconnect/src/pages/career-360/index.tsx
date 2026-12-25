import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, RotateCcw, X } from "lucide-react";
import { getGetSchoolQueryKey, useGetSchool } from "@workspace/api-client-react";
import PublicLayout from "@/components/layout/PublicLayout";
import PageHero from "@/components/public/PageHero";
import ScrollRow from "@/components/public/ScrollRow";
import { REF_SCHOOLS } from "@/data/admissions-2026";
import { newChoice } from "@/lib/career-360";
import CompareStep from "./CompareStep";
import FieldsStep from "./FieldsStep";
import MapStep, { angleProgress } from "./MapStep";
import { quietButton } from "./parts";
import ProfileStep from "./ProfileStep";
import ResultStep from "./ResultStep";
import SchoolsStep from "./SchoolsStep";
import { HeroOrbit } from "./HeroOrbit";
import { useCareer360 } from "./use-career-360";
import "./career-360.css";

const STEPS = [
  { id: "hieu-minh", label: "Hiểu mình" },
  { id: "nganh-hop", label: "Ngành hợp" },
  { id: "truong-hop", label: "Trường hợp" },
  { id: "so-sanh", label: "So sánh" },
  { id: "ban-do", label: "Tám góc" },
  { id: "ket-qua", label: "Lời khuyên" },
];
const stepFromHash = () => Math.max(0, STEPS.findIndex(step => `#${step.id}` === window.location.hash));

export default function Career360Page() {
  const map = useCareer360();
  const { state, inExample, updateOwn, closeExample } = map;
  const [step, setStep] = useState(stepFromHash);
  const [jumps, setJumps] = useState(0);
  const bodyRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sync = () => setStep(stepFromHash());
    window.addEventListener("hashchange", sync);
    window.addEventListener("popstate", sync);
    return () => { window.removeEventListener("hashchange", sync); window.removeEventListener("popstate", sync); };
  }, []);

  const go = (id: string) => {
    window.history.pushState(null, "", `${window.location.pathname}#${id}`);
    setStep(stepFromHash());
    setJumps(count => count + 1);
  };
  // Cuộn sau khi vẽ lại, vì mở hoặc đóng ví dụ làm thay đổi chiều cao phần đầu trang.
  useLayoutEffect(() => { if (jumps) bodyRef.current?.scrollIntoView({ block: "start" }); }, [jumps]);

  // Đường dẫn từ hồ sơ trường: ?truong=<id> thêm trường đó vào bàn so sánh.
  const [incoming, setIncoming] = useState(() => Number(new URLSearchParams(window.location.search).get("truong")) || 0);
  const school = useGetSchool(incoming, { query: { enabled: incoming > 0, queryKey: getGetSchoolQueryKey(incoming) } });
  useEffect(() => {
    if (!incoming || !school.data) return;
    const { id, name, code } = school.data;
    closeExample();
    updateOwn(current => current.choices.length >= 4 || current.choices.some(choice => choice.schoolId === id) ? current : { ...current, choices: [...current.choices, newChoice({ schoolId: id, schoolName: name, refCode: REF_SCHOOLS.some(item => item.code === code) ? code! : "", field: current.pinned[0] ?? "" })] });
    window.history.replaceState(null, "", `${window.location.pathname}#so-sanh`);
    setIncoming(0);
    setStep(stepFromHash());
  }, [incoming, school.data, closeExample, updateOwn]);

  const progress = Object.values(angleProgress(state.checks)).filter(value => value >= 1).length;
  const done = [map.code.length === 3 && Object.keys(state.profile.grades).length > 2 && state.profile.values.length === 3, state.pinned.length > 0, state.choices.length > 1, map.evaluations.length > 1 && map.evaluations.every(item => !item.missing.length), progress === 8, false];

  return (
    <PublicLayout>
      <PageHero
        containerClassName="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
        crumbs={[{ label: "Trang chủ", href: "/" }, { label: "Hướng nghiệp", href: "/dinh-huong/ban-than" }, { label: "Bản đồ 360°" }]}
        title="Bản đồ 360° chọn ngành, *chọn trường*"
        description="Nhập sở thích, điểm dự kiến và ngân sách. Em sẽ thấy khối ngành hợp, trường vừa sức, chi phí từng nơi và điều còn phải tìm hiểu."
        aside={<HeroOrbit />}
        testId="hero-career-360"
      >
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => go("hieu-minh")} className="inline-flex min-h-12 items-center gap-2 rounded-full bg-[#e0264f] px-6 text-[15px] font-bold text-white transition hover:bg-[#c51e4b]" data-testid="button-start-360">Bắt đầu với em <ArrowRight className="h-4 w-4" /></button>
          {!inExample && <button type="button" onClick={() => { map.openExample(); go("so-sanh"); }} className="inline-flex min-h-12 items-center rounded-full border border-white/30 px-6 text-[15px] font-semibold text-white transition hover:bg-white/10" data-testid="button-example-360">Xem thử ví dụ của Minh</button>}
        </div>
      </PageHero>
      <div ref={bodyRef} className="scroll-mt-16" />
      <nav aria-label="Các bước" className="sticky top-16 z-30 border-b border-[#e7e9ee] bg-white/95 backdrop-blur">
        <ScrollRow key={step} nowrap className="mx-auto max-w-7xl gap-1 px-3 sm:px-6 lg:px-8">
          {STEPS.map((item, index) => (
            <button key={item.id} type="button" onClick={() => go(item.id)} aria-current={index === step ? "true" : undefined} data-testid={`step-${item.id}`} className={`flex items-center gap-2 whitespace-nowrap border-b-[3px] px-3 py-3.5 text-[14px] font-semibold transition ${index === step ? "border-[#bd1e46] text-[#bd1e46]" : "border-transparent text-[#4a556b] hover:text-[#bd1e46]"}`}>
              <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold ${done[index] ? "bg-[#1f9d61] text-white" : index === step ? "bg-[#bd1e46] text-white" : "bg-[#eef0f4] text-[#4a556b]"}`}>{done[index] ? "✓" : index + 1}</span>{item.label}
            </button>
          ))}
        </ScrollRow>
      </nav>
      {inExample && (
        <div className="border-b border-[#f0d9b5] bg-[#fff8ec]" role="status" data-testid="example-banner">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-2 px-4 py-3 text-[13.5px] leading-5 text-[#7a4d0b] sm:px-6 lg:px-8">
            <p><b>Em đang xem ví dụ giả định.</b> Minh và các trường A, B, C không có thật. Điểm chuẩn ở bước Trường hợp là số liệu thật của năm 2026.</p>
            <button type="button" onClick={() => { closeExample(); go("hieu-minh"); }} className="inline-flex items-center gap-1.5 font-bold underline underline-offset-4" data-testid="button-close-example"><X className="h-4 w-4" />Đóng ví dụ, làm bản của em</button>
          </div>
        </div>
      )}
      <div className="cc-mesh">
        <div key={STEPS[step].id} className="c360-in mx-auto min-h-[60vh] max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
          {step === 0 && <ProfileStep map={map} />}
          {step === 1 && <FieldsStep map={map} onProfile={() => go("hieu-minh")} onSchools={() => go("truong-hop")} />}
          {step === 2 && <SchoolsStep map={map} go={go} />}
          {step === 3 && <CompareStep map={map} onResult={() => go("ket-qua")} onSchools={() => go("truong-hop")} />}
          {step === 4 && <MapStep map={map} />}
          {step === 5 && <ResultStep map={map} go={go} />}
          <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-[#dfe3ea] pt-5">
            {step > 0 ? <button type="button" onClick={() => go(STEPS[step - 1].id)} className={quietButton}><ArrowLeft className="h-4 w-4" />{STEPS[step - 1].label}</button> : <span />}
            {step < STEPS.length - 1 && <button type="button" onClick={() => go(STEPS[step + 1].id)} className={quietButton} data-testid="button-next-step">{STEPS[step + 1].label}<ArrowRight className="h-4 w-4" /></button>}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[12.5px] leading-5 text-[#667085]">
            <p className="max-w-2xl">Dữ liệu của em chỉ lưu trên trình duyệt này, không gửi về CareerConnect. Điểm ở đây là gợi ý để em so sánh các lựa chọn của mình, không phải xếp hạng trường hay dự báo trúng tuyển.</p>
            <button type="button" onClick={() => { if (window.confirm(inExample ? "Đưa ví dụ về như ban đầu?" : "Xóa toàn bộ dữ liệu bản đồ 360° trên máy này?")) map.reset(); }} className="inline-flex items-center gap-1.5 py-2 font-semibold hover:text-[#bd1e46]"><RotateCcw className="h-4 w-4" />Làm lại từ đầu</button>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
