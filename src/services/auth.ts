const API_BASE_URL = "http://localhost:8081";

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

async function parseResponse(response: Response) {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    return response.json();
  }

  const text = await response.text();
  return text ? { message: text } : null;
}

function getErrorMessage(data: unknown, fallback: string) {
  if (typeof data === "string" && data.trim()) {
    return data;
  }

  if (data && typeof data === "object") {
    const possibleKeys = ["message", "mensagem", "error", "erro"] as const;
    const record = data as Record<string, unknown>;

    for (const key of possibleKeys) {
      const value = record[key];
      if (typeof value === "string" && value.trim()) {
        return value;
      }
    }
  }

  return fallback;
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
