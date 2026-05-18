import { API_BASE_URL, cleanPayload, createJsonHeaders, requestJson } from "./http";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { PageResponse, PaginationParams } from "../types/api";

const INSUMOS_ENDPOINT = `${API_BASE_URL}/api/v1/insumos`;

export type TipoInsumo = "MEDICAMENTO" | "HORMONIO" | "VACINA" | "VERMIFUGO";
export type UnidadeMedidaInsumo = "FRASCO" | "ML" | "CAIXA" | "UNIDADE" | "DOSE";

export interface InsumoPayload {
  nomeComercial: string;
  tipo: TipoInsumo;
  principioAtivo: string;
  unidadeMedida: UnidadeMedidaInsumo;
  estoqueAtual: number;
  estoqueMinimo: number;
  dataValidade: string;
  fornecedorId: number;
  observacoes?: string;
}

export interface Insumo extends InsumoPayload {
  id: number;
  fornecedorNome?: string;
  fornecedor?: {
    id?: number;
    nome?: string;
  } | null;
}

export interface InsumoFilters extends PaginationParams {
  tipo?: TipoInsumo;
  fornecedorId?: number;
  estoqueBaixo?: boolean;
  vencendoAte?: string;
}

interface Page<T> {
  content?: T[];
}

interface DataEnvelope<T> {
  data?: T[];
}

function buildQuery(filters: InsumoFilters = {}) {
  const params = new URLSearchParams();

  if (filters.tipo) params.set("tipo", filters.tipo);
  if (filters.fornecedorId) params.set("fornecedorId", String(filters.fornecedorId));
  if (filters.estoqueBaixo) params.set("estoqueBaixo", "true");
  if (filters.vencendoAte) params.set("vencendoAte", filters.vencendoAte);
  appendPaginationParams(params, filters);

  return params.toString();
}

export async function listarInsumosPaginado(filters?: InsumoFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Insumo[] | PageResponse<Insumo> | Record<string, unknown>>(
    query ? `${INSUMOS_ENDPOINT}?${query}` : INSUMOS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os insumos.",
  );

  return toPageResponse<Insumo>(data, filters?.size);
}

export async function listarInsumos(filters?: InsumoFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Insumo[] | Page<Insumo> | DataEnvelope<Insumo>>(
    query ? `${INSUMOS_ENDPOINT}?${query}` : INSUMOS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os insumos.",
  );

  if (Array.isArray(data)) return data;
  const record = data as Record<string, unknown>;
  if (Array.isArray(record.content)) return record.content as Insumo[];
  if (Array.isArray(record.data)) return record.data as Insumo[];

  return [];
}

export async function obterInsumo(id: string | number) {
  return requestJson<Insumo>(
    `${INSUMOS_ENDPOINT}/${id}`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar o insumo.",
  );
}

export async function cadastrarInsumo(payload: InsumoPayload) {
  return requestJson<Insumo>(
    INSUMOS_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar o insumo.",
  );
}

export async function atualizarInsumo(id: string | number, payload: InsumoPayload) {
  return requestJson<Insumo>(
    `${INSUMOS_ENDPOINT}/${id}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar o insumo.",
  );
}

export async function excluirInsumo(id: string | number) {
  return requestJson<unknown>(
    `${INSUMOS_ENDPOINT}/${id}`,
    {
      method: "DELETE",
      headers: createJsonHeaders(),
    },
    "Nao foi possivel excluir o insumo.",
  );
}
