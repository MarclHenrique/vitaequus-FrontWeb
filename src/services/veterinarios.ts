import { API_BASE_URL, createJsonHeaders, requestJson } from "./http";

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

export async function buscarMeuPerfilVeterinario() {
  return requestJson<VeterinarioPerfil>(
    VETERINARIO_ME_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar o perfil do veterinario.",
  );
}

export async function atualizarMeuPerfilVeterinario(payload: AtualizarVeterinarioPerfilPayload) {
  return requestJson<VeterinarioPerfil>(
    VETERINARIO_ME_ENDPOINT,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(payload),
    },
    "Nao foi possivel atualizar o perfil do veterinario.",
  );
}

export async function alterarMinhaSenhaVeterinario(payload: AlterarSenhaVeterinarioPayload) {
  return requestJson<unknown>(
    `${VETERINARIO_ME_ENDPOINT}/senha`,
    {
      method: "PATCH",
      headers: createJsonHeaders(),
      body: JSON.stringify(payload),
    },
    "Nao foi possivel alterar a senha.",
  );
}
