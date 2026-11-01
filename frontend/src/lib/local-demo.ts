
const enabledKey = "playschool-local-demo-enabled";
const sessionKey = "playschool-local-demo-session";

const tokenKey = "schoolCrmToken";
const usernameKey = "schoolCrmUsername";
const roleKey = "schoolCrmRole";

/**
 * Local demo is available only in local development.
 * It is not exposed in production builds.
 */
export function localDemoAvailable(): boolean {
  return (
    import.meta.env.DEV &&
    typeof window !== "undefined" &&
    ["localhost", "127.0.0.1", "[::1]"].includes(
      window.location.hostname,
    )
  );
}

/**
 * Enables or disables the local demo option.
 */
export function enableLocalDemo(enabled: boolean): void {
  if (!localDemoAvailable()) return;

  if (enabled) {
    window.sessionStorage.setItem(enabledKey, "true");
  } else {
    clearLocalDemo();
  }
}

/**
 * Checks whether the user selected local demo mode.
 */
export function localDemoEnabled(): boolean {
  if (!localDemoAvailable()) return false;

  return window.sessionStorage.getItem(enabledKey) === "true";
}

/**
 * Checks whether a valid demo session marker exists.
 *
 * The demo JWT and role are also checked so that a stale
 * session marker alone cannot grant access to the demo route.
 */
export function hasLocalDemoSession(): boolean {
  if (!localDemoEnabled()) return false;

  const sessionActive =
    window.sessionStorage.getItem(sessionKey) === "active";

  const token = window.sessionStorage.getItem(tokenKey);
  const role = window.sessionStorage.getItem(roleKey);

  return (
    sessionActive &&
    Boolean(token) &&
    role === "DEMO"
  );
}

/**
 * Clears all local demo and authentication session values.
 */
export function clearLocalDemo(): void {
  if (typeof window === "undefined") return;

  window.sessionStorage.removeItem(sessionKey);
  window.sessionStorage.removeItem(enabledKey);

  // Clear authentication only when it belongs to a demo session.
  if (window.sessionStorage.getItem(roleKey) === "DEMO") {
    window.sessionStorage.removeItem(tokenKey);
    window.sessionStorage.removeItem(usernameKey);
    window.sessionStorage.removeItem(roleKey);
  }
}
