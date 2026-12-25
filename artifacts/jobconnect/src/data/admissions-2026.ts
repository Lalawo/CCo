// Điểm chuẩn đại học 2026 và học phí 2026-2027 của các trường tiêu biểu tại Hà Nội và TP.HCM.
// Tổng hợp ngày 25/12/2026 từ trang tra cứu Tuyển sinh 247 (mỗi trường có đường dẫn riêng) để học sinh tham khảo.
// Đây không phải bản ghi đã xác minh trong hệ thống điểm chuẩn; bản ghi trường công bố trên CareerConnect luôn được ưu tiên hơn.
// Chỉ gồm một số ngành đại trà. Thang điểm 40 và 100 do trường tự tính nên không so trực tiếp với điểm thi.

export const DATA_DATE = "25/12/2026";
export const TUITION_SOURCE = "https://diemthi.tuyensinh247.com/hoc-phi-dh.html";
export const cutoffSource = (code: string) => `https://diemthi.tuyensinh247.com/diem-chuan/${code}.html`;

export type RefProgram = { field: string; name: string; combos: string[]; score: number };
export type RefSchool = {
  /** Mã tuyển sinh, trùng cột code của bảng trường. */
  code: string; name: string; province: "Hà Nội" | "TP.HCM"; ownership: "Công lập" | "Tư thục";
  scale: 30 | 40 | 100;
  /** Khoảng học phí cả trường, triệu đồng mỗi năm; null = nguồn chưa có. */
  tuition: [number, number] | null;
  programs: RefProgram[];
};

const F = {
  it: "cong-nghe-thong-tin", kt: "kinh-te-quan-tri", mk: "marketing-truyen-thong", tc: "tai-chinh-ke-toan", cn: "ky-thuat-cong-nghiep", yd: "y-duoc",
  gd: "giao-duc", nn: "ngon-ngu-du-lich", tk: "thiet-ke-kien-truc", lo: "logistics", lu: "luat", nm: "nong-nghiep-moi-truong",
};
type Row = [field: keyof typeof F, name: string, combos: string, score: number];
const school = (code: string, name: string, province: RefSchool["province"], ownership: RefSchool["ownership"], scale: RefSchool["scale"], tuition: RefSchool["tuition"], rows: Row[]): RefSchool => ({
  code, name, province, ownership, scale, tuition,
  programs: rows.map(([field, program, combos, score]) => ({ field: F[field], name: program, combos: combos.split(" "), score })),
});
const HN = "Hà Nội", HCM = "TP.HCM", CL = "Công lập", TT = "Tư thục";
const ENG = "A00 A01 B03 C01 C02 X02", UFM = "C01 C02 C03 C04 D01 A00 A03 A04 A01 A05 A06 D07 A07 D09 D10";

