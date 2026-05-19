import { API_BASE_URL, cleanPayload, createJsonHeaders, requestJson } from "./http";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { PageResponse, PaginationParams } from "../types/api";

const GESTACOES_ENDPOINT = `${API_BASE_URL}/api/v1/gestacoes`;
const CHECKUPS_GESTACIONAIS_ENDPOINT = `${API_BASE_URL}/api/v1/checkups-gestacionais`;

export type ResultadoGestacao = "PRENHE" | "VAZIA" | "REABSORCAO" | "ABORTO";
export type StatusGestacao = "EM_ANDAMENTO" | "FINALIZADA";

export interface GestacaoPayload {
  coberturaId: number;
  dataDiagnosticoInicial: string;
  resultado: ResultadoGestacao;
  dataPrevisaoParto?: string | null;
  observacoes?: string;
}

export interface GestacaoResultadoPayload {
  resultado: ResultadoGestacao;
  observacoes?: string;
}

export interface CheckupGestacionalPayload {
  dataHora: string;
  resultado: string;
  observacoes?: string;
}

export interface CheckupGestacionalUpdatePayload {
  resultado: string;
  observacoes?: string;
}

export interface Gestacao extends GestacaoPayload {
  id: number;
  doadoraId?: number;
  doadoraAnimalId?: number;
  status: StatusGestacao;
  doadoraNome?: string;
  propriedadeNome?: string;
  veterinarioNome?: string;
  doadora?: { id?: number; nome?: string; identificacao?: string } | string | null;
  cobertura?: { id?: number; propriedadeNome?: string } | string | null;
  veterinario?: { id?: number; nome?: string } | string | null;
  checkups?: CheckupGestacional[];
}

export interface CheckupGestacional extends CheckupGestacionalPayload {
  id: number;
  gestacaoId?: number;
  gestacao?: Gestacao | string | null;
  gestacaoDoadoraNome?: string;
  doadoraNome?: string;
  propriedadeNome?: string;
  veterinarioNome?: string;
  veterinario?: { id?: number; nome?: string } | string | null;
}

export interface GestacaoFilters extends PaginationParams {
  doadoraId?: number;
  coberturaId?: number;
  resultado?: ResultadoGestacao;
  status?: StatusGestacao;
  dataInicio?: string;
  dataFim?: string;
}

export interface CheckupGestacionalFilters extends PaginationParams {
  gestacaoId?: number;
  resultado?: string;
  dataInicio?: string;
  dataFim?: string;
}

interface Page<T> {
  content?: T[];
}

function buildQuery(filters: GestacaoFilters = {}) {
  const params = new URLSearchParams();

  if (filters.doadoraId) params.set("doadoraId", String(filters.doadoraId));
  if (filters.coberturaId) params.set("coberturaId", String(filters.coberturaId));
  if (filters.resultado) params.set("resultado", filters.resultado);
  if (filters.status) params.set("status", filters.status);
  if (filters.dataInicio) params.set("dataInicio", filters.dataInicio);
  if (filters.dataFim) params.set("dataFim", filters.dataFim);
  appendPaginationParams(params, filters);

  return params.toString();
}

function buildCheckupQuery(filters: CheckupGestacionalFilters = {}) {
  const params = new URLSearchParams();

  if (filters.gestacaoId) params.set("gestacaoId", String(filters.gestacaoId));
  if (filters.resultado) params.set("resultado", filters.resultado);
  if (filters.dataInicio) params.set("dataInicio", filters.dataInicio);
  if (filters.dataFim) params.set("dataFim", filters.dataFim);
  appendPaginationParams(params, filters);

  return params.toString();
}

export async function listarGestacoesPaginado(filters?: GestacaoFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Gestacao[] | PageResponse<Gestacao> | Record<string, unknown>>(
    query ? `${GESTACOES_ENDPOINT}?${query}` : GESTACOES_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar as gestacoes.",
  );

  return toPageResponse<Gestacao>(data, filters?.size);
}

function extractArray<T>(data: T[] | Page<T> | Record<string, unknown>) {
  if (Array.isArray(data)) return data;

  const record = data as Record<string, unknown>;
  if (Array.isArray(record.content)) return record.content as T[];
  if (Array.isArray(record.data)) return record.data as T[];

  return [];
}

export async function listarGestacoes(filters?: GestacaoFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Gestacao[] | Page<Gestacao> | Record<string, unknown>>(
    query ? `${GESTACOES_ENDPOINT}?${query}` : GESTACOES_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar as gestacoes.",
  );

  return extractArray<Gestacao>(data);
}

export async function buscarGestacao(id: string | number) {
  return requestJson<Gestacao>(
    `${GESTACOES_ENDPOINT}/${id}`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar a gestacao.",
  );
}

export async function criarGestacao(payload: GestacaoPayload) {
  return requestJson<Gestacao>(
    GESTACOES_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar o diagnostico de gestacao.",
  );
}

export async function atualizarResultadoGestacao(id: string | number, payload: GestacaoResultadoPayload) {
  return requestJson<Gestacao>(
    `${GESTACOES_ENDPOINT}/${id}/resultado`,
    {
      method: "PATCH",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar o resultado da gestacao.",
  );
}

export async function listarCheckupsGestacao(id: string | number) {
  const data = await requestJson<CheckupGestacional[] | Page<CheckupGestacional> | Record<string, unknown>>(
    `${GESTACOES_ENDPOINT}/${id}/checkups`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os check-ups da gestacao.",
  );

  return extractArray<CheckupGestacional>(data);
}

export async function listarCheckupsGestacionais(filters?: CheckupGestacionalFilters) {
  const query = buildCheckupQuery(filters);
  const data = await requestJson<CheckupGestacional[] | PageResponse<CheckupGestacional> | Record<string, unknown>>(
    query ? `${CHECKUPS_GESTACIONAIS_ENDPOINT}?${query}` : CHECKUPS_GESTACIONAIS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os check-ups gestacionais.",
  );

  return toPageResponse<CheckupGestacional>(data, filters?.size);
}

export const listarCheckupsGestacionaisPaginado = listarCheckupsGestacionais;

export async function criarCheckupGestacao(id: string | number, payload: CheckupGestacionalPayload) {
  return requestJson<CheckupGestacional>(
    `${GESTACOES_ENDPOINT}/${id}/checkups`,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar o check-up gestacional.",
  );
}

export async function atualizarCheckupGestacao(idGestacao: string | number, idCheckup: string | number, payload: CheckupGestacionalUpdatePayload) {
  return requestJson<CheckupGestacional>(
    `${GESTACOES_ENDPOINT}/${idGestacao}/checkups/${idCheckup}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar o check-up gestacional.",
  );
}

export async function atualizarCheckupGestacional(idCheckup: string | number, payload: CheckupGestacionalUpdatePayload) {
  return requestJson<CheckupGestacional>(
    `${CHECKUPS_GESTACIONAIS_ENDPOINT}/${idCheckup}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar o check-up gestacional.",
  );
}
