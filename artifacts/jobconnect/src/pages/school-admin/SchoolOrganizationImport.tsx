import { Fragment, useMemo, useRef, useState } from "react";
import {
  importSchoolOrganizationRecords,
  previewSchoolOrganizationImport,
  type SchoolCampus,
  type SchoolOrganizationImportPreview,
  type SchoolOrganizationImportRow,
  type SchoolOrganizationImportRowError,
  type SchoolOrganizationImportResult,
  type SchoolUnit,
} from "@workspace/api-client-react";
import { AlertCircle, Download, FileSpreadsheet, Trash2, Upload } from "lucide-react";
import {
  downloadOrganizationImportTemplate,
  MAX_ORGANIZATION_IMPORT_FILE_BYTES,
  MAX_ORGANIZATION_IMPORT_ROWS,
  parseOrganizationWorkbook,
  validateOrganizationImportRows,
} from "./organization-import-utils";

type SchoolOrganizationImportProps = {
  schoolId: number;
  campuses: SchoolCampus[];
  units: SchoolUnit[];
  onImported: (result: SchoolOrganizationImportResult) => void;
};

const compactInputClass = "min-w-32 rounded-lg border border-[#dbe5e6] bg-white px-2.5 py-2 text-xs text-[#344b56] outline-none focus:border-[#57958b] focus:ring-2 focus:ring-[#167d78]/15";
const compactSelectClass = `${compactInputClass} min-w-36`;

function rowKey(row: Pick<SchoolOrganizationImportRow, "kind" | "rowNumber">) {
  return `${row.kind}:${row.rowNumber}`;
}

function valueAt(row: SchoolOrganizationImportRow, field: string) {
  const value = row.data[field];
  return value == null ? "" : String(value);
}

function errorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return "Không thể hoàn tất thao tác nhập.";
}

function validationRowsFromError(error: unknown): SchoolOrganizationImportRowError[] | null {
  if (!error || typeof error !== "object") return null;
  const data = (error as { data?: unknown }).data;
  if (!data || typeof data !== "object" || !Array.isArray((data as { rows?: unknown }).rows)) return null;
  return (data as { rows: SchoolOrganizationImportRowError[] }).rows;
}

