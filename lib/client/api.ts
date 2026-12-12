export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
    this.name = "ApiError";
  }
}

export type ExtraHeaders = Record<string, string>;

async function request<T>(url: string, init: RequestInit, headers: ExtraHeaders = {}): Promise<T> {
  const response = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...headers } });
  const data: unknown = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message = (data as { error?: string }).error ?? "Algo salió mal, intenta otra vez";
    throw new ApiError(message, response.status);
  }
  return data as T;
}

export function postJson<T>(url: string, body: unknown = {}, headers?: ExtraHeaders): Promise<T> {
  return request<T>(url, { method: "POST", body: JSON.stringify(body) }, headers);
}

export function patchJson<T>(url: string, body: unknown, headers?: ExtraHeaders): Promise<T> {
  return request<T>(url, { method: "PATCH", body: JSON.stringify(body) }, headers);
}

export function deleteJson<T>(url: string, body: unknown, headers?: ExtraHeaders): Promise<T> {
  return request<T>(url, { method: "DELETE", body: JSON.stringify(body) }, headers);
}

export function getJson<T>(url: string): Promise<T> {
  return request<T>(url, { method: "GET", cache: "no-store" });
}

export function errorMessage(error: unknown): string {
  return error instanceof Error ? error.message : "Algo salió mal, intenta otra vez";
}
