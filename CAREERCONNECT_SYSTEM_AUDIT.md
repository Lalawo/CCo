# CareerConnect.vn — System audit theo Master Prompt V5

Ngày: 01/10/2026. Phạm vi: mã nguồn và ứng dụng phát triển hiện tại.

Sections 1–11 ghi nhận baseline **trước triển khai**; kết quả chỉnh sửa và kiểm thử mới nhất nằm ở section 12. Các lỗi baseline đã được sửa không nên được đọc như trạng thái lỗi còn tồn tại.

## 1. CURRENT STATE — kết luận

CareerConnect.vn có nền tảng React/Express/PostgreSQL đang hoạt động, nhiều trang và API thực, nhưng **chưa đạt production-ready theo V5**. Các luồng mới có Clerk/membership cùng tồn tại với nhiều API legacy chưa kiểm tra quyền. Nhiều trang còn dữ liệu mẫu hoặc hành động giả lập. Không thể đánh đồng “có màn hình” với “chức năng vận hành hoàn chỉnh”.

Audit chỉ đọc hoàn tất trước khi triển khai đợt chỉnh sửa dưới đây. Không reset, seed, import, migration hoặc thay production. Không đọc giá trị secret. Không kiểm tra DB vật lý/production hoặc độ chính xác nguồn tuyển sinh; những mục này ghi rõ là chưa kiểm tra.

### CURRENT ARCHITECTURE / FRONTEND / BACKEND

- pnpm monorepo, Node 24, TypeScript, React/Vite, Wouter, TanStack Query, Tailwind/shadcn.
- Web hiện tại nằm tại `artifacts/jobconnect`; đây là định danh workspace kỹ thuật, không phải thương hiệu công khai.
- Express API tại `artifacts/api-server`, mount `/api`. PostgreSQL/Drizzle tại `lib/db`.
- OpenAPI/Orval tại `lib/api-spec`, client React và Zod được sinh tại các gói tương ứng.
- AuthContext demo/localStorage tồn tại cùng Clerk. Role chọn trong trình duyệt không chứng minh quyền truy cập server.
- Các endpoint education mới có kiểm tra Clerk + school membership, trong khi nhiều endpoint legacy không có guard.

## 2. TARGET STATE

Career & Education Connection Platform cho học sinh, sinh viên, người tìm việc, trường và doanh nghiệp. Hành trình: khám phá nghề → ngành/chương trình → trường/tuyển sinh → học tập → thực tập → việc làm → phát triển nghề nghiệp.

- Thương hiệu công khai thống nhất CareerConnect/CareerConnect.vn, không vay mượn nhận diện nền tảng khác.
- Một hệ điều hướng công khai nhất quán, tìm kiếm có tác dụng, route sâu và trạng thái loading/error/empty rõ.
- Dữ liệu thật có nguồn, ngày cập nhật và trạng thái xác minh; SAMPLE/DEMO không giả dạng dữ liệu chính thức.
- Danh mục public tách khỏi hồ sơ cá nhân và dữ liệu quản trị. Phân quyền/tenant/ownership thực hiện ở server.
- Điểm sàn, điểm chuẩn, điểm tham khảo và điểm quy đổi là bốn loại khác nhau, kèm năm/phương thức/tổ hợp/thang điểm/nguồn.
- Quy trình trường gửi → trường xác nhận → CareerConnect kiểm chứng → công bố, có audit before/after.
- Không đánh giá trường bằng “winner”, “best” hoặc thứ hạng trong chức năng so sánh.
- Giữ portal sinh viên và ứng viên riêng; không gộp hai track thực tập.
- Giữ nhóm Quản lý đào tạo gồm đúng năm mục: Khoa / Viện, Ngành / Chương trình, Khóa tuyển sinh, Lớp, Sinh viên.

## 3. CURRENT DATABASE / TABLES / RELATIONS

Repository khai báo **43 bảng Drizzle**, không phải bằng chứng DB thực tế hoặc production có đủ 43 bảng:

`schools`, `faculties`, `students`, `candidates`, `companies`, `company_users`, `jobs`, `internships`, `applications`, `career_fairs`, `admission_inquiries`, `admission_seasons`, `site_feature_flags`, `simulated_test_accounts`, `job_crawler_sources`, `job_crawler_runs`, `job_crawler_items`, `job_industries`, `school_data_connections`, `school_data_sync_runs`, `school_units`, `programs`, `admission_cohorts`, `school_advisors`, `classes`, `student_placements`, `admission_cycles`, `admission_methods`, `admission_quotas`, `admission_candidates`, `admission_applications`, `application_choices`, `admission_results`, `enrollments`, `courses`, `course_registrations`, `grades`, `student_status_history`, `tuition`, `school_memberships`, `audit_logs`, `school_imports`, `school_import_rows`.

