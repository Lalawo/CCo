import { useEffect, type ReactNode } from "react";
import { Link, useLocation } from "wouter";
import { Building2, GraduationCap, Mail, MessageSquareWarning, ShieldAlert, UserRound } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import PageHero from "@/components/public/PageHero";
import ScrollRow from "@/components/public/ScrollRow";
import { CONTACT_EMAIL, FAQ_GROUPS, findInfoPage, INFO_PAGES, type InfoPage } from "@/data/info-pages";

const GROUP_LABELS: Record<InfoPage["group"], string> = { about: "Về CareerConnect", help: "Hỗ trợ", policy: "Chính sách" };

function InfoShell({ page, children }: { page: InfoPage; children: ReactNode }) {
  const [location] = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [page.slug]);
  return (
    <PublicLayout>
      <PageHero
        containerClassName="mx-auto max-w-6xl px-5 sm:px-8"
        crumbs={[{ label: "Trang chủ", href: "/" }, { label: GROUP_LABELS[page.group] }, { label: page.menuLabel }]}
        title={page.title}
        description={page.description}
        compact
      />
      <div className="cc-mesh">
        <div className="mx-auto grid max-w-6xl gap-6 px-5 py-6 sm:px-8 sm:py-8 lg:grid-cols-[220px_minmax(0,1fr)]">
          <nav aria-label="Trang thông tin" className="-mb-2 lg:hidden">
            <ScrollRow className="-mx-5 gap-2 px-5 sm:mx-0 sm:px-0">
              {INFO_PAGES.map(p => (
                <Link key={p.slug} href={p.path} aria-current={location === p.path ? "page" : undefined} className={`rounded-full border px-4 py-2 text-[13px] font-semibold ${location === p.path ? "border-[#bd1e46] bg-[#bd1e46] text-white" : "border-[#dfe3ea] bg-white text-[#4a556b]"}`}>{p.menuLabel}</Link>
              ))}
            </ScrollRow>
          </nav>
          <nav aria-label="Trang thông tin" className="hidden space-y-5 lg:block lg:sticky lg:top-24 lg:self-start" data-testid="info-nav">
            {(Object.keys(GROUP_LABELS) as InfoPage["group"][]).map(group => (
              <div key={group}>
                <p className="px-3 text-[11px] font-bold uppercase tracking-wide text-[#98a1b2]">{GROUP_LABELS[group]}</p>
                <ul className="mt-1.5 flex flex-wrap gap-1 lg:block lg:space-y-0.5">
                  {INFO_PAGES.filter(p => p.group === group).map(p => (
                    <li key={p.slug}><Link href={p.path} className={`block rounded-md px-3 py-1.5 text-[13px] font-semibold transition ${location === p.path ? "bg-white text-[#bd1e46] shadow-sm" : "text-[#4a556b] hover:bg-white hover:text-[#bd1e46]"}`}>{p.menuLabel}</Link></li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="min-w-0 space-y-5">
            {page.updated && <p className="text-xs text-[#7a8495]">Cập nhật lần cuối: {page.updated}</p>}
            {children}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}

function Panel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <section className={`cc-card p-5 sm:p-8 ${className}`}>{children}</section>;
}

function Sections({ page }: { page: InfoPage }) {
  return (
    <Panel>
      <div className="space-y-6" data-testid="info-body">
        {page.sections.map(s => (
          <div key={s.heading}>
            <h2 className="font-display text-lg font-bold text-[#172235]">{s.heading}</h2>
            {s.paragraphs?.map((p, i) => <p key={i} className="mt-2 text-sm leading-7 text-[#4a556b]">{p}</p>)}
            {s.bullets && <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm leading-7 text-[#4a556b]">{s.bullets.map(b => <li key={b}>{b}</li>)}</ul>}
          </div>
        ))}
      </div>
    </Panel>
  );
}

function usePageTitle(page: InfoPage) {
  useEffect(() => { const prev = document.title; document.title = `${page.title} | CareerConnect.vn`; return () => { document.title = prev; }; }, [page.title]);
}

export function InfoArticlePage({ slug }: { slug: string }) {
  const page = findInfoPage(slug)!;
  usePageTitle(page);
  return (
    <InfoShell page={page}>
      {slug === "tim-viec-an-toan" && (
        <div className="flex gap-3 rounded-xl border border-[#f6d3a0] bg-[#fff7ea] p-4 text-sm leading-6 text-[#7a4b0c]">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
          <p><b>Nhớ một điều:</b> nhà tuyển dụng thật trả lương cho bạn, không bao giờ thu tiền của bạn. Mọi yêu cầu nộp phí, đặt cọc hay chuyển khoản để nhận việc đều là lừa đảo.</p>
        </div>
      )}
      <Sections page={page} />
      {slug === "tim-viec-an-toan" && <ReportCta />}
      {slug === "gioi-thieu" && (
        <div className="grid gap-3 sm:grid-cols-3">
          {[["Tìm việc làm", "/viec-lam", UserRound], ["Dành cho nhà tuyển dụng", "/nha-tuyen-dung", Building2], ["Dành cho nhà trường", "/nha-truong", GraduationCap]].map(([label, href, Icon]) => {
            const I = Icon as typeof UserRound;
            return <Link key={href as string} href={href as string} className="cc-card cc-card-hover flex items-center gap-3 p-5 text-sm font-bold text-[#172235] hover:text-[#bd1e46]"><I className="h-5 w-5 text-[#bd1e46]" />{label as string}</Link>;
          })}
        </div>
      )}
    </InfoShell>
  );
}

function ReportCta() {
  return (
    <Panel className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex gap-3"><MessageSquareWarning className="h-5 w-5 shrink-0 text-[#bd1e46]" /><div><p className="text-sm font-bold text-[#172235]">Gặp tin tuyển dụng đáng ngờ?</p><p className="text-[13px] text-[#4a556b]">Báo cho chúng tôi để gỡ tin và cảnh báo người dùng khác.</p></div></div>
      <a href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent("Báo cáo tin tuyển dụng đáng ngờ")}`} className="rounded-md bg-[#bd1e46] px-4 py-2 text-center text-sm font-bold text-white hover:bg-[#a91840]">Báo cáo ngay</a>
    </Panel>
  );
}

const CONTACT_TOPICS = [
  { title: "Người tìm việc", text: "Hỗ trợ tài khoản, hồ sơ, đơn ứng tuyển.", subject: "Hỗ trợ người tìm việc" },
  { title: "Nhà tuyển dụng", text: "Đăng tin, xác minh doanh nghiệp, hợp tác tuyển dụng.", subject: "Hợp tác tuyển dụng" },
  { title: "Nhà trường", text: "Mở không gian nhà trường, xác thực học vấn, ngày hội việc làm.", subject: "Hợp tác nhà trường" },
  { title: "Báo cáo vi phạm", text: "Tin lừa đảo, nội dung sai sự thật, vi phạm quyền riêng tư.", subject: "Báo cáo vi phạm" },
  { title: "Dữ liệu cá nhân", text: "Yêu cầu truy cập, chỉnh sửa, xoá dữ liệu của bạn.", subject: "Dữ liệu cá nhân" },
  { title: "Góp ý sản phẩm", text: "Ý tưởng tính năng, lỗi bạn gặp khi sử dụng.", subject: "Góp ý sản phẩm" },
];

export function ContactPage() {
  const page = findInfoPage("lien-he")!;
  usePageTitle(page);
  return (
    <InfoShell page={page}>
      <Panel className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-[#fdeef2] text-[#bd1e46]"><Mail className="h-5 w-5" /></span>
        <div className="flex-1"><p className="text-xs font-semibold text-[#7a8495]">Email chung</p><a href={`mailto:${CONTACT_EMAIL}`} className="font-display text-xl font-extrabold text-[#172235] hover:text-[#bd1e46]">{CONTACT_EMAIL}</a><p className="mt-1 text-[13px] text-[#4a556b]">Phản hồi trong 1–2 ngày làm việc. Ghi rõ chủ đề để chúng tôi chuyển đúng bộ phận.</p></div>
      </Panel>
      <div className="grid gap-3 sm:grid-cols-2" data-testid="contact-topics">
        {CONTACT_TOPICS.map(t => (
          <a key={t.title} href={`mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(`[${t.subject}] `)}`} className="cc-card cc-card-hover p-5">
            <p className="text-sm font-bold text-[#172235]">{t.title}</p>
            <p className="mt-1 text-[13px] leading-6 text-[#4a556b]">{t.text}</p>
            <p className="mt-2 text-xs font-semibold text-[#bd1e46]">Gửi email →</p>
          </a>
        ))}
      </div>
      <p className="text-[13px] text-[#4a556b]">Trước khi gửi, bạn có thể xem nhanh <Link href="/hoi-dap" className="font-semibold text-[#bd1e46] hover:underline">câu hỏi thường gặp</Link>.</p>
    </InfoShell>
  );
}

export function FaqPage() {
  const page = findInfoPage("hoi-dap")!;
  usePageTitle(page);
  return (
    <InfoShell page={page}>
      {FAQ_GROUPS.map(group => (
        <Panel key={group.id}>
          <h2 className="font-display text-lg font-bold text-[#172235]">{group.label}</h2>
          <div className="mt-2 divide-y divide-[#eef0f4]">
            {group.items.map(([q, a]) => (
              <details key={q} className="py-3">
                <summary className="cursor-pointer text-sm font-semibold text-[#172235]">{q}</summary>
                <p className="mt-2 text-sm leading-7 text-[#4a556b]">{a}</p>
              </details>
            ))}
          </div>
        </Panel>
      ))}
      <p className="text-[13px] text-[#4a556b]">Không thấy câu trả lời? <Link href="/lien-he" className="font-semibold text-[#bd1e46] hover:underline">Liên hệ với chúng tôi</Link>.</p>
    </InfoShell>
  );
}
