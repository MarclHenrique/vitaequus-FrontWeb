import { API_BASE_URL, cleanPayload, createJsonHeaders, requestJson } from "./http";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { PageResponse, PaginationParams } from "../types/api";

const FORNECEDORES_ENDPOINT = `${API_BASE_URL}/api/v1/fornecedores`;

export interface FornecedorPayload {
  nome: string;
  contato: string;
  telefone: string;
  email: string;
}

export interface Fornecedor extends FornecedorPayload {
  id: number;
}

export interface FornecedorFilters extends PaginationParams {
  busca?: string;
}

function buildQuery(filters: FornecedorFilters = {}) {
  const params = new URLSearchParams();
  if (filters.busca) params.set("busca", filters.busca);
  appendPaginationParams(params, filters);
  return params.toString();
}

export async function listarFornecedoresPaginado(filters?: FornecedorFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Fornecedor[] | PageResponse<Fornecedor> | Record<string, unknown>>(
    query ? `${FORNECEDORES_ENDPOINT}?${query}` : FORNECEDORES_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os fornecedores.",
  );

  return toPageResponse<Fornecedor>(data, filters?.size);
}

export async function listarFornecedores(filters?: FornecedorFilters) {
  const data = await listarFornecedoresPaginado(filters);
  return data.content;
}

export async function obterFornecedor(id: string | number) {
  return requestJson<Fornecedor>(
    `${FORNECEDORES_ENDPOINT}/${id}`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar o fornecedor.",
  );
}

export async function cadastrarFornecedor(payload: FornecedorPayload) {
  return requestJson<Fornecedor>(
    FORNECEDORES_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar o fornecedor.",
  );
}

export async function atualizarFornecedor(id: string | number, payload: FornecedorPayload) {
  return requestJson<Fornecedor>(
    `${FORNECEDORES_ENDPOINT}/${id}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar o fornecedor.",
  );
}

export async function excluirFornecedor(id: string | number) {
  return requestJson<unknown>(
    `${FORNECEDORES_ENDPOINT}/${id}`,
    {
      method: "DELETE",
      headers: createJsonHeaders(),
    },
    "Nao foi possivel excluir o fornecedor.",
  );
}
