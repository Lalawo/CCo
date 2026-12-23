import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { INTERVIEW_GROUPS, INTERVIEW_QUESTIONS } from "@/data/interview-questions";
import { Card, Notice, ToolPage } from "./ToolLayout";
import { Faq, Related } from "./FinanceTools";

const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();

export function InterviewQuestionsPage() {
  const [group, setGroup] = useState("all");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState<string | null>(INTERVIEW_QUESTIONS[0]?.id ?? null);
  const list = useMemo(() => {
    const q = normalize(query.trim());
    return INTERVIEW_QUESTIONS.filter(item => (group === "all" || item.group === group) && (!q || normalize(`${item.question} ${item.purpose} ${item.tips.join(" ")}`).includes(q)));
  }, [group, query]);
  const groupInfo = INTERVIEW_GROUPS.find(g => g.id === group);

  return (
    <ToolPage
      title="Bộ câu hỏi phỏng vấn thường gặp"
      description="Những câu hỏi nhà tuyển dụng hay đặt, mục đích thật đằng sau mỗi câu, cách trả lời và câu trả lời mẫu cho sinh viên, người mới đi làm."
      crumbs={[{ label: "Câu hỏi phỏng vấn" }]}
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
        <div className="space-y-4">
          <Card>
            <label className="relative block">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-[#98a1b2]" />
              <input value={query} onChange={e => setQuery(e.target.value)} placeholder="Tìm câu hỏi, ví dụ: điểm yếu, lương, nghỉ việc…" className="w-full rounded-md border border-[#dfe2e9] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#bd1e46]" data-testid="interview-search" />
            </label>
            <div className="mt-3 flex gap-2 overflow-x-auto [scrollbar-width:none] [&>*]:shrink-0 sm:flex-wrap">
              {[{ id: "all", label: `Tất cả (${INTERVIEW_QUESTIONS.length})` }, ...INTERVIEW_GROUPS.map(g => ({ id: g.id, label: g.label }))].map(g => (
                <button key={g.id} type="button" onClick={() => setGroup(g.id)} className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${group === g.id ? "border-[#bd1e46] bg-[#bd1e46] text-white" : "border-[#dfe2e9] bg-white text-[#4a556b] hover:border-[#bd1e46] hover:text-[#bd1e46]"}`}>{g.label}</button>
              ))}
            </div>
            {groupInfo && <p className="mt-3 text-[13px] leading-6 text-[#4a556b]">{groupInfo.description}</p>}
          </Card>

          {list.length === 0 && <Card><p className="text-sm text-[#4a556b]">Không có câu hỏi nào khớp. Hãy thử từ khoá khác.</p></Card>}
          {list.map((item, index) => {
            const expanded = open === item.id;
            const g = INTERVIEW_GROUPS.find(x => x.id === item.group);
            return (
              <Card key={item.id} className="p-0">
                <button type="button" onClick={() => setOpen(expanded ? null : item.id)} className="flex w-full items-start gap-3 p-5 text-left" aria-expanded={expanded}>
                  <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-[#fdeef2] text-xs font-bold text-[#bd1e46]">{index + 1}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-[#172235]">{item.question}</span>
                    <span className="mt-0.5 block text-[11px] font-semibold uppercase tracking-wide text-[#98a1b2]">{g?.label}</span>
                  </span>
                  <span className="text-lg leading-none text-[#98a1b2]">{expanded ? "−" : "+"}</span>
                </button>
                {expanded && (
                  <div className="space-y-4 border-t border-[#eef0f4] px-5 pb-5 pt-4 text-[13px] leading-6 text-[#4a556b]">
                    <p><b className="text-[#172235]">Nhà tuyển dụng muốn biết: </b>{item.purpose}</p>
                    <div>
                      <p className="font-bold text-[#172235]">Cách trả lời</p>
                      <ul className="mt-1 list-disc space-y-1 pl-5">{item.tips.map(t => <li key={t}>{t}</li>)}</ul>
                    </div>
                    {item.sample && <div className="rounded-lg border border-[#e3f1e8] bg-[#f3faf5] p-3"><p className="font-bold text-[#1f7a46]">Câu trả lời tham khảo</p><p className="mt-1 text-[#2f4a3a]">{item.sample}</p></div>}
                    {item.avoid && <p className="rounded-lg border border-[#f6dfe4] bg-[#fff7f6] p-3"><b className="text-[#a91840]">Nên tránh: </b>{item.avoid}</p>}
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        <aside className="space-y-4">
          <Card>
            <h2 className="text-sm font-bold text-[#172235]">Chuẩn bị trong 30 phút</h2>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[13px] leading-6 text-[#4a556b]">
              <li>Đọc lại tin tuyển dụng, gạch chân 3 yêu cầu chính.</li>
              <li>Chuẩn bị 3 câu chuyện STAR khớp với 3 yêu cầu đó.</li>
              <li>Tìm hiểu sản phẩm, tin tức gần đây của công ty.</li>
              <li>Tra mức lương thị trường để có khoảng mong muốn.</li>
              <li>Viết sẵn 2–3 câu hỏi để hỏi lại.</li>
            </ol>
          </Card>
          <Notice>Câu trả lời mẫu chỉ để tham khảo cấu trúc. Hãy thay bằng trải nghiệm thật của bạn, nhà tuyển dụng dễ nhận ra câu trả lời học thuộc.</Notice>
          <Related links={[["Tra cứu lương theo vị trí", "/luong"], ["Tính lương Gross – Net", "/cong-cu/tinh-luong-gross-net"], ["Trắc nghiệm tính cách", "/cong-cu/trac-nghiem-tinh-cach"], ["Cẩm nang tìm việc", "/blog"]]} />
        </aside>
      </div>
      <div className="mt-6">
        <Faq items={[
          ["Phương pháp STAR là gì?", "STAR là cách kể một trải nghiệm theo bốn phần: Situation (bối cảnh), Task (nhiệm vụ của bạn), Action (bạn đã làm gì) và Result (kết quả, tốt nhất có con số). Cấu trúc này giúp câu trả lời ngắn gọn và có bằng chứng."],
          ["Phỏng vấn online cần lưu ý gì?", "Kiểm tra mạng, micro và camera trước 15 phút, chọn nơi yên tĩnh có ánh sáng phía trước mặt, đặt camera ngang tầm mắt và tắt thông báo trên máy."],
          ["Nếu không biết câu trả lời thì sao?", "Thành thật nói bạn chưa có kinh nghiệm ở điểm đó, rồi trình bày cách bạn sẽ tìm hiểu hoặc xử lý. Nhà tuyển dụng đánh giá cao cách tư duy hơn một câu trả lời bịa."],
          ["Sau phỏng vấn có nên gửi thư cảm ơn?", "Nên. Gửi email ngắn trong vòng 24 giờ, cảm ơn người phỏng vấn, nhắc lại một điểm bạn tâm đắc trong buổi trao đổi và khẳng định mong muốn làm việc."],
        ]} />
      </div>
    </ToolPage>
  );
}
