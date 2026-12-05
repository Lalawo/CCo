export type DiscoveryContentAccess =
  | "loading"
  | "signed-out"
  | "unauthorized"
  | "authorized"
  | "forbidden"
  | "error";

export function resolveDiscoveryContentAccess({
  isLoaded,
  isSignedIn,
  principalId,
  isLoading,
  isSuccess,
  terminalStatus,
}: {
  isLoaded: boolean;
  isSignedIn: boolean | undefined;
  principalId: string | null | undefined;
  isLoading: boolean;
  isSuccess: boolean;
  terminalStatus?: 401 | 403;
}): DiscoveryContentAccess {
  if (!isLoaded) return "loading";
  if (!isSignedIn || !principalId) return "signed-out";
  if (terminalStatus === 401) return "unauthorized";
  if (terminalStatus === 403) return "forbidden";
  if (isLoading) return "loading";
  if (isSuccess) return "authorized";
  return "error";
}

export function selectDiscoveryContentRecords<T>(
  access: DiscoveryContentAccess,
  privateRecords: T[] | undefined,
  publicRecords: T[] | undefined,
): T[] {
  return access === "authorized" ? privateRecords ?? [] : publicRecords ?? [];
}