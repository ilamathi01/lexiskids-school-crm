const enabledKey = "playschool-local-demo-enabled";
const sessionKey = "playschool-local-demo-session";
const serverAvailabilityKey = "playschool-local-demo-server-available";

const tokenKey = "schoolCrmToken";
const usernameKey = "schoolCrmUsername";
const roleKey = "schoolCrmRole";

export type DemoAuthenticationResponse = {
  token: string;
  username?: string;
  role: string;
};

export type DemoAuthenticator = (
  username: string,
  password: string,
) => Promise<DemoAuthenticationResponse | null>;

/** Demo is available in development or when the backend explicitly enables it. */
export function localDemoAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    (import.meta.env.DEV || window.sessionStorage.getItem(serverAvailabilityKey) === "true")
  );
}

export function setServerLocalDemoAvailability(available: boolean): void {
  if (typeof window === "undefined") return;

  if (available) {
    window.sessionStorage.setItem(serverAvailabilityKey, "true");
    return;
  }

  window.sessionStorage.removeItem(serverAvailabilityKey);
  if (window.sessionStorage.getItem(roleKey) === "DEMO") {
    clearLocalDemo();
  }
}

export function enableLocalDemo(enabled: boolean): void {
  if (typeof window === "undefined") return;

  if (enabled && !localDemoAvailable()) {
    clearLocalDemo();
    return;
  }

  if (enabled) {
    clearAuthenticationSession();
    window.sessionStorage.setItem(enabledKey, "true");
    return;
  }

  clearLocalDemo();
}

export function localDemoEnabled(): boolean {
  return localDemoAvailable() && window.sessionStorage.getItem(enabledKey) === "true";
}

/** A frontend presence check only; the backend remains token authority. */
export function hasLocalDemoSession(): boolean {
  if (!localDemoEnabled()) return false;

  return (
    window.sessionStorage.getItem(sessionKey) === "active" &&
    Boolean(window.sessionStorage.getItem(tokenKey)?.trim()) &&
    window.sessionStorage.getItem(roleKey) === "DEMO"
  );
}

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

export function startLocalDemoSession(token: string, username = "local-demo"): void {
  if (typeof window === "undefined") {
    throw new Error("Local Demo requires a browser environment.");
  }
  if (!localDemoEnabled()) {
    throw new Error("Local Demo is not enabled.");
  }
  if (!token?.trim()) {
    throw new Error("Demo authentication token is missing.");
  }

  clearAuthenticationSession();
  window.sessionStorage.setItem(sessionKey, "active");
  window.sessionStorage.setItem(tokenKey, token);
  window.sessionStorage.setItem(usernameKey, username.trim() || "local-demo");
  window.sessionStorage.setItem(roleKey, "DEMO");
}

/** Authenticate through the supplied backend function before creating a session. */
export async function signInLocalDemo(
  username: string,
  password: string,
  authenticate?: DemoAuthenticator,
): Promise<boolean> {
  if (!localDemoAvailable() || !localDemoEnabled()) return false;
  if (!username?.trim() || !password) return false;

  try {
    if (typeof authenticate !== "function") {
      if (!import.meta.env.DEV) return false;

      const { checkDemoCredentials } = await import("./local-demo-credentials");
      if (!checkDemoCredentials(username.trim(), password)) {
        clearAuthenticationSession();
        return false;
      }
      startLocalDemoSession("local-demo-token", username.trim());
      return true;
    }

    const result = await authenticate(username.trim(), password);
    const role = result?.role
      ?.trim()
      .toUpperCase()
      .replace(/^ROLE_/, "");

    if (!result || typeof result.token !== "string" || !result.token.trim() || role !== "DEMO") {
      clearAuthenticationSession();
      return false;
    }

    startLocalDemoSession(result.token, result.username?.trim() || username.trim());
    return true;
  } catch {
    clearAuthenticationSession();
    return false;
  }
}

export function clearAuthenticationSession(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(tokenKey);
  window.sessionStorage.removeItem(usernameKey);
  window.sessionStorage.removeItem(roleKey);
  window.sessionStorage.removeItem(sessionKey);
}

export function clearDemoData(): void {
  if (typeof window === "undefined") return;
  const demoKeys = [
    "playschool-students",
    "playschool-attendance-records",
    "playschool-enquiries",
    "lexis-expenses-v1",
    "playschool-daycare-register",
    "demo_parents",
  ];
  for (const key of demoKeys) {
    window.localStorage.removeItem(key);
  }
}

export function startRegisteredSession(
  token: string,
  username: string,
  role: "ADMIN" | "TEACHER" | "OFFICE",
): void {
  if (!token?.trim()) {
    throw new Error("Authentication token is missing.");
  }
  clearLocalDemo();
  clearAuthenticationSession();
  clearDemoData();
  window.sessionStorage.setItem(tokenKey, token);
  window.sessionStorage.setItem(usernameKey, username);
  window.sessionStorage.setItem(roleKey, role);
}

/** Clear demo opt-in/session without deleting normal staff sessions. */
export function clearLocalDemo(): void {
  if (typeof window === "undefined") return;
  window.sessionStorage.removeItem(sessionKey);
  window.sessionStorage.removeItem(enabledKey);
  if (window.sessionStorage.getItem(roleKey) === "DEMO") {
    clearAuthenticationSession();
  }
}
