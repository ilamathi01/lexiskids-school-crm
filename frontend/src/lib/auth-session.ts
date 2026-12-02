const tokenKey = "schoolCrmToken";
const usernameKey = "schoolCrmUsername";
const roleKey = "schoolCrmRole";
const formerLocalDataKeys = [
  "playschool-students",
  "playschool-attendance-records",
  "playschool-enquiries",
  "lexis-expenses-v1",
  "playschool-daycare-register",
  "demo_parents",
];

export type RegisteredRole = "ADMIN" | "TEACHER" | "OFFICE";

export function hasRegisteredSession(): boolean {
  if (typeof window === "undefined") return false;

  const token = window.sessionStorage.getItem(tokenKey);
  const role = window.sessionStorage
    .getItem(roleKey)
    ?.trim()
    .toUpperCase()
    .replace(/^ROLE_/, "");

  return Boolean(token?.trim()) && ["ADMIN", "TEACHER", "OFFICE"].includes(role ?? "");
}

export function clearAuthenticationSession(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(tokenKey);
  window.sessionStorage.removeItem(usernameKey);
  window.sessionStorage.removeItem(roleKey);
  for (const key of formerLocalDataKeys) {
    window.localStorage.removeItem(key);
  }
}

export function startRegisteredSession(
  token: string,
  username: string,
  role: RegisteredRole,
): void {
  if (!token?.trim()) {
    throw new Error("Authentication token is missing.");
  }
  if (typeof window === "undefined") {
    throw new Error("Authentication requires a browser environment.");
  }

  clearAuthenticationSession();
  window.sessionStorage.setItem(tokenKey, token);
  window.sessionStorage.setItem(usernameKey, username);
  window.sessionStorage.setItem(roleKey, role);
}
