import { API_BASE_URL, cleanPayload, createJsonHeaders, requestJson } from "./http";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { PageResponse, PaginationParams } from "../types/api";

const EXAMES_REPRODUTIVOS_ENDPOINT = `${API_BASE_URL}/api/v1/exames-reprodutivos`;

export type EdemaUterino = "AUSENTE" | "GRAU_1" | "GRAU_2" | "GRAU_3" | "GRAU_4" | "GRAU_5";
export type CorpoLuteo = "AUSENTE" | "OVARIO_ESQUERDO" | "OVARIO_DIREITO" | "AMBOS";

export interface ExameReprodutivoPayload {
  animalId: number;
  propriedadeId: number;
  dataHora: string;
  diametroFolicular?: number;
  edemaUterino?: EdemaUterino;
  corpoLuteo?: CorpoLuteo;
  insumoId?: number | null;
  observacoes?: string;
}

export interface ExameReprodutivoUpdatePayload {
  diametroFolicular?: number;
  edemaUterino?: EdemaUterino;
  corpoLuteo?: CorpoLuteo;
  insumoId?: number | null;
  observacoes?: string;
}

export interface ExameReprodutivo extends ExameReprodutivoPayload {
  id: number;
  animalNome?: string;
  propriedadeNome?: string;
  veterinarioNome?: string;
  insumoNome?: string;
  insumoNomeComercial?: string;
  nomeComercial?: string;
  animal?: { id?: number; nome?: string; identificacao?: string } | string | null;
  propriedade?: { id?: number; nome?: string } | string | null;
  veterinario?: { id?: number; nome?: string } | string | null;
  insumo?: { id?: number; nomeComercial?: string; nome?: string } | string | null;
}

export interface ExameReprodutivoFilters extends PaginationParams {
  animalId?: number;
  propriedadeId?: number;
  dataInicio?: string;
  dataFim?: string;
}

interface Page<T> {
  content?: T[];
}

function buildQuery(filters: ExameReprodutivoFilters = {}) {
  const params = new URLSearchParams();

  if (filters.animalId) params.set("animalId", String(filters.animalId));
  if (filters.propriedadeId) params.set("propriedadeId", String(filters.propriedadeId));
  if (filters.dataInicio) params.set("dataInicio", filters.dataInicio);
  if (filters.dataFim) params.set("dataFim", filters.dataFim);
  appendPaginationParams(params, filters);

  return params.toString();
}

export async function listarExamesReprodutivosPaginado(filters?: ExameReprodutivoFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<ExameReprodutivo[] | PageResponse<ExameReprodutivo> | Record<string, unknown>>(
    query ? `${EXAMES_REPRODUTIVOS_ENDPOINT}?${query}` : EXAMES_REPRODUTIVOS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os exames reprodutivos.",
  );

  return toPageResponse<ExameReprodutivo>(data, filters?.size);
}

function extractArray<T>(data: T[] | Page<T> | Record<string, unknown>) {
  if (Array.isArray(data)) return data;

  const record = data as Record<string, unknown>;
  if (Array.isArray(record.content)) return record.content as T[];
  if (Array.isArray(record.data)) return record.data as T[];

  return [];
}

export async function listarExamesReprodutivos(filters?: ExameReprodutivoFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<ExameReprodutivo[] | Page<ExameReprodutivo> | Record<string, unknown>>(
    query ? `${EXAMES_REPRODUTIVOS_ENDPOINT}?${query}` : EXAMES_REPRODUTIVOS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os exames reprodutivos.",
  );

  return extractArray<ExameReprodutivo>(data);
}

export async function buscarExameReprodutivo(id: string | number) {
  return requestJson<ExameReprodutivo>(
    `${EXAMES_REPRODUTIVOS_ENDPOINT}/${id}`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar o exame reprodutivo.",
  );
}

export async function criarExameReprodutivo(payload: ExameReprodutivoPayload) {
  return requestJson<ExameReprodutivo>(
    EXAMES_REPRODUTIVOS_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar o exame reprodutivo.",
  );
}

export async function atualizarExameReprodutivo(id: string | number, payload: ExameReprodutivoUpdatePayload) {
  return requestJson<ExameReprodutivo>(
    `${EXAMES_REPRODUTIVOS_ENDPOINT}/${id}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar o exame reprodutivo.",
  );
}
