import { API_BASE_URL, getErrorMessage, parseResponse } from "./http";

export interface LoginPayload {
  email: string;
  password: string;
}

export interface CadastroPayload {
  nome: string;
  registro_profissional: string;
  telefone: string;
  base_cidade: string;
  email: string;
  senha: string;
  confirmar_senha: string;
}

export async function login(payload: LoginPayload) {
  const response = await fetch(`${API_BASE_URL}/auth/login`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel realizar o login."));
  }

  return data;
}

export async function cadastro(payload: CadastroPayload) {
  const response = await fetch(`${API_BASE_URL}/auth/cadastro`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel concluir o cadastro."));
  }

  return data;
}
