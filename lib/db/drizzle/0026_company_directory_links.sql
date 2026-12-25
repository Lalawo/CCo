-- Danh bạ doanh nghiệp: nối hồ sơ doanh nghiệp với danh mục ngành nghề và tỉnh thành bằng khóa ngoại.
-- Cột chữ companies.industry / companies.province giữ nguyên (trang cũ còn đọc); trigger giữ hai bên khớp nhau.
begin;

-- ── Lĩnh vực: bổ sung để mọi nhóm ngành nghề đều có lĩnh vực tương ứng ───────────────────────────
create temp table _ind (label text, slug text, sort int, grp text) on commit drop;
insert into _ind values
  ('Công nghệ thông tin', 'cong-nghe-thong-tin', 1, 'Công Nghệ Thông Tin/Viễn Thông'),
  ('Kế toán - Kiểm toán', 'ke-toan-kiem-toan', 2, 'Kế Toán/Kiểm Toán'),
  ('Marketing - Truyền thông', 'marketing-truyen-thong', 3, 'Tiếp Thị, Quảng Cáo/Truyền Thông'),
  ('Kinh doanh - Bán hàng', 'kinh-doanh-ban-hang', 4, 'Kinh Doanh'),
  ('Nhân sự', 'nhan-su', 5, 'Nhân Sự/Tuyển Dụng'),
  ('Tài chính - Ngân hàng', 'tai-chinh-ngan-hang', 6, 'Ngân Hàng & Dịch Vụ Tài Chính'),
  ('Sản xuất - Kỹ thuật', 'san-xuat-ky-thuat', 7, 'Sản Xuất'),
  ('Logistics - Chuỗi cung ứng', 'logistics-chuoi-cung-ung', 8, 'Hậu Cần/Xuất Nhập Khẩu/Kho Bãi'),
  ('Du lịch - Nhà hàng - Khách sạn', 'du-lich-nha-hang-khach-san', 9, 'Nhà Hàng - Khách Sạn/Du Lịch'),
  ('Giáo dục - Đào tạo', 'giao-duc-dao-tao', 10, 'Giáo Dục'),
  ('Thiết kế - Sáng tạo', 'thiet-ke-sang-tao', 11, 'Thiết Kế'),
  ('Chăm sóc khách hàng', 'cham-soc-khach-hang', 12, 'Dịch Vụ Khách Hàng'),
  ('Xây dựng - Kiến trúc', 'xay-dung-kien-truc', 13, 'Kiến Trúc/Xây Dựng'),
  ('Bất động sản', 'bat-dong-san', 14, 'Bất Động Sản'),
  ('Y tế - Dược', 'y-te-duoc', 15, 'Y Tế/Chăm Sóc Sức Khỏe'),
  ('Luật - Pháp lý', 'luat-phap-ly', 16, 'Pháp Lý'),
  ('Bán lẻ - Tiêu dùng', 'ban-le-tieu-dung', 17, 'Bán Lẻ/Tiêu Dùng'),
  ('Bảo hiểm', 'bao-hiem', 18, 'Bảo Hiểm'),
  ('Dệt may - Da giày', 'det-may-da-giay', 19, 'Dệt May/Da Giày'),
  ('Nông nghiệp', 'nong-nghiep', 20, 'Nông/Lâm/Ngư Nghiệp'),
  ('Tổ chức phi lợi nhuận', 'to-chuc-phi-loi-nhuan', 21, 'Chính Phủ/Phi Lợi Nhuận'),
  ('Viễn thông', 'vien-thong', 22, 'Công Nghệ Thông Tin/Viễn Thông'),
  ('Thương mại điện tử', 'thuong-mai-dien-tu', 23, 'Bán Lẻ/Tiêu Dùng'),
  ('Chứng khoán - Đầu tư', 'chung-khoan-dau-tu', 24, 'Ngân Hàng & Dịch Vụ Tài Chính'),
  ('Cơ khí - Ô tô - Tự động hóa', 'co-khi-o-to-tu-dong-hoa', 25, 'Kỹ Thuật'),
  ('Điện - Điện tử - Điện lạnh', 'dien-dien-tu-dien-lanh', 26, 'Khoa Học & Kỹ Thuật'),
  ('Năng lượng - Môi trường', 'nang-luong-moi-truong', 27, 'Khoa Học & Kỹ Thuật'),
  ('Hóa chất - Nhựa - Bao bì', 'hoa-chat-nhua-bao-bi', 28, 'Sản Xuất'),
  ('Thực phẩm - Đồ uống', 'thuc-pham-do-uong', 29, 'Sản Xuất'),
  ('Ăn uống - F&B', 'an-uong-f-b', 30, 'Dịch Vụ Ăn Uống'),
  ('Thời trang - Mỹ phẩm', 'thoi-trang-my-pham', 31, 'Bán Lẻ/Tiêu Dùng'),
  ('Vận tải - Hàng không', 'van-tai-hang-khong', 32, 'Vận Tải'),
  ('Báo chí - Xuất bản - Giải trí', 'bao-chi-xuat-ban-giai-tri', 33, 'Nghệ Thuật, Truyền Thông/In Ấn/Xuất Bản'),
  ('Hành chính - Văn phòng', 'hanh-chinh-van-phong', 34, 'Hành Chính Văn Phòng'),
  ('Lâm nghiệp - Thủy sản', 'lam-nghiep-thuy-san', 35, 'Nông/Lâm/Ngư Nghiệp'),
  ('Cơ quan nhà nước', 'co-quan-nha-nuoc', 36, 'Chính Phủ/Phi Lợi Nhuận'),
  ('Đa ngành', 'da-nganh', 37, 'CEO & General Management'),
  ('Khác', 'khac', 999, 'Khác');