Nguồn: `lib/db/src/schema/index.ts`, các schema `school-structure.ts`, `admissions.ts`, `academics.ts`, `school-access.ts`.

Quan hệ đã mô hình hóa:

- School → faculty/unit/program/cycle/student/membership.
- Program → cohort; cohort → class; student → placement/registration/grade/tuition/status.
- Cycle → method/quota/application; application → choice → result → enrollment → student.
- Company → company user; data connection → sync run.

### DATABASE GAP / MISSING ENTITIES / MISSING RELATIONS

- Chưa có master campus, unified events, company tours, school-company partnerships.
- Chưa có occupations, skills, certificates, career paths và các bảng nối program–career.
- Chưa có admission score/history/conversion entity đúng V5.
- Chưa có địa lý master cấp tỉnh/huyện/KCN; một phần số liệu tỉnh trong frontend là hardcode.
- `jobs.company_id/school_id`, `internships.company_id/school_id`, `candidates.school_id` chưa khai báo FK trong schema tương ứng. Không thêm FK trước khi kiểm tra orphan/deduplicate dữ liệu hiện hữu.
- Faculties và school_units là hai mô hình đơn vị cùng tồn tại; cần mapping chứ không tạo danh mục thứ ba.
- `job_industries` có catalog persisted/unique; job/company vẫn có ngành dạng text, cần chuẩn hóa có mapping.

## 4. EXISTING DATA / DUPLICATE DATA / SOURCE MANAGEMENT

- `mockJobs.ts` có 100 tin mẫu trong source. Không coi là tin tuyển dụng xác thực.
- `provinces.ts` có 34 tỉnh/thành cùng số liệu hardcode; API province-stats có aggregation DB riêng. Hai nguồn này cần hợp nhất.
- Home có tour/testimonial/student count cứng và fallback job/internship khi API rỗng.
- HUTECH import được mô tả `unverified` trong docs/script. Có link website chính thức không đồng nghĩa từng chỉ tiêu/điểm đã được xác minh.
- Script `hutech-phase1-import.ts --preview` vẫn ghi import audit rows: không phải dry-run zero-write.
- `docs/sql/education-2026-additive.sql` là script additive cho DB phát triển mới; không tự chạy trên DB hiện hữu. Tài liệu đã cảnh báo Drizzle push có thể gợi ý truncate dữ liệu trường.
- Chưa chạy truy vấn số lượng/duplicate/orphan; **không kết luận “không trùng”** hoặc đưa số row production.

## 5. CURRENT ROUTES / MODULES / FEATURES / ROUTE GAP

Các route public hiện có:

- `/` — Home.
- `/viec-lam[/:id]`, `/thuc-tap[/:id]`.
- `/truong-hoc[/:id]`, `/doanh-nghiep[/:id]`, `/tuyen-sinh[/:id]`.
- `/career-fair[/:id]`, `/tham-quan`; một số module dùng persisted feature flags.
- Portal `/student/*`, `/candidate/*`, `/employer/*`, `/school-admin/*`, `/super-admin/*`.
- Quản lý đào tạo: `/school-admin/education/{units,programs,cohorts,classes,students}`. Liên kết workflow/governance cũ redirect, không xóa dữ liệu.

Chức năng có API thực: job listing/detail/application, company directory, school directory, internship listing, admission inquiry, một số dashboard aggregation, education catalog/cohort/class/student từ nhập học.

Partial hoặc chưa hoàn chỉnh:

- Home có header/footer riêng khác PublicLayout; search chưa truyền giá trị.
- Schools tìm kiếm/tỉnh có state nhưng chưa lọc kết quả.
- Job saved state chưa persist; nhánh mock apply báo thành công giả; AI match/badge cứng.
- Candidate/employer lấy ID mặc định 1; profile/offers/KPI có demo.
- Permission save/super-admin có thao tác chỉ toast, không có mutation thật.
- Generic admission profile là mô phỏng có nhãn; school profile thiếu hệ liên kết khoa–ngành–chương trình–nghề.

Chưa có route/feature tương ứng đầy đủ V5:

