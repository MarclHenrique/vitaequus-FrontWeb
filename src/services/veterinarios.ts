import { getAuthToken } from "../lib/auth";
import { API_BASE_URL, getErrorMessage, parseResponse } from "./http";

const VETERINARIO_ME_ENDPOINT = `${API_BASE_URL}/api/v1/veterinarios/me`;

export interface VeterinarioPerfil {
  id?: number | string;
  nome?: string;
  registroProfissional?: string;
  registro_profissional?: string;
  telefone?: string;
  email?: string;
  baseCidade?: string;
  base_cidade?: string;
  role?: string;
  tipo?: string;
}

export interface AtualizarVeterinarioPerfilPayload {
  nome: string;
  telefone: string;
  email: string;
  baseCidade: string;
}

export interface AlterarSenhaVeterinarioPayload {
  senhaAtual: string;
  novaSenha: string;
}

function createBearerHeaders() {
  const token = getAuthToken();

  if (!token) {
    throw new Error("Sessao expirada. Faca login novamente.");
  }

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${token}`,
  };
}

export async function buscarMeuPerfilVeterinario() {
  const response = await fetch(VETERINARIO_ME_ENDPOINT, {
    headers: createBearerHeaders(),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel carregar o perfil do veterinario."));
  }

  return data as VeterinarioPerfil;
}

export async function atualizarMeuPerfilVeterinario(payload: AtualizarVeterinarioPerfilPayload) {
  const response = await fetch(VETERINARIO_ME_ENDPOINT, {
    method: "PUT",
    headers: createBearerHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel atualizar o perfil do veterinario."));
  }

  return data as VeterinarioPerfil;
}

export async function alterarMinhaSenhaVeterinario(payload: AlterarSenhaVeterinarioPayload) {
  const response = await fetch(`${VETERINARIO_ME_ENDPOINT}/senha`, {
    method: "PATCH",
    headers: createBearerHeaders(),
    body: JSON.stringify(payload),
  });

  const data = await parseResponse(response);

  if (!response.ok) {
    throw new Error(getErrorMessage(data, "Nao foi possivel alterar a senha."));
  }

  return data;
}
