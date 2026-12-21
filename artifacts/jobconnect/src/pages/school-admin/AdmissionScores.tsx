import { useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useSearch } from "wouter";
import SchoolAdminLayout from "@/components/layout/SchoolAdminLayout";
import { Provenance, StatusPill, fmtScore } from "@/components/public/ScoreRecord";
import { useEducationAccessGrants, useSchoolAdminSchool } from "@/hooks/use-school-admin-school";
import { useEducationCycles, useEducationPrograms } from "@/hooks/use-education-catalog";
import { getListSchoolsQueryKey, useListSchools } from "@workspace/api-client-react";
import {
  useAdmissionSourceHostMutations, useEditorScores, useSchoolAdmissionSourceHosts,
  useScoreMutations, type AdmissionScore, type AdmissionSourceHostInput,
} from "@/hooks/use-admission-scores";

const blank = { notes: "", programId: "", cycleId: "", publicationScope: "", year: String(new Date().getFullYear()), type: "CUTOFF", methodCode: "", methodLabel: "", combinationCode: "", scaleMax: "30", scoringBasis: "", score: "", sourceUrl: "", sourceTitle: "", sourceDate: "", sourceExcerpt: "" };
const emptyHost: AdmissionSourceHostInput = { hostname: "", evidenceUrl: "", evidenceTitle: "", evidenceExcerpt: "" };
type Form = typeof blank;
const inp = "mt-1 w-full rounded-md border border-[#dfe2e9] bg-white px-3 py-2 text-sm focus:border-[#005aff] focus:outline-none";

