import { useAuth as useClerkAuth } from "@clerk/react";
import { useQuery } from "@tanstack/react-query";
import { educationJson } from "@/hooks/use-education-catalog";

export type SchoolAdminSchool = {
  schoolId: number;
  roles: string[];
  school: { id: number; name: string; code: string | null; province: string | null; logo?: string | null };
};

export type EducationAccessGrant = { schoolId: number; role: string };

export function useEducationAccessGrants(enabled = true) {
  const { isLoaded, userId } = useClerkAuth();
  return useQuery({
    queryKey: ["education", "me", "access", userId],
    queryFn: () => educationJson<EducationAccessGrant[]>("/me/access"),
    enabled: enabled && isLoaded && !!userId,
    retry: false,
  });
}

export function useSchoolAdminSchool(enabled = true) {
  const { isLoaded, userId } = useClerkAuth();
  const query = useQuery({
    queryKey: ["education", "me", "school", userId],
    queryFn: () => educationJson<SchoolAdminSchool>("/me/school"),
    enabled: enabled && isLoaded && !!userId,
    retry: false,
  });
  return {
    ...query,
    isAuthLoaded: isLoaded,
    isSignedIn: !!userId,
    schoolId: query.data?.schoolId ?? 0,
    school: query.data?.school,
    roles: query.data?.roles ?? [],
  };
}