import { API_BASE_URL, cleanPayload, createJsonHeaders, requestJson } from "./http";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { PageResponse, PaginationParams } from "../types/api";

const PARTOS_ENDPOINT = `${API_BASE_URL}/api/v1/partos`;

export type TipoParto = "NORMAL" | "DISTOCICO" | "CESARIANA";
export type ResultadoParto = "VIVO" | "MORTO";
export type ResultadoPotro = "VIVO" | "MORTO" | "NATIMORTO";
export type CondicaoNeonato = "NORMAL" | "PREMATURO" | "FRACO" | "NECESSITA_OBSERVACAO" | "INTERNADO";
export type SexoPotro = "M" | "F";

export interface PotroPayload {
  nome?: string;
  identificacao?: string;
  sexo?: SexoPotro;
  pelagemInicial?: string;
  pesoNascimento?: number;
  resultado: ResultadoPotro;
  condicaoNeonato?: CondicaoNeonato;
  observacoes?: string;
  animalIdCriado?: number;
}

export interface PartoPayload {
  gestacaoId: number;
  propriedadeId: number;
  dataHora: string;
  tipoParto: TipoParto;
  resultadoParto: ResultadoParto;
  intercorrencias?: string;
  observacoes?: string;
  potros?: PotroPayload[];
}

export interface PartoUpdatePayload {
  tipoParto: TipoParto;
  resultadoParto: ResultadoParto;
  intercorrencias?: string;
  observacoes?: string;
}

export interface PartoFilters extends PaginationParams {
  busca?: string;
  gestacaoId?: number;
  doadoraId?: number;
  propriedadeId?: number;
  dataInicio?: string;
  dataFim?: string;
}

export interface Potro extends PotroPayload {
  id?: number;
  partoId?: number;
  animalIdCriado?: number;
}

export interface Parto extends Omit<PartoPayload, "potros"> {
  id: number;
  doadoraNome?: string;
  propriedadeNome?: string;
  veterinarioNome?: string;
  gestacao?: { id?: number; doadoraNome?: string; doadora?: { nome?: string } | string | null } | string | null;
  propriedade?: { id?: number; nome?: string } | string | null;
  veterinario?: { id?: number; nome?: string } | string | null;
  potros?: Potro[];
  quantidadePotros?: number;
}

interface Page<T> {
  content?: T[];
}

function buildQuery(filters: PartoFilters = {}) {
  const params = new URLSearchParams();

  if (filters.busca) params.set("busca", filters.busca);
  if (filters.gestacaoId) params.set("gestacaoId", String(filters.gestacaoId));
  if (filters.doadoraId) params.set("doadoraId", String(filters.doadoraId));
  if (filters.propriedadeId) params.set("propriedadeId", String(filters.propriedadeId));
  if (filters.dataInicio) params.set("dataInicio", filters.dataInicio);
  if (filters.dataFim) params.set("dataFim", filters.dataFim);
  appendPaginationParams(params, filters);

  return params.toString();
}

function extractArray<T>(data: T[] | Page<T> | Record<string, unknown>) {
  if (Array.isArray(data)) return data;

  const record = data as Record<string, unknown>;
  if (Array.isArray(record.content)) return record.content as T[];
  if (Array.isArray(record.data)) return record.data as T[];

  return [];
}

export async function listarPartosPaginado(filters?: PartoFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Parto[] | PageResponse<Parto> | Record<string, unknown>>(
    query ? `${PARTOS_ENDPOINT}?${query}` : PARTOS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os partos.",
  );

  return toPageResponse<Parto>(data, filters?.size);
}

export async function listarPartos(filters?: PartoFilters) {
  const data = await listarPartosPaginado(filters);
  return data.content;
}

export async function buscarParto(id: string | number) {
  return requestJson<Parto>(
    `${PARTOS_ENDPOINT}/${id}`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar o parto.",
  );
}

export async function criarParto(payload: PartoPayload) {
  return requestJson<Parto>(
    PARTOS_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar o parto.",
  );
}

export async function atualizarParto(id: string | number, payload: PartoUpdatePayload) {
  return requestJson<Parto>(
    `${PARTOS_ENDPOINT}/${id}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar o parto.",
  );
}

export async function listarPotrosParto(id: string | number) {
  const data = await requestJson<Potro[] | Page<Potro> | Record<string, unknown>>(
    `${PARTOS_ENDPOINT}/${id}/potros`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os potros do parto.",
  );

  return extractArray<Potro>(data);
}

export async function criarPotroParto(idParto: string | number, payload: PotroPayload) {
  return requestJson<Potro>(
    `${PARTOS_ENDPOINT}/${idParto}/potros`,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar o potro.",
  );
}

export async function atualizarPotroParto(idParto: string | number, idPotro: string | number, payload: PotroPayload) {
  return requestJson<Potro>(
    `${PARTOS_ENDPOINT}/${idParto}/potros/${idPotro}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar o potro.",
  );
}
