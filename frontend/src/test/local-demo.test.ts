
const enabledKey = "playschool-local-demo-enabled";
const sessionKey = "playschool-local-demo-session";

const tokenKey = "schoolCrmToken";
const usernameKey = "schoolCrmUsername";
const roleKey = "schoolCrmRole";

export type LocalDemoAuthResult = {
  token: string;
  username?: string;
  role: string;
};

export type LocalDemoAuthenticator = (
  username: string,
  password: string,
) => Promise<LocalDemoAuthResult | null>;

/**
 * Local Demo is available only in development.
 */
export function localDemoAvailable(): boolean {
  return (
    typeof window !== "undefined" &&
    import.meta.env.DEV
  );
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
    // Clear any previous authentication before switching modes.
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

  return (
    window.sessionStorage.getItem(enabledKey) === "true"
  );
}

/**
 * Check whether a valid-looking Local Demo session exists.
 *
 * This is a frontend check, not backend token validation.
 */
export function hasLocalDemoSession(): boolean {
  if (
    !localDemoAvailable() ||
    !localDemoEnabled()
  ) {
    return false;
  }

  const sessionActive =
    window.sessionStorage.getItem(sessionKey) === "active";

  const token =
    window.sessionStorage.getItem(tokenKey);

  const role =
    window.sessionStorage.getItem(roleKey);

  return (
    sessionActive &&
    Boolean(token) &&
    role === "DEMO"
  );
}

/**
 * Start a Local Demo session after successful backend authentication.
 */
export function startLocalDemoSession(
  token: string,
  username = "local-demo",
): void {
  if (!localDemoAvailable()) {
    throw new Error(
      "Local Demo is available only in development.",
    );
  }

  if (!localDemoEnabled()) {
    throw new Error("Local Demo is not enabled.");
  }

  if (!token || !token.trim()) {
    throw new Error(
      "Demo authentication token is missing.",
    );
  }

  // Remove previous authentication values.
  clearAuthenticationSession();

  window.sessionStorage.setItem(sessionKey, "active");
  window.sessionStorage.setItem(tokenKey, token);
  window.sessionStorage.setItem(usernameKey, username);
  window.sessionStorage.setItem(roleKey, "DEMO");
}

/**
 * Authenticate through the existing backend login function.
 *
 * Pass your existing backend authentication function as the third
 * argument. No credentials or tokens are hardcoded here.
 *
 * Returns false if:
 * - Local Demo is unavailable.
 * - Local Demo was not explicitly enabled.
 * - No authenticator was supplied.
 * - Backend authentication fails.
 * - The backend does not return a DEMO role and valid token.
 */
export async function signInLocalDemo(
  username: string,
  password: string,
  authenticate?: LocalDemoAuthenticator,
): Promise<boolean> {
  if (
    !localDemoAvailable() ||
    !localDemoEnabled()
  ) {
    return false;
  }

  if (
    !username?.trim() ||
    !password ||
    !authenticate
  ) {
    return false;
  }

  try {
    const result = await authenticate(
      username.trim(),
      password,
    );

    if (
      !result ||
      !result.token?.trim() ||
      result.role !== "DEMO"
    ) {
      clearLocalDemo();
      return false;
    }

    startLocalDemoSession(
      result.token,
      result.username || username.trim(),
    );

    return true;
  } catch {
    clearLocalDemo();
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

  if (
    window.sessionStorage.getItem(roleKey) === "DEMO"
  ) {
    clearAuthenticationSession();
  }
}
