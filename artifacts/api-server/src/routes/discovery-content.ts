import { getAuth } from "@clerk/express";
import { Router, type IRouter, type Response } from "express";
import {
  AutoReviewAdminDiscoveryContentBody,
  AutoReviewAdminDiscoveryContentParams,
  AutoReviewAdminDiscoveryContentResponse,
  CreateSchoolAdmissionNewsBody,
  CreateSchoolAdmissionNewsParams,
  CreateSchoolAdmissionNewsResponse,
  DeleteSchoolAdmissionNewsParams,
  DeleteSchoolAdmissionNewsQueryParams,
  CreateAdminDiscoveryContentBody,
  ListSchoolAdmissionNewsParams,
  ListSchoolAdmissionNewsResponse,
  CreateAdminDiscoveryContentResponse,
  DeleteAdminDiscoveryContentParams,
  DeleteAdminDiscoveryContentQueryParams,
  GetAdminDiscoveryContentHistoryParams,
  GetAdminDiscoveryContentHistoryResponse,
  ListAdminDiscoveryContentResponse,
  ListPublishedDiscoveryContentResponse,
  ReviewAdminDiscoveryContentBody,
  ReviewAdminDiscoveryContentParams,
  ReviewAdminDiscoveryContentResponse,
  SetAdminDiscoveryContentPublicationBody,
  SetAdminDiscoveryContentPublicationParams,
  SetAdminDiscoveryContentPublicationResponse,
  UpdateSchoolAdmissionNewsBody,
  UpdateSchoolAdmissionNewsParams,
  UpdateSchoolAdmissionNewsResponse,
  UpdateAdminDiscoveryContentBody,
  UpdateAdminDiscoveryContentParams,
  UpdateAdminDiscoveryContentResponse,
} from "@workspace/api-zod";
import { requireDiscoveryContentSuperAdmin } from "../middlewares/discoveryContentAdmin";
import { requireEducationAccess } from "../middlewares/educationAccess";
import {
  autoReviewSchoolAdmissionNews,
  createDiscoveryContent,
  createSchoolAdmissionNews,
  DiscoveryContentConflictError,
  DiscoveryContentNotFoundError,
  getDiscoveryContentHistory,
  listAdminDiscoveryContent,
  listPublicDiscoveryContent,
  listSchoolAdmissionNews,
  reviewDiscoveryContent,
  setDiscoveryContentPublication,
  softDeleteDiscoveryContent,
  softDeleteSchoolAdmissionNews,
  updateSchoolAdmissionNews,
  updateDiscoveryContent,
} from "../services/discovery-content";
import {
  DiscoveryContentValidationError,
  discoveryContentInputSchema,
  discoveryContentAutoReviewSchema,
  discoveryContentPublicationSchema,
  discoveryContentReviewSchema,
  discoveryContentUpdateSchema,
  schoolAdmissionNewsInputSchema,
  schoolAdmissionNewsUpdateSchema,
} from "../services/discovery-content-validation";

const router: IRouter = Router();

router.use((_req, res, next) => {
  res.setHeader("Cache-Control", "no-store");
  next();
});
router.use("/admin/discovery-content", requireDiscoveryContentSuperAdmin());

function invalid(res: Response, message: string): void {
  res.status(400).json({ error: message });
}

function reportServiceError(error: unknown, res: Response): boolean {
  if (error instanceof DiscoveryContentNotFoundError) {
    res.status(404).json({ error: error.message });
    return true;
  }
  if (error instanceof DiscoveryContentConflictError) {
    res.status(409).json({ error: error.message });
    return true;
  }
  if (error instanceof DiscoveryContentValidationError) {
    res.status(400).json({ error: error.message });
    return true;
  }
  return false;
}

router.get("/discovery-content", async (_req, res): Promise<void> => {
  const payload = ListPublishedDiscoveryContentResponse.parse({
    records: await listPublicDiscoveryContent(),
  });
  res.json(payload);
});

router.get("/admin/discovery-content", async (_req, res): Promise<void> => {
  const payload = ListAdminDiscoveryContentResponse.parse({
    records: await listAdminDiscoveryContent(),
  });
  res.json(payload);
});

