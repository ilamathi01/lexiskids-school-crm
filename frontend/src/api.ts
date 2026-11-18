<<<<<<< HEAD
/**
 * Central REST client.
 * Production business data must always be read/written through Spring Boot.
 * The only browser persistence retained by the app is the short-lived auth token.
 */
const configuredBaseUrl = (import.meta.env.VITE_API_BASE_URL as string | undefined)?.trim();
export const API_BASE_URL = (configuredBaseUrl || "/api").replace(/\/$/, "");
=======
>>>>>>> origin/master

const API_BASE_URL = (
  import.meta.env["VITE_API_BASE_URL"] || "/api"
).replace(/\/+$/, "");

type ApiOptions = RequestInit & {
  token?: string;
<<<<<<< HEAD
  /** Set false only for public endpoints such as login/OTP. */
  authenticated?: boolean;
}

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
  const authToken = authenticated ? getAuthToken(token) : null;

  if (authenticated && !authToken) {
    throw new Error("Your session has expired. Please sign in again.");
  }

  const response = await fetch(`${API_BASE_URL}${path.startsWith("/") ? path : `/${path}`}`, {
    ...requestOptions,
    headers: {
      Accept: "application/json",
      ...(requestOptions.body ? { "Content-Type": "application/json" } : {}),
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
      ...headers,
    },
  });

  if (!response.ok) throw new Error(await readError(response));
  if (response.status === 204) return undefined as T;
  if (response.status === 205) return undefined as T;

  const contentType = response.headers.get("content-type") || "";
  if (contentType.includes("application/json")) return response.json() as Promise<T>;
  return (await response.text()) as T;
}

export const apiGet = <T>(path: string) => apiRequest<T>(path, { method: "GET" });
export const apiPost = <T, B>(path: string, body: B) =>
  apiRequest<T>(path, { method: "POST", body: JSON.stringify(body) });
export const apiPut = <T, B>(path: string, body: B) =>
  apiRequest<T>(path, { method: "PUT", body: JSON.stringify(body) });
export const apiPatch = <T, B>(path: string, body: B) =>
  apiRequest<T>(path, { method: "PATCH", body: JSON.stringify(body) });
export const apiDelete = (path: string) => apiRequest<void>(path, { method: "DELETE" });

/** Public endpoints must opt out of auth explicitly. */
export const publicApiPost = <T, B>(path: string, body: B) =>
  apiRequest<T>(path, { method: "POST", body: JSON.stringify(body), authenticated: false });
=======
};

export async function apiRequest<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const { token, headers, ...requestOptions } = options;

  const normalizedPath = path.startsWith("/")
    ? path
    : `/${path}`;

  const requestHeaders = new Headers(headers);

  requestHeaders.set("Accept", "application/json");

  if (
    requestOptions.body &&
    !(requestOptions.body instanceof FormData)
  ) {
    requestHeaders.set("Content-Type", "application/json");
  }

  if (token) {
    requestHeaders.set("Authorization", `Bearer ${token}`);
  }

  const response = await fetch(
    `${API_BASE_URL}${normalizedPath}`,
    {
      ...requestOptions,
      headers: requestHeaders,
    },
  );

  if (response.status === 204) {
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
      typeof responseData.message === "string"
        ? responseData.message
        : `Request failed (${response.status})`;

    throw new Error(message);
  }

  return responseData as T;
}
>>>>>>> origin/master
