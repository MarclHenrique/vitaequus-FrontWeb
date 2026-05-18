import { API_BASE_URL, cleanPayload, createJsonHeaders, requestJson } from "./http";
import { appendPaginationParams, toPageResponse } from "./pagination";
import type { Cuidador, CuidadorPropriedade, PageResponse, PaginationParams, StatusNumerico, TipoDocumento } from "../types/api";

const CUIDADORES_ENDPOINT = `${API_BASE_URL}/api/v1/cuidadores`;
const CUIDADORES_RECENTES_KEY = "vitaequus:cuidadores-recentes";
const VINCULOS_RECENTES_KEY = "vitaequus:cuidadores-vinculos-recentes";

export interface CuidadorRequest {
  nome: string;
  tipoDocumento: TipoDocumento;
  nrDocumento: string;
  telefone: string;
  email: string;
}

export interface CuidadorFilters extends PaginationParams {
  busca?: string;
}

function buildQuery(filters: CuidadorFilters = {}) {
  const params = new URLSearchParams();
  if (filters.busca) params.set("busca", filters.busca);
  appendPaginationParams(params, filters);
  return params.toString();
}

export async function listarCuidadoresPaginado(filters?: CuidadorFilters) {
  const query = buildQuery(filters);
  const data = await requestJson<unknown>(
    query ? `${CUIDADORES_ENDPOINT}?${query}` : CUIDADORES_ENDPOINT,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar os cuidadores.",
  );

  const page = toPageResponse<unknown>(data as unknown[] | Partial<PageResponse<unknown>> | Record<string, unknown>, filters?.size);
  const apiContent = page.content.map(mapCuidador).filter((cuidador): cuidador is Cuidador => typeof cuidador.id === "number");
  const content = (filters?.page ?? 0) === 0 ? combinarComCuidadoresRecentes(apiContent).slice(0, page.size) : apiContent;

  return { ...page, content, numberOfElements: content.length, empty: content.length === 0 } as PageResponse<Cuidador>;
}

export async function listarCuidadores(filters?: CuidadorFilters) {
  const data = await listarCuidadoresPaginado(filters);
  return data.content;
}

export async function cadastrarCuidador(payload: CuidadorRequest) {
  const data = await requestJson<unknown>(
    CUIDADORES_ENDPOINT,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel cadastrar o cuidador.",
  );

  const cuidador = mapCuidador(data);
  salvarCuidadorRecente(cuidador);
  return cuidador;
}

export async function atualizarCuidador(id: string | number, payload: CuidadorRequest) {
  const data = await requestJson<unknown>(
    `${CUIDADORES_ENDPOINT}/${id}`,
    {
      method: "PUT",
      headers: createJsonHeaders(),
      body: JSON.stringify(cleanPayload(payload)),
    },
    "Nao foi possivel atualizar o cuidador.",
  );

  const cuidador = mapCuidador(data);
  salvarCuidadorRecente(cuidador);
  return cuidador;
}

export async function vincularCuidadorPropriedade(id: string | number, propriedadeId: number) {
  const data = await requestJson<unknown>(
    `${CUIDADORES_ENDPOINT}/${id}/propriedades`,
    {
      method: "POST",
      headers: createJsonHeaders(),
      body: JSON.stringify({ propriedadeId }),
    },
    "Nao foi possivel vincular o cuidador a propriedade.",
  );

  const vinculo = mapCuidadorPropriedade(data);
  salvarVinculoRecente(vinculo);
  return vinculo;
}

export async function alterarStatusVinculoCuidador(idCuidador: string | number, idPropriedade: string | number, status: StatusNumerico) {
  const data = await requestJson<unknown>(
    `${CUIDADORES_ENDPOINT}/${idCuidador}/propriedades/${idPropriedade}/status`,
    {
      method: "PATCH",
      headers: createJsonHeaders(),
      body: JSON.stringify({ status }),
    },
    "Nao foi possivel alterar o status do vinculo.",
  );

  const vinculo = mapCuidadorPropriedade(data);
  salvarVinculoRecente(vinculo);
  return vinculo;
}

