import { API_BASE_URL, cleanPayload, createJsonHeaders, requestJson } from "./http";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { PageResponse, PaginationParams } from "../types/api";

const ATENDIMENTOS_ENDPOINT = `${API_BASE_URL}/api/v1/atendimentos`;

export type TipoAtendimento = "CLINICO_GERAL" | "VACINACAO" | "VERMIFUGACAO" | "EXAME_LABORATORIO";
export type ViaAdministracao = "INTRAVENOSA" | "INTRAMUSCULAR" | "ORAL" | "SUBCUTANEA";

export interface MedicacaoPayload {
  insumoId: number;
  dose: string;
  quantidadeAplicada: number;
  viaAdministracao: ViaAdministracao;
  observacoes?: string;
}

export interface AtendimentoPayload {
  animalId: number;
  propriedadeId: number;
  dataHora: string;
  tipoAtendimento: TipoAtendimento;
  queixaPrincipal: string;
  diagnosticoPresuntivo: string;
  conduta: string;
  medicacoes?: MedicacaoPayload[];
}

export interface AtendimentoUpdatePayload {
  diagnosticoPresuntivo: string;
  conduta: string;
}

export interface MedicacaoAtendimento extends MedicacaoPayload {
  id: number;
  insumoNome?: string;
  insumoNomeComercial?: string;
  nomeComercial?: string;
  unidadeMedida?: string;
  insumo?: {
    id?: number;
    nomeComercial?: string;
    nome?: string;
    unidadeMedida?: string;
  } | string | null;
}

export interface Atendimento extends AtendimentoPayload {
  id: number;
  animalNome?: string;
  propriedadeNome?: string;
  veterinarioNome?: string;
  animal?: { id?: number; nome?: string } | string | null;
  propriedade?: { id?: number; nome?: string } | string | null;
  veterinario?: { id?: number; nome?: string } | string | null;
  medicacoes?: MedicacaoAtendimento[];
}

export interface AtendimentoFilters extends PaginationParams {
  animalId?: number;
  tipo?: TipoAtendimento;
  dataInicio?: string;
  dataFim?: string;
}

interface Page<T> {
  content?: T[];
}

function buildQuery(filters: AtendimentoFilters = {}) {
  const params = new URLSearchParams();

  if (filters.animalId) params.set("animalId", String(filters.animalId));
  if (filters.tipo) params.set("tipo", filters.tipo);
  if (filters.dataInicio) params.set("dataInicio", filters.dataInicio);
  if (filters.dataFim) params.set("dataFim", filters.dataFim);
  appendPaginationParams(params, filters);

  return params.toString();
}

export async function listarAtendimentosPaginado(filters?: AtendimentoFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Atendimento[] | PageResponse<Atendimento> | Record<string, unknown>>(
    query ? `${ATENDIMENTOS_ENDPOINT}?${query}` : ATENDIMENTOS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os atendimentos.",
  );

  return toPageResponse<Atendimento>(data, filters?.size);
}

function extractArray<T>(data: T[] | Page<T> | Record<string, unknown>) {
  if (Array.isArray(data)) return data;

  const record = data as Record<string, unknown>;
  if (Array.isArray(record.content)) return record.content as T[];
  if (Array.isArray(record.data)) return record.data as T[];

  return [];
}

export async function listarAtendimentos(filters?: AtendimentoFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Atendimento[] | Page<Atendimento> | Record<string, unknown>>(
    query ? `${ATENDIMENTOS_ENDPOINT}?${query}` : ATENDIMENTOS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os atendimentos.",
  );

  return extractArray<Atendimento>(data);
}

export async function obterAtendimento(id: string | number) {
  return requestJson<Atendimento>(
    `${ATENDIMENTOS_ENDPOINT}/${id}`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar o atendimento.",
  );
}

export async function cadastrarAtendimento(payload: AtendimentoPayload) {
  return requestJson<Atendimento>(
    ATENDIMENTOS_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar o atendimento.",
  );
}

export async function atualizarAtendimento(id: string | number, payload: AtendimentoUpdatePayload) {
  return requestJson<Atendimento>(
    `${ATENDIMENTOS_ENDPOINT}/${id}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar o atendimento.",
  );
}

export async function listarMedicacoesAtendimento(id: string | number) {
  const data = await requestJson<MedicacaoAtendimento[] | Page<MedicacaoAtendimento> | Record<string, unknown>>(
    `${ATENDIMENTOS_ENDPOINT}/${id}/medicacoes`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar as medicacoes do atendimento.",
  );

  return extractArray<MedicacaoAtendimento>(data);
}

export async function adicionarMedicacaoAtendimento(id: string | number, payload: MedicacaoPayload) {
  return requestJson<MedicacaoAtendimento>(
    `${ATENDIMENTOS_ENDPOINT}/${id}/medicacoes`,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel adicionar a medicacao.",
  );
}

export async function excluirMedicacaoAtendimento(idAtendimento: string | number, idMedicacao: string | number) {
  return requestJson<unknown>(
    `${ATENDIMENTOS_ENDPOINT}/${idAtendimento}/medicacoes/${idMedicacao}`,
    {
      method: "DELETE",
      headers: createJsonHeaders(),
    },
    "Nao foi possivel remover a medicacao.",
  );
}
