import { API_BASE_URL, createJsonHeaders, requestJson } from "./http";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { PageResponse, PaginationParams } from "../types/api";
import type { TipoVinculoProprietario } from "./proprietarios";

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
  const data = await requestJson<Propriedade[] | PageResponse<Propriedade> | Record<string, unknown>>(
    query ? `${PROPRIEDADES_ENDPOINT}?${query}` : PROPRIEDADES_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar as propriedades.",
  );

  return toPageResponse<Propriedade>(data, filters?.size);
}

export async function listarPropriedades(filters?: PropriedadeFilters) {
  const data = await listarPropriedadesPaginado(filters);
  return data.content;
}

export async function cadastrarPropriedade(payload: PropriedadePayload) {
  return requestJson<Propriedade>(
    PROPRIEDADES_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar a propriedade.",
  );
}

export async function atualizarPropriedade(id: string | number, payload: PropriedadePayload) {
  return requestJson<Propriedade>(
    `${PROPRIEDADES_ENDPOINT}/${id}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar a propriedade.",
  );
}

export async function excluirPropriedade(id: string | number) {
  return requestJson<unknown>(
    `${PROPRIEDADES_ENDPOINT}/${id}`,
    {
      method: "DELETE",
      headers: createJsonHeaders(),
    },
    "Nao foi possivel excluir a propriedade.",
  );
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
  const data = await requestJson<unknown>(
    `${PROPRIEDADES_ENDPOINT}/${id}/proprietarios`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os proprietarios da propriedade.",
  );

  return Array.isArray(data) ? data.map(mapProprietarioResumo) : [];
}