export const REF_SCHOOLS: RefSchool[] = [
  school("BKA", "Đại học Bách khoa Hà Nội", HN, CL, 30, [28, 68], [
    ["it", "Khoa học máy tính", ENG, 29.27], ["it", "Kỹ thuật máy tính", ENG, 28.91], ["cn", "Kỹ thuật điều khiển và tự động hóa", ENG, 28.98],
    ["cn", "Kỹ thuật điện", ENG, 28.24], ["cn", "Kỹ thuật cơ điện tử", ENG, 28.47], ["cn", "Kỹ thuật cơ khí", ENG, 27.57], ["cn", "Kỹ thuật ô tô", ENG, 27.34],
    ["cn", "Kỹ thuật hóa học", "A00 B00 B03 C01 C02 D07 X02", 25.5], ["nm", "Kỹ thuật thực phẩm", "A00 B00 B03 C01 C02 D07 X02", 24.4], ["nm", "Kỹ thuật sinh học", "A00 B00 B03 C01 C02 D07 X02", 24.56],
    ["nm", "Kỹ thuật môi trường", "A00 B00 B03 C01 C02 D07 X02", 23.72], ["kt", "Quản trị kinh doanh", ENG, 24.62], ["tc", "Tài chính – Ngân hàng", ENG, 24.98], ["gd", "Công nghệ giáo dục", ENG, 24.25],
  ]),
  school("KHA", "Đại học Kinh tế Quốc dân", HN, CL, 30, [24.6, 71], [
    ["kt", "Kinh tế học", "A00 A01 D01 D07", 26.64], ["kt", "Kinh tế quốc tế", "A00 A01 D01 D07", 28.3], ["kt", "Quản trị kinh doanh", "A00 A01 D01 D07", 26.85], ["mk", "Marketing", "A00 A01 D01 D07", 27.99],
    ["tc", "Tài chính – Ngân hàng", "A00 A01 D01 D07", 27.43], ["tc", "Kế toán", "A00 A01 D01 D07", 27.3], ["tc", "Kiểm toán", "A00 A01 D01 D07", 28.84], ["lu", "Luật", "A00 A01 D01 D07", 25.52],
    ["it", "Khoa học máy tính", "A00 A01 D01 D07", 26.19], ["it", "Công nghệ thông tin", "A00 A01 D01 D07", 25.68], ["lo", "Logistics và quản lý chuỗi cung ứng", "A00 A01 D01 D07", 28.53], ["nn", "Quản trị khách sạn", "A00 A01 D01 D07", 26.08],
  ]),
  school("NTH", "Trường Đại học Ngoại thương", HN, CL, 30, [28, 88], [
    ["kt", "Kinh tế đối ngoại", "A01 D01 D07", 27.75], ["kt", "Kinh doanh quốc tế", "A01 D01 D07", 27.75], ["kt", "Quản trị kinh doanh", "A01 D01 D07", 25.6],
    ["tc", "Kế toán – Kiểm toán", "A01 D01 D07", 26.1], ["tc", "Tài chính – Ngân hàng", "A01 D01 D07", 26], ["lu", "Luật thương mại quốc tế", "A01 D01 D07", 24],
  ]),
  school("QHI", "Trường Đại học Công nghệ - Đại học Quốc gia Hà Nội", HN, CL, 30, [36, 44], [
    ["it", "Công nghệ thông tin", "A00 A01 X06", 25], ["it", "Trí tuệ nhân tạo", "A00 A01 X06", 26.26], ["it", "Hệ thống thông tin", "A00 A01 X06", 25.85], ["it", "Kỹ thuật máy tính", "A00 A01 X06", 26.63],
    ["cn", "Kỹ thuật điều khiển và tự động hóa", "A00 A01 X06", 27.78], ["cn", "Công nghệ kỹ thuật xây dựng", "A00 A01 X06", 22.51], ["tk", "Thiết kế công nghiệp và đồ họa", "A00 A01 X06", 23], ["nm", "Công nghệ nông nghiệp", "A00 A01 A02 X06", 22],
  ]),
  school("BVH", "Học viện Công nghệ Bưu chính Viễn thông", HN, CL, 30, [30.6, 54.4], [
    ["it", "Công nghệ thông tin", "A00 A01 X06 X26", 23], ["it", "Trí tuệ nhân tạo", "A00 A01 X06 X26", 25], ["it", "An toàn thông tin", "A00 A01 X06 X26", 25.22], ["it", "Khoa học dữ liệu", "A00 A01 X06 X26", 26],
    ["cn", "Công nghệ kỹ thuật điện, điện tử", "A00 A01 X06 X26", 24.87], ["cn", "Kỹ thuật điều khiển và tự động hóa", "A00 A01 X06 X26", 26.91], ["mk", "Báo chí", "A00 A01 D01 X06 X26", 22], ["mk", "Truyền thông đa phương tiện", "A00 A01 D01 X06 X26", 24.54],
    ["mk", "Marketing", "A00 A01 D01 X06 X26", 22.75], ["kt", "Quản trị kinh doanh", "A00 A01 D01 X06 X26", 21.93], ["lo", "Logistics và quản trị chuỗi cung ứng", "A00 A01 D01 X06 X26", 24.44], ["tc", "Kế toán", "A00 A01 D01 X06 X26", 22.47],
  ]),
  school("TMU", "Trường Đại học Thương mại", HN, CL, 30, [25.8, 65], [
    ["kt", "Quản trị kinh doanh", "A01 D01 D07", 23.25], ["kt", "Thương mại điện tử", "A01 D01 D07", 24.75], ["kt", "Kinh doanh quốc tế", "A01 D01 D07", 25.25], ["mk", "Marketing thương mại", "A01 D01 D07", 23.75],
    ["tc", "Kế toán doanh nghiệp", "A01 D01 D07", 24.5], ["tc", "Tài chính – Ngân hàng thương mại", "A01 D01 D07", 23.75], ["lo", "Logistics và quản lý chuỗi cung ứng", "A01 D01 D07", 26.5], ["lu", "Luật kinh tế", "A01 D01 D07", 22.5], ["it", "Quản trị hệ thống thông tin", "A01 D01 D07", 23.5],
  ]),
  school("LPH", "Trường Đại học Luật Hà Nội", HN, CL, 30, [29.4, 33.4], [
    ["lu", "Luật", "C00 D01", 24.12], ["lu", "Luật kinh tế", "C00 D01", 25.95], ["lu", "Luật thương mại quốc tế", "D01", 24.22], ["nn", "Ngôn ngữ Anh", "D01", 23.09],
  ]),
  school("SPH", "Trường Đại học Sư phạm Hà Nội", HN, CL, 30, null, [
    ["gd", "Giáo dục tiểu học", "D01", 28.15], ["gd", "Sư phạm Toán học", "A00 A01", 28.95], ["gd", "Sư phạm Hóa học", "A00 B00", 28.99], ["gd", "Sư phạm Ngữ văn", "C00 D01", 28.71], ["gd", "Sư phạm Sinh học", "B00 D08", 28.28],
    ["gd", "Sư phạm Lịch sử", "C00 D14", 28.61], ["gd", "Sư phạm Địa lí", "C00 C04", 28.22], ["gd", "Giáo dục đặc biệt", "C00 D01", 26.53], ["gd", "Tâm lý học giáo dục", "C00 D01", 25.62], ["it", "Công nghệ thông tin", "A01 X06", 20.25], ["nn", "Ngôn ngữ Anh", "D01", 25.57],
  ]),
  school("YHB", "Trường Đại học Y Hà Nội", HN, CL, 30, [19.1, 80], [
    ["yd", "Y khoa", "B00", 28.5], ["yd", "Răng – Hàm – Mặt", "B00", 27.57], ["yd", "Y học cổ truyền", "A00 B00", 24.7], ["yd", "Kỹ thuật xét nghiệm y học", "A00 B00", 24.17], ["yd", "Điều dưỡng", "A00 B00 D07", 22.99],
    ["yd", "Y tế công cộng", "A01 D01 D07 D10", 20.8], ["yd", "Dinh dưỡng", "A00 B00 D07", 20.5], ["yd", "Y học dự phòng", "A00 B00 D07", 20.25],
  ]),
  school("HVN", "Học viện Nông nghiệp Việt Nam", HN, CL, 30, [18.3, 47], [
    ["nm", "Thú y", "A00 A01 B00 B08 C03 C04 D01 D07", 20.3], ["nm", "Nông nghiệp và cảnh quan", "A00 A01 B00 B08 C03 C04 D01 D07", 16], ["nm", "Công nghệ sinh học và công nghệ dược liệu", "A00 A01 B00 B01 B03 B08 C02 D01 D07", 19], ["nm", "Công nghệ thực phẩm và chế biến", "A00 A01 B00 B01 B03 B08 C03 D01 D07", 20.3],
    ["cn", "Công nghệ kỹ thuật ô tô và cơ điện tử", "A00 A01 A03 B08 C01 C02 C03 D01 X02", 20.3], ["cn", "Kỹ thuật cơ khí", "A00 A01 A03 B08 C01 C02 C03 D01 X02", 21.5], ["cn", "Kỹ thuật điện, điện tử và tự động hóa", "A00 A01 A03 B08 C01 C02 C03 D01 X02", 22],
    ["lo", "Logistics và quản lý chuỗi cung ứng", "A00 A01 A07 B08 C02 C03 C04 D01", 21], ["tc", "Kế toán, quản trị kinh doanh và thương mại", "A00 A01 A07 B08 C02 C03 C04 D01", 17], ["kt", "Kinh tế và quản lý", "A00 A01 A07 B08 C02 C03 C04 D01", 16.5],
    ["lu", "Luật", "A01 C00 C03 C04 D01 D14 D15", 20], ["nn", "Ngôn ngữ Trung Quốc", "D01 D14 D15", 22.6],
  ]),
  school("KTA", "Trường Đại học Kiến trúc Hà Nội", HN, CL, 30, [20.7, 56], [
    ["cn", "Xây dựng dân dụng và công nghiệp", "A00 C01 C02 D01", 20.85], ["cn", "Kỹ thuật hạ tầng đô thị", "A00 C01 C02 D01", 17], ["cn", "Quản lý xây dựng", "A00 C01 C02 D01", 19], ["it", "Công nghệ thông tin", "A00 C01 D01 X02", 18.5], ["kt", "Kinh tế đầu tư", "A00 C01 C02 D01", 20.35],
  ]),
  school("GHA", "Trường Đại học Giao thông Vận tải", HN, CL, 30, [24, 39.7], [
    ["lo", "Logistics và quản lý chuỗi cung ứng", "A00 A01 D01 C01", 26.44], ["cn", "Kỹ thuật điều khiển và tự động hóa", "A00 A01 C01 X06", 26.5], ["cn", "Kỹ thuật cơ khí", "A00 A01 D07 C01 X06", 26.01], ["cn", "Kỹ thuật ô tô", "A00 A01 D07 C01 X06", 24.76], ["cn", "Kỹ thuật xây dựng", "A00 A01 D01 C01 D07", 23.53],
    ["it", "Khoa học máy tính", "A00 A01 C01 X06", 24.93], ["kt", "Quản trị kinh doanh", "A00 A01 D01 C01", 24.01], ["tc", "Tài chính – Ngân hàng", "A00 A01 D01 C01", 24.34], ["tc", "Kế toán tổng hợp", "A00 A01 D01 C01", 24.65], ["nn", "Ngôn ngữ Anh", "D01 D09 D10", 22.7],
  ]),
  school("DCN", "Trường Đại học Công nghiệp Hà Nội", HN, CL, 30, [25, 41], [
    ["cn", "Công nghệ kỹ thuật cơ khí", "A00 A01 X06", 24.68], ["cn", "Công nghệ kỹ thuật cơ điện tử", "A00 A01 X06", 26.5], ["cn", "Công nghệ kỹ thuật hóa học", "A00 B00 C02 D07", 22.25], ["it", "Khoa học máy tính", "A00 A01 X06", 22], ["it", "Trí tuệ nhân tạo", "A00 A01 X06", 22.5],
    ["kt", "Quản trị kinh doanh", "A01 D01", 19], ["kt", "Kinh tế đầu tư", "A01 D01", 20.5], ["tc", "Kế toán", "A01 D01", 19], ["nm", "Công nghệ thực phẩm", "A00 B00 C02 D07", 21.5], ["nm", "Công nghệ sinh học", "A02 B00 B03 D08", 17.35],
    ["nn", "Ngôn ngữ Anh", "D01", 20.5], ["nn", "Ngôn ngữ Nhật", "D01", 18.25], ["nn", "Du lịch", "D01 D14 D15", 17], ["tk", "Thiết kế thời trang", "C01 C03 C04 D01", 21.6],
  ]),
  school("MHN", "Trường Đại học Mở Hà Nội", HN, CL, 30, [23.7, 25.3], [
    ["it", "Công nghệ thông tin", "A00 A01 D01 X26", 19], ["cn", "Công nghệ kỹ thuật điều khiển và tự động hóa", "A00 A01 D01 X26", 20], ["kt", "Quản trị kinh doanh", "A00 A01 D01 X26", 19.5], ["kt", "Thương mại điện tử", "A00 A01 D01 X26", 21.75], ["tc", "Tài chính – Ngân hàng", "A00 A01 D01", 19],
    ["lu", "Luật", "D01 C01 C00", 21.5], ["lu", "Luật kinh tế", "D01 C01 C00", 22], ["nm", "Công nghệ sinh học", "B00 A00 D07 A01", 17.52], ["nm", "Công nghệ thực phẩm", "B00 A00 D07 A01", 17.8],
    ["nn", "Ngôn ngữ Anh", "D01", 20.75], ["nn", "Ngôn ngữ Trung Quốc", "D01", 24.26], ["nn", "Quản trị dịch vụ du lịch và lữ hành", "D01 D09 D10", 19.25],
  ]),
  school("DTL", "Trường Đại học Thăng Long", HN, TT, 30, [35.1, 54], [
    ["it", "Khoa học máy tính", "A01 D01 D07 X06 X26", 16], ["kt", "Quản trị kinh doanh", "A01 D01 D07", 18.75], ["kt", "Thương mại điện tử", "A01 D01 D07", 22], ["mk", "Marketing", "A01 D01 D07", 20.1], ["mk", "Truyền thông đa phương tiện", "C00 C03 D01 D14", 23.31],
    ["tc", "Tài chính – Ngân hàng", "A01 D01 D07", 19], ["tc", "Kế toán", "A01 D01 D07", 18.35], ["lu", "Luật kinh tế", "C00 C03 D01", 20.1], ["lo", "Logistics và quản lý chuỗi cung ứng", "A01 D01 D07", 21.13], ["yd", "Điều dưỡng", "B03 D07", 20.75],
    ["nn", "Quản trị dịch vụ du lịch và lữ hành", "C01 C03 D01", 22.3], ["nn", "Quản trị khách sạn", "C01 C03 D01", 22],
  ]),
  school("PKA", "Đại học Phenikaa", HN, TT, 30, [35, 128], [
    ["it", "Công nghệ thông tin", "A00 A01 A02 A03 A04 D01 D07 X06 X26 X02", 20], ["cn", "Kỹ thuật điều khiển và tự động hóa", "A00 A01 C01 D07 X06 X26", 22], ["cn", "Kỹ thuật cơ khí", "A00 A01 A02 A03 A04 C01 X06", 19], ["yd", "Y khoa", "A00 B00 B03 B08 C02 D07", 23], ["yd", "Dược học", "A00 B00 B08 D07 X10 X14", 20], ["yd", "Điều dưỡng", "A00 A02 B00 B03 B08 D07 X10 X14", 18],
    ["kt", "Quản trị kinh doanh", "A00 A01 A02 A03 A04 A05 A06 A07 C01 C02 C03 C04 D01 D07 D09 D10", 18], ["tc", "Kế toán", "A00 A01 A03 A04 A05 A06 B00 B01 B02 C04 D01 D07 D10 X26", 18], ["mk", "Truyền thông đa phương tiện", "C00 C01 C03 C04 D01 D14 X02 X26", 19],
    ["lu", "Luật", "A00 A01 C00 C01 C02 C03 D01 D07 D14 D15 X02", 20], ["nn", "Ngôn ngữ Anh", "A01 D01 D09 D10 X26", 18.5], ["nm", "Công nghệ sinh học", "A00 A02 B00 B03 B08 D07 X14", 19],
  ]),
  school("NHF", "Trường Đại học Hà Nội", HN, CL, 40, [30.3, 65.2], [
    ["nn", "Ngôn ngữ Anh", "D01", 34.45], ["nn", "Ngôn ngữ Trung Quốc", "D01", 34.2], ["nn", "Ngôn ngữ Nhật", "D01", 29.07], ["nn", "Ngôn ngữ Hàn Quốc", "D01", 32.14], ["nn", "Ngôn ngữ Pháp", "D01", 25.67], ["nn", "Ngôn ngữ Đức", "D01", 27.33],
  ]),
  school("QSB", "Trường Đại học Bách khoa - Đại học Quốc gia TP.HCM", HCM, CL, 100, [31.5, 267.8], [
    ["it", "Khoa học máy tính", "A00 A01 X06", 85.45], ["it", "Kỹ thuật máy tính", "A00 A01 X06", 84.98], ["cn", "Điện, điện tử, viễn thông, tự động hóa, vi mạch", "A00 A01 X06", 84.29], ["cn", "Kỹ thuật cơ khí", "A00 A01 X06", 80.75], ["cn", "Kỹ thuật cơ điện tử", "A00 A01 X06", 84.36],
    ["nm", "Hóa, thực phẩm, sinh học", "A00 B00 B08 D07 X10", 79.08], ["nm", "Tài nguyên và môi trường", "A00 A01 B00 D07", 69.38], ["tk", "Kiến trúc", "A00 A01 C01 X06", 71.57], ["kt", "Quản trị kinh doanh", "A00 A01 X06 D01 D07 X26", 73.59],
  ]),
  school("KSA", "Đại học Kinh tế TP. Hồ Chí Minh", HCM, CL, 100, [36, 80], [
    ["kt", "Kinh tế", "A00 A01 D01 D07 D09", 85.2], ["kt", "Quản trị kinh doanh", "A00 A01 D01 D07 D09", 79.4], ["kt", "Thương mại điện tử", "A00 A01 D01 D07 D09", 89.2], ["mk", "Marketing", "A00 A01 D01 D07 D09", 90.2], ["tc", "Tài chính", "A00 A01 D01 D07 D09", 85.2], ["tc", "Kế toán doanh nghiệp", "A00 A01 D01 D07 D09", 79.1], ["tc", "Kiểm toán", "A00 A01 D01 D07 D09", 91.1],
    ["lu", "Luật", "A00 A01 D01 D07 D09", 76], ["lo", "Logistics và quản lý chuỗi cung ứng", "A00 A01 D01 D07 X26", 97], ["it", "Công nghệ thông tin", "A00 A01 D01 D07 X26", 78.5], ["nn", "Quản trị khách sạn", "A00 A01 D01 D07 D09", 78.5],
  ]),
  school("SPK", "Trường Đại học Công nghệ Kỹ thuật TP. Hồ Chí Minh", HCM, CL, 30, [40, 68], [
    ["it", "Công nghệ thông tin", "A00 A01 C01 D01 X06", 24.01], ["cn", "Công nghệ kỹ thuật ô tô", "A00 A01 C01 D01", 24.57], ["cn", "Công nghệ kỹ thuật cơ khí", "A00 A01 C01 D01", 25.78], ["cn", "Công nghệ kỹ thuật điện, điện tử", "A00 A01 C01 D01", 25.93], ["cn", "Công nghệ kỹ thuật hóa học", "A00 B00 C02 D07", 25.25],
    ["nm", "Công nghệ thực phẩm", "A00 B00 C02 D07", 23.3], ["kt", "Quản trị kinh doanh", "A00 A01 C01 D01", 19.9], ["tc", "Kế toán", "A00 A01 C01 D01", 20.5], ["lu", "Luật", "C00 D14 D01", 20.5], ["gd", "Sư phạm tiếng Anh", "D01 D09 D10 X26", 26.42], ["gd", "Tâm lý học giáo dục", "C00 D14 D01", 19.4],
    ["tk", "Thiết kế đồ họa", "V01 V02 H06", 23.25], ["tk", "Kiến trúc", "V00 V01 V02 H06", 21.9],
  ]),
  school("IUH", "Trường Đại học Công nghiệp TP. Hồ Chí Minh", HCM, CL, 30, [32.9, 60], [
    ["cn", "Công nghệ kỹ thuật cơ điện tử", "A00 A01 C01 X06", 25.5], ["cn", "Tự động hóa", "A00 A01 C01 X06", 26], ["cn", "Công nghệ chế tạo máy", "A00 A01 C01 X06", 23.5], ["cn", "Công nghệ hóa học", "A00 D07 B00 C02", 24], ["it", "Kỹ thuật máy tính", "A00 A01 C01 X06", 19.55], ["mk", "Marketing", "D01 C01 C03 C04 X02", 18], ["tc", "Công nghệ tài chính", "D01 C01 C03 C04 X02", 20],
    ["lu", "Luật kinh tế", "D01 D10 D09 A01 X26 C03 C00 D14", 20.56], ["yd", "Dược học", "A00 D07 B00 C02", 20.27], ["nm", "Công nghệ sinh học", "A02 B03 B08 B00", 18.12], ["nn", "Ngôn ngữ Anh", "D01 D14 D15", 18], ["nn", "Ngôn ngữ Trung Quốc", "D01 D14 D15", 19.03], ["tk", "Thiết kế thời trang", "D01 C01 C02 X02", 18],
  ]),
  school("DTT", "Trường Đại học Tôn Đức Thắng", HCM, CL, 100, [20.5, 88], [
    ["it", "Khoa học máy tính", "D01", 70.8], ["it", "Kỹ thuật phần mềm", "D01", 68.1], ["cn", "Kỹ thuật cơ điện tử", "D01", 76.85], ["mk", "Marketing", "D01", 76], ["tc", "Kế toán", "D01", 70.05], ["lu", "Luật", "D01", 66.45], ["yd", "Dược học", "D07", 65], ["nn", "Ngôn ngữ Anh", "D01", 76.77], ["nn", "Quản lý du lịch", "D01", 71.7],
    ["nm", "Khoa học môi trường", "D07", 50], ["nm", "Công nghệ sinh học", "B08", 55], ["tk", "Thiết kế đồ họa", "H01", 75.8], ["tk", "Kiến trúc", "V00", 75],
  ]),
  school("SPS", "Trường Đại học Sư phạm TP. Hồ Chí Minh", HCM, CL, 30, [17.9, 25.1], [
    ["gd", "Giáo dục học", "A00 C03 D01", 24.25], ["gd", "Giáo dục tiểu học", "A00 D01", 26.04], ["gd", "Sư phạm Toán học", "A00", 29.49], ["gd", "Sư phạm Tin học", "A01 B08 D07", 25.3], ["gd", "Sư phạm Vật lý", "A00", 29.78], ["gd", "Sư phạm Sinh học", "B00", 27.66], ["gd", "Sư phạm Ngữ văn", "C00 D14", 29.8], ["gd", "Sư phạm Lịch sử", "C00", 29.8], ["gd", "Sư phạm Tiếng Anh", "D01", 27.79], ["gd", "Tâm lý học", "C03 D01", 24.2], ["it", "Công nghệ thông tin", "A01 B08 D07", 18],
  ]),
  school("YDS", "Đại học Y Dược TP. Hồ Chí Minh", HCM, CL, 30, [30, 90], [
    ["yd", "Y khoa", "B00", 27.95], ["yd", "Răng – Hàm – Mặt", "B00", 27.11], ["yd", "Dược học", "A00 B00", 24], ["yd", "Kỹ thuật xét nghiệm y học", "A00 B00", 23.35], ["yd", "Kỹ thuật phục hồi chức năng", "A00 B00", 23.1], ["yd", "Điều dưỡng", "A00 B00", 22.25], ["yd", "Dinh dưỡng", "A00 B00", 21.7], ["yd", "Y học dự phòng", "A00 B00", 20.75], ["yd", "Hộ sinh", "A00 B00", 20.6],
  ]),
  school("LPS", "Trường Đại học Luật TP. Hồ Chí Minh", HCM, CL, 30, [21.6, 63], [
    ["lu", "Luật", "D01 D14 D15 A01 D07 D09 D10", 20], ["lu", "Luật thương mại quốc tế", "D01 A01 D07", 21.25], ["lu", "Quản trị – Luật", "A01 D07 D01 X26 A00", 20], ["kt", "Quản trị kinh doanh", "A01 D07 D01 X26 A00", 17], ["kt", "Kinh doanh quốc tế", "A01 D07 D01 X26 A00", 19.75], ["kt", "Thương mại điện tử", "A01 D07 D01 X26 A00", 18.5], ["tc", "Tài chính – Ngân hàng", "A01 D07 D01 X26 A00", 18.25],
  ]),
  school("NLS", "Trường Đại học Nông Lâm TP. Hồ Chí Minh", HCM, CL, 30, null, [
    ["nm", "Thú y", "A00 B00 B03 C02", 24.6], ["nm", "Chăn nuôi", "A00 B00 B03 C02 D07 D08", 20.8], ["nm", "Công nghệ thực phẩm", "A00 A01 A02 B00 D07 D08", 23.7], ["nm", "Công nghệ sinh học", "A02 B00 B03 D08", 23.5], ["nm", "Khoa học môi trường", "A00 A01 A02 B00 D07 D08", 21.55], ["gd", "Sư phạm kỹ thuật nông nghiệp", "A01 B00 D08", 24],
    ["it", "Công nghệ thông tin", "A00 A01 D07 X06", 20.5], ["it", "Hệ thống thông tin", "A00 A01 A04 D01 D07 X26", 21.5], ["cn", "Công nghệ kỹ thuật cơ khí", "A00 A01 A02 C01 X06", 23.65], ["kt", "Quản trị kinh doanh", "A00 A01 D01 X02", 21.3], ["tc", "Kế toán", "A00 A01 D01 X02", 23.5], ["nn", "Ngôn ngữ Anh", "A01 D01 D09 D10 D14", 23.1],
  ]),
  school("KTS", "Trường Đại học Kiến trúc TP. Hồ Chí Minh", HCM, CL, 30, [28.7, 92.9], [
    ["cn", "Kỹ thuật xây dựng", "A00 A01 C01", 20.5], ["cn", "Kỹ thuật cơ sở hạ tầng", "A01 D01 D07", 17.5], ["cn", "Quản lý xây dựng", "A00 A01 C01", 21.35],
  ]),
  school("SGD", "Trường Đại học Sài Gòn", HCM, CL, 30, [21, 53.2], [
    ["gd", "Giáo dục tiểu học", "C01 B03 C02 C03 C04 X02", 25.97], ["gd", "Sư phạm Toán học", "A01", 27.91], ["gd", "Sư phạm Vật lý", "A00 A02 A03 A04 X06", 27.54], ["gd", "Sư phạm Ngữ văn", "D01", 28.07], ["gd", "Sư phạm Tiếng Anh", "D01 D14 D15", 27.5], ["gd", "Quản lý giáo dục", "D01 B03 C02 C03 C04 X02", 24.34], ["gd", "Tâm lý học", "D01 B03 C02 C03 C04 X02", 24.15],
    ["it", "Công nghệ thông tin", "D01", 20.69], ["cn", "Kỹ thuật điện", "A01", 23.06], ["tc", "Kế toán", "C01", 22.91], ["lu", "Luật", "D01", 23.84], ["nn", "Ngôn ngữ Anh", "D01 D14 D15", 25.38],
  ]),
  school("DMS", "Trường Đại học Tài chính - Marketing", HCM, CL, 30, [30, 65], [
    ["kt", "Kinh tế", UFM, 21.25], ["kt", "Quản lý kinh tế", UFM, 21], ["kt", "Bất động sản", UFM, 22], ["it", "Hệ thống thông tin quản lý", UFM, 25.41], ["it", "Khoa học dữ liệu", UFM, 23.23], ["it", "Trí tuệ nhân tạo", UFM, 16.5], ["tc", "Toán kinh tế", UFM, 20.45],
    ["lu", "Luật kinh tế", UFM, 23.47], ["nn", "Ngôn ngữ Anh", UFM, 22.6], ["nn", "Quản trị dịch vụ du lịch và lữ hành", UFM, 22.75], ["nn", "Quản trị khách sạn", UFM, 22.25],
  ]),
  school("MBS", "Trường Đại học Mở TP. Hồ Chí Minh", HCM, CL, 30, null, [
    ["it", "Công nghệ thông tin", "A00 A01 X06 D07 X10 B00", 21.5], ["kt", "Quản trị kinh doanh", "A00 A01 X06 D07 X10 D08", 23], ["kt", "Kinh tế", "A00 A01 X06 D07 D01 D10", 21.3], ["mk", "Marketing", "A00 A01 X06 D07 X10 D08", 25], ["mk", "Truyền thông đa phương tiện", "D01 C03 C04 C02 B03 C01", 26.2], ["tc", "Kế toán", "A00 A01 X06 D07 X10 D08", 24.15],
    ["lu", "Luật", "D01 C03 D14", 23.85], ["gd", "Tâm lý học", "D01 C00 D14 D15", 23.9], ["gd", "Công nghệ giáo dục", "D01 A01 D07 D08 D09 D10", 20.5], ["nn", "Ngôn ngữ Anh", "D01 A01 D07 D08 D09 D10", 25.5], ["nn", "Ngôn ngữ Trung Quốc", "D01", 24.3], ["nn", "Ngôn ngữ Nhật", "D01", 20.9], ["nn", "Ngôn ngữ Hàn Quốc", "D01 D14", 21.65],
  ]),
  school("QSX", "Trường Đại học Khoa học Xã hội và Nhân văn - Đại học Quốc gia TP.HCM", HCM, CL, 100, null, [
    ["mk", "Truyền thông đa phương tiện", "D01 D14 D15", 88.8], ["mk", "Quan hệ công chúng", "D01 D14 D15", 85.5], ["mk", "Báo chí", "C00 D01 D14", 84.9], ["gd", "Tâm lý học", "B00 C00 D01 D14", 86.3], ["nn", "Ngôn ngữ Anh", "D01", 83.1], ["nn", "Ngôn ngữ Trung Quốc", "D01 D14", 81.5], ["nn", "Quản trị dịch vụ du lịch và lữ hành", "C00 D01 D14 D15", 82],
  ]),
  school("DKC", "Trường Đại học Công nghệ TP. Hồ Chí Minh", HCM, TT, 30, null, [
    ["it", "Khoa học máy tính", "A00 A01 C01 C02 C03 C04 D01 D09 D10 X02", 15], ["kt", "Quản trị kinh doanh", "A00 A01 C00 C03 C04 D01 D09 D10 D14 D15", 15], ["kt", "Kinh tế số", "A00 A01 C00 C03 C04 D01 D09 D10 D14 D15", 15], ["cn", "Kỹ thuật cơ khí", "A00 A01 C01 C02 C03 C04 D01 D09 D10 X02", 15], ["lu", "Luật", "A00 A01 C00 C03 C04 D01 D09 D10 D14 D15", 20],
    ["yd", "Y khoa", "A00 B00 B03 C02 D07 D08", 22], ["yd", "Dược học", "A00 B00 B03 C02 D07 D08", 20], ["yd", "Điều dưỡng", "A00 B00 B03 C02 D07 D08", 18], ["gd", "Tâm lý học", "A00 A01 C00 C03 C04 D01 D09 D10 D14 D15", 15], ["nm", "Công nghệ sinh học", "A00 B01 B02 B03 C01 C02 C03 C04 D01 X14", 15],
    ["tk", "Thiết kế đồ họa", "A01 C00 C01 C03 C04 D01 D09 D10", 15], ["tk", "Kiến trúc", "A01 C00 C01 C03 C04 D01 D09 D10", 15], ["nn", "Ngôn ngữ Anh", "A01 C00 C01 C03 C04 D01 D14 D15", 15],
  ]),
  school("DVL", "Trường Đại học Văn Lang", HCM, TT, 30, [65, 72], [
    ["it", "Công nghệ thông tin", "A00 A01 C01 X06 D01 X26 X02", 15], ["kt", "Quản trị kinh doanh", "A00 A01 C01 D01 D10 D07", 20], ["mk", "Truyền thông đa phương tiện", "A00 A01 C00 D01 C01", 20], ["cn", "Công nghệ kỹ thuật ô tô", "A00 A01 C01 X26 D01", 15], ["cn", "Kỹ thuật xây dựng", "A00 A01 X06 X26 D01", 15], ["lu", "Luật", "D01 D09 D10 D14 D15 C00", 20],
    ["yd", "Y khoa", "A02 B00 B03 B08", 22], ["yd", "Dược học", "A02 B00 B03 B08", 20], ["yd", "Điều dưỡng", "A02 B00 B03 B08", 18], ["gd", "Tâm lý học", "D01 B03 C02 B08", 15], ["nn", "Du lịch", "D01 D14 D15 D09 D10 X26", 15], ["nm", "Công nghệ sinh học", "B03 B08 A02 B00 C02 D07 A00 C01 A01", 15],
  ]),
];

