import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { Link } from "wouter";
import {
  ArrowRight,
  Building2,
  Check,
  CircleAlert,
  ClipboardCheck,
  Download,
  GraduationCap,
  Layers3,
  LockKeyhole,
  Users,
} from "lucide-react";

const REPORT_AREAS = [
  {
    title: "Kết quả việc làm sau tốt nghiệp",
    detail: "Chưa có bộ dữ liệu kết quả việc làm được duyệt để công bố.",
    icon: GraduationCap,
  },
  {
    title: "Thu nhập thực tế",
    detail: "Chưa có nguồn xác minh thu nhập thực tế của người học sau tốt nghiệp.",
    icon: Layers3,
  },
  {
    title: "Kết quả hợp tác đã xác minh",
    detail: "Danh mục doanh nghiệp hoặc vị trí thực tập không thay thế bằng chứng về kết quả hợp tác.",
    icon: Building2,
  },
];

const PUBLICATION_REQUIREMENTS = [
  {
    title: "Kỳ báo cáo",
    detail: "Chưa xác định và xác minh khoảng thời gian được phản ánh.",
  },
  {
    title: "Nguồn dữ liệu",
    detail: "Chưa có bộ khảo sát hoặc báo cáo kết quả sau tốt nghiệp được phê duyệt.",
  },
  {
    title: "Phương pháp tính",
    detail: "Chưa xác nhận định nghĩa, phạm vi mẫu và cách tính chỉ số.",
  },
];

const OPERATIONAL_AREAS = [
  {
    label: "Sinh viên",
    detail: "Quản lý hồ sơ được liên kết với trường",
    href: "/school-admin/students",
    icon: Users,
  },
  {
    label: "Thực tập",
    detail: "Quản lý vị trí và chương trình hiện có",
    href: "/school-admin/internships",
    icon: GraduationCap,
  },
  {
    label: "Doanh nghiệp",
    detail: "Quản lý danh mục doanh nghiệp",
    href: "/school-admin/companies",
    icon: Building2,
  },
];

