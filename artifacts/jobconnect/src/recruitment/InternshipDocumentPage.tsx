import { Link, useParams, useSearch } from "wouter";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorNote, RequireSignIn, Spinner } from "./shared";
import { SCHEDULE_LABEL, TERM_KIND_LABEL, documentHref, formatDay, useInternshipDocument, type InternshipDocumentData } from "./internships";

type Kind = "gioi-thieu" | "tiep-nhan" | "danh-gia";
const TITLE: Record<Kind, string> = { "gioi-thieu": "Giấy giới thiệu thực tập", "tiep-nhan": "Phiếu tiếp nhận sinh viên thực tập", "danh-gia": "Phiếu đánh giá kết quả thực tập" };

/**
 * Giấy tờ in từ trình duyệt (Ctrl+P, lưu PDF). Nội dung lấy từ thỏa thuận ba bên, nên không ai phải gõ lại.
 * Chữ ký và dấu vẫn ký tay trên bản in, trừ khi doanh nghiệp đã xác nhận qua hệ thống.
 */
export default function InternshipDocumentPage() {
  return <RequireSignIn><Content /></RequireSignIn>;
}

function Content() {
  const { publicId = "" } = useParams<{ publicId: string }>();
  const requested = new URLSearchParams(useSearch()).get("loai") ?? "";
  const kind: Kind = requested in TITLE ? (requested as Kind) : "gioi-thieu";
  const doc = useInternshipDocument(publicId);
  if (doc.isLoading) return <Spinner />;
  if (doc.isError || !doc.data) return <div className="mx-auto max-w-xl px-4 py-16"><ErrorNote error={doc.error} /></div>;
  const d = doc.data;
  return (
    <div className="min-h-screen bg-slate-100 py-6 print:bg-white print:py-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 px-4 print:hidden">
        <Button variant="ghost" size="sm" onClick={() => window.history.back()}><ArrowLeft className="mr-1 h-4 w-4" />Quay lại</Button>
        <div className="flex flex-wrap gap-1">
          {(Object.keys(TITLE) as Kind[]).filter((k) => k !== "danh-gia" || d.evaluation).map((k) => (
            <Button key={k} asChild size="sm" variant={k === kind ? "default" : "outline"}><Link href={documentHref(publicId, k)}>{TITLE[k].replace(" sinh viên thực tập", "").replace(" kết quả thực tập", "")}</Link></Button>
          ))}
          <Button size="sm" onClick={() => window.print()}><Printer className="mr-1 h-4 w-4" />In / Lưu PDF</Button>
        </div>
      </div>
      <article className="mx-auto max-w-[210mm] bg-white px-[18mm] py-[16mm] text-[13.5px] leading-relaxed text-black shadow print:shadow-none">
        <Header d={d} />
        <h1 className="my-6 text-center text-lg font-bold uppercase">{TITLE[kind]}</h1>
        {kind === "gioi-thieu" ? <Introduction d={d} /> : kind === "tiep-nhan" ? <Acceptance d={d} /> : <Evaluation d={d} />}
      </article>
    </div>
  );
}

function Header({ d }: { d: InternshipDocumentData }) {
  return (
    <div className="grid grid-cols-2 gap-4 text-center text-[12.5px]">
      <div><p className="font-semibold uppercase">{d.schoolName}</p>{d.schoolAddress && <p>{d.schoolAddress}</p>}</div>
      <div><p className="font-semibold">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</p><p className="font-semibold underline underline-offset-4">Độc lập - Tự do - Hạnh phúc</p></div>
    </div>
  );
}

function Rows({ rows }: { rows: [string, string | null | undefined][] }) {
  return <table className="w-full"><tbody>{rows.map(([k, v]) => <tr key={k}><td className="w-48 py-0.5 align-top">{k}:</td><td className="py-0.5 font-semibold">{v || "……………………………………"}</td></tr>)}</tbody></table>;
}

const student = (d: InternshipDocumentData): [string, string | null][] => [
  ["Họ và tên sinh viên", d.studentName], ["Mã sinh viên", d.studentCode], ["Ngày sinh", d.dateOfBirth ? formatDay(d.dateOfBirth) : null], ["Ngành", d.major], ["Lớp", d.className],
];

function Signatures({ left, right, note }: { left: string; right: string; note?: string | null }) {
  return (
    <div className="mt-10 grid grid-cols-2 gap-6 text-center">
      <div><p className="font-semibold">{left}</p><p className="text-xs italic">(Ký, ghi rõ họ tên)</p></div>
      <div><p className="font-semibold">{right}</p><p className="text-xs italic">(Ký, ghi rõ họ tên, đóng dấu)</p>{note && <p className="mt-16 text-xs">{note}</p>}</div>
    </div>
  );
}

