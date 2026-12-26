import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "wouter";
import AdmissionsDemoInbox from "@/components/AdmissionsDemoInbox";
import { admissionsDemoUniversities } from "@/data/admissions-demo";
import { useForm } from "react-hook-form";
import { getListSchoolsQueryKey, useListSchools } from "@workspace/api-client-react";
import { useJobIndustries, type JobIndustry } from "@/hooks/use-job-industries";
import {
  DESIGN_CONTENT_KINDS,
  type AutoReviewReport,
  discoveryErrorMessage,
  type DesignContentHistoryEntry,
  type DesignContentInput,
  type DesignContentKind,
  type DesignContentRecord,
  type DesignContentReviewInput,
  safeContentUrl,
  useDesignContent,
} from "@/lib/design-content";
import {
  canShowPreviewDialog,
  canShowSharedDialog,
  editorConflictMessage,
  formatDateTimeLocal,
  isEligibleForAutoReview,
  isSchoolNewsSubmission,
  isTerminalReviewDenial,
  isPublicationAllowed,
  runAutoReviewBatch,
  selectAutoReviewBatch,
  serializeDateTimeLocal,
  updateAutoReviewSelection,
} from "./discovery-management-rules";
import { Form } from "@/components/ui/form";
import { Badge } from "@/components/ui/badge";
import { CAREER_SECTIONS } from "@/data/career-library";
import {
  AlertTriangle, ArrowDownUp, BookOpen, Check, ChevronRight, CircleHelp,
  ExternalLink, FilePlus2, Filter, Globe2, History, Pencil, Plus, Search, ShieldCheck, Trash2,
  X,
} from "lucide-react";

type GroupKey = "admissions" | "career" | "explore";
type SchoolOption = { id: number; name: string; code?: string | null; province?: string | null };
type Values = {
  kind: DesignContentKind;
  title: string;
  summary: string;
  body: string;
  schoolId: string;
  schoolName: string;
  year: string;
  sourceUrl: string;
  tags: string;
  programCode: string;
  fieldName: string;
  degreeLevel: string;
  methodCode: string;
  combinationCode: string;
  subjects: string;
  quotaValue: string;
  quotaProgram: string;
  quotaMethod: string;
  startsAt: string;
  endsAt: string;
  scholarshipAmount: string;
  deadline: string;
  eligibility: string;
  applyUrl: string;
  points: string;
  scaleFrom: string;
  scaleTo: string;
  category: string;
  industrySlug: string;
  careerSteps: string;
  careerSection: string;
  audience: string;
  contentType: "article" | "question";
  tool: string;
};

const GROUPS: Record<GroupKey, { title: string; eyebrow: string; description: string; kinds: DesignContentKind[]; publicPath: string }> = {
  admissions: {
    title: "Tuyển sinh",
    eyebrow: "Nội dung tuyển sinh",
    description: "Hộp thư kiểm duyệt tin tuyển sinh do trường gửi. Duyệt tự động chỉ quyết định xác minh và duyệt; xuất bản là thao tác riêng.",
    kinds: ["news", "major", "program", "method", "combination", "quota", "calendar", "scholarship", "conversion"],
    publicPath: "/tuyen-sinh",
  },
  career: {
    title: "Định hướng nghề nghiệp",
    eyebrow: "Hành trình nghề nghiệp",
    description: "Quản lý nội dung khám phá bản thân, ngành nghề và lộ trình bằng quy trình duyệt dùng chung.",
    kinds: ["self-discovery", "industry-guide", "major-guide", "career-path"],
    publicPath: "/dinh-huong/ban-than",
  },
  explore: {
    title: "Khám phá",
    eyebrow: "Công cụ khám phá",
    description: "Biên tập hướng dẫn khám phá trường, ngành, chương trình và so sánh lựa chọn.",
    kinds: ["explore-guide"],
    publicPath: "/so-sanh/truong-hoc",
  },
};
const PREVIEW_PATHS: Partial<Record<DesignContentKind, string>> = {
  major: "/nganh-hoc",
  program: "/chuong-trinh",
  method: "/tuyen-sinh/phuong-thuc",
  combination: "/tuyen-sinh/to-hop",
  quota: "/tuyen-sinh/chi-tieu",
  calendar: "/tuyen-sinh/lich",
  scholarship: "/hoc-bong",
  conversion: "/quy-doi-diem",
  news: "/tin-tuyen-sinh",
  "self-discovery": "/dinh-huong/ban-than",
  "industry-guide": "/dinh-huong/nganh-nghe",
  "major-guide": "/dinh-huong/chon-nganh",
  "career-path": "/dinh-huong/lo-trinh",
};

function previewPath(record: DesignContentRecord) {
  if (record.kind === "explore-guide") {
    const tools: Record<string, string> = {
      schools: "/so-sanh/truong-hoc",
      majors: "/so-sanh/nganh",
      programs: "/so-sanh/chuong-trinh",
      map: "/ban-do",
    };
    return tools[record.metadata.tool] ?? "/so-sanh/truong-hoc";
  }
  return PREVIEW_PATHS[record.kind] ?? "/tuyen-sinh";
}

const EMPTY: Values = {
  kind: "major", title: "", summary: "", body: "", schoolId: "", schoolName: "", year: "", sourceUrl: "", tags: "",
  programCode: "", fieldName: "", degreeLevel: "", methodCode: "", combinationCode: "", subjects: "",
  quotaValue: "", quotaProgram: "", quotaMethod: "", startsAt: "", endsAt: "", scholarshipAmount: "",
  deadline: "", eligibility: "", applyUrl: "", points: "", scaleFrom: "", scaleTo: "", category: "",
  industrySlug: "", careerSteps: "", careerSection: "", audience: "", contentType: "article", tool: "schools",
};

const compact = (value: string) => value.trim();
const parsePairs = (raw: string): Array<{ from: number; to: number }> | null => {
  const rows = raw.split("\n").map(line => line.trim()).filter(Boolean);
  if (!rows.length) return null;
  const pairs = rows.map(row => {
    const parts = row.split(/\s*(?:->|,|:|\t)\s*/);
    if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
    const from = Number(parts[0]);
    const to = Number(parts[1]);
    return Number.isFinite(from) && Number.isFinite(to) && from >= 0 && to >= 0 ? { from, to } : null;
  });
  return pairs.every((pair): pair is { from: number; to: number } => pair !== null) ? pairs : null;
};
function defaultsFor(record?: DesignContentRecord, kind?: DesignContentKind): Values {
  if (!record) return { ...EMPTY, kind: kind ?? "major" };
  const m = record.metadata;
  const points = (() => {
    try {
      const pairs = JSON.parse(m.points ?? "[]") as Array<{ from: number; to: number }>;
      return pairs.map(pair => `${pair.from} -> ${pair.to}`).join("\n");
    } catch { return ""; }
  })();
  const steps = (() => {
    try { return (JSON.parse(m.steps ?? "[]") as string[]).join("\n"); } catch { return ""; }
  })();
  return {
    ...EMPTY, kind: record.kind, title: record.title, summary: record.summary, body: record.body,
    schoolId: record.schoolId?.toString() ?? "", schoolName: record.schoolName ?? "", year: record.year?.toString() ?? "",
    sourceUrl: record.sourceUrl, tags: record.tags.join(", "), programCode: m.programCode ?? "",
    fieldName: m.fieldName ?? "", degreeLevel: m.degreeLevel ?? "", methodCode: m.methodCode ?? "",
    combinationCode: m.code ?? "", subjects: m.subjects ?? "", quotaValue: m.value ?? "",
    quotaProgram: m.programCode ?? "", quotaMethod: m.methodCode ?? "", startsAt: formatDateTimeLocal(m.startsAt),
    endsAt: formatDateTimeLocal(m.endsAt), scholarshipAmount: m.amount ?? "", deadline: formatDateTimeLocal(m.deadline),
    eligibility: m.eligibility ?? "", applyUrl: m.applyUrl ?? "", points,
    scaleFrom: m.scaleFrom ?? "", scaleTo: m.scaleTo ?? "", category: m.category ?? "",
    industrySlug: m.industrySlug ?? "", careerSteps: steps, tool: m.tool ?? "schools",
    careerSection: m.careerSection ?? "", audience: m.audience ?? "",
    contentType: record.kind === "self-discovery" ? (m.contentType === "article" ? "article" : "question") : "article",
  };
}

function kindMetadata(v: Values): Record<string, string> {
  switch (v.kind) {
    case "major":
    case "program":
      return { programCode: compact(v.programCode), fieldName: compact(v.fieldName), degreeLevel: compact(v.degreeLevel) };
    case "method": return { methodCode: compact(v.methodCode) };
    case "combination": return { code: compact(v.combinationCode), subjects: compact(v.subjects) };
    case "quota": return { value: compact(v.quotaValue), programCode: compact(v.quotaProgram), methodCode: compact(v.quotaMethod) };
    case "calendar": return { startsAt: serializeDateTimeLocal(v.startsAt), endsAt: serializeDateTimeLocal(v.endsAt) };
    case "scholarship": return { amount: compact(v.scholarshipAmount), deadline: serializeDateTimeLocal(v.deadline), eligibility: compact(v.eligibility), applyUrl: compact(v.applyUrl) };
    case "conversion": return { points: JSON.stringify(parsePairs(v.points) ?? []), scaleFrom: compact(v.scaleFrom), scaleTo: compact(v.scaleTo) };
    case "self-discovery": return { category: compact(v.category) };
    case "industry-guide":
    case "major-guide": return { [v.kind === "industry-guide" ? "industrySlug" : "programCode"]: compact(v.kind === "industry-guide" ? v.industrySlug : v.programCode) };
    case "career-path": return { industrySlug: compact(v.industrySlug), steps: JSON.stringify(v.careerSteps.split("\n").map(compact).filter(Boolean)) };
    case "explore-guide": return { tool: v.tool };
    case "news": return {};
  }
}

