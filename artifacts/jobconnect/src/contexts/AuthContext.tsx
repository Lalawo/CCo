import { createContext, useContext, useState, useCallback, ReactNode } from "react";
import { useClerk } from "@clerk/react";

export type UserRole =
  | "SUPER_ADMIN" | "PLATFORM_ADMIN" | "SALES" | "SUPPORT" | "ACCOUNTANT"
  | "SCHOOL_ADMIN" | "SCHOOL_STAFF" | "LECTURER" | "CAREER_CENTER"
  | "EMPLOYER_ADMIN" | "RECRUITER" | "HIRING_MANAGER" | "STUDENT" | "CANDIDATE";

export type TenantType = "PLATFORM" | "SCHOOL" | "COMPANY" | null;

export interface AuthUser {
  id: string;
  email: string;
  fullName: string;
  avatar: string | null;
  role: UserRole;
  tenantType: TenantType;
  tenantId: string | null;
  tenantName: string | null;
  permissions: string[];
  profileType?: "student" | "candidate";
  profileId?: number;
}

interface AuthContextValue {
  user: AuthUser | null;
  isAuthenticated: boolean;
  login: (email: string) => Promise<{ ok: boolean; error?: string; user?: AuthUser }>;
  logout: () => void;
  hasPermission: (permission: string) => boolean;
}

export const MOCK_USERS: Record<string, AuthUser> = {
  "superadmin@careerconnect.vn": {
    id: "u-001", email: "superadmin@careerconnect.vn",
    fullName: "Trần Quốc Bảo", avatar: null, role: "SUPER_ADMIN",
    tenantType: "PLATFORM", tenantId: "platform", tenantName: "CareerConnect Platform",
    permissions: [
      "users.view","users.create","users.edit","users.delete",
      "schools.view","schools.create","schools.edit","schools.delete",
      "companies.view","companies.create","companies.edit","companies.delete",
      "jobs.view","jobs.create","jobs.edit","jobs.delete","jobs.approve",
      "internships.view","internships.create","internships.edit","internships.approve",
      "students.view","students.import","students.export",
      "reports.view","reports.export",
      "payments.view","payments.create","payments.edit",
      "permissions.view","permissions.edit","logs.view","content.moderate","system.manage",
    ],
  },
  "support@careerconnect.vn": {
    id: "u-002", email: "support@careerconnect.vn",
    fullName: "Nguyễn Thị Lan", avatar: null, role: "SUPPORT",
    tenantType: "PLATFORM", tenantId: "platform", tenantName: "CareerConnect Platform",
    permissions: ["users.view","users.edit","schools.view","companies.view","jobs.view","internships.view","reports.view"],
  },
  "schooladmin@dhbk.edu.vn": {
    id: "u-003", email: "schooladmin@dhbk.edu.vn",
    fullName: "PGS.TS. Phạm Minh Tuấn", avatar: null, role: "SCHOOL_ADMIN",
    tenantType: "SCHOOL", tenantId: "school-001", tenantName: "ĐH Bách Khoa Hà Nội",
    permissions: [
      "students.view","students.create","students.edit","students.import","students.export",
      "internships.view","internships.create","internships.edit",
      "companies.view","companies.create","companies.edit",
      "jobs.view","reports.view","reports.export","admissions.view","admissions.edit",
    ],
  },
  "admin@fpt.com": {
    id: "u-006", email: "admin@fpt.com",
    fullName: "Nguyễn Văn Đức", avatar: null, role: "EMPLOYER_ADMIN",
    tenantType: "COMPANY", tenantId: "company-001", tenantName: "FPT Software",
    permissions: [
      "jobs.view","jobs.create","jobs.edit","jobs.delete",
      "internships.view","internships.create","internships.edit","internships.delete",
      "candidates.view","candidates.contact","applications.view","applications.edit",
      "reports.view","reports.export","billing.view","billing.edit","company.settings",
    ],
  },
  "recruiter@fpt.com": {
    id: "u-005", email: "recruiter@fpt.com",
    fullName: "Võ Thị Thu Hà", avatar: null, role: "RECRUITER",
    tenantType: "COMPANY", tenantId: "company-001", tenantName: "FPT Software",
    permissions: ["jobs.view","jobs.create","jobs.edit","candidates.view","applications.view","applications.edit"],
  },
  "candidate@gmail.com": {
    id: "u-007", email: "candidate@gmail.com",
    fullName: "Trần Minh Khoa", avatar: null, role: "CANDIDATE",
    tenantType: null, tenantId: null, tenantName: null,
    permissions: ["jobs.view","internships.view","applications.create","applications.view","profile.edit"],
  },
};

export const ROLE_HOME: Record<UserRole, string> = {
  SUPER_ADMIN: "/super-admin", PLATFORM_ADMIN: "/super-admin",
  SALES: "/super-admin", SUPPORT: "/super-admin", ACCOUNTANT: "/super-admin",
  SCHOOL_ADMIN: "/school-admin", SCHOOL_STAFF: "/school-admin",
  LECTURER: "/school-admin", CAREER_CENTER: "/school-admin",
  EMPLOYER_ADMIN: "/employer", RECRUITER: "/employer", HIRING_MANAGER: "/employer",
  STUDENT: "/student",
  CANDIDATE: "/candidate",
};

const STORAGE_KEY = "jc_auth_user";
function loadFromStorage(): AuthUser | null {
  try { const raw = localStorage.getItem(STORAGE_KEY); return raw ? JSON.parse(raw) : null; }
  catch { return null; }
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const { signOut } = useClerk();
  const [user, setUser] = useState<AuthUser | null>(loadFromStorage);

  const login = useCallback(async (email: string) => {
    const userObj = MOCK_USERS[email.toLowerCase()];
    if (userObj) {
      setUser(userObj);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(userObj));
      return { ok: true, user: userObj };
    }
    const response = await fetch("/api/auth/test-login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      return { ok: false, error: body.error || "Email không tồn tại trong hệ thống" };
    }
    const testUser = await response.json() as AuthUser;
    setUser(testUser);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(testUser));
    return { ok: true, user: testUser };
  }, []);

  const logout = useCallback(() => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEY);
    void signOut({ redirectUrl: import.meta.env.BASE_URL });
  }, [signOut]);

  const hasPermission = useCallback((permission: string) => {
    if (!user) return false;
    if (user.role === "SUPER_ADMIN") return true;
    return user.permissions.includes(permission);
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, logout, hasPermission }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