export async function listarPropriedadesDoCuidador(id: string | number) {
  const data = await requestJson<unknown>(
    `${CUIDADORES_ENDPOINT}/${id}/propriedades`,
    { headers: createJsonHeaders() },
    "Nao foi possivel carregar as propriedades do cuidador.",
  );

  const propriedades = extractArray(data).map((item) => mapPropriedadeResponseToVinculo(item, Number(id)));
  return mergeVinculos(propriedades, listarVinculosRecentes(Number(id)));
}

function getStorage() {
  return typeof window === "undefined" ? undefined : window.localStorage;
}

function readArray<T>(key: string) {
  const storage = getStorage();

  if (!storage) {
    return [];
  }

  try {
    const data = JSON.parse(storage.getItem(key) ?? "[]");
    return Array.isArray(data) ? (data as T[]) : [];
  } catch {
    return [];
  }
}

function writeArray<T>(key: string, data: T[]) {
  const storage = getStorage();

  if (!storage) {
    return;
  }

  storage.setItem(key, JSON.stringify(data));
}

function dedupeCuidadores(cuidadores: Cuidador[]) {
  return Array.from(new Map(cuidadores.filter((cuidador) => cuidador.id).map((cuidador) => [cuidador.id, cuidador])).values());
}

function listarCuidadoresRecentes() {
  return readArray<Cuidador>(CUIDADORES_RECENTES_KEY).filter((cuidador) => typeof cuidador.id === "number");
}

function salvarCuidadorRecente(cuidador: Cuidador) {
  if (!cuidador.id) {
    return;
  }

  writeArray(CUIDADORES_RECENTES_KEY, dedupeCuidadores([cuidador, ...listarCuidadoresRecentes()]).slice(0, 50));
}

function combinarComCuidadoresRecentes(cuidadores: Cuidador[]) {
  return dedupeCuidadores([...cuidadores, ...listarCuidadoresRecentes()]);
}

function listarVinculosRecentes(cuidadorId?: number) {
  const vinculos = readArray<CuidadorPropriedade>(VINCULOS_RECENTES_KEY).filter(
    (vinculo) => typeof vinculo.id === "number" && typeof vinculo.cuidadorId === "number",
  );

  if (!cuidadorId) {
    return vinculos;
  }

  return vinculos.filter((vinculo) => vinculo.cuidadorId === cuidadorId);
}

function salvarVinculoRecente(vinculo: CuidadorPropriedade) {
  if (!vinculo.id || !vinculo.cuidadorId || !vinculo.propriedadeId) {
    return;
  }

  const atuais = listarVinculosRecentes().filter(
    (item) => !(item.cuidadorId === vinculo.cuidadorId && item.propriedadeId === vinculo.propriedadeId),
  );

  writeArray(VINCULOS_RECENTES_KEY, [vinculo, ...atuais].slice(0, 100));
}

function mergeVinculos(apiVinculos: CuidadorPropriedade[], cachedVinculos: CuidadorPropriedade[]) {
  const byCuidadorPropriedade = new Map<string, CuidadorPropriedade>();

  for (const vinculo of [...apiVinculos, ...cachedVinculos]) {
    const key = `${vinculo.cuidadorId ?? ""}-${vinculo.propriedadeId ?? vinculo.id}`;
    const existing = byCuidadorPropriedade.get(key);
    byCuidadorPropriedade.set(key, {
      ...existing,
      ...vinculo,
      id: vinculo.id && vinculo.id > 0 ? vinculo.id : existing?.id ?? 0,
      status: vinculo.status ?? existing?.status,
      nomeCuidador: vinculo.nomeCuidador || existing?.nomeCuidador,
      nomePropriedade: vinculo.nomePropriedade || existing?.nomePropriedade,
    });
  }

  return Array.from(byCuidadorPropriedade.values());
}

function extractArray(data: unknown) {
  if (Array.isArray(data)) {
    return data;
  }

  if (data && typeof data === "object") {
    const record = data as Record<string, unknown>;
    const possibleKeys = ["content", "data", "items", "results", "cuidadores", "propriedades"] as const;

    for (const key of possibleKeys) {
      if (Array.isArray(record[key])) {
        return record[key];
      }
    }
  }

  return [];
}

function getNumber(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = record[key];

    if (typeof value === "number") {
      return value;
    }

    if (typeof value === "string" && /^\d+$/.test(value)) {
      return Number(value);
    }
  }

  return undefined;
}

