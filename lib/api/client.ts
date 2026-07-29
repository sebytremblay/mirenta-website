export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
  }
}

function joinUrl(base: string, ...parts: string[]): string {
  const root = base.replace(/\/$/, "")
  const suffix = parts
    .map((part) => part.replace(/^\/+|\/+$/g, ""))
    .filter(Boolean)
    .join("/")
  return suffix ? `${root}/${suffix}` : root
}

export function getApiRoot(): string {
  const base = process.env.MIRENTA_API_BASE_URL
  if (!base) {
    throw new Error("MIRENTA_API_BASE_URL is not set")
  }
  const prefix = process.env.MIRENTA_API_PREFIX ?? "/api"
  return joinUrl(base, prefix)
}

export function apiUrl(path: string): string {
  return joinUrl(getApiRoot(), path)
}

type ApiFetchOptions = {
  accessToken: string
  method?: string
  body?: unknown
}

export async function apiFetch<T>(
  path: string,
  { accessToken, method = "GET", body }: ApiFetchOptions
): Promise<T> {
  const url = apiUrl(path)

  const headers: HeadersInit = {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/json",
  }
  if (body !== undefined) {
    headers["Content-Type"] = "application/json"
  }

  const response = await fetch(url, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    cache: "no-store",
  })

  if (response.status === 204) {
    return undefined as T
  }

  const text = await response.text()
  let data: unknown = null
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = text
    }
  }

  if (!response.ok) {
    const detail =
      typeof data === "object" &&
      data !== null &&
      "detail" in data &&
      (data as { detail: unknown }).detail != null
        ? String((data as { detail: unknown }).detail)
        : typeof data === "string" && data
          ? data
          : `Request failed with status ${response.status}`
    throw new ApiError(response.status, detail)
  }

  return data as T
}
