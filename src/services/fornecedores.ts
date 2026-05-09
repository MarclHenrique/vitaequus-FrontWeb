import { API_BASE_URL, cleanPayload, createJsonHeaders, requestJson } from "./http";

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

export async function listarFornecedores() {
  const data = await requestJson<Fornecedor[]>(
    FORNECEDORES_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os fornecedores.",
  );

  return Array.isArray(data) ? data : [];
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
