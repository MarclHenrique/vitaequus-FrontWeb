import { useQuery } from "@tanstack/react-query";
import { getAuthToken } from "../lib/auth";
import { API_BASE_URL, createJsonHeaders, requestJson } from "./http";

const DASHBOARD_REPRODUTIVO_ENDPOINT = `${API_BASE_URL}/api/v1/reproducao/dashboard`;

export interface DashboardReprodutivoParams {
  propriedadeId?: number;
  dataReferencia?: string;
}

export interface DashboardReprodutivoAnimal {
  id?: number | string;
  iniciais?: string | null;
  nome: string;
  box?: string | null;
  descricao: string;
}

export interface DashboardReprodutivoAlerta {
  id?: number | string;
  titulo: string;
  animalNome: string;
  descricao: string;
  prioridade: string;
}

export interface DashboardReprodutivoResponse {
  cards: {
    eguasVazias: number;
    emAcompanhamento: number;
    prenhezConfirmada: number;
  };
  statusReprodutivoAtual: {
    vaziasAguardandoCio: DashboardReprodutivoAnimal[];
    emAcompanhamentoFolicular: DashboardReprodutivoAnimal[];
    aguardandoDiagnostico: DashboardReprodutivoAnimal[];
    prenhes: DashboardReprodutivoAnimal[];
  };
  proximasAcoesAlertas: DashboardReprodutivoAlerta[];
}

function buildQuery(params: DashboardReprodutivoParams = {}) {
  const query = new URLSearchParams();

  if (params.propriedadeId !== undefined) query.set("propriedadeId", String(params.propriedadeId));
  if (params.dataReferencia) query.set("dataReferencia", params.dataReferencia);

  return query.toString();
}

export async function getDashboardReprodutivo(params?: DashboardReprodutivoParams) {
  const query = buildQuery(params);

  return requestJson<DashboardReprodutivoResponse>(
    query ? `${DASHBOARD_REPRODUTIVO_ENDPOINT}?${query}` : DASHBOARD_REPRODUTIVO_ENDPOINT,
    {
      headers: createJsonHeaders(),
    },
    "Nao foi possivel carregar o dashboard reprodutivo.",
  );
}

export function useDashboardReprodutivo(params: DashboardReprodutivoParams = {}) {
  const token = getAuthToken();

  return useQuery({
    queryKey: ["dashboard-reprodutivo", params.propriedadeId ?? null, params.dataReferencia ?? null],
    queryFn: () => getDashboardReprodutivo(params),
    enabled: Boolean(token),
  });
}
