# Research Notes: Master Admission Database 2026

**Status:** phase 1 complete — further verification required
**Depth:** Deep

## Plan

- **Question:** Tổng hợp dữ liệu tuyển sinh 2026 cho toàn bộ 335 trường/cơ sở trong Master Education Database.
- **Scope:** Thông tin trường, ngành/mã ngành, chỉ tiêu, phương thức, tổ hợp, điều kiện, học phí, học bổng, lịch tuyển sinh và URL nguồn chính thức.
- **Audience:** Đội vận hành dữ liệu và người dùng JobConnect.vn.
- **Deliverable:** Workbook Excel liên kết bằng mã trường; mỗi dòng có trạng thái, nguồn và ngày xác minh.

## Quy tắc dữ liệu

- Chỉ ghi số liệu khi tìm thấy trên website chính thức của trường, Bộ GD&ĐT hoặc văn bản chính thức.
- Không suy đoán từ dữ liệu 2025 sang 2026.
- Không dùng trang tổng hợp làm nguồn xác minh cuối cùng.
- Chưa có công bố chính thức: ghi `Chưa công bố`.
- Không truy cập/xác minh được: ghi `Chưa xác minh`.
- Một ngành/chương trình là một dòng; dữ liệu cấp trường nằm trong sheet riêng.

## Focus Areas

| # | Nhóm trường | Trạng thái | Nguồn |
|---|---|---|---|
| 1 | Trường 1–67 | chưa xác minh sâu | website trường đã giữ lại |
| 2 | Trường 68–134 | hoàn tất quét nguồn | website chính thức |
| 3 | Trường 135–201 | hoàn tất quét nguồn | website chính thức |
| 4 | Trường 202–268 | chưa xác minh sâu | website trường đã giữ lại |
| 5 | Trường 269–335 | chưa xác minh sâu | website trường đã giữ lại |

## Coverage Checklist

- [x] Đủ 335 trường/cơ sở, không trùng mã
- [x] Mỗi trường có website và URL tuyển sinh hoặc trạng thái chưa xác minh
- [ ] Ngành/mã ngành chỉ lấy từ nguồn chính thức 2026
- [ ] Chỉ tiêu, phương thức và tổ hợp có nguồn
- [ ] Học phí/học bổng không dùng số cũ làm số 2026
- [ ] Lịch tuyển sinh có ngày hoặc trạng thái chưa công bố
- [x] Mỗi dòng có ngày xác minh và mức độ xác minh

## Findings Log

- Bộ GD&ĐT đã ban hành kế hoạch tuyển sinh 2026; dữ liệu chi tiết ngành/chỉ tiêu vẫn do từng cơ sở đào tạo công bố.
- Master Education Database hiện có 335 trường/cơ sở và website tham chiếu.
- Độ phủ hiện tại: 71 trường có nguồn 2026 xác minh, 38 trường có nguồn một phần, 11 trường chưa công bố và 215 trường chưa xác minh sâu.
- Đã trích đầy đủ 55 chương trình, tổng 5.200 chỉ tiêu của Trường Đại học Hàng hải Việt Nam từ Thông báo 1329/TB-ĐHHHVN.

## Conflicts & Open Questions

- Một số mã đại diện cơ sở/phân hiệu thay vì pháp nhân trường; giữ nguyên theo file nguồn và ghi rõ cấp cơ sở.
- Một số website dùng PDF hoặc trang động, có thể cần xác minh thủ công nếu máy tìm kiếm không đọc được.

## Gaps

- 215 trường cần quét nguồn sâu tiếp.
- 109 trường đã có nguồn toàn phần/một phần nhưng đa số vẫn cần trích bảng ngành từ HTML động hoặc PDF.