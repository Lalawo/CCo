import { and, desc, eq } from "drizzle-orm";
import { Router, type IRouter, type Request } from "express";
import {
  CreateSchoolEvidenceBody,
  CreateSchoolEvidenceParams,
  CreateSchoolEvidenceResponse,
  CleanupSchoolEvidenceUploadBody,
  CleanupSchoolEvidenceUploadParams,
  DownloadSchoolEvidenceParams,
  ListSchoolEvidenceParams,
  ListSchoolEvidenceResponse,
  RequestSchoolEvidenceUploadUrlBody,
  RequestSchoolEvidenceUploadUrlParams,
  RequestSchoolEvidenceUploadUrlResponse,
} from "@workspace/api-zod";
import {
  auditLogsTable,
  db,
  schoolCampusesTable,
  schoolContactsTable,
  schoolEvidenceDocumentsTable,
  schoolUnitsTable,
  schoolsTable,
} from "@workspace/db";
import { ObjectNotFoundError, ObjectStorageService } from "../lib/objectStorage";
import {
  SCHOOL_EVIDENCE_MAX_FILE_SIZE,
  hasValidSchoolEvidenceSignature,
  isSchoolEvidenceStagingPath,
  isValidSchoolEvidenceSize,
  sanitizeSchoolEvidenceFileName,
  schoolEvidenceContentDisposition,
} from "../lib/schoolEvidenceValidation";
import { requireEducationAccess, type EducationRole } from "../middlewares/educationAccess";

const router: IRouter = Router();
const objectStorage = new ObjectStorageService();
const READ_ROLES: EducationRole[] = [
  "SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN", "ADMISSION_OFFICER", "ACADEMIC_OFFICER", "VIEWER",
];
const WRITE_ROLES: EducationRole[] = ["SCHOOL_ADMIN", "SYSTEM_ADMIN", "SUPER_ADMIN"];
const evidenceSelection = {
  id: schoolEvidenceDocumentsTable.id,
  schoolId: schoolEvidenceDocumentsTable.schoolId,
  entityType: schoolEvidenceDocumentsTable.entityType,
  entityId: schoolEvidenceDocumentsTable.entityId,
  fileName: schoolEvidenceDocumentsTable.fileName,
  contentType: schoolEvidenceDocumentsTable.contentType,
  sizeBytes: schoolEvidenceDocumentsTable.sizeBytes,
  uploadedByUserId: schoolEvidenceDocumentsTable.uploadedByUserId,
  createdAt: schoolEvidenceDocumentsTable.createdAt,
};

router.get("/education/schools/:schoolId/evidence", async (req, res): Promise<void> => {
  const params = ListSchoolEvidenceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!await requireEducationAccess(req, res, params.data.schoolId, READ_ROLES)) return;

  const rows = await db.select(evidenceSelection)
    .from(schoolEvidenceDocumentsTable)
    .where(eq(schoolEvidenceDocumentsTable.schoolId, params.data.schoolId))
    .orderBy(desc(schoolEvidenceDocumentsTable.createdAt));
  res.json(ListSchoolEvidenceResponse.parse(rows));
});

router.post("/education/schools/:schoolId/evidence/upload-url", async (req, res): Promise<void> => {
  const params = RequestSchoolEvidenceUploadUrlParams.safeParse(req.params);
  const body = RequestSchoolEvidenceUploadUrlBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  if (!await requireEducationAccess(req, res, params.data.schoolId, WRITE_ROLES)) return;
  if (!await entityBelongsToSchool(params.data.schoolId, body.data.entityType, body.data.entityId)) {
    res.status(404).json({ error: "Không tìm thấy hồ sơ đích trong trường này." });
    return;
  }

  try {
    const target = await objectStorage.getSchoolEvidenceUploadTarget(params.data.schoolId);
    res.json(RequestSchoolEvidenceUploadUrlResponse.parse(target));
  } catch (error) {
    req.log.error({ err: error, schoolId: params.data.schoolId }, "Could not create school evidence upload URL");
    res.status(500).json({ error: "Không thể tạo đường dẫn tải tài liệu lên." });
  }
});

