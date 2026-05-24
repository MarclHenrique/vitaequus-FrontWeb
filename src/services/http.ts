import { clearAuthSession, getAuthorizationHeader } from "../lib/auth";
import { queryClient } from "../lib/queryClient";

export const API_BASE_URL = import.meta.env.VITE_API_URL;
export const SESSION_EXPIRED_MESSAGE = "Sua sessão expirou. Faça login novamente.";

let isHandlingExpiredSession = false;

export async function parseResponse(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text ? { message: text } : null;
}

export function getErrorMessage(data: unknown, fallback: string) {
  if (typeof data === "string" && data.trim()) {
    return data;
  }

  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    const keys = ["message", "mensagem", "error", "erro", "detail"] as const;

    for (const key of keys) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) {
        return value;
      }
    }
  }

  return fallback;
}

export function createJsonHeaders() {
  const authorization = getAuthorizationHeader();

  if (!authorization) {
    handleExpiredSession();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }

  return {
    "Content-Type": "application/json",
    Authorization: authorization,
  };
}

export function createMultipartHeaders() {
  const authorization = getAuthorizationHeader();

  if (!authorization) {
    handleExpiredSession();
    throw new Error(SESSION_EXPIRED_MESSAGE);
  }

  return {
    Authorization: authorization,
  };
}

export function cleanPayload<T extends object>(payload: T) {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as T;
}

export function isUnauthorizedStatus(status: number) {
  return status === 401 || status === 403;
}

export function handleExpiredSession() {
  if (typeof window === "undefined" || isHandlingExpiredSession) {
    return;
  }

  isHandlingExpiredSession = true;
  clearAuthSession();
  queryClient.clear();

  const loginPath = "/login";
  const isLoginRoute = window.location.pathname === loginPath;

  if (isLoginRoute) {
    isHandlingExpiredSession = false;
    return;
  }

  const redirectUrl = new URL(loginPath, window.location.origin);
  redirectUrl.searchParams.set("motivo", "sessao-expirada");
  window.location.assign(redirectUrl.toString());
}

export async function requestJson<T>(input: RequestInfo | URL, init: RequestInit, fallbackError: string) {
  const response = await fetch(input, init);
  const data = await parseResponse(response);

  if (!response.ok) {
    if (isUnauthorizedStatus(response.status)) {
      handleExpiredSession();
      throw new Error(SESSION_EXPIRED_MESSAGE);
    }

    throw new Error(getErrorMessage(data, fallbackError));
  }

  return data as T;
}