export default function SchoolAdminReports() {
  const { user } = useAuth();

  return (
    <SchoolAdminLayout>
      <div className="mx-auto max-w-[1040px]">
        <header className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.19em] text-[#806d8c]">
              Báo cáo & Kết quả
            </p>
            <h1 className="mt-1 text-[28px] font-semibold tracking-[-.035em] text-[#302440] md:text-[34px]">
              Báo cáo trường
            </h1>
            <p className="mt-1 text-sm text-[#797284]" data-testid="text-report-school">
              {user?.tenantName ?? "Không gian quản trị trường"}
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            disabled
            aria-describedby="report-export-unavailable"
            data-testid="button-export-school-report"
            className="cursor-not-allowed border-[#e4dfe8] bg-[#f4f2f6] text-[#898291] opacity-100"
          >
            <Download className="mr-1.5 h-4 w-4" aria-hidden="true" />
            Xuất báo cáo
          </Button>
        </header>

        <section
          className="overflow-hidden rounded-2xl border border-[#e7dfcf] bg-[#fffdf8]"
          aria-labelledby="publication-gate-title"
          data-testid="status-school-reports-unavailable"
        >
          <div className="relative overflow-hidden bg-[#413453] px-5 py-6 text-white sm:px-8 sm:py-8">
            <div className="pointer-events-none absolute -right-10 -top-24 h-64 w-64 rounded-full border border-white/[.12]" aria-hidden="true" />
            <div className="pointer-events-none absolute -right-1 -top-16 h-48 w-48 rounded-full border border-white/[.12]" aria-hidden="true" />
            <div className="relative flex flex-wrap items-start justify-between gap-5">
              <div className="flex max-w-2xl items-start gap-3.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f1e8cb] text-[#735a2d]">
                  <LockKeyhole className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-[.17em] text-[#d9d0e0]">
                    Cổng kiểm soát công bố
                  </p>
                  <h2 id="publication-gate-title" className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">
                    Chưa đủ căn cứ để xuất bản kết quả
                  </h2>
                  <p className="mt-2 text-sm leading-6 text-[#e0d9e7]">
                    Báo cáo việc làm, thu nhập thực tế và kết quả hợp tác đã xác minh đang tạm dừng.
                    Kỳ báo cáo, nguồn dữ liệu và phương pháp tính chưa được xác minh; vì vậy trang
                    không hiển thị chỉ số hoặc tệp xuất.
                  </p>
                </div>
              </div>
              <span className="relative inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[#f1e8cb]/30 bg-[#f1e8cb]/10 px-3 py-1.5 text-[11px] font-semibold text-[#f1e8cb]">
                <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                Chưa sẵn sàng công bố
              </span>
            </div>
          </div>

          <div className="grid gap-0 divide-y divide-[#eee7d9] md:grid-cols-3 md:divide-x md:divide-y-0">
            {PUBLICATION_REQUIREMENTS.map(({ title, detail }) => (
              <div key={title} className="flex gap-3 px-5 py-4 sm:px-6">
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#f6eee0] text-[#896b44]">
                  <CircleAlert className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-semibold text-[#443b4f]">{title}</p>
                  <p className="mt-1 text-[11px] leading-5 text-[#797284]">{detail}</p>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="mt-7" aria-labelledby="report-coverage-title">
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#85758f]">
                Phạm vi báo cáo
              </p>
              <h2 id="report-coverage-title" className="mt-1 text-base font-semibold text-[#393046]">
                Chưa có kết quả được duyệt
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#e2d9e9] bg-[#f5f0f7] px-2.5 py-1 text-[10px] font-semibold text-[#776284]">
              <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Chờ xác minh
            </span>
          </div>
          <div className="overflow-hidden rounded-2xl border border-[#e7e1eb] bg-white">
            {REPORT_AREAS.map(({ title, detail, icon: Icon }, index) => (
              <article
                key={title}
                className={`flex items-start gap-3.5 px-4 py-4 sm:px-5 ${
                  index < REPORT_AREAS.length - 1 ? "border-b border-[#f0edf2]" : ""
                }`}
                data-testid={`report-area-${index + 1}`}
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f2eef5] text-[#715d80]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-[#43394e]">{title}</h3>
                  <p className="mt-1 text-xs leading-5 text-[#827b8a]">{detail}</p>
                </div>
                <span className="mt-0.5 shrink-0 rounded-full border border-[#e8dfce] bg-[#faf5e9] px-2 py-1 text-[9px] font-semibold text-[#806b45]">
                  Chưa công bố
                </span>
              </article>
            ))}
          </div>
        </section>

        <section
          className="mt-5 rounded-2xl border border-[#dce5e1] bg-[#f3f8f5] p-4 sm:p-5"
          aria-labelledby="interpretation-title"
          data-testid="report-interpretation-note"
        >
          <div className="flex items-start gap-3">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-[#557565]">
              <Check className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 id="interpretation-title" className="text-sm font-semibold text-[#354b40]">
                Ranh giới dữ liệu được giữ rõ ràng
              </h2>
              <p className="mt-1 max-w-3xl text-xs leading-5 text-[#5e7569]">
                Số lượng sinh viên, vị trí thực tập và doanh nghiệp là thông tin vận hành; chúng
                không xác nhận tình trạng việc làm sau tốt nghiệp hay kết quả hợp tác. Mức lương
                ứng viên mong muốn cũng không phải thu nhập thực tế. Không dùng các dữ liệu này làm
                chỉ số thay thế trong báo cáo.
              </p>
            </div>
          </div>
          <p id="report-export-unavailable" className="ml-11 mt-3 text-[11px] font-medium text-[#557565]">
            Tải xuống được giữ vô hiệu cho đến khi có bộ dữ liệu báo cáo được phê duyệt.
          </p>
        </section>

        <section className="mt-8" aria-labelledby="operational-management-title">
          <div className="mb-3">
            <p className="text-[10px] font-bold uppercase tracking-[.16em] text-[#85758f]">
              Quản lý vận hành
            </p>
            <h2 id="operational-management-title" className="mt-1 text-base font-semibold text-[#393046]">
              Mở danh mục trong cổng trường
            </h2>
            <p className="mt-1 text-xs leading-5 text-[#817989]">
              Các khu vực dưới đây phục vụ quản lý hồ sơ, không phải nguồn số liệu kết quả báo cáo.
            </p>
          </div>
          <div className="grid gap-3 md:grid-cols-3">
            {OPERATIONAL_AREAS.map(({ label, detail, href, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                data-testid={`link-report-source-${href.split("/").filter(Boolean).at(-1)}`}
                className="group flex items-center gap-3 rounded-xl border border-[#e7e1eb] bg-white p-4 transition-colors hover:border-[#d8cde1] hover:bg-[#fbf9fc]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#f2eef5] text-[#715d80]">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-semibold text-[#43394e]">{label}</span>
                  <span className="mt-0.5 block text-[11px] leading-4 text-[#817989]">{detail}</span>
                </span>
                <ArrowRight className="h-4 w-4 shrink-0 text-[#9c91a5] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            ))}
          </div>
        </section>

        <footer className="mt-7 flex flex-wrap items-center justify-between gap-2 border-t border-[#e7e1eb] px-1 pt-4 text-[10px] text-[#928a98]">
          <span>CareerConnect.vn · Quản trị trường</span>
          <span>Chỉ công bố khi kỳ, nguồn và phương pháp đã được xác minh</span>
        </footer>
      </div>
    </SchoolAdminLayout>
  );
}