`/search`, `/compare/{schools,programs,curriculums,benchmark-scores}`, `/explore/map`, `/career` và các nhánh discover/industries/occupations/majors/path/opportunities, `/admissions/conversion`, faculty profile, program/admission deep-link, master `/events`.

### ROUTE MIGRATION MAP

| Route mục tiêu V5 | Route hiện có | Hướng xử lý |
|---|---|---|
| `/jobs` | `/viec-lam` | Thêm alias/redirect sau khi xác định canonical; không xóa link cũ |
| `/internships` | `/thuc-tap` | Giữ phân biệt hai track |
| `/schools` | `/truong-hoc` | Giữ ID route; slug cần mapping ổn định |
| `/companies` | `/doanh-nghiep` | Giữ link hiện hữu và thêm mapping |
| `/admissions` | `/tuyen-sinh` | Không suy diễn điểm/ngành từ profile mẫu |
| `/university` | `/school-admin` | Alias sau khi RBAC/tenant đã hoàn thiện |
| `/admin` | `/super-admin` | Alias không thay thế server permission |
| `/events` | `/career-fair` | Cần event master trước khi hợp nhất |

Không thấy route live `/jobconnect/...`; không cần đổi đường dẫn artifact/package chỉ để đổi tên thương hiệu.

## 6. UI GAP / DESIGN DIRECTION

- Thay thông điệp “số 1/toàn diện nhất” chưa có chứng cứ bằng mô tả sản phẩm cụ thể.
- Một hệ navigation cho Home và public pages; mobile có đường tới trường/tuyển sinh/doanh nghiệp/tài khoản.
- Tìm đúng loại dữ liệu và truyền keyword/filter thật; không hiển thị control không có tác dụng.
- Không tạo menu tới trang chưa có nội dung; module chưa triển khai phải được ghi rõ, không tạo CTA chết.
- Giảm bảng/card lặp và những badge trang trí gây hiểu nhầm; dùng trạng thái truy vấn, thời điểm và nguồn thực.
- Tách public school catalog khỏi student roster; demo draft ở training được ghi rõ và chỉ trong bộ nhớ phiên.
- Responsive cần kiểm tra desktop 1440/1280, tablet 1024/768 và mobile 430/390/375 theo từng flow.

## 7. AUTHENTICATION / RBAC GAP / SECURITY GAP

### P0 — chặn phát hành với dữ liệu thật

Clerk middleware không phải auth guard mặc định (`api-server/src/app.ts:36–49`).

- Legacy jobs/schools/companies/career-fairs mutation chưa auth.
- Candidates/applications đọc/ghi theo ID/query không kiểm tra ownership.
- Candidate/employer portal dùng candidateId/companyId mặc định hoặc do caller chọn.
- `/school/students` đọc email/GPA/bio và trường từ query chưa auth.
- `/admin/users`, feature flags, job crawler, taxonomy mutation chưa auth.
- Data connection CRUD/test/sync dựa schoolId query/fallback trường đầu tiên.
- Demo/localStorage role và `/auth/test-login` không chứng minh danh tính.

Nguồn: `routes/jobs.ts`, `schools.ts`, `companies.ts`, `candidates.ts`, `applications.ts`, `portal-candidate.ts`, `portal-employer.ts`, `portal-school.ts`, `admin-users.ts`, `site-features.ts`, `job-crawler.ts`, `job-industries.ts`, `school-data-connections.ts`.

### P1

- CORS phản chiếu origin bất kỳ với credentials; thiếu bằng chứng CSRF/rate limiter/security headers.
- Input constraints chưa đủ; score có number|string nhưng chưa kiểm tra miền/thang điểm.
- Client có thể gửi trường verification/status; thiếu workflow review/publish đáng tin cậy.
- Chưa chứng minh upload API/private storage/MIME/size/security scanning.
- Authenticated ≠ authorized: cần tenant/ownership ở mọi query và mutation.

### Automated security scan baseline

Scanner chạy ngày 01/10/2026:

- Dependency scan: **49 findings** — 11 critical, 21 high, 13 moderate, 4 low.
- SAST: 1 medium tại `services/job-crawler.ts:121`, SHA-1. Cần phân biệt fingerprint/dedup với hashing bảo mật trước khi thay để không phá khóa dữ liệu.
- Privacy/dataflow scan: 0 findings. Đây không phải bằng chứng không có PII exposure; audit thủ công tìm thấy endpoint mở.
- Critical tập trung Orval 8.9.1 (generator RCE khi xử lý input/spec độc hại; fix được scanner nêu 8.21.0+). High gồm fast-uri, brace-expansion, browserslist, js-yaml, linkify-it, postcss và Vite.
- Một số finding là tooling hoặc Windows-only; môi trường hiện tại Linux. Phải đánh giá reachability, cập nhật phiên bản tương thích và kiểm tra codegen/build, không diễn giải là hệ thống đã bị xâm nhập.

