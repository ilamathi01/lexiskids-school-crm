
const enabledKey = "playschool-local-demo-enabled";
const sessionKey = "playschool-local-demo-session";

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

/**
 * Local Demo is available only in development builds.
 */
export function localDemoAvailable(): boolean {
  return import.meta.env.DEV && typeof window !== "undefined";
}

/**
 * Enable or disable Local Demo mode.
 */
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

/**
 * Check whether Local Demo mode is enabled.
 */
export function localDemoEnabled(): boolean {
  if (!localDemoAvailable()) return false;

  return window.sessionStorage.getItem(enabledKey) === "true";
}

/**
 * Check whether a valid-looking Local Demo session exists.
 */
export function hasLocalDemoSession(): boolean {
  if (!localDemoEnabled()) return false;

  const sessionActive =
    window.sessionStorage.getItem(sessionKey) === "active";

  const token = window.sessionStorage.getItem(tokenKey);
  const role = window.sessionStorage.getItem(roleKey);

  return sessionActive && Boolean(token?.trim()) && role === "DEMO";
}

/**
 * Authenticate using the backend and create a demo session.
 *
 * Backend authentication remains the source of truth.
 */
export async function signInLocalDemo(
  username: string,
  password: string,
  authenticate?: DemoAuthenticator,
): Promise<boolean> {
  if (!localDemoAvailable() || !localDemoEnabled()) {
    return false;
  }

  if (
    typeof authenticate !== "function" ||
    !username?.trim() ||
    !password
  ) {
    return false;
  }

  try {
    const result = await authenticate(username.trim(), password);

    const role = result?.role
      ?.trim()
      .toUpperCase()
      .replace(/^ROLE_/, "");

    if (
      !result ||
      typeof result.token !== "string" ||
      !result.token.trim() ||
      role !== "DEMO"
    ) {
      clearAuthenticationSession();
      return false;
    }

    startLocalDemoSession(
      result.token,
      result.username?.trim() || username.trim(),
    );

    return true;
  } catch {
    clearAuthenticationSession();
    return false;
  }
}

/**
 * Start a Local Demo session after backend authentication.
 */
export function startLocalDemoSession(
  token: string,
  username = "local-demo",
): void {
  if (typeof window === "undefined") {
    throw new Error("Local Demo requires a browser environment.");
  }

  if (!localDemoEnabled()) {
    throw new Error("Local Demo is not enabled.");
  }

  if (!token || !token.trim()) {
    throw new Error("Demo authentication token is missing.");
  }

  clearAuthenticationSession();

  window.sessionStorage.setItem(sessionKey, "active");
  window.sessionStorage.setItem(tokenKey, token);
  window.sessionStorage.setItem(usernameKey, username);
  window.sessionStorage.setItem(roleKey, "DEMO");
}

/**
 * Clear authentication values.
 */
export function clearAuthenticationSession(): void {
  if (typeof window === "undefined") return;

  window.sessionStorage.removeItem(tokenKey);
  window.sessionStorage.removeItem(usernameKey);
  window.sessionStorage.removeItem(roleKey);
  window.sessionStorage.removeItem(sessionKey);
}

/**
 * Clear Local Demo mode.
 * Preserve normal ADMIN, TEACHER and OFFICE sessions.
 */
export function clearLocalDemo(): void {
  if (typeof window === "undefined") return;

  window.sessionStorage.removeItem(sessionKey);
  window.sessionStorage.removeItem(enabledKey);

  if (window.sessionStorage.getItem(roleKey) === "DEMO") {
    clearAuthenticationSession();
  }
}
