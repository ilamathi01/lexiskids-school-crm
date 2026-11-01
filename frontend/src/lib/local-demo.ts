
const enabledKey = "playschool-local-demo-enabled";
const sessionKey = "playschool-local-demo-session";

const tokenKey = "schoolCrmToken";
const usernameKey = "schoolCrmUsername";
const roleKey = "schoolCrmRole";

/**
 * Local Demo option is available in the browser,
 * including on the deployed website.
 *
 * Actual demo authentication is controlled by the backend.
 */
export function localDemoAvailable(): boolean {
  return typeof window !== "undefined";
}

export function enableLocalDemo(enabled: boolean): void {
  if (typeof window === "undefined") return;

  if (enabled) {
    window.sessionStorage.setItem(enabledKey, "true");
  } else {
    clearLocalDemo();
  }
}

export function localDemoEnabled(): boolean {
  if (typeof window === "undefined") return false;

  return window.sessionStorage.getItem(enabledKey) === "true";
}

export function hasLocalDemoSession(): boolean {
  if (!localDemoEnabled()) return false;

  const sessionActive =
    window.sessionStorage.getItem(sessionKey) === "active";

  const token = window.sessionStorage.getItem(tokenKey);
  const role = window.sessionStorage.getItem(roleKey);

  return sessionActive && Boolean(token) && role === "DEMO";
}

export function clearLocalDemo(): void {
  if (typeof window === "undefined") return;

  window.sessionStorage.removeItem(sessionKey);
  window.sessionStorage.removeItem(enabledKey);

  if (window.sessionStorage.getItem(roleKey) === "DEMO") {
    window.sessionStorage.removeItem(tokenKey);
    window.sessionStorage.removeItem(usernameKey);
    window.sessionStorage.removeItem(roleKey);
  }
}
