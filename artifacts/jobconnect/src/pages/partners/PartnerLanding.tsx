import type { ElementType } from "react";
import { Link } from "wouter";
import {
  ArrowRight, BadgeCheck, BarChart3, BellRing, Building2, CalendarCheck, CheckCircle2, ClipboardCheck, FileSearch, GraduationCap,
  Handshake, KanbanSquare, Megaphone, Newspaper, School, ShieldCheck, Sparkles, TrendingUp, Users, Database,
} from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import PageHero from "@/components/public/PageHero";
import { useGetDashboardStats } from "@workspace/api-client-react";

/**
 * Public pages that explain the two partner workspaces before sign-up: /nha-tuyen-dung and /nha-truong.
 * They only promise what the product does today; numbers come from /api/dashboard/stats.
 */

type Step = { title: string; text: string; icon: ElementType };
type Feature = { title: string; text: string; icon: ElementType; tag?: string };
type Config = {
  crumb: string;
  eyebrow: string;
  title: string;
  description: string;
  primary: { label: string; href: string };
  secondary: { label: string; href: string };
  stats: { key: "totalJobs" | "totalCompanies" | "totalSchools" | "totalCandidates" | "totalInternships"; label: string }[];
  stepsTitle: string;
  steps: Step[];
  featuresTitle: string;
  features: Feature[];
  promiseTitle: string;
  promises: string[];
  faqs: [string, string][];
  closing: string;
};

