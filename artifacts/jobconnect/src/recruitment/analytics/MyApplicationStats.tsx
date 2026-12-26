/** Kết quả ứng tuyển của chính ứng viên. Computed from the applications already on the page; nothing about other candidates. */
import type { MyApplication } from "../api";
import { STAGE_LABEL } from "../shared";
import { Donut } from "./charts";
import { num, pct } from "./data";
import { Card, Stats } from "./parts";

const GROUPS = [["Đang chờ xem hồ sơ", ["new"]], [STAGE_LABEL.screening, ["screening"]], [STAGE_LABEL.interview, ["interview"]], ["Đề nghị và trúng tuyển", ["offer", "hired"]], ["Đã kết thúc", ["rejected", "withdrawn"]]] as const;
const DAY = 86_400_000;

export default function MyApplicationStats({ applications }: { applications: MyApplication[] }) {
  const opened = applications.filter((a) => a.employerViewedAt), late = applications.filter((a) => a.stage === "new" && !a.employerViewedAt && Date.now() - Date.parse(a.appliedAt) > 7 * DAY).length;
  const wait = opened.length ? Math.round((opened.reduce((n, a) => n + Date.parse(a.employerViewedAt!) - Date.parse(a.appliedAt), 0) / opened.length / DAY) * 10) / 10 : null;
  const active = applications.filter((a) => ["interview", "offer", "hired"].includes(a.stage)).length;
  const total = applications.length;
  // An employer who moved an application on has read it, even if opening it was never recorded.
  const read = applications.filter((a) => a.employerViewedAt || !["new", "withdrawn"].includes(a.stage)).length, share = Math.round((read / total) * 1000) / 10;
  return (
    <div className="mb-5 grid gap-4 md:grid-cols-2">
      <Donut title="Đơn của bạn đang ở đâu" hint={total === 50 ? "50 đơn gần nhất." : undefined} unit="đơn" keepOrder slices={GROUPS.map(([label, stages]) => ({ key: label, label, value: applications.filter((a) => (stages as readonly string[]).includes(a.stage)).length }))} />
      <Card title="Nhà tuyển dụng phản hồi thế nào"><Stats columns="" items={[
        { label: "Đơn đã được xem", value: share, text: pct(share), note: `${num(read)}/${num(total)} đơn` },
        { label: "Thời gian chờ được xem", value: wait, text: wait == null ? undefined : wait < 1 ? "Dưới 1 ngày" : `${num(wait)} ngày`, note: "trung bình" },
        { label: "Đang phỏng vấn, có đề nghị hoặc trúng tuyển", value: active }, { label: "Chờ quá 7 ngày chưa được xem", value: late, note: late ? "nên nộp thêm nơi khác" : undefined },
      ]} /></Card>
    </div>
  );
}