## 8. API GAP / PERFORMANCE GAP

- Spec v0.1.0 chưa mô tả education, admin, school connector, auth/test APIs hay security schemes đầy đủ.
- Generated frontend callers lệch contract: ID object/string thay vì number, dùng field/query không có trong schema.
- Full frontend typecheck hiện lỗi 18 diagnostics tại CareerFairDetail, CareerFairs, CompanyDetail, Home, InternshipDetail, dashboard Overview, super-admin Schools.
- Vite build thành công ở đợt trước không thay thế typecheck.
- Jobs tải tối đa 10.000 để lọc client-side; một số API không cap pagination.
- N+1 trong employer job counts, internship enrichment, application enrichment.
- Chưa benchmark production, DB index usage/search/map hay tải đồng thời.

## 9. SEO GAP / CURRENT BRANDING / BRANDING MIGRATION

- `index.html` đang lang=en; meta description/OG/Twitter còn “built on Replit” placeholder.
- Chưa thấy dynamic canonical/title/schema, sitemap; robots cho crawl rộng.
- Favicon là vuông cam; layout logo generic briefcase.
- Tìm source/config/docs/research không tính generated/UI-kit: 8 dòng/7 file còn tên cũ:
  - `replit.md:8,32` và `artifacts/jobconnect/package.json:2`: định danh kỹ thuật, giữ nguyên hiện tại.
  - `research/admissions-2026-notes.md:10`: tài liệu lịch sử.
  - `pages/employer/Internships.tsx:490`: text live cần sửa.
  - `lib/api-spec/openapi.yaml:6`: mô tả cần đổi và regenerate.
  - `pages/super-admin/ContentSettings.tsx:349`: social URL cần xác minh, không đoán URL mới.
  - `pages/super-admin/Media.tsx:30`: tên demo asset cần đổi/ghi nhãn.
- Generated files có banner tên cũ từ spec, không sửa thủ công.
- 149 dòng/28 file `attached_assets` là archive, không sửa nội dung lịch sử.
- Không tìm thấy brand-prefixed SQL table trong danh sách 43 schema; DB vật lý chưa kiểm tra.
- API/domain/env references: tên workspace nội bộ không phải domain production; không đọc secret, không thay OAuth/CORS/cookie/webhook/domain khi chưa biết URL chuẩn.

### DOMAIN / ENVIRONMENT / PRODUCTION

Chưa kiểm tra production deployment/domain, OAuth callbacks, email/webhook/canonical URL thực. CareerConnect.vn là brand/domain mục tiêu trong tài liệu, chưa chứng minh domain đã được gắn vào bản publish. Không tự thay domain hay đưa guessed published URL vào SEO.

## 10. MIGRATION PLAN / IMPLEMENTATION PLAN

| Phase | Nội dung / điều kiện hoàn tất |
|---|---|
| 1 | Audit có bằng chứng; brand live sạch; public navigation/search trung thực, không xóa lịch sử |
| 2 | Inventory DB thực bằng aggregate read-only; duplicate/orphan mapping; additive migrations + rollback |
| 3 | Admission plan/year/method/combination/target/timeline và nguồn từng dòng |
| 4 | Bốn loại điểm, history/conversion; compare tối đa 4, không ranking, không số ước lượng |
| 5 | School/campus/faculty/program profile và liên kết, slug migration |
| 6 | Career taxonomy/path/discovery, chỉ gợi ý chứ không khẳng định phù hợp |
| 7 | Company/job tenant ownership, apply/save thật và dữ liệu tuyển dụng có nguồn |
| 8 | Hai track internship; event master, tour review, partnership có nguồn |
| 9 | Global search/map DB-backed, pagination, số tỉnh có unclassified reconciliation |
| 10 | School membership, editor/reviewer workflow, năm mục đào tạo được giữ |
| 11 | Admin deny-by-default, approval queue old/new, audit và taxonomy |
| 12 | Dynamic SEO, verified production URL, dependencies, CORS/CSRF/rate limits/index/performance |
| 13 | Auth/RBAC/ownership/score/search/approval tests + responsive; typecheck/build pass |
| 14 | Release checklist, backup, production migration approval, publish do người dùng quyết định |