export default function SchoolOrganizationImport({
  schoolId,
  campuses,
  units,
  onImported,
}: SchoolOrganizationImportProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<SchoolOrganizationImportRow[]>([]);
  const [fileName, setFileName] = useState("");
  const [serverPreview, setServerPreview] = useState<SchoolOrganizationImportPreview | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<"template" | "preview" | "commit" | null>(null);

  const localErrors = useMemo(
    () => validateOrganizationImportRows(rows, campuses, units),
    [rows, campuses, units],
  );
  const serverErrors = useMemo(() => {
    const result = new Map<string, string[]>();
    for (const row of serverPreview?.rows ?? []) {
      if (!row.errors.length) continue;
      result.set(rowKey(row), row.errors);
    }
    return result;
  }, [serverPreview]);
  const localErrorCount = localErrors.size;
  const allRowCount = rows.length;
  const campusRows = rows.filter(row => row.kind === "campus");
  const unitRows = rows.filter(row => row.kind === "unit");
  const serverPreviewIsCurrent = serverPreview !== null;
  const canCommit = serverPreviewIsCurrent
    && serverPreview.errorCount === 0
    && localErrorCount === 0
    && rows.length > 0
    && busy === null;

  const resetServerPreview = () => {
    setServerPreview(null);
    setError("");
    setNotice("");
  };

  const selectFile = async (file?: File) => {
    if (!file) return;
    setError("");
    setNotice("");
    setServerPreview(null);
    if (!file.name.toLocaleLowerCase("vi-VN").endsWith(".xlsx")) {
      setRows([]);
      setFileName("");
      setError("Chỉ nhận tệp Excel .xlsx. Hãy tải biểu mẫu bên dưới để dùng đúng cấu trúc hai trang tính.");
      return;
    }
    if (file.size > MAX_ORGANIZATION_IMPORT_FILE_BYTES) {
      setRows([]);
      setFileName("");
      setError("Tệp vượt quá giới hạn 5 MB.");
      return;
    }
    try {
      const parsedRows = await parseOrganizationWorkbook(await file.arrayBuffer());
      if (parsedRows.length > MAX_ORGANIZATION_IMPORT_ROWS) {
        throw new Error(`Chỉ hỗ trợ tối đa ${MAX_ORGANIZATION_IMPORT_ROWS} dòng trong một lần nhập.`);
      }
      setRows(parsedRows);
      setFileName(file.name);
    } catch (parseError) {
      setRows([]);
      setFileName("");
      setError(errorMessage(parseError));
    }
  };

  const updateRow = (target: SchoolOrganizationImportRow, field: string, value: string) => {
    setRows(current => current.map(row =>
      rowKey(row) === rowKey(target) ? { ...row, data: { ...row.data, [field]: value || null } } : row,
    ));
    resetServerPreview();
  };

  const removeRow = (target: SchoolOrganizationImportRow) => {
    setRows(current => current.filter(row => rowKey(row) !== rowKey(target)));
    resetServerPreview();
  };

  const checkRows = async () => {
    if (!rows.length) return;
    setBusy("preview");
    setError("");
    setNotice("");
    try {
      const preview = await previewSchoolOrganizationImport(schoolId, { rows });
      setServerPreview(preview);
    } catch (previewError) {
      const invalidRows = validationRowsFromError(previewError);
      if (invalidRows) {
        setServerPreview({
          rows: invalidRows,
          validCount: Math.max(0, rows.length - invalidRows.length),
          errorCount: invalidRows.length,
        });
      }
      setError(errorMessage(previewError));
    } finally {
      setBusy(null);
    }
  };

  const commitRows = async () => {
    if (!canCommit) return;
    setBusy("commit");
    setError("");
    setNotice("");
    try {
      const result = await importSchoolOrganizationRecords(schoolId, { rows });
      setRows([]);
      setFileName("");
      setServerPreview(null);
      setNotice(`Đã nhập ${result.campusCount} cơ sở và ${result.unitCount} đơn vị. Lịch sử thay đổi đã được ghi lại.`);
      onImported(result);
    } catch (commitError) {
      const invalidRows = validationRowsFromError(commitError);
      if (invalidRows) {
        setServerPreview({
          rows: invalidRows,
          validCount: Math.max(0, rows.length - invalidRows.length),
          errorCount: invalidRows.length,
        });
      }
      setError(errorMessage(commitError));
    } finally {
      setBusy(null);
    }
  };

  const downloadTemplate = async () => {
    setBusy("template");
    setError("");
    try {
      await downloadOrganizationImportTemplate();
    } catch (templateError) {
      setError(errorMessage(templateError));
    } finally {
      setBusy(null);
    }
  };

  const renderRowErrors = (row: SchoolOrganizationImportRow) => {
    const messages = [...new Set([
      ...(localErrors.get(rowKey(row)) ?? []),
      ...(serverErrors.get(rowKey(row)) ?? []),
    ])];
    return messages.length ? (
      <ul className="space-y-1 text-xs text-rose-700">
        {messages.map((message, index) => <li key={`${rowKey(row)}:${index}`}>• {message}</li>)}
      </ul>
    ) : null;
  };

  const renderTextInput = (row: SchoolOrganizationImportRow, field: string, label: string, placeholder = "") => (
    <input
      aria-label={`${label}, dòng ${row.rowNumber}`}
      className={compactInputClass}
      value={valueAt(row, field)}
      placeholder={placeholder}
      disabled={busy !== null}
      onChange={event => updateRow(row, field, event.target.value)}
    />
  );

  const renderVerificationSelect = (row: SchoolOrganizationImportRow) => (
    <select
      aria-label={`Trạng thái xác minh, dòng ${row.rowNumber}`}
      className={compactSelectClass}
      value={valueAt(row, "verificationStatus")}
      disabled={busy !== null}
      onChange={event => updateRow(row, "verificationStatus", event.target.value)}
    >
      <option value="unverified">Chưa xác minh</option>
      <option value="needs_review">Cần rà soát</option>
      <option value="verified">Đã xác minh</option>
    </select>
  );

  const renderTable = (kind: "campus" | "unit", collection: SchoolOrganizationImportRow[]) => {
    const headers = kind === "campus"
      ? ["Tên cơ sở", "Mã", "Tỉnh/thành phố", "Địa chỉ", "Điện thoại", "Website", "Nguồn tham chiếu", "Xác minh"]
      : ["Mã đơn vị", "Tên đơn vị", "Loại", "Trạng thái", "Hiệu lực từ", "Hiệu lực đến", "Nguồn tham chiếu", "Xác minh"];
    if (!collection.length) return null;

    return (
      <section className="mt-4" aria-label={kind === "campus" ? "Xem trước cơ sở" : "Xem trước đơn vị"}>
        <div className="mb-2 flex items-center justify-between">
          <h4 className="text-sm font-semibold text-[#304b53]">
            {kind === "campus" ? "Cơ sở" : "Đơn vị"} · {collection.length} dòng
          </h4>
        </div>
        <div className="max-h-[420px] overflow-auto rounded-xl border border-[#dfe8e6]">
          <table className="min-w-[1250px] border-collapse text-left">
            <thead className="sticky top-0 z-10 bg-[#f2f7f5] text-[11px] uppercase tracking-wide text-[#62777a]">
              <tr>
                <th className="px-3 py-2">Dòng</th>
                {headers.map(header => <th key={header} className="px-2 py-2">{header}</th>)}
                <th className="px-3 py-2"><span className="sr-only">Thao tác</span></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1ef]">
              {collection.map(row => (
                <Fragment key={rowKey(row)}>
                  <tr data-testid={`organization-import-row-${row.kind}-${row.rowNumber}`}>
                    <td className="px-3 py-2 align-top text-xs font-semibold text-[#677b7e]">{row.rowNumber}</td>
                    {kind === "campus" ? (
                      <>
                        <td className="px-2 py-2">{renderTextInput(row, "name", "Tên cơ sở")}</td>
                        <td className="px-2 py-2">{renderTextInput(row, "code", "Mã cơ sở", "Không bắt buộc")}</td>
                        <td className="px-2 py-2">{renderTextInput(row, "province", "Tỉnh/thành phố")}</td>
                        <td className="px-2 py-2">{renderTextInput(row, "address", "Địa chỉ")}</td>
                        <td className="px-2 py-2">{renderTextInput(row, "phone", "Điện thoại")}</td>
                        <td className="px-2 py-2">{renderTextInput(row, "website", "Website")}</td>
                        <td className="px-2 py-2">{renderTextInput(row, "sourceReference", "Nguồn tham chiếu")}</td>
                      </>
                    ) : (
                      <>
                        <td className="px-2 py-2">{renderTextInput(row, "unitCode", "Mã đơn vị")}</td>
                        <td className="px-2 py-2">{renderTextInput(row, "unitName", "Tên đơn vị")}</td>
                        <td className="px-2 py-2">{renderTextInput(row, "unitType", "Loại đơn vị")}</td>
                        <td className="px-2 py-2">
                          <select
                            aria-label={`Trạng thái hoạt động, dòng ${row.rowNumber}`}
                            className={compactSelectClass}
                            value={valueAt(row, "status")}
                            disabled={busy !== null}
                            onChange={event => updateRow(row, "status", event.target.value)}
                          >
                            <option value="active">Đang hoạt động</option>
                            <option value="inactive">Ngừng hoạt động</option>
                          </select>
                        </td>
                        <td className="px-2 py-2">{renderTextInput(row, "effectiveFrom", "Ngày hiệu lực từ", "YYYY-MM-DD")}</td>
                        <td className="px-2 py-2">{renderTextInput(row, "effectiveTo", "Ngày hiệu lực đến", "YYYY-MM-DD")}</td>
                        <td className="px-2 py-2">{renderTextInput(row, "sourceReference", "Nguồn tham chiếu")}</td>
                      </>
                    )}
                    <td className="px-2 py-2">{renderVerificationSelect(row)}</td>
                    <td className="px-3 py-2">
                      <button
                        type="button"
                        aria-label={`Xóa dòng ${row.rowNumber}`}
                        disabled={busy !== null}
                        onClick={() => removeRow(row)}
                        className="rounded-lg p-2 text-[#738589] hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </td>
                  </tr>
                  {(localErrors.has(rowKey(row)) || serverErrors.has(rowKey(row))) && (
                    <tr>
                      <td colSpan={headers.length + 2} className="px-3 pb-3 pt-0">{renderRowErrors(row)}</td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    );
  };

  return (
    <section className="rounded-2xl border border-[#dfe8e6] bg-white p-5 shadow-[0_8px_24px_rgba(28,65,67,0.035)] md:p-6" data-testid="school-organization-import">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="rounded-xl bg-[#edf6f3] p-2.5 text-[#317d73]"><FileSpreadsheet className="h-5 w-5" aria-hidden="true" /></div>
          <div>
            <h3 className="font-display text-lg font-bold text-[#203c45]">Nhập nhiều cơ sở và đơn vị</h3>
            <p className="mt-1 max-w-2xl text-sm text-[#788a8e]">
              Tải biểu mẫu, điền hai trang tính rồi xem trước. Dòng chưa hợp lệ hoặc trùng mã sẽ được giữ lại để sửa trước khi lưu.
            </p>
          </div>
        </div>
        <button type="button" onClick={() => void downloadTemplate()} disabled={busy !== null} className="inline-flex h-10 items-center gap-2 rounded-xl border border-[#dbe5e6] px-3.5 text-sm font-semibold text-[#27746d] hover:bg-[#f5faf8] disabled:opacity-50">
          <Download className="h-4 w-4" aria-hidden="true" />{busy === "template" ? "Đang tạo mẫu…" : "Tải biểu mẫu Excel"}
        </button>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          className="sr-only"
          aria-label="Chọn bảng tính cơ sở và đơn vị"
          data-testid="input-organization-import-file"
          onChange={event => {
            void selectFile(event.currentTarget.files?.[0]);
            event.currentTarget.value = "";
          }}
        />
        <button type="button" onClick={() => fileInputRef.current?.click()} disabled={busy !== null} className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#176f69] px-4 text-sm font-semibold text-white hover:bg-[#125c57] disabled:opacity-50">
          <Upload className="h-4 w-4" aria-hidden="true" />Chọn tệp .xlsx
        </button>
        <p className="text-xs text-[#788a8e]">Tối đa 5 MB · {MAX_ORGANIZATION_IMPORT_ROWS} dòng · hai trang tính: Cơ sở và Đơn vị</p>
        {fileName && <p className="text-xs font-semibold text-[#27746d]" data-testid="text-organization-import-file">{fileName}</p>}
      </div>

      {error && <div className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800" role="alert" data-testid="status-organization-import-error">
        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{error}
      </div>}
      {notice && <p className="mt-4 rounded-xl border border-[#cfe3df] bg-[#edf6f3] px-4 py-3 text-sm text-[#27746d]" role="status" data-testid="status-organization-import-success">{notice}</p>}

      {rows.length > 0 && <>
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#f7faf9] p-3">
          <p className="text-sm font-semibold text-[#304b53]">
            {allRowCount} dòng · {campusRows.length} cơ sở · {unitRows.length} đơn vị
            {localErrorCount > 0 && <span className="ml-2 text-rose-700">· {localErrorCount} dòng cần sửa</span>}
          </p>
          <div className="flex flex-wrap gap-2">
            <button type="button" onClick={() => void checkRows()} disabled={busy !== null} className="inline-flex h-9 items-center gap-2 rounded-lg border border-[#dbe5e6] bg-white px-3 text-xs font-semibold text-[#27746d] hover:bg-[#f5faf8] disabled:opacity-50" data-testid="button-preview-organization-import">
              {busy === "preview" ? "Đang kiểm tra…" : "Kiểm tra dữ liệu"}
            </button>
            <button type="button" onClick={() => void commitRows()} disabled={!canCommit} className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#176f69] px-3 text-xs font-semibold text-white hover:bg-[#125c57] disabled:cursor-not-allowed disabled:opacity-40" data-testid="button-commit-organization-import">
              {busy === "commit" ? "Đang lưu…" : `Nhập ${allRowCount} dòng`}
            </button>
          </div>
        </div>
        {serverPreview && <p className={`mt-3 text-xs font-semibold ${serverPreview.errorCount ? "text-rose-700" : "text-emerald-700"}`} role="status" data-testid="status-organization-import-preview">
          {serverPreview.validCount} hợp lệ · {serverPreview.errorCount} lỗi từ hệ thống. Sửa dòng nào thì cần kiểm tra lại trước khi nhập.
        </p>}
        {renderTable("campus", campusRows)}
        {renderTable("unit", unitRows)}
      </>}
    </section>
  );
}
