import { API_BASE_URL, cleanPayload, createJsonHeaders, requestJson } from "./http";
import type { Raca, StatusNumerico } from "../types/api";

const RACAS_ENDPOINT = `${API_BASE_URL}/api/v1/racas`;

export interface RacaRequest {
  nome: string;
}

export async function listarRacas() {
  return requestJson<Raca[]>(
    RACAS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar as racas.",
  );
}

export async function cadastrarRaca(payload: RacaRequest) {
  return requestJson<Raca>(
    RACAS_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar a raca.",
  );
}

export async function atualizarRaca(id: string | number, payload: RacaRequest) {
  return requestJson<Raca>(
    `${RACAS_ENDPOINT}/${id}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar a raca.",
  );
}

export async function alterarStatusRaca(id: string | number, status: StatusNumerico) {
  return requestJson<Raca>(
    `${RACAS_ENDPOINT}/${id}/status`,
    {
      method: "PATCH",
      headers: createJsonHeaders(),
      body: JSON.stringify({ status }),
    },
    "Nao foi possivel alterar o status da raca.",
  );
}
