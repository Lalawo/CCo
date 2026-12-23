/**
 * Reads a pasted list of Facebook groups and guesses, from each name, which postings belong there.
 * The admin always sees the guess before saving. Pure functions: tested in group-detect.test.ts.
 */
type Named = { id: number; name: string };
type Field = { id: number; label: string };
export type GroupDraft = { name: string; url: string; provinceIds: number[]; areaKeywords: string[]; functionIds: number[]; kinds: ("job" | "internship")[] };

/**
 * Provinces that were merged in 2025. Groups still use the old names, while postings carry the new province,
 * so the group keeps the new province plus names that must appear in the posting's address or text.
 */
const OLD_PROVINCES: Record<string, [province: string, ...towns: string[]]> = {
  "Bắc Giang": ["Bắc Ninh", "Việt Yên", "Hiệp Hòa"], "Bắc Kạn": ["Thái Nguyên"], "Vĩnh Phúc": ["Phú Thọ", "Vĩnh Yên", "Phúc Yên", "Bình Xuyên"], "Hòa Bình": ["Phú Thọ"],
  "Hà Giang": ["Tuyên Quang"], "Yên Bái": ["Lào Cai"], "Thái Bình": ["Hưng Yên"], "Hải Dương": ["Hải Phòng", "Chí Linh"], "Nam Định": ["Ninh Bình"], "Hà Nam": ["Ninh Bình", "Phủ Lý", "Duy Tiên"],
  "Quảng Bình": ["Quảng Trị", "Đồng Hới"], "Quảng Nam": ["Đà Nẵng", "Tam Kỳ", "Hội An", "Điện Bàn"], "Kon Tum": ["Quảng Ngãi"], "Ninh Thuận": ["Khánh Hòa", "Phan Rang"],
  "Bình Định": ["Gia Lai", "Quy Nhơn"], "Phú Yên": ["Đắk Lắk", "Tuy Hòa"], "Bình Thuận": ["Lâm Đồng", "Phan Thiết"], "Đắk Nông": ["Lâm Đồng", "Gia Nghĩa"],
  "Vũng Tàu": ["TP.HCM", "Bà Rịa", "Phú Mỹ"], "Bình Phước": ["Đồng Nai", "Đồng Xoài", "Chơn Thành"], "Long An": ["Tây Ninh", "Tân An", "Bến Lức", "Đức Hòa"],
  "Sóc Trăng": ["Cần Thơ"], "Hậu Giang": ["Cần Thơ", "Vị Thanh"], "Bến Tre": ["Vĩnh Long"], "Trà Vinh": ["Vĩnh Long"], "Tiền Giang": ["Đồng Tháp", "Mỹ Tho"],
  "Kiên Giang": ["An Giang", "Rạch Giá", "Phú Quốc"], "Bạc Liêu": ["Cà Mau"],
};
const NICKNAMES: Record<string, string[]> = { "TP.HCM": ["Hồ Chí Minh", "Sài Gòn", "HCM", "TPHCM", "HCMC", "SG"], "Hà Nội": ["HN"], "Đắk Lắk": ["Đắc Lắc", "Daklak", "Buôn Ma Thuột"], "Khánh Hòa": ["Nha Trang"], "Đồng Nai": ["Biên Hòa"], "Lâm Đồng": ["Đà Lạt"] };
const FIELDS: [RegExp, string][] = [
  [/ (it|cntt|lap trinh|developer|tester|cong nghe thong tin) /, "Công Nghệ Thông Tin/Viễn Thông"], [/ (ke toan|kiem toan) /, "Kế Toán/Kiểm Toán"],
  [/ (marketing|content|truyen thong) /, "Tiếp Thị, Quảng Cáo/Truyền Thông"], [/ (nhan su|hr|tuyen dung nhan su) /, "Nhân Sự/Tuyển Dụng"],
  [/ (nha hang|khach san|du lich|f b) /, "Nhà Hàng - Khách Sạn/Du Lịch"], [/ (xay dung|kien truc) /, "Kiến Trúc/Xây Dựng"], [/ (bat dong san|bds) /, "Bất Động Sản"],
  [/ (logistics|xuat nhap khau|kho bai) /, "Hậu Cần/Xuất Nhập Khẩu/Kho Bãi"], [/ (sale|sales|ban hang|kinh doanh) /, "Kinh Doanh"], [/ (giao vien|giao duc|gia su) /, "Giáo Dục"],
  [/ (y te|dieu duong|duoc si) /, "Y Tế/Chăm Sóc Sức Khỏe"], [/ (thiet ke|designer) /, "Thiết Kế"], [/ (cong nhan|san xuat|khu cong nghiep|kcn) /, "Sản Xuất"],
];

/** " viec lam ha noi ": lower case, no accents, words separated by single spaces. */
const words = (s: string) => ` ${s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[đĐ]/g, "d").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;

export function detectTargets(name: string, provinces: Named[], fields: Field[]): Omit<GroupDraft, "name" | "url"> {
  const text = words(name);
  const has = (s: string) => text.includes(words(s));
  const idOf = (province: string) => provinces.find((p) => words(p.name) === words(province))?.id;
  const current = provinces.filter((p) => has(p.name) || (NICKNAMES[p.name] ?? []).some(has)).map((p) => p.id);
  const old = Object.entries(OLD_PROVINCES).filter(([area]) => has(area));
  const provinceIds = [...new Set([...current, ...old.map(([, [province]]) => idOf(province)).filter((id) => id !== undefined)])];
  const fieldLabels = FIELDS.filter(([re]) => re.test(text)).map(([, label]) => label);
  return {
    provinceIds,
    // With a present-day province in the name too, a town filter would hide that province's own postings.
    areaKeywords: current.length ? [] : old.flatMap(([area, [, ...towns]]) => [area, ...towns]),
    functionIds: fields.filter((f) => fieldLabels.includes(f.label)).map((f) => f.id),
    kinds: / (thuc tap|thuc tap sinh|intern|internship) /.test(text) ? ["internship"] : [],
  };
}

const LINK = /(?:https?:\/\/)?(?:[a-z]+\.)?(?:facebook|fb)\.com\/groups\/[^\s,;|]+/i;

/** One group per line, name and link in any order; a name on the line above a bare link also works. */
export function parseGroupList(text: string, provinces: Named[], fields: Field[]): { groups: GroupDraft[]; unreadable: string[] } {
  const groups = new Map<string, GroupDraft>();
  const unreadable: string[] = [];
  let pending: string | null = null;
  for (const line of text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)) {
    const link = LINK.exec(line)?.[0];
    if (!link) { if (pending) unreadable.push(pending); pending = line; continue; }
    const id = /groups\/([A-Za-z0-9.]+)/i.exec(link)?.[1];
    const beside = line.replace(link, " ").replace(/\s+/g, " ").replace(/^[\s\-–|,;:.\d)]*(?=\D)|[\s\-–|,;:]+$/g, "").trim();
    if (!id) { unreadable.push(line); pending = null; continue; }
    if (beside && pending) unreadable.push(pending);
    const name = (beside || pending || `Group ${id}`).slice(0, 200);
    pending = null;
    const url = `https://www.facebook.com/groups/${id}`;
    if (!groups.has(url)) groups.set(url, { name, url, ...detectTargets(name, provinces, fields) });
  }
  if (pending) unreadable.push(pending);
  return { groups: [...groups.values()], unreadable };
}
