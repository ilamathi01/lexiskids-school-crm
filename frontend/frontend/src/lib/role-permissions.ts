export type UserRole = "ADMIN" | "TEACHER" | "OFFICE" | "DEMO";

export const PUBLIC_REGISTRATION_ROLES = [
  "ADMIN",
  "TEACHER",
  "OFFICE",
] as const;

export type PublicRegistrationRole =
  (typeof PUBLIC_REGISTRATION_ROLES)[number];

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

  DEMO: [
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
};

export function getCurrentRole(): UserRole | null {
  if (typeof window === "undefined") return null;

  const role = window.sessionStorage
    .getItem("schoolCrmRole")
    ?.trim()
    .toUpperCase()
    .replace(/^ROLE_/, "");

  if (
    role === "ADMIN" ||
    role === "TEACHER" ||
    role === "OFFICE" ||
    role === "DEMO"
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

export function isPublicRole(role: string | null | undefined): boolean {
  if (!role) return false;

  return PUBLIC_REGISTRATION_ROLES.includes(
    role.trim().toUpperCase() as PublicRegistrationRole,
  );
}