function getString(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) {
    const value = record[key];

    if (typeof value === "string") {
      return value;
    }
  }

  return "";
}

function getStatus(record: Record<string, unknown>) {
  const value = record.status ?? record.STATUS ?? record.stStatus;

  if (value === 0 || value === 1) {
    return value;
  }

  if (value === "0" || value === "1") {
    return Number(value) as StatusNumerico;
  }

  return undefined;
}

function mapCuidador(item: unknown): Cuidador {
  const record = item && typeof item === "object" ? (item as Record<string, unknown>) : {};

  return {
    id: getNumber(record, ["id", "idCuidador", "cuidadorId", "ID_CUIDADOR", "IDCUIDADOR"]) ?? 0,
    nome: getString(record, ["nome", "nomeCuidador", "NOME"]),
    tipoDocumento: (getString(record, ["tipoDocumento", "tipo_documento", "TIPO_DOCUMENTO", "TIPODOCUMENTO"]) || "CPF") as TipoDocumento,
    nrDocumento: getString(record, ["nrDocumento", "numeroDocumento", "documento", "NR_DOCUMENTO", "NRDOCUMENTO"]),
    telefone: getString(record, ["telefone", "celular", "TELEFONE"]),
    email: getString(record, ["email", "EMAIL"]),
  };
}

function mapNestedId(value: unknown, idKeys: string[]) {
  if (typeof value === "number") {
    return value;
  }

  if (typeof value === "string" && /^\d+$/.test(value)) {
    return Number(value);
  }

  if (value && typeof value === "object") {
    return getNumber(value as Record<string, unknown>, idKeys);
  }

  return undefined;
}

function mapCuidadorPropriedade(item: unknown): CuidadorPropriedade {
  const record = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
  const cuidador = record.cuidador ?? record.CUIDADOR;
  const propriedade = record.propriedade ?? record.PROPRIEDADE;
  const cuidadorId =
    getNumber(record, ["cuidadorId", "idCuidador", "ID_CUIDADOR", "IDCUIDADOR"]) ??
    mapNestedId(cuidador, ["id", "idCuidador", "ID_CUIDADOR"]);
  const propriedadeId =
    getNumber(record, ["propriedadeId", "idPropriedade", "ID_PROPRIEDADE", "IDPROPRIEDADE"]) ??
    mapNestedId(propriedade, ["id", "idPropriedade", "ID_PROPRIEDADE"]);

  return {
    id:
      getNumber(record, [
        "id",
        "idCuidadorPropriedade",
        "cuidadorPropriedadeId",
        "ID_CUIDADOR_PROPRIEDADE",
        "IDCUIDADORPROPRIEDADE",
      ]) ??
      getNumber(record, ["vinculoId", "idVinculo"]) ??
      0,
    cuidadorId,
    propriedadeId,
    status: getStatus(record),
    cuidador: cuidador as CuidadorPropriedade["cuidador"],
    propriedade: propriedade as CuidadorPropriedade["propriedade"],
    nomeCuidador: getString(record, ["nomeCuidador", "cuidadorNome", "NOME_CUIDADOR"]),
    nomePropriedade: getString(record, ["nomePropriedade", "propriedadeNome", "NOME_PROPRIEDADE"]),
  };
}

function mapPropriedadeResponseToVinculo(item: unknown, cuidadorId: number): CuidadorPropriedade {
  const record = item && typeof item === "object" ? (item as Record<string, unknown>) : {};
  const propriedadeId = getNumber(record, ["id", "propriedadeId", "idPropriedade", "ID_PROPRIEDADE"]) ?? 0;
  const cached = listarVinculosRecentes(cuidadorId).find((vinculo) => vinculo.propriedadeId === propriedadeId);

  return {
    id: cached?.id ?? propriedadeId,
    cuidadorId,
    propriedadeId,
    status: cached?.status ?? 0,
    nomeCuidador: cached?.nomeCuidador,
    nomePropriedade: getString(record, ["nome", "nomePropriedade", "propriedadeNome", "NOME"]) || cached?.nomePropriedade,
    propriedade: {
      id: propriedadeId,
      nome: getString(record, ["nome", "nomePropriedade", "propriedadeNome", "NOME"]),
    },
  };
}
