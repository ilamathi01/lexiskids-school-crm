/**
 * Central REST client.
 * Production business data must always be read/written through Spring Boot.
 * The only browser persistence retained by the app is the short-lived auth token.
 */
const configuredBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
export const API_BASE_URL = (configuredBaseUrl || "/api").replace(/\/+$/, "");

type ApiOptions = RequestInit & {
  token?: string;
  /** Set false only for public endpoints such as login/OTP. */
  authenticated?: boolean;
};

function getAuthToken(explicitToken?: string): string | null {
  if (explicitToken) return explicitToken;
  if (typeof window === "undefined") return null;
  return window.sessionStorage.getItem("schoolCrmToken");
}

async function readError(response: Response): Promise<string> {
  const body = await response.text().catch(() => "");
  if (!body) return `Request failed (${response.status} ${response.statusText})`;
  try {
    const parsed = JSON.parse(body) as { message?: string; error?: string; detail?: string };
    return parsed.message || parsed.error || parsed.detail || body;
  } catch {
    return body;
  }
}

export async function apiRequest<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const { token, authenticated = true, headers, ...requestOptions } = options;
  const authToken = authenticated ? getAuthToken(token) : (token || null);

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const requestHeaders = new Headers(headers);

  requestHeaders.set("Accept", "application/json");

  if (requestOptions.body && !(requestOptions.body instanceof FormData)) {
    if (!requestHeaders.has("Content-Type")) {
      requestHeaders.set("Content-Type", "application/json");
    }
  }

  if (authToken) {
    requestHeaders.set("Authorization", `Bearer ${authToken}`);
  }

  const response = await fetch(`${API_BASE_URL}${normalizedPath}`, {
    ...requestOptions,
    headers: requestHeaders,
  });

  if (response.status === 204 || response.status === 205) {
    return undefined as T;
  }

  const responseText = await response.text();
  let responseData: unknown = {};

  if (responseText) {
    try {
      responseData = JSON.parse(responseText);
    } catch {
      responseData = { message: responseText };
    }
  }

  if (!response.ok) {
    const message =
      typeof responseData === "object" &&
      responseData !== null &&
      "message" in responseData &&
      typeof (responseData as { message: unknown }).message === "string"
        ? (responseData as { message: string }).message
        : `Request failed (${response.status})`;

    throw new Error(message);
  }

  return responseData as T;
}

export const apiGet = <T>(path: string, token?: string) =>
  apiRequest<T>(path, { method: "GET", token });

export const apiPost = <T, B>(path: string, body: B, token?: string) =>
  apiRequest<T>(path, {
    method: "POST",
    body: body instanceof FormData ? body : JSON.stringify(body),
    token,
  });

export const apiPut = <T, B>(path: string, body: B, token?: string) =>
  apiRequest<T>(path, {
    method: "PUT",
    body: body instanceof FormData ? body : JSON.stringify(body),
    token,
  });

export const apiPatch = <T, B>(path: string, body: B, token?: string) =>
  apiRequest<T>(path, {
    method: "PATCH",
    body: body instanceof FormData ? body : JSON.stringify(body),
    token,
  });

export const apiDelete = (path: string, token?: string) =>
  apiRequest<void>(path, { method: "DELETE", token });

/** Public endpoints must opt out of auth explicitly. */
export const publicApiPost = <T, B>(path: string, body: B) =>
  apiRequest<T>(path, {
    method: "POST",
    body: body instanceof FormData ? body : JSON.stringify(body),
    authenticated: false,
  });
