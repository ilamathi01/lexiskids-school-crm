
const API_BASE_URL = (
  import.meta.env["VITE_API_BASE_URL"] || "/api"
).replace(/\/+$/, "");

type ApiOptions = RequestInit & {
  token?: string;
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