insert into job_industries (label, slug, active, sort_order) select label, slug, true, sort from _ind on conflict do nothing;
update job_industries i set default_job_function_id = f.id
from _ind s join job_functions f on f.parent_id is null and f.label = s.grp
where i.slug = s.slug and i.default_job_function_id is null;

-- ── Chữ tự do → danh mục ─────────────────────────────────────────────────────────────────────────
create or replace function cc_industry_id(text) returns integer language sql stable as $$
  select i.id from job_industries i
  where i.label = $1 or i.slug = cc_slugify($1) or cc_slugify(i.label) = cc_slugify($1)
    or i.slug = (select a.slug from (values
      ('cntt', 'cong-nghe-thong-tin'), ('it', 'cong-nghe-thong-tin'), ('phan-mem', 'cong-nghe-thong-tin'), ('game-internet', 'cong-nghe-thong-tin'),
      ('tri-tue-nhan-tao', 'cong-nghe-thong-tin'), ('ngan-hang-tai-chinh', 'tai-chinh-ngan-hang'), ('ngan-hang', 'tai-chinh-ngan-hang'),
      ('tai-chinh', 'tai-chinh-ngan-hang'), ('fintech', 'tai-chinh-ngan-hang'), ('san-xuat', 'san-xuat-ky-thuat'), ('logistics', 'logistics-chuoi-cung-ung'),
      ('ke-toan', 'ke-toan-kiem-toan'), ('marketing', 'marketing-truyen-thong'), ('giao-duc', 'giao-duc-dao-tao'), ('xay-dung', 'xay-dung-kien-truc'),
      ('y-te', 'y-te-duoc'), ('du-lich', 'du-lich-nha-hang-khach-san'), ('ban-le', 'ban-le-tieu-dung')
    ) a(alias, slug) where a.alias = cc_slugify($1))
  order by (i.label = $1) desc, i.id limit 1
$$;