router.delete("/education/schools/:schoolId/evidence/upload-url", async (req, res): Promise<void> => {
  const params = CleanupSchoolEvidenceUploadParams.safeParse(req.params);
  const body = CleanupSchoolEvidenceUploadBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  if (!await requireEducationAccess(req, res, params.data.schoolId, WRITE_ROLES)) return;

  try {
    await objectStorage.deleteSchoolEvidenceStagingObject(body.data.objectPath, params.data.schoolId);
    res.status(204).end();
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      res.status(400).json({ error: "Đường dẫn tệp tạm không hợp lệ cho trường này." });
      return;
    }
    req.log.error({ err: error, schoolId: params.data.schoolId }, "Could not clean up school evidence staging object");
    res.status(500).json({ error: "Không thể dọn tệp tải lên chưa hoàn tất." });
  }
});

router.post("/education/schools/:schoolId/evidence", async (req, res): Promise<void> => {
  const params = CreateSchoolEvidenceParams.safeParse(req.params);
  const body = CreateSchoolEvidenceBody.safeParse(req.body);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!body.success) {
    res.status(400).json({ error: body.error.message });
    return;
  }
  const auth = await requireEducationAccess(req, res, params.data.schoolId, WRITE_ROLES);
  if (!auth) return;
  if (!await entityBelongsToSchool(params.data.schoolId, body.data.entityType, body.data.entityId)) {
    res.status(404).json({ error: "Không tìm thấy hồ sơ đích trong trường này." });
    return;
  }

  if (!isSchoolEvidenceStagingPath(body.data.objectPath, params.data.schoolId)) {
    res.status(400).json({ error: "Đường dẫn tải lên không hợp lệ cho trường này." });
    return;
  }

  const fileName = sanitizeSchoolEvidenceFileName(body.data.fileName);
  if (!fileName) {
    res.status(400).json({ error: "Tên tài liệu không hợp lệ." });
    return;
  }

  let actualSize = 0;
  try {
    const file = await objectStorage.getPrivateObjectFile(body.data.objectPath);
    const [metadata] = await file.getMetadata();
    actualSize = Number(metadata.size);
    if (!isValidSchoolEvidenceSize(actualSize, body.data.sizeBytes)) {
      await discardStagingObject(req, body.data.objectPath);
      res.status(400).json({ error: `Kích thước tài liệu tải lên không khớp hoặc vượt quá ${SCHOOL_EVIDENCE_MAX_FILE_SIZE / (1024 * 1024)} MB.` });
      return;
    }
    if (metadata.contentType !== body.data.contentType) {
      await discardStagingObject(req, body.data.objectPath);
      res.status(400).json({ error: "Loại tệp thực tế không khớp với thông tin đã chọn." });
      return;
    }
    const [header] = await file.download({ start: 0, end: 7 });
    if (!hasValidSchoolEvidenceSignature(body.data.contentType, header)) {
      await discardStagingObject(req, body.data.objectPath);
      res.status(400).json({ error: "Nội dung tệp không khớp với PDF, JPG hoặc PNG được hỗ trợ." });
      return;
    }
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      res.status(400).json({ error: "Không tìm thấy tệp đã tải lên. Vui lòng tải lại." });
      return;
    }
    req.log.error({ err: error, schoolId: params.data.schoolId }, "Could not verify school evidence upload");
    res.status(500).json({ error: "Không thể xác minh tài liệu đã tải lên." });
    return;
  }

  let finalObjectPath: string | undefined;
  try {
    finalObjectPath = await objectStorage.promoteSchoolEvidenceUpload(body.data.objectPath, params.data.schoolId);
    const saved = await db.transaction(async tx => {
      const [document] = await tx.insert(schoolEvidenceDocumentsTable).values({
        schoolId: params.data.schoolId,
        entityType: body.data.entityType,
        entityId: body.data.entityId,
        fileName,
        objectPath: finalObjectPath!,
        contentType: body.data.contentType,
        sizeBytes: actualSize,
        uploadedByUserId: auth.userId,
      }).returning(evidenceSelection);
      await tx.insert(auditLogsTable).values({
        schoolId: params.data.schoolId,
        actorUserId: auth.userId,
        entityType: "school_evidence",
        entityId: document.id,
        action: "UPLOAD",
        beforeJson: null,
        afterJson: {
          parentEntityType: body.data.entityType,
          parentEntityId: body.data.entityId,
          fileName,
          contentType: body.data.contentType,
          sizeBytes: document.sizeBytes,
        },
      });
      return document;
    });
    res.status(201).json(CreateSchoolEvidenceResponse.parse(saved));
  } catch (error) {
    if (finalObjectPath) {
      await objectStorage.deletePrivateObject(finalObjectPath).catch(cleanupError => {
        req.log.error({ err: cleanupError, schoolId: params.data.schoolId }, "Could not remove unregistered school evidence object");
      });
    }
    req.log.error({ err: error, schoolId: params.data.schoolId }, "Could not register school evidence");
    res.status(500).json({ error: "Không thể lưu thông tin tài liệu. Vui lòng thử tải lại." });
  }
});