function Introduction({ d }: { d: InternshipDocumentData }) {
  return (
    <>
      <p>Kính gửi: <strong>{d.companyName}</strong></p>
      <p className="mt-3">{d.schoolName} trân trọng giới thiệu sinh viên dưới đây đến thực tập tại Quý đơn vị theo chương trình {TERM_KIND_LABEL[d.termKind].toLowerCase()} ({d.termName}, năm học {d.academicYear}):</p>
      <div className="my-3"><Rows rows={[...student(d), ["Vị trí thực tập", [d.position, d.department].filter(Boolean).join(", ")], ["Thời gian", `Từ ${formatDay(d.startDate)} đến ${formatDay(d.endDate)}`], ["Giảng viên hướng dẫn", d.advisorName]]} /></div>
      <p>Nhà trường đề nghị Quý đơn vị tạo điều kiện để sinh viên thực tập, cử người hướng dẫn và đánh giá kết quả khi kết thúc. Mọi trao đổi xin liên hệ: {[d.contactName, d.contactEmail, d.contactPhone].filter(Boolean).join(", ") || "phòng phụ trách thực tập của trường"}.</p>
      <p className="mt-3">Trân trọng cảm ơn sự hợp tác của Quý đơn vị.</p>
      <Signatures left="" right={`ĐẠI DIỆN ${d.schoolName.toUpperCase()}`} note={d.schoolDecidedAt ? `Nhà trường duyệt trên CareerConnect ngày ${formatDay(d.schoolDecidedAt)}` : null} />
    </>
  );
}

function Acceptance({ d }: { d: InternshipDocumentData }) {
  const confirmed = d.companyDecision === "confirmed";
  return (
    <>
      <p>Kính gửi: <strong>{d.schoolName}</strong></p>
      <p className="mt-3"><strong>{d.companyName}</strong>{d.companyTaxCode ? ` (mã số thuế ${d.companyTaxCode})` : ""} đồng ý tiếp nhận sinh viên:</p>
      <div className="my-3"><Rows rows={[...student(d),
        ["Vị trí, bộ phận", [d.position, d.department].filter(Boolean).join(", ")], ["Địa điểm", d.workAddress], ["Thời gian", `Từ ${formatDay(d.startDate)} đến ${formatDay(d.endDate)}`],
        ["Lịch làm việc", `${SCHEDULE_LABEL[d.workSchedule]}${d.daysPerWeek ? `, ${d.daysPerWeek} buổi/tuần` : ""}`], ["Người hướng dẫn", [d.mentorName, d.mentorTitle].filter(Boolean).join(", ")]]} /></div>
      <p>Doanh nghiệp cam kết phân công công việc phù hợp với ngành học, bố trí người hướng dẫn và đánh giá sinh viên theo phiếu của nhà trường khi kết thúc thực tập.</p>
      {confirmed && d.companySignerName && <p className="mt-3 rounded border border-slate-300 p-2 text-xs">Đã xác nhận điện tử trên CareerConnect bởi {d.companySignerName}{d.companySignerTitle ? `, ${d.companySignerTitle}` : ""} ngày {formatDay(d.companyDecidedAt)}.</p>}
      <Signatures left="NGƯỜI HƯỚNG DẪN" right={`ĐẠI DIỆN ${d.companyName.toUpperCase()}`} />
    </>
  );
}

function Evaluation({ d }: { d: InternshipDocumentData }) {
  const e = d.evaluation;
  const max = d.criteria.reduce((a, c) => a + c.max, 0);
  return (
    <>
      <Rows rows={[...student(d), ["Đơn vị thực tập", d.companyName], ["Thời gian", `Từ ${formatDay(d.startDate)} đến ${formatDay(d.endDate)}`], ["Người hướng dẫn", [d.mentorName, d.mentorTitle].filter(Boolean).join(", ")]]} />
      <table className="mt-4 w-full border-collapse text-[13px]">
        <thead><tr><th className="border border-black p-1.5 text-left">Tiêu chí</th><th className="w-24 border border-black p-1.5">Tối đa</th><th className="w-24 border border-black p-1.5">Điểm</th></tr></thead>
        <tbody>
          {d.criteria.map((c) => <tr key={c.key}><td className="border border-black p-1.5">{c.label}</td><td className="border border-black p-1.5 text-center">{c.max}</td><td className="border border-black p-1.5 text-center">{e?.criteriaScores[c.key] ?? ""}</td></tr>)}
          <tr className="font-semibold"><td className="border border-black p-1.5">Tổng</td><td className="border border-black p-1.5 text-center">{max}</td><td className="border border-black p-1.5 text-center">{e ? d.criteria.reduce((a, c) => a + (e.criteriaScores[c.key] ?? 0), 0) : ""}</td></tr>
          <tr className="font-semibold"><td className="border border-black p-1.5" colSpan={2}>Quy về thang 10</td><td className="border border-black p-1.5 text-center">{e?.score ?? ""}</td></tr>
        </tbody>
      </table>
      <p className="mt-3">Số buổi nghỉ: <strong>{e?.absentDays ?? "……"}</strong></p>
      <p className="mt-1">Nhận xét: {e?.comment ?? "……………………………………………………………………………………"}</p>
      {e && <p className="mt-3 rounded border border-slate-300 p-2 text-xs">Đánh giá gửi trên CareerConnect bởi {e.evaluatorName} ngày {formatDay(e.submittedAt)}.</p>}
      <Signatures left="NGƯỜI HƯỚNG DẪN" right={`XÁC NHẬN CỦA ${d.companyName.toUpperCase()}`} />
    </>
  );
}