function validateValues(v: Values, group: GroupKey, industries: JobIndustry[], preserveLegacyCareerPath = false): string | null {
  if (!compact(v.title)) return "Vui lòng nhập tiêu đề.";
  if (v.sourceUrl.trim() && !safeContentUrl(v.sourceUrl.trim())) return "Đường dẫn nguồn phải bắt đầu bằng http:// hoặc https://.";
  if (v.schoolId && (!Number.isSafeInteger(Number(v.schoolId)) || Number(v.schoolId) <= 0)) return "Mã trường phải là số nguyên dương.";
  if (v.year && (!Number.isInteger(Number(v.year)) || Number(v.year) < 2000 || Number(v.year) > 2100)) return "Năm cần nằm trong khoảng 2000–2100.";
  if (["major", "program"].includes(v.kind) && (!compact(v.programCode) || !compact(v.fieldName) || !compact(v.degreeLevel))) return "Mã chương trình, lĩnh vực và trình độ đều bắt buộc.";
  if (v.kind === "method" && !compact(v.methodCode)) return "Vui lòng nhập mã phương thức.";
  if (v.kind === "combination" && (!compact(v.combinationCode) || !compact(v.subjects))) return "Vui lòng nhập mã tổ hợp và danh sách môn.";
  if (v.kind === "quota") {
    if (v.quotaValue.trim() === "" || !Number.isSafeInteger(Number(v.quotaValue)) || Number(v.quotaValue) < 0) return "Chỉ tiêu phải là số nguyên không âm.";
    if (!compact(v.quotaProgram) || !compact(v.quotaMethod)) return "Vui lòng nhập mã chương trình và phương thức.";
  }
  if (v.kind === "calendar") {
    if (!v.startsAt || !v.endsAt || Number.isNaN(Date.parse(v.startsAt)) || Number.isNaN(Date.parse(v.endsAt)) || Date.parse(v.startsAt) >= Date.parse(v.endsAt)) return "Thời gian kết thúc cần sau thời gian bắt đầu.";
  }
  if (v.kind === "scholarship") {
    if (!v.scholarshipAmount.trim() || !Number.isFinite(Number(v.scholarshipAmount)) || Number(v.scholarshipAmount) < 0) return "Giá trị học bổng phải là số không âm.";
    if (!v.deadline || Number.isNaN(Date.parse(v.deadline)) || !compact(v.eligibility)) return "Hạn nhận và điều kiện học bổng là bắt buộc.";
    if (v.applyUrl.trim() && !safeContentUrl(v.applyUrl.trim())) return "Đường dẫn đăng ký cần là http(s).";
  }
  if (v.kind === "conversion") {
    const pairs = parsePairs(v.points);
    if (!v.year || !v.schoolId || !v.sourceUrl.trim()) return "Bảng quy đổi cần chọn trường, năm và nguồn.";
    if (!pairs || pairs.some((pair, i) => i > 0 && (pair.from <= pairs[i - 1].from || pair.to < pairs[i - 1].to))) return "Nhập các cặp điểm hợp lệ, giá trị đầu tăng dần và giá trị quy đổi không giảm.";
    if (new Set(pairs.map(pair => pair.from)).size !== pairs.length) return "Điểm đầu vào không được trùng.";
    const fromScale = Number(v.scaleFrom);
    const toScale = Number(v.scaleTo);
    if (!v.scaleFrom.trim() || !v.scaleTo.trim() || !Number.isFinite(fromScale) || !Number.isFinite(toScale) || fromScale <= 0 || toScale <= 0) return "Thang điểm gốc và thang điểm quy đổi phải là giới hạn số dương.";
    if (pairs.some(pair => pair.from > fromScale || pair.to > toScale)) return "Mỗi điểm phải nằm trong giới hạn thang điểm đã khai báo.";
  }
  if (v.kind === "self-discovery" && !["R", "I", "A", "S", "E", "C"].includes(v.category)) return "Chọn một nhóm RIASEC hợp lệ.";
  if (["industry-guide", "career-path"].includes(v.kind)) {
    const articleContentType = v.kind !== "self-discovery" || v.contentType === "article";
    const activeIndustry = v.industrySlug !== "general" &&
      industries.some(industry => industry.active && industry.slug === v.industrySlug);
    const validGeneralArticle = group === "career" && v.industrySlug === "general" &&
      articleContentType && !preserveLegacyCareerPath &&
      CAREER_SECTIONS.some(section => section.id === v.careerSection);
    if (!activeIndustry && !validGeneralArticle) return "Chọn một lĩnh vực đang có trong danh mục ngành nghề.";
  }
  if (v.kind === "major-guide" && !compact(v.programCode)) return "Vui lòng nhập mã ngành/chương trình.";
  if (v.kind === "career-path" && v.careerSteps.split("\n").filter(line => line.trim()).length < 2) return "Lộ trình cần có ít nhất hai bước.";
  if (v.kind === "explore-guide" && !["schools", "majors", "programs", "map"].includes(v.tool)) return "Chọn một công cụ khám phá.";
  if (v.kind === "conversion" && v.year && !v.sourceUrl.trim()) return "Nội dung tuyển sinh cần có nguồn.";
  const careerArticle = group === "career" && (
    v.kind === "self-discovery" ? v.contentType === "article"
      : v.kind === "career-path" ? !preserveLegacyCareerPath
        : ["industry-guide", "major-guide"].includes(v.kind)
  );
  if (careerArticle && !CAREER_SECTIONS.some(section => section.id === v.careerSection)) return "Chọn một trong năm nhóm nội dung hướng nghiệp.";
  if (careerArticle && !compact(v.audience)) return "Vui lòng nhập đối tượng độc giả cho bài viết.";
  if (group === "admissions" && ["quota", "calendar", "scholarship", "conversion"].includes(v.kind) && (!v.year || !v.sourceUrl.trim())) return "Mục có số liệu hoặc thời hạn tuyển sinh cần năm và nguồn.";
  return null;
}

function fieldValue(form: ReturnType<typeof useForm<Values>>, name: keyof Values) {
  return form.register(name, { valueAsNumber: false });
}

function Field({ label, name, form, required, type = "text", placeholder, rows }: {
  label: string; name: keyof Values; form: ReturnType<typeof useForm<Values>>;
  required?: boolean; type?: string; placeholder?: string; rows?: number;
}) {
  const error = form.formState.errors[name]?.message as string | undefined;
  const common = {
    ...fieldValue(form, name),
    id: `discovery-${name}`,
    "data-testid": `input-${name}`,
    placeholder,
    "aria-invalid": !!error,
    className: `w-full rounded-xl border bg-white px-3.5 py-2.5 text-sm text-[#172235] outline-none transition focus:border-[#ba1c36] focus:ring-2 focus:ring-rose-100 ${error ? "border-rose-400" : "border-slate-200"}`,
  };
  return <label className="block space-y-1.5">
    <span className="text-sm font-semibold text-[#172235]">{label}{required && <span className="ml-1 text-[#ba1c36]">*</span>}</span>
    {rows ? <textarea {...common} rows={rows} /> : <input {...common} type={type} />}
    {error && <span className="text-xs text-rose-700" role="alert">{error}</span>}
  </label>;
}

