import { API_BASE_URL, cleanPayload, createJsonHeaders, requestJson } from "./http";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { PageResponse, PaginationParams, Raca, StatusNumerico } from "../types/api";

const RACAS_ENDPOINT = `${API_BASE_URL}/api/v1/racas`;

export interface RacaRequest {
  nome: string;
}

export interface RacaFilters extends PaginationParams {
  busca?: string;
  status?: StatusNumerico;
}

function buildQuery(filters: RacaFilters = {}) {
  const params = new URLSearchParams();
  if (filters.busca) params.set("busca", filters.busca);
  if (filters.status !== undefined) params.set("status", String(filters.status));
  appendPaginationParams(params, filters);
  return params.toString();
}

export async function listarRacasPaginado(filters?: RacaFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Raca[] | PageResponse<Raca> | Record<string, unknown>>(
    query ? `${RACAS_ENDPOINT}?${query}` : RACAS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar as racas.",
  );

  return toPageResponse<Raca>(data, filters?.size);
}

export async function listarRacas(filters?: RacaFilters) {
  const data = await listarRacasPaginado(filters);
  return data.content;
}

export async function cadastrarRaca(payload: RacaRequest) {
  return requestJson<Raca>(
    RACAS_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar a raca.",
  );
}

export async function atualizarRaca(id: string | number, payload: RacaRequest) {
  return requestJson<Raca>(
    `${RACAS_ENDPOINT}/${id}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar a raca.",
  );
}

export async function alterarStatusRaca(id: string | number, status: StatusNumerico) {
  return requestJson<Raca>(
    `${RACAS_ENDPOINT}/${id}/status`,
    {
      method: "PATCH",
      headers: createJsonHeaders(),
      body: JSON.stringify({ status }),
    },
    "Nao foi possivel alterar o status da raca.",
  );
}
