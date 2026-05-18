import { API_BASE_URL, cleanPayload, createJsonHeaders, requestJson } from "./http";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { PageResponse, PaginationParams } from "../types/api";

const COBERTURAS_ENDPOINT = `${API_BASE_URL}/api/v1/coberturas`;

export type TipoProcedimentoCobertura = "MONTA_NATURAL" | "IA" | "TE" | "ICSI";
export type TipoSemen = "FRESCO" | "RESFRIADO" | "CONGELADO";

export interface CoberturaPayload {
  doadoraAnimalId: number;
  produtorAnimalId: number;
  propriedadeId: number;
  tipoProcedimento: TipoProcedimentoCobertura;
  tipoSemen?: TipoSemen | null;
  dataHora: string;
  observacoes?: string;
}

export interface CoberturaUpdatePayload {
  tipoProcedimento: TipoProcedimentoCobertura;
  tipoSemen?: TipoSemen | null;
  dataHora: string;
  observacoes?: string;
}

export interface Cobertura extends CoberturaPayload {
  id: number;
  doadoraNome?: string;
  produtorNome?: string;
  propriedadeNome?: string;
  veterinarioNome?: string;
  doadoraAnimal?: { id?: number; nome?: string; identificacao?: string } | string | null;
  produtorAnimal?: { id?: number; nome?: string; identificacao?: string } | string | null;
  propriedade?: { id?: number; nome?: string } | string | null;
  veterinario?: { id?: number; nome?: string } | string | null;
}

export interface CoberturaFilters extends PaginationParams {
  doadoraId?: number;
  produtorId?: number;
  doadoraAnimalId?: number;
  produtorAnimalId?: number;
  propriedadeId?: number;
  dataInicio?: string;
  dataFim?: string;
}

interface Page<T> {
  content?: T[];
}

function buildQuery(filters: CoberturaFilters = {}) {
  const params = new URLSearchParams();

  if (filters.doadoraId) params.set("doadoraId", String(filters.doadoraId));
  if (filters.produtorId) params.set("produtorId", String(filters.produtorId));
  if (filters.doadoraAnimalId) params.set("doadoraAnimalId", String(filters.doadoraAnimalId));
  if (filters.produtorAnimalId) params.set("produtorAnimalId", String(filters.produtorAnimalId));
  if (filters.propriedadeId) params.set("propriedadeId", String(filters.propriedadeId));
  if (filters.dataInicio) params.set("dataInicio", filters.dataInicio);
  if (filters.dataFim) params.set("dataFim", filters.dataFim);
  appendPaginationParams(params, filters);

  return params.toString();
}

export async function listarCoberturasPaginado(filters?: CoberturaFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Cobertura[] | PageResponse<Cobertura> | Record<string, unknown>>(
    query ? `${COBERTURAS_ENDPOINT}?${query}` : COBERTURAS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar as coberturas.",
  );

  return toPageResponse<Cobertura>(data, filters?.size);
}

function extractArray<T>(data: T[] | Page<T> | Record<string, unknown>) {
  if (Array.isArray(data)) return data;

  const record = data as Record<string, unknown>;
  if (Array.isArray(record.content)) return record.content as T[];
  if (Array.isArray(record.data)) return record.data as T[];

  return [];
}

export async function listarCoberturas(filters?: CoberturaFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Cobertura[] | Page<Cobertura> | Record<string, unknown>>(
    query ? `${COBERTURAS_ENDPOINT}?${query}` : COBERTURAS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar as coberturas.",
  );

  return extractArray<Cobertura>(data);
}

export async function buscarCobertura(id: string | number) {
  return requestJson<Cobertura>(
    `${COBERTURAS_ENDPOINT}/${id}`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar a cobertura.",
  );
}

export async function criarCobertura(payload: CoberturaPayload) {
  return requestJson<Cobertura>(
    COBERTURAS_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar a cobertura.",
  );
}

export async function atualizarCobertura(id: string | number, payload: CoberturaUpdatePayload) {
  return requestJson<Cobertura>(
    `${COBERTURAS_ENDPOINT}/${id}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar a cobertura.",
  );
}
