import { randomUUID } from "node:crypto";
import { File, Storage } from "@google-cloud/storage";
import { isSchoolEvidenceStagingPath } from "./schoolEvidenceValidation";

const REPLIT_SIDECAR_ENDPOINT = "http://127.0.0.1:1106";

const objectStorageClient = new Storage({
  credentials: {
    audience: "replit",
    subject_token_type: "access_token",
    token_url: `${REPLIT_SIDECAR_ENDPOINT}/token`,
    type: "external_account",
    credential_source: {
      url: `${REPLIT_SIDECAR_ENDPOINT}/credential`,
      format: {
        type: "json",
        subject_token_field_name: "access_token",
      },
    },
    universe_domain: "googleapis.com",
  },
  projectId: "",
});

export class ObjectNotFoundError extends Error {
  constructor() {
    super("Object not found");
    this.name = "ObjectNotFoundError";
  }
}

export class ObjectStorageService {
  async deleteSchoolEvidenceStagingObject(objectPath: string, schoolId: number): Promise<void> {
    if (!isSchoolEvidenceStagingPath(objectPath, schoolId)) throw new ObjectNotFoundError();
    const relativePath = objectPath.slice("/objects/".length);
    const { bucketName, objectName } = parseObjectPath(`${getPrivateObjectDir()}/${relativePath}`);
    await objectStorageClient.bucket(bucketName).file(objectName).delete({ ignoreNotFound: true });
  }

  async getSchoolEvidenceUploadTarget(schoolId: number): Promise<{ uploadURL: string; objectPath: string }> {
    if (!Number.isSafeInteger(schoolId) || schoolId <= 0) {
      throw new Error("Invalid school ID.");
    }

    const relativePath = `school-evidence-staging/${schoolId}/${randomUUID()}`;
    const { bucketName, objectName } = parseObjectPath(`${getPrivateObjectDir()}/${relativePath}`);
    const uploadURL = await signObjectURL({ bucketName, objectName, method: "PUT", ttlSec: 900 });

    return { uploadURL, objectPath: `/objects/${relativePath}` };
  }

  async getPrivateObjectFile(objectPath: string): Promise<File> {
    const relativePath = objectPath.startsWith("/objects/") ? objectPath.slice("/objects/".length) : "";
    if (!relativePath || !/^[a-zA-Z0-9/_-]+$/.test(relativePath) || relativePath.split("/").includes("..")) {
      throw new ObjectNotFoundError();
    }

    const { bucketName, objectName } = parseObjectPath(`${getPrivateObjectDir()}/${relativePath}`);
    const file = objectStorageClient.bucket(bucketName).file(objectName);
    const [exists] = await file.exists();
    if (!exists) throw new ObjectNotFoundError();
    return file;
  }

  async promoteSchoolEvidenceUpload(stagingPath: string, schoolId: number): Promise<string> {
    const expectedPrefix = `/objects/school-evidence-staging/${schoolId}/`;
    if (!stagingPath.startsWith(expectedPrefix)) throw new ObjectNotFoundError();

    const source = await this.getPrivateObjectFile(stagingPath);
    const relativePath = `school-evidence/${schoolId}/${randomUUID()}`;
    const { bucketName, objectName } = parseObjectPath(`${getPrivateObjectDir()}/${relativePath}`);
    const destination = objectStorageClient.bucket(bucketName).file(objectName);

    await source.copy(destination);
    await source.delete({ ignoreNotFound: true });
    return `/objects/${relativePath}`;
  }

  async deletePrivateObject(objectPath: string): Promise<void> {
    const file = await this.getPrivateObjectFile(objectPath);
    await file.delete({ ignoreNotFound: true });
  }
}

function getPrivateObjectDir(): string {
  const value = process.env.PRIVATE_OBJECT_DIR?.trim().replace(/\/+$/, "");
  if (!value) throw new Error("Private App Storage is not configured.");
  return value;
}

function parseObjectPath(path: string): { bucketName: string; objectName: string } {
  const normalized = path.startsWith("/") ? path : `/${path}`;
  const parts = normalized.split("/");
  if (parts.length < 3 || !parts[1] || !parts.slice(2).join("/")) {
    throw new Error("Invalid private object path.");
  }
  return { bucketName: parts[1], objectName: parts.slice(2).join("/") };
}

async function signObjectURL({
  bucketName,
  objectName,
  method,
  ttlSec,
}: {
  bucketName: string;
  objectName: string;
  method: "PUT";
  ttlSec: number;
}): Promise<string> {
  const response = await fetch(`${REPLIT_SIDECAR_ENDPOINT}/object-storage/signed-object-url`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      bucket_name: bucketName,
      object_name: objectName,
      method,
      expires_at: new Date(Date.now() + ttlSec * 1000).toISOString(),
    }),
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Failed to sign object URL (${response.status}).`);

  const data = await response.json() as { signed_url?: unknown };
  if (typeof data.signed_url !== "string" || !data.signed_url.startsWith("https://")) {
    throw new Error("Storage did not return a valid signed URL.");
  }
  return data.signed_url;
}
