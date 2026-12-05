const SECTION_PATHS = [
  "/truong-hoc",
  "/nganh-hoc",
  "/chuong-trinh",
  "/tuyen-sinh/phuong-thuc",
  "/tuyen-sinh/to-hop",
  "/tuyen-sinh/chi-tieu",
  "/diem-san",
  "/diem-chuan",
  "/tuyen-sinh/lich",
  "/hoc-bong",
  "/quy-doi-diem",
  "/tin-tuyen-sinh",
  "/tuyen-sinh",
] as const;

const DEMO_ID = /^demo-(?:00[1-9]|0[1-4]\d|050)$/;

export function isAdmissionsDemoPath(path: string): boolean {
  const cleanPath = path.split(/[?#]/, 1)[0].replace(/\/+$/, "") || "/";
  if ((SECTION_PATHS as readonly string[]).includes(cleanPath)) return true;
  const segments = cleanPath.split("/").filter(Boolean);
  if (segments.length !== 2 || !DEMO_ID.test(segments[1])) return false;
  return segments[0] === "truong-hoc" || segments[0] === "tuyen-sinh" || segments[0] === "tin-tuyen-sinh";
}

export const ADMISSIONS_DEMO_PATHS = SECTION_PATHS;