-- Tên tỉnh cũ (sáp nhập 2025) và cách viết khác. API thu thập tin có danh sách tương ứng trong crawler-sources.ts.
create table if not exists province_aliases (
  slug text primary key,
  province_id smallint not null references provinces(id) on delete cascade
);
insert into province_aliases (slug, province_id)
select a.slug, p.id from (values
  ('ho-chi-minh', 'tp-hcm'), ('hcm', 'tp-hcm'), ('sai-gon', 'tp-hcm'), ('ba-ria-vung-tau', 'tp-hcm'), ('vung-tau', 'tp-hcm'),
  ('bac-giang', 'bac-ninh'), ('bac-kan', 'thai-nguyen'), ('vinh-phuc', 'phu-tho'), ('hoa-binh', 'phu-tho'), ('ha-giang', 'tuyen-quang'),
  ('yen-bai', 'lao-cai'), ('thai-binh', 'hung-yen'), ('hai-duong', 'hai-phong'), ('nam-dinh', 'ninh-binh'), ('ha-nam', 'ninh-binh'),
  ('quang-binh', 'quang-tri'), ('thua-thien-hue', 'hue'), ('quang-nam', 'da-nang'), ('kon-tum', 'quang-ngai'), ('ninh-thuan', 'khanh-hoa'),
  ('nha-trang', 'khanh-hoa'), ('binh-dinh', 'gia-lai'), ('phu-yen', 'dak-lak'), ('dac-lac', 'dak-lak'), ('daklak', 'dak-lak'),
  ('binh-thuan', 'lam-dong'), ('dak-nong', 'lam-dong'), ('binh-phuoc', 'dong-nai'), ('bien-hoa', 'dong-nai'), ('long-an', 'tay-ninh'),
  ('soc-trang', 'can-tho'), ('hau-giang', 'can-tho'), ('ben-tre', 'vinh-long'), ('tra-vinh', 'vinh-long'), ('tien-giang', 'dong-thap'),
  ('kien-giang', 'an-giang'), ('bac-lieu', 'ca-mau')
) a(slug, province) join provinces p on p.slug = a.province
on conflict do nothing;

-- Đúng tên trước; sau đó tên tỉnh xuất hiện cuối cùng trong địa chỉ ("Phú Thọ, Quận 11, Hồ Chí Minh" là TP.HCM).
create or replace function cc_province_id(text) returns smallint language sql stable as $$
  with names as (select slug, id from provinces union all select slug, province_id from province_aliases),
       v as (select '-' || cc_slugify($1) || '-' as t)
  select n.id from names n, v
  where v.t <> '--' and position('-' || n.slug || '-' in v.t) > 0
  order by (v.t = '-' || n.slug || '-') desc,
    position(reverse('-' || n.slug || '-') in reverse(v.t)), length(n.slug) desc
  limit 1
$$;

-- Ngành suy ra từ tên doanh nghiệp, chỉ khi tên nói rõ đúng một ngành ("Ngân hàng TMCP…"); không chắc thì trả NULL.
create or replace function cc_industry_from_name(text) returns text language sql stable as $$
  select max(i.label) from (values
    ('tai-chinh-ngan-hang', '-(ngan-hang|bank|[a-z]+bank)-'), ('chung-khoan-dau-tu', '-(chung-khoan|securities)-'), ('bao-hiem', '-(bao-hiem|insurance)-'),
    ('bat-dong-san', '-(bat-dong-san|dia-oc|real-estate)-'), ('y-te-duoc', '-(benh-vien|phong-kham|duoc-pham|hospital|pharma|pharmaceuticals?)-'),
    ('du-lich-nha-hang-khach-san', '-(khach-san|hotels?|resort|lu-hanh|du-lich)-'), ('logistics-chuoi-cung-ung', '-(logistics|giao-nhan)-'),
    ('luat-phap-ly', '-(cong-ty-luat|van-phong-luat-su|law-firm)-'), ('ke-toan-kiem-toan', '-kiem-toan-'),
    ('giao-duc-dao-tao', '-(truong-dai-hoc|truong-cao-dang|truong-mam-non|truong-tieu-hoc|anh-ngu|giao-duc|education)-'),
    ('xay-dung-kien-truc', '-(xay-dung|construction)-'), ('det-may-da-giay', '-(may-mac|det-may|garments?|da-giay)-'),
    ('cong-nghe-thong-tin', '-(phan-mem|software)-'), ('thuc-pham-do-uong', '-(thuc-pham|foods?)-')
  ) r(slug, pattern) join job_industries i on i.slug = r.slug
  where '-' || cc_slugify($1) || '-' ~ r.pattern
  having count(*) = 1