router.get("/education/schools/:schoolId/evidence/:documentId/download", async (req, res): Promise<void> => {
  const params = DownloadSchoolEvidenceParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }
  if (!await requireEducationAccess(req, res, params.data.schoolId, READ_ROLES)) return;

  const [document] = await db.select({
    objectPath: schoolEvidenceDocumentsTable.objectPath,
    fileName: schoolEvidenceDocumentsTable.fileName,
    contentType: schoolEvidenceDocumentsTable.contentType,
    sizeBytes: schoolEvidenceDocumentsTable.sizeBytes,
  }).from(schoolEvidenceDocumentsTable).where(and(
    eq(schoolEvidenceDocumentsTable.schoolId, params.data.schoolId),
    eq(schoolEvidenceDocumentsTable.id, params.data.documentId),
  )).limit(1);
  if (!document) {
    res.status(404).json({ error: "Không tìm thấy tài liệu trong trường này." });
    return;
  }

  try {
    const file = await objectStorage.getPrivateObjectFile(document.objectPath);
    res.setHeader("Content-Type", "application/octet-stream");
    res.setHeader("Content-Disposition", schoolEvidenceContentDisposition(document.fileName));
    res.setHeader("Content-Length", String(document.sizeBytes));
    res.setHeader("Cache-Control", "private, no-store");
    res.setHeader("X-Content-Type-Options", "nosniff");
    const stream = file.createReadStream();
    stream.on("error", error => {
      req.log.error({ err: error, schoolId: params.data.schoolId, documentId: params.data.documentId }, "Could not stream school evidence");
      if (res.headersSent) res.destroy(error);
      else res.status(500).json({ error: "Không thể tải tài liệu." });
    });
    stream.pipe(res);
  } catch (error) {
    if (error instanceof ObjectNotFoundError) {
      res.status(404).json({ error: "Không tìm thấy tệp tài liệu." });
      return;
    }
    req.log.error({ err: error, schoolId: params.data.schoolId, documentId: params.data.documentId }, "Could not download school evidence");
    res.status(500).json({ error: "Không thể tải tài liệu." });
  }
});

async function entityBelongsToSchool(
  schoolId: number,
  entityType: "school_profile" | "school_campus" | "school_unit" | "school_contact",
  entityId: string | null,
): Promise<boolean> {
  if (entityType === "school_profile") {
    if (entityId !== null) return false;
    const [school] = await db.select({ id: schoolsTable.id })
      .from(schoolsTable).where(eq(schoolsTable.id, schoolId)).limit(1);
    return Boolean(school);
  }
  if (!entityId) return false;

  if (entityType === "school_campus") {
    const [row] = await db.select({ id: schoolCampusesTable.id }).from(schoolCampusesTable)
      .where(and(eq(schoolCampusesTable.id, entityId), eq(schoolCampusesTable.schoolId, schoolId))).limit(1);
    return Boolean(row);
  }
  if (entityType === "school_unit") {
    const [row] = await db.select({ id: schoolUnitsTable.id }).from(schoolUnitsTable)
      .where(and(eq(schoolUnitsTable.id, entityId), eq(schoolUnitsTable.schoolId, schoolId))).limit(1);
    return Boolean(row);
  }
  const [row] = await db.select({ id: schoolContactsTable.id }).from(schoolContactsTable)
    .where(and(eq(schoolContactsTable.id, entityId), eq(schoolContactsTable.schoolId, schoolId))).limit(1);
  return Boolean(row);
}

async function discardStagingObject(req: Request, objectPath: string) {
  await objectStorage.deletePrivateObject(objectPath).catch(error => {
    req.log.warn({ err: error }, "Could not remove rejected school evidence upload");
  });
}

export default router;