const EMPLOYER: Config = {
  crumb: "Nhà tuyển dụng",
  eyebrow: "Dành cho doanh nghiệp",
  title: "Tuyển đúng người, từ thực tập sinh đến chuyên gia",
  description: "Đăng tin miễn phí, nhận hồ sơ có học vấn được nhà trường xác nhận và theo dõi từng ứng viên trên một bảng quy trình duy nhất.",
  primary: { label: "Đăng tin miễn phí", href: "/employer/jobs/create" },
  secondary: { label: "Xem sinh viên tìm nơi thực tập", href: "/thuc-tap/sinh-vien" },
  stats: [{ key: "totalCandidates", label: "Ứng viên" }, { key: "totalSchools", label: "Trường học" }, { key: "totalJobs", label: "Tin đang tuyển" }, { key: "totalCompanies", label: "Doanh nghiệp" }],
  stepsTitle: "Bắt đầu trong bốn bước",
  steps: [
    { title: "Tạo hồ sơ doanh nghiệp", text: "Tên, mã số thuế, ngành, quy mô. Hồ sơ được đối chiếu để gắn dấu Đã xác minh.", icon: Building2 },
    { title: "Đăng tin tuyển dụng", text: "Mẫu tin có mức lương, địa điểm, kỹ năng. Doanh nghiệp đã xác minh hiển thị ngay, tin khác qua kiểm duyệt.", icon: Megaphone },
    { title: "Sàng lọc trên bảng quy trình", text: "Kéo hồ sơ qua các bước Mới → Xem xét → Phỏng vấn → Đề nghị → Trúng tuyển. Ứng viên được báo ở mỗi bước.", icon: KanbanSquare },
    { title: "Hẹn phỏng vấn, chốt người", text: "Đặt lịch trực tiếp, trực tuyến hoặc qua điện thoại; ứng viên xác nhận ngay trên tài khoản của họ.", icon: CalendarCheck },
  ],
  featuresTitle: "Những gì bạn có trong không gian tuyển dụng",
  features: [
    { title: "Học vấn được trường xác nhận", text: "Ứng viên có dấu “Trường xác nhận” khi nhà trường đã đối chiếu ngành, niên khóa. Bớt một bước kiểm tra bằng cấp.", icon: BadgeCheck, tag: "Khác biệt" },
    { title: "Bảng quy trình (ATS) miễn phí", text: "Xem dạng danh sách hoặc bảng kéo thả, ghi chú nội bộ, chấm sao, lịch sử từng hồ sơ.", icon: KanbanSquare },
    { title: "Sinh viên đang tìm nơi thực tập", text: "Đọc đơn xin thực tập kèm CV, có lý do vì sao phù hợp với nhu cầu của công ty, rồi mời trao đổi.", icon: Users, tag: "Mới" },
    { title: "Tìm ứng viên chủ động", text: "Tìm trong kho hồ sơ công khai theo kỹ năng, địa điểm, kinh nghiệm.", icon: FileSearch },
    { title: "Trang thương hiệu tuyển dụng", text: "Trang công ty có giới thiệu, đánh giá của nhân viên và mọi tin đang tuyển; ứng viên theo dõi để nhận tin mới.", icon: Sparkles },
    { title: "Làm việc theo nhóm", text: "Mời đồng nghiệp với vai trò Chủ sở hữu, Quản trị, Chuyên viên tuyển dụng, Quản lý tuyển dụng hoặc Chỉ xem.", icon: Users },
    { title: "Đo hiệu quả", text: "Lượt xem, lượt ứng tuyển, phễu chuyển đổi theo từng tin để biết tin nào cần viết lại.", icon: BarChart3 },
  ],
  promiseTitle: "Cam kết về chất lượng tin",
  promises: [
    "Không thu phí, không yêu cầu đặt cọc từ ứng viên dưới bất kỳ hình thức nào.",
    "Tin ghi rõ mức lương hoặc khoảng lương và địa điểm làm việc.",
    "Mô tả công việc đúng với tiêu đề; không đăng trùng một vị trí nhiều lần.",
    "Phản hồi ứng viên trong 7 ngày. Nền tảng theo dõi tỷ lệ phản hồi của từng doanh nghiệp.",
  ],
  faqs: [
    ["Đăng tin có mất phí không?", "Đăng tin và dùng bảng quy trình hiện miễn phí. Các gói dịch vụ nâng cao sẽ được công bố rõ ràng trước khi áp dụng."],
    ["Vì sao tin của tôi phải chờ duyệt?", "Tin của doanh nghiệp chưa xác minh được kiểm tra trước khi hiển thị để chống tin lừa đảo. Khi hồ sơ doanh nghiệp được xác minh, các tin đang chờ sẽ tự hiển thị."],
    ["Tôi có thể tuyển thực tập sinh qua nhà trường không?", "Có. Đăng tin loại Thực tập; sinh viên các trường đối tác thấy tin trong không gian sinh viên. Bạn cũng có thể chủ động: mở mục Tìm sinh viên thực tập để đọc đơn kèm CV và mời bạn phù hợp. Khi sinh viên chọn công ty, nhà trường duyệt trên cùng một hồ sơ."],
  ],
  closing: "Sẵn sàng tìm người phù hợp?",
};