**Thứ tự an toàn:** privacy/auth P0 được xử lý trước khi bất kỳ phase nào công bố dữ liệu thật. Không đợi Phase 12 để chặn API mở.

## 11. RISK REPORT / RELEASE GATES

1. **Critical:** API PII/mutation/admin legacy mở. Guard-only chưa thay thế tenant ownership hay onboarding đầy đủ.
2. **High:** người dùng hiểu data/AI/success giả là thật; xóa nhánh giả hoặc ghi nhãn và chặn hành động.
3. **High:** thay schema/reset/force push có thể mất dữ liệu. Không chạy khi chưa có backup, mapping và approval.
4. **High:** điểm tuyển sinh không có official source/scale/type; không công bố số suy diễn.
5. **High:** dependency findings và generated contract drift; xử lý bằng upgrade tương thích + verification.
6. **Medium:** đổi package/artifact/domain phá workflow, callback hoặc cookie; chỉ đổi brand công khai trước.
7. **Medium:** menu toàn V5 nhưng route rỗng tạo cảm giác hoàn thiện giả; mở theo chức năng thực.

Để tuyên bố production-ready còn phải: xác nhận dữ liệu & môi trường, hoàn thiện ownership/workflow, sửa lỗ hổng/dependencies, pass typecheck/build/critical tests, SEO/source/backup checks. Audit này không chứng nhận những điều chưa kiểm tra.

## 12. ĐỢT TRIỂN KHAI SAU AUDIT

Mục tiêu đợt đầu: public Home/navigation hiện đại và thống nhất; search/filter có tác dụng; bỏ claim/fallback gây hiểu nhầm; sửa brand/metadata live; bảo vệ API nhạy cảm theo quyền server. Không đổi database/framework/production, không bỏ năm mục Quản lý đào tạo.

### 12.1 Đã triển khai

- Home dùng chung PublicLayout, điều hướng desktop/mobile nhất quán, giữ feature flags, hai portal student/candidate và hai track thực tập.
- Các trang trường/việc làm/thực tập/doanh nghiệp/tuyển sinh dùng header/search/filter/CTA cùng bảng màu xanh–kem. Đã bỏ claim “đối tác”, “hàng đầu”, “hàng nghìn cơ hội mới mỗi ngày” khi chưa có bằng chứng.
- Search có input/category thật, chuyển keyword `q` tới danh mục hiện có. Các trang việc làm, thực tập, trường, doanh nghiệp, tuyển sinh/sự kiện đọc keyword; lọc trường theo keyword/tỉnh đã có tác dụng.
- Home dùng API highlights/counts cùng loading/error/retry/empty. Không còn nhánh thay thế cơ hội mẫu, testimonial giả, số sinh viên cứng hoặc claim “số 1”.
- Job/company/internship/detail/dashboard callers khớp generated contract; bỏ AI-match giả và metadata suy diễn. Hồ sơ ứng tuyển cần liên kết server; demo apply không hoạt động; chỉ báo thành công khi API thực sự thành công.
- Career fair booth/schedule còn DEMO nhưng có nhãn và không bật check-in/CV giả.
- Super-admin school list không gửi query không được hỗ trợ, không tự suy diễn plan/ownership/địa chỉ/partner cấu trúc; có lỗi API rõ và CSV export.
- HTML lang=vi; metadata tiếng Việt; favicon CareerConnect gốc; route-level metadata public/private; robots chặn portal/auth. Social URL chưa xác minh để trống.
- Branding live scan trong source/public/API/spec/generated không còn tên cũ không phù hợp. Internal package/artifact identity và archive được giữ.

### 12.2 P0 protection và giới hạn tương thích

- Middleware sau Clerk bảo vệ trước toàn bộ API router. API legacy PII/admin/mutation chưa có ownership chỉ cho persisted SYSTEM_ADMIN/SUPER_ADMIN, không tin role demo từ browser.
- Anonymous nhận 401; signed-in không đủ role nhận 403; lỗi membership lookup fail closed 503. Danh mục public giữ GET/HEAD không cần đăng nhập.
- Data connections cần schoolId tường minh và SCHOOL_ADMIN đúng trường hoặc platform admin. Legacy school APIs không còn mặc định trường đầu tiên; những API chưa scope an toàn bị giới hạn platform admin.
- Inquiry public có bounded name/email/phone/input và kiểm tra season. Production test-login trả 404 khi NODE_ENV=production; dev simulated identity không cấp quyền API.
- Education candidate association được kiểm tra **trước insert/đọc candidate toàn cục** bằng school-scoped creation audit hoặc quan hệ application/cycle đã tồn tại. Không cho phép tạo liên kết mới để tự cấp quyền đọc hồ sơ trường khác.
- Các route education có Clerk/membership giữ RBAC hiện hữu; public education catalog vẫn mở.
- **Chưa có đầy đủ candidate/employer ownership.** Vì vậy legacy apply/profile/employer operations của non-admin bị chặn, không phải đã được triển khai thành quy trình production. Cần onboarding/mapping danh tính và quyền sở hữu trước khi mở lại. Các trang quản trị demo không còn có quyền đọc/ghi API riêng tư.