function SelectField({ label, name, form, options }: {
  label: string; name: keyof Values; form: ReturnType<typeof useForm<Values>>; options: Array<[string, string]>;
}) {
  const error = form.formState.errors[name]?.message as string | undefined;
  return <label className="block space-y-1.5">
    <span className="text-sm font-semibold text-[#172235]">{label}<span className="ml-1 text-[#ba1c36]">*</span></span>
    <select {...fieldValue(form, name)} data-testid={`select-${name}`} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#172235] outline-none focus:border-[#ba1c36] focus:ring-2 focus:ring-rose-100">
      {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
    </select>
    {error && <span className="text-xs text-rose-700" role="alert">{error}</span>}
  </label>;
}

function RecordForm({ group, record, initialKind, localOnly, industries, industriesLoading, industriesError, onRetryIndustries, schools, schoolsLoading, schoolsError, onRetrySchools, onClose, onSaved, saving, serverError, onReloadLatest }: {
  group: GroupKey; record?: DesignContentRecord; initialKind?: DesignContentKind; localOnly: boolean; saving: boolean;
  industries: JobIndustry[]; industriesLoading: boolean; industriesError: string | null;
  onRetryIndustries: () => void; onClose: () => void;
  serverError: string | null; onReloadLatest: () => void;
  schools: SchoolOption[]; schoolsLoading: boolean; schoolsError: string | null; onRetrySchools: () => void;
  onSaved: (input: DesignContentInput) => void | Promise<void>;
}) {
  const form = useForm<Values>({ defaultValues: defaultsFor(record, initialKind), mode: "onSubmit" });
  const kind = form.watch("kind");
  const careerSection = form.watch("careerSection");
  const contentType = form.watch("contentType");
  const validCareerSection = CAREER_SECTIONS.some(section => section.id === careerSection);
  const preserveLegacyCareerPath = !!record && record.kind === "career-path" && kind === "career-path" &&
    (record.metadata.contentType === undefined || record.metadata.contentType === "path");
  const isArticleMetadata = kind === "self-discovery" ? contentType === "article"
    : kind === "career-path" ? !preserveLegacyCareerPath
      : group === "career";
  const allowGeneralIndustry = group === "career" && isArticleMetadata && validCareerSection &&
    ["industry-guide", "career-path"].includes(kind);
  const lockedSchoolSubmission = !localOnly && record?.origin === "shared" &&
    record.submissionOrigin === "school" && record.kind === "news";
  const industryOptions: Array<[string, string]> = [
    ["", industriesLoading ? "Đang tải danh mục…" : "Chọn lĩnh vực"],
    ...industries.filter(industry => industry.active && !(group === "career" && industry.slug === "general")).map((industry): [string, string] => [industry.slug, industry.label]),
    ...(allowGeneralIndustry ? [["general", "Hướng dẫn chung · không gắn ngành nghề"] as [string, string]] : []),
  ];
  const submit = (values: Values) => {
    const selectedSchool = lockedSchoolSubmission ? undefined : schools.find(school => String(school.id) === values.schoolId);
    const preserveLegacyPath = !!record && record.kind === "career-path" && values.kind === "career-path" &&
      (record.metadata.contentType === undefined || record.metadata.contentType === "path");
    const validation = validateValues(values, group, industries, preserveLegacyPath);
    if (validation) {
      form.setError("root", { message: validation });
      return;
    }
    if (!lockedSchoolSubmission && values.schoolId && !selectedSchool) {
      form.setError("root", { message: "Trường đã chọn không còn trong danh mục hiện có. Hãy chọn lại từ danh sách." });
      return;
    }
    const input: DesignContentInput = {
      ...(record ? { id: record.id } : {}),
      ...(record ? { version: record.version } : {}),
      origin: localOnly ? "preview" : "shared",
      kind: lockedSchoolSubmission ? record.kind : values.kind,
      title: compact(values.title), summary: compact(values.summary), body: values.body.trim(),
      status: record?.status ?? "draft",
      schoolId: lockedSchoolSubmission ? record.schoolId ?? undefined : values.schoolId.trim() ? Number(values.schoolId) : undefined,
      schoolName: lockedSchoolSubmission ? record.schoolName ?? undefined : selectedSchool?.name,
      year: values.year.trim() ? Number(values.year) : undefined,
      sourceUrl: compact(values.sourceUrl),
      tags: values.tags.split(",").map(compact).filter(Boolean),
      metadata: {
        ...(record && group === "career" ? Object.fromEntries(
          ["libraryId", "careerSection", "contentType", "audience", "readingMinutes"]
            .filter(key => record.metadata[key] !== undefined)
            .map(key => [key, record.metadata[key]]),
        ) : {}),
        ...kindMetadata(values),
        ...(group === "career" ? {
          ...(!preserveLegacyPath ? {
            contentType: values.kind === "self-discovery" ? values.contentType : "article",
          } : {}),
          ...(compact(values.careerSection) ? { careerSection: compact(values.careerSection) } : {}),
          ...(compact(values.audience) ? { audience: compact(values.audience) } : {}),
        } : {}),
      },
    };
    void onSaved(input);
  };
  const initialSourceRequired = group === "admissions" && ["quota", "calendar", "scholarship", "conversion"].includes(kind);
  return <div className="fixed inset-0 z-[70] flex items-start justify-center overflow-y-auto bg-[#172235]/55 p-3 backdrop-blur-sm md:p-8" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) onClose(); }}>
    <section className="my-4 w-full max-w-3xl overflow-hidden rounded-2xl bg-[#fffdfa] shadow-2xl" role="dialog" aria-modal="true" aria-labelledby="discovery-form-title">
      <div className="flex items-start justify-between border-b border-slate-200 px-5 py-4 md:px-7">
        <div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#ba1c36]">{localOnly ? "LOCAL ONLY · Bản xem trước trên trình duyệt này" : record ? "Chỉnh sửa nội dung dùng chung" : "Tạo nội dung dùng chung"}</p><h2 id="discovery-form-title" className="mt-1 text-xl font-bold text-[#172235]">{record?.title ?? "Thêm nội dung"}</h2></div>
        <button type="button" onClick={onClose} data-testid="button-close-editor" aria-label="Đóng" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
      </div>
      <Form {...form}>
        <form onSubmit={form.handleSubmit(submit)} className="space-y-6 p-5 md:p-7">
          {serverError && <div role="alert" data-testid="status-editor-conflict" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"><p>{serverError}</p><button type="button" onClick={onReloadLatest} data-testid="button-reload-editor-version" className="mt-2 rounded-lg bg-rose-900 px-3 py-1.5 text-xs font-bold text-white">Tải phiên bản mới nhất để tiếp tục sửa</button></div>}
          <div className="grid gap-4 md:grid-cols-2">
            {lockedSchoolSubmission
              ? <div className="block space-y-1.5"><span className="text-sm font-semibold text-[#172235]">Loại nội dung · cố định theo tin trường gửi</span><input type="hidden" {...form.register("kind")} /><p data-testid="readonly-school-submission-kind" aria-readonly="true" className="rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-medium text-slate-700">{DESIGN_CONTENT_KINDS[record.kind]}</p></div>
              : <SelectField label="Loại nội dung" name="kind" form={form} options={GROUPS[group].kinds.map(k => [k, DESIGN_CONTENT_KINDS[k]])} />}
            <Field label="Tiêu đề" name="title" form={form} required placeholder="Tên rõ ràng, dễ tìm" />
            <Field label="Mô tả ngắn" name="summary" form={form} placeholder="Một câu giới thiệu" />
            <Field label="Thẻ phân loại" name="tags" form={form} placeholder="Ví dụ: kỹ thuật, học bổng" />
          </div>
          <section className="rounded-xl border border-[#f0d8b5] bg-[#fff8ec] p-4">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-[#72501f]"><Globe2 className="h-4 w-4" />Nguồn và phạm vi áp dụng</div>
            <div className="grid gap-4 md:grid-cols-2">
              {lockedSchoolSubmission
                ? <label className="block space-y-1.5"><span className="text-sm font-semibold text-[#172235]">Trường gửi · cố định theo tin gốc</span><input type="hidden" {...form.register("schoolId")} /><p data-testid="readonly-school-submission-school" aria-readonly="true" className="rounded-xl border border-slate-200 bg-slate-100 px-3.5 py-2.5 text-sm font-medium text-slate-700">{record.schoolName ?? (record.schoolId ? `Mã trường ${record.schoolId}` : "Không gắn trường trong bản ghi gốc")}</p><span className="block text-xs text-slate-500">Không thể đổi trường của tin do trường gửi; mã trường chính thức được giữ nguyên khi lưu.</span></label>
                : <label className="block space-y-1.5">
                  <span className="text-sm font-semibold text-[#172235]">Trường{kind === "conversion" && <span className="ml-1 text-[#ba1c36]">*</span>}</span>
                  <select {...form.register("schoolId")} data-testid="select-school" disabled={schoolsLoading || !!schoolsError} className="w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-[#172235] outline-none focus:border-[#ba1c36] focus:ring-2 focus:ring-rose-100 disabled:bg-slate-100">
                    <option value="">Không gắn trường</option>
                    {schools.map(school => <option key={school.id} value={school.id}>{school.name}{school.code ? ` · ${school.code}` : ""}{school.province ? ` — ${school.province}` : ""}</option>)}
                  </select>
                  {schoolsLoading && <span className="block text-xs text-slate-500">Đang tải danh mục trường…</span>}
                  {schoolsError && <span className="block text-xs text-rose-700" role="alert">Không tải được trường. <button type="button" onClick={onRetrySchools} className="font-bold underline">Thử lại</button></span>}
                </label>}
              <Field label="Năm áp dụng" name="year" form={form} type="number" required={kind === "conversion" || initialSourceRequired} placeholder="Chỉ nhập năm có căn cứ" />
              <Field label="URL nguồn tham chiếu" name="sourceUrl" form={form} type="url" required={kind === "conversion" || initialSourceRequired} placeholder="https://..." />
            </div>
          </section>

          {["major", "program"].includes(kind) && <div className="grid gap-4 md:grid-cols-3"><Field label="Mã chương trình/ngành" name="programCode" form={form} required /><Field label="Lĩnh vực" name="fieldName" form={form} required /><Field label="Trình độ đào tạo" name="degreeLevel" form={form} required /></div>}
          {kind === "method" && <Field label="Mã phương thức" name="methodCode" form={form} required />}
          {kind === "combination" && <div className="grid gap-4 md:grid-cols-2"><Field label="Mã tổ hợp" name="combinationCode" form={form} required /><Field label="Môn thi (cách nhau bằng dấu phẩy)" name="subjects" form={form} required /></div>}
          {kind === "quota" && <div className="grid gap-4 md:grid-cols-3"><Field label="Số chỉ tiêu" name="quotaValue" form={form} type="number" required placeholder="Cho phép 0" /><Field label="Mã chương trình" name="quotaProgram" form={form} required /><Field label="Mã phương thức" name="quotaMethod" form={form} required /></div>}
          {kind === "calendar" && <div className="grid gap-4 md:grid-cols-2"><Field label="Bắt đầu" name="startsAt" form={form} type="datetime-local" required /><Field label="Kết thúc" name="endsAt" form={form} type="datetime-local" required /></div>}
          {kind === "scholarship" && <div className="grid gap-4 md:grid-cols-2"><Field label="Giá trị học bổng" name="scholarshipAmount" form={form} required placeholder="Theo nguồn, không tự suy diễn" /><Field label="Hạn nhận" name="deadline" form={form} type="datetime-local" required /><Field label="Điều kiện" name="eligibility" form={form} required rows={2} /><Field label="URL đăng ký" name="applyUrl" form={form} type="url" /></div>}
          {kind === "conversion" && <div className="space-y-4 rounded-xl border border-rose-200 bg-rose-50/60 p-4">
            <p className="text-sm font-semibold text-rose-900">Bảng điểm quy đổi cần căn cứ chính thức. Không nhập dữ liệu giả định hoặc quy tắc chưa công bố.</p>
            <div className="grid gap-4 md:grid-cols-2"><Field label="Giới hạn thang điểm gốc" name="scaleFrom" form={form} required type="number" placeholder="Ví dụ: 10" /><Field label="Giới hạn thang điểm quy đổi" name="scaleTo" form={form} required type="number" placeholder="Ví dụ: 30" /></div>
            <Field label="Cặp điểm: điểm gốc → điểm quy đổi (mỗi dòng một cặp)" name="points" form={form} required rows={5} placeholder={"Ví dụ cấu trúc, chỉ nhập khi có nguồn:\n8.5 -> 24\n9 -> 25"} />
          </div>}
          {kind === "self-discovery" && <SelectField label="Nhóm RIASEC" name="category" form={form} options={[["", "Chọn nhóm"], ["R", "R · Thực tế"], ["I", "I · Nghiên cứu"], ["A", "A · Nghệ thuật"], ["S", "S · Xã hội"], ["E", "E · Quản lý"], ["C", "C · Nghiệp vụ"]]} />}
          {group === "career" && <section className="space-y-4 rounded-xl border border-indigo-200 bg-indigo-50/60 p-4">
            <p className="text-sm font-bold text-indigo-950">Phân loại nội dung hướng nghiệp</p>
            <div className="grid gap-4 md:grid-cols-2">
              <SelectField label="Nhóm nghề nghiệp" name="careerSection" form={form} options={[["", "Chọn nhóm nội dung"], ...CAREER_SECTIONS.map((section): [string, string] => [section.id, section.label])]} />
              <Field label="Đối tượng độc giả" name="audience" form={form} placeholder="Ví dụ: Học sinh THPT" />
              {kind === "self-discovery" && <SelectField label="Loại nội dung bản thân" name="contentType" form={form} options={[["article", "Bài viết"], ["question", "Câu hỏi khám phá"]]} />}
            </div>
            {kind !== "self-discovery" && <p className="text-xs leading-5 text-indigo-900">{preserveLegacyCareerPath
              ? "Lộ trình tương tác hiện có giữ nguyên metadata loại nội dung; thao tác lưu không chuyển nó thành bài viết."
              : "Nội dung mới được lưu là bài viết. Câu hỏi khám phá cũ và lộ trình tương tác hiện có giữ nguyên loại nội dung khi biên tập."}</p>}
          </section>}
          {kind === "industry-guide" && <div className="space-y-2"><SelectField label="Lĩnh vực nghề nghiệp trong danh mục" name="industrySlug" form={form} options={industryOptions} /><IndustryCatalogNotice loading={industriesLoading} error={industriesError} onRetry={onRetryIndustries} /></div>}
          {kind === "major-guide" && <Field label="Mã ngành/chương trình" name="programCode" form={form} required />}
          {kind === "career-path" && <div className="grid gap-4 md:grid-cols-2"><div className="space-y-2"><SelectField label="Lĩnh vực nghề nghiệp trong danh mục" name="industrySlug" form={form} options={industryOptions} /><IndustryCatalogNotice loading={industriesLoading} error={industriesError} onRetry={onRetryIndustries} /></div><Field label="Các bước (mỗi dòng một bước)" name="careerSteps" form={form} required rows={4} placeholder={"Nền tảng\nKinh nghiệm\nChuyên sâu"} /></div>}
          {kind === "explore-guide" && <SelectField label="Công cụ" name="tool" form={form} options={[["schools", "Khám phá trường"], ["majors", "Khám phá ngành"], ["programs", "Khám phá chương trình"], ["map", "So sánh và bản đồ"]]} />}
          <Field label="Nội dung hướng dẫn / ghi chú" name="body" form={form} rows={5} placeholder="Văn bản thuần. Không nhập HTML." />
          {form.formState.errors.root?.message && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{form.formState.errors.root.message}</p>}
          <div className="flex flex-col-reverse gap-2 border-t border-slate-200 pt-4 sm:flex-row sm:justify-end">
            <button type="button" onClick={onClose} data-testid="button-cancel-editor" className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100">Hủy</button>
            <button type="submit" disabled={saving} data-testid="button-save-draft" className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#172235] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#243754] disabled:cursor-wait disabled:opacity-60"><Check className="h-4 w-4" />{saving ? "Đang lưu…" : localOnly ? "Lưu bản xem trước LOCAL ONLY" : "Lưu bản nháp dùng chung"}</button>
          </div>
        </form>
      </Form>
    </section>
  </div>;
}

function IndustryCatalogNotice({ loading, error, onRetry }: { loading: boolean; error: string | null; onRetry: () => void }) {
  if (loading) return <p className="text-xs text-slate-500">Đang tải danh mục ngành nghề đã lưu.</p>;
  if (error) return <p className="text-xs text-rose-700" role="alert">Không tải được danh mục ngành nghề: {error} <button type="button" onClick={onRetry} className="font-bold underline">Thử lại</button></p>;
  return null;
}

type AutoReviewFeedbackItem =
  | { outcome: "approved" | "manual_required"; report: AutoReviewReport }
  | { outcome: "error"; message: string };

function RecordCard({ record, onEdit, onToggle, onDelete, onReview, onHistory, onRefresh, canManageShared, busy, moderationInbox, selected, onSelect, onAutoReview, autoFeedback }: {
  record: DesignContentRecord; onEdit: () => void; onToggle: () => void; onDelete: () => void;
  onReview: () => void; onHistory: () => void; onRefresh: () => void; canManageShared: boolean; busy: boolean;
  moderationInbox: boolean; selected: boolean; onSelect: () => void; onAutoReview: () => void;
  autoFeedback?: AutoReviewFeedbackItem;
}) {
  const href = previewPath(record);
  const source = safeContentUrl(record.sourceUrl);
  const local = record.origin === "preview";
  const canManage = local ? import.meta.env.DEV : canManageShared;
  const publicationAllowed = isPublicationAllowed(record);
  return <article data-testid={`card-record-${record.id}`} className="group rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_24px_rgba(23,34,53,.035)] transition hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-[0_14px_32px_rgba(23,34,53,.08)] sm:p-5">
    <div className="flex items-start justify-between gap-3">
      <div className="min-w-0">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge className="border-0 bg-[#f7e8eb] text-[#a31932]">{DESIGN_CONTENT_KINDS[record.kind]}</Badge>
          {local && <Badge className="border border-amber-300 bg-amber-50 text-amber-900">LOCAL ONLY · trình duyệt này</Badge>}
          {!local && <Badge className={record.submissionOrigin === "school" ? "border border-violet-200 bg-violet-50 text-violet-900" : "border border-slate-200 bg-slate-50 text-slate-700"}>{record.submissionOrigin === "school" ? "TRƯỜNG GỬI" : "NỘI DUNG NỀN TẢNG"}</Badge>}
          <Badge className={record.status === "published" ? "border border-emerald-200 bg-emerald-50 text-emerald-800" : "border border-slate-200 bg-slate-50 text-slate-700"}>{record.status === "published" ? "Đã xuất bản" : "Bản nháp"}</Badge>
          <Badge className={record.reviewStatus === "approved" ? "border border-emerald-200 bg-emerald-50 text-emerald-800" : record.reviewStatus === "rejected" ? "border border-rose-200 bg-rose-50 text-rose-800" : "border border-amber-200 bg-amber-50 text-amber-900"}>{record.reviewStatus === "approved" ? "Đã duyệt" : record.reviewStatus === "rejected" ? "Bị từ chối" : "Chờ duyệt"}</Badge>
          <Badge className={record.verificationStatus === "verified" ? "border border-teal-200 bg-teal-50 text-teal-800" : "border border-slate-200 bg-slate-50 text-slate-600"}>{record.verificationStatus === "verified" ? "Đã xác minh" : "Chưa xác minh"}</Badge>
          {record.reviewMethod && <Badge className="border border-indigo-200 bg-indigo-50 text-indigo-800">{record.reviewMethod === "automatic" ? "Duyệt tự động" : "Duyệt thủ công"}</Badge>}
        </div>
        <h3 className="text-base font-bold leading-snug text-[#172235]">{record.title}</h3>
      </div>
      <button type="button" onClick={onEdit} disabled={!canManage || busy} data-testid={`button-edit-${record.id}`} aria-label={`Sửa ${record.title}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-[#172235] disabled:cursor-not-allowed disabled:opacity-40"><Pencil className="h-4 w-4" /></button>
    </div>
    {record.summary && <p className="mt-2 line-clamp-2 text-sm leading-6 text-slate-600">{record.summary}</p>}
    <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs text-slate-500">
      {!local && record.submissionOrigin === "school"
        ? <span>Trường gửi: {record.schoolName ?? (record.schoolId ? `ID ${record.schoolId}` : "chưa gắn danh mục trường")}</span>
        : record.schoolName && <span>{record.schoolName}{record.schoolId ? ` · ID ${record.schoolId}` : ""}</span>}
      {record.year && <span>Năm {record.year}</span>}
      {record.tags.length > 0 && <span>{record.tags.join(" · ")}</span>}
      {!local && <span>Phiên bản {record.version}</span>}
      {record.sourceDate && <span>Ngày nguồn {record.sourceDate}</span>}
      {record.submittedSourceDate && <span>Ngày nguồn trường gửi: {record.submittedSourceDate}</span>}
      {record.submittedAt && <span>Trường gửi lúc {new Date(record.submittedAt).toLocaleString()}</span>}
    </div>
    {record.autoReviewReport && <section className="mt-4 rounded-xl border border-amber-200 bg-amber-50/70 p-3" data-testid={`auto-review-report-${record.id}`}>
      <div className="flex flex-wrap items-center gap-2"><Badge className={record.autoReviewReport.outcome === "approved" ? "border border-emerald-200 bg-emerald-50 text-emerald-800" : "border border-amber-300 bg-white text-amber-900"}>{record.autoReviewReport.outcome === "approved" ? "Nguồn được xác minh tự động" : "Cần duyệt thủ công"}</Badge><span className="text-xs text-slate-500">Kiểm tra lúc {new Date(record.autoReviewReport.checkedAt).toLocaleString()}</span></div>
      <p className="mt-2 text-sm leading-5 text-slate-800">{record.autoReviewReport.message}</p>
      {record.autoReviewReport.reasonCodes.length > 0 && <div className="mt-2 flex flex-wrap gap-1.5">{record.autoReviewReport.reasonCodes.map(reason => <Badge key={reason} className="border border-amber-300 bg-white text-amber-950">{reason}</Badge>)}</div>}
    </section>}
    {autoFeedback && <div role={autoFeedback.outcome === "error" ? "alert" : "status"} data-testid={`auto-review-feedback-${record.id}`} className={`mt-3 rounded-lg px-3 py-2 text-xs font-semibold ${autoFeedback.outcome === "approved" ? "bg-emerald-50 text-emerald-900" : autoFeedback.outcome === "manual_required" ? "bg-amber-50 text-amber-950" : "bg-rose-50 text-rose-900"}`}><p>{autoFeedback.outcome === "error" ? autoFeedback.message : autoFeedback.report.message}</p>{autoFeedback.outcome === "error" && <button type="button" onClick={onRefresh} className="mt-2 rounded-md bg-white px-2.5 py-1.5 font-bold text-rose-900 underline">Tải danh sách phiên bản mới nhất</button>}</div>}
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
      <div className="flex flex-wrap gap-3 text-xs">
        {source ? <a href={source} target="_blank" rel="noopener noreferrer" data-testid={`link-source-${record.id}`} className="inline-flex items-center gap-1 font-semibold text-[#384e6b] hover:text-[#ba1c36]">Nguồn <ExternalLink className="h-3 w-3" /></a> : <span className="text-amber-700">Chưa có nguồn</span>}
        <Link href={href} data-testid={`link-preview-${record.id}`} className="inline-flex items-center gap-1 font-semibold text-[#384e6b] hover:text-[#ba1c36]">Xem trang công khai <ChevronRight className="h-3 w-3" /></Link>
      </div>
      <div className="flex flex-wrap items-center justify-end gap-1">
        {!local && canManageShared && <button type="button" onClick={onHistory} disabled={busy} data-testid={`button-history-${record.id}`} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40" aria-label={`Lịch sử ${record.title}`}><History className="h-4 w-4" /></button>}
        {moderationInbox && canManageShared && isEligibleForAutoReview(record) && <label className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-xs font-bold text-slate-700"><input type="checkbox" checked={selected} onChange={onSelect} disabled={busy} data-testid={`checkbox-select-moderation-${record.id}`} aria-label={`Chọn ${record.title} để duyệt tự động`} />Chọn</label>}
        {!local && canManageShared && (moderationInbox
          ? isEligibleForAutoReview(record) && <><button type="button" onClick={onAutoReview} disabled={busy} data-testid={`button-auto-review-${record.id}`} className="rounded-lg bg-teal-700 px-2.5 py-1.5 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-40">Duyệt tự động</button><button type="button" onClick={onReview} disabled={busy} data-testid={`button-manual-review-${record.id}`} className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-50 disabled:opacity-40">Duyệt thủ công</button></>
          : <button type="button" onClick={onReview} disabled={busy} data-testid={`button-review-${record.id}`} className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-indigo-800 hover:bg-indigo-50 disabled:opacity-40">Duyệt nguồn</button>)}
        <button type="button" onClick={onToggle} disabled={!canManage || busy || (record.status !== "published" && !publicationAllowed)} data-testid={`button-toggle-${record.id}`} className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#a31932] hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-40">{local ? record.status === "published" ? "Ẩn preview cục bộ" : "Hiện preview cục bộ" : record.status === "published" ? "Rút khỏi công khai" : "Xuất bản"}</button>
        <button type="button" onClick={onDelete} disabled={!canManage || busy} data-testid={`button-delete-${record.id}`} aria-label={`Xóa ${record.title}`} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-700 disabled:cursor-not-allowed disabled:opacity-40"><Trash2 className="h-4 w-4" /></button>
      </div>
    </div>
    {!local && record.status !== "published" && !publicationAllowed && <p className="mt-3 text-xs text-amber-800">{record.reviewStatus !== "approved" ? "Chỉ có thể xuất bản sau khi nội dung được duyệt." : "Thông tin tuyển sinh cần được xác minh trước khi xuất bản."}</p>}
  </article>;
}

function ReviewDialog({ record, admissions, busy, onClose, onSubmit }: {
  record: DesignContentRecord; admissions: boolean; busy: boolean; onClose: () => void;
  onSubmit: (input: DesignContentReviewInput) => Promise<void>;
}) {
  const [decision, setDecision] = useState<"approved" | "rejected">("approved");
  const [sourceDate, setSourceDate] = useState(record.submittedSourceDate ?? record.sourceDate ?? "");
  const [sourceLevel, setSourceLevel] = useState<DesignContentReviewInput["sourceLevel"]>(record.sourceLevel ?? undefined);
  const [evidence, setEvidence] = useState(record.evidence ?? "");
  const [notes, setNotes] = useState("");
  const [humanChecked, setHumanChecked] = useState(false);
  const [error, setError] = useState("");
  const submit = async () => {
    if (!humanChecked) { setError("Hãy xác nhận bạn đã trực tiếp kiểm tra nguồn trước khi ghi nhận quyết định."); return; }
    if (decision === "approved" && admissions && !safeContentUrl(record.sourceUrl)) { setError("Không thể duyệt thông tin tuyển sinh khi chưa có URL nguồn http(s) hợp lệ."); return; }
    if (decision === "approved" && admissions) {
      const parsedDate = /^\d{4}-\d{2}-\d{2}$/.test(sourceDate) && !Number.isNaN(Date.parse(`${sourceDate}T00:00:00Z`)) &&
        new Date(`${sourceDate}T00:00:00Z`).toISOString().slice(0, 10) === sourceDate;
      if (!parsedDate) { setError("Thông tin tuyển sinh cần ngày nguồn chính xác theo định dạng YYYY-MM-DD."); return; }
      if (!sourceLevel) { setError("Chọn cấp độ nguồn chính thức."); return; }
      if (!evidence.trim()) { setError("Nhập trích dẫn hoặc bằng chứng chính xác từ nguồn."); return; }
    }
    setError("");
    try {
      await onSubmit({
        expectedVersion: record.version,
        decision,
        ...(sourceDate ? { sourceDate } : {}),
        ...(sourceLevel ? { sourceLevel } : {}),
        ...(evidence.trim() ? { evidence: evidence.trim() } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
      });
    } catch (failure) {
      setError(discoveryErrorMessage(failure));
    }
  };
  return <ModalFrame title="Xác minh nguồn và quyết định duyệt" onClose={onClose} testId="dialog-review">
    <div className="space-y-4">
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm"><p className="font-bold text-slate-900">{record.title}</p><p className="mt-1 break-all text-xs text-slate-600">{record.sourceUrl || "Chưa có URL nguồn"}</p></div>
      {admissions && <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1.5 text-sm font-semibold">Ngày của nguồn chính thức<input type="date" value={sourceDate} onChange={e => setSourceDate(e.target.value)} data-testid="input-review-source-date" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal" />{record.submittedSourceDate && <span className="block text-xs font-normal text-slate-500">Ngày trường gửi kèm: {record.submittedSourceDate}. Hãy đối chiếu và xác nhận ngày từ nguồn, không mặc nhiên chấp nhận gợi ý.</span>}</label>
        <label className="space-y-1.5 text-sm font-semibold">Cấp độ nguồn<select value={sourceLevel ?? ""} onChange={e => setSourceLevel((e.target.value || undefined) as DesignContentReviewInput["sourceLevel"])} data-testid="select-review-source-level" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal"><option value="">Chọn cấp độ</option><option value="school">Trường</option><option value="ministry">Bộ/ngành</option><option value="official_document">Văn bản chính thức</option></select></label>
        <label className="space-y-1.5 text-sm font-semibold sm:col-span-2">Bằng chứng/trích dẫn chính xác từ nguồn<textarea value={evidence} onChange={e => setEvidence(e.target.value)} rows={4} data-testid="input-review-evidence" placeholder="Trích dẫn đúng nội dung hoặc chỉ rõ bảng/mục/số trang để đối chiếu." className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal" /></label>
      </div>}
      <label className="space-y-1.5 text-sm font-semibold">Ghi chú kiểm duyệt (không bắt buộc)<textarea value={notes} onChange={e => setNotes(e.target.value)} rows={2} data-testid="input-review-notes" className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 font-normal" /></label>
      <label className="flex items-start gap-2 rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-sm text-indigo-950"><input type="checkbox" checked={humanChecked} onChange={e => setHumanChecked(e.target.checked)} data-testid="checkbox-human-verification" className="mt-1" /><span><strong>Tôi đã trực tiếp đối chiếu</strong> nội dung với nguồn được dẫn; đây là quyết định kiểm duyệt của con người.</span></label>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <label className="flex items-center gap-2 text-sm font-semibold"><span>Quyết định</span><select value={decision} onChange={e => setDecision(e.target.value as "approved" | "rejected")} data-testid="select-review-decision" className="rounded-lg border border-slate-200 bg-white px-2.5 py-2"><option value="approved">Duyệt và xác minh</option><option value="rejected">Từ chối</option></select></label>
        <button type="button" onClick={() => void submit()} disabled={busy} data-testid="button-submit-review" className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-700 px-4 py-2.5 text-sm font-bold text-white hover:bg-indigo-800 disabled:opacity-50"><ShieldCheck className="h-4 w-4" />{busy ? "Đang gửi…" : decision === "approved" ? "Xác nhận duyệt" : "Ghi nhận từ chối"}</button>
      </div>
      {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800">{error}</p>}
      {admissions && <p className="text-xs leading-5 text-slate-500">Chỉ duyệt thông tin tuyển sinh khi có URL, ngày, cấp độ và bằng chứng chính xác. Trạng thái xác minh do máy chủ ghi nhận từ quyết định duyệt; không thể đặt từ biểu mẫu nội dung.</p>}
    </div>
  </ModalFrame>;
}

function HistoryDialog({ record, principalId, authorized, isCurrentlyAuthorized, onClose, load }: {
  record: DesignContentRecord; onClose: () => void;
  principalId: string | null; authorized: boolean;
  isCurrentlyAuthorized: (principalId: string) => boolean;
  load: (id: string) => Promise<DesignContentHistoryEntry[]>;
}) {
  const [history, setHistory] = useState<DesignContentHistoryEntry[]>([]);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const loadRef = useRef(load);
  const requestContext = useRef({ principalId, authorized });
  requestContext.current = { principalId, authorized };
  useEffect(() => { loadRef.current = load; }, [load]);
  useEffect(() => {
    let active = true;
    const requestPrincipalId = principalId;
    setLoading(true);
    setError("");
    void loadRef.current(record.id)
      .then(entries => {
        if (active && requestContext.current.authorized && requestContext.current.principalId === requestPrincipalId &&
          requestPrincipalId && isCurrentlyAuthorized(requestPrincipalId)) setHistory(entries);
      })
      .catch(failure => {
        if (active && requestContext.current.authorized && requestContext.current.principalId === requestPrincipalId &&
          requestPrincipalId && isCurrentlyAuthorized(requestPrincipalId)) setError(discoveryErrorMessage(failure));
      })
      .finally(() => {
        if (active && requestContext.current.authorized && requestContext.current.principalId === requestPrincipalId &&
          requestPrincipalId && isCurrentlyAuthorized(requestPrincipalId)) setLoading(false);
      });
    return () => { active = false; };
  }, [record.id, principalId]);
  return <ModalFrame title={`Lịch sử · ${record.title}`} onClose={onClose} testId="dialog-history">
    {loading ? <p className="text-sm text-slate-500">Đang tải lịch sử…</p> : error ? <p role="alert" className="text-sm text-rose-800">{error}</p> : history.length ? <ol className="max-h-[65vh] space-y-3 overflow-y-auto">
      {history.map(item => <li key={item.id} className="rounded-xl border border-slate-200 p-3" data-testid={`history-entry-${item.id}`}>
        <div className="flex flex-wrap justify-between gap-2"><strong className="text-sm">{item.action} · phiên bản {item.version}</strong><time className="text-xs text-slate-500">{new Date(item.changedAt).toLocaleString()}</time></div>
        <p className="mt-1 text-xs text-slate-600">Thực hiện bởi {item.changedBy}</p>
        <details className="mt-2"><summary className="cursor-pointer text-xs font-semibold text-indigo-800">Xem ảnh chụp phiên bản</summary><pre className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-slate-950 p-3 text-xs text-slate-100">{JSON.stringify(item.snapshot, null, 2)}</pre></details>
      </li>)}
    </ol> : <p className="text-sm text-slate-500">{error ? "" : "Chưa có lịch sử thay đổi."}</p>}
  </ModalFrame>;
}

function ModalFrame({ title, onClose, testId, children }: { title: string; onClose: () => void; testId: string; children: ReactNode }) {
  return <div className="fixed inset-0 z-[80] flex items-start justify-center overflow-y-auto bg-[#172235]/55 p-3 backdrop-blur-sm md:p-8">
    <section role="dialog" aria-modal="true" aria-label={title} data-testid={testId} className="my-4 w-full max-w-2xl rounded-2xl bg-[#fffdfa] p-5 shadow-2xl md:p-7">
      <header className="mb-5 flex items-start justify-between gap-4"><h2 className="text-xl font-extrabold text-[#172235]">{title}</h2><button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button></header>
      {children}
    </section>
  </div>;
}

type AdmissionsView = "inbox" | "platform";
type AutoReviewBatchFeedback = {
  principalId: string;
  total: number;
  completed: number;
  aborted: boolean;
  byId: Record<string, AutoReviewFeedbackItem>;
};

export default function DiscoveryManagementPage({ group }: { group: GroupKey }) {
  const config = GROUPS[group];
  const content = useDesignContent();
  const { records, error, adminError, isLoading, access, principalId, refresh, refreshRecord, saveRecord, deleteRecord, reviewRecord, autoReviewRecord, setPublication, getHistory } = content;
  const schoolParams = {};
  const schoolQuery = useListSchools(schoolParams, { query: { queryKey: getListSchoolsQueryKey(schoolParams) } });
  const schools = (schoolQuery.data ?? []) as SchoolOption[];
  const industryQuery = useJobIndustries();
  const industries = industryQuery.data ?? [];
  const [search, setSearch] = useState("");
  const [kindFilter, setKindFilter] = useState<DesignContentKind | "all">("all");
  const [statusFilter, setStatusFilter] = useState<"all" | "draft" | "published">("all");
  const [reviewFilter, setReviewFilter] = useState<"all" | "pending" | "approved" | "rejected">("pending");
  const [admissionsView, setAdmissionsView] = useState<AdmissionsView>("inbox");
  const [selectedSubmissions, setSelectedSubmissions] = useState<Set<string>>(() => new Set());
  const [autoReviewFeedback, setAutoReviewFeedback] = useState<AutoReviewBatchFeedback | null>(null);
  const [autoBatchRunning, setAutoBatchRunning] = useState(false);
  const [editing, setEditing] = useState<DesignContentRecord | null>(null);
  const [creating, setCreating] = useState(false);
  const [editorOrigin, setEditorOrigin] = useState<"shared" | "preview">("shared");
  const [capturedPrincipalId, setCapturedPrincipalId] = useState<string | null>(null);
  const [reviewing, setReviewing] = useState<DesignContentRecord | null>(null);
  const [historyRecord, setHistoryRecord] = useState<DesignContentRecord | null>(null);
  const [saving, setSaving] = useState(false);
  const [pendingRecord, setPendingRecord] = useState<string | null>(null);
  const [staleRecordId, setStaleRecordId] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [actionError, setActionError] = useState("");
  const canManageShared = access === "authorized";
  const authSnapshotRef = useRef({ principalId, access });
  authSnapshotRef.current = { principalId, access };
  const isPrincipalCurrentlyAuthorized = (candidatePrincipalId: string) =>
    canShowSharedDialog(authSnapshotRef.current.access, authSnapshotRef.current.principalId, candidatePrincipalId);
  const previousPrincipalId = useRef(principalId);
  useEffect(() => {
    const switchedPrincipal = previousPrincipalId.current !== principalId;
    previousPrincipalId.current = principalId;
    if (!switchedPrincipal && access === "authorized") return;
    setReviewing(null);
    setHistoryRecord(null);
    setPendingRecord(null);
    setSelectedSubmissions(new Set());
    setAutoReviewFeedback(null);
    setAutoBatchRunning(false);
    setActionError("");
    setNotice("");
    if (editorOrigin !== "preview") {
      setEditing(null);
      setCreating(false);
      setSaving(false);
      setStaleRecordId(null);
    }
    setCapturedPrincipalId(null);
  }, [access, principalId, editorOrigin]);
  useEffect(() => {
    if (group === "admissions" && admissionsView === "inbox" && access === "authorized") return;
    setSelectedSubmissions(new Set());
    setAutoReviewFeedback(null);
  }, [access, principalId, admissionsView, group]);
  const hasCapturedAdminAccess = canShowSharedDialog(access, principalId, capturedPrincipalId);
  const showLocalEditor = canShowPreviewDialog(import.meta.env.DEV, editorOrigin) &&
    (creating || editing?.origin === "preview");
  const showSharedEditor = editorOrigin === "shared" && hasCapturedAdminAccess &&
    (creating || (!!editing && editing.origin !== "preview"));
  const showReviewDialog = !!reviewing && hasCapturedAdminAccess;
  const showHistoryDialog = !!historyRecord && hasCapturedAdminAccess;
  const visibleAutoReviewFeedback = autoReviewFeedback && canShowSharedDialog(access, principalId, autoReviewFeedback.principalId)
    ? autoReviewFeedback : null;
  const inlineConflict = editorConflictMessage(actionError, staleRecordId, editing);
  const production = !import.meta.env.DEV;
  const groupRecords = useMemo(() => records.filter(record => config.kinds.includes(record.kind)), [records, config.kinds]);
  const inboxMode = group === "admissions" && admissionsView === "inbox";
  const viewRecords = useMemo(() => group === "admissions" && admissionsView === "platform"
    ? groupRecords.filter(record => !isSchoolNewsSubmission(record))
    : inboxMode ? groupRecords.filter(isSchoolNewsSubmission) : groupRecords, [group, groupRecords, admissionsView, inboxMode]);
  const visible = useMemo(() => viewRecords.filter(record => {
    if (inboxMode && access !== "authorized" && record.reviewStatus === "pending") return false;
    const term = search.trim().toLocaleLowerCase("vi");
    const matchesTerm = !term || [record.title, record.summary, record.schoolName ?? "", record.sourceUrl, record.tags.join(" "), DESIGN_CONTENT_KINDS[record.kind], record.submittedSourceDate ?? "", record.autoReviewReport?.message ?? "", record.autoReviewReport?.reasonCodes.join(" ") ?? ""].join(" ").toLocaleLowerCase("vi").includes(term);
    return matchesTerm && (inboxMode
      ? (reviewFilter === "all" || record.reviewStatus === reviewFilter)
      : (kindFilter === "all" || record.kind === kindFilter) && (statusFilter === "all" || record.status === statusFilter));
  }), [viewRecords, search, kindFilter, statusFilter, reviewFilter, inboxMode, access]);
  const publishedCount = groupRecords.filter(record => record.status === "published").length;
  const draftCount = groupRecords.length - publishedCount;
  const visibleEligible = visible.filter(isEligibleForAutoReview);
  const selectedVisibleCount = visibleEligible.filter(record => selectedSubmissions.has(record.id)).length;
  const selectedRecords = groupRecords.filter(record => selectedSubmissions.has(record.id) && isEligibleForAutoReview(record));
  const doSave = async (input: DesignContentInput) => {
    if (input.origin === "preview" && production) { setActionError("Bản xem trước cục bộ chỉ có thể chỉnh sửa trong môi trường phát triển."); return; }
    const sharedPrincipalId = input.origin === "preview" ? null : principalId;
    if (sharedPrincipalId && !canShowSharedDialog(access, principalId, capturedPrincipalId)) return;
    try {
      const previous = input.id ? groupRecords.find(record => record.id === input.id && record.origin === input.origin) : undefined;
      const duplicate = groupRecords.find(record => record.origin === input.origin && record.kind === input.kind &&
        record.title.trim().toLocaleLowerCase("vi") === input.title.trim().toLocaleLowerCase("vi") &&
        record.id !== input.id);
      if (duplicate) {
        setActionError("Đã có nội dung cùng loại với tiêu đề này. Hãy đổi tiêu đề để tránh tạo bản trùng.");
        return;
      }
      setSaving(true);
      const saved = await saveRecord(input);
      if (sharedPrincipalId && !canShowSharedDialog(
        authSnapshotRef.current.access,
        authSnapshotRef.current.principalId,
        sharedPrincipalId,
      )) return;
      setNotice(input.origin === "preview"
        ? "Đã lưu LOCAL ONLY trên trình duyệt này. Không có nội dung nào được nhập vào CMS dùng chung."
        : input.id
          ? previous?.status === "published"
            ? "Đã lưu nội dung dùng chung. Bản đang xuất bản đã được rút về bản nháp; cần duyệt và xác minh lại trước khi xuất bản."
            : "Đã lưu nội dung dùng chung dưới dạng bản nháp. Quyết định duyệt và bằng chứng trước đó đã được đặt lại."
          : "Đã tạo bản nháp dùng chung; nội dung đang chờ duyệt.");
      setActionError("");
      setStaleRecordId(null);
      setEditing(null);
      setCreating(false);
      setCapturedPrincipalId(null);
      await refresh();
      if (saved.origin === "shared" && (saved.status !== "draft" || saved.reviewStatus !== "pending" || saved.verificationStatus !== "unverified")) setNotice("Đã lưu nội dung. Hãy tải lại trạng thái; nội dung chỉnh sửa cần quay về bản nháp chưa xác minh.");
    } catch (failure) {
      const sameSharedPrincipal = !sharedPrincipalId || canShowSharedDialog(
        authSnapshotRef.current.access,
        authSnapshotRef.current.principalId,
        sharedPrincipalId,
      );
      if (sameSharedPrincipal) {
        setActionError(discoveryErrorMessage(failure));
        if (input.id && /409|thay đổi|phiên bản mới nhất/i.test(discoveryErrorMessage(failure))) setStaleRecordId(input.id);
      }
    } finally { setSaving(false); }
  };
  const toggle = async (record: DesignContentRecord) => {
    const nextStatus = record.status === "published" ? "draft" : "published";
    const operationPrincipalId = principalId;
    if (record.origin !== "preview" && !canShowSharedDialog(access, principalId, operationPrincipalId)) return;
    if (record.origin !== "preview" && nextStatus === "published" && !isPublicationAllowed(record)) {
      setActionError(record.reviewStatus !== "approved"
        ? "Chỉ có thể xuất bản sau khi nội dung được người kiểm duyệt duyệt."
        : "Thông tin tuyển sinh cần được xác minh bởi người kiểm duyệt trước khi xuất bản.");
      return;
    }
    setPendingRecord(record.id);
    try {
      if (record.origin === "preview") {
        await saveRecord({ ...record, status: nextStatus, origin: "preview", verificationStatus: "unverified" });
        setNotice(nextStatus === "published" ? "Đã bật bản xem trước LOCAL ONLY trong trình duyệt này." : "Đã ẩn bản xem trước LOCAL ONLY.");
      } else {
        await setPublication(record.id, record.version, nextStatus);
        if (!canShowSharedDialog(authSnapshotRef.current.access, authSnapshotRef.current.principalId, operationPrincipalId)) return;
        setNotice(nextStatus === "published" ? "Nội dung dùng chung đã được xuất bản." : "Nội dung đã được rút khỏi công khai.");
      }
      setActionError("");
    } catch (failure) {
      if (record.origin === "preview" || canShowSharedDialog(authSnapshotRef.current.access, authSnapshotRef.current.principalId, operationPrincipalId)) {
        setActionError(discoveryErrorMessage(failure));
      }
    }
    finally { setPendingRecord(null); }
  };
  const remove = async (record: DesignContentRecord) => {
    const operationPrincipalId = principalId;
    if (record.origin !== "preview" && !canShowSharedDialog(access, principalId, operationPrincipalId)) return;
    const message = record.origin === "preview"
      ? `Xóa “${record.title}” khỏi bản xem trước LOCAL ONLY trên trình duyệt này?`
      : `Xóa “${record.title}” khỏi nội dung dùng chung? Thao tác được lưu vào lịch sử kiểm toán.`;
    if (!window.confirm(message)) return;
    setPendingRecord(record.id);
    try {
      await deleteRecord(record.id);
      if (record.origin !== "preview" && !canShowSharedDialog(authSnapshotRef.current.access, authSnapshotRef.current.principalId, operationPrincipalId)) return;
      setNotice(record.origin === "preview" ? "Đã xóa bản xem trước cục bộ khỏi trình duyệt này." : "Đã xóa mềm nội dung dùng chung; thao tác được lưu trong lịch sử.");
      setActionError("");
    } catch (failure) {
      if (record.origin === "preview" || canShowSharedDialog(authSnapshotRef.current.access, authSnapshotRef.current.principalId, operationPrincipalId)) {
        setActionError(discoveryErrorMessage(failure));
      }
    }
    finally { setPendingRecord(null); }
  };
  const submitReview = async (input: DesignContentReviewInput) => {
    if (!reviewing) return;
    const operationPrincipalId = principalId;
    if (!canShowSharedDialog(access, principalId, capturedPrincipalId)) return;
    const record = reviewing;
    setPendingRecord(record.id);
    try {
      const reviewed = await reviewRecord(record.id, input);
      if (!canShowSharedDialog(authSnapshotRef.current.access, authSnapshotRef.current.principalId, operationPrincipalId)) return;
      setNotice(input.decision === "approved" ? "Đã ghi nhận quyết định duyệt và xác minh từ người kiểm duyệt." : "Đã ghi nhận từ chối nội dung.");
      setReviewing(null);
      setCapturedPrincipalId(null);
      setActionError("");
      await refresh();
      if (reviewed.verificationStatus === "verified") setNotice("Máy chủ đã ghi nhận nội dung được duyệt và xác minh.");
    } finally { setPendingRecord(null); }
  };
  const runAutomaticReview = async (items: DesignContentRecord[]) => {
    const operationPrincipalId = principalId;
    if (!operationPrincipalId || !canShowSharedDialog(access, principalId, operationPrincipalId) || autoBatchRunning) return;
    const batch = selectAutoReviewBatch(items.filter(isEligibleForAutoReview));
    if (!batch.length) return;
    setAutoBatchRunning(true);
    setActionError("");
    setAutoReviewFeedback({ principalId: operationPrincipalId, total: batch.length, completed: 0, aborted: false, byId: {} });
    let terminalDeniedDuringBatch = false;
    try {
      const outcome = await runAutoReviewBatch(
        batch,
        async record => {
          setPendingRecord(record.id);
          try {
            return await autoReviewRecord(record.id, record.version);
          } finally {
            setPendingRecord(current => current === record.id ? null : current);
          }
        },
        () => isPrincipalCurrentlyAuthorized(operationPrincipalId),
        (record, result, completed, total) => {
          if (!result.ok && isTerminalReviewDenial(result.error)) {
            terminalDeniedDuringBatch = true;
            return;
          }
          if (!isPrincipalCurrentlyAuthorized(operationPrincipalId)) return;
          const feedback: AutoReviewFeedbackItem = result.ok
            ? {
              outcome: (result.result as Awaited<ReturnType<typeof autoReviewRecord>>).result.outcome,
              report: (result.result as Awaited<ReturnType<typeof autoReviewRecord>>).result,
            }
            : { outcome: "error", message: discoveryErrorMessage(result.error) };
          setAutoReviewFeedback(current => current?.principalId === operationPrincipalId
            ? { ...current, completed, total, byId: { ...current.byId, [record.id]: feedback } }
            : { principalId: operationPrincipalId, completed, total, aborted: false, byId: { [record.id]: feedback } });
          setSelectedSubmissions(current => {
            const next = new Set(current);
            next.delete(record.id);
            return next;
          });
        },
      );
      if (!terminalDeniedDuringBatch && isPrincipalCurrentlyAuthorized(operationPrincipalId)) {
        setAutoReviewFeedback(current => current?.principalId === operationPrincipalId
          ? { ...current, aborted: outcome.aborted }
          : current);
        await refresh();
      }
    } finally {
      setAutoBatchRunning(false);
      setPendingRecord(null);
    }
  };
  const reloadStaleEditor = async () => {
    const operationPrincipalId = principalId;
    if (!staleRecordId || !canShowSharedDialog(access, principalId, capturedPrincipalId)) return;
    try {
      const fresh = await refreshRecord(staleRecordId);
      if (!canShowSharedDialog(authSnapshotRef.current.access, authSnapshotRef.current.principalId, operationPrincipalId)) return;
      if (!fresh) { setActionError("Nội dung không còn trong danh sách mới nhất. Đóng trình sửa và tải lại danh sách."); return; }
      setEditing(fresh);
      setStaleRecordId(null);
      setActionError("");
      setNotice("Đã tải phiên bản mới nhất; hãy rà soát lại nội dung trước khi lưu.");
    } catch (failure) { setActionError(discoveryErrorMessage(failure)); }
  };

  return <div className="mx-auto max-w-7xl space-y-6 pb-12">
    {import.meta.env.DEV && <div className="rounded-2xl border border-[#e8c99e] bg-[#fff8ec] p-4 md:p-5" data-testid="banner-preview-only">
      <div className="flex items-start gap-3"><div className="rounded-xl bg-[#f4dfbd] p-2 text-[#80551b]"><AlertTriangle className="h-5 w-5" /></div><div className="min-w-0 flex-1">
        <p className="font-bold text-[#5e421e]">Bản xem trước LOCAL ONLY — lưu trên trình duyệt này</p>
      <p className="mt-1 text-sm leading-6 text-[#755d3b]">Nội dung cục bộ được giữ tách biệt, luôn chưa xác minh và không tự động nhập/chuyển vào CMS dùng chung. Dữ liệu dùng chung chỉ được sửa sau khi máy chủ xác nhận membership SUPER_ADMIN cho phiên Clerk.</p>
      </div><Badge className="hidden shrink-0 border border-[#e8c99e] bg-white/70 text-[#80551b] sm:flex">LOCAL ONLY</Badge></div>
    </div>}

    <header className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
      <div>
        <div className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[.18em] text-[#ba1c36]"><BookOpen className="h-4 w-4" />{config.eyebrow}</div>
        <h1 className="text-3xl font-extrabold tracking-tight text-[#172235] md:text-4xl">{config.title}</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">{config.description}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <Link href={config.publicPath} data-testid="link-public-preview" className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-[#172235] hover:border-slate-300 hover:bg-slate-50"><ExternalLink className="h-4 w-4" />Mở trang công khai</Link>
        {canManageShared && (group !== "admissions" || admissionsView === "platform") && <button type="button" disabled={!!adminError || isLoading} onClick={() => { setEditorOrigin("shared"); setCapturedPrincipalId(principalId); setActionError(""); setCreating(true); }} data-testid="button-create-content" className="inline-flex items-center gap-2 rounded-xl bg-[#ba1c36] px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-[#a31932] disabled:cursor-not-allowed disabled:opacity-50"><Plus className="h-4 w-4" />{group === "admissions" ? "Tạo nội dung nền tảng" : "Tạo nội dung dùng chung"}</button>}
        {import.meta.env.DEV && <button type="button" onClick={() => { setEditorOrigin("preview"); setCapturedPrincipalId(null); setActionError(""); setCreating(true); }} data-testid="button-create-local-preview" className="inline-flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-sm font-bold text-amber-950 hover:bg-amber-100"><Plus className="h-4 w-4" />Tạo preview LOCAL ONLY</button>}
      </div>
    </header>

    {!canManageShared && <section className="flex flex-col gap-3 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-950 sm:flex-row sm:items-center sm:justify-between" data-testid="banner-readonly-signin">
      <div><p className="font-bold">{access === "loading" ? "Đang xác nhận quyền quản trị với máy chủ…" : access === "signed-out" ? "Chế độ xem — cần đăng nhập để quản trị nội dung dùng chung" : access === "unauthorized" ? "Phiên Clerk không hợp lệ — cần đăng nhập lại" : access === "forbidden" ? "Chế độ chỉ đọc — máy chủ chưa xác nhận quyền quản trị" : "Chế độ chỉ đọc — chưa thể xác nhận quyền quản trị"}</p>
        <p className="mt-1 leading-5">{access === "signed-out" ? "Đăng nhập Clerk để yêu cầu máy chủ kiểm tra quyền quản trị. Không dùng danh tính trình duyệt mẫu." : access === "forbidden" || access === "unauthorized" ? adminError : access === "error" ? adminError ?? "Thử tải lại sau khi dịch vụ khả dụng." : "Danh sách công khai chỉ để tham khảo; mọi thao tác dùng chung đang bị khóa."}</p>
      </div>
      <div className="flex shrink-0 gap-2">{(access === "signed-out" || access === "unauthorized") && <Link href="/login" data-testid="link-signin-discovery" className="rounded-xl bg-indigo-800 px-4 py-2 font-bold text-white hover:bg-indigo-900">{access === "unauthorized" ? "Đăng nhập lại" : "Đăng nhập"}</Link>}<button type="button" onClick={() => void refresh()} className="rounded-xl border border-indigo-300 px-4 py-2 font-bold hover:bg-white">Tải lại</button></div>
    </section>}

    {group === "admissions" && <section className="space-y-3" aria-label="Chế độ quản lý tuyển sinh">
      <div role="tablist" aria-label="Danh mục nội dung tuyển sinh" className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-2">
        <button type="button" role="tab" aria-selected={admissionsView === "inbox"} onClick={() => { setAdmissionsView("inbox"); setSearch(""); setReviewFilter("pending"); }} data-testid="tab-school-submissions" className={`rounded-xl px-4 py-2.5 text-sm font-bold ${admissionsView === "inbox" ? "bg-[#172235] text-white" : "text-slate-600 hover:bg-slate-100"}`}>Hộp thư trường gửi <span className="ml-1 rounded-full bg-white/15 px-2 py-0.5 text-xs">Thật {canManageShared ? groupRecords.filter(record => isSchoolNewsSubmission(record) && record.reviewStatus === "pending").length : "—"} · Minh họa {admissionsDemoUniversities.length}</span></button>
        <button type="button" role="tab" aria-selected={admissionsView === "platform"} onClick={() => { setAdmissionsView("platform"); setSearch(""); setKindFilter("all"); setStatusFilter("all"); }} data-testid="tab-platform-content" className={`rounded-xl px-4 py-2.5 text-sm font-bold ${admissionsView === "platform" ? "bg-[#172235] text-white" : "text-slate-600 hover:bg-slate-100"}`}>Nội dung nền tảng & preview <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700">{groupRecords.filter(record => !isSchoolNewsSubmission(record)).length}</span></button>
      </div>
      {admissionsView === "inbox" && <div className="flex flex-col gap-3 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div><p className="text-sm font-bold text-violet-950">Tin do trường gửi · kiểm duyệt trước khi xuất bản</p><p className="mt-1 text-xs leading-5 text-violet-900">Duyệt tự động chỉ chấp thuận khi xác minh được nguồn chính thức. Trường hợp thiếu căn cứ sẽ chuyển sang duyệt thủ công. Xuất bản luôn là thao tác riêng.</p>
          {visibleAutoReviewFeedback && <p role="status" data-testid="status-auto-review-batch" className="mt-2 text-xs font-semibold text-violet-950">Tiến độ: {visibleAutoReviewFeedback.completed}/{visibleAutoReviewFeedback.total} · {visibleAutoReviewFeedback.aborted ? "Đã dừng do quyền truy cập hoặc danh tính thay đổi." : autoBatchRunning ? "Đang xử lý tuần tự từng mục." : "Đã hoàn tất."}</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={!visibleEligible.length || !canManageShared || autoBatchRunning} onClick={() => setSelectedSubmissions(current => {
            let next = new Set(current);
            const allVisibleSelected = visibleEligible.length > 0 && visibleEligible.every(record => next.has(record.id));
            if (allVisibleSelected) visibleEligible.forEach(record => next.delete(record.id));
            else for (const record of visibleEligible) next = updateAutoReviewSelection(next, record, true);
            return next;
          })} data-testid="button-select-visible-submissions" className="rounded-xl border border-violet-300 bg-white px-3.5 py-2 text-xs font-bold text-violet-950 disabled:opacity-40">{selectedVisibleCount === visibleEligible.length && visibleEligible.length ? "Bỏ chọn đang hiển thị" : "Chọn tin chờ hiển thị"}</button>
          <button type="button" disabled={!canManageShared || !selectedRecords.length || autoBatchRunning} onClick={() => void runAutomaticReview(selectedRecords)} data-testid="button-auto-review-selected" className="rounded-xl bg-teal-700 px-3.5 py-2 text-xs font-bold text-white hover:bg-teal-800 disabled:opacity-40">{autoBatchRunning ? "Đang duyệt tự động…" : `Duyệt tự động · ${selectedRecords.length}`}</button>
          <button type="button" disabled={!canManageShared || selectedRecords.length !== 1 || autoBatchRunning} onClick={() => {
            const record = selectedRecords[0];
            if (!canManageShared || !record) return;
            setActionError("");
            setCapturedPrincipalId(principalId);
            setReviewing(record);
          }} data-testid="button-manual-review-selected" className="rounded-xl border border-violet-300 bg-white px-3.5 py-2 text-xs font-bold text-violet-950 hover:bg-violet-50 disabled:opacity-40">Duyệt thủ công</button>
        </div>
      </div>}
    </section>}

    {inboxMode && <section aria-labelledby="real-school-inbox-title" className="flex flex-col gap-2 rounded-xl border border-violet-200 bg-violet-50/50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 id="real-school-inbox-title" className="text-sm font-extrabold text-violet-950">Hộp thư thật · nội dung do trường gửi qua máy chủ</h2>
        <p className="mt-0.5 text-xs leading-5 text-violet-900">Danh sách bên dưới dùng nguồn và trạng thái kiểm duyệt thực; hàng đợi minh họa được tách riêng và không tham gia quy trình này.</p>
      </div>
      {canManageShared
        ? <span className="shrink-0 rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs font-bold text-violet-950" data-testid="status-real-pending-count">Chờ duyệt thật · {viewRecords.filter(record => record.reviewStatus === "pending").length}</span>
        : <span className="shrink-0 rounded-lg border border-violet-200 bg-white px-3 py-2 text-xs font-semibold text-violet-800">Số tin chờ duyệt thật chỉ hiển thị khi máy chủ xác nhận quyền quản trị</span>}
    </section>}

    <div className="grid gap-3 sm:grid-cols-3">
      {(inboxMode
        ? [
          { label: "Tin trường gửi", value: canManageShared ? viewRecords.length : "—", accent: "text-[#172235]" },
          { label: "Chờ kiểm duyệt", value: canManageShared ? viewRecords.filter(record => record.reviewStatus === "pending").length : "—", accent: "text-amber-800" },
          { label: "Đã duyệt / từ chối", value: canManageShared ? viewRecords.filter(record => record.reviewStatus !== "pending").length : "—", accent: "text-emerald-800" },
        ]
        : [{ label: "Tổng nội dung", value: groupRecords.length, accent: "text-[#172235]" }, { label: "Bản nháp", value: draftCount, accent: "text-amber-800" }, { label: "Đã xuất bản", value: publishedCount, accent: "text-emerald-800" }]
      ).map((item, i) =>
        <div key={item.label} data-testid={`stat-discovery-${i}`} className="rounded-xl border border-slate-200 bg-white px-4 py-3.5"><p className="text-xs font-semibold text-slate-500">{item.label}</p><p className={`mt-1 text-2xl font-extrabold ${item.accent}`}>{item.value}</p></div>
      )}
    </div>

    {isLoading && <div className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600" role="status" data-testid="status-discovery-loading">Đang tải nội dung dùng chung và kiểm tra quyền truy cập…</div>}
    <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-[0_8px_24px_rgba(23,34,53,.035)]">
      <div className={`grid gap-3 ${inboxMode ? "md:grid-cols-[minmax(220px,1fr)_220px]" : "md:grid-cols-[minmax(220px,1fr)_220px_190px]"}`}>
        <label className="relative block"><Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><input value={search} onChange={e => setSearch(e.target.value)} data-testid="input-search-discovery" placeholder="Tìm tiêu đề, trường, thẻ..." className="w-full rounded-xl border border-slate-200 bg-[#fffdfa] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#ba1c36] focus:ring-2 focus:ring-rose-100" /></label>
        {inboxMode
          ? <label className="relative"><ArrowDownUp className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><select value={reviewFilter} onChange={e => { setReviewFilter(e.target.value as typeof reviewFilter); setSelectedSubmissions(new Set()); }} data-testid="select-filter-review-status" className="w-full appearance-none rounded-xl border border-slate-200 bg-[#fffdfa] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#ba1c36]"><option value="pending">Chờ duyệt</option><option value="approved">Đã duyệt</option><option value="rejected">Bị từ chối</option><option value="all">Mọi quyết định</option></select></label>
          : <>
            <label className="relative"><Filter className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><select value={kindFilter} onChange={e => setKindFilter(e.target.value as DesignContentKind | "all")} data-testid="select-filter-kind" className="w-full appearance-none rounded-xl border border-slate-200 bg-[#fffdfa] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#ba1c36]">{[["all", "Tất cả loại"], ...config.kinds.map(kind => [kind, DESIGN_CONTENT_KINDS[kind]])].map(([value, label]) => <option value={value} key={value}>{label}</option>)}</select></label>
            <label className="relative"><ArrowDownUp className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" /><select value={statusFilter} onChange={e => setStatusFilter(e.target.value as "all" | "draft" | "published")} data-testid="select-filter-status" className="w-full appearance-none rounded-xl border border-slate-200 bg-[#fffdfa] py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#ba1c36]"><option value="all">Mọi trạng thái</option><option value="draft">Bản nháp</option><option value="published">Đã xuất bản</option></select></label>
          </>}
      </div>
      <p className="mt-3 text-xs text-slate-500" data-testid="text-result-count">{canManageShared || !inboxMode ? `Đang hiển thị ${visible.length} / ${viewRecords.length} mục` : "Danh sách tin trường gửi được giới hạn theo quyền máy chủ"} · cập nhật tự động mỗi 5 giây{inboxMode ? " · danh tính “Trường gửi” lấy từ trường submissionOrigin của máy chủ." : ""}</p>
    </section>

    {(error || adminError || actionError) && <div role="alert" data-testid="status-discovery-error" className="flex items-start gap-3 rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-900"><AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" /><div className="min-w-0 flex-1"><p className="font-bold">Không thể hoàn tất thao tác</p><p className="mt-1">{actionError || adminError || error}</p>{staleRecordId && <button type="button" onClick={() => void reloadStaleEditor()} className="mt-2 rounded-lg bg-rose-900 px-3 py-1.5 text-xs font-bold text-white">Tải phiên bản mới nhất để tiếp tục sửa</button>}<p className="mt-1 text-xs">Không ghi đè khi có lỗi. Đăng nhập lại với Clerk cho lỗi 401; lỗi 403 cần membership SUPER_ADMIN do máy chủ xác nhận.</p></div><button type="button" onClick={() => { setActionError(""); setStaleRecordId(null); void refresh(); }} aria-label="Thử lại" className="rounded-lg p-1 hover:bg-rose-100"><X className="h-4 w-4" /></button></div>}
    {notice && <div role="status" data-testid="status-discovery-success" className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-900"><Check className="h-4 w-4" />{notice}<button type="button" onClick={() => setNotice("")} aria-label="Đóng thông báo" className="ml-auto rounded p-1 hover:bg-emerald-100"><X className="h-4 w-4" /></button></div>}
    {production && <div className="rounded-xl border border-slate-200 bg-slate-100 p-4 text-sm text-slate-600"><CircleHelp className="mr-2 inline h-4 w-4" />Bản preview trên trình duyệt chỉ tồn tại trong DEV. Nội dung công khai ở đây luôn lấy từ API dùng chung.</div>}

    {visible.length ? <div className="grid gap-3 xl:grid-cols-2">{visible.map(record => <RecordCard key={`${record.origin ?? "shared"}-${record.id}`} record={record} canManageShared={canManageShared} busy={autoBatchRunning || pendingRecord === record.id} moderationInbox={inboxMode} selected={selectedSubmissions.has(record.id)} onRefresh={() => void refresh()} onSelect={() => setSelectedSubmissions(current => {
      const next = updateAutoReviewSelection(current, record, !current.has(record.id));
      if (!current.has(record.id) && !next.has(record.id)) setActionError("Có thể chọn tối đa 10 tin đang chờ duyệt cho mỗi lượt tự động.");
      return next;
    })} onAutoReview={() => void runAutomaticReview([record])} autoFeedback={visibleAutoReviewFeedback?.byId[record.id]} onEdit={() => { setActionError(""); setStaleRecordId(null); setEditorOrigin(record.origin === "preview" ? "preview" : "shared"); setCapturedPrincipalId(record.origin === "preview" ? null : principalId); setEditing(record); }} onToggle={() => void toggle(record)} onDelete={() => void remove(record)} onReview={() => { setActionError(""); setCapturedPrincipalId(principalId); setReviewing(record); }} onHistory={() => { setCapturedPrincipalId(principalId); setHistoryRecord(record); }} />)}</div> :
      <div className={`rounded-2xl border border-dashed border-slate-300 bg-white px-6 ${inboxMode ? "py-6" : "py-12"} text-center`} data-testid="empty-discovery">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#f7e8eb] text-[#a31932]"><FilePlus2 className="h-6 w-6" /></div>
        <h2 className="mt-4 text-lg font-bold text-[#172235]">{viewRecords.length ? "Không tìm thấy nội dung phù hợp" : isLoading ? "Đang tải nội dung" : inboxMode ? canManageShared ? "Chưa có tin tuyển sinh do trường gửi" : "Cần xác nhận quyền để xem tin trường gửi" : "Chưa có nội dung trong danh mục này"}</h2>
        <p className="mx-auto mt-1 max-w-md text-sm leading-6 text-slate-500">{viewRecords.length ? "Thử từ khóa hoặc bộ lọc khác." : inboxMode ? canManageShared ? "Tin được gửi bằng quy trình trường học sẽ xuất hiện tại đây để chờ kiểm duyệt." : "Danh sách chờ duyệt thật được bảo vệ. Đăng nhập với quyền Super Admin để xem; 50 tin minh họa vẫn có thể xem bên dưới." : canManageShared ? "Tạo bản nháp dùng chung để bắt đầu quy trình biên tập và duyệt." : "Nội dung dùng chung sẽ xuất hiện khi được xuất bản. Quyền chỉnh sửa chỉ được cấp khi máy chủ xác nhận membership SUPER_ADMIN."}</p>
        {viewRecords.length ? <button type="button" onClick={() => { setSearch(""); setKindFilter("all"); setStatusFilter("all"); setReviewFilter("all"); }} data-testid="button-reset-filters" className="mt-4 rounded-lg px-3 py-2 text-sm font-bold text-[#a31932] hover:bg-rose-50">Xóa bộ lọc</button> : !inboxMode && import.meta.env.DEV && <button type="button" onClick={() => { setEditorOrigin("preview"); setCapturedPrincipalId(null); setCreating(true); }} data-testid="button-empty-create" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-amber-800 px-4 py-2.5 text-sm font-bold text-white"><Plus className="h-4 w-4" />Tạo preview LOCAL ONLY</button>}
      </div>}

    {group === "admissions" && admissionsView === "inbox" && <AdmissionsDemoInbox />}

    <section className="grid gap-4 rounded-2xl border border-slate-200 bg-[#f5f7fa] p-4 md:grid-cols-3 md:p-5">
      <div className="md:col-span-3"><p className="text-xs font-bold uppercase tracking-[.15em] text-slate-500">Điểm quản lý liên quan</p></div>
      {(group === "admissions" ? [
        ["Quản lý trường", "/super-admin/schools", "Thông tin đơn vị trường học"],
        ["Điểm tuyển sinh công khai", "/diem-chuan", "Xem dữ liệu điểm từ nguồn hiện có; không chỉnh sửa tại đây"],
        ["So sánh điểm", "/so-sanh/diem-chuan", "Công cụ so sánh dữ liệu điểm chính thức"],
      ] : group === "career" ? [
        ["Danh mục tuyển dụng", "/super-admin/recruitment-categories", "Nhóm ngành nghề hiện có"],
        ["Nội dung đang vận hành", "/super-admin/content", "Quản lý tin đăng của doanh nghiệp và trường"],
        ["Quản lý tin đăng", "/super-admin/content", "Quản lý tin đăng của doanh nghiệp và trường"],
      ] : [
        ["Quản lý trường", "/super-admin/schools", "Danh mục trường hiện có"],
        ["Tỉnh thành", "/super-admin/provinces", "Danh mục địa phương"],
        ["Khám phá trường", "/truong-hoc", "Danh sách trường công khai"],
      ]).map(([label, href, description]) => <Link key={label} href={href} data-testid={`link-related-${label.replace(/\s/g, "-")}`} className="rounded-xl border border-slate-200 bg-white p-3.5 hover:border-[#ba1c36]/40 hover:shadow-sm">
        <span className="flex items-center justify-between text-sm font-bold text-[#172235]">{label}<ChevronRight className="h-4 w-4 text-[#ba1c36]" /></span><span className="mt-1 block text-xs leading-5 text-slate-500">{description}</span>
      </Link>)}
    </section>

    {(showLocalEditor || showSharedEditor) && <RecordForm key={editing ? `${editing.id}-${editing.version}` : `new-${editorOrigin}`} group={group} record={editing ?? undefined} initialKind={group === "admissions" && admissionsView === "platform" ? "major" : config.kinds[0]} localOnly={editorOrigin === "preview"} saving={saving} serverError={editorOrigin === "shared" ? inlineConflict : null} onReloadLatest={() => void reloadStaleEditor()} industries={industries} industriesLoading={industryQuery.isLoading} industriesError={industryQuery.isError ? industryQuery.error instanceof Error ? industryQuery.error.message : "Không thể tải danh mục ngành nghề." : null} onRetryIndustries={() => { void industryQuery.refetch(); }} schools={schools} schoolsLoading={schoolQuery.isLoading} schoolsError={schoolQuery.isError ? (schoolQuery.error instanceof Error ? schoolQuery.error.message : "Không thể tải danh mục trường.") : null} onRetrySchools={() => { void schoolQuery.refetch(); }} onClose={() => { setCreating(false); setEditing(null); setCapturedPrincipalId(null); }} onSaved={doSave} />}
    {showReviewDialog && reviewing && <ReviewDialog key={`${principalId}-${reviewing.id}`} record={reviewing} admissions={group === "admissions"} busy={pendingRecord === reviewing.id} onClose={() => { setReviewing(null); setCapturedPrincipalId(null); }} onSubmit={submitReview} />}
    {showHistoryDialog && historyRecord && <HistoryDialog key={`${principalId}-${historyRecord.id}`} principalId={principalId} authorized={showHistoryDialog} isCurrentlyAuthorized={isPrincipalCurrentlyAuthorized} record={historyRecord} onClose={() => { setHistoryRecord(null); setCapturedPrincipalId(null); }} load={getHistory} />}
  </div>;
}