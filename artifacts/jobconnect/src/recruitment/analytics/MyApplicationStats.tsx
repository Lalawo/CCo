/** Kết quả ứng tuyển của chính ứng viên. Computed from the applications already on the page; nothing about other candidates. */
import type { MyApplication } from "../api";
import { STAGE_LABEL } from "../shared";
import { Donut } from "./charts";
import { num, pct } from "./data";
import { ShareButton } from "./Share";
import type { ShareCard } from "./share-card";
import { Hero } from "./story";

const GROUPS = [["Đang chờ xem hồ sơ", ["new"]], [STAGE_LABEL.screening, ["screening"]], [STAGE_LABEL.interview, ["interview"]], ["Đề nghị và trúng tuyển", ["offer", "hired"]], ["Đã kết thúc", ["rejected", "withdrawn"]]] as const;
const DAY = 86_400_000;

export default function MyApplicationStats({ applications }: { applications: MyApplication[] }) {
  const opened = applications.filter((a) => a.employerViewedAt), late = applications.filter((a) => a.stage === "new" && !a.employerViewedAt && Date.now() - Date.parse(a.appliedAt) > 7 * DAY).length;
  const wait = opened.length ? Math.round((opened.reduce((n, a) => n + Date.parse(a.employerViewedAt!) - Date.parse(a.appliedAt), 0) / opened.length / DAY) * 10) / 10 : null;
  const active = applications.filter((a) => ["interview", "offer", "hired"].includes(a.stage)).length;
  const total = applications.length;
  // An employer who moved an application on has read it, even if opening it was never recorded.
  const read = applications.filter((a) => a.employerViewedAt || !["new", "withdrawn"].includes(a.stage)).length, share = Math.round((read / total) * 1000) / 10;
  const hired = applications.some((a) => a.stage === "hired"), met = applications.filter((a) => a.status === "interview_failed" || ["interview", "offer", "hired"].includes(a.stage)).length;
  const next = late ? `${num(late)} đơn đã chờ quá 7 ngày mà chưa được xem. Nên nộp thêm nơi khác.` : active ? "Chuẩn bị kỹ cho vòng tiếp theo của các đơn đang đi tiếp." : read ? "Nhà tuyển dụng đang xem hồ sơ của bạn." : "Các đơn mới gửi, hãy chờ thêm vài ngày.";
  const day = (iso: string) => new Date(iso).toLocaleDateString("vi-VN", { timeZone: "Asia/Ho_Chi_Minh" });
  // The candidate's own record, without any employer's name: what they post is about them alone.
  const card: ShareCard = { owner: "Hành trình tìm việc của tôi", period: `Từ ${day(applications.reduce((first, a) => (a.appliedAt < first ? a.appliedAt : first), applications[0]!.appliedAt))}`, path: "/viec-lam", headline: hired ? { value: "Đã có việc!", label: `Sau ${num(total)} đơn ứng tuyển` } : { value: num(total), label: "đơn ứng tuyển đã gửi" },
    facts: ([[read, "đơn được nhà tuyển dụng xem"], [met, "đơn vào vòng phỏng vấn"]] as const).filter(([n]) => n > 0).map(([n, label]) => ({ value: num(n), label })) };
  return (
    <div className="mb-5 space-y-4">
      <Hero label="Đơn đang đi tiếp" value={active} sentence={next} action={<ShareButton card={card} />}
        sides={[{ label: "Đơn đã gửi", value: num(total), note: total === 50 ? "50 đơn gần nhất" : undefined }, { label: "Đơn đã được xem", value: pct(share), note: `${num(read)}/${num(total)} đơn` }, { label: "Chờ được xem", value: wait == null ? "–" : wait < 1 ? "Dưới 1 ngày" : `${num(wait)} ngày`, note: "trung bình" }, { label: "Chờ quá 7 ngày", value: num(late), note: "chưa được xem" }]} />
      <Donut title="Đơn của bạn đang ở đâu" unit="đơn" keepOrder slices={GROUPS.map(([label, stages]) => ({ key: label, label, value: applications.filter((a) => (stages as readonly string[]).includes(a.stage)).length }))} />
    </div>
  );
}
