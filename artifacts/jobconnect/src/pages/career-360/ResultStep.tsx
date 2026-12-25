import { Link } from "wouter";
import { ArrowDown, ArrowRight, ArrowUp, CheckCircle2, ExternalLink, Eye, ListTodo, Printer } from "lucide-react";
import { ANGLES, MILESTONES_2027, RULES_2027 } from "@/data/career-360";
import { CHANCES, wishList, type Evaluation } from "@/lib/career-360";
import { ChanceBadge } from "./CompareStep";
import { CHOICE_COLORS, choiceName, Panel, primaryButton, quietButton, StepTitle } from "./parts";
import type { Career360 } from "./use-career-360";

const BALANCE: { id: "reach" | "match" | "safe"; hint: string }[] = [
  { id: "reach", hint: "điểm chuẩn cao hơn em 0,5 đến 2 điểm" },
  { id: "match", hint: "từ thấp hơn 0,5 đến cao hơn gần 1,5 điểm" },
  { id: "safe", hint: "em cao hơn từ 1,5 điểm và vẫn muốn học" },
];

export default function ResultStep({ map, go }: { map: Career360; go: (step: string) => void }) {
  const { state, update, evaluations } = map;
  const list = wishList(evaluations, state.order);
  const blocked = evaluations.filter(item => item.blocks.length);
  const index = (item: Evaluation) => state.choices.findIndex(choice => choice.id === item.choice.id);
  const label = (item: Evaluation) => choiceName(item.choice, index(item));
  const move = (from: number, to: number) => {
    const ids = list.map(item => item.choice.id);
    ids.splice(to, 0, ...ids.splice(from, 1));
    update(current => ({ ...current, order: ids }));
  };
  const openItems = ANGLES.map(angle => ({ angle, items: angle.items.filter(item => item.must && !state.checks.includes(item.id)) })).filter(group => group.items.length);
  const openCount = openItems.reduce((sum, group) => sum + group.items.length, 0);

  return (
    <>
      <StepTitle title="Lời khuyên cho em" text="Danh sách này giúp em chuẩn bị, chưa phải đăng ký chính thức. Hãy đọc lại cùng gia đình và thầy cô."
        aside={list.length > 0 && <button type="button" onClick={() => window.print()} className={quietButton}><Printer className="h-4 w-4" />In kết quả</button>} />
      <div id="ket-qua-360" className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,.7fr)]">
        <div className="space-y-5">
          <AdviceList map={map} go={go} />
          <Panel title="Thứ tự nguyện vọng nháp" hint="Đang xếp theo điểm tổng. Hãy đổi lại theo mức độ em thật sự muốn học: nguyện vọng em muốn nhất nên đứng đầu.">
            {list.length === 0 ? (
              <div className="py-8 text-center"><p className="text-[14px] text-[#5b6577]">{evaluations.length ? "Chưa có lựa chọn nào qua điều kiện bắt buộc." : "Em chưa thêm lựa chọn nào để so sánh."}</p><button type="button" onClick={() => go(evaluations.length ? "so-sanh" : "truong-hop")} className={`${primaryButton} mt-4`}>{evaluations.length ? "Xem lại các lựa chọn" : "Tìm trường phù hợp"}</button></div>
            ) : (
              <ol className="mt-4 space-y-2.5" data-testid="wish-list">
                {list.map((item, position) => (
                  <li key={item.choice.id} className="flex items-center gap-3 rounded-2xl border border-[#e6e8ed] p-3 sm:gap-4 sm:p-4" style={{ borderLeft: `5px solid ${CHOICE_COLORS[index(item)]}` }}>
                    <span className="font-display text-[26px] font-extrabold leading-none text-[#141d2f]">{position + 1}</span>
                    <div className="min-w-0 flex-1">
                      <p className="font-bold leading-snug text-[#141d2f]">{label(item)}</p>
                      {item.choice.major && item.choice.schoolName && <p className="text-[13px] text-[#5b6577]">{item.choice.schoolName}</p>}
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-[#5b6577]"><ChanceBadge item={item} />{item.total !== null && <span>Điểm tổng {item.total.toLocaleString("vi-VN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>}</div>
                      {item.warnings.map(text => <p key={text} className="mt-1 text-[13px] text-[#8a5300]">{text}.</p>)}
                    </div>
                    <span className="flex flex-col" data-no-print>
                      <button type="button" disabled={position === 0} onClick={() => move(position, position - 1)} aria-label={`Đưa ${label(item)} lên`} className="p-2 text-[#5b6577] hover:text-[#bd1e46] disabled:opacity-25"><ArrowUp className="h-5 w-5" /></button>
                      <button type="button" disabled={position === list.length - 1} onClick={() => move(position, position + 1)} aria-label={`Đưa ${label(item)} xuống`} className="p-2 text-[#5b6577] hover:text-[#bd1e46] disabled:opacity-25"><ArrowDown className="h-5 w-5" /></button>
                    </span>
                  </li>
                ))}
              </ol>
            )}
            {state.order && list.length > 1 && <button type="button" data-no-print onClick={() => update(current => ({ ...current, order: null }))} className="mt-3 text-[13px] font-semibold text-[#667085] underline underline-offset-4">Xếp lại theo điểm tổng</button>}
            {list.length > 1 && !state.order && Math.abs((list[0].total ?? 0) - (list[1].total ?? 0)) < .2 && <p className="mt-4 rounded-xl bg-[#eef4ff] px-3.5 py-3 text-[13.5px] leading-6 text-[#24457f]" data-testid="close-call">{label(list[0])} và {label(list[1])} gần như ngang điểm, nên bảng điểm chưa đủ để kết luận. Hãy đi thăm hai trường và hỏi sinh viên đang học trước khi quyết định.</p>}
            {blocked.map(item => <p key={item.choice.id} className="mt-3 rounded-xl bg-[#fdf1f1] px-3.5 py-3 text-[13.5px] leading-6 text-[#8f2020]"><b>{label(item)}{item.choice.schoolName && item.choice.major ? `, ${item.choice.schoolName}` : ""}</b> chưa vào danh sách: {item.blocks.join(". ").toLocaleLowerCase("vi")}.</p>)}
          </Panel>
          {list.length > 0 && (
            <Panel title="Danh sách đã cân bằng chưa?" hint="Một danh sách tốt có đủ ba nhóm. Mức chênh tính trên thang 30, thang khác quy theo tỷ lệ.">
              <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
                {BALANCE.map(({ id, hint }) => { const count = list.filter(item => item.chance?.chance.id === id).length; return <div key={id} className={`rounded-2xl p-4 ${count ? "bg-[#e9f7f0]" : "bg-[#fff6e8]"}`}><p className="text-[14px] font-bold text-[#141d2f]">{CHANCES[id].label}: {count}</p><p className="mt-1 text-[12.5px] leading-5 text-[#5b6577]">{count ? hint[0].toUpperCase() + hint.slice(1) : `Nên thêm: ${hint}`}.</p></div>; })}
              </div>
            </Panel>
          )}
        </div>
        <div className="space-y-5">
          <Panel title={openCount ? `Còn ${openCount} điều cần tìm hiểu` : "Em đã rõ cả tám góc"} hint={openCount ? "Đây là những thông tin bắt buộc em chưa đánh dấu." : "Hãy kiểm tra lại lần cuối khi trường công bố thông tin mới."}>
            {openCount > 0 && <ul className="mt-3 space-y-2.5">{openItems.slice(0, 5).map(({ angle, items }) => <li key={angle.id} className="flex gap-2.5 text-[13.5px] leading-5"><span className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: angle.color }} /><span><b className="text-[#141d2f]">{angle.name}:</b> <span className="text-[#5b6577]">{items.map(item => item.label.toLocaleLowerCase("vi")).join("; ")}</span></span></li>)}</ul>}
            {openCount > 0 && <button type="button" data-no-print onClick={() => go("ban-do")} className="mt-4 text-[13.5px] font-bold text-[#bd1e46]">Mở bản đồ tám góc</button>}
          </Panel>
          <Calendar />
        </div>
      </div>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link href="/truong-hoc" className={quietButton}>Tìm thêm trường</Link>
        <Link href="/diem-chuan" className={quietButton}>Tra điểm chuẩn</Link>
      </div>
    </>
  );
}

