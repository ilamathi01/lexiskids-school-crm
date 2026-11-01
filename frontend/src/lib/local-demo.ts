
const enabledKey = "playschool-local-demo-enabled";
const sessionKey = "playschool-local-demo-session";

const tokenKey = "schoolCrmToken";
const usernameKey = "schoolCrmUsername";
const roleKey = "schoolCrmRole";

export function localDemoAvailable(): boolean {
  return typeof window !== "undefined";
}

export function enableLocalDemo(enabled: boolean): void {
  if (typeof window === "undefined") return;

  if (enabled) {
    // Remove any existing authentication before switching modes.
    clearAuthenticationSession();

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

export function startLocalDemoSession(
  token: string,
  username = "local-demo",
): void {
  if (typeof window === "undefined") return;

  if (!token || !localDemoEnabled()) {
    throw new Error("Local Demo is not enabled or token is missing.");
  }

  clearAuthenticationSession();

  window.sessionStorage.setItem(sessionKey, "active");
  window.sessionStorage.setItem(tokenKey, token);
  window.sessionStorage.setItem(usernameKey, username);
  window.sessionStorage.setItem(roleKey, "DEMO");
}

export function clearAuthenticationSession(): void {
  if (typeof window === "undefined") return;

  window.sessionStorage.removeItem(tokenKey);
  window.sessionStorage.removeItem(usernameKey);
  window.sessionStorage.removeItem(roleKey);
  window.sessionStorage.removeItem(sessionKey);
}

export function clearLocalDemo(): void {
  if (typeof window === "undefined") return;

  window.sessionStorage.removeItem(sessionKey);
  window.sessionStorage.removeItem(enabledKey);

  // Never remove a normal user's authentication session.
  if (window.sessionStorage.getItem(roleKey) === "DEMO") {
    clearAuthenticationSession();
  }
}
