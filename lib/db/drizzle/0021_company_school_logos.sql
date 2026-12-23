-- Gắn logo cho các doanh nghiệp và trường đầu danh sách. Ảnh nằm trong artifacts/jobconnect/public/logos.
-- Chỉ điền khi hồ sơ chưa có logo, không ghi đè logo do doanh nghiệp hoặc trường tự đặt.
begin;
update companies c set logo = v.logo
from (values
  ('Ngân hàng TMCP Lộc Phát Việt Nam (LPBank)', '/logos/companies/lpbank.png'),
  ('CareerViet', '/logos/companies/careerviet.png'),
  ('Công ty TNHH Olam Việt Nam', '/logos/companies/ofi.png'),
  ('CÔNG TY CỔ PHẦN THIẾT BỊ VÀ DỊCH VỤ KỸ THUẬT THANH LONG', '/logos/companies/thanh-long-labcare.png'),
  ('TLEST - CÔNG TY CỔ PHẦN THIẾT BỊ VÀ DỊCH VỤ KỸ THUẬT THANH LONG', '/logos/companies/thanh-long-labcare.png'),
  ('Tổng công ty Cổ phần Bảo hiểm Bưu điện', '/logos/companies/pti.png'),
  ('Ngân Hàng TMCP Phương Đông - OCB', '/logos/companies/ocb.png'),
  ('Phu Hung Securities Corporation', '/logos/companies/phu-hung-securities.png'),
  ('Công Ty Cổ Phần A25 Hotel', '/logos/companies/a25-hotel.png'),
  ('Công Ty TNHH Thời Trang Gior (Nhãn Hàng Thời Trang Giordano)', '/logos/companies/giordano.png'),
  ('Koei Tecmo Software Vietnam', '/logos/companies/koei-tecmo.png'),
  ('Công Ty Cổ Phần Bao Bì Đạm Phú Mỹ', '/logos/companies/bao-bi-dam-phu-my.png'),
  ('Công Ty Cổ Phần Y Tế Việt Tiến', '/logos/companies/viet-tien-healthcare.png'),
  ('FE CREDIT', '/logos/companies/fe-credit.png')
) as v(name, logo)
where trim(c.name) = v.name and coalesce(trim(c.logo), '') = '';

update schools s set logo = v.logo
from (values
  ('KSA', '/logos/schools/ksa-ueh.png'),
  ('YDS', '/logos/schools/yds-y-duoc.png'),
  ('HCS', '/logos/schools/hcs-apag.png'),
  ('NVS', '/logos/schools/nvs-nhac-vien.png'),
  ('GSA', '/logos/schools/gsa-utc2.png'),
  ('CM3', '/logos/schools/cm3-su-pham-tw.png'),
  ('CVN', '/logos/schools/cvn-van-hoa-nghe-thuat.png'),
  ('QSB', '/logos/schools/qsb-bach-khoa.png'),
  ('CSS', '/logos/schools/css-canh-sat.png'),
  ('SPK', '/logos/schools/spk-hcmute.png'),
  ('DSG', '/logos/schools/dsg-stu.png'),
  ('QSC', '/logos/schools/qsc-uit.png'),
  ('IUH', '/logos/schools/iuh.png'),
  ('DCT', '/logos/schools/dct-huit.png'),
  ('GDU', '/logos/schools/gdu-gia-dinh.png')
) as v(code, logo)
where s.code = v.code and coalesce(trim(s.logo), '') = '';
commit;