router.get("/schools/:schoolId/admission-news", async (req, res): Promise<void> => {
  const params = ListSchoolAdmissionNewsParams.safeParse(req.params);
  if (!params.success) {
    invalid(res, params.error.message);
    return;
  }
  const auth = await requireEducationAccess(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "ADMISSION_OFFICER"]);
  if (!auth) return;
  const payload = ListSchoolAdmissionNewsResponse.parse({
    records: await listSchoolAdmissionNews(params.data.schoolId),
  });
  res.json(payload);
});

router.post("/schools/:schoolId/admission-news", async (req, res): Promise<void> => {
  const params = CreateSchoolAdmissionNewsParams.safeParse(req.params);
  const parsed = schoolAdmissionNewsInputSchema.safeParse(req.body);
  if (!params.success || !parsed.success || !CreateSchoolAdmissionNewsBody.safeParse(parsed.data).success) {
    invalid(res, !params.success ? params.error.message :
      !parsed.success ? parsed.error.message : "Request body violates the school admissions news contract.");
    return;
  }
  const auth = await requireEducationAccess(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "ADMISSION_OFFICER"]);
  if (!auth) return;
  try {
    const record = await createSchoolAdmissionNews(params.data.schoolId, parsed.data, auth.userId);
    res.status(201).json(CreateSchoolAdmissionNewsResponse.parse(record));
  } catch (error) {
    if (!reportServiceError(error, res)) throw error;
  }
});

router.post("/admin/discovery-content", async (req, res): Promise<void> => {
  const parsed = discoveryContentInputSchema.safeParse(req.body);
  if (!parsed.success || !CreateAdminDiscoveryContentBody.safeParse(parsed.data).success) {
    invalid(res, parsed.success ? "Request body violates the CMS contract." : parsed.error.message);
    return;
  }
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Cần đăng nhập bằng phiên Clerk hợp lệ." });
    return;
  }
  try {
    const record = await createDiscoveryContent(parsed.data, userId);
    res.status(201).json(CreateAdminDiscoveryContentResponse.parse(record));
  } catch (error) {
    if (!reportServiceError(error, res)) throw error;
  }
});

router.post("/admin/discovery-content/:id/auto-review", async (req, res): Promise<void> => {
  const params = AutoReviewAdminDiscoveryContentParams.safeParse(req.params);
  const parsed = discoveryContentAutoReviewSchema.safeParse(req.body);
  if (!params.success || !parsed.success ||
    !AutoReviewAdminDiscoveryContentBody.safeParse(parsed.data).success) {
    invalid(res, !params.success ? params.error.message :
      !parsed.success ? parsed.error.message : "Request body violates the automatic-review contract.");
    return;
  }
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Cần đăng nhập bằng phiên Clerk hợp lệ." });
    return;
  }
  try {
    const response = await autoReviewSchoolAdmissionNews(params.data.id, parsed.data.expectedVersion, userId);
    res.json(AutoReviewAdminDiscoveryContentResponse.parse(response));
  } catch (error) {
    if (!reportServiceError(error, res)) throw error;
  }
});

router.put("/admin/discovery-content/:id", async (req, res): Promise<void> => {
  const params = UpdateAdminDiscoveryContentParams.safeParse(req.params);
  const parsed = discoveryContentUpdateSchema.safeParse(req.body);
  if (!params.success || !parsed.success || !UpdateAdminDiscoveryContentBody.safeParse(parsed.data).success) {
    invalid(res, !params.success ? params.error.message :
      !parsed.success ? parsed.error.message : "Request body violates the CMS contract.");
    return;
  }
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Cần đăng nhập bằng phiên Clerk hợp lệ." });
    return;
  }
  try {
    const record = await updateDiscoveryContent(params.data.id, parsed.data, userId);
    res.json(UpdateAdminDiscoveryContentResponse.parse(record));
  } catch (error) {
    if (!reportServiceError(error, res)) throw error;
  }
});

router.put("/schools/:schoolId/admission-news/:id", async (req, res): Promise<void> => {
  const params = UpdateSchoolAdmissionNewsParams.safeParse(req.params);
  const parsed = schoolAdmissionNewsUpdateSchema.safeParse(req.body);
  if (!params.success || !parsed.success || !UpdateSchoolAdmissionNewsBody.safeParse(parsed.data).success) {
    invalid(res, !params.success ? params.error.message :
      !parsed.success ? parsed.error.message : "Request body violates the school admissions news contract.");
    return;
  }
  const auth = await requireEducationAccess(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "ADMISSION_OFFICER"]);
  if (!auth) return;
  try {
    const record = await updateSchoolAdmissionNews(
      params.data.schoolId,
      params.data.id,
      parsed.data,
      auth.userId,
    );
    res.json(UpdateSchoolAdmissionNewsResponse.parse(record));
  } catch (error) {
    if (!reportServiceError(error, res)) throw error;
  }
});

