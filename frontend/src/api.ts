
/**
 * Central REST client.
 * All production business data is handled by Spring Boot.
 */

const configuredBaseUrl = (
  import.meta.env.VITE_API_BASE_URL as string | undefined
)?.trim();

export const API_BASE_URL = (
  configuredBaseUrl || "/api"
).replace(/\/+$/, "");

type ApiOptions = RequestInit & {
  token?: string;
  /**
   * Set false only for public endpoints such as login and OTP.
   */
  authenticated?: boolean;
};

function getAuthToken(explicitToken?: string): string | null {
  if (explicitToken?.trim()) {
    return explicitToken;
  }

  if (typeof window === "undefined") {
    return null;
  }

  return window.sessionStorage.getItem("schoolCrmToken");
}

async function readResponseBody(
  response: Response,
): Promise<unknown> {
  const body = await response.text();

  if (!body) {
    return undefined;
  }

  const contentType =
    response.headers.get("content-type") || "";

  if (contentType.includes("application/json")) {
    try {
      return JSON.parse(body) as unknown;
    } catch {
      return body;
    }
  }

  return body;
}

function getErrorMessage(
  body: unknown,
  response: Response,
): string {
  if (typeof body === "string" && body.trim()) {
    return body;
  }

  if (body && typeof body === "object") {
    const record = body as Record<string, unknown>;

    for (const key of ["message", "error", "detail"]) {
      const value = record[key];

      if (typeof value === "string" && value.trim()) {
        return value;
      }
    }
  }

  return `Request failed (${response.status} ${response.statusText})`;
}

export async function apiRequest<T>(
  path: string,
  options: ApiOptions = {},
): Promise<T> {
  const {
    token,
    authenticated = true,
    headers,
    ...requestOptions
  } = options;

  const authToken = authenticated
    ? getAuthToken(token)
    : null;

  if (authenticated && !authToken) {
    throw new Error(
      "Your session has expired. Please sign in again.",
    );
  }

  const requestHeaders = new Headers(headers);

  requestHeaders.set("Accept", "application/json");

  const hasBody =
    requestOptions.body !== undefined &&
    requestOptions.body !== null;

  const isFormData =
    typeof FormData !== "undefined" &&
    requestOptions.body instanceof FormData;

  if (
    hasBody &&
    !isFormData &&
    !requestHeaders.has("Content-Type")
  ) {
    requestHeaders.set(
      "Content-Type",
      "application/json",
    );
  }

  if (authToken) {
    requestHeaders.set(
      "Authorization",
      `Bearer ${authToken}`,
    );
  }

  const normalizedPath = path.startsWith("/")
    ? path
    : `/${path}`;

  const response = await fetch(
    `${API_BASE_URL}${normalizedPath}`,
    {
      ...requestOptions,
      headers: requestHeaders,
    },
  );

  if (
    response.status === 204 ||
    response.status === 205
  ) {
    return undefined as T;
  }

  const responseBody = await readResponseBody(response);

  if (!response.ok) {
    throw new Error(
      getErrorMessage(responseBody, response),
    );
  }

  return responseBody as T;
}

export const apiGet = <T>(path: string) =>
  apiRequest<T>(path, {
    method: "GET",
  });

export const apiPost = <T, B>(
  path: string,
  body: B,
) =>
  apiRequest<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });

export const apiPut = <T, B>(
  path: string,
  body: B,
) =>
  apiRequest<T>(path, {
    method: "PUT",
    body: JSON.stringify(body),
  });

export const apiPatch = <T, B>(
  path: string,
  body: B,
) =>
  apiRequest<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
  });

export const apiDelete = (path: string) =>
  apiRequest<void>(path, {
    method: "DELETE",
  });

/**
 * Public endpoints: login, OTP and registration.
 */
export const publicApiPost = <T, B>(
  path: string,
  body: B,
) =>
  apiRequest<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
    authenticated: false,
  });