### 12.3 Dependency và generated-library compatibility

- Orval 8.38.0, Vite 7.3.6; updates/scoped compatible fixes cho undici, fast-uri, qs, Babel, body-parser, browserslist, PostCSS; bỏ các dependency chain cũ bị cảnh báo.
- Giữ release-age/firewall policy. Không dùng exemption để cài phiên bản quá mới bị firewall từ chối.
- Orval upgrade thay auto-defaults: đã đặt explicit Query v5/Zod 3 target, thêm DOM iterable typings, regenerate từ spec. Không sửa tay generated output hoặc đổi runtime Zod major.
- Dependency audit sau sửa: **0 critical, 0 high, 0 moderate, 1 low**, so với baseline 49.
- Remaining low: esbuild 0.27.3, Windows-only dev-server finding, fix 0.28.1. Giữ toolchain Linux hiện tại để tránh pre-1.0 breaking upgrade; cần xử lý trước khi dùng trên Windows.
- SAST fingerprint finding baseline chưa thay đổi. Dependency result không phải chứng nhận toàn bộ hệ thống an toàn.

### 12.4 Đã kiểm thử

- `pnpm run typecheck`: PASS toàn workspace, gồm libraries, API, web, sandbox và scripts. 18 lỗi baseline đã được khắc phục.
- Web production build: PASS với BASE_PATH=/; API build: PASS.
- Candidate-school evidence tests: **5/5 PASS**, pure/non-mutating.
- API auth regression qua dev proxy: **30/30 PASS**, gồm public catalog/HEAD 200, protected reads/HEAD và POST/PUT/PATCH/DELETE anonymous 401, invalid inquiry 400 trước insert.
- Anonymous education catalog 200; riêng tư student timeline 401.
- Home screenshots: desktop 1440×1000 và mobile 390×1100 render được, không lỗi browser runtime. School keyword không khớp hiển thị 0 trường và empty state, không rơi về mock rows.
- Managed API/web workflows đã restart và phục vụ; không migration/reset/seed/import/production change.
- `git diff --check`: PASS.

### 12.5 Chưa kiểm thử / chưa đạt nghiệm thu V5

- Chưa thử phiên Clerk thật với school/platform admin và non-admin; 403 role/ownership mới có kiểm tra mã/policy, không end-to-end phiên thật. Không giả lập credential để tuyên bố đã thử.
- Chưa truy vấn DB production/count/duplicates/orphans; chưa xác minh nguồn từng school/program/company/job/admission row.
- Chưa triển khai admissions four-score/history/conversion/compare, career taxonomy/path, unified events/partnerships/global search/map và toàn bộ review/publish workflow.
- Chưa full RBAC/tenant onboarding cho legacy employer/candidate, CSRF/rate limits/CORS hardening/upload/pagination/index/performance.
- SEO client-side chưa có canonical/og:url/sitemap dùng published URL đã xác minh hoặc SSR/prerender metadata từng entity.
- Browser báo Clerk development instance; production auth environment cần cấu hình/kiểm chứng trước release.
- School list vẫn client-paginate dataset trả về; related jobs một số detail chỉ xét tối đa 100 jobs. Chưa phải scalable discovery đầy đủ.
- Web build còn sourcemap warnings ở UI primitives và JS chunk lớn (~2 MB minified); không chặn render nhưng cần code splitting/performance phase.
- Phases 2–14 ở section 10 là kế hoạch, **không được ghi là đã hoàn thành**. Phase 1 cùng đợt sửa public/trust/P0 là phạm vi bàn giao lần này.

**Kết luận sau đợt sửa:** baseline rõ hơn, giao diện công khai và API guard đã được cải thiện có kiểm chứng; chưa chứng nhận production-ready và chưa đề nghị publish.