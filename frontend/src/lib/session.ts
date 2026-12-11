const TOKEN_KEY = "lexiskids_jwt";
export const AUTH_CHANGED_EVENT = "lexiskids-auth-changed";

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(TOKEN_KEY, token);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

export function clearStoredToken(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(TOKEN_KEY);
  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

function decodeJwtClaims(): Record<string, unknown> | null {
  const token = getStoredToken();
  if (!token || typeof window === "undefined") return null;
  const parts = token.split(".");
  if (parts.length !== 3) return null;
  const encoded = parts[1];
  if (!encoded) return null;
  try {
    const payload = encoded.replace(/-/g, "+").replace(/_/g, "/");
    const padded = payload.padEnd(Math.ceil(payload.length / 4) * 4, "=");
    return JSON.parse(window.atob(padded)) as Record<string, unknown>;
  } catch {
    return null;
  }
}

// JWT `sub` is a stable, compact key for browser-local data owned by the signed-in user.
export function getSessionOwner(): string | null {
  const token = getStoredToken();
  if (!token) return null;
  const claims = decodeJwtClaims();
  if (!claims) return token;
  return String(claims["sub"] ?? claims["nameid"] ?? claims["username"] ?? token);
}

// The backend issues a `roles` claim and enforces permissions itself; this only
// hides actions the current user cannot perform.
export function getSessionRoles(): string[] {
  const roles = decodeJwtClaims()?.["roles"];
  return Array.isArray(roles) ? roles.map(String) : [];
}

export function hasSessionRole(role: string): boolean {
  return getSessionRoles().includes(role);
}

export async function apiFetch(path: string, init: RequestInit = {}): Promise<Response> {
  const token = getStoredToken();
  const headers = new Headers(init.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (
    init.body !== undefined &&
    !(typeof FormData !== "undefined" && init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(path, { ...init, headers });
}