/** Ba môn của các tổ hợp tính được từ chín môn trong hồ sơ. Tổ hợp khác (năng khiếu, môn không có trong hồ sơ) bị bỏ qua. */
export const COMBOS: Record<string, [string, string, string]> = {
  A00: ["toan", "ly", "hoa"], A01: ["toan", "ly", "anh"], A02: ["toan", "ly", "sinh"], A03: ["toan", "ly", "su"], A04: ["toan", "ly", "dia"], A05: ["toan", "hoa", "su"], A06: ["toan", "hoa", "dia"], A07: ["toan", "su", "dia"],
  B00: ["toan", "hoa", "sinh"], B01: ["toan", "sinh", "su"], B02: ["toan", "sinh", "dia"], B03: ["toan", "sinh", "van"], B08: ["toan", "sinh", "anh"],
  C00: ["van", "su", "dia"], C01: ["van", "toan", "ly"], C02: ["van", "toan", "hoa"], C03: ["van", "toan", "su"], C04: ["van", "toan", "dia"],
  D01: ["van", "toan", "anh"], D07: ["toan", "hoa", "anh"], D08: ["toan", "sinh", "anh"], D09: ["toan", "su", "anh"], D10: ["toan", "dia", "anh"], D14: ["van", "su", "anh"], D15: ["van", "dia", "anh"],
  X02: ["toan", "van", "tin"], X06: ["toan", "ly", "tin"], X10: ["toan", "hoa", "tin"], X14: ["toan", "sinh", "tin"], X26: ["toan", "tin", "anh"],
};

