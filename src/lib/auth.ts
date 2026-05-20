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
  email?: string;
  tipo?: string;
  registro_profissional?: string;
  telefone?: string;
  base_cidade?: string;
  [key: string]: unknown;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

export function createAuthSession(response: unknown, fallbackUser?: AuthUser): AuthSession {
  if (!isRecord(response)) {
    return { isAuthenticated: true, user: fallbackUser };
  }

  const tokenKeys = ["token", "accessToken", "access_token", "jwt"] as const;
  const userKeys = ["user", "usuario", "data"] as const;
  const tokenTypeKeys = ["tipo", "tokenType", "token_type"] as const;

  const token = tokenKeys
    .map((key) => response[key])
    .find((value): value is string => typeof value === "string" && value.trim().length > 0);

  const nestedUser = userKeys
    .map((key) => response[key])
    .find((value) => value !== undefined);

  const tokenType = tokenTypeKeys
    .map((key) => response[key])
    .find((value): value is string => typeof value === "string" && value.trim().length > 0);

  const directUser: AuthUser = {
    id:
      typeof response.veterinarioId === "string" || typeof response.veterinarioId === "number"
        ? response.veterinarioId
        : fallbackUser?.id,
    veterinarioId:
      typeof response.veterinarioId === "string" || typeof response.veterinarioId === "number"
        ? response.veterinarioId
        : fallbackUser?.veterinarioId,
    nome: typeof response.nome === "string" ? response.nome : fallbackUser?.nome,
    email: typeof response.email === "string" ? response.email : fallbackUser?.email,
    tipo: tokenType ?? fallbackUser?.tipo,
    registro_profissional:
      typeof response.registro_profissional === "string"
        ? response.registro_profissional
        : fallbackUser?.registro_profissional,
    telefone: typeof response.telefone === "string" ? response.telefone : fallbackUser?.telefone,
    base_cidade: typeof response.base_cidade === "string" ? response.base_cidade : fallbackUser?.base_cidade,
  };

  const hasDirectUserData = Object.values(directUser).some((value) => value !== undefined);
  const resolvedUser = isRecord(nestedUser)
    ? ({ ...fallbackUser, ...nestedUser } as AuthUser)
    : hasDirectUserData
      ? directUser
      : fallbackUser;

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

  return user as AuthUser;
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