const SCHOOL: Config = {
  crumb: "Nhà trường",
  eyebrow: "Dành cho trường đại học, cao đẳng",
  title: "Đồng hành với sinh viên từ ngày nhập học đến việc làm đầu tiên",
  description: "Một không gian cho cả ba phòng ban: tuyển sinh, đào tạo và quan hệ doanh nghiệp. Dữ liệu của trường giúp sinh viên được nhà tuyển dụng tin cậy hơn.",
  primary: { label: "Tạo tài khoản nhà trường", href: "/sign-up" },
  secondary: { label: "Vào không gian nhà trường", href: "/school-admin" },
  stats: [{ key: "totalSchools", label: "Trường học" }, { key: "totalCompanies", label: "Doanh nghiệp" }, { key: "totalInternships", label: "Vị trí thực tập" }, { key: "totalJobs", label: "Tin đang tuyển" }],
  stepsTitle: "Kết nối trường trong bốn bước",
  steps: [
    { title: "Tạo tài khoản và liên hệ", text: "Cán bộ của trường tạo tài khoản rồi gửi email để CareerConnect cấp quyền quản trị trường.", icon: ClipboardCheck },
    { title: "Hoàn thiện hồ sơ trường", text: "Giới thiệu, ngành đào tạo, cơ sở, học bổng; xuất hiện trên trang trường và công cụ so sánh.", icon: School },
    { title: "Đưa dữ liệu đào tạo lên", text: "Nhập khoa, ngành, khóa, lớp, sinh viên bằng tệp hoặc kết nối dữ liệu có sẵn.", icon: Database },
    { title: "Mời sinh viên năm cuối", text: "Sinh viên chọn trường trong hồ sơ; trường xác nhận học vấn và theo dõi kết quả việc làm.", icon: GraduationCap },
  ],
  featuresTitle: "Mỗi phòng ban một góc làm việc",
  features: [
    { title: "Tuyển sinh", text: "Đợt tuyển sinh, phương thức, điểm chuẩn, điểm sàn và tin tuyển sinh, hiển thị trên cổng thông tin tuyển sinh.", icon: Newspaper },
    { title: "Đào tạo", text: "Cây tổ chức khoa – ngành – khóa – lớp – sinh viên, nhập từ tệp hoặc đồng bộ với hệ thống sẵn có.", icon: GraduationCap },
    { title: "Xác thực học vấn", text: "Xác nhận hoặc từ chối kèm lý do những gì sinh viên khai báo; hồ sơ đã xác nhận có dấu riêng khi nhà tuyển dụng xem.", icon: BadgeCheck, tag: "Mới" },
    { title: "Kết quả việc làm", text: "Phễu thật: bao nhiêu sinh viên ứng tuyển, được phỏng vấn, nhận việc; theo khóa tốt nghiệp và theo doanh nghiệp.", icon: TrendingUp, tag: "Mới" },
    { title: "Đăng tin cho sinh viên", text: "Trường tự đăng tin tuyển dụng, thực tập; nhận và xử lý hồ sơ giống như doanh nghiệp.", icon: Megaphone },
    { title: "Quan hệ doanh nghiệp", text: "Danh sách doanh nghiệp đối tác, doanh nghiệp tuyển nhiều sinh viên của trường để mời hợp tác.", icon: Handshake },
  ],
  promiseTitle: "Nguyên tắc dữ liệu",
  promises: [
    "Dữ liệu sinh viên của trường chỉ cán bộ được trường cấp quyền mới xem.",
    "Trường chỉ thấy số liệu tổng hợp về ứng tuyển, không đọc nội dung hồ sơ gửi doanh nghiệp.",
    "Xác nhận học vấn luôn ghi rõ ai quyết định và khi nào.",
    "Không hiển thị con số ước lượng: mọi chỉ số đều đếm từ hoạt động thật.",
  ],
  faqs: [
    ["Trường có phải trả phí không?", "Không. Không gian nhà trường miễn phí cho các trường đối tác."],
    ["Bao lâu thì được cấp quyền?", "Sau khi nhận email từ địa chỉ thuộc tên miền của trường, CareerConnect xác minh và cấp quyền quản trị cho cán bộ đầu mối."],
    ["Sinh viên có cần làm gì?", "Sinh viên tạo tài khoản, chọn đúng tên trường trong mục Học vấn. Yêu cầu xác nhận tự chuyển về trường."],
  ],
  closing: "Đưa trường của bạn lên CareerConnect",
};

