
const TOKEN_KEY = "lexiskids_jwt";

export const AUTH_CHANGED_EVENT = "lexiskids-auth-changed";

type JwtClaims = Record<string, unknown> & {
  sub?: string;
  exp?: number;
  nameid?: string;
  username?: string;
  roles?: string[] | string;
};

/**
 * Get JWT from browser storage.
 */
export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;

  try {
    return window.localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

/**
 * Save JWT and notify application.
 */
export function setStoredToken(token: string): void {
  if (typeof window === "undefined") return;

  const normalizedToken = token.trim();

  if (!normalizedToken) {
    throw new Error("Invalid authentication token");
  }

  window.localStorage.setItem(TOKEN_KEY, normalizedToken);

  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

/**
 * Remove JWT and notify application.
 */
export function clearStoredToken(): void {
  if (typeof window === "undefined") return;

  window.localStorage.removeItem(TOKEN_KEY);

  window.dispatchEvent(new Event(AUTH_CHANGED_EVENT));
}

/**
 * Decode JWT payload.
 *
 * Important:
 * Decoding a JWT does NOT verify its signature.
 * Backend must validate token signature and claims.
 */
function decodeJwtClaims(): JwtClaims | null {
  const token = getStoredToken();

  if (!token || typeof window === "undefined") {
    return null;
  }

  const parts = token.split(".");

  if (parts.length !== 3 || !parts[1]) {
    return null;
  }

  try {
    const payload = parts[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");

    const paddedPayload = payload.padEnd(
      Math.ceil(payload.length / 4) * 4,
      "="
    );

    const binary = window.atob(paddedPayload);

    const bytes = Uint8Array.from(
      binary,
      (character) => character.charCodeAt(0)
    );

    const decoded = new TextDecoder().decode(bytes);

    const claims: unknown = JSON.parse(decoded);

    if (
      typeof claims !== "object" ||
      claims === null ||
      Array.isArray(claims)
    ) {
      return null;
    }

    return claims as JwtClaims;
  } catch {
    return null;
  }
}

/**
 * Check token expiry for client-side UX.
 *
 * This is not a replacement for backend validation.
 */
export function isTokenExpired(): boolean {
  const claims = decodeJwtClaims();

  if (!claims) return true;

  if (typeof claims.exp !== "number") {
    return false;
  }

  return claims.exp <= Math.floor(Date.now() / 1000);
}

/**
 * Get signed-in user identifier.
 *
 * Used only for browser-local data partitioning.
 */
export function getSessionOwner(): string | null {
  const token = getStoredToken();

  if (!token || isTokenExpired()) {
    return null;
  }

  const claims = decodeJwtClaims();

  const owner =
    claims?.sub ??
    claims?.nameid ??
    claims?.username;

  return typeof owner === "string" && owner.trim()
    ? owner
    : null;
}

/**
 * Get session roles.
 *
 * These roles are only for frontend UI visibility.
 * Backend authorization remains mandatory.
 */
export function getSessionRoles(): string[] {
  if (isTokenExpired()) return [];

  const roles = decodeJwtClaims()?.roles;

  if (Array.isArray(roles)) {
    return roles.map(String);
  }

  if (typeof roles === "string") {
    return [roles];
  }

  return [];
}

export function hasSessionRole(role: string): boolean {
  return getSessionRoles().includes(role);
}

/**
 * API error.
 */
export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * Authenticated API request.
 */
export async function apiFetch(
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  if (
    typeof path !== "string" ||
    !path.startsWith("/") ||
    path.startsWith("//")
  ) {
    throw new Error("API path must be a relative application path");
  }

  const token = getStoredToken();

  const headers = new Headers(init.headers);

  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  if (
    init.body !== undefined &&
    !(typeof FormData !== "undefined" && init.body instanceof FormData) &&
    !headers.has("Content-Type")
  ) {
    headers.set("Content-Type", "application/json");
  }

  if (!headers.has("Accept")) {
    headers.set("Accept", "application/json");
  }

  let response: Response;

  try {
    response = await fetch(path, {
      ...init,
      headers,
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw error;
    }

    throw new Error("Unable to connect to the server");
  }

  if (response.status === 401) {
    clearStoredToken();
  }

  return response;
}

/**
 * Parse successful API response.
 */
export async function apiGet<T>(
  path: string,
  signal?: AbortSignal
): Promise<T> {
  const response = await apiFetch(path, {
    method: "GET",
    signal,
  });

  if (!response.ok) {
    throw new ApiError(
      `API request failed: ${response.status}`,
      response.status
    );
  }

  return response.json() as Promise<T>;
}
