/** Thương hiệu của doanh nghiệp cạnh mức giữa của ngành. No other company is named. */
import { num, pct } from "./data";
import type { Peers } from "./growth-data";
import { Card, DataTable } from "./parts";

const LABEL: Record<Peers["items"][number]["key"], [name: string, text: (n: number | null) => string]> = {
  page_views: ["Lượt xem trang trong kỳ", num], followers: ["Người theo dõi", num], followers_gained: ["Theo dõi tăng thêm trong kỳ", num], average_rating: ["Điểm đánh giá", (n) => (n == null ? "–" : `${num(n)}/5`)], recommend_rate: ["Sẵn sàng giới thiệu", pct],
};
export function IndustryPeers({ d }: { d: Peers }) {
  return (
    <Card title="So với doanh nghiệp cùng ngành" hint={d.peers ? `Mức giữa của ${num(d.peers)} doanh nghiệp khác thuộc ngành ${d.industry} đang dùng C-Co.` : undefined}>
      {!d.peers ? <p className="text-sm text-slate-600">{d.industry ? `Chưa có đủ ${d.min_peers} doanh nghiệp khác cùng ngành ${d.industry} để so sánh.` : "Doanh nghiệp chưa chọn ngành, nên chưa so sánh được."}</p>
        : <DataTable rows={d.items} rowKey={(i) => i.key} columns={[{ label: "Chỉ tiêu", value: (i) => <span className="font-medium text-slate-900">{LABEL[i.key][0]}</span> }, { label: "Doanh nghiệp", value: (i) => <b>{LABEL[i.key][1](i.own)}</b> }, { label: "Mức giữa của ngành", value: (i) => LABEL[i.key][1](i.middle) }]} />}
    </Card>
  );
}