const TONES = {
  good: { icon: CheckCircle2, color: "#1f9d61", tint: "#ebf8f1" },
  watch: { icon: Eye, color: "#c26a00", tint: "#fff5e4" },
  todo: { icon: ListTodo, color: "#2f6fde", tint: "#eef4ff" },
};

function AdviceList({ map, go }: { map: Career360; go: (step: string) => void }) {
  if (!map.advice.length) return null;
  return (
    <ol className="space-y-3" data-testid="advice-list">
      {map.advice.map(({ id, tone, title, text, step, action }) => { const { icon: Icon, color, tint } = TONES[tone]; return (
        <li key={id} className="flex gap-4 rounded-2xl p-4 sm:p-5" style={{ background: tint }} data-testid={`advice-${id}`}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white" style={{ color }}><Icon className="h-5 w-5" /></span>
          <div><h3 className="font-display text-[17px] font-bold leading-snug text-[#141d2f]">{title}</h3><p className="mt-1 text-[14px] leading-6 text-[#344054]">{text}</p>{step && <button type="button" data-no-print onClick={() => go(step)} className="mt-1.5 inline-flex items-center gap-1 py-1 text-[13.5px] font-bold text-[#141d2f] underline underline-offset-4 hover:text-[#bd1e46]">{action}<ArrowRight className="h-4 w-4" /></button>}</div>
        </li>
      ); })}
    </ol>
  );
}

