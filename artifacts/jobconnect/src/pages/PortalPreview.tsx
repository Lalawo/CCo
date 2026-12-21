import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "wouter";
import { ArrowUpRight, BriefcaseBusiness, GraduationCap, RefreshCw, School, Search, ShieldCheck, UserRound } from "lucide-react";
import PublicLayout from "@/components/layout/PublicLayout";
import {
  fetchSchoolPreviewRows,
  filterSchoolPreviewRows,
  getSchoolPreviewPage,
  schoolPreviewHref,
} from "@/lib/school-portal-preview";

const PORTAL_PREVIEWS = [
  { href: "/super-admin", label: "Super Admin", description: "Giao diện quản trị toàn hệ thống.", icon: ShieldCheck },
  { href: "/student", label: "Sinh viên", description: "Giao diện học tập, thực tập và phát triển nghề nghiệp.", icon: GraduationCap },
  { href: "/candidate", label: "Ứng viên", description: "Giao diện hồ sơ, tìm việc và ứng tuyển.", icon: UserRound },
  { href: "/employer", label: "Doanh nghiệp", description: "Giao diện tuyển dụng và quản lý ứng viên.", icon: BriefcaseBusiness },
];

export default function PortalPreview() {
  const [schools, setSchools] = useState<Array<{ id: number; name: string; province: string | null }>>([]);
  const [schoolsLoading, setSchoolsLoading] = useState(true);
  const [schoolsLoaded, setSchoolsLoaded] = useState(false);
  const [schoolsError, setSchoolsError] = useState("");
  const [schoolSearch, setSchoolSearch] = useState("");
  const [schoolPage, setSchoolPage] = useState(1);
  const schoolsRequestInFlight = useRef(false);
  const isMounted = useRef(false);
  const filteredSchools = filterSchoolPreviewRows(schools, schoolSearch);
  const schoolPageData = getSchoolPreviewPage(filteredSchools, schoolPage);

  const loadSchools = useCallback(async () => {
    if (schoolsRequestInFlight.current) return;
    schoolsRequestInFlight.current = true;
    setSchoolsLoading(true);

    try {
      const rows = await fetchSchoolPreviewRows();
      if (isMounted.current) {
        setSchools(rows);
        setSchoolsError("");
        setSchoolsLoaded(true);
        setSchoolPage(1);
      }
    } catch (error) {
      if (isMounted.current) {
        setSchoolsError(error instanceof Error ? error.message : "Không tải được danh sách trường.");
      }
    } finally {
      schoolsRequestInFlight.current = false;
      if (isMounted.current) setSchoolsLoading(false);
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;
    void loadSchools();
    return () => { isMounted.current = false; };
  }, [loadSchools]);

  return (
    <PublicLayout>
      <section className="min-h-[65vh] bg-[#f7f8fa] px-5 py-12 sm:px-8">
        <div className="mx-auto max-w-5xl">
          <p className="text-xs font-bold uppercase tracking-widest text-[#005aff]">Chế độ thiết kế</p>
          <h1 className="mt-3 font-display text-3xl font-bold text-[#172235] sm:text-4xl">Xem giao diện các portal</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-[#596477]">
            Chọn portal để mở trực tiếp bằng đường dẫn riêng. Không cần username hoặc password để xem giao diện.
          </p>
          <div className="mt-5 rounded-xl border border-[#e5e7eb] bg-white p-4 text-sm leading-6 text-[#596477]" role="note">
            Đây là lối vào dành cho thiết kế trong bản xem trước. Một số màn hình có dữ liệu minh họa;
            dữ liệu thật và thao tác quản trị vẫn yêu cầu đăng nhập và quyền phù hợp. Không có tài khoản hay phiên quản trị được tạo khi mở các link này.
          </div>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {PORTAL_PREVIEWS.map(({ href, label, description, icon: Icon }) => (
              <Link key={href} href={href} data-testid={`link-preview-${href.slice(1)}`}
                className="group rounded-xl border border-[#e2e5eb] bg-white p-6 transition hover:border-[#005aff] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005aff]">
                <div className="flex items-center justify-between">
                  <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-[#edf1f9] text-[#005aff]"><Icon className="h-5 w-5" /></span>
                  <ArrowUpRight className="h-5 w-5 text-[#8b94a3] group-hover:text-[#005aff]" />
                </div>
                <h2 className="mt-4 text-lg font-bold text-[#172235]">{label}</h2>
                <p className="mt-2 text-sm leading-6 text-[#596477]">{description}</p>
                <p className="mt-4 font-mono text-xs text-[#005aff]">{href}</p>
                <p className="mt-2 text-xs text-[#8b94a3]">Mở giao diện · Không cần đăng nhập</p>
              </Link>
            ))}
          </div>
          <section id="school-previews" className="mt-12 scroll-mt-8" aria-busy={schoolsLoading}>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[#005aff]">Không cần mật khẩu</p>
                <h2 className="mt-2 text-2xl font-bold text-[#172235]">Xem portal của từng trường</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-[#596477]">
                  Mở giao diện School Admin theo trường đã chọn. Đây là bản xem thử, không đăng nhập và không đọc/ghi dữ liệu thật.
                </p>
              </div>
              {schoolsLoaded && !schoolsError && (
                <button
                  type="button"
                  onClick={() => void loadSchools()}
                  disabled={schoolsLoading}
                  data-testid="button-school-preview-refresh"
                  aria-label={schoolsLoading ? "Đang làm mới danh sách trường" : "Làm mới danh sách trường"}
                  className="inline-flex min-h-10 shrink-0 items-center justify-center gap-2 self-start rounded-lg border border-[#dce2e9] bg-white px-3 py-2 text-sm font-semibold text-[#172235] transition hover:border-[#005aff] hover:text-[#005aff] disabled:cursor-not-allowed disabled:opacity-60 sm:self-auto"
                >
                  <RefreshCw className={`h-4 w-4 ${schoolsLoading ? "animate-spin" : ""}`} />
                  <span aria-live="polite">{schoolsLoading ? "Đang làm mới…" : "Làm mới danh sách"}</span>
                </button>
              )}
            </div>
            {schoolsError ? (
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800" role="alert">
                <span>{schoolsError}</span>
                <button
                  type="button"
                  onClick={() => void loadSchools()}
                  disabled={schoolsLoading}
                  data-testid="button-school-preview-retry"
                  className="inline-flex items-center gap-2 rounded-lg border border-rose-300 bg-white px-3 py-2 font-semibold text-rose-800 transition hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  <RefreshCw className={`h-4 w-4 ${schoolsLoading ? "animate-spin" : ""}`} />
                  {schoolsLoading ? "Đang thử lại…" : "Thử tải lại"}
                </button>
              </div>
            ) : schoolsLoading ? (
              <p className="mt-5 rounded-xl border border-[#e2e5eb] bg-white p-5 text-sm text-[#596477]">Đang tải danh sách trường…</p>
            ) : schools.length === 0 ? (
              <p className="mt-5 rounded-xl border border-dashed border-[#d2d7df] bg-white p-5 text-sm text-[#596477]">Chưa có trường để xem thử.</p>
            ) : (
              <>
                <label className="mt-5 flex h-11 max-w-xl items-center gap-2 rounded-xl border border-[#dfe3ea] bg-white px-3 text-sm text-[#596477] focus-within:border-[#005aff]">
                  <Search className="h-4 w-4 shrink-0 text-[#8b94a3]" />
                  <span className="sr-only">Tìm trường</span>
                  <input
                    type="search"
                    value={schoolSearch}
                    onChange={event => {
                      setSchoolSearch(event.target.value);
                      setSchoolPage(1);
                    }}
                    placeholder="Tìm theo tên trường hoặc tỉnh/thành..."
                    className="h-full w-full bg-transparent outline-none placeholder:text-[#9aa2af]"
                    data-testid="input-school-preview-search"
                  />
                </label>
                {filteredSchools.length > 0 ? (
                  <>
                    <p className="mt-4 text-xs text-[#718096]" data-testid="text-school-preview-count">
                      Hiển thị {schoolPageData.start + 1}–{schoolPageData.start + schoolPageData.rows.length} / {schoolPageData.total} trường phù hợp
                    </p>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                    {schoolPageData.rows.map(school => (
                      <Link
                        key={school.id}
                        href={schoolPreviewHref(school.id)}
                        data-testid={`link-school-preview-${school.id}`}
                        className="group flex items-center justify-between gap-3 rounded-xl border border-[#e2e5eb] bg-white p-4 transition hover:border-[#005aff] hover:shadow-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#005aff]"
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#edf1f9] text-[#005aff]"><School className="h-5 w-5" /></span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-bold text-[#172235]">{school.name}</span>
                            <span className="mt-1 block text-xs text-[#8b94a3]">{school.province || "Chưa cập nhật tỉnh/thành"}</span>
                          </span>
                        </span>
                        <ArrowUpRight className="h-4 w-4 shrink-0 text-[#8b94a3] group-hover:text-[#005aff]" />
                      </Link>
                    ))}
                    </div>
                    {schoolPageData.pageCount > 1 && (
                      <nav aria-label="Phân trang trường xem thử" className="mt-6 flex items-center justify-between border-t border-[#e5e7eb] pt-4">
                        <button
                          type="button"
                          onClick={() => setSchoolPage(page => Math.max(1, page - 1))}
                          disabled={schoolPageData.page <= 1}
                          data-testid="button-school-preview-previous"
                          className="rounded-xl border border-[#dce2e9] px-4 py-2 text-sm font-semibold text-[#172235] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Trước
                        </button>
                        <span className="text-xs font-semibold text-[#718096]" data-testid="text-school-preview-page">
                          Trang {schoolPageData.page} / {schoolPageData.pageCount}
                        </span>
                        <button
                          type="button"
                          onClick={() => setSchoolPage(page => Math.min(schoolPageData.pageCount, page + 1))}
                          disabled={schoolPageData.page >= schoolPageData.pageCount}
                          data-testid="button-school-preview-next"
                          className="rounded-xl border border-[#dce2e9] px-4 py-2 text-sm font-semibold text-[#172235] disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          Tiếp
                        </button>
                      </nav>
                    )}
                  </>
                ) : (
                  <p className="mt-4 rounded-xl border border-dashed border-[#d2d7df] bg-white p-5 text-sm text-[#596477]">Không tìm thấy trường phù hợp.</p>
                )}
              </>
            )}
          </section>
        </div>
      </section>
    </PublicLayout>
  );
}