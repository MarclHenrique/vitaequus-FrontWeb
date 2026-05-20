import { API_BASE_URL, cleanPayload, createJsonHeaders, createMultipartHeaders, requestJson } from "./http";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { Animal, AnimalRequest, CategoriaAnimal, MovimentacaoAnimal, MovimentacaoRequest, Page, PageResponse, PaginationParams, StatusAnimal, TimelineEvento } from "../types/api";

const ANIMAIS_ENDPOINT = `${API_BASE_URL}/api/v1/animais`;

export interface AnimalFotoResponse {
  url?: string;
  urlFoto?: string;
}

export interface AnimalFilters extends PaginationParams {
  categoria?: CategoriaAnimal;
  status?: StatusAnimal;
  idPropriedade?: number;
}

function buildQuery(filters: AnimalFilters = {}) {
  const params = new URLSearchParams();

  if (filters.categoria) params.set("categoria", filters.categoria);
  if (filters.status) params.set("status", filters.status);
  if (filters.idPropriedade) params.set("idPropriedade", String(filters.idPropriedade));
  appendPaginationParams(params, filters);

  return params.toString();
}

export async function listarAnimaisPaginado(filters?: AnimalFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Animal[] | PageResponse<Animal> | Record<string, unknown>>(
    query ? `${ANIMAIS_ENDPOINT}?${query}` : ANIMAIS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os animais.",
  );

  return toPageResponse<Animal>(data, filters?.size);
}

export async function listarAnimais(filters?: AnimalFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<Animal[] | Page<Animal>>(
    query ? `${ANIMAIS_ENDPOINT}?${query}` : ANIMAIS_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os animais.",
  );

  return Array.isArray(data) ? data : data.content ?? [];
}

export async function obterAnimal(id: string | number) {
  return requestJson<Animal>(
    `${ANIMAIS_ENDPOINT}/${id}`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os dados do animal.",
  );
}

export async function cadastrarAnimal(payload: AnimalRequest) {
  return requestJson<Animal>(
    ANIMAIS_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload as unknown as Record<string, unknown>)),
    },
    "Nao foi possivel cadastrar o animal.",
  );
}

export async function atualizarAnimal(id: string | number, payload: AnimalRequest) {
  return requestJson<Animal>(
    `${ANIMAIS_ENDPOINT}/${id}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload as unknown as Record<string, unknown>)),
    },
    "Nao foi possivel atualizar o animal.",
  );
}

export async function alterarStatusAnimal(id: string | number, status: StatusAnimal) {
  return requestJson<Animal>(
    `${ANIMAIS_ENDPOINT}/${id}/status`,
    {
      method: "PATCH",
      headers: createJsonHeaders(),
      body: JSON.stringify({ status }),
    },
    "Nao foi possivel alterar o status do animal.",
  );
}

export async function enviarFotoAnimal(id: string | number, file: File) {
  const formData = new FormData();
  formData.append("file", file);

  return requestJson<AnimalFotoResponse>(
    `${ANIMAIS_ENDPOINT}/${id}/foto`,
    {
      method: "POST",
      headers: createMultipartHeaders(),
      body: formData,
    },
    "Nao foi possivel enviar a foto do animal.",
  );
}

export function getAnimalPhotoUrl(animal?: Pick<Animal, "fotoUrl" | "urlFoto"> | null) {
  const photoPath = animal?.urlFoto || animal?.fotoUrl;

  if (!photoPath) {
    return null;
  }

  if (/^https?:\/\//i.test(photoPath)) {
    return photoPath;
  }

  return `${API_BASE_URL}${photoPath.startsWith("/") ? photoPath : `/${photoPath}`}`;
}

export async function listarMovimentacoesAnimal(id: string | number) {
  return requestJson<MovimentacaoAnimal[]>(
    `${ANIMAIS_ENDPOINT}/${id}/movimentacoes`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar as movimentacoes do animal.",
  );
}

export async function registrarMovimentacaoAnimal(id: string | number, payload: MovimentacaoRequest) {
  return requestJson<MovimentacaoAnimal>(
    `${ANIMAIS_ENDPOINT}/${id}/movimentacoes`,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload as unknown as Record<string, unknown>)),
    },
    "Nao foi possivel registrar a movimentacao.",
  );
}

export async function listarTimelineAnimal(id: string | number) {
  return requestJson<TimelineEvento[]>(
    `${ANIMAIS_ENDPOINT}/${id}/timeline`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar a timeline do animal.",
  );
}
