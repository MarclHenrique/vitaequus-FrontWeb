import { API_BASE_URL, createJsonHeaders, requestJson } from "./http";

const VETERINARIO_ME_ENDPOINT = `${API_BASE_URL}/api/v1/veterinarios/me`;

export interface VeterinarioPerfil {
  id?: number | string;
  nome?: string;
  nomeCompleto?: string;
  nome_completo?: string;
  name?: string;
  fullName?: string;
  full_name?: string;
  registroProfissional?: string;
  registro_profissional?: string;
  crmv?: string;
  registro?: string;
  telefone?: string;
  phone?: string;
  celular?: string;
  email?: string;
  username?: string;
  login?: string;
  baseCidade?: string;
  base_cidade?: string;
  cidade?: string;
  city?: string;
  role?: string;
  tipo?: string;
  authority?: string;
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
  const data = await requestJson<unknown>(
    VETERINARIO_ME_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar o perfil do veterinario.",
  );

  return normalizeVeterinarioPerfil(data);
}

export async function atualizarMeuPerfilVeterinario(payload: AtualizarVeterinarioPerfilPayload) {
  const data = await requestJson<unknown>(
    VETERINARIO_ME_ENDPOINT,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(payload),
    },
    "Nao foi possivel atualizar o perfil do veterinario.",
  );

  return normalizeVeterinarioPerfil(data);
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getString(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = record[key];

    if (typeof value === "string" && value.trim()) {
      return value;
    }
  }

  return "";
}

function getId(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = record[key];

    if (typeof value === "string" || typeof value === "number") {
      return value;
    }
  }

  return undefined;
}

function findPerfilRecord(value: unknown): Record<string, unknown> {
  if (!isRecord(value)) {
    return {};
  }

  if (getString(value, ["nome", "nomeCompleto", "nome_completo", "name", "fullName", "full_name", "email"])) {
    return value;
  }

  const nestedKeys = ["data", "content", "user", "usuario", "veterinario", "perfil", "profile"] as const;
  for (const key of nestedKeys) {
    const nested = findPerfilRecord(value[key]);

    if (Object.keys(nested).length > 0) {
      return nested;
    }
  }

  return value;
}

function normalizeVeterinarioPerfil(value: unknown): VeterinarioPerfil {
  const source = findPerfilRecord(value);

  return {
    ...source,
    id: getId(source, ["id", "veterinarioId", "veterinario_id"]),
    nome: getString(source, ["nome", "nomeCompleto", "nome_completo", "name", "fullName", "full_name"]),
    registroProfissional: getString(source, ["registroProfissional", "registro_profissional", "crmv", "registro"]),
    registro_profissional: getString(source, ["registro_profissional", "registroProfissional", "crmv", "registro"]),
    telefone: getString(source, ["telefone", "phone", "celular"]),
    email: getString(source, ["email", "username", "login"]),
    baseCidade: getString(source, ["baseCidade", "base_cidade", "cidade", "city"]),
    base_cidade: getString(source, ["base_cidade", "baseCidade", "cidade", "city"]),
    role: getString(source, ["role", "tipo", "authority"]),
    tipo: getString(source, ["tipo", "role", "authority"]),
  };
}
