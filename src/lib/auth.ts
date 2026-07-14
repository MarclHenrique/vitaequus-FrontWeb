export const AUTH_STORAGE_KEY = "vitaequus.auth";

export interface AuthSession {
  isAuthenticated: boolean;
  token?: string;
  tokenType?: string;
  user?: unknown;
}

export interface AuthUser {
  id?: string | number;
  veterinarioId?: string | number;
  nome?: string;
  nomeCompleto?: string;
  name?: string;
  fullName?: string;
  email?: string;
  tipo?: string;
  role?: string;
  registroProfissional?: string;
  registro_profissional?: string;
  telefone?: string;
  baseCidade?: string;
  base_cidade?: string;
  [key: string]: unknown;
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

  return undefined;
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

function findNestedUserRecord(record: Record<string, unknown>): Record<string, unknown> | undefined {
  const userKeys = ["user", "usuario", "veterinario", "perfil", "profile", "data"] as const;

  for (const key of userKeys) {
    const value = record[key];

    if (!isRecord(value)) {
      continue;
    }

    if (getString(value, ["nome", "nomeCompleto", "nome_completo", "name", "fullName", "full_name", "email"])) {
      return value;
    }

    const nested = findNestedUserRecord(value);
    if (nested) {
      return nested;
    }
  }

  return undefined;
}

function findFirstString(value: unknown, keys: string[], depth = 0): string | undefined {
  if (!isRecord(value) || depth > 3) {
    return undefined;
  }

  const direct = getString(value, keys);
  if (direct) {
    return direct;
  }

  for (const nestedValue of Object.values(value)) {
    const nested = findFirstString(nestedValue, keys, depth + 1);
    if (nested) {
      return nested;
    }
  }

  return undefined;
}

export function normalizeAuthUser(value: unknown, fallbackUser?: AuthUser): AuthUser | undefined {
  if (!isRecord(value)) {
    return fallbackUser;
  }

  const nestedUser = findNestedUserRecord(value);
  const source = nestedUser ? { ...value, ...nestedUser } : value;
  const normalized: AuthUser = {
    ...fallbackUser,
    ...source,
    id: getId(source, ["id", "veterinarioId", "veterinario_id"]) ?? fallbackUser?.id,
    veterinarioId: getId(source, ["veterinarioId", "veterinario_id", "id"]) ?? fallbackUser?.veterinarioId,
    nome: getString(source, ["nome", "nomeCompleto", "nome_completo", "name", "fullName", "full_name"]) ?? fallbackUser?.nome,
    email: getString(source, ["email", "username", "login"]) ?? fallbackUser?.email,
    tipo: getString(source, ["tipo", "role", "perfil", "authority"]) ?? fallbackUser?.tipo,
    registro_profissional:
      getString(source, ["registro_profissional", "registroProfissional", "crmv", "registro"]) ??
      fallbackUser?.registro_profissional,
    telefone: getString(source, ["telefone", "phone", "celular"]) ?? fallbackUser?.telefone,
    base_cidade: getString(source, ["base_cidade", "baseCidade", "cidade", "city"]) ?? fallbackUser?.base_cidade,
  };

  return Object.values(normalized).some((item) => item !== undefined) ? normalized : fallbackUser;
}

export function createAuthSession(response: unknown, fallbackUser?: AuthUser): AuthSession {
  if (!isRecord(response)) {
    return { isAuthenticated: true, user: fallbackUser };
  }

  const tokenKeys = ["token", "accessToken", "access_token", "jwt"] as const;
  const tokenTypeKeys = ["tokenType", "token_type", "tipoToken"] as const;

  const token = findFirstString(response, [...tokenKeys]);
  const directTipo = getString(response, ["tipo"]);
  const tokenType =
    findFirstString(response, [...tokenTypeKeys]) ??
    (directTipo && ["bearer", "basic"].includes(directTipo.toLowerCase()) ? directTipo : undefined);
  const resolvedUser = normalizeAuthUser(response, fallbackUser);

  return {
    isAuthenticated: true,
    token,
    tokenType,
    user: resolvedUser,
  };
}

export function getAuthSession(): AuthSession | null {
  const raw = localStorage.getItem(AUTH_STORAGE_KEY);

  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as AuthSession;
  } catch {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    return null;
  }
}

export function getLoggedUser(): AuthUser | null {
  const user = getAuthSession()?.user;

  if (!isRecord(user)) {
    return null;
  }

  return normalizeAuthUser(user) ?? null;
}

export function getAuthToken(): string | null {
  return getAuthSession()?.token ?? null;
}

export function getAuthorizationHeader(): string | null {
  const session = getAuthSession();

  if (!session?.token) {
    return null;
  }

  return session.tokenType ? `${session.tokenType} ${session.token}` : `Bearer ${session.token}`;
}

export function isAuthenticated(): boolean {
  return getAuthSession()?.isAuthenticated === true;
}

export function saveAuthSession(session: AuthSession) {
  localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
  localStorage.setItem("isAuthenticated", String(session.isAuthenticated));
}

export function clearAuthSession() {
  localStorage.removeItem(AUTH_STORAGE_KEY);
  localStorage.removeItem("isAuthenticated");

  try {
    sessionStorage.removeItem(AUTH_STORAGE_KEY);
    sessionStorage.removeItem("isAuthenticated");
  } catch {
    // sessionStorage may be unavailable in restricted browser contexts.
  }
}
