import { getAuthorizationHeader } from "../lib/auth";

const API_BASE_URL = "http://localhost:8081";
const PROPRIETARIOS_ENDPOINT = `${API_BASE_URL}/api/v1/proprietarios`;

export interface ProprietarioPayload {
  nome: string;
  tipoDocumento: string;
  nrDocumento: string;
  telefone: string;
  email: string;
}

export interface Proprietario extends ProprietarioPayload {
  id: number;
}

async function parseResponse(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text ? { message: text } : null;
}

function getErrorMessage(data: unknown, fallback: string) {
  if (typeof data === "string" && data.trim()) {
    return data;
  }

  if (data && typeof data === "object") {
    const possibleKeys = ["message", "mensagem", "error", "erro"] as const;
    const record = data as Record<string, unknown>;

    for (const key of possibleKeys) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) {
        return value;
      }
    }
  }

  return fallback;
}

function createAuthorizedHeaders() {
  const authorization = getAuthorizationHeader();

  if (!authorization) {
    throw new Error("Sessao expirada. Faca login novamente.");
  }

  return {
    "Content-Type": "application/json",
    Authorization: authorization,
  };
}

export async function listarProprietarios() {
  const response = await fetch(PROPRIETARIOS_ENDPOINT, {
    headers: createAuthorizedHeaders(),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel carregar os proprietarios."));
  }

  return Array.isArray(data) ? (data as Proprietario[]) : [];
}

export async function cadastrarProprietario(payload: ProprietarioPayload) {
  const response = await fetch(PROPRIETARIOS_ENDPOINT, {
    method: "POST",
    headers: createAuthorizedHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel cadastrar o proprietario."));
  }

  return data as Proprietario;
}

export async function atualizarProprietario(id: string | number, payload: ProprietarioPayload) {
  const response = await fetch(`${PROPRIETARIOS_ENDPOINT}/${id}`, {
    method: "PUT",
    headers: createAuthorizedHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel atualizar o proprietario."));
  }

  return data as Proprietario;
}

export async function excluirProprietario(id: string | number) {
  const response = await fetch(`${PROPRIETARIOS_ENDPOINT}/${id}`, {
    method: "DELETE",
    headers: createAuthorizedHeaders(),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel excluir o proprietario."));
  }

  return data;
}
