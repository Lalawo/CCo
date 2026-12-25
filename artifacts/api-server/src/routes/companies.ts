import { Router, type IRouter } from "express";
import { eq, ilike, and, sql, count, inArray } from "drizzle-orm";
import { getAuth } from "@clerk/express";
import { db, companiesTable, companyLogosTable, jobsTable } from "@workspace/db";
import {
  CreateCompanyBody,
  GetCompanyParams,
  ListCompaniesQueryParams,
  ReviewCompanyRegistrationBody,
  ReviewCompanyRegistrationParams,
  ReviewCompanyRegistrationResponse,
  UpdateCompanyBody,
  UpdateCompanyParams,
} from "@workspace/api-zod";
import { requireDiscoveryContentSuperAdmin } from "../middlewares/discoveryContentAdmin";
import { sendCompanyReviewEmail } from "../services/company-review-email";
import { onCompanyReviewed } from "../recruitment/access";
import { publicJobCondition } from "../services/job-visibility";

const router: IRouter = Router();
const superAdmin = requireDiscoveryContentSuperAdmin();

router.get("/companies", async (req, res): Promise<void> => {
  const query = ListCompaniesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { search, industry, province, limit = 20, offset = 0 } = query.data;

  const conditions = [];
  if (search) conditions.push(ilike(companiesTable.name, `%${search}%`));
  if (industry) conditions.push(eq(companiesTable.industry, industry));
  if (province) conditions.push(eq(companiesTable.province, province));

  const companies = await db
    .select({
      id: companiesTable.id,
      name: companiesTable.name,
      taxCode: companiesTable.taxCode,
      industry: companiesTable.industry,
      subIndustry: companiesTable.subIndustry,
      province: companiesTable.province,
      address: companiesTable.address,
      website: companiesTable.website,
      logo: companiesTable.logo,
      coverImage: companiesTable.coverImage,
      description: companiesTable.description,
      size: companiesTable.size,
      establishedYear: companiesTable.establishedYear,
      contactName: companiesTable.contactName,
      contactPhone: companiesTable.contactPhone,
      contactEmail: companiesTable.contactEmail,
      status: companiesTable.status,
      createdAt: companiesTable.createdAt,
      openJobCount: sql<number>`(SELECT COUNT(*) FROM jobs WHERE company_id = companies.id AND status = 'active')`,
    })
    .from(companiesTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .limit(limit ?? 20)
    .offset(offset ?? 0)
    .orderBy(companiesTable.isSample, sql`(${companiesTable.logo} is null or ${companiesTable.logo} = '')`, companiesTable.createdAt, companiesTable.id); // real companies first, those with a logo ahead

  res.json(companies.map(c => ({ ...c, openJobCount: Number(c.openJobCount) })));
});

router.get("/companies/meta", async (req, res): Promise<void> => {
  const query = ListCompaniesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }
  const { search, industry, province } = query.data;
  const conditions = [];
  if (search) conditions.push(ilike(companiesTable.name, `%${search}%`));
  if (industry) conditions.push(eq(companiesTable.industry, industry));
  if (province) conditions.push(eq(companiesTable.province, province));

  const [summary] = await db
    .select({ total: count() })
    .from(companiesTable)
    .where(conditions.length > 0 ? and(...conditions) : undefined);
  const industries = await db
    .select({ name: companiesTable.industry, total: count() })
    .from(companiesTable)
    .where(search ? ilike(companiesTable.name, `%${search}%`) : undefined)
    .groupBy(companiesTable.industry)
    .orderBy(sql`count(*) desc`)
    .limit(8);
  const provinces = await db
    .select({ name: companiesTable.province, total: count() })
    .from(companiesTable)
    .where(search ? ilike(companiesTable.name, `%${search}%`) : undefined)
    .groupBy(companiesTable.province)
    .orderBy(sql`count(*) desc`)
    .limit(30);
  // Featured = active profiles that have the most published, unexpired postings right now (counted from stored rows).
  const featured = await db.execute<{ id: number; name: string; industry: string; province: string; logo: string | null; cover_image: string | null; open_postings: number }>(sql`
    select c.id, c.name, c.industry, c.province, c.logo, c.cover_image, count(jp.id)::int as open_postings
    from companies c
    join job_postings jp on jp.company_id = c.id and jp.status = 'published' and jp.deleted_at is null
      and (jp.expires_at is null or jp.expires_at > now())
    where c.status = 'active'
    group by c.id
    order by c.is_sample, open_postings desc, c.name
    limit 8`).then(r => r.rows);

  res.json({
    total: Number(summary?.total ?? 0),
    industries: industries.filter(item => item.name).map(item => ({
      name: item.name,
      total: Number(item.total),
    })),
    provinces: provinces.filter(item => item.name).map(item => ({
      name: item.name,
      total: Number(item.total),
    })),
    featured: featured.map(item => ({
      id: item.id,
      name: item.name,
      industry: item.industry,
      province: item.province,
      logo: item.logo,
      coverImage: item.cover_image,
      openPostings: Number(item.open_postings),
    })),
  });
});

router.post("/companies", async (req, res): Promise<void> => {
  const parsed = CreateCompanyBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [company] = await db.insert(companiesTable).values(parsed.data).returning();
  res.status(201).json({ ...company, openJobCount: 0 });
});