router.delete("/schools/:schoolId/admission-news/:id", async (req, res): Promise<void> => {
  const params = DeleteSchoolAdmissionNewsParams.safeParse(req.params);
  const query = DeleteSchoolAdmissionNewsQueryParams.safeParse(req.query);
  if (!params.success || !query.success) {
    invalid(res, !params.success ? params.error.message : query.error?.message ?? "Invalid expectedVersion.");
    return;
  }
  const auth = await requireEducationAccess(req, res, params.data.schoolId, ["SCHOOL_ADMIN", "ADMISSION_OFFICER"]);
  if (!auth) return;
  try {
    await softDeleteSchoolAdmissionNews(
      params.data.schoolId,
      params.data.id,
      query.data.expectedVersion,
      auth.userId,
    );
    res.sendStatus(204);
  } catch (error) {
    if (!reportServiceError(error, res)) throw error;
  }
});

router.post("/admin/discovery-content/:id/publication", async (req, res): Promise<void> => {
  const params = SetAdminDiscoveryContentPublicationParams.safeParse(req.params);
  const parsed = discoveryContentPublicationSchema.safeParse(req.body);
  if (!params.success || !parsed.success || !SetAdminDiscoveryContentPublicationBody.safeParse(parsed.data).success) {
    invalid(res, !params.success ? params.error.message :
      !parsed.success ? parsed.error.message : "Request body violates the CMS contract.");
    return;
  }
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Cần đăng nhập bằng phiên Clerk hợp lệ." });
    return;
  }
  try {
    const record = await setDiscoveryContentPublication(params.data.id, parsed.data, userId);
    res.json(SetAdminDiscoveryContentPublicationResponse.parse(record));
  } catch (error) {
    if (!reportServiceError(error, res)) throw error;
  }
});

router.post("/admin/discovery-content/:id/review", async (req, res): Promise<void> => {
  const params = ReviewAdminDiscoveryContentParams.safeParse(req.params);
  const parsed = discoveryContentReviewSchema.safeParse(req.body);
  if (!params.success || !parsed.success || !ReviewAdminDiscoveryContentBody.safeParse(parsed.data).success) {
    invalid(res, !params.success ? params.error.message :
      !parsed.success ? parsed.error.message : "Request body violates the CMS contract.");
    return;
  }
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Cần đăng nhập bằng phiên Clerk hợp lệ." });
    return;
  }
  try {
    const record = await reviewDiscoveryContent(params.data.id, parsed.data, userId);
    res.json(ReviewAdminDiscoveryContentResponse.parse(record));
  } catch (error) {
    if (!reportServiceError(error, res)) throw error;
  }
});

router.delete("/admin/discovery-content/:id", async (req, res): Promise<void> => {
  const params = DeleteAdminDiscoveryContentParams.safeParse(req.params);
  const query = DeleteAdminDiscoveryContentQueryParams.safeParse(req.query);
  if (!params.success || !query.success) {
    invalid(res, !params.success ? params.error.message : query.error?.message ?? "Invalid expectedVersion.");
    return;
  }
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Cần đăng nhập bằng phiên Clerk hợp lệ." });
    return;
  }
  try {
    await softDeleteDiscoveryContent(params.data.id, query.data.expectedVersion, userId);
    res.sendStatus(204);
  } catch (error) {
    if (!reportServiceError(error, res)) throw error;
  }
});

router.get("/admin/discovery-content/:id/history", async (req, res): Promise<void> => {
  const params = GetAdminDiscoveryContentHistoryParams.safeParse(req.params);
  if (!params.success) {
    invalid(res, params.error.message);
    return;
  }
  const history = await getDiscoveryContentHistory(params.data.id).catch(error => {
    if (reportServiceError(error, res)) return null;
    throw error;
  });
  if (history === null) return;
  res.json(GetAdminDiscoveryContentHistoryResponse.parse({ history }));
});

export default router;