import type { AlertItem } from "../types";

export const AUTH_STORAGE_KEY = "smartprint.auth";
export const UNAUTHORIZED_EVENT = "smartprint:unauthorized";

export const API_URL = (
  import.meta.env.VITE_API_URL ?? "http://localhost:8000"
)
  .trim()
  .replace(/\/+$/, "");

export type RequestOptions = Omit<RequestInit, "headers"> & {
  headers?: Record<string, string>;
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
  token?: string | null,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error(
      "No se pudo conectar con el servidor. Si acaba de iniciar, espere unos segundos e intente nuevamente.",
    );
  }

  if (!response.ok) {
    if (response.status === 401 && token && !path.startsWith("/api/auth/login")) {
      try {
        localStorage.removeItem(AUTH_STORAGE_KEY);
      } catch {
        // Ignore storage errors
      }
      window.dispatchEvent(new Event(UNAUTHORIZED_EVENT));
    }

    const body = (await response.json().catch(() => null)) as {
      detail?: string;
    } | null;
    throw new ApiError(
      body?.detail ?? `Error HTTP ${response.status}`,
      response.status,
    );
  }

  return (await response.json()) as T;
}

export function fetchActiveAlerts(token: string): Promise<AlertItem[]> {
  return apiRequest<AlertItem[]>("/api/alertas", {}, token);
}