export default function SchoolAdminAdmissionScores() {
  const me = useSchoolAdminSchool();
  const access = useEducationAccessGrants();
  const memberships = access.data ?? [];
  const roles = [...me.roles, ...memberships.map((membership) => membership.role)];
  const isPlatform = roles.some((role) => role === "SYSTEM_ADMIN" || role === "SUPER_ADMIN");
  const canEdit = roles.some((role) => ["SYSTEM_ADMIN", "SUPER_ADMIN", "SCHOOL_ADMIN", "ADMISSION_OFFICER"].includes(role));
  const [location, navigate] = useLocation();
  const search = useSearch();
  const searchParams = useMemo(() => new URLSearchParams(search), [search]);
  const schools = useListSchools({}, { query: { enabled: isPlatform, retry: false, queryKey: getListSchoolsQueryKey({}) } });
  const hasSchoolParam = searchParams.has("schoolId");
  const requestedSchoolId = Number(searchParams.get("schoolId"));
  const urlSchool = Number.isSafeInteger(requestedSchoolId) && requestedSchoolId > 0
    ? schools.data?.find((school) => school.id === requestedSchoolId)
    : undefined;
  const schoolId = isPlatform
    ? (hasSchoolParam ? (schools.data ? urlSchool?.id ?? 0 : 0) : me.schoolId)
    : (access.isLoading && hasSchoolParam ? 0 : me.schoolId);
  const schoolName = schools.data?.find((school) => school.id === schoolId)?.name
    ?? (me.schoolId === schoolId ? me.school?.name : undefined);
  const [page, setPage] = useState(1);
  const programs = useEducationPrograms(schoolId);
  const cycles = useEducationCycles(schoolId);
  const list = useEditorScores(schoolId, { page, limit: 20 });
  const hosts = useSchoolAdmissionSourceHosts(schoolId);
  const hostMutations = useAdmissionSourceHostMutations();
  const { create, update, remove, review } = useScoreMutations();
  const [rv, setRv] = useState<{ id: string; expectedRevision: string; status: AdmissionScore["status"]; permissionToPublish: boolean; verifiedOfficialSource: boolean } | null>(null);
  const [editing, setEditing] = useState<string | null>(null);
  const [form, setForm] = useState<Form | null>(null);
  const [hostForm, setHostForm] = useState<AdmissionSourceHostInput | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const scopeRef = useRef(schoolId);
  useLayoutEffect(() => {
    if (scopeRef.current !== schoolId) {
      scopeRef.current = schoolId;
      setPage(1);
      setEditing(null);
      setForm(null);
      setHostForm(null);
      setRv(null);
      setMsg(null);
    }
  }, [schoolId]);
  const denied = !canEdit || [list.error, isPlatform ? null : me.error].some((e) => { const s = (e as { status?: number } | null)?.status; return s === 401 || s === 403; }) || (!isPlatform && me.isError && /40[13]/.test((me.error as Error).message));
  const set = (k: keyof Form, v: string) => setForm((f) => (f ? { ...f, [k]: v } : f));

  const selectSchool = (value: string) => {
    const id = Number(value);
    const selected = schools.data?.find((school) => school.id === id);
    const nextSchoolId = selected?.id ?? 0;
    scopeRef.current = nextSchoolId;
    setPage(1);
    setEditing(null);
    setForm(null);
    setHostForm(null);
    setRv(null);
    setMsg(null);
    const params = new URLSearchParams(search);
    if (selected) params.set("schoolId", String(selected.id));
    else params.delete("schoolId");
    const query = params.toString();
    navigate(`${location}${query ? `?${query}` : ""}`, { replace: true });
  };

  const open = (r?: AdmissionScore) => {
    setMsg(null); setEditing(r?.id ?? null);
    setForm(r ? { notes: r.notes ?? "", programId: r.programId ?? "", cycleId: r.admissionCycleId ?? "", publicationScope: r.publicationScope ?? "", year: String(r.admissionYear), type: r.scoreType, methodCode: r.methodCode, methodLabel: r.methodLabel ?? "", combinationCode: r.combinationCode ?? "", scaleMax: String(r.scaleMaximum), scoringBasis: r.scoringBasis, score: r.score == null ? "" : String(r.score), sourceUrl: r.sourceUrl ?? "", sourceTitle: r.sourceTitle ?? "", sourceDate: r.sourceDate?.slice(0, 10) ?? "", sourceExcerpt: r.sourceExcerpt ?? "" } : blank);
  };
  const submit = (e: React.FormEvent) => {
    e.preventDefault(); if (!form) return;
    if (denied || schoolId <= 0) return;
    const body = { programId: form.programId, admissionCycleId: form.cycleId || null, admissionYear: Number(form.year), publicationScope: form.publicationScope || null, scoreType: form.type as "FLOOR" | "CUTOFF", methodCode: form.methodCode.trim().toUpperCase(), methodLabel: form.methodLabel || form.methodCode, combinationCode: form.combinationCode.trim().toUpperCase() || null, scaleMaximum: Number(form.scaleMax), notes: form.notes || null, scoringBasis: form.scoringBasis.trim().toUpperCase(), score: form.score === "" ? null : Number(form.score), sourceUrl: form.sourceUrl || null, sourceTitle: form.sourceTitle || null, sourceDate: form.sourceDate || null, sourceExcerpt: form.sourceExcerpt.trim() || null };
    const sid = schoolId;
    const opts = {
      onSuccess: () => { if (scopeRef.current !== sid) return; setForm(null); setMsg("Đã lưu bản nháp. Xác minh và công bố do quản trị nền tảng thực hiện."); },
      onError: (er: Error) => { if (scopeRef.current === sid) setMsg(er.message); },
    };
    if (editing) update.mutate({ schoolId: sid, id: editing, data: body }, opts); else create.mutate({ schoolId: sid, data: body }, opts);
  };
  const del = (r: AdmissionScore) => {
    const sid = schoolId;
    if (sid > 0 && !denied && window.confirm("Xóa bản ghi điểm này?")) {
      remove.mutate({ schoolId: sid, id: r.id }, { onError: (er) => { if (scopeRef.current === sid) setMsg(er.message); } });
    }
  };
  const submitHost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!hostForm || !isPlatform || schoolId <= 0) return;
    const sid = schoolId;
    hostMutations.create.mutate({ schoolId: sid, data: hostForm }, {
      onSuccess: () => { if (scopeRef.current !== sid) return; setHostForm(null); setMsg("Đã đăng ký host ở trạng thái chờ duyệt."); },
      onError: (er) => { if (scopeRef.current === sid) setMsg(er.message); },
    });
  };
  const reviewHost = (id: string, action: "approve" | "disable") => {
    const sid = schoolId;
    if (!isPlatform || sid <= 0) return;
    hostMutations.review.mutate({ schoolId: sid, id, data: { action } }, {
      onSuccess: () => { if (scopeRef.current === sid) setMsg(action === "approve" ? "Đã duyệt host." : "Đã vô hiệu hóa host."); },
      onError: (er) => { if (scopeRef.current === sid) setMsg(er.message); },
    });
  };
  const busy = create.isPending || update.isPending;
  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.total / list.data.limit)) : 1;

  return (
    <SchoolAdminLayout>
      <div className="mx-auto max-w-5xl">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="font-display text-2xl font-bold text-[#172235]">Điểm sàn / điểm chuẩn</h1>
            <p className="text-sm text-[#6f7889]">{schoolName ?? (me.isAuthLoaded && !me.isSignedIn ? "Cần đăng nhập" : "Đang xác định trường")} · bản ghi mới luôn là bản nháp chưa xác minh.</p>
          </div>
          {isPlatform ? (
            <label className="min-w-56 text-xs font-semibold text-[#39445a]">Trường đang quản lý
              <select className={inp} value={schoolId > 0 ? String(schoolId) : ""} onChange={(e) => selectSchool(e.target.value)} disabled={schools.isLoading || schools.isError}>
                <option value="">{schools.isLoading ? "Đang tải danh sách trường" : "Chọn trường"}</option>
                {(schools.data ?? []).map((school) => <option key={school.id} value={school.id}>{school.name}{school.code ? ` · ${school.code}` : ""}</option>)}
              </select>
            </label>
          ) : (
            <button disabled={denied || schoolId <= 0} onClick={() => open()} className="rounded-md bg-[#005aff] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Thêm bản ghi</button>
          )}
        </div>
        {isPlatform && schools.isError && <p role="alert" className="mt-3 text-sm text-[#003699]">Không tải được danh sách trường: {(schools.error as Error).message} <button className="underline" onClick={() => schools.refetch()}>Thử lại</button></p>}
        {isPlatform && schoolId <= 0 && <p role="status" className="mt-4 rounded-md border border-dashed border-[#d9dde5] p-5 text-sm text-[#6f7889]">Chọn một trường hiện có để xem hoặc quản lý nguồn và dữ liệu tuyển sinh.</p>}
        {isPlatform && schoolId > 0 && <div className="mt-3 flex justify-end"><button disabled={denied} onClick={() => open()} className="rounded-md bg-[#005aff] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">Thêm bản ghi</button></div>}
        {denied && <p role="alert" className="mt-4 rounded-md bg-[#fdf3f5] p-3 text-sm text-[#003699]">Tài khoản không có quyền chỉnh sửa điểm tuyển sinh của trường này.</p>}
        {me.isAuthLoaded && !me.isSignedIn && <p className="mt-3 text-sm"><Link href="/login" className="font-semibold text-[#005aff] underline">Đăng nhập bằng tài khoản được cấp quyền cho trường</Link></p>}
        {msg && <p role="status" className="mt-4 rounded-md bg-[#f7f8fa] p-3 text-sm">{msg}</p>}
        {me.isError && !isPlatform && !denied && <p role="alert" className="mt-4 text-sm text-[#003699]">Không xác định được trường. <button className="underline" onClick={() => me.refetch()}>Thử lại</button></p>}

        {form && (
          <form onSubmit={submit} className="mt-5 grid gap-3 rounded-lg border border-[#e6e8ed] bg-white p-4 sm:grid-cols-3">
            <label className="text-xs font-semibold sm:col-span-3">Ngành / chương trình<select required className={inp} value={form.programId} onChange={(e) => set("programId", e.target.value)}><option value="">{programs.isLoading ? "Đang tải chương trình" : programs.isError ? "Không tải được chương trình" : "Chọn chương trình cấp 4–5"}</option>{(programs.data ?? []).filter(program => program.hierarchyLevel >= 4).map((p) => <option key={p.id} value={p.id}>{p.programName} ({p.programCode} · v{p.programVersion})</option>)}</select></label>
            <label className="text-xs font-semibold sm:col-span-2">Đợt tuyển sinh (không bắt buộc)<select className={inp} value={form.cycleId} onChange={(e) => {
              const selected = cycles.data?.find(cycle => cycle.id === e.target.value);
              setForm(current => current ? { ...current, cycleId: e.target.value, ...(selected ? { year: String(selected.admissionYear) } : {}) } : current);
            }}><option value="">Chưa gắn đợt</option>{(cycles.data ?? []).map(cycle => <option key={cycle.id} value={cycle.id}>{cycle.admissionYear} · {cycle.cycleName}</option>)}</select></label>
            <label className="text-xs font-semibold">Năm<input required type="number" className={inp} value={form.year} onChange={(e) => setForm(current => current ? { ...current, year: e.target.value, ...(cycles.data?.some(cycle => cycle.id === current.cycleId && String(cycle.admissionYear) !== e.target.value) ? { cycleId: "" } : {}) } : current)} /></label>
            <label className="text-xs font-semibold">Phạm vi áp dụng<input className={inp} value={form.publicationScope} onChange={(e) => set("publicationScope", e.target.value)} placeholder="Cơ sở, đối tượng hoặc điều kiện" /></label>
            <label className="text-xs font-semibold">Loại<select className={inp} value={form.type} onChange={(e) => set("type", e.target.value)}><option value="CUTOFF">Điểm chuẩn</option><option value="FLOOR">Điểm sàn</option></select></label>
            <label className="text-xs font-semibold">Mã phương thức<input required className={inp} value={form.methodCode} onChange={(e) => set("methodCode", e.target.value)} /></label>
            <label className="text-xs font-semibold">Tên phương thức<input className={inp} value={form.methodLabel} onChange={(e) => set("methodLabel", e.target.value)} /></label>
            <label className="text-xs font-semibold">Tổ hợp<input className={inp} value={form.combinationCode} onChange={(e) => set("combinationCode", e.target.value)} /></label>
            <label className="text-xs font-semibold">Thang điểm tối đa<input required type="number" step="any" className={inp} value={form.scaleMax} onChange={(e) => set("scaleMax", e.target.value)} /></label>
            <label className="text-xs font-semibold">Cơ sở tính điểm<input required className={inp} value={form.scoringBasis} onChange={(e) => set("scoringBasis", e.target.value.toUpperCase())} placeholder="THPT_3_SUBJECTS_PRIORITY" /><span className="mt-1 block text-[11px] font-normal text-[#6f7889]">Chữ HOA, số, dấu . _ - ; ví dụ THPT_3_SUBJECTS_PRIORITY</span></label>
            <label className="text-xs font-semibold">Điểm (để trống nếu không có)<input type="number" step="any" className={inp} value={form.score} onChange={(e) => set("score", e.target.value)} /></label>
            <label className="text-xs font-semibold sm:col-span-2">URL nguồn (HTTPS)<input type="url" className={inp} value={form.sourceUrl} onChange={(e) => set("sourceUrl", e.target.value)} /></label>
            <label className="text-xs font-semibold">Ngày nguồn<input type="date" className={inp} value={form.sourceDate} onChange={(e) => set("sourceDate", e.target.value)} /></label>
            <label className="text-xs font-semibold sm:col-span-3">Ghi chú / điều kiện<input className={inp} value={form.notes} onChange={(e) => set("notes", e.target.value)} /></label>
            <label className="text-xs font-semibold sm:col-span-3">Tiêu đề nguồn<input className={inp} value={form.sourceTitle} onChange={(e) => set("sourceTitle", e.target.value)} /></label>
            <label className="text-xs font-semibold sm:col-span-3">Trích đoạn đối chiếu từ nguồn<textarea rows={3} className={inp} value={form.sourceExcerpt} onChange={(e) => set("sourceExcerpt", e.target.value)} placeholder="Trích nguyên văn phần thể hiện điểm tuyển sinh và điều kiện áp dụng" /></label>
            <div className="flex gap-2 sm:col-span-3">
              <button disabled={busy || denied || schoolId <= 0} className="rounded-md bg-[#005aff] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40">{busy ? "Đang lưu" : editing ? "Cập nhật" : "Tạo bản nháp"}</button>
              <button type="button" onClick={() => setForm(null)} className="rounded-md border border-[#dfe2e9] px-4 py-2 text-sm">Hủy</button>
            </div>
          </form>
        )}

        {schoolId > 0 && (
          <section className="mt-7 rounded-lg border border-[#e6e8ed] bg-white p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-bold text-[#172235]">Host nguồn chính thức</h2>
                <p className="text-xs text-[#6f7889]">Danh sách chỉ áp dụng cho {schoolName ?? "trường đang chọn"}. Mỗi host phải khớp chính xác hostname nguồn; bằng chứng và mọi thay đổi được lưu vào nhật ký.</p>
              </div>
              {isPlatform && !hostForm && <button onClick={() => { setMsg(null); setHostForm({ ...emptyHost }); }} className="rounded-md border border-[#dfe2e9] px-3 py-2 text-xs font-semibold">Đăng ký host</button>}
            </div>
            {isPlatform && hostForm && (
              <form onSubmit={submitHost} className="mt-4 grid gap-3 rounded-md bg-[#f7f8fa] p-3 sm:grid-cols-2">
                <label className="text-xs font-semibold sm:col-span-2">Hostname chính xác<input required autoComplete="off" className={inp} placeholder="tuyensinh.example.edu.vn" value={hostForm.hostname} onChange={(e) => setHostForm({ ...hostForm, hostname: e.target.value })} /><span className="mt-1 block font-normal text-[#6f7889]">Không nhập URL, wildcard, IP hoặc tên host nội bộ.</span></label>
                <label className="text-xs font-semibold sm:col-span-2">URL bằng chứng HTTPS<input required type="url" className={inp} value={hostForm.evidenceUrl} onChange={(e) => setHostForm({ ...hostForm, evidenceUrl: e.target.value })} /></label>
                <label className="text-xs font-semibold sm:col-span-2">Tiêu đề bằng chứng<input required maxLength={250} className={inp} value={hostForm.evidenceTitle} onChange={(e) => setHostForm({ ...hostForm, evidenceTitle: e.target.value })} /></label>
                <label className="text-xs font-semibold sm:col-span-2">Trích đoạn bằng chứng<textarea required maxLength={3000} rows={3} className={inp} value={hostForm.evidenceExcerpt} onChange={(e) => setHostForm({ ...hostForm, evidenceExcerpt: e.target.value })} /></label>
                <div className="flex gap-2 sm:col-span-2">
                  <button disabled={hostMutations.create.isPending} className="rounded-md bg-[#005aff] px-3 py-2 text-xs font-semibold text-white disabled:opacity-40">{hostMutations.create.isPending ? "Đang đăng ký" : "Tạo yêu cầu chờ duyệt"}</button>
                  <button type="button" onClick={() => setHostForm(null)} className="rounded-md border border-[#dfe2e9] px-3 py-2 text-xs">Hủy</button>
                </div>
              </form>
            )}
            {hosts.isLoading && <div className="mt-3 h-16 animate-pulse rounded-md bg-[#f1f2f5]" />}
            {hosts.isError && <p role="alert" className="mt-3 text-sm text-[#003699]">{(hosts.error as Error).message} <button className="underline" onClick={() => hosts.refetch()}>Thử lại</button></p>}
            {hosts.data?.data.length === 0 && <p className="mt-3 rounded-md border border-dashed border-[#d9dde5] p-5 text-center text-sm text-[#6f7889]">Chưa đăng ký host chính thức cho trường.</p>}
            <div className="mt-3 space-y-3">
              {hosts.data?.data.map((host) => (
                <article key={host.id} className="rounded-md border border-[#e6e8ed] p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div><h3 className="text-sm font-bold">{host.hostname}</h3><p className="text-xs text-[#6f7889]">Trạng thái: {host.status === "active" ? "Đã duyệt" : host.status === "pending" ? "Chờ duyệt" : "Đã vô hiệu hóa"}{host.verifiedAt ? ` · Duyệt ${new Date(host.verifiedAt).toLocaleString("vi-VN")}` : ""}</p></div>
                    {isPlatform && <div className="flex gap-2 text-xs">
                      {host.status !== "active" && <button disabled={hostMutations.review.isPending} onClick={() => reviewHost(host.id, "approve")} className="rounded-md bg-[#eaf3ee] px-3 py-1.5 font-semibold text-[#1f6b47] disabled:opacity-40">Duyệt / kích hoạt</button>}
                      {host.status !== "disabled" && <button disabled={hostMutations.review.isPending} onClick={() => reviewHost(host.id, "disable")} className="rounded-md border border-[#c3d3f1] px-3 py-1.5 font-semibold text-[#003699] disabled:opacity-40">Vô hiệu hóa</button>}
                    </div>}
                  </div>
                  <details className="mt-2 text-xs">
                    <summary className="cursor-pointer font-semibold text-[#005aff]">Bằng chứng và nhật ký kiểm toán ({host.audit.length})</summary>
                    {host.evidenceUrl && <div className="mt-2"><a href={host.evidenceUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-[#005aff] underline">{host.evidenceTitle || host.evidenceUrl}</a><p className="mt-1 whitespace-pre-line text-[#586477]">{host.evidenceExcerpt}</p></div>}
                    <ol className="mt-3 space-y-2 border-l border-[#dfe2e9] pl-3">
                      {host.audit.map((entry) => <li key={entry.id}><span className="font-semibold">{entry.action}</span> · {new Date(entry.createdAt).toLocaleString("vi-VN")} · {entry.actorUserId || "Hệ thống"}<pre className="mt-1 overflow-x-auto whitespace-pre-wrap rounded bg-[#f7f8fa] p-2 text-[10px]">{JSON.stringify({ before: entry.beforeJson, after: entry.afterJson }, null, 2)}</pre></li>)}
                      {host.audit.length === 0 && <li className="text-[#6f7889]">Chưa có sự kiện kiểm toán.</li>}
                    </ol>
                  </details>
                </article>
              ))}
            </div>
          </section>
        )}

        <div className="mt-5 space-y-3">
          {list.isLoading && <div className="h-24 animate-pulse rounded-lg bg-[#f1f2f5]" />}
          {list.isError && !denied && <p role="alert" className="text-sm text-[#003699]">{(list.error as Error).message} <button className="underline" onClick={() => list.refetch()}>Thử lại</button></p>}
          {list.data?.data.length === 0 && <p className="rounded-lg border border-dashed border-[#d9dde5] p-8 text-center text-sm text-[#6f7889]">Trường chưa có bản ghi điểm nào.</p>}
          {list.data?.data.map((r) => (
            <article key={r.id} className="rounded-lg border border-[#e6e8ed] bg-white p-4">
              <div className="flex flex-wrap justify-between gap-2">
                <div><h2 className="text-sm font-bold">{r.programName || "Chưa gắn chương trình"} · {r.admissionYear} · {r.scoreType === "FLOOR" ? "Điểm sàn" : "Điểm chuẩn"}</h2><p className="text-xs text-[#6f7889]">{r.admissionCycleId ? cycles.data?.find(cycle => cycle.id === r.admissionCycleId)?.cycleName || "Đợt không khả dụng" : "Chưa gắn đợt"} · {r.methodLabel || r.methodCode} · {r.combinationCode || "Không ghi tổ hợp"} · {r.scoringBasis} · Phạm vi: {r.publicationScope || "Chưa ghi"}</p></div>
                <div className="text-right"><p className="font-bold text-[#005aff]">{fmtScore(r)}</p><StatusPill s={r.status} /></div>
              </div>
              <Provenance r={r} />
              <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
                <button disabled={denied} onClick={() => open(r)} className="rounded-md border border-[#dfe2e9] px-3 py-1.5 disabled:opacity-40">Sửa</button>
                <button disabled={denied || remove.isPending} onClick={() => del(r)} className="rounded-md border border-[#c3d3f1] px-3 py-1.5 text-[#003699] disabled:opacity-40">Xóa</button>
                <button disabled={denied || !isPlatform} title={isPlatform ? undefined : "Chỉ SYSTEM_ADMIN / SUPER_ADMIN"} onClick={() => setRv(rv?.id === r.id ? null : { id: r.id, expectedRevision: r.revision, status: r.status, permissionToPublish: r.permissionToPublish, verifiedOfficialSource: !!r.verifiedAt })} className="rounded-md border border-[#dfe2e9] px-3 py-1.5 disabled:opacity-40">Rà soát / công bố (quản trị nền tảng)</button>
              </div>
              {isPlatform && rv?.id === r.id && (
                <div className="mt-3 flex flex-wrap items-end gap-3 rounded-md bg-[#f7f8fa] p-3 text-xs">
                  <label className="font-semibold">Trạng thái<select className={inp} value={rv.status} onChange={(e) => setRv({ ...rv, status: e.target.value as AdmissionScore["status"] })}><option value="UNVERIFIED">Chưa xác minh</option><option value="NOT_PUBLISHED">Trường xác nhận chưa công bố</option><option value="PUBLISHED">Đã công bố</option><option value="RETRACTED">Đã rút lại</option></select></label>
                  <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={rv.permissionToPublish} onChange={(e) => setRv({ ...rv, permissionToPublish: e.target.checked })} />Cho phép hiển thị công khai</label>
                  <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={rv.verifiedOfficialSource} onChange={(e) => setRv({ ...rv, verifiedOfficialSource: e.target.checked })} />Đã xác minh nguồn chính thức</label>
                  <button disabled={review.isPending || denied || schoolId <= 0} onClick={() => {
                    const sid = schoolId;
                    review.mutate({ schoolId: sid, id: r.id, data: { expectedRevision: rv.expectedRevision, status: rv.status, permissionToPublish: rv.permissionToPublish, verifiedOfficialSource: rv.verifiedOfficialSource } }, {
                      onSuccess: () => { if (scopeRef.current === sid) { setRv(null); setMsg("Đã lưu kết quả rà soát."); } },
                      onError: (er) => {
                        if (scopeRef.current !== sid) return;
                        if ((er as Error & { status?: number }).status === 409) { setRv(null); void list.refetch(); setMsg("Bản ghi đã thay đổi. Hãy mở lại và kiểm tra nội dung mới trước khi duyệt."); }
                        else setMsg(er.message);
                      },
                    });
                  }} className="rounded-md bg-[#005aff] px-3 py-2 font-semibold text-white disabled:opacity-40">{review.isPending ? "Đang lưu" : "Lưu rà soát"}</button>
                  <p className="basis-full text-[11px] text-[#6f7889]">Chỉ SYSTEM_ADMIN / SUPER_ADMIN được chấp nhận; máy chủ sẽ từ chối vai trò khác.</p>
                </div>
              )}
            </article>
          ))}
        </div>
        {list.data && list.data.total > list.data.limit && (
          <div className="mt-4 flex items-center justify-between text-sm">
            <button disabled={page <= 1} onClick={() => setPage(page - 1)} className="rounded-md border px-4 py-2 disabled:opacity-40">Trước</button>
            <span>Trang {page}/{totalPages}</span>
            <button disabled={page >= totalPages} onClick={() => setPage(page + 1)} className="rounded-md border px-4 py-2 disabled:opacity-40">Sau</button>
          </div>
        )}
      </div>
    </SchoolAdminLayout>
  );
}
