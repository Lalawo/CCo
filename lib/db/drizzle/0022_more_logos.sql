-- Đợt 2: logo cho doanh nghiệp đăng nhiều tin nhất và các trường tiếp theo.
-- Chỉ điền khi hồ sơ chưa có logo, không ghi đè logo do doanh nghiệp hoặc trường tự đặt.
begin;
update companies c set logo = v.logo
from (values
  ('Ngân Hàng TMCP Quân Đội', '/logos/companies/mb-bank.png'),
  ('Techtronic Industries (Vietnam) Company Limited', '/logos/companies/tti.png'),
  ('ATAD Steel Structure Corporation', '/logos/companies/atad.png'),
  ('Công ty TNHH Thiên Thủy Mộc', '/logos/companies/menard.png'),
  ('nanoHome', '/logos/companies/nanohome.png'),
  ('Indovina Bank Ltd.', '/logos/companies/indovina-bank.png'),
  ('Ngân Hàng TMCP Việt Nam Thịnh Vượng - VPBANK', '/logos/companies/vpbank.png'),
  ('Tổng công ty Xây dựng số 1 – CTCP', '/logos/companies/cc1.png'),
  ('BVBank - Ngân hàng Bản Việt', '/logos/companies/bvbank.png'),
  ('Ngân Hàng TMCP Xuất Nhập Khẩu Việt Nam (Eximbank)', '/logos/companies/eximbank.png'),
  ('BỆNH VIỆN ĐA KHOA TÂM ANH TP. HỒ CHÍ MINH', '/logos/companies/tam-anh.png'),
  ('Daikin Air Conditioning (Vietnam) Joint Stock Company', '/logos/companies/daikin.png'),
  ('Công Ty Cổ Phần Quốc Tế Sơn Hà', '/logos/companies/son-ha.png'),
  ('Công ty TNHH Chế biến Thực phẩm Olam Việt Nam', '/logos/companies/ofi.png')
) as v(name, logo)
where lower(regexp_replace(trim(c.name), '\s+', ' ', 'g')) = lower(v.name) and coalesce(trim(c.logo), '') = '';

update schools s set logo = v.logo
from (values
  ('HSU', '/logos/schools/hsu.png'),
  ('QST', '/logos/schools/qst-hcmus.png'),
  ('QSX', '/logos/schools/qsx-hcmussh.png'),
  ('QSK', '/logos/schools/qsk-uel.png'),
  ('UEF', '/logos/schools/uef.png')
) as v(code, logo)
where s.code = v.code and coalesce(trim(s.logo), '') = '';
commit;