/** Logos copied from recruitment sites. The address carries a version, so a new picture has a new address. */
router.get("/companies/:id/logo", async (req, res): Promise<void> => {
  const id = Number(req.params["id"]);
  const [logo] = Number.isInteger(id) && id > 0 && id < 2 ** 31
    ? await db.select({ data: companyLogosTable.data, contentType: companyLogosTable.contentType }).from(companyLogosTable).where(eq(companyLogosTable.companyId, id)) : [];
  if (!logo) { res.status(404).json({ error: "Không có logo." }); return; }
  res.set({ "Content-Type": logo.contentType, "Cache-Control": "public, max-age=604800", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'" }).send(logo.data);
});

router.get("/companies/:id", async (req, res): Promise<void> => {
  const params = GetCompanyParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  const [company] = await db.select().from(companiesTable).where(eq(companiesTable.id, params.data.id));
  if (!company) {
    res.status(404).json({ error: "Company not found" });
    return;
  }
  const [jobCount] = await db.select({ count: count() }).from(jobsTable).where(and(eq(jobsTable.companyId, params.data.id), publicJobCondition));
  res.json({ ...company, openJobCount: Number(jobCount?.count ?? 0) });
});

router.put("/companies/:id", async (req, res): Promise<void> => {
  const params = UpdateCompanyParams.safeParse(req.params);
  const body = UpdateCompanyBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !params.success ? params.error.message : body.error?.message });
    return;
  }
  const [existing] = await db.select({ status: companiesTable.status })
    .from(companiesTable)
    .where(eq(companiesTable.id, params.data.id));
  if (!existing) {
    res.status(404).json({ error: "Company not found" });
    return;
  }
  if (body.data.status !== undefined && body.data.status !== existing.status) {
    res.status(409).json({ error: "Trạng thái hồ sơ chỉ được thay đổi qua luồng duyệt doanh nghiệp." });
    return;
  }
  const [company] = await db
    .update(companiesTable)
    .set({ ...body.data, updatedAt: new Date() })
    .where(eq(companiesTable.id, params.data.id))
    .returning();
  if (!company) {
    res.status(404).json({ error: "Company not found" });
    return;
  }
  const [jobCount] = await db.select({ count: count() }).from(jobsTable).where(and(eq(jobsTable.companyId, company.id), publicJobCondition));
  res.json({ ...company, openJobCount: Number(jobCount?.count ?? 0) });
});

router.post("/admin/companies/:id/review", superAdmin, async (req, res): Promise<void> => {
  const params = ReviewCompanyRegistrationParams.safeParse(req.params);
  const body = ReviewCompanyRegistrationBody.safeParse(req.body);
  if (!params.success || !body.success) {
    res.status(400).json({ error: !params.success ? params.error.message : body.error?.message });
    return;
  }

  const reason = body.data.reason?.trim() ?? "";
  if (body.data.decision !== "approved" && !reason) {
    res.status(400).json({ error: "Cần ghi lý do khi yêu cầu bổ sung hoặc từ chối hồ sơ." });
    return;
  }

  const status = body.data.decision === "approved"
    ? "active"
    : body.data.decision === "rejected" ? "inactive" : "pending";
  const reviewedAt = new Date();
  const [company] = await db.update(companiesTable).set({
    status,
    reviewDecision: body.data.decision,
    reviewNote: reason || null,
    reviewedAt,
    reviewedBy: getAuth(req).userId ?? null,
    updatedAt: reviewedAt,
  }).where(and(
    eq(companiesTable.id, params.data.id),
    inArray(companiesTable.status, ["pending"]),
  )).returning({
    id: companiesTable.id,
    name: companiesTable.name,
    contactEmail: companiesTable.contactEmail,
    status: companiesTable.status,
    reviewDecision: companiesTable.reviewDecision,
    reviewNote: companiesTable.reviewNote,
    reviewedAt: companiesTable.reviewedAt,
  });

  if (!company) {
    const [exists] = await db.select({ id: companiesTable.id })
      .from(companiesTable)
      .where(eq(companiesTable.id, params.data.id));
    if (!exists) {
      res.status(404).json({ error: "Company not found" });
      return;
    }
    res.status(409).json({ error: "Hồ sơ này không còn ở trạng thái chờ duyệt." });
    return;
  }

  // Recruitment v2: in-app notice to the company admins; approval releases postings waiting on verification.
  await onCompanyReviewed(company.id, body.data.decision, company.reviewNote).catch((err) => req.log?.error({ err }, "onCompanyReviewed failed"));

  const emailDelivery = company.contactEmail
    ? await sendCompanyReviewEmail({
        to: company.contactEmail,
        companyName: company.name,
        decision: body.data.decision,
        reason: company.reviewNote,
      })
    : "skipped";
  const message = emailDelivery === "sent"
    ? "Đã lưu quyết định và gửi email thông báo."
    : emailDelivery === "not_configured"
      ? "Đã lưu quyết định; máy chủ chưa cấu hình SMTP nên email chưa được gửi."
      : emailDelivery === "failed"
        ? "Đã lưu quyết định nhưng không gửi được email; hãy kiểm tra cấu hình SMTP."
        : "Đã lưu quyết định; doanh nghiệp chưa có email liên hệ để nhận thông báo.";

  res.json(ReviewCompanyRegistrationResponse.parse({
    id: company.id,
    status: company.status,
    reviewDecision: company.reviewDecision,
    reviewNote: company.reviewNote,
    reviewedAt: company.reviewedAt?.toISOString() ?? reviewedAt.toISOString(),
    emailDelivery,
    message,
  }));
});

export default router;