function Landing({ config }: { config: Config }) {
  const { data: stats } = useGetDashboardStats();
  return (
    <PublicLayout>
      <PageHero crumbs={[{ label: "Trang chủ", href: "/" }, { label: config.crumb }]} eyebrow={config.eyebrow} title={config.title} description={config.description}>
        <div className="flex flex-wrap gap-3">
          <Link href={config.primary.href} className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#bd1e46] px-6 text-sm font-bold text-white hover:bg-[#a91840]">{config.primary.label}<ArrowRight className="h-4 w-4" /></Link>
          <Link href={config.secondary.href} className="inline-flex h-12 items-center rounded-xl border border-white/20 px-6 text-sm font-semibold text-white hover:bg-white/10">{config.secondary.label}</Link>
        </div>
        <dl className="mt-8 grid max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
          {config.stats.filter((s) => !stats || Number(stats[s.key] ?? 0) > 0).map((s) => (
            <div key={s.key}><dt className="text-xs text-[#b9c2d3]">{s.label}</dt><dd className="font-display text-2xl font-bold">{stats ? new Intl.NumberFormat("vi-VN").format(Number(stats[s.key] ?? 0)) : "–"}</dd></div>
          ))}
        </dl>
      </PageHero>

      <div className="mx-auto w-full max-w-6xl space-y-16 px-4 py-14 sm:px-6">
        <section>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#141d2f] sm:text-3xl">{config.stepsTitle}</h2>
          <ol className="mt-6 grid gap-4 md:grid-cols-4">
            {config.steps.map((step, i) => (
              <li key={step.title} className="relative rounded-2xl border border-[#e6e8ed] bg-white p-5">
                <span className="font-display text-sm font-bold text-[#bd1e46]">Bước {i + 1}</span>
                <step.icon className="mt-3 h-6 w-6 text-[#141d2f]" aria-hidden />
                <h3 className="mt-3 font-semibold text-[#141d2f]">{step.title}</h3>
                <p className="mt-1 text-sm leading-6 text-[#667085]">{step.text}</p>
              </li>
            ))}
          </ol>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#141d2f] sm:text-3xl">{config.featuresTitle}</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {config.features.map((f) => (
              <article key={f.title} className="rounded-2xl border border-[#e6e8ed] bg-white p-5 transition-shadow hover:shadow-md">
                <div className="flex items-center justify-between">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#fdf0f3] text-[#bd1e46]"><f.icon className="h-5 w-5" aria-hidden /></span>
                  {f.tag && <span className="rounded-full bg-[#141d2f] px-2 py-0.5 text-[11px] font-semibold text-white">{f.tag}</span>}
                </div>
                <h3 className="mt-3 font-semibold text-[#141d2f]">{f.title}</h3>
                <p className="mt-1 text-sm leading-6 text-[#667085]">{f.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="grid gap-8 rounded-3xl bg-[#0b1220] p-8 text-white md:grid-cols-2">
          <div>
            <ShieldCheck className="h-8 w-8 text-[#ff8aa2]" aria-hidden />
            <h2 className="mt-3 font-display text-2xl font-bold">{config.promiseTitle}</h2>
          </div>
          <ul className="space-y-3">
            {config.promises.map((p) => <li key={p} className="flex gap-3 text-sm leading-6 text-[#d5dbe6]"><CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden />{p}</li>)}
          </ul>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#141d2f]">Câu hỏi thường gặp</h2>
          <div className="mt-4 divide-y divide-[#e6e8ed] rounded-2xl border border-[#e6e8ed] bg-white">
            {config.faqs.map(([q, a]) => (
              <details key={q} className="group p-5">
                <summary className="cursor-pointer list-none font-semibold text-[#141d2f] marker:hidden">{q}<span className="float-right text-[#bd1e46] group-open:rotate-45">+</span></summary>
                <p className="mt-2 text-sm leading-6 text-[#667085]">{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="flex flex-col items-start justify-between gap-4 rounded-3xl border border-[#f3c4d1] bg-[#fdf0f3] p-8 sm:flex-row sm:items-center">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#141d2f]">{config.closing}</h2>
            <p className="mt-1 flex items-center gap-1.5 text-sm text-[#667085]"><BellRing className="h-4 w-4" />Cần hỗ trợ? Viết cho chúng tôi: <a className="font-semibold text-[#bd1e46] hover:underline" href="mailto:lienhe@careerconnect.vn">lienhe@careerconnect.vn</a></p>
          </div>
          <Link href={config.primary.href} className="inline-flex h-12 items-center gap-2 rounded-xl bg-[#bd1e46] px-6 text-sm font-bold text-white hover:bg-[#a91840]">{config.primary.label}<ArrowRight className="h-4 w-4" /></Link>
        </section>
      </div>
    </PublicLayout>
  );
}

export function EmployerLanding() { return <Landing config={EMPLOYER} />; }
export function SchoolLanding() { return <Landing config={SCHOOL} />; }
