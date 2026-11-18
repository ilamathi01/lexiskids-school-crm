const enabledKey = "playschool-local-demo-enabled";
const sessionKey = "playschool-local-demo-session";

const tokenKey = "schoolCrmToken";
const usernameKey = "schoolCrmUsername";
const roleKey = "schoolCrmRole";

/**
 * Local Demo checkbox is available in development environments.
 */
export function localDemoAvailable(): boolean {
  return Boolean(import.meta.env?.DEV) && typeof window !== "undefined";
}

/**
 * Enable or disable Local Demo mode.
 */
export function enableLocalDemo(enabled: boolean): void {
  if (typeof window === "undefined" || !localDemoAvailable()) return;

  if (enabled) {
    // Clear any previous session before switching login modes.
    clearAuthenticationSession();
    window.sessionStorage.setItem(enabledKey, "true");
    return;
  }

  clearLocalDemo();
}

/**
 * Check whether the Local Demo checkbox is enabled.
 */
export function localDemoEnabled(): boolean {
  if (typeof window === "undefined" || !localDemoAvailable()) return false;

  return window.sessionStorage.getItem(enabledKey) === "true";
}

/**
 * Check whether a valid-looking Local Demo session exists.
 *
 * This is a frontend session check, not backend token validation.
 */
export function hasLocalDemoSession(): boolean {
  if (!localDemoEnabled()) return false;

  const sessionActive =
    window.sessionStorage.getItem(sessionKey) === "active";

  const token = window.sessionStorage.getItem(tokenKey);
  const role = window.sessionStorage.getItem(roleKey);

  return sessionActive && Boolean(token) && role === "DEMO";
}

/**
 * Start a Local Demo session after successful backend authentication.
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

  // Remove previous authentication values.
  clearAuthenticationSession();

  window.sessionStorage.setItem(sessionKey, "active");
  window.sessionStorage.setItem(tokenKey, token);
  window.sessionStorage.setItem(usernameKey, username);
  window.sessionStorage.setItem(roleKey, "DEMO");
}

/**
 * Sign in using demo credentials with an optional authenticator function.
 */
export async function signInLocalDemo(
  username: string,
  password: string,
  authenticate?: (
    username: string,
    password: string,
  ) => Promise<{ token?: string; username?: string; role?: string } | null>,
): Promise<boolean> {
  if (!localDemoEnabled()) return false;
  if (!authenticate) return false;

  try {
    const result = await authenticate(username, password);
    if (!result || !result.token || !result.token.trim() || result.role !== "DEMO") {
      return false;
    }
    startLocalDemoSession(result.token, result.username || username);
    return true;
  } catch {
    return false;
  }
}

/**
 * Clear authentication values from session storage.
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
 *
 * Normal ADMIN, TEACHER and OFFICE sessions are preserved.
 */
export function clearLocalDemo(): void {
  if (typeof window === "undefined") return;

  window.sessionStorage.removeItem(sessionKey);
  window.sessionStorage.removeItem(enabledKey);

  if (window.sessionStorage.getItem(roleKey) === "DEMO") {
    clearAuthenticationSession();
  }
}
