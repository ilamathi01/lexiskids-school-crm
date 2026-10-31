
export type UserRole = "ADMIN" | "TEACHER" | "OFFICE";

export const ROLE_MODULES: Record<UserRole, string[]> = {
  ADMIN: [
    "dashboard",
    "students",
    "admissions",
    "attendance",
    "fees",
    "expenses",
    "staff",
    "calendar",
    "reports",
    "messages",
  ],

  TEACHER: [
    "dashboard",
    "students",
    "attendance",
    "reports",
    "calendar",
  ],

  OFFICE: [
    "dashboard",
    "admissions",
    "fees",
    "attendance",
    "messages",
    "calendar",
  ],
};

export function getCurrentRole(): UserRole | null {
  if (typeof window === "undefined") return null;

  const role = sessionStorage.getItem("schoolCrmRole");

  if (
    role === "ADMIN" ||
    role === "TEACHER" ||
    role === "OFFICE"
  ) {
    return role;
  }

  return null;
}

export function canAccessModule(moduleId: string): boolean {
  const role = getCurrentRole();

  if (!role) return false;

  return ROLE_MODULES[role].includes(moduleId);
}
