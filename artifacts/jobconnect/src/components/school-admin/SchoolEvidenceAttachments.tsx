import { useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Download, FileText, LoaderCircle, Paperclip, UploadCloud } from "lucide-react";
import {
  createSchoolEvidence,
  cleanupSchoolEvidenceUpload,
  getDownloadSchoolEvidenceUrl,
  getListSchoolEvidenceQueryKey,
  listSchoolEvidence,
  requestSchoolEvidenceUploadUrl,
  type SchoolEvidence,
  type SchoolEvidenceEntityType,
  type SchoolEvidenceInput,
  type SchoolEvidenceUploadRequest,
} from "@workspace/api-client-react";

type SchoolEvidenceAttachmentsProps = {
  schoolId: number;
  entityType: SchoolEvidenceEntityType;
  entityId: string | null;
  canEdit: boolean;
};

const MAX_FILE_SIZE = 20 * 1024 * 1024;
const acceptedTypes = new Set(["application/pdf", "image/jpeg", "image/png"]);

export default function SchoolEvidenceAttachments({
  schoolId,
  entityType,
  entityId,
  canEdit,
}: SchoolEvidenceAttachmentsProps) {
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");

  const evidence = useQuery({
    queryKey: getListSchoolEvidenceQueryKey(schoolId),
    queryFn: () => listSchoolEvidence(schoolId),
    enabled: schoolId > 0,
  });

  const visibleDocuments = (evidence.data ?? []).filter(document =>
    document.entityType === entityType && document.entityId === entityId,
  );

  const handleSelection = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const contentType = getContentType(file);
    if (!contentType) {
      setError("Chỉ hỗ trợ tệp PDF, JPG hoặc PNG.");
      setNotice("");
      return;
    }
    if (file.size < 1 || file.size > MAX_FILE_SIZE) {
      setError("Tệp phải có dung lượng tối đa 20 MB.");
      setNotice("");
      return;
    }

    setBusy(true);
    setError("");
    setNotice("");
    let stagingPath: string | undefined;

    try {
      const metadata: SchoolEvidenceUploadRequest = {
        entityType,
        entityId,
        fileName: file.name,
        contentType,
        sizeBytes: file.size,
      };
      const target = await requestSchoolEvidenceUploadUrl(schoolId, metadata);
      stagingPath = target.objectPath;
      const upload = await fetch(target.uploadURL, {
        method: "PUT",
        headers: { "Content-Type": contentType },
        body: file,
      });
      if (!upload.ok) throw new Error("Không thể tải tệp lên kho lưu trữ riêng.");

      const input: SchoolEvidenceInput = { ...metadata, objectPath: target.objectPath };
      await createSchoolEvidence(schoolId, input);
      await queryClient.invalidateQueries({ queryKey: getListSchoolEvidenceQueryKey(schoolId) });
      setNotice("Đã tải tài liệu lên và lưu vào hồ sơ trường.");
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Không thể tải tài liệu lên.");
      if (stagingPath) {
        await cleanupSchoolEvidenceUpload(schoolId, { objectPath: stagingPath }).catch(() => undefined);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mt-4 rounded-2xl border border-[#e0e9e7] bg-[#fbfdfc] p-4" aria-label="Tài liệu minh chứng">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 rounded-lg bg-[#e9f3f0] p-2 text-[#176f69]">
            <Paperclip className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <h3 className="text-sm font-semibold text-[#27454c]">Tài liệu minh chứng</h3>
            <p className="mt-1 max-w-xl text-xs leading-5 text-[#71858a]">
              PDF, JPG hoặc PNG · tối đa 20 MB. Tài liệu được lưu riêng và chỉ thành viên có quyền của trường mới tải được.
            </p>
          </div>
        </div>
        {canEdit && (
          <>
            <input
              ref={fileInput}
              className="sr-only"
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
              onChange={event => void handleSelection(event)}
              disabled={busy}
              aria-label="Chọn tài liệu minh chứng"
            />
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              disabled={busy}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#cbded9] bg-white px-3 text-xs font-semibold text-[#176f69] transition hover:border-[#8fb8af] hover:bg-[#f3faf7] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {busy ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <UploadCloud className="h-4 w-4" />}
              {busy ? "Đang tải..." : "Đính kèm"}
            </button>
          </>
        )}
      </div>

      {error && <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">{error}</p>}
      {notice && <p className="mt-3 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800" role="status">{notice}</p>}
      {evidence.isError && (
        <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700" role="alert">
          Không thể tải danh sách tài liệu. Hãy thử tải lại trang.
        </p>
      )}
      {evidence.isLoading ? (
        <p className="mt-4 text-xs text-[#71858a]">Đang tải danh sách tài liệu...</p>
      ) : visibleDocuments.length ? (
        <ul className="mt-3 divide-y divide-[#e6eeeb]">
          {visibleDocuments.map(document => (
            <EvidenceDocumentRow key={document.id} document={document} schoolId={schoolId} />
          ))}
        </ul>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-[#d7e4e0] px-3 py-4 text-center text-xs text-[#849599]">
          Chưa có tài liệu minh chứng cho mục này.
        </p>
      )}
    </section>
  );
}

function EvidenceDocumentRow({ document, schoolId }: { document: SchoolEvidence; schoolId: number }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-1">
      <div className="flex min-w-0 items-center gap-2.5">
        <FileText className="h-4 w-4 shrink-0 text-[#72918a]" aria-hidden="true" />
        <div className="min-w-0">
          <p className="truncate text-xs font-medium text-[#354d54]" title={document.fileName}>{document.fileName}</p>
          <p className="mt-1 text-[11px] text-[#829195]">
            {formatBytes(document.sizeBytes)} · {new Date(document.createdAt).toLocaleDateString("vi-VN")}
          </p>
        </div>
      </div>
      <a
        href={getDownloadSchoolEvidenceUrl(schoolId, document.id)}
        className="inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-[#176f69] hover:bg-[#edf6f3]"
        aria-label={`Tải ${document.fileName}`}
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        Tải xuống
      </a>
    </li>
  );
}

function getContentType(file: File): SchoolEvidenceUploadRequest["contentType"] | null {
  if (acceptedTypes.has(file.type)) return file.type as SchoolEvidenceUploadRequest["contentType"];
  const extension = file.name.toLowerCase().split(".").pop();
  if (extension === "pdf") return "application/pdf";
  if (extension === "jpg" || extension === "jpeg") return "image/jpeg";
  if (extension === "png") return "image/png";
  return null;
}

function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(0)} KB`;
  return `${(value / (1024 * 1024)).toFixed(1)} MB`;
}