/** Khối ngành ↔ nhóm ngành nghề của tin tuyển dụng (cột slug). */
export const FIELD_INDUSTRIES: Record<string, string[]> = {
  "cong-nghe-thong-tin": ["cong-nghe-thong-tin", "vien-thong"], "kinh-te-quan-tri": ["kinh-doanh-ban-hang", "thuong-mai-dien-tu", "ban-le-tieu-dung", "nhan-su"], "marketing-truyen-thong": ["marketing-truyen-thong", "bao-chi-xuat-ban-giai-tri"],
  "tai-chinh-ke-toan": ["ke-toan-kiem-toan", "tai-chinh-ngan-hang", "bao-hiem", "chung-khoan-dau-tu"], "ky-thuat-cong-nghiep": ["san-xuat-ky-thuat", "co-khi-o-to-tu-dong-hoa", "dien-dien-tu-dien-lanh"], "y-duoc": ["y-te-duoc"], "giao-duc": ["giao-duc-dao-tao"],
  "ngon-ngu-du-lich": ["du-lich-nha-hang-khach-san"], "thiet-ke-kien-truc": ["thiet-ke-sang-tao", "xay-dung-kien-truc"], logistics: ["logistics-chuoi-cung-ung", "van-tai-hang-khong"], luat: ["luat-phap-ly"], "nong-nghiep-moi-truong": ["nong-nghiep", "lam-nghiep-thuy-san", "thuc-pham-do-uong", "nang-luong-moi-truong"],
};

/** Mã ngành trong danh mục quốc gia → khối ngành, để ghép điểm chuẩn trường công bố trên CareerConnect. Tiền tố dài xét trước. */
const CODE_FIELDS: [string, string][] = [
  ["7510605", F.lo], ["7340115", F.mk], ["7340114", F.mk], ["73402", F.tc], ["73403", F.tc], ["7310401", F.gd], ["7310403", F.gd], ["758010", F.tk], ["721", F.tk], ["748", F.it], ["746", F.it],
  ["732", F.mk], ["734", F.kt], ["731", F.kt], ["738", F.lu], ["714", F.gd], ["722", F.nn], ["781", F.nn], ["772", F.yd], ["754", F.nm], ["762", F.nm], ["764", F.nm], ["742", F.nm], ["785", F.nm], ["7440301", F.nm], ["751", F.cn], ["752", F.cn], ["758", F.cn], ["784", F.lo],
];
export const fieldOfCode = (code: string | null | undefined) => CODE_FIELDS.find(([prefix]) => code?.startsWith(prefix))?.[1] ?? null;