$$;

-- ── Khóa ngoại trên hồ sơ doanh nghiệp ───────────────────────────────────────────────────────────
alter table companies add column if not exists industry_id integer references job_industries(id) on delete set null;
alter table companies add column if not exists province_id smallint references provinces(id) on delete set null;
create index if not exists companies_industry on companies (industry_id);
create index if not exists companies_province on companies (province_id);

create or replace function cc_company_links() returns trigger language plpgsql as $$
begin
  new.industry_id := cc_industry_id(new.industry);
  new.province_id := cc_province_id(new.province);
  return new;
end $$;
drop trigger if exists cc_company_links on companies;
create trigger cc_company_links before insert or update of industry, province on companies
  for each row execute function cc_company_links();

-- Ngành mới thêm trong trang quản trị nhận luôn các doanh nghiệp đã ghi đúng tên đó.
create or replace function cc_industry_links() returns trigger language plpgsql as $$
begin
  if new.default_job_function_id is null then
    update job_industries set default_job_function_id = f.id from job_functions f
      where job_industries.id = new.id and f.parent_id is null and f.slug = cc_slugify(new.label);
  end if;
  update companies set industry_id = new.id where industry_id is null and cc_slugify(industry) in (new.slug, cc_slugify(new.label));
  return null;
end $$;
drop trigger if exists cc_industry_links on job_industries;
create trigger cc_industry_links after insert or update of label on job_industries
  for each row execute function cc_industry_links();

-- ── Dữ liệu đang có ──────────────────────────────────────────────────────────────────────────────
-- Hồ sơ do công cụ thu thập tạo từng lấy ngành của tin đầu tiên (ngân hàng thành "Kinh doanh - Bán hàng").
-- Chỉ sửa hồ sơ chưa có ai quản lý và tên nói rõ ngành.
update companies c set industry = cc_industry_from_name(c.name)
where cc_industry_from_name(c.name) is not null and not c.is_sample and c.tax_code is null and c.reviewed_at is null
  and exists (select 1 from jobs j join job_crawler_items ci on ci.job_id = j.id where j.company_id = c.id)
  and not exists (select 1 from company_memberships m where m.company_id = c.id)
  and not exists (select 1 from company_users u where u.company_id = c.id);
update companies set industry_id = cc_industry_id(industry), province_id = cc_province_id(province);

-- Tin chưa có tỉnh hoặc ngành: điền từ bản ghi cũ. Tắt đồng bộ ngược để không ghi đè trạng thái chờ duyệt ở bảng jobs.
alter table job_postings disable trigger cc_postings_sync;
update job_postings p set
  province_id = coalesce(p.province_id, cc_province_id(j.province), cc_province_id(j.location)),
  industry_id = coalesce(p.industry_id, cc_industry_id(j.industry))
from jobs j where j.id = p.legacy_job_id and (p.province_id is null or p.industry_id is null);
update job_postings p set
  province_id = coalesce(p.province_id, cc_province_id(n.province), cc_province_id(n.location)),
  industry_id = coalesce(p.industry_id, cc_industry_id(n.industry))
from internships n where n.id = p.legacy_internship_id and (p.province_id is null or p.industry_id is null);
-- Lĩnh vực vừa có nhóm ngành mặc định thì tin của lĩnh vực đó cũng nhận nhóm ngành.
update job_postings p set job_function_id = i.default_job_function_id
from job_industries i where i.id = p.industry_id and p.job_function_id is null and i.default_job_function_id is not null;
alter table job_postings enable trigger cc_postings_sync;

commit;
