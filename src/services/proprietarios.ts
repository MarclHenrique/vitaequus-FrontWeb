import { API_BASE_URL, createJsonHeaders, requestJson } from "./http";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { PageResponse, PaginationParams } from "../types/api";

const PROPRIETARIOS_ENDPOINT = `${API_BASE_URL}/api/v1/proprietarios`;
const PROPRIETARIOS_RECENTES_KEY = "vitaequus:proprietarios-recentes";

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

export interface PropriedadeResumo {
  id?: number;
  nome?: string;
  cidade?: string;
  estado?: string;
  tipoVinculo?: TipoVinculoProprietario;
}

export type TipoVinculoProprietario = "DONO" | "ARRENDATARIO" | "RESPONSAVEL" | "SOCIO";

export interface ProprietarioFilters extends PaginationParams {
  busca?: string;
}

function getStorage() {
  return typeof window === "undefined" ? undefined : window.localStorage;
}

function dedupeProprietarios(proprietarios: Proprietario[]) {
  return Array.from(new Map(proprietarios.map((proprietario) => [proprietario.id, proprietario])).values());
}

export function listarProprietariosRecentes() {
  const storage = getStorage();

  if (!storage) {
    return [];
  }

  try {
    const data = JSON.parse(storage.getItem(PROPRIETARIOS_RECENTES_KEY) ?? "[]");
    return Array.isArray(data) ? (data as Proprietario[]).filter((item) => typeof item.id === "number") : [];
  } catch {
    return [];
  }
}

export function salvarProprietarioRecente(proprietario: Proprietario) {
  const storage = getStorage();

  if (!storage) {
    return;
  }

  const recentes = dedupeProprietarios([proprietario, ...listarProprietariosRecentes()]).slice(0, 20);
  storage.setItem(PROPRIETARIOS_RECENTES_KEY, JSON.stringify(recentes));
}

export function removerProprietarioRecente(id: string | number) {
  const storage = getStorage();

  if (!storage) {
    return;
  }

  const recentes = listarProprietariosRecentes().filter((proprietario) => String(proprietario.id) !== String(id));
  storage.setItem(PROPRIETARIOS_RECENTES_KEY, JSON.stringify(recentes));
}

export function combinarComProprietariosRecentes(proprietarios: Proprietario[]) {
  return dedupeProprietarios([...proprietarios, ...listarProprietariosRecentes()]);
}

function buildQuery(filters: ProprietarioFilters = {}) {
  const params = new URLSearchParams();
  if (filters.busca) params.set("busca", filters.busca);
  appendPaginationParams(params, filters);
  return params.toString();
}

export async function listarProprietariosPaginado(filters?: ProprietarioFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Proprietario[] | PageResponse<Proprietario> | Record<string, unknown>>(
    query ? `${PROPRIETARIOS_ENDPOINT}?${query}` : PROPRIETARIOS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os proprietarios.",
  );

  const page = toPageResponse<Proprietario>(data, filters?.size);
  const shouldMergeRecentes = (filters?.page ?? 0) === 0;
  if (!shouldMergeRecentes) return page;

  const content = combinarComProprietariosRecentes(page.content).slice(0, page.size);
  return { ...page, content, numberOfElements: content.length, empty: content.length === 0 };
}

export async function listarProprietarios(filters?: ProprietarioFilters) {
  const data = await listarProprietariosPaginado(filters);
  return data.content;
}

export async function cadastrarProprietario(payload: ProprietarioPayload) {
  return requestJson<Proprietario>(
    PROPRIETARIOS_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(payload),
    },
    "Nao foi possivel cadastrar o proprietario.",
  );
}

export async function atualizarProprietario(id: string | number, payload: ProprietarioPayload) {
  return requestJson<Proprietario>(
    `${PROPRIETARIOS_ENDPOINT}/${id}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(payload),
    },
    "Nao foi possivel atualizar o proprietario.",
  );
}

export async function excluirProprietario(id: string | number) {
  return requestJson<unknown>(
    `${PROPRIETARIOS_ENDPOINT}/${id}`,
    {
      method: "DELETE",
      headers: createJsonHeaders(),
    },
    "Nao foi possivel excluir o proprietario.",
  );
}

export async function atualizarTipoVinculoPropriedade(
  idProprietario: string | number,
  idPropriedade: string | number,
  tipoVinculo: TipoVinculoProprietario,
) {
  return requestJson<unknown>(
    `${PROPRIETARIOS_ENDPOINT}/${idProprietario}/propriedades/${idPropriedade}/tipo-vinculo`,
    {
      method: "PATCH",
      headers: createJsonHeaders(),
      body: JSON.stringify({ tipoVinculo }),
    },
    "Nao foi possivel alterar o tipo de vinculo.",
  );
}

function mapPropriedadeResumo(item: unknown): PropriedadeResumo {
  const record = item && typeof item === "object" ? (item as Record<string, unknown>) : {};

  return {
    id:
      typeof record.id === "number"
        ? record.id
        : typeof record.ID_PROPRIEDADE === "number"
          ? record.ID_PROPRIEDADE
          : undefined,
    nome:
      typeof record.nome === "string"
        ? record.nome
        : typeof record.NOME === "string"
          ? record.NOME
          : undefined,
    cidade:
      typeof record.cidade === "string"
        ? record.cidade
        : typeof record.CIDADE === "string"
          ? record.CIDADE
          : undefined,
    estado:
      typeof record.estado === "string"
        ? record.estado
        : typeof record.ESTADO === "string"
          ? record.ESTADO
          : undefined,
    tipoVinculo:
      typeof record.tipoVinculo === "string"
        ? (record.tipoVinculo as TipoVinculoProprietario)
        : typeof record.TIPO_VINCULO === "string"
          ? (record.TIPO_VINCULO as TipoVinculoProprietario)
          : undefined,
  };
}

export async function listarPropriedadesDoProprietario(id: string | number) {
  const data = await requestJson<unknown>(
    `${PROPRIETARIOS_ENDPOINT}/${id}/propriedades`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar as propriedades do proprietario.",
  );

  return Array.isArray(data) ? data.map(mapPropriedadeResumo) : [];
}
