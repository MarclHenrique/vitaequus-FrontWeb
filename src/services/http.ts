import { getAuthorizationHeader } from "../lib/auth";

export const API_BASE_URL = "http://localhost:8081";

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
    throw new Error("Sessao expirada. Faca login novamente.");
  }

  return {
    "Content-Type": "application/json",
    Authorization: authorization,
  };
}

export function createMultipartHeaders() {
  const authorization = getAuthorizationHeader();

  if (!authorization) {
    throw new Error("Sessao expirada. Faca login novamente.");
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

export async function requestJson<T>(input: RequestInfo | URL, init: RequestInit, fallbackError: string) {
  const response = await fetch(input, init);
  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, fallbackError));
  }

  return data as T;
}
