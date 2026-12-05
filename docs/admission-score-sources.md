# Curated admissions-score source seed

This is a development-only, source-reviewed fixture, not an automatic production
import. The curated dataset is in
[`scripts/src/admission-score-source-data.ts`](../scripts/src/admission-score-source-data.ts);
the guarded, read-only-preview/explicit-apply runner is
[`scripts/src/admission-score-sources.ts`](../scripts/src/admission-score-sources.ts).
The fixture contains **26 score rows**, from **three existing schools**, across
**2024 and 2025**, with THPT, transcript, and HSA/assessment methods. It does not
contain estimated or fabricated 2026 values.

The source page, date, original score scale, scoring basis, verification time,
and a verbatim score-bearing excerpt are attached to each row. Excerpts include
the relevant original column labels and score row/cells so a reviewer can tell
which table column a value belongs to. Where an HTML table has multi-row headers,
the excerpt joins separate verbatim header and row fragments with a newline;
that join is not source prose.

## Official score sources and extracted records

### DKC — HUTECH

| Evidence | Official source |
| --- | --- |
| 2024 THPT cutoff | [HUTECH công bố điểm chuẩn theo điểm thi tốt nghiệp THPT 2024: 16 - 21 điểm](https://www.hutech.edu.vn/tuyensinh/tin-tuyen-sinh/14618998-hutech-cong-bo-diem-chuan-theo-diem-thi-tot-nghiep-thpt-2024-16-21-diem) — **2024-08-17** |
| 2025 cutoff | [HUTECH chính thức công bố điểm chuẩn năm 2025: 15 - 21 điểm](https://www.hutech.edu.vn/tuyensinh/tin-tuyen-sinh/14627816-truong-dai-hoc-cong-nghe-tp-hcm-hutech-chinh-thuc-cong-bo-diem-chuan-nam-2025-15-19-diem) — **2025-08-22** |
| 2025 application floors | [HUTECH công bố ngưỡng đảm bảo chất lượng đầu vào các phương thức xét tuyển đại học 2025](https://www.hutech.edu.vn/tuyensinh/tin-tuyen-sinh/14627022-hutech-cong-bo-nguong-dam-bao-chat-luong-dau-vao-va-cong-thuc-quy-doi-diem-cac-phuong-thuc-xet-tuyen) — **2025-07-15** |

All listed scores use a maximum of **30**. For the THPT values, the source
states that the score is the sum of three subject marks plus converted priority
points. This is the school’s published score basis; the seed does not assign
unpublished subject combinations.

The 2024 page states:

> Phương thức Xét tuyển điểm thi tốt nghiệp THPT 2024: Điểm xét tuyển = Tổng điểm thi tốt nghiệp THPT của 03 môn trong tổ hợp xét tuyển + Tổng điểm ưu tiên quy đổi.

The 2025 cutoff page states:

> Phương thức Xét tuyển điểm thi tốt nghiệp THPT 2025: Điểm xét tuyển = Tổng điểm thi tốt nghiệp THPT của 03 môn trong tổ hợp xét tuyển + Tổng điểm ưu tiên quy đổi.
>
> Phương thức Xét học bạ lớp 12 theo tổ hợp 03 môn: Điểm xét tuyển = (Điểm TB lớp 12 môn 1 + Điểm TB lớp 12 môn 2 + Điểm TB lớp 12 môn 3) + Tổng điểm ưu tiên quy đổi.
>
> Phương thức Xét học bạ cả năm lớp 12: Điểm xét tuyển = Điểm TB cả năm lớp 12 x 3 + Tổng điểm ưu tiên quy đổi.

**2024 CUTOFF — THPT** (`scaleMaximum: 30`,
`HUTECH_2024_THPT_TABLE_SCORE_SCALE_30`)

The stored excerpt for each row contains this source header and that row’s
source text:

```text
| **STT** | **Ngành đào tạo** | **Mã ngành** | **Điểm chuẩn**<br>**(điểm thi THPT)** |
| --- | --- | --- | --- |
| 22 | Quản trị kinh doanh | 7340101 | **20** |
| 1 | Công nghệ thông tin | 7480201 | **21** |
| 56 | Dược học | 7720201 | **21** |
| 57 | Điều dưỡng | 7720301 | **19** |
```

| Existing school program code | Program | Method | Score |
| --- | --- | --- | ---: |
| `CT7340101` (source code `7340101`) | Quản trị kinh doanh | `THPT` | 20 |
| `CT7480201` (source code `7480201`) | Công nghệ thông tin | `THPT` | 21 |
| `CT7720201` (source code `7720201`) | Dược học | `THPT` | 21 |
| `CT7720301` (source code `7720301`) | Điều dưỡng | `THPT` | 19 |

**2025 CUTOFF — THPT and transcript** (`scaleMaximum: 30`)

The table excerpt stored with each applicable row includes the method labels:

```text
| **TT** | **Ngành đào tạo** | **Mã ngành** | **Điểm chuẩn** |
| **Điểm thi THPT** | **Điểm học bạ tổ hợp 03 môn** | **Điểm học bạ năm lớp 12** | **Điểm thi ĐGNL** | **Điểm thi VSAT** |
```

| Existing program code | Method (`methodCode`) | Value | Scoring basis |
| --- | --- | ---: | --- |
| `CT7340101` | THPT | 15 | `COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY` |
| `CT7340101` | HOC_BA_3_MON | 18 | `HUTECH_2025_HOCBA_3_SUBJECTS_PRIORITY` |
| `CT7340101` | HOC_BA_LOP_12 | 18 | `HUTECH_2025_HOCBA_GRADE12_AVERAGE_TIMES_3_PRIORITY` |
| `CT7480201` | THPT | 15 | `COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY` |
| `CT7720201` | THPT | 19 | `COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY` |
| `CT7720201` | HOC_BA_3_MON | 21 | `HUTECH_2025_HOCBA_3_SUBJECTS_PRIORITY` |
| `CT7720201` | HOC_BA_LOP_12 | 21 | `HUTECH_2025_HOCBA_GRADE12_AVERAGE_TIMES_3_PRIORITY` |
| `CT7720301` | THPT | 17 | `COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY` |
| `CT7720301` | HOC_BA_3_MON | 19 | `HUTECH_2025_HOCBA_3_SUBJECTS_PRIORITY` |
| `CT7720301` | HOC_BA_LOP_12 | 19 | `HUTECH_2025_HOCBA_GRADE12_AVERAGE_TIMES_3_PRIORITY` |

The IT THPT excerpt is the source’s exact method-specific statement rather than
a reconstructed row:

> Đối với phương thức xét tuyển theo kết quả kỳ thi tốt nghiệp THPT 2025, điểm chuẩn dao động 15 - 19 điểm tùy ngành. Trong đó, điểm chuẩn ngành Dược học là 19 điểm, các ngành Điều dưỡng, Kỹ thuật xét nghiệm y học là 17 điểm, tất cả các ngành còn lại có điểm chuẩn 15 điểm.

No 2025 transcript cutoff is seeded for IT: its row does not provide separate
transcript values in the excerpted cutoff table.

**2025 FLOOR — THPT and common transcript threshold** (`scoreType: FLOOR`,
`scaleMaximum: 30`)

```text
| **T** | **Ngành, chuyên ngành** | **Mã ngành** | **Điểm nhận hồ sơ xét tuyển** | **Thời gian học** | **Tổ hợp xét tuyển** |
| **Điểm thi THPT** | **Điểm học bạ** | **Điểm thi ĐGNL** | **Điểm thi VSAT** |
```

Each `sourceExcerpt` also contains the source-listed program code and exact
score cells. The single `HOC_BA` entry is deliberately the source’s common
threshold for methods 2 and 3; it is **not** split into separate invented
method-specific floors.

| Existing program code | Method (`methodCode`) | Value | Scoring basis |
| --- | --- | ---: | --- |
| `CT7340101` | THPT | 15 | `COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY` |
| `CT7340101` | HOC_BA | 18 | `HUTECH_2025_HOCBA_FLOOR_SOURCE_SCALE_30` |
| `CT7480201` | THPT | 15 | `COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY` |
| `CT7480201` | HOC_BA | 18 | `HUTECH_2025_HOCBA_FLOOR_SOURCE_SCALE_30` |
| `CT7720201` | THPT | 19 | `COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY` |
| `CT7720201` | HOC_BA | 21 | `HUTECH_2025_HOCBA_FLOOR_SOURCE_SCALE_30` |
| `CT7720301` | THPT | 17 | `COMMON_THRESHOLD:THPT_3_SUBJECTS_PRIORITY` |
| `CT7720301` | HOC_BA | 19 | `HUTECH_2025_HOCBA_FLOOR_SOURCE_SCALE_30` |

### DCT — HUIT

Primary score evidence: [Điểm chuẩn Trường Đại học Công Thương TP.HCM năm 2025](https://ts.huit.edu.vn/thong-bao/diem-chuan-truong-dai-hoc-cong-thuong-tp-hcm-nam-2025) — **2025-08-22**.

Supplemental official formula evidence: [Trường Đại học Công Thương TP.HCM công bố ngưỡng đảm bảo chất lượng (điểm sàn) đầu vào tuyển sinh năm 2025](https://ts.huit.edu.vn/tin-tuyen-sinh/truong-dai-hoc-cong-thuong-tp-hcm-cong-bo-nguong-dam-bao-chat-luong-diem-san-dau-vao-tuyen-sinh-nam-2025) — **2025-07-23**. The supplemental URL, title, date, and relevant formula excerpt are also retained in each score row’s notes.

The cutoff table’s score-column labels and exact source row are:

```text
| **STT** | **Mã ngành** | **Tên ngành** | **Điểm thi TN THPT** | **Điểm học bạ** | **Điểm ĐGNL ĐHQG-HCM** | **Điểm ĐGNL chuyên biệt ĐHSP-HCM** |
| --- | --- | --- | --- | --- | --- | --- |
| 3 | 7340101 | Quản trị kinh doanh | 23 | 24.8 | 732 | 24.5 |
```

| Program code | Program | Method (`methodCode`) | Value | Scale / scoring basis |
| --- | --- | --- | ---: | --- |
| `7340101` | Quản trị kinh doanh | THPT | 23 | 30; `DCT_2025_THPT_3_SUBJECTS_PLUS_PRIORITY_SCALE_30` |
| `7340101` | Quản trị kinh doanh | HOC_BA_10_11_12 | 24.8 | 30; `DCT_2025_TRANSCRIPT_3_SUBJECTS_AVERAGE_SCALE_30` |

The supplemental notice defines PT1 as
“ĐG = ĐM1 + ĐM2 + ĐM3 + Điểm ƯT (nếu có)” and describes PT2 as
“ĐHB = ĐHBM1 + ĐHBM2 + ĐHBM3 + Điểm ƯT (nếu có)”. It defines those transcript
marks as the three corresponding subjects from grades 10, 11, and 12. The cutoff
page does not identify a particular subject combination in the extracted row,
so none is assigned here.

### QHX — USSH, VNU Hanoi

Official score evidence: [Tra cứu điểm trúng tuyển Đại học chính quy năm 2025](https://ussh.vnu.edu.vn/vi/news/thong-bao/tra-cuu-diem-trung-tuyen-dai-hoc-chinh-quy-nam-2025-23542.html) — **2025-08-26**. Its table explicitly labels both methods as scores “Theo thang 30.”

The two method headers, subject subheaders, and exact source row are included
in both records’ `sourceExcerpt`:

```text
| **STT** | **Mã xét tuyển** | **Ngành** | **PHƯƠNG THỨC 100 (Theo thang 30)** | **PHƯƠNG THỨC 401 (Theo thang 30)** | **Tiêu chí phụ (Theo thứ tự nguyện vọng)** |
| **C00** | **D14** | **D15** | **D66** | **D01** | **C03** | **C04** | **D04** | **D06** | **DD2** |
| 1 | QHX01 | **Báo chí** | **28.20** | 25.2 | 25.2 | 25.20 | 24.7 | 25.7 | 25.7 |  |  |  | **28.20** | <= 4 |
```

| Program code | Program | Method | Combination | Value | Scale / scoring basis |
| --- | --- | --- | --- | ---: | --- |
| `QHX01` | Báo chí | PT100 | C00 | 28.2 | 30; `QHX_2025_PT100_C00_SOURCE_SCALE_30` |
| `QHX01` | Báo chí | PT401 | — | 28.2 | 30; `QHX_2025_PT401_SOURCE_SCALE_30` |

The PT100 `C00` score is the first value (`28.20`) in the 10 subject-combination
columns under method 100. PT401 is the separate final bold value (`28.20`) in
the HSA column after those 10 PT100 values. The other PT100 combination values,
tie criterion, and other columns are retained as context, not imported as
additional scores.

## Source-host evidence manifest

The development fixture records these exact backend fields on each
`admission_score_source_hosts` row: `evidenceUrl`, `evidenceTitle`, and
`evidenceExcerpt`. `evidenceDate` is also captured in the corresponding audit
JSON (the host table has no date column). The source excerpts below are the
curated official-page evidence tying each school to its hostname.

| School | Hostname | Official page / evidence date | Exact host evidence excerpt |
| --- | --- | --- | --- |
| DKC | `www.hutech.edu.vn` | HUTECH 2025 cutoff — 2025-08-22 | “Ngày 22/8, Hội đồng tuyển sinh Trường Đại học Công nghệ TP.HCM (HUTECH) chính thức công bố điểm chuẩn cho tất cả các ngành đào tạo trình độ đại học chính quy theo 04 phương thức:” |
| DCT | `ts.huit.edu.vn` | HUIT 2025 cutoff — 2025-08-22 | “Trường Đại học Công Thương TP.HCM công bố điểm chuẩn tuyển sinh đại học năm 2025 theo các phương thức: xét tuyển bằng kết quả thi tốt nghiệp THPT, xét học bạ THPT, điểm thi Đánh giá năng lực ĐHQG TP.HCM, điểm thi Đánh giá năng lực chuyên biệt của Trường Đại học Sư phạm TP.HCM.” |
| QHX | `ussh.vnu.edu.vn` | USSH 2025 cutoff — 2025-08-26 | “Hội đồng tuyển sinh đại học chính quy năm 2025 Trường Đại học Khoa học Xã hội và Nhân văn, Đại học Quốc gia Hà Nội thông báo mức điểm trúng tuyển đại học chính quy phương thức xét tuyển kết quả thi tốt nghiệp THPT (PT 100) và phương thức sử dụng kết quả thi Đánh giá Năng lực HSA (PT 401), cụ thể như sau:” |

## Verification, catalog, and apply safeguards

- Every score row uses `verifiedAt = 2026-10-01T00:00:00.000Z` and
  `verifiedBy = curated-source-manifest:admission-score-sources`. That
  timestamp records this fixture’s verification time; it is not the source
  publication date.
- There is no real platform-admin authentication available to this offline
  seed. Host additions use a finite, reviewed manifest in development only,
  not arbitrary host input or editor registration. A missing manifest host may
  be inserted as `active` with its evidence in the same transaction as its
  audit record. The HUTECH legacy compatibility case can attach this evidence
  only to an already-active, verified HUTECH host whose evidence fields are
  all empty. A pre-existing `pending` or `disabled` host is never activated,
  rewritten, or bypassed: it blocks apply. Existing active hosts with
  conflicting evidence also block apply. The insert/attachment audit JSON
  retains the evidence fields, source date, review timestamp, and
  `curated-development-fixture` review mode.
- Catalog resolution requires exactly one existing school per code and the
  expected exact school name. The confirmed task-dev preview matched **3
  schools** and **4 existing HUTECH programs**; only DKC had programs in the
  catalog. It plans exactly two missing, source-listed undergraduate program
  inserts: DCT/`7340101`/Quản trị kinh doanh and
  QHX/`QHX01`/Báo chí. No school is created.
- Preview reports `programsToCreate` separately and counts the four score rows
  that depend on those new programs. Apply inserts only those missing
  school/code/name tuples with `degreeLevel: "Đại học"` and `status: "active"`,
  and writes a program audit row atomically. Existing program rows are never
  updated. Duplicate identifiers or a mismatching program name abort the
  transaction. HUTECH's legacy unprefixed program aliases are used only to
  resolve an existing row by exact school/name; ambiguous matches abort.
- Score rows are keyed/checked against the existing school and program. A
  conflicting or duplicate score aborts. The only update allowed is filling
  an exactly matching legacy row’s null `sourceExcerpt`, after all immutable
  score/source fields match; this enrichment also receives an audit entry.
  Identical records are skipped on rerun. Program inserts, source-host
  evidence actions, score inserts/enrichments, and their audit entries share a
  single transaction guarded by a PostgreSQL advisory lock.
- Original USSH HTML uses `colspan="10"` for PT100 subject combinations,
  followed by the separate PT401 column. Verified identities are PT100 +
  `C00` = 28.2 and PT401 + no combination = 28.2. A bounded correction of the
  two newly imported development rows was separately audited; the ordinary
  importer continues to reject conflicts rather than overwrite them.
- `--preview` is read-only. `--apply-development` requires
  `NODE_ENV=development`, the explicit
  `app.admission_score_migration_environment=development` session marker, a
  non-production database, and no Replit deployment environment. The runner
  rejects production and checks for the required migrated evidence columns.
  It must not be used as the production host-approval mechanism.

## Development verification result

On 2026-10-01 the additive migrations and explicit development apply completed:
three reviewed source hosts, two missing source-listed programs, and 26 score
records were inserted with audit entries. After the bounded USSH column-mapping
correction, a repeat apply reported 26 unchanged records and zero inserts.
The public API returns all 26 records across three schools, four records for
2024, the explicit C00 and HSA values above, and zero records for 2026. Guest
access to host-management reads and writes is rejected. Source-data regression
checks run with:

```sh
cd scripts
pnpm exec tsx --test src/admission-score-source-data.test.ts
```

Production was not changed. Actual authenticated platform/school account
actions still require separately provisioned memberships; a guest screenshot
or a development fixture is not evidence of a real administrator session.