function Calendar() {
  const today = new Date();
  const days = (date: string) => { const [year, month, day] = date.split("-").map(Number); return Math.round((Date.UTC(year, month - 1, day) - Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) / 864e5); };
  const next = MILESTONES_2027.find(item => days(item.date) >= 0);
  return (
    <Panel title="Mùa tuyển sinh 2027">
      <ol className="mt-4 space-y-4 border-l-2 border-[#eef0f4] pl-4">
        {MILESTONES_2027.map(item => (
          <li key={item.date} className="relative text-[13.5px] leading-5">
            <span className={`absolute -left-[22px] top-1 h-2.5 w-2.5 rounded-full ring-4 ring-white ${item === next ? "bg-[#bd1e46]" : "bg-[#c5ccd8]"}`} />
            <p className="font-bold text-[#141d2f]">{item.date.split("-").reverse().map(Number).join("/")}{item === next && <span className="ml-2 font-bold text-[#bd1e46]">{days(item.date) ? `còn ${days(item.date)} ngày` : "hôm nay"}</span>}</p>
            <p className="text-[#4a556b]">{item.label}. {item.note} <Source {...item.source} /></p>
          </li>
        ))}
      </ol>
      <ul className="mt-4 space-y-2 border-t border-[#eef0f4] pt-4 text-[13px] leading-5 text-[#4a556b]">{RULES_2027.map(rule => <li key={rule.text}>{rule.text} <Source {...rule.source} /></li>)}</ul>
      <p className="mt-4 text-[12.5px] leading-5 text-[#7a8495]">Cập nhật ngày 25/12/2026. Hãy đối chiếu thông báo của Bộ GD&ĐT và của trường trước khi đăng ký.</p>
    </Panel>
  );
}

const Source = ({ label, href }: { label: string; href: string }) => <a href={href} target="_blank" rel="noopener noreferrer" className="whitespace-nowrap font-semibold text-[#bd1e46]">{label}<ExternalLink className="ml-0.5 inline h-3 w-3" /></a>;
