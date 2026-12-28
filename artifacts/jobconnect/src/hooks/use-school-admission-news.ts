import { useLayoutEffect, useRef, useState } from "react";
import { useAuth as useClerkAuth } from "@clerk/react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ApiError,
  createSchoolAdmissionNews,
  deleteSchoolAdmissionNews,
  listSchoolAdmissionNews,
  updateSchoolAdmissionNews,
  type DiscoveryContentAdminRecord,
  type SchoolAdmissionNewsList,
  type SchoolAdmissionNewsInput as GeneratedSchoolAdmissionNewsInput,
  type SchoolAdmissionNewsUpdate,
} from "@workspace/api-client-react";
import { evictDeniedAdmissionNewsList, evictPrincipalAdmissionNews, schoolAdmissionNewsListKey } from "./school-admission-news-cache";

export type SchoolAdmissionNews = DiscoveryContentAdminRecord;
export type SchoolAdmissionNewsInput = GeneratedSchoolAdmissionNewsInput;

export function isSchoolNewsAuthFailure(error: unknown) {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

export function useSchoolAdmissionNews(schoolId: number, authorized: boolean) {
  const { userId, getToken } = useClerkAuth();
  const queryClient = useQueryClient();
  const principalRef = useRef(userId);
  const schoolRef = useRef(schoolId);
  const previousPrincipalRef = useRef(userId);
  const [deniedScope, setDeniedScope] = useState<string | null>(null);
  const deniedScopeRef = useRef<string | null>(null);
  principalRef.current = userId;
  schoolRef.current = schoolId;
  const activeScope = `${userId ?? "signed-out"}:${schoolId}`;
  const terminalDenied = deniedScopeRef.current === activeScope || deniedScope === activeScope;
  const queryKey = schoolAdmissionNewsListKey(userId ?? "signed-out", schoolId);
  const tokenOptions = async (expectedPrincipal: string, expectedSchoolId: number) => {
    if (!expectedPrincipal || principalRef.current !== expectedPrincipal || schoolRef.current !== expectedSchoolId) {
      throw new Error("Phiên đăng nhập đã thay đổi. Hãy tải lại trang trước khi tiếp tục.");
    }
    const token = await getToken();
    if (!token) throw new Error("Phiên Clerk chưa cung cấp token. Vui lòng đăng nhập lại.");
    if (principalRef.current !== expectedPrincipal || schoolRef.current !== expectedSchoolId) throw new Error("Phiên đăng nhập hoặc trường đã thay đổi. Hãy tải lại trước khi tiếp tục.");
    return {
      credentials: "same-origin" as const,
      headers: { Authorization: `Bearer ${token}` },
    };
  };

  const list = useQuery<SchoolAdmissionNewsList>({
    queryKey,
    queryFn: async ({ signal }) => {
      if (!userId) throw new Error("Đăng nhập bằng Clerk để tải tin tuyển sinh.");
      const options = await tokenOptions(userId, schoolId);
      if (signal.aborted) throw new DOMException("Đã đổi phiên đăng nhập.", "AbortError");
      return listSchoolAdmissionNews(schoolId, { ...options, signal });
    },
    enabled: authorized && !terminalDenied && !!userId && schoolId > 0,
    retry: false,
    refetchInterval: authorized ? 30_000 : false,
    refetchOnWindowFocus: true,
    staleTime: 0,
  });

  useLayoutEffect(() => {
    const previousPrincipal = previousPrincipalRef.current;
    if (previousPrincipal !== userId) {
      if (previousPrincipal) {
        evictPrincipalAdmissionNews(queryClient, previousPrincipal);
      }
      previousPrincipalRef.current = userId;
      deniedScopeRef.current = deniedScopeRef.current?.startsWith(`${previousPrincipal}:`) ? null : deniedScopeRef.current;
      setDeniedScope(current => current?.startsWith(`${previousPrincipal}:`) ? null : current);
    }
    if (!userId) queryClient.removeQueries({ predicate: query => typeof query.queryKey[0] === "string" && query.queryKey[0].endsWith("/admission-news") });
  }, [queryClient, userId]);

  const terminalError = (failure: unknown, principal: string, sid: number) => {
    if (principalRef.current !== principal || schoolRef.current !== sid) return;
    if (isSchoolNewsAuthFailure(failure)) {
      deniedScopeRef.current = `${principal}:${sid}`;
      setDeniedScope(`${principal}:${sid}`);
      evictDeniedAdmissionNewsList(queryClient, principal, sid);
    }
  };

  useLayoutEffect(() => {
    if (userId && isSchoolNewsAuthFailure(list.error)) terminalError(list.error, userId, schoolId);
  }, [list.error, schoolId, userId]);

  const afterMutation = async (principal: string, sid: number) => {
    if (principalRef.current !== principal || schoolRef.current !== sid) return;
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: schoolAdmissionNewsListKey(principal, sid) }),
      queryClient.invalidateQueries({ queryKey: ["design-content"] }),
    ]);
  };

  const create = useMutation({
    mutationFn: async (input: SchoolAdmissionNewsInput) => {
      const principal = userId;
      if (!principal || !authorized || schoolId <= 0) throw new Error("Không có quyền gửi tin cho trường đang chọn.");
      return createSchoolAdmissionNews(schoolId, input, await tokenOptions(principal, schoolId));
    },
    onSuccess: () => userId && afterMutation(userId, schoolId),
    onError: (error) => { if (userId) terminalError(error, userId, schoolId); },
  });

  const update = useMutation({
    mutationFn: async ({ id, input, expectedVersion }: { id: string; input: SchoolAdmissionNewsInput; expectedVersion: number }) => {
      const principal = userId;
      if (!principal || !authorized || schoolId <= 0) throw new Error("Không có quyền sửa tin của trường đang chọn.");
      const data: SchoolAdmissionNewsUpdate = { ...input, expectedVersion };
      return updateSchoolAdmissionNews(schoolId, id, data, await tokenOptions(principal, schoolId));
    },
    onSuccess: () => userId && afterMutation(userId, schoolId),
    onError: (error) => { if (userId) terminalError(error, userId, schoolId); },
  });

  const remove = useMutation({
    mutationFn: async ({ id, expectedVersion }: { id: string; expectedVersion: number }) => {
      const principal = userId;
      if (!principal || !authorized || schoolId <= 0) throw new Error("Không có quyền xóa tin của trường đang chọn.");
      return deleteSchoolAdmissionNews(schoolId, id, { expectedVersion }, await tokenOptions(principal, schoolId));
    },
    onSuccess: () => userId && afterMutation(userId, schoolId),
    onError: (error) => { if (userId) terminalError(error, userId, schoolId); },
  });

  const resumeAfterAccessCheck = () => {
    if (deniedScopeRef.current === activeScope) deniedScopeRef.current = null;
    setDeniedScope(current => current === activeScope ? null : current);
  };
  return { list, create, update, remove, terminalDenied, resumeAfterAccessCheck };
}