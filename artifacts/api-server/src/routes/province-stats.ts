import { Router, type IRouter } from "express";
import { count, sql } from "drizzle-orm";
import {
  careerFairsTable,
  companiesTable,
  db,
  internshipsTable,
  jobsTable,
  schoolsTable,
} from "@workspace/db";
import { publicInternshipCondition, publicJobCondition } from "../services/job-visibility";

const router: IRouter = Router();

type PlaceCount = { place: string; value: number };
let profileAllocationCache: {
  expiresAt: number;
  students: PlaceCount[];
  candidates: PlaceCount[];
} | null = null;

const PROVINCES = [
  [1, "HN", "Hà Nội", "north"], [2, "HP", "Hải Phòng", "north"],
  [3, "QN", "Quảng Ninh", "north"], [4, "LS", "Lạng Sơn", "north"],
  [5, "BN", "Bắc Ninh", "north"], [6, "TN", "Thái Nguyên", "north"],
  [7, "PT", "Phú Thọ", "north"], [8, "TQ", "Tuyên Quang", "north"],
  [9, "LC", "Lào Cai", "north"], [10, "SL", "Sơn La", "north"],
  [11, "DB", "Điện Biên", "north"], [12, "LC2", "Lai Châu", "north"],
  [13, "HY", "Hưng Yên", "north"], [14, "NB", "Ninh Bình", "north-central"],
  [15, "TH", "Thanh Hóa", "north-central"], [16, "NA", "Nghệ An", "north-central"],
  [17, "HT", "Hà Tĩnh", "north-central"], [18, "QT", "Quảng Trị", "north-central"],
  [19, "HUE", "Huế", "north-central"], [20, "DN", "Đà Nẵng", "south-central"],
  [21, "QNG", "Quảng Ngãi", "south-central"], [22, "KH", "Khánh Hòa", "south-central"],
  [23, "GL", "Gia Lai", "central-highlands"], [24, "DL", "Đắk Lắk", "central-highlands"],
  [25, "LD", "Lâm Đồng", "central-highlands"], [26, "HCM", "TP.HCM", "southeast"],
  [27, "DNI", "Đồng Nai", "southeast"], [28, "TNI", "Tây Ninh", "southeast"],
  [29, "CT", "Cần Thơ", "mekong"], [30, "VL", "Vĩnh Long", "mekong"],
  [31, "DT", "Đồng Tháp", "mekong"], [32, "AG", "An Giang", "mekong"],
  [33, "CM", "Cà Mau", "mekong"], [34, "BD", "Bình Dương", "southeast"],
] as const;

function normalize(value: string) {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d").replace(/[^a-z0-9]+/g, " ").trim();
}

function matchesProvince(raw: string, provinceName: string) {
  const source = ` ${normalize(raw)} `;
  const names = provinceName === "TP.HCM"
    ? ["tp hcm", "ho chi minh", "tphcm"]
    : [normalize(provinceName)];
  return names.some(name => source.includes(` ${name} `) || source.trim() === name);
}

async function getProfileAllocations() {
  if (profileAllocationCache && profileAllocationCache.expiresAt > Date.now()) return profileAllocationCache;
  const [studentResult, candidateResult] = await Promise.all([
    db.execute(sql`
      SELECT s.province AS place, COUNT(st.id)::int AS value
      FROM students st
      LEFT JOIN schools s ON s.id = st.school_id
      GROUP BY s.province
    `),
    db.execute(sql`
      SELECT s.province AS place, COUNT(c.id)::int AS value
      FROM candidates c
      LEFT JOIN schools s ON s.id = c.school_id
      GROUP BY s.province
    `),
  ]);
  profileAllocationCache = {
    expiresAt: Date.now() + 60_000,
    students: studentResult.rows.map(row => ({ place: String(row.place ?? ""), value: Number(row.value ?? 0) })),
    candidates: candidateResult.rows.map(row => ({ place: String(row.place ?? ""), value: Number(row.value ?? 0) })),
  };
  return profileAllocationCache;
}

router.get("/admin/province-stats", async (_req, res): Promise<void> => {
  const [companies, schools, jobs, internships, careerFairs, profiles] = await Promise.all([
    db.select({ place: companiesTable.province, value: count() }).from(companiesTable).groupBy(companiesTable.province),
    db.select({ place: schoolsTable.province, value: count() }).from(schoolsTable).groupBy(schoolsTable.province),
    db.select({ place: jobsTable.province, value: count() }).from(jobsTable)
      .where(publicJobCondition).groupBy(jobsTable.province),
    db.select({ place: internshipsTable.province, value: count() }).from(internshipsTable)
      .where(publicInternshipCondition).groupBy(internshipsTable.province),
    db.select({ place: careerFairsTable.location, value: count() }).from(careerFairsTable).groupBy(careerFairsTable.location),
    getProfileAllocations(),
  ]);

  const sumMatches = (rows: Array<{ place: string; value: number }>, name: string) =>
    rows.reduce((total, row) => total + (matchesProvince(row.place, name) ? Number(row.value) : 0), 0);

  const data = PROVINCES.map(([id, code, name, region]) => ({
    id,
    code,
    name,
    region,
    status: "active" as const,
    stats: {
      companies: sumMatches(companies, name),
      schools: sumMatches(schools, name),
      students: sumMatches(profiles.students, name),
      candidates: sumMatches(profiles.candidates, name),
      jobs: sumMatches(jobs, name),
      internships: sumMatches(internships, name),
      companyTours: 0,
      careerFairs: sumMatches(careerFairs, name),
    },
  }));
  const activeJobs = jobs.reduce((total, row) => total + Number(row.value), 0);
  const totals = {
    companies: companies.reduce((total, row) => total + Number(row.value), 0),
    schools: schools.reduce((total, row) => total + Number(row.value), 0),
    students: profiles.students.reduce((total, row) => total + Number(row.value), 0),
    candidates: profiles.candidates.reduce((total, row) => total + Number(row.value), 0),
    jobs: activeJobs,
    internships: internships.reduce((total, row) => total + Number(row.value), 0),
  };
  const classified = data.reduce((acc, province) => ({
    companies: acc.companies + province.stats.companies,
    schools: acc.schools + province.stats.schools,
    students: acc.students + province.stats.students,
    candidates: acc.candidates + province.stats.candidates,
    jobs: acc.jobs + province.stats.jobs,
    internships: acc.internships + province.stats.internships,
  }), { companies: 0, schools: 0, students: 0, candidates: 0, jobs: 0, internships: 0 });
  const unclassified = Object.fromEntries(
    Object.entries(totals).map(([key, total]) => [key, Math.max(0, total - classified[key as keyof typeof classified])])
  );

  res.json({
    data,
    summary: { totals, classified, unclassified },
    updatedAt: new Date().toISOString(),
    refreshIntervalMs: 10_000,
  });
});

export default router;