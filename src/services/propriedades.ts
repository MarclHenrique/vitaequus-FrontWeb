import { getAuthorizationHeader } from "../lib/auth";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { PageResponse, PaginationParams } from "../types/api";
import type { TipoVinculoProprietario } from "./proprietarios";

const API_BASE_URL = "http://localhost:8081";
const PROPRIEDADES_ENDPOINT = `${API_BASE_URL}/api/v1/propriedades`;

export type TipoPropriedade = "HARAS" | "CENTRO_DE_REPRODUCAO" | "FAZENDA";

export interface PropriedadePayload {
  nome: string;
  tipoPropriedade: TipoPropriedade;
  endereco: string;
  cidade: string;
  estado: string;
  celular: string;
  email: string;
  proprietarioId?: number;
  tipoVinculo?: TipoVinculoProprietario;
}

export interface Propriedade extends PropriedadePayload {
  id: number;
  proprietario?: {
    id?: number;
    nome?: string;
  } | number | string | null;
  nomeProprietario?: string;
  proprietarioNome?: string;
  proprietarioResponsavel?: string;
  responsavel?: string;
  idProprietario?: number;
  proprietarioResponsavelId?: number;
}

export interface ProprietarioResumo {
  id?: number;
  nome?: string;
  nrDocumento?: string;
  email?: string;
  tipoVinculo?: TipoVinculoProprietario;
}

export interface PropriedadeFilters extends PaginationParams {
  busca?: string;
  tipoPropriedade?: TipoPropriedade;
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

function cleanPayload(payload: PropriedadePayload) {
  return Object.fromEntries(
    Object.entries(payload).filter(([, value]) => value !== undefined && value !== ""),
  ) as PropriedadePayload;
}

function buildQuery(filters: PropriedadeFilters = {}) {
  const params = new URLSearchParams();
  if (filters.busca) params.set("busca", filters.busca);
  if (filters.tipoPropriedade) params.set("tipoPropriedade", filters.tipoPropriedade);
  appendPaginationParams(params, filters);
  return params.toString();
}

export async function listarPropriedadesPaginado(filters?: PropriedadeFilters) {
  const query = buildQuery(filters);
  const response = await fetch(query ? `${PROPRIEDADES_ENDPOINT}?${query}` : PROPRIEDADES_ENDPOINT, {
    headers: createAuthorizedHeaders(),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel carregar as propriedades."));
  }

  return toPageResponse<Propriedade>(data as Propriedade[] | PageResponse<Propriedade> | Record<string, unknown>, filters?.size);
}

export async function listarPropriedades(filters?: PropriedadeFilters) {
  const data = await listarPropriedadesPaginado(filters);
  return data.content;
}

export async function cadastrarPropriedade(payload: PropriedadePayload) {
  const response = await fetch(PROPRIEDADES_ENDPOINT, {
    method: "POST",
    headers: createAuthorizedHeaders(),
    body: JSON.stringify(cleanPayload(payload)),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel cadastrar a propriedade."));
  }

  return data as Propriedade;
}

export async function atualizarPropriedade(id: string | number, payload: PropriedadePayload) {
  const response = await fetch(`${PROPRIEDADES_ENDPOINT}/${id}`, {
    method: "PUT",
    headers: createAuthorizedHeaders(),
    body: JSON.stringify(cleanPayload(payload)),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel atualizar a propriedade."));
  }

  return data as Propriedade;
}

export async function excluirPropriedade(id: string | number) {
  const response = await fetch(`${PROPRIEDADES_ENDPOINT}/${id}`, {
    method: "DELETE",
    headers: createAuthorizedHeaders(),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel excluir a propriedade."));
  }

  return data;
}

function mapProprietarioResumo(item: unknown): ProprietarioResumo {
  const record = item && typeof item === "object" ? (item as Record<string, unknown>) : {};

  return {
    id:
      typeof record.id === "number"
        ? record.id
        : typeof record.ID_PROPRIETARIO === "number"
          ? record.ID_PROPRIETARIO
          : typeof record.proprietarioId === "number"
            ? record.proprietarioId
            : typeof record.idProprietario === "number"
              ? record.idProprietario
              : undefined,
    nome:
      typeof record.nome === "string"
        ? record.nome
        : typeof record.NOME === "string"
          ? record.NOME
          : undefined,
    nrDocumento:
      typeof record.nrDocumento === "string"
        ? record.nrDocumento
        : typeof record.NR_DOCUMENTO === "string"
          ? record.NR_DOCUMENTO
          : typeof record.NRDOCUMENTO === "string"
            ? record.NRDOCUMENTO
            : undefined,
    email:
      typeof record.email === "string"
        ? record.email
        : typeof record.EMAIL === "string"
          ? record.EMAIL
          : undefined,
    tipoVinculo:
      typeof record.tipoVinculo === "string"
        ? (record.tipoVinculo as TipoVinculoProprietario)
        : typeof record.TIPO_VINCULO === "string"
          ? (record.TIPO_VINCULO as TipoVinculoProprietario)
          : undefined,
  };
}

export async function listarProprietariosDaPropriedade(id: string | number) {
  const response = await fetch(`${PROPRIEDADES_ENDPOINT}/${id}/proprietarios`, {
    headers: createAuthorizedHeaders(),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel carregar os proprietarios da propriedade."));
  }

  return Array.isArray(data) ? data.map(mapProprietarioResumo) : [];
